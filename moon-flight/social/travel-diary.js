import {encounters,encounterAt} from './duo-encounters.js'
import {framedPair} from './companion-photo.js'
import {FlightInk,duoLights} from './duo-lights.js'
import {progress,outing} from './journal.js'
import {flat} from '../sim.js'
import {nearby} from '../npc.js'
import {bySky} from '../atmosphere/weather.js'
import {bySeason} from '../atmosphere/seasons.js'
import {lights} from '../moonworld.js'
import {viewCode} from '../view-sharing.js'
import {stampView} from '../view-code.js'

const quay={id:'salute',name:'渡船夜市码头',verb:'潮声敬礼',yaw:-90,p:[-32.84,57.8,5.76]}
const addStop=(list,key)=>[...list.filter(i=>i!==key),key].slice(-8)
export class TravelDiary{
 constructor(menu){
   this.menu=menu
   this.seen=new Set()
   this.ink=new FlightInk()
 }
 get tea(){return this.menu.tea}
 get walk(){return this.menu.walk}
 get active(){return this.current&&this.current.actor===this.walk.actor?this.current:null}
 get log(){return progress(this.tea.world.data,this.walk.id)}
 get sky(){
   const {tea}=this,{purse,tea:room}=tea.world.data
   const weather=tea.out.market.weather,season=purse.season,light=room.light
   return {weather,season,light,caption:[bySky[weather]?.name,bySeason[season]?.name,lights[light]].filter(Boolean).join(' · ')}
 }
 reset(){
   this.current=this.last=null
   this.award=null;this.ink.path.length=0
   this.effect=null;this.seen.clear()
 }
 begin(){
   const {actor,id}=this.walk
   this.current={actor,id,name:actor.name,stops:[],visited:[],story:this.menu.story(actor),
     mode:actor.body3D?(actor.floating?'3D · 跟飞':'3D · 步行'):id?'Live2D · 同行':'自设旅人',
     travelMode:actor.floating?'fly':actor.body3D?'walk':'live2d',
     key:globalThis.crypto?.randomUUID?.()||Date.now().toString(36),sky:this.sky,date:Date.now()}
   this.effect=null
   if(id)return this.record({action:'join',id})
 }
 finish(trip=this.active,answer=this.menu.route){
   if(trip){
     this.last={...trip,answer,sky:this.sky,actor:undefined}
     this.current=null
   }
   this.effect=null
 }
 inFrame(f){
   if(!this.active||this.walk.waiting||f.base.free&&this.walk.pause!=='air')return false
   return framedPair(f,this.active.actor)
 }
 capture(f,id,key){
   if(this.active?.key!==key||!this.inFrame(f))return
   this.active.photo=id
   try{this.active.fingerprint=stampView(viewCode(f,this.tea.out))}
   catch{this.active.fingerprint=''}
 }
 advance(frame,dt){
   const actor=this.active?.actor
   if(!actor){this.ink.path.length=0;return}
   this.ink.step(frame,actor,dt)
   if(this.effect&&!frame.photo&&(this.effect.t+=dt)>this.effect.life)this.effect=null
 }
 paint(view,frame,effects){
   const actor=this.active?.actor
   if(!actor||frame.photo?.landscape||!(frame.walk||frame.free))return
   if(!this.effect&&this.ink.path.length<3)return
   effects.cast(view,draw=>{
     this.ink.paint(draw,actor)
     if(this.effect)duoLights(draw,view,this.effect,actor)
   })
 }
 async record(e){
   const {world,env}=this.tea
   const event={type:'outing',...e}
   if(outing(world.data,event)===world.data.ramble)return
   try{
     if(await world.commit(event))return true
   }catch{}
   env.say('这次手帐未能保存，请重试。',3500)
   return false
 }
 get special(){return encounters[this.walk.id]}
 target(){
   const action=this.special?.action
   if(!action)return null
   if(action==='salute')return quay
   if(action==='cup')return this.tea.open?this.tea.points.room:this.tea.points.gate
   return this.tea.w.list.find(s=>s.id===(action==='lift'?'sakura':action))
 }
 atTarget(){
   const {tea}=this,w=tea.w,t=this.target()
   if(!t||w.roof||w.actor.aboard)return false
   if(t===quay)return flat(w.p,t.p)<4&&Math.abs(w.p[2]-t.p[2])<.8
   if(this.special.action==='cup')return tea.open&&flat(w.p,t.p)<2.2&&Math.abs(w.p[2]-t.p[2])<.9
   return w.nearby()?.id===t.id
 }
 invite(){
   if(!this.active||this.seen.has(this.walk.id)||!this.special)return ''
   if(this.atTarget())return ({cup:'一起喝茶',salute:'向海面挥手'})[this.special.action]||''
   return '去'+this.target().name
 }
 hint(){
   const e=this.special
   if(!e||this.seen.has(this.walk.id))return ''
   if(e.action==='cup'&&!this.tea.open)return '先给风月间北门送一枝樱花，开门后再来喝茶。'
   if(e.action==='lift'&&this.active?.petals&&this.atTarget())return '花瓣飞起来了，按 B 和我一起飞！'
   return e.hint
 }
 request(){
   const {tea,walk:c}=this,{w}=tea
   if(!this.active||c.pause||!nearby(w,c.actor,3.35)||!this.invite())return
   const target=this.target()
   tea.dismiss()
   if(this.atTarget()){
     const {action}=this.special
     if(!this.special.ready(this.sky))return this.menu.asideLine(this.special.hint)
     if(action==='salute'){
       w.stop(true)
       w.actor.yaw=w.yaw=quay.yaw
       w.motion.gesture('wave')
       tea.env.sound.play('harbor')
     }
     tea.decor.remark(c.actor,'show')
     this.perform(action,w.p)
     return
   }
   if(!w.walkTo(this.menu.approach(target),{...target,ramble:true}))return tea.env.say('这段步道暂时不通，换个方向再试。')
   this.menu.asideLine(this.special.hint)
 }
 // Each shared gesture is recorded from Outing.stamp, after wish submission.
 // The launch is checked separately so a flight elsewhere cannot spend a petal.
 share(site){
   const trip=this.active
   if(!trip)return
   trip.stops=addStop(trip.stops,site.id)
   if(site.id==='sakura')trip.petals=true
   else trip.petals=false
   const surprise=this.perform(site.id,site.p,true)
   const {id}=trip
   if(id){
     const before=this.log.done
     this.record({id,action:'share',site:site.id,discovered:!!surprise}).then(ok=>{
       if(!ok||this.active!==trip||this.log.done===before)return
       this.award={actor:trip.actor,until:this.tea.w.time+5,text:this.log.done===3?'已解锁纪念合拍与信物':'已留一印 · 再试另一个回答'}
     })
   }
   return surprise
 }
 takeoff(){
   const {tea,walk:c}=this,w=tea.w
   if(!this.active?.petals||c.id!=='pixie'||c.pause)return
   this.active.petals=false
   if(this.atTarget()&&nearby(w,c.actor,3.35))return this.perform('lift',w.p)
 }
 perform(action,p,shared=false){
   const trip=this.active
   if(!trip||this.seen.has(trip.id))return
   const e=encounterAt(trip.id,action,{...this.sky,answer:this.menu.route?.say})
   if(!e)return
   this.seen.add(trip.id)
   trip.encounter=e
   this.effect={action:e.action,p:p.slice(),yaw:this.tea.w.yaw,t:0,life:action==='river'?12:6.8}
   if(!shared||!trip.id)this.record({id:trip.id,action:'discovery',site:e.action})
   if(action!=='lift')this.menu.asideLine(e.lines.join(' '))
   this.tea.out.chat?.note('与'+(trip.id?trip.name:'自设旅人')+'一起遇见「'+e.title+'」')
   return e
 }
}
