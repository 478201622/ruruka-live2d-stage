import {onGround} from '../grounds.js'
import {visitorPose} from '../stance.js'
import {builtin} from '../npc.js'
import {streetFriend} from '../scene/town-npcs.js'
import {invitation} from './places.js'
import {TeaShift} from '../sim/tea-ui.js'
import {ConcertNight} from './concert.js'
import {AlleyVisit} from './alley.js'

const modes={service:TeaShift,rhythm:ConcertNight,alley:AlleyVisit}
const bare=new Set(['06c_staff'])
export const loopRoute=name=>Object.hasOwn(modes,name)

// Rehearsals and street crossings use an ordinary walk frame without
// advancing the live pilot, gait, rooftop, companion destination or camera.
export class NightSession{
 constructor(out,camera){
   this.camera=camera
   this.out=out
   this.env=out.env
   this.jobs=Promise.resolve()
   this.saving=0
   const listen=(el,type,fn)=>el.addEventListener(type,fn)
   listen(this.env.root,'click',e=>{
     const b=e.target.closest('[data-loop]')
     if(!b||b.disabled)return
     e.stopPropagation()
     this.open(b.dataset.loop)
   })
   listen(window,'blur',()=>this.mode?.blur?.())
   listen(document,'visibilitychange',()=>{if(document.hidden)this.mode?.blur?.()})
 }
 get data(){return this.out.tea.world.data}
 near(){return this.mode?null:invitation(this.out)}
 invite(play=false){
   const near=this.near()
   if(!near||play&&!near.link.startsWith('rhythm'))return false
   this.open(near.link)
   return true
 }
 save(event){
   // Preserve the world revision order when the tuning slider and Play
   // button change in one gesture, or a guest is served on the last beat.
   const submit=()=>this.out.tea.commit(event)
   this.saving++
   const result=this.jobs.then(submit,submit).finally(()=>{this.saving--})
   this.jobs=result.catch(()=>{})
   return result
 }
 open(route){
   const [name,arg,echo]=route.split('/')
   if(!loopRoute(name))return
   const {env,out}=this
   if(env.sky.rod.active||env.sky.snacking){env.say('等手上的动作结束，再来玩吧。');return}
   // Escape may dispose the old screen before its last payment commits.
   if(this.saving){env.say('正在保存进度，请稍后再试。');return}
   if(this.mode?.busy)return
   this.dispose()
   out.tea.dismiss();out.hideTray()
   env.root.hidden=false
   env.page('loop','<h2 id="nightHeading" hidden>月读夜游</h2><div class="loopShell"></div>')
   env.stage.dataset.dipping='loop'
   this.root=env.root.querySelector('.loopShell')
   this.name=name;this.time=0
   try{
     this.mode=new modes[name](this,this.root,arg,Number(echo))
     this.tick(0)
   }catch(error){
     env.close()
     throw error
   }
 }
 key(event){
   if(!this.mode)return false
   if(this.mode.key?.(event))return true
   if(event.key==='Escape'){
     if(event.type==='keydown'&&!event.repeat)this.env.close()
     return true
   }
   return false
 }
 dispose(){
   if(!this.mode)return
   const old=this.mode
   this.mode=null
   old.destroy?.()
   this.cast(null)
   this.env.sound.solo(false)
   this.env.sound.stage(0)
   this.env.sky.town.hush()
   delete this.env.stage.dataset.dipping
   this.root=null
 }
 cast(spec){
   const id=spec?.id
   if(this.guest?.id===id)return this.guest
   const {decor,city}=this.env.sky
   if(this.guest?.actor)decor.releaseSolo(this.guest.actor)
   this.root?.querySelector('.loopWaiting')?.remove()
   this.guest=null
   if(!id)return
   const body=!!streetFriend(id)
   const info=this.guest={id,body,delay:0}
   if(!body){
     const local=id.startsWith('local:')
     const src=local?this.data.items.find(i=>'local:'+i.id===id):builtin(id,city)
     if(!src){
       // A saved ticket can outlive a locally imported avatar.
       info.failed=true
       this.actorNote('这位旅人已离开小镇，仍可按留下的纸条备餐。')
       return info
     }
     const actor=info.actor={...src,id:'solo.'+id,role:'guest',glide:true,companion:false,rhythm:null,
       size:Math.max(1.4,Math.min(1.85,src.size)),yaw:null,delay:0,partyKey:id}
     info.loading=true
     decor.welcomeSolo(actor).then(ok=>{
       if(this.guest!==info||!this.root)return
       info.loading=false;info.failed=!ok
       this.root.querySelector('.loopWaiting')?.remove()
       if(!ok)this.actorNote('这位旅人的形象加载失败，仍可以继续。')
     })
     if(!decor.ready(actor))this.actorNote((actor.label||actor.name||'客人')+(this.name==='rhythm'?' 正在登台…':' 正在入席…'))
   }
   return info
 }
 actorNote(label){
   const node=document.createElement('div')
   node.className='loopWaiting';node.setAttribute('role','status')
   node.textContent=label;this.root.append(node)
 }
 tick(dt,still=null){
   const mode=this.mode
   if(!mode)return
   this.time+=dt
   const spec=mode.frame(dt)
   if(this.mode!==mode||!spec)return
   const {sky}=this.env
   const {cam,p,yaw=0,gait={},guest,visible=false,loop={}}=spec
   const t=spec.t??this.time
   const hero=onGround(sky.city,p,yaw,{time:t,amount:0,phase:0,run:0,travel:true,...gait})
   const f={cam,hero,walk:{p,spots:[],figures:[],gait:hero.gait},watchTank:!visible,
     loop:{...loop,mode:this.name,time:t}}
   if(spec.seat)f.seat=spec.seat
   else if(visible){
     const recital=spec.recital?.(hero,sky.wardrobe.id,f.loop)||visitorPose(hero,sky.wardrobe.id,'free')
     f.catch={recital,hidden:bare}
   }
   const player=this.cast(guest)
   if(player){
     if(guest.seat){
       player.seat=guest.seat
       f.loop.seat=guest.seat;f.loop.body=player.body
       f.party={guests:[player],bodies:player.body?[player.id]:[],line:guest.speaking?{id:player.id}:null,clock:t}
     }
     if(player.actor){
       const a=player.actor,[x,y,z]=guest.seat?.base||guest.p
       Object.assign(a,{x,y,z,partySeat:guest.seat,size:guest.size||a.size})
       f.loop.actor=a
       if(guest.dance){f.loop.dance=guest.dance;f.loop.steps=guest.steps}
     }
   }
   if(still)return sky.still(f,t,...still)
   sky.render(f,t)
   mode.rendered?.(f)
 }
}
