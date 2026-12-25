import {add,blend,clamp,coords,flat,mix,smooth} from '../sim.js'
import {groundPivot,groundPose,restPitch} from '../gait.js'
import {attachHands,solveArm} from '../gestures.js'
import {shift,visitorPose} from '../stance.js'
import {seatPose,seatDrop} from '../toys/seat-pose.js'
import {seatHeight} from '../toys/seat-sites.js'

const {sin,PI,abs,max}=Math
const hidden=new Set(['06c_staff'])
const sides=[-1,1]
const TAU=PI*2
const gaitAt=(time,phase=0,amount=0)=>({time,phase,amount,travel:true})
const step=(side,lateral,forward,lift,pitch=restPitch)=>({side,u:0,t:0,lateral:side*lateral,forward,lift,pitch})
const joint=(base,s)=>base.joints[s<0?'Right':'Left']
const action=(name,recital,gait)=>({action:name,recital,gait,hidden})

// The supporting sole holds its rung for half a cycle. The other sole
// pulls away, clears the next bar, and returns before weight transfers.
function rungAt(phase){
 const u=phase-Math.floor(phase),support=u<.5
 const swing=support?0:sin(2*PI*(u-.5))
 return {swing,high:support?1-2*u:smooth(2*u-1)}
}
function rungSpan(dz){
 const count=max(1,Math.round(abs(dz)/.285))
 return {count,pitch:abs(dz)/count}
}
function lastHold({site,index}){
 let phase=0
 // Preserve which side was planted across consecutive ladder segments,
 // including an odd number of steps at the end of the previous section.
 for(let k=index;k>=0&&site.climb[k].kind==='ladder';k--){
   const dz=site.climb[k].p[2]-(site.climb[k-1]?.p||site.start)[2]
   phase+=.5*rungSpan(dz).count*Math.sign(dz)
 }
 return phase
}
function grasp(s,phase){
 const {swing,high}=rungAt(phase)
 const y=-22+144*high
 const reach=[s*(85+10*swing),y,138-32*swing]
 const arm=solveArm(s,reach,[-s*.07,.85,.53],[0,-.46,.92],false,[s*1.08,-.82,-.31])
 arm.val=[.61,.72,.77,.81,.78].map((x,i)=>x-swing*(i?.43:.17))
 return arm
}
function opening(s,fold,u,kind){
 const support=kind==='ledge'
 const arm=solveArm(s,support?
   [s*(111+62*u),-14-105*u,124-70*u]:
   [s*(209+30*fold),-80+58*fold+20*s,36+58*s*(1-u)],
   [-s*(support?.12:-.76),support?-.14:-.61,.76],
   [0,-1,-.22],false,[s*.9,-1,-.52])
 arm.val=[.49,.23,.18,.24,.31]
 return arm
}

export function climbStep(snapshot,skin){
 const {clock,stage:s}=snapshot
 const {site,index}=snapshot
 const dz=s?s.b[2]-s.a[2]:site.climb[index].p[2]-(site.climb[index-1]?.p||site.start)[2]
 const u=s?.u||0
 const climb=dz<0?-1:1
 const {count,pitch}=rungSpan(dz)
 const phase=lastHold(snapshot)+(s?.path||0)*count*.5*climb
 const begin=!s||s.hang?1:smooth((s.elapsed-s.approach)/(s.launch-s.approach+.12))
 const finish=dz<0&&snapshot.index+2===snapshot.site.climb.length?1-smooth((u-.82)/.18):1
 const weight=begin*finish
 const gait=gaitAt(clock,phase)
 const steps=sides.map(side=>{
   const {high,swing}=rungAt(phase+(side>0?.5:0))
   return step(side,mix(.072,.113,weight),mix(side*-.022,.128-.105*swing,weight),
     (pitch*high+.025*swing)*weight,mix(restPitch,-.25-.26*swing,weight))
 })
 const posture={lean:.066*weight,twist:.047*sin(TAU*phase)*weight,dip:.036*weight}
 const key=groundPose({...gait,steps,posture})
 const base=visitorPose({gait,recital:key},skin,'free')
 const pose={...base.pose},arms={}
 for(const side of sides){
   const hand=grasp(side,phase+(side<0?.5:0))
   arms[side]=shift(joint(base,side),hand,weight,side*.22,.13)
 }
 pose.Head={...pose.Head,x:mix(pose.Head.x,climb<0?.26:-.247,weight),
   y:-posture.twist+.064*sin(3.7*clock),z:.024*sin(TAU*phase)}
 pose['01_back_veil']={x:.173*weight,y:0,z:0}
 pose['02_back_hair']={x:.25*weight,y:0,z:.042*sin(TAU*phase)}
 pose['04c_skirt']={x:-.172*weight,y:0,z:.038*sin(TAU*phase)}
 const parts=attachHands(pose,arms,weight,base.blink,false)
 return action('climbStep',{...base,...parts,hem:1-weight},gait)
}

export function ledgeVault(snapshot,skin){
 const {clock,stage:s}=snapshot,u=s.u||0
 const ready=s.kind==='board'?smooth(u/.19):smooth(s.elapsed/s.launch)
 const push=sin(PI*u),bend=ready*(1-smooth(u/.19))+.88*sin(PI*clamp((u-.77)/.23,0,1))
 const grab=s.hang?1-smooth(u/.39):0
 const weight=smooth(ready)*smooth((1-u)/.18)
 const gait=gaitAt(clock)
 const steps=sides.map(side=>{
   const lead=side<0
   const tuck=lead?sin(PI*smooth(u/.88)):sin(PI*smooth((u-.13)/.87))
   return step(side,.084,mix(-side*.021,lead?.193:-.213,push),
     (lead?.256:.135)*tuck,restPitch+(lead?.29:.76)*tuck)
 })
 const posture={lean:.238*push+.162*bend,twist:.087*sin(2*PI*u),dip:.099*bend}
 const key=groundPose({...gait,steps,posture})
 const base=visitorPose({gait,recital:key},skin,'free')
 const pose={...base.pose},arms={}
 for(const side of sides){
   const open=opening(side,push,u,s.kind)
   const hold=grab?shift(open,grasp(side,lastHold(snapshot)+(side<0?.5:0)),grab):open
   arms[side]=shift(joint(base,side),hold,max(weight,grab),side*.17)
 }
 pose.Head={...pose.Head,x:-.166*push-.21*grab+.091*bend,y:-posture.twist*.55}
 pose['01_back_veil']={x:.36*push+.13*grab,y:0,z:0}
 pose['02_back_hair']={x:.584*push+.17*bend+.26*grab,y:0,z:.051*push}
 pose['04c_skirt']={x:-.19*push,y:0,z:.045*push}
 const parts=attachHands(pose,arms,weight,base.blink,false)
 return action('ledgeVault',{...base,...parts,hem:1-weight,smile:.61*push},gait)
}

export function rooftopSit(snapshot,skin){
 const {chair:r,site,clock}=snapshot
 const pose=site.seat,u=r.elapsed/r.length,walk=smooth(u/.57),sit=smooth((u-.47)/.53)
 const seat={...pose,id:site.id+'_perch',base:add(pose.p,[0,0,-seatHeight]),top:pose.p,width:.51}
 const stand=coords(pose.p,pose.yaw,-.18)
 const p=blend(blend(r.from,stand,walk),coords(seat.base,seat.yaw,.058),sit)
 p[2]+=groundPivot-seatDrop*sit
 const stepTime=flat(r.from,stand)*walk/1.13
 const snap={seat,seed:site.id==='tea'?1:0,clock,time:r.time,sit,move:.56*sin(PI*walk),stride:stepTime}
 const result=seatPose(snap,skin)
 result.recital.bench=seat
 if(result.action==='swing'){
   const head=result.recital.pose.Head
   head.x-=.12*sit
 }
 return {...snap,...result,p,hidden,gait:gaitAt(clock)}
}

// The climbing snapshot is kept with the still. It can be re-dressed
// without moving the feet, advancing the body, or changing the town clock.
export function poseFrame(f,skin){
 const snap=f.climb
 const {p,yaw,clock,stage:s,chair,aboard}=snap
 const approach=s&&s.elapsed<s.approach
 const raised=chair||s||snap.hang
 let foot=add(p,[0,0,groundPivot]),gait=gaitAt(clock),recital
 if(raised){
   let pose
   if(chair)pose=rooftopSit(snap,skin)
   else if(approach){
     const u=s.elapsed/s.approach
     gait=gaitAt(clock,flat(s.start,p)/1.24,.61*sin(PI*u))
     pose=action('approach',visitorPose({gait,recital:groundPose(gait)},skin,'free'),gait)
   }else if(!s||s.kind==='ladder')pose=climbStep(snap,skin)
   else pose=ledgeVault(snap,skin)
   f.seat=pose;recital=pose.recital;gait=pose.gait
   foot=pose.p||foot
 }else{
   // On flat roof tiles the ordinary casting, prop and hand pipelines own
   // the upper body again. Avoid probing street-level height under a deck.
   const normal=f.hero?.gait||{}
   gait.action=normal.action||null
   const roll=aboard?.12*sin(clock*3.67):0
   const settle=smooth(1-snap.past/.29)
   recital=groundPose({...gait,turn:roll,posture:{lean:.093*settle,twist:0,
     dip:.047*settle+(aboard?.012*(1+sin(clock*3.67)):0)}})
 }
 const facing=f.photo&&!raised?f.hero.yaw??yaw:yaw
 f.hero={...f.hero,p:foot,yaw:facing,flight:0,bank:0,size:1,recital,gait,grip:'free'}
 f.walk.gait=gait
}
