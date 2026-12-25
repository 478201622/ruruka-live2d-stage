import {vignetteById,vignetteVisit,vignetteList,emptyVignettes,vignetteLine,
  canReachVignette,flightTouch,shineHit,sketchSeconds} from './vignettes.js'
import {vignetteBook,vignetteCard,vignetteRecap,rewardLine} from './vignettes-view.js'
import {dayKey} from '../stalls/omikuji.js'
import {heading} from '../night-controls.js'
import {angle,wrap,flat,dist,tilt} from '../sim.js'
import {lensAt} from '../walkview.js'
import {skillFor} from '../arcana.js'
import {projectPoint} from '../photo/grader.js'
import {clearSight} from '../revel/visibility.js'

const el=id=>document.getElementById(id)
const cover='#guideStrip,.guideStrip,#walkShortcuts,#snackQuick,#snackWish,#teaTag,#cityJoin,#airDeck,#airNav,#airActions,#lampLabel,#walkSeal,#friendName,#airHint,#wildPin,#photoPin'
const overlaps=(a,b)=>b.width&&b.height&&a.left<b.right+8&&a.right>b.left-8&&a.top<b.bottom+8&&a.bottom>b.top-8
const ttl=id=>id==='tanuki'||id==='hat'?25:9
const pose={bell:'point',twins:'wave',net:'thumb',duet:'rally',shell:'think',tanuki:'promise'}
const validSite=s=>vignetteById(s?.id)&&[s.p,s.aim].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))

// Compose once on an explicit jump. The walker looks at the object while
// the lens looks over one shoulder, clear of the bridge rail and the hair.
function compose(w,s){
 const {p,aim,yaw,pitch=9.6}=s
 w.watchFrom=w.p.slice()
 w.pitch=pitch
 // Fixed views leave room above the firework and the bell hook. At the
 // tea room look from the opposite side of its illuminated railing.
 if(s.id==='duet'){w.viewYaw=wrap(yaw-64);w.pitch=-7;return}
 if(s.id==='bell'){w.viewYaw=wrap(yaw-57);w.pitch=-3;return}
 if(s.id==='tanuki'){w.viewYaw=wrap(yaw+56);w.pitch=29;return}
 if(vignetteById(s.id).air){
   if(s.id==='hat')w.viewYaw=wrap(yaw-17)
   return
 }
 const focus=[p[0],p[1],w.height+1.035]
 let best=-Infinity
 for(const offset of [34,46,22,57,64,12,-43,-58]){
   for(const rise of [0,8,16,23]){
     const a=wrap(yaw-offset),b=pitch+rise
     const cam=lensAt(w.city,focus,a,b,3.8,44,.95,0,true)
     const dx=wrap(angle(cam.p,aim)-cam.yaw)
     const dy=tilt(cam.p,aim)-cam.pitch
     const gap=Math.abs(wrap(angle(cam.p,p)-angle(cam.p,aim)))
     const score=cam.span*4-Math.abs(dx-5)*.29-Math.abs(dy-1)*.39
        -Math.max(0,13-gap)*1.9-Math.max(0,2.94-cam.span)*15
        -Math.max(0,Math.abs(dy)-10)*5-Math.max(0,Math.abs(offset)-49)*.2
        -(clearSight(w.city,cam.p,aim)?0:55)
        -(clearSight(w.city,cam.p,[p[0],p[1],p[2]+1.42])?0:17)
     if(score>best){
       best=score;w.viewYaw=a;w.pitch=b
     }
   }
 }
 w.viewAssist=null
}
export class Vignettes{
 constructor(out,sites,hooks={}){
   this.out=out
   this.env=out.env
   this.tea=out.tea
   this.w=out.trip
   this.sky=out.env.sky
   this.sites=sites
   this.hooks=hooks
   this.dialog=el('nightPage')
   this.card=document.createElement('aside')
   this.card.id='vigCard'
   this.card.hidden=true
   this.card.setAttribute('aria-label','街头奇遇')
   this.marker=document.createElement('i')
   this.marker.id='vigAim'
   this.marker.hidden=true
   this.marker.setAttribute('aria-hidden','true')
   this.env.stage.append(this.card,this.marker)
   this.seen=new Set()
   this.fallback=emptyVignettes()
   this.clock=0
   this.still=0
   this.age=0
   this.ids=[]
   const run=e=>{
     const b=e.target.closest('button[data-vig]')
     if(!b||b.disabled)return
     b.blur()
     e.stopPropagation()
     if(this.busy||this.dialog.open&&!this.dialog.contains(b))return
     this.command(b.dataset.vig).catch(err=>this.note(err.message))
   }
   this.dialog.addEventListener('click',run)
   this.card.addEventListener('click',run)
 }
 get data(){return this.tea.world.data.purse.vignettes||this.fallback}
 get weather(){return this.out.market.weather}
 get airborne(){return this.env.inAir()}
 get pos(){return this.airborne?this.env.pilot.p:this.w.p}
 get suspended(){
   const {out,tea,env}=this
   return !!(out.range?.active||out.market.active||out.pond?.active||tea.editing||
     env.stage.dataset.moon==='photo'||!tea.words.hidden||this.dialog.open||
     !this.airborne&&(this.w.actor.aboard||this.w.destination)||document.hidden)
 }
 // Select once per page. Re-entering the walk from flight does not redraw.
 enter(seed){
   if(this.visit)return
   const raw=this.sites||this.sky.town.vignetteSites
   const sites=typeof raw==='function'?raw(this.w.city):raw
   if(!Array.isArray(sites)||!sites.length)return
   this.byId=new Map(sites.filter(validSite).map(s=>[s.id,s]))
   const n=seed??crypto.getRandomValues(new Uint32Array(1))[0]
   this.day=dayKey()
   this.visit=vignetteVisit(this.data,n,this.day,[...this.byId.keys()])
   this.ids=vignetteList(this.visit,this.weather)
 }
 team(p){
   const all=this.sky.town.street?.parades?.teams||[]
   const floats=all.filter(t=>t.group==='float'&&t.kind==='procession')
   const preferred=this.sky.town.current
   if(floats.some(q=>q.id===preferred?.id))return preferred
   return floats.sort((a,b)=>dist(a.p,p)-dist(b.p,p))[0]
 }
 site(id,p=this.pos){
   if(!this.ids.includes(id))return null
   if(id==='shell'&&this.weather!=='tears')return null
   const site=this.byId.get(id)
   if(id!=='float')return site
   const team=this.team(p)
   if(!team)return null
   const [x,y,z]=team.p
   return {...site,p:team.p,aim:[x,y,z+3.6],yaw:team.yaw,team:team.id}
 }
 near(site,p=this.pos,air=this.airborne){
   if(!canReachVignette(this.w.city,site,p,air))return false
   if(site.id==='float'&&this.sky.town.current?.id!==site.team)return false
   return true
 }
 // A modal or mainline conversation hides the prompt without removing the
 // props being photographed. Keep the last committed effect frozen in photos.
 hide(){
   this.card.hidden=this.marker.hidden=true
   this.still=0
   this.previous=null
 }
 tick(dt,p,air=false,blocked=false){
   if(!this.visit)this.enter()
   if(!this.visit)return
   const seconds=Math.max(0,Math.min(dt,.15))
   this.blocked=blocked
   const quiet=blocked||this.suspended
   const step=quiet?0:seconds
   this.clock+=step
   if(this.clock>=(this.nextDayCheck||0)){
     this.nextDayCheck=this.clock+8
     const day=dayKey()
     if(day!==this.day){this.day=day;this.seen.clear()}
   }
   if(this.result){
     this.result.age+=step
     if(this.result.age>ttl(this.result.id))this.result=null
   }
   this.ids=vignetteList(this.visit,this.weather,this.result?.id||this.current)
   const sites=this.ids.map(id=>this.site(id,p)).filter(Boolean)
   const site=quiet?null:sites.find(s=>!this.seen.has(s.id)&&this.near(s,p,air))
   if(!quiet&&site?.id!==this.current){
     this.current=site?.id
     if(this.current!==this.assistFlight)this.assistFlight=null
     this.still=this.age=0
     this.message=''
     this.folded=false
     this.previous=null
   }
   this.age+=step
   const scenes=[]
   for(const s of sites){
     const done=this.result?.id===s.id
     if(this.seen.has(s.id)&&!done)continue
     const active=this.current===s.id
     scenes.push({...s,phase:done?'done':active?'active':'idle',
       age:done?this.result.age:active?this.age:this.clock,
       progress:done?1:active?this.still/3:0,choice:done?this.result.choice:''})
   }
   this.sky.town.setVignette?.(scenes)
   if(quiet){this.hide();return}
   const resultSite=this.result&&sites.find(s=>s.id===this.result.id)
   if(resultSite&&!site){
     const v=vignetteById(resultSite.id)
     if(v.air||resultSite.id==='float'||flat(resultSite.p,p)<4.5){
       this.show(resultSite,this.result)
       return
     }
   }
   if(!site){this.hide();return}
   const v=vignetteById(site.id)
   if(v.air&&air){
     const pilot=this.env.pilot
     if(this.assistFlight===site.id&&!this.wasAir&&pilot.ascent&&this.previous&&!this.folded){
       this.assistFlight=null
       pilot.yaw=angle(p,site.aim)
       pilot.watchFrom=pilot.ascent.end.slice()
       pilot.pitch=site.id==='hat'?-8:7
     }
     if(flightTouch(this.w.city,site.aim,p,this.wasAir?this.previous:null))this.finish(site.id)
   }
   if(site.id==='sketch'){
     this.still=sketchSeconds(this.still,p,this.previous,step,!!this.w.action||this.w.amount>.03||this.folded)
     if(this.still>=3)this.finish('sketch')
   }
   this.previous=p.slice();this.wasAir=air
   this.show(site)
 }
 note(text){
   this.message=text
   this.messageUntil=this.clock+4
   if(this.card.hidden)this.env.say(text,3200)
 }
 // Only positive callbacks from actual gestures, the white spell's impact,
 // or a matching parade response can grant these three receipts.
 action(kind,target){
   if(this.busy||this.suspended||this.blocked)return false
   const id={wave:'mochi',rally:'float',shine:'count'}[kind]
   if(!id||this.seen.has(id)||!this.ids.includes(id))return false
   const site=this.site(id)
   if(!this.near(site))return false
   if(kind==='rally'&&(target&&target.id!==site.team||this.sky.town.current?.group!=='float'))return false
   if(kind==='shine'){
     if(skillFor(this.sky.wardrobe)!=='shine'||this.sky.water.active)return false
     if(!shineHit(this.w.city,site.aim,this.pos,target)){
       this.note('再试一次，照亮带金色标记的灯笼。')
       return false
     }
   }
   if(kind==='wave'&&!this.airborne)this.w.facing=angle(this.w.p,site.aim)
   return this.finish(id)
 }
 async finish(id,choice=''){
   if(this.busy||this.tea.busy||this.suspended||this.blocked||this.seen.has(id))return false
   const v=vignetteById(id),s=this.site(id)
   if(!v||!this.near(s))return false
   const day=dayKey(),state=this.data,again=state.done[id]?.day>=day
   if(v.options&&!v.options.some(a=>a[0]===choice))return false
   if(id==='twins'&&choice!=='left'){
     this.note(vignetteLine(id,choice))
     return false
   }
   const line=vignetteLine(id,choice)
   this.busy=true
   try{
     if(!again){
       const ok=await this.tea.commit({type:'purse',op:'vignette',id,choice,day,seq:state.seq})
       if(!ok||this.data.done[id]?.day!==day){
         this.note('进度已更新。请再试一次。')
         return false
       }
     }
     const prize=again?'重游 · 今日谢礼已领取':id==='tanuki'?'额上的落樱 · 按 P 留影':'收到 '+rewardLine(v)
     this.result={id,age:0,choice,line,prize}
     this.seen.add(id)
     this.folded=false
     this.message=''
     if(!this.airborne&&pose[id]&&!this.suspended){
       this.w.gesture(pose[id],false)
       this.w.facing=angle(this.w.p,s.aim)
     }
     return true
   }catch(err){
     this.note(err.message)
     return false
   }finally{this.busy=false}
 }
 open(){
   this.enter()
   if(!this.visit)return this.env.say('街头的灯还在亮起，请稍等。')
   this.hide()
   this.env.root.hidden=false
   this.out.hideTray()
   this.env.page('vignettes',heading('街头奇遇','close','今夜遇见')+vignetteBook(this.ids,this.data,dayKey()))
 }
 read(id){
   const v=vignetteById(id)
   if(!v||!this.data.done[id])return
   this.hide()
   this.env.root.hidden=false
   this.env.page('vignettes',heading(v.title,'close','旅途剪影')+vignetteRecap(this.data,id,this.ids.includes(id)))
 }
 jump(id){
   const s=this.site(id)
   if(!s)return this.open()
   this.env.close()
   if(this.airborne)this.env.enterWalk()
   this.tea.dismiss()
   this.out.hideTray()
   this.seen.delete(id)
   this.current=null
   this.result=null
   this.assistFlight=vignetteById(id).air?id:null
   this.folded=false
   if(id==='float'){
     if(!this.env.tools.visit('teams',s.team))this.env.say('花车正在转弯，稍后再来看看。')
     return
   }
   this.w.place(s.p,s.yaw)
   compose(this.w,s)
   this.out.show()
 }
 async command(value){
   const [cmd,id,key]=value.split(':')
   if(cmd==='go')return this.jump(id)
   if(cmd==='read')return this.read(id)
   if(cmd==='book')return this.open()
   if(cmd==='fold'||cmd==='expand'){this.folded=cmd==='fold';return}
   if(cmd==='photo'&&this.result?.id===id){
     const s=this.site(id),v=vignetteById(id)
     if(!s||!v?.pose)return
     if(!await this.hooks.photo?.({id,p:s.p,aim:s.aim,pose:v.pose,npc:v.npc}))this.note('按 P 打开摄影。')
     return
   }
   if(cmd!=='try'||id!==this.current||this.suspended||this.blocked||this.seen.has(id))return
   const s=this.site(id)
   if(!this.near(s))return
   const v=vignetteById(id)
   if(v.air){
     this.assistFlight=id
     if(!await this.hooks.fly?.())this.note('请在开阔处按 B 起飞。')
     return
   }
   if(id==='count'){
     const look=this.sky.wardrobe
     if(key==='wardrobe'){
       if(look.pending)return
       this.sky.water.stow()
       if(look.id==='daily'&&!await look.change('white'))return this.note('白色礼装还没准备好。')
       if(look.accessory!=='white'&&!await look.equip('white'))return this.note('白杖还没准备好。')
       look.hold('carry')
       return
     }
     if(!this.sky.rod.active&&!await this.hooks.shine?.(s.aim))this.note('对准那盏灯，按住 K 瞄准，松开发射。')
     return
   }
   if(id==='mochi'||id==='float'){
     const valid=await (id==='mochi'?this.hooks.wave?.():this.hooks.rally?.())
     if(!valid)this.note(id==='mochi'?'打开动作菜单，选择「挥手」。':'再靠近一点，按 V 为花车开灯。')
     return
   }
   if(['bell','shell','tanuki'].includes(id)||v.options)return this.finish(id,v.options?key:'')
 }
 show(site,completion=null){
   const {id}=site,v=vignetteById(id),card=this.card
   if(this.clock>this.messageUntil)this.message=''
   const mode=v.air&&this.airborne?'air':id==='count'?
     this.sky.rod.active?'casting':skillFor(this.sky.wardrobe)!=='shine'||this.sky.water.active?'wardrobe':'':''
   const again=this.data.done[id]?.day===this.day
   const key=[id,mode,this.folded,completion?.line,completion?.prize,this.message,again].join('/')
   if(key!==this.display){
     this.display=key
     card.toggleAttribute('data-folded',this.folded)
     card.innerHTML=vignetteCard(v,{mode,completion,message:this.message,folded:this.folded,again})
     this.meter=card.querySelector('.vigMeter')
     this.vector=card.querySelector('.vigVector')
     this.layoutAt=0
   }
   if(card.hidden){card.hidden=false;this.layoutAt=0}
   if(this.meter){
     this.meter.firstChild.style.transform='scaleX('+this.still/3+')'
     this.meter.setAttribute('aria-valuenow',this.still.toFixed(1))
   }
   if(this.vector){
     const p=this.pos,aim=site.aim,dz=aim[2]-p[2],dx=wrap(angle(p,aim)-this.env.pilot.yaw)
     const turn=flat(p,aim)<1?'':Math.abs(dx)<15?'往前飞':dx>0?'向右转':'向左转'
     const line=[turn,Math.abs(dz)<.83?'':dz>0?'升高':'下降',dist(p,aim).toFixed(1)+' m'].filter(Boolean).join('　')
     if(this.vector.textContent!==line)this.vector.textContent=line
   }
   if(this.clock>=this.layoutAt)this.layout(site)
   const view=this.sky.view
   if(this.folded||completion||!view||!v.air&&id!=='count'&&id!=='float'){
     this.marker.hidden=true
     return
   }
   const q=projectPoint(view,site.aim)
   const x=q?.x*innerWidth,y=q?.y*innerHeight-28
   const r={left:x-16,right:x+16,top:y-16,bottom:y+16}
   if(!q||x<22||x>innerWidth-22||y<102||y>innerHeight-138||
      this.avoid.some(b=>overlaps(r,b))||!clearSight(this.w.city,view.eye,site.aim)){
     this.marker.hidden=true
     return
   }
   this.marker.hidden=false
   this.marker.style.transform='translate('+Math.round(x-9)+'px,'+Math.round(y-9)+'px) rotate(45deg)'
 }
 layout(site){
   this.layoutAt=this.clock+.3
   const avoid=[]
   for(const node of document.querySelectorAll(cover)){
     if(node.hidden)continue
     const rect=node.getBoundingClientRect()
     if(rect.width&&rect.height)avoid.push(rect)
   }
   const rect=this.card.getBoundingClientRect(),gap=Math.max(20,innerWidth*.025)
   const y=Math.max(164,(innerHeight-rect.height)*.5)
   const sides=[gap,innerWidth-rect.width-gap]
   const target=this.sky.view&&projectPoint(this.sky.view,site.aim)
   if(target?.x<.36||!target&&site.id==='tanuki')sides.reverse()
   for(const top of [y,y+60,y-60])for(const left of sides){
     const box={left,top,right:left+rect.width,bottom:top+rect.height}
     if(top<112||box.bottom>innerHeight-97||avoid.some(a=>overlaps(a,box)))continue
     this.card.style.left=left+'px'
     this.card.style.top=top+'px'
     this.avoid=avoid.concat(box)
     return
   }
   this.avoid=avoid.concat(rect)
 }
}
