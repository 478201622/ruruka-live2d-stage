import {angle,blend,clamp,clear,coords,dist,smooth,wrap} from '../sim.js'
import {basketSize,byId,creel} from './records.js'
import {species} from './catalog.js'
import {fishIcon} from './fish-art.js'
import {conditions} from './sites.js'
import {closest,drift,inBand,reach,shoals} from './sky-school.js'

const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0]
const label=(name,text)=>'<b>'+name+'</b><small>'+text+'</small>'
const button=(action,content)=>'<button type="button" data-net="'+action+'">'+content+'</button>'
const gold=(s)=>'<i>'+s+'</i>'

// All input is deliberate. No collision event writes to the world.
// The flight controller owns ascent, armed actions, tools and motion cards.
export class SkyCatch{
 constructor(owner){
   this.owner=owner
   this.clear()
 }
 clear(){
   this.anchor=null;this.base=[];this.locked=this.pull=this.award=null
   this.guided=this.whaleTrail=false;this.shown='';this.time=0
   this.hide()
 }
 mount(hud){
   this.hud=document.createElement('div')
   this.hud.className='airNet'
   this.hud.hidden=true
   this.hud.addEventListener('click',e=>{
     const b=e.target.closest('[data-net]')
     if(!b)return
     e.stopPropagation();b.blur()
     if(!this.available())return
     if(b.dataset.net==='cast')this.catch(this.locked?.index)
     else{
       const owner=this.owner
       owner.env.root.hidden=false
       owner.line.command(b.dataset.net)
     }
   })
   hud.append(this.hud)
 }
 launch(high){
   const {env}=this.owner
   if(creel(this.owner.data).length>=basketSize)return this.owner.line.bag()
   this.clear()
   this.guided=true
   this.whaleTrail=high&&!this.owner.data.angling?.fish.some(f=>f.kind==='s_glass_whale')
   env.launch(high?[4,38,46]:[4,38,22],180,high?17:11)
 }
 hide(){
   if(this.hud)this.hud.hidden=true
   this.locked=null
 }
 available(){
   const {env,dialog,tea}=this.owner
   return env.inAir()&&!this.blocked&&!dialog.open&&!tea.busy&&!this.busy&&
     !env.pilot.landing&&!env.pilot.selecting&&!env.sky.skyDraw.active&&
     !document.querySelector('#modal[open],#outfitPanel:not([hidden])')
 }
 // Keep one identity across key-down and key-up even when neighbours pass.
 candidate(){
   return this.locked&&!this.pull&&this.available()?this.locked.index:null
 }
 async catch(index){
   const owner=this.owner,{env}=owner
   if(index==null||this.pull||!this.available()||!this.base.some(q=>q.index===index))return
   if(creel(owner.data).length>=basketSize){
     env.airHint('鱼篓满了 · 先安顿一尾鱼',2.2);return
   }
   const fish=drift(this.base,this.time).find(q=>q.index===index)
   if(!fish||dist(fish.p,env.pilot.p)>reach||!this.unblocked(fish.p))return
   const {kind,source,seed}=fish,seq=owner.data.angling?.fish.length||0
   const token=this.anchor
   this.busy=true
   const ok=await owner.save({op:'land',seq,kind,seed,source})
   this.busy=false
   if(!ok){
     env.airHint('鱼篓有变化，重新靠近试试。',2.2);return
   }
   const f=owner.data.angling.fish[seq]
   owner.line.select(f.id,'creel')
   if(token!==this.anchor)return
   this.pull={fish,age:0}
   this.guided=this.whaleTrail=false
   this.award={id:f.id,until:this.time+7}
   this.base=this.base.filter(q=>q.index!==index)
   this.locked=null
   env.sound.play('pair')
 }
 unblocked(point){
   const {pilot}=this.owner.env
   if(!pilot.city)return true
   const n=Math.ceil(dist(pilot.p,point)*5)
   for(let i=1;i<=n;i++)if(pilot.city.solid(...blend(pilot.p,point,i/n)))return false
   return true
 }
 prepare(frame,dt,blocked){
   this.blocked=blocked
   const {env}=this.owner,{pilot}=env,{p,yaw}=pilot
   if(!inBand(p[2])||blocked||pilot.landing){
     if(this.anchor)this.clear()
     return
   }
   const rules=conditions(this.owner,'net','sky','dango',p[2])
   const weather=[rules.weather,rules.season,rules.wind,rules.snow].join('/')
   const renew=!this.anchor||this.weather!==weather||dist(p,this.anchor)>20||
     (!this.base.length&&this.time>this.restart)
   if(!this.pull&&renew){
     this.weather=weather
     this.anchor=p.slice();this.time=0;this.restart=4
     this.base=shoals(p,yaw,rules,seed(),pos=>clear(pilot.city,pos),this.whaleTrail)
     if(this.award)this.award=null
   }
   const t=this.time+=dt
   const fish=drift(this.base,t)
   for(const q of fish)q.alpha=smooth(t/.56)
   const lead=this.whaleTrail&&closest(fish.filter(q=>q.index===0&&q.kind==='s_glass_whale'),p)
   const target=lead&&lead.range<6?lead:closest(fish,p)
   const item=target?.range<=reach&&this.unblocked(target.fish.p)?target.fish:null
   const free=this.available()&&!this.pull
   this.locked=free&&item||null
   const lock=this.locked?.index,shoal=frame.shoal={fish,lock,time:t}
   if(this.pull){
     const pull=this.pull,rate=clamp((pull.age+=dt)/.85,0,1),q=pull.fish
     const hand=coords(frame.hero.p,frame.hero.yaw,.3,.47,.123)
     const pos=blend(q.p,hand,smooth(rate))
     pos[2]+=.68*Math.sin(rate*Math.PI)
     shoal.pull={p:pos,hand,rate,from:q.p}
     fish.push({...q,p:pos,length:q.length*(1-.87*smooth(rate)),alpha:1-smooth((rate-.67)/.33)})
     if(rate>=1){
       env.sound.play('finish');this.pull=null
     }
   }
   if(!free&&!this.pull)return this.hide()
   this.update(target)
 }
 update(target){
   const {data,env}=this.owner
   const count=creel(data).length,full=count>=basketSize
   const caught=this.award&&this.award.until>this.time?byId(data,this.award.id):null
   const ready=this.locked&&!full
   let content=''
   if(this.pull)content='<span>'+gold('✧')+label('弧光抄网','星光正在靠近')+'</span>'
   else if(caught?.where==='creel'){
     content=button('bag',fishIcon(caught)+label(caught.rank+' · '+caught.name,caught.cm+' cm　·　打开鱼篓　›'))
     if(ready)content+=button('cast',gold('E')+label('再捞一尾','空格 上升　·　Q 下降'))
   }else if(this.locked){
     const spec=species[this.locked.kind]
     content=full?button('bag',gold('篓')+label('鱼篓已满','去安顿一尾鱼　›')):
       button('cast',gold('E')+label('轻点抄网 · '+spec.name,'空格 上升　·　Q 下降'))
   }else if(this.guided&&target){
     const {pilot}=env,q=target.fish
     const side=wrap(angle(pilot.p,q.p)-pilot.yaw)
     const dz=q.p[2]-pilot.p[2]
     const head=Math.abs(side)>28?(side>0?'向右转':'向左转'):Math.abs(dz)>2?(dz>0?'空格上升':'Q 下降'):'按 W 靠近'
     const hint=(this.whaleTrail?'寻找星鲸 · ':'')+head+'　'+target.range.toFixed(1)+' m'
     content=button('map',gold('✧')+label(hint,'2.6 米内轻点 E 抄网　·　钓点 ›'))
   }
   this.hud.hidden=!content
   const focus=ready||!!this.pull
   if(this.hud.hasAttribute('data-netting')!==focus)this.hud.toggleAttribute('data-netting',focus)
   if(content===this.shown)return
   this.shown=content
   this.hud.dataset.ready=ready?'yes':'no'
   this.hud.innerHTML=content
 }
}
