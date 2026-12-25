// The pilot and the folded letter share one frame. Banking rotates around
// the crease under the feet, leaving the route and collision body unchanged.
import {bodyMatrix,rigid,transform} from './pilot.js'
import {groundPose,restPitch,groundPivot} from './gait.js'
import {solveArm,attachHands} from './gestures.js'
import {braceParasol,expression,fixedGrip,stance,shift} from './stance.js'
import {clamp,smooth,add,blend} from './sim.js'
const {sin,abs,max,min}=Math

export function paperRide(frame,skin,time=0,city=null){
 const h=frame.hero
 if(skin!=='daily'||!h||h.gait||frame.walk||frame.photo?.landscape||!(frame.free||frame.board))return null
 const t=h.poseTime??time,open=h.unfold??1,c=h.cues||{}
 const speed=smooth(((h.flight||0)-.03)/.97)*(.47+.53*clamp(h.drive||0,0,1))
 const climb=h.rise==null?(c.climb||0)+(c.lift||0)-(c.dip||0):clamp(h.rise/8,-1,1)
 const scale=h.size||1.07
 // The route tracks the waist. A low skim still needs room for the
 // paper under the shoes. Ignore a deck overhead when passing beneath it.
 const floor=city?.height?.(h.p[0],h.p[1])||0
 const waterline=floor<h.p[2]-.71?floor:0
 const gap=h.p[2]-scale*groundPivot-waterline
 const clear=smooth((gap-.31)/.53)
 const pitch=open*(.14+.86*clear)*clamp(-.049+.062*speed-.224*climb-.081*(c.brake||0)+.014*sin(1.9*t),-.285,.285)
 const roll=open*(.28+.72*clear)*clamp((h.bank||0)*.91+.014*sin(1.64*t+.28),-.348,.348)
 const crouch=clamp(.52*speed+.64*abs(roll)+.31*(c.fold||c.brake||c.coil||0)+.6*(1-open),0,1)
 const balanceHeight=scale*(.085+.235*open+max(0,-pitch)*.82)
 const lift=max(0,balanceHeight-gap)
 const pivot=lift>0?add(h.p,[0,0,lift]):h.p
 const slope=rigid([0,0,0],pitch,0,roll)
 const model=(yaw=h.yaw)=>transform(bodyMatrix(pivot,yaw,scale),slope)
 return {hero:h,t,open,speed,climb,pitch,roll,crouch,model}
}

export function rideBase(r,gear={}){
 const {hero:h,t,speed,roll,pitch,crouch}=r
 const lean=.051+.178*speed-.062*(h.cues?.brake||0)
 const twist=.076+.048*speed
 const posture={lean:lean+(gear.lean||0),twist:twist+(gear.twist||0),
   dip:.018+.062*crouch+(gear.dip||0),balanceRoll:gear.balanceRoll}
 // One shoe forward, one aft. Only the hips, shins and knees take the load.
 const steps=[-1,1].map(side=>({side,lateral:side*.128,forward:-side*.112-.024,lift:0,u:0,pitch:restPitch}))
 const key=groundPose({time:t,travel:true,turn:roll*1.6,look:h.turn||0,steps,posture})
 const p=key.pose
 p.Head.x-=.73*lean+.50*pitch
 p.Head.y-=twist*.71
 p.Head.z-=roll*.37
 const wind=.038+.33*speed+.018*sin(t*3.06)
 p['01_back_veil'].x+=wind*.64
 p['02_back_hair'].x+=wind
 p['Back bow'].x+=wind*.56
 p['04c_skirt'].x-=.028+.066*speed+.009*sin(t*3.06)
 for(const id of ['20_side_lock_L','21_side_lock_R']){
   p[id].x+=wind*.43
   p[id].z-=roll*.16
 }
 return key
}

function balance(s,{t,speed,roll,crouch}){
 const spread=clamp(.21+.54*speed+.41*abs(roll)+.16*crouch,0,1)
 const wrist=[s*(179+52*spread),-145+91*spread+s*29*roll+3*sin(t*2.36+s*.4),61-21*s+speed*(s<0?4:-22)]
 const arm=solveArm(s,wrist,dir=>add(dir,[0,-.18,.07]),blend([-s,-.14,.26],[-s*.14,-1,.21],spread),false,[s*.55,-.86,-1.68])
 arm.val=[.65,.93,.90,.85,.79]
 return arm
}

// Resolve the elbow before a wave or thinking pose enters a crossfade.
// The resulting quaternion-only transitions no longer have joint targets.
export function rideGesture(key){
 return stance(key,'free',{daily:true,action:{weight:1}})
}

export function ridePose(r,grip,accessory){
 const key=rideBase(r)
 const gait={daily:true,parasol:accessory==='daily',ride:true,time:r.t,amount:r.speed,run:0}
 const ready=smooth((r.speed+.44*abs(r.roll))/.55)
 if(grip==='staff'){
   const both=gait.parasol?braceParasol(key,gait):fixedGrip(key,gait)
   return expression(both,r.t,1-ready)
 }
 const h=r.hero
 if(h.recital&&h.grip===grip){
   // A wave or clap can replace the upper body without detaching either shoe.
   const k=h.recital,pose={...key.pose}
   for(const [id,p] of Object.entries(k.pose))if(/^(?:Right |Left |Head$|Wand$|1[56]_brow)/.test(id))pose[id]=p
   return {...key,...k,pose}
 }
 const rest=stance(key,grip,{...gait,amount:0},0)
 const arm=s=>{
   const side=rest.joints[s<0?'Right':'Left']
   if(s<0&&grip==='carry')return gait.parasol?stance(key,grip,gait).joints.Right:side
   return shift(side,balance(s,r),.41+.59*ready)
 }
 const arms=attachHands({...key.pose},{'-1':arm(-1),1:arm(1)},r.speed*.45,key.blink,key.mouth)
 return expression({...key,...arms},r.t,1-ready)
}
