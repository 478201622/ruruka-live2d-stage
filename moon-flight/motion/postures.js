import {blend,clamp,smooth} from '../sim.js'
import {groundPivot} from '../gait.js'
import {liveGestures as responses} from '../gestures.js'

// Drops are in metres, measured from the standing hip. The ledge anchor
// denotes the surface under the pelvis and never replaces the walker's
// last safe pair of footprints.
export const stances={
 stand:{name:'自然站立',label:'站立',drop:0},
 sit_ground:{name:'侧坐',label:'侧坐',drop:.746},
 sit_ledge:{name:'悬腿坐屋檐',label:'悬腿坐',drop:.757},
 crouch:{name:'蹲姿观察',label:'蹲下',drop:.444},
 kneel_wish:{name:'单膝轻跪',label:'轻跪',drop:.418},
 lean_sky:{name:'撑手仰望',label:'撑手仰望',drop:.752},
 tiptoe:{name:'踮脚张望',label:'踮脚',drop:-.035},
 hover_sit:{name:'空中侧坐悬停',label:'空中侧坐',drop:0}
}
export const expressions={smile:'微笑',puff:'鼓腮',surprise:'惊讶',closed:'闭眼'}
export const samples={mint_cone:'薄荷筒',sparkler_stick:'仙女棒',paper_umbrella:'星纹伞',festival_fan:'折扇'}
export const softSpan=.36
const own=(list,id)=>typeof id==='string'&&Object.hasOwn(list,id)
const clampTime=v=>clamp(v,0,1)

export class PoseTrack{
 constructor(actor,air=false){
   this.actor=actor
   this.air=air
   this.reset()
 }
 reset(){
   this.age=0;this.id='stand';this.weights={};this.source=null
   this.rise=0;this.pendingSeat=null
   this.preview=this.face=this.emotion='';this.action=this.ledge=null
 }
 get name(){return this.id==='stand'&&this.air?'自由悬停':stances[this.id].name}
 get roof(){return this.actor.roof||null}
 get holding(){return this.id!=='stand'||!!this.source||!!this.pendingSeat}
 get active(){return this.holding||!!(this.preview||this.face||this.emotion||this.action)}
 set(id){
   if(this.roof?.standOnly&&id!=='stand')return false
   if(!own(stances,id)||id!=='stand'&&this.air!==(id==='hover_sit'))return false
   this.pendingSeat=null
   if(id===this.id)return true
   const a=this.actor
   // The E hint appears as the feet touch down. Keep one early press
   // through the landing, then probe the original ledge again.
   if(id==='sit_ledge'&&a.roof&&a.landing!=null&&a.findLedge?.()){
     this.pendingSeat=a.roof
     return true
   }
   if(id!=='stand'){
     if(a.landing!=null||a.ascent||a.aboard||a.actor?.aboard)return false
     if(id==='sit_ledge'){
       const landing=a.findLedge?.()
       if(!landing)return false
       this.ledge=landing
     }
     a.stop(true)
     if(!this.air)a.facing=null
   }
   this.source=this.weights
   // Replant both feet before changing support, including a rise onto
   // tiptoes. This lets the forearms clear the skirt on their way out.
   this.rise=id!=='stand'&&Object.keys(this.source).some(v=>v!==id)?.30:0
   this.id=id;this.age=0
   return true
 }
 overlay(kind,id){
   const options=kind==='preview'?samples:kind==='face'?expressions:null
   if(!options||id&&!own(options,id))return false
   this[kind]=this[kind]===id?'':id
   this.emotion=''
   return true
 }
 gesture(id){
   const info=responses.find(([key])=>key===id)
   if(!info)return false
   this.action={id,age:0,p:0,weight:0,span:info[3]}
   return true
 }
 react(item){
   this.emotion=''
   if(this.action?.reaction)this.action=null
   if(!item)return
   const {emotion,pose}=item
   if(['happy','shy','think','surprise','calm'].includes(emotion))this.emotion=emotion
   if(pose==='wave'||pose==='peace'){
     this.gesture(pose)
     this.action.reaction=true
   }else if(['sit_ledge','crouch','lean_sky'].includes(pose))this.set(pose)
 }
 release(){
   this.preview=this.face=this.emotion=''
   this.action=null
   this.set('stand')
 }
 tick(dt,moving=false){
   if(moving&&this.active)this.release()
   if(this.pendingSeat&&this.actor.landing==null){
     const roof=this.pendingSeat
     this.pendingSeat=null
     if(this.actor.roof===roof)this.set('sit_ledge')
   }
   const action=this.action
   if(action){
     action.age+=dt
     action.p=clampTime(action.age/action.span)
     action.weight=smooth(action.p*9)*smooth((1-action.p)*9)
     if(action.p===1)this.action=null
   }
   this.age+=dt
   if(!this.source)return false
   const k=smooth((this.age-this.rise)/softSpan),weights={}
   const up=this.rise?smooth(this.age/this.rise):k
   // Keep an interrupted transition continuous. Always interpolate from
   // the last sampled weights, including a half-completed sit or stand.
   for(const [id,v] of Object.entries(this.source))if(v*(1-up)>0)weights[id]=v*(1-up)
   if(this.id!=='stand'&&k>0)weights[this.id]=(weights[this.id]||0)+k
   this.weights=weights
   if(k===1){
     this.source=null
     if(!weights.sit_ledge)this.ledge=null
   }
   return this.holding&&this.id==='stand'
 }
 sample(){
   if(!this.active)return null
   const {weights,id,face,emotion,preview,action,ledge}=this
   let drop=0,strength=0
   for(const [key,v] of Object.entries(weights)){
     drop+=stances[key].drop*v
     strength+=v
   }
   return {id,weights,face,emotion,preview,action:action&&{...action},drop,strength:clampTime(strength),
     ledge:ledge?.p||null,time:this.actor.time}
 }
}

export function stageFoot(hero,s){
 if(!s?.strength)return hero
 let p=hero.p.slice()
 if(s.weights.sit_ledge&&s.ledge){
   const k=s.weights.sit_ledge
   const [x,y,z]=s.ledge
   const rise=z+groundPivot-p[2]
   const high=smooth(rise/.54)
   p=blend(p,[x,y,z+groundPivot],k)
   p[2]+=high*rise*(smooth(k*1.64)-k)
   // Lift over the edge on the approach and bring the soles back over
   // the last secure support before putting the player's weight on them.
   p[2]+=.125*Math.sin(k*Math.PI)
 }
 p[2]-=s.drop
 return {...hero,p}
}
