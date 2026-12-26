// Arm overrides only. Preserve measured foot contacts, knee shapes, head,
// blink and the active gesture on all three outfits.
import {attachHands,solveArm,turnPalm,turnBasis,relative,quaternion,upperLength,foreLength} from './gestures.js'
import {add,blend,clamp,mix,smooth,unit} from './sim.js'
import {reachTarget} from './flight.js'
import {handPoses} from './handpose.js'
export {stances} from './motion/postures.js'
const {sin,cos,PI}=Math
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0)
const project=(v,n)=>unit(add(v,n,-dot(v,n)))
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const apply=(basis,v)=>basis.reduce((p,col,i)=>add(p,col,v[i]),[0,0,0])

// Only animate the parts that are at rest. The walk/flight clock is
// sampled by value, so a photo or a reflection gets exactly the same pose.
const arc=(t,a,b,c,d)=>smooth((t-a)/(b-a))*smooth((d-t)/(d-c))
function relax(time,s){
 const t=(time+(s>0?0:8.7))%23.6
 return arc(t,2.8,3.72,4.32,5.68)-.74*arc(t,12.64,13.51,14.02,15.16)
}
export function expression(key,time,weight=1){
 if(!weight)return key
 const t=time%29.7
 const near=arc(t,2.34,3.62,4.38,5.96),far=arc(t,14.6,15.98,16.68,18.12)
 const glance=weight*(arc(t,2.18,3,4.01,5.1)-arc(t,14.48,15.17,16.57,17.33))
 const smile=weight*(arc(t,4.05,4.89,5.61,6.73)+.89*arc(t,22.1,22.77,23.57,24.91))
 const pose={...key.pose},head=pose.Head
 if(head&&!head.q)pose.Head={...head,x:(head.x||0)+weight*(.036*near-.022*far)-.019*smile,
    y:(head.y||0)+weight*(.061*near-.052*far),z:(head.z||0)+.032*smile+weight*(.042*near-.039*far)}
 for(const s of [-1,1]){
   const eye=s<0?'11_iris_L':'12_iris_R',brow=s<0?'15_brow_L':'16_brow_R'
   const lift=weight*(.85-.44*s)*far+.64*smile
   pose[brow]={...pose[brow],z:-s*.048*smile,t:[0,.00192*lift,0]}
   pose[eye]={...pose[eye],t:[.00168*glance,.00081*weight*(far-near),-.00058*s*glance]}
 }
 return {...key,pose,smile,blink:Math.max(key.blink||0,.16*smile+.10*weight*near)}
}
// At rest the thumb is nearest the front of the thigh. Rotate each digit
// about its own knuckle so the fingers settle together without shortening.
const knuckles=[['Thumb',5.8,6.3,.278],['Index',10.7,30,.134],['Middle',3.5,31,.014],
 ['Ring',-3.7,30.6,-.05],['Pinky',-10.5,27.5,-.144]]
export function settleFingers(pose,carry,weight){
 for(const s of [-1,1]){
   if(s<0&&carry)continue
   const name=s<0?'Right ':'Left '
   for(const [id,x,y,turn] of knuckles){
     if(!weight){delete pose[name+id];continue}
     const z=-s*turn*weight,dx=-s*x,c=1-cos(z),sn=sin(z)
     pose[name+id]={z,t:[.00192*(dx*c+y*sn),.00192*(y*c-dx*sn),0]}
   }
 }
}

function lower(s,breath,daily,time){
 const roll=relax(time,s),drift=sin(1.31*time+s*.65)
 // Set the depth from the side seam. Solve the drop on a slightly bent
 // arm instead of lifting the wrist in front of the bell of the skirt.
 const x=(daily?123:137)-1.7*s+1.1*drift+1.8*roll,z=12-4.1*s+1.6*drift+3*roll
 const span=upperLength+foreLength-3.24+.24*breath-.56*roll
 const wrist=[s*x,-Math.sqrt(span*span-(x-63)**2-(z+18)**2),z]
 const out=fore=>blend(fore,[-s*.035,-1,-.08],.645+.046*roll)
 const arm=solveArm(s,wrist,out,[-s,-.02,-.274+.057*roll],false,[s*.76,0,-1])
 arm.val=[.866,.83,.79,.739,.693].map((n,i)=>n+(.042+.020*i)*relax(time-i*.086,s)+.016*sin(1.8*time+s*.84-i*.42))
 return arm
}

function atSide(breath,motion,run,swing,spread,ride=false){
 const step=motion*swing
 const flow=smooth(Math.max(motion,spread))
 const rest=ride?[-171,-115+1.65*breath,110]:[-174,-153+.84*breath,64]
 const wrist=blend(rest,[-192-6*motion-3*step-12*spread,-94+2*breath+13*motion+6*run*motion+4*step+19*spread,106+11*step-9*motion],flow)
 const j=solveArm(-1,wrist,[0,1,0],[0,0,1],false,blend([-.71,-.24,-1],[-.66,-1,-.43],ride?1:flow))
 // The rod rests alongside the shoe. Its local X axis runs along the
 // shaft, not the direction of the forearm. Keep the wrist neutral.
 const fore=j.lower[1].map(x=>-x)
 const target=unit(blend(ride?[-.094,1,.103]:[-.29,1,.18],[.217+.018*step-.155*spread,1,.026+.062*step+.058*motion],flow))
 const side=clamp(dot(target,fore),mix(-.48,-.026+.08*spread,flow),.48)
 const x=add(fore.map(u=>side*u),project(target,fore),Math.sqrt(1-side*side))
 const y=project(fore,x)
 j.palm=[x,y,cross(x,y)]
 j.rotations[2]=quaternion(relative(j.lower,j.palm))
 j.val=handPoses.fist
 j.socket=true
 return j
}

// Keep the handle in the fist and let the closed canopy hang outside
// the skirt. The fitted grip points along local X, the knuckles along Y.
function shaftArm(s,wrist,axis,pole){
 const arm=solveArm(s,wrist,[0,1,0],[0,0,1],false,pole)
 const fore=arm.lower[1].map(x=>-x)
 const y=project(fore,axis)
 arm.palm=[axis,y,cross(axis,y)]
 arm.rotations[2]=quaternion(relative(arm.lower,arm.palm))
 arm.val=handPoses.fist
 arm.socket=true
 return arm
}
function byHandle(breath,motion,run,swing,spread,daily){
 const step=motion*swing,wind=smooth(Math.max(motion,spread))
 const base=daily?[-132,-152+.9*breath,62]:[-164,-145+.9*breath,67]
 const moving=[(daily?-158:-182)-7*run-5*step-14*spread,-112+10*step+18*run+14*spread,100+14*step-6*run]
 const wrist=blend(base,moving,wind)
 const axis=unit([.162+.057*wind+.025*step,1,mix(daily?.142:.19,daily?.104:.115,wind)+.026*wind+.016*breath])
 return shaftArm(-1,wrist,axis,[-.44,-1,-.61])
}

// The upper and lower fists use the same shaft. Start with desired palm
// contacts and solve the socket offset back to the wrist, including roll.
export function braceParasol(key,{time=0,amount=0,phase=0}={}){
 const step=amount*sin(2*PI*phase),breath=sin(2*PI*time/3.2)
 const axis=unit([.664+.05*step,.792,-.172-.055*amount])
 const lower=[-17-6*step,-79+2*breath+11*amount,174+3*step]
 const gap=58,arms={}
 for(const s of [-1,1]){
   const point=add(lower,axis,s>0?gap:0)
   const pole=[s*.43,-1,-.22]
   let wrist=add(point,[0,0,1],-25),arm
   for(let i=0;i<9;i++){
     arm=shaftArm(s,wrist,axis,pole)
     const offset=apply(arm.palm,[9.72,22.89488,-s*11.89903])
     wrist=add(point,offset,-1)
   }
   arms[s]=arm
 }
 const take=attachHands({...key.pose},arms,0,key.blink,key.mouth)
 take.pose['Side staff']={t:[gap*.00192,0,0]}
 return {...key,...take,twoHanded:false,pairedGrip:true}
}

export function shift(a,b,t,clearance=0,lift=0){
 if(t<=0)return a
 if(t>=1)return b
 const shoulder=a.shoulder,upper=turnBasis(a.upper,b.upper,t)
 // Swing the whole chain around the lip of the skirt on the way out
 // and in. The same rotation carries both bones and the palm.
 if(clearance){
   const angle=clearance*4*t*(1-t)
   const c=cos(angle),s=sin(angle)
   for(const v of upper)[v[0],v[1]]=[c*v[0]-s*v[1],s*v[0]+c*v[1]]
 }
 if(lift){
   const angle=-lift*4*t*(1-t)
   const c=cos(angle),s=sin(angle)
   for(const v of upper)[v[1],v[2]]=[c*v[1]-s*v[2],s*v[1]+c*v[2]]
 }
 const local=turnBasis(relative(a.upper,a.lower),relative(b.upper,b.lower),t)
 const lower=local.map(v=>apply(upper,v))
 const elbow=add(shoulder,upper[1],-upperLength),wrist=add(elbow,lower[1],-foreLength)
 const j={shoulder,elbow,wrist,upper,lower,rotations:[quaternion(upper),quaternion(local)]}
 turnPalm(j,a,b,t)
 j.val=a.val.map((v,i)=>mix(v,b.val[i],t))
 return j
}

export function stance(key,grip,gait={},air=0){
 if(air>=1||!key?.joints||!key.joints.Left)return key
 const {amount=0,run=0,phase=0,time=0,landing,action,armMotion}=gait
 const lift=landing?.spread||0
 const gesture=action?.weight||0
 const motion=armMotion?.amount??amount
 const letGo=smooth(gesture/.32)
 const tailored=(gait.shadow||gait.daily)&&key.joints.Right.brace
 if(letGo===1&&!tailored)return key
 const breath=sin(2*PI*time/3.2)
 const hands={}
 const mixIn=Math.max(smooth(motion/.82),smooth(lift),letGo,air)
 for(const s of [-1,1]){
   let j=key.joints[s<0?'Right':'Left']
   // The onyx bodice has a raised brooch under the thumb. Make room for
   // it and keep the other palm under the elbow as the wrist comes up.
   if(tailored&&j.brace){
     const w=j.brace
     // Cup the puff sleeve with the palm. Reaching all the way across
     // with the wrist would force the supporting upper arm into the placket.
     const offset=gait.shadow?(s<0?[0,0,12]:[0,-1,0]):(s<0?[14,0,4]:[22,-11,5])
     let goal=add(j.wrist,offset,w)
     const span=goal.map((x,i)=>x-j.shoulder[i])
     const maxReach=upperLength+foreLength-.02
     if(Math.hypot(...span)>maxReach)goal=add(j.shoulder,unit(span),maxReach)
     const up=add(j.palm[1],[0,0,s<0&&gait.shadow?-.13:0],w**4)
     const follow=fore=>blend(up,fore,.5*w*(1-w))
     const a=solveArm(s,goal,follow,j.palm[2],false,j.elbow.map((v,i)=>v-j.shoulder[i]))
     j={...a,val:j.val}
   }
   if(grip==='carry'&&s<0){
     const cycle=-cos(2*PI*phase-.08+.52*run)
     const side=gait.parasol?byHandle(breath,motion,run,cycle,lift,gait.daily):
       atSide(breath,motion,run,cycle,lift,gait.ride)
     hands[s]=shift(side,j,Math.max(air,letGo))
     hands[s].socket=air>0||letGo<.02
   }else{
     const room=mix(.223,.362,smooth(gesture/.16))
     const arc=gait.daily?0:room*s*smooth((j.wrist[2]-3)/92)*smooth((207-s*j.wrist[0])/52)
     hands[s]=shift(lower(s,breath,gait.daily,time),j,mixIn,arc)
   }
 }
 const rest=attachHands({...key.pose},hands,0,key.blink,key.mouth)
 rest.relaxed=1-mixIn
 if(rest.relaxed)settleFingers(rest.pose,grip==='carry',rest.relaxed)
 // Let the fabric relax a little later than the hands on departure.
 rest.hem=1-Math.max(smooth(motion),smooth(lift),letGo,air)
 // Let the long curls trail clear of the rear arm as it swings back.
 if(!gait.ride&&!gait.daily&&key.feet&&motion){
   const hair=rest.pose['02_back_hair']
   if(hair)rest.pose['02_back_hair']={...hair,x:hair.x+.115*motion*(1-letGo)}
 }
 rest.cape=rest.cape.map((v,i)=>mix(v,key.cape[i],mixIn))
 return expression({...key,...rest},time,gait.loop?0:1-mixIn)
}

export function visitorPose(hero,skin,grip,accessory=skin){
 const {recital,gait}=hero
 const parasol=accessory==='daily'
 if(grip==='staff'&&!gait.action?.weight){
   const held=parasol?braceParasol(recital,gait):fixedGrip(recital,gait)
   return expression(held,gait.time||0,gait.loop?0:1-smooth((gait.amount||0)/.45))
 }
 return stance(recital,grip,{...gait,parasol,daily:skin==='daily',shadow:skin==='shadow'})
}

export function fixedGrip(key,gait){
 const t=gait?.time||0
 // The sculpted palms and the shaft are a single fitted assembly. Replace
 // only the arm tracks, retaining the actual legs and root of the walk.
 const reach=.34+.36*(gait?.amount||0)+.04*sin(t*1.9)
 const {x,y,z,offset}=reachTarget
 return {...key,reach,cape:[0,0],twoHanded:true,pose:{...key.pose,
   Wand:{x:x*reach,y:y*reach,z:z*reach,t:offset.map(n=>n*.00192*reach)}}}
}
