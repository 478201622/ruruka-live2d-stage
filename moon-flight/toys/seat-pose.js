import {add,blend,mix,smooth,random} from '../sim.js'
import {groundPose,restPitch} from '../gait.js'
import {attachHands,solveArm} from '../gestures.js'
import {shift,visitorPose} from '../stance.js'
import {rigid,transform} from '../pilot.js'
import {times} from '../ornaments.js'
import {carryObject,point,S} from '../trinkets/poses.js'
import {seatHeight} from './seat-sites.js'

const {sin,cos,PI}=Math
const arc=(t,a,b,c,d)=>smooth((t-a)/(b-a))*smooth((d-t)/(d-c))
const keyMatrix=(node,height)=>rigid(add([0,height*S,0],node.t||[0,0,0]),node.x,node.y,node.z)
// The pelvis is 97 drawing units below Body. Allow the cloth and the
// back of the thigh 37 units of padding above the physical cushion.
export const seatDrop=(537.7-97-37)*S-seatHeight

// A shuffled trio provides variety without two identical consecutive
// movements. The same time and nonce work in reflections and photographs.
const actions=['swing','tea','sparkler']
export function seatAction(seed,time){
 const k=Math.floor(time/8),index=k%3
 const first=seed%3
 const reverse=random(seed^Math.imul(Math.floor(k/3),0x91f7a5))()<.5
 return actions[(first+(index&&reverse?3-index:index))%3]
}
function seatedFeet(sit,swing,t){
 return [-1,1].map(side=>{
   const a=side*sin(3.92*t+.13*sin(1.1*t))
   const tilt=.018+.058*sin(t*1.37)+swing*(.088+.262*a)
   // Keep each shin at its real length as the knees drop onto the seat.
   const forward=.369+.352*sin(tilt)
   const lift=seatDrop+.076+.352*(1-cos(tilt))
   return {side,t:0,u:0,lateral:side*mix(.068,.062,sit),
     forward:mix(-side*.0263,forward,sit),lift:lift*sit,pitch:restPitch+(.312-.74*tilt)*sit}
 })
}
function lap(side,t,daily){
 const j=solveArm(side,[side*70,(daily?-113:-115)+1.24*sin(1.57*t),119],
   [-side*.55,-.18,.89],[-side*.1,-1,-.27],false,[side*.94,-.92,-.41])
 j.val=[.62,.8,.76,.73,.64]
 return j
}
function teaPose(pose,arms,drink,lift,t,toast=0){
 const lips=times(point(keyMatrix(pose.Head,71),[0,26.5,57.3]),1/S)
 const angle=-.33*drink
 const rim=[0,22*cos(angle)+25*sin(angle),22*sin(angle)-25*cos(angle)]
 const sip=add(lips,rim,-1)
 const centre=toast?[toast*22,-26,189]:blend([0,-50+2.2*sin(t*1.48),125],sip,drink)
 centre[2]+=18*sin(PI*drink)
 // Place the thumb pads on either side of the rim. The wrists pivot
 // with the teacup so neither palm changes sides when taking a sip.
 for(const s of [-1,1]){
   const wrist=add(centre,[s*42,-12-4*drink,-21+3*drink])
   const j=solveArm(s,wrist,[-s*.26,.18+.13*drink,.97],[-s,.02,-.2],false,[s*.83,-1,-.34])
   j.val=[.67,.66,.59,.55,.53]
   arms[s]=shift(arms[s],j,lift,.04*s,.048)
 }
 const local=transform(keyMatrix(pose.Body,566),rigid(times(add(centre,[0,97,0]),S),angle,0,0))
 return {id:'cup',local,t,opacity:smooth((lift-.66)/.33)}
}

// The visitor's mug uses the same scale and grip as the existing tea prop.
// Only the optional standing toast is reserved here; switching the pose
// in the finder immediately gives the player both hands back.
export function toastPose(hero,skin,t,side){
 const base=visitorPose(hero,skin,'free'),pose={...base.pose}
 const arms={[-1]:base.joints.Right,1:base.joints.Left}
 const prop=teaPose(pose,arms,0,1,t,side)
 pose.Head={...pose.Head,x:.084,y:-side*.212,z:side*.064}
 const parts=attachHands(pose,arms,0,.08,false)
 return {recital:{...base,...parts,smile:.81},prop}
}

export function seatPose(snap,skin,drift=0){
 const {seed,sit,move,stride}=snap
 const time=snap.time+drift,clock=snap.clock+drift
 const action=seatAction(seed,time),t=time%8
 // A seated tea break loops with the cup in both hands. Street seats
 // still put the cup down before the next randomly chosen action.
 const hold=(snap.keepCup?1:arc(t,0,.84,7.16,8))*smooth((sit-.4)/.6)
 const swing=action==='swing'?hold:0
 const tea=action==='tea'?hold:0
 const spark=action==='sparkler'?hold:0
 const drink=tea*arc(t,2.01,3.12,3.81,4.95)
 const gait={time:clock,phase:stride,amount:move,travel:true}
 const key=groundPose({
   ...gait,steps:sit?seatedFeet(sit,swing,clock):null,
   posture:{lean:.046*sit+.17*sin(PI*sit)+.067*drink,twist:0,dip:0}
 })
 const base=visitorPose({gait,recital:key},skin,'free')
 if(!sit)return {recital:base,action:null,prop:null}
 const pose={...base.pose}
 const head=pose.Head
 pose.Head={...head,x:mix(head.x,-.056+.017*sin(clock*.81)+.194*drink,sit),
   y:mix(head.y,.116*sin(clock*.61)-.24*spark,sit)*(1-drink),
   z:mix(head.z,.043*cos(clock*.91)+.048*swing,sit)}
 pose['02_back_hair']={x:.15*sit+.018*sin(clock*1.36),y:0,z:.021*sin(clock*.77)}
 pose['01_back_veil']={x:.12*sit,y:0,z:0}
 pose['04c_skirt']={x:-.018,y:0,z:0}
 const arms={}
 for(const side of [-1,1]){
   const limb=base.joints[side<0?'Right':'Left']
   arms[side]=shift(limb,lap(side,clock,skin==='daily'),smooth(sit/.92),side*.14,.1)
 }
 let prop=null
 if(tea>0)prop=teaPose(pose,arms,drink,tea,clock)
 if(spark>0){
   // Reuse the same cylindrical grip and palm socket as the standing item.
   const f={walk:{},hero:{gait:{time:clock},recital:{...base,pose}}}
   const held=carryObject(f,{grip:'free',id:skin},{hand:'sparkler_stick'})
   arms[-1]=shift(arms[-1],held.recital.joints.Right,smooth(spark/.76),-.15,.092)
   arms[-1].socket=spark>=.75
   prop={id:held.id,local:held.local,t:clock,opacity:smooth((spark-.76)/.24)}
 }
 const blink=Math.max(base.blink,.91*drink)
 const parts=attachHands(pose,arms,0,blink,false)
 const smile=Math.max(base.smile||0,.53*swing,.73*spark,.86*tea*arc(t,3.71,4.36,5.21,6.53))
 return {recital:{...base,...parts,smile,hem:1-sit,seated:sit},prop,action}
}
