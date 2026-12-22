// One response per input. This state belongs to the current view, never to
// the puzzle, history, save data or replay. Do not queue idle performances.
import {airborne,gesturePose,responses} from './gestures.js'
import {rideGesture} from './paper-ride.js'
const durations=new Map(responses.map(([id,,,duration])=>[id,duration]))
const zero=[0,0,0]
const mix=(a,b,u)=>a+(b-a)*u
// Both meshes extend from the cuff along local +Y. They share a
// wrist frame even though the rod itself runs along local +X.
const lengthOf=k=>k.extension??(k.pose['Right grip'].scale>.5?1:0)
const joint=(key,id)=>id==='Right wrist'&&lengthOf(key)>0?key.pose['Right grip']:key.pose[id]||{}
const dot=(a,b)=>a.reduce((n,x,j)=>n+x*b[j],0)
function rotation(a,b,u,prev){
 // Near a half turn either arc is short. Follow the previous frame so
 // a moving target cannot change direction halfway through a gesture.
 const d=dot(a,b)
 const bridge=prev&&Math.abs(d)<.28?dot(a,prev)*dot(b,prev):d
 const sign=bridge<0?-1:1
 let left=1-u,right=u
 if(Math.abs(d)<.88){
   const angle=Math.acos(d*sign)
   left=Math.sin((1-u)*angle)
   right=Math.sin(u*angle)
 }
 const q=a.map((x,j)=>x*left+sign*b[j]*right),len=Math.hypot(...q)
 return q.map(x=>x/len)
}
function crossfade(from,to,u,last){
 if(!from||u>=1)return to
 if(u<=0)return from
 u=u*u*(3-2*u)
 const vector=(a,b)=>a.map((v,k)=>mix(v,b[k],u))
 const pose={},fingers={}
 for(const id of new Set([...Object.keys(from.pose),...Object.keys(to.pose)])){
   const a=joint(from,id),b=joint(to,id)
   if(a.q&&b.q){
     pose[id]={q:rotation(a.q,b.q,u,last&&joint(last,id).q),scale:b.scale}
   }else pose[id]={x:mix(a.x||0,b.x||0,u),y:mix(a.y||0,b.y||0,u),z:mix(a.z||0,b.z||0,u),
     t:vector(a.t||zero,b.t||zero),scale:b.scale}
 }
 // Open a supporting arm away from the waist as it uncups. A straight
 // joint interpolation takes the forearm through the flared hem.
 const crossed=from.joints?.Left?.brace||0
 if(crossed){
   const half=.10*crossed*Math.sin(u*Math.PI)
   // Shoulder-local axis (-.6, 0, .8) adds forward lift as well as clearance.
   const c=Math.cos(half),s=Math.sin(half),a=-.6*s,b=.8*s
   const arm=pose['Left shoulder'],[x,y,z,w]=arm.q
   arm.q=[c*x+a*w-b*y,c*y+b*x-a*z,c*z+a*y+b*w,c*w-a*x-b*z]
 }
 for(const [id,w] of Object.entries(to.fingers))fingers[id]=vector(from.fingers[id],w)
 // Preserve a partially revealed rod if the user taps again mid-transition.
 const start=lengthOf(from),end=lengthOf(to)
 const progress=start<end?Math.max(0,(u-.78)/.22):Math.min(1,u/.22)
 const extension=mix(start,end,progress)
 const socket=pose['Right grip']
 socket.scale=extension>0?1:.0001
 if(extension>0)socket.q=pose['Right wrist'].q
 pose['Right wrist'].scale=extension>0?.0001:1
 return {pose,extension,reach:0,fingers,cape:vector(from.cape,to.cape),blink:mix(from.blink,to.blink,u),mouth:u<.5?from.mouth:to.mouth}
}
export class Reactions{
 index=0
 current=null
 last=null
 clear(){this.current=this.last=null}
 play(time,id){
   if(!id){id=responses[this.index][0];this.index=(this.index+1)%responses.length}
   this.current={id,time,from:this.last}
 }
 apply(hero,time,travel,paperIdle=null){
   const r=this.current
   if(!r)return
   if(travel&&!r.ending){
     if(!this.last){this.clear();return}
     this.current={ending:true,from:this.last,time}
     return this.apply(hero,time,true,paperIdle)
   }
   const dt=Math.max(0,time-r.time),duration=r.ending ? .24 : durations.get(r.id)
   if(dt>=duration){this.clear();return}
   const idle=paperIdle||(()=>airborne({...hero,...hero.cues,carry:hero.grip==='carry',time:hero.poseTime??time}))
   if(r.ending)this.last=crossfade(r.from,idle(),dt/duration,this.last)
   else{
     let key=gesturePose(r.id,dt/duration)
     if(paperIdle)key=rideGesture(key)
     if(dt<.25)key=crossfade(r.from||idle(),key,dt/.25,this.last)
     if(dt>duration-.27)key=crossfade(key,idle(),1-(duration-dt)/.27,this.last)
     this.last=key
   }
   hero.recital=this.last
 }
}
