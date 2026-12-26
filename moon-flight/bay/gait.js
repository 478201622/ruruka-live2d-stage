// Distances on the map are metres. In the rig the Y axis points up,
// +Z is the direction of travel and one drawing unit is 1.92 mm.
import {stairFoot} from './stairs.js'
import {attachHands,gesturePose,limb,quaternion,relative,solveArm,turnPalm,turnBasis,upperLength,foreLength} from './gestures.js'
import {handPoses} from './handpose.js'
import {add,blend,sub,clamp,smooth,mix,norm,unit} from './sim.js'
const {PI,sin,cos,atan2,sqrt,max,min,abs}=Math
const tau=PI*2,S=.00192
export const shin=183,groundPivot=553*S
export const soleKeys=[-1.57,-1.34,-1.11,-.88,-.65,-.42,-.19,.04,.27,.5,.73]
export const kneeKeys=[0,.4,.8,1.2,1.6,2,2.4]
// The gallery and the playable character complete the same two steps
// in the time it takes to travel one full stride on level ground.
export const walkSpeed=1.92,runSpeed=4.20
export const strideLength=(run,travel=false)=>travel?mix(1.31,2.42,run):1.034+.762*run
export const walks=[
 ['stand','驻足','Lantern rest',3.2,'双脚落地，双手放松，呼吸带动肩膀和发梢'],
 ['walk','漫步','Moonlit walk',2*strideLength(0,true)/walkSpeed,'足跟着地，脚掌承重，脚尖离地'],
 ['run','轻跑','Petal run',2*strideLength(1,true)/runSpeed,'屈肘提膝，裙摆和后发随步幅摆动']
]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const apply=(m,p)=>m[0].map((_,i)=>m[0][i]*p[0]+m[1][i]*p[1]+m[2][i]*p[2])
function axes(x,y,z){
 const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z)
 return [[c*e,c*f,-d],[b*d*e-a*f,b*d*f+a*e,b*c],[a*d*e+b*f,a*d*f-b*e,a*c]]
}
function weights(theta,keys){
 const v=clamp((theta-keys[0])/(keys[1]-keys[0]),0,keys.length-1)
 return keys.map((_,i)=>max(0,1-abs(i-v)))
}
// Lower hull of the standing boot (depth, forward) relative to the ankle.
// A positive rotation rolls over the ball and then the upturned toe.
export const restPitch=-.349
const sole=[[64.82,-14.04],[64.819,39.9],[64.805,45.534],[63.695,58.759],[63.11,65.669],
 [62.315,72.38],[61.392,78.488],[60.35,83.057],[59.5,86],[58.9,86.6]]
function contact(pitch){
 const a=pitch-restPitch,c=cos(a),s=sin(a)
 let height=-Infinity,forward
 for(const [y,z] of sole){
   const h=y*c+z*s
   if(h>height){height=h;forward=z*c-y*s}
 }
 return {height,forward}
}
const neutralSupport=contact(restPitch).height
// The boot flex target rotates about its ankle. On a stationary tile the
// neutral sole stays parallel to the slope, with the same normal distance
// from the ankle. Also allow for the outer edge on a cross-slope.
export function tilePlant(ground){
 const grade=ground(0,.15)/.15,cross=Math.abs(ground(.15,0)/.15)
 const turn=Math.atan(grade)
 const rim=.021*cross
 return (x,z,side,pitch)=>({
   x,z,pitch:pitch-turn,
   height:ground(x,z)+S*contact(pitch).height*Math.hypot(1,grade)+rim
 })
}
// Arc length accumulated as the support moves around the sole.
const rollAt=(pitch,h)=>(pitch-restPitch)*(neutralSupport+4*contact((pitch+restPitch)*.5).height+h)/6
export function contactOffset(pitch){
 const {height,forward}=contact(pitch)
 return (rollAt(pitch,height)+forward)*S
}
const cycle=t=>t-Math.floor(t)
function strideTarget(side,phase,amount,run,travel,pivot,previous,grade=0){
 const t=cycle(phase+(side>0?.5:0))
 const nominal=.563-.261*run-.023*sin(PI*run)-.055*abs(grade)
 // Deceleration may shorten a stride, but must not put a swinging boot
 // back on the ground. Move toe-off at most 1/6 as fast as the phase
 // so the rear leg can release before the hips travel out of reach.
 const same=previous&&t>=previous.t
 const stance=same?min(nominal,previous.stance+(previous.u?0:(t-previous.t)/6)):nominal
 const u=clamp((t-stance)/(1-stance),0,1)
 // Delay the roll through the forefoot until after the knee has opened.
 // Keep rotating into early swing instead of folding the knee at toe-off.
 const push=smooth((t/stance-mix(.686,.436,run))/mix(.35,.77,run))
   *(1-smooth((u-mix(.11,.37,run))/mix(.62,.453,run)))
 const heel=t<.125?1-smooth(t/.125):smooth((u-.72)/.26)
 const up=max(0,side*pivot)
 const pitch=restPitch+.11*up+amount*(mix(.86,1.01,run)*push-mix(.12,.078,run)*heel)
 // Fold the rear knee early enough to clear the longer running stride.
 const recovery=106*smooth(u/.41)*(1-smooth((u-.5)/.5))+23*sin(PI*min(1,u/.42))**2
 const lift=24*up+amount*mix(39*sin(PI*u)**2*(1+.75*cos(PI*u)),recovery,run)
 const stride=strideLength(run,travel)/S
 const x=side*(35-9*amount-(travel?1:9)*amount*run)
 // After landing the foot retreats at the body's speed. Give the running
 // stride more room behind the hips and ease into forward recovery.
 const lead=(mix(.272,.214,run)+grade*(grade>0?.084:.158))/S
 const swing=smooth(u)-(mix(.02,.056,run)-.01*cos(PI*u))*sin(PI*u)**2
 const remaining=(1-t)**2
 const land=mix(.079,.05,run)*smooth((u-.45)/.5)*remaining/(remaining+mix(.078,.039,run)**2)
 const z=11*up+mix(-side*13.7,lead+(-t+swing-land)*stride,amount)
 return {side,t,stance,u,lateral:x*S,forward:z*S,landing:(1-swing+land)*stride*amount*S,pitch,lift:lift*S}
}

export function travelTargets(phase,amount,run,pivot,previous,grade=0){
 return [-1,1].map((s,i)=>strideTarget(s,phase,amount,run,true,pivot,previous?.[i],grade))
}

// Estimate the grade under the stride. Keep planted feet on their
// actual tread, but let the hips and swinging foot cross several risers.
function terrainProfile(ground){
 // Least squares over 17 samples. The sum of i² for -8…8 is 408.
 let height=0,grade=0
 for(let i=-8;i<=8;i++){
   const h=ground(0,.05*i)
   height+=h;grade+=i*h
 }
 return {level:height/17,slope:grade/(.05*408)}
}
function footTarget(target,ground,travel,terrain,fit){
 let {side,u,lateral,forward,pitch,lift:clearance,depart,landing}=target
 // Let a long trailing step roll onto the forefoot when the runner
 // slows down. The planted contact remains the same point on the ground.
 if(travel&&!fit&&forward<-.355)pitch=max(pitch,restPitch+.98*smooth((-forward-.355)/.21))
 // On a descent the rear heel rises sooner. Measure the drop from
 // the same tread throughout stance so the pitch stays continuous.
 if(ground&&!ground.plant&&travel&&forward<-.005){
   const drop=ground(lateral,forward,side,u)-ground(lateral,forward+.38,side,u)
   const roll=smooth((-forward-.034)/.29)*smooth(drop/.16)
   pitch+=max(0,restPitch+(fit?.96:.82)-pitch)*roll
 }
 // The lock belongs to the sole. Roll the ankle around the contact point
 // after resolving the support, using the integral of the boot height.
 if(terrain&&u)clearance*=1-.52*terrain.run*smooth(-terrain.slope/.4)
 const support=contact(pitch).height
 const roll=travel?rollAt(pitch,support):0
 let x=lateral/S,z=forward/S+roll,lift=clearance/S
 // Sample beneath the planted sole. The ankle itself can roll as far
 // as the next stair even when the same foot is still carrying weight.
 const sample=mix(forward,z*S,smooth(clearance/.05))
 let floor=0
 if(ground?.plant){
   // A moving riverbank can provide the supported ankle directly, from
   // a swept sole and the local slope. The rest of the IK stays shared.
   const point=ground.plant(x*S,z*S,side,pitch)
   x=point.x/S;z=point.z/S;pitch=point.pitch
   floor=point.height-support*S
 }else if(fit){
   const step=target.contact||stairFoot(fit,target,clearance)
   x=step.lateral/S;z=step.forward/S+roll
   // The turn planner records an absolute toe path. Keep that height
   // even when a downhill stride would usually reduce the swing lift.
   floor=step.floor+(target.contact?target.lift-clearance:0)
 }else if(ground){
   floor=ground(lateral,sample,side,u)
 }
 if(!fit&&terrain&&u>0&&clearance){
   const ramp=terrain.level+terrain.slope*sample+.04*abs(terrain.slope)
   if(u<.42&&depart)floor=ground(depart.lateral,depart.forward,side,u)
   if(u>.7)floor=ground(lateral,forward+landing,side,u)
   floor=mix(floor,ramp,smooth(min(u/.42,(1-u)/.3)))
 }
 floor=clamp(floor/S,-260,260)
 const ankle=[x,floor+support+.69+lift,z]
 const hip=side<0?[-36,-97,5]:[37,-97,-6]
 const rest=side<0?[7.7,-192,18]:[-25.5,-192,2]
 return {side,ankle,pitch,floor,lift,hip,rest,length:norm(rest),plane:target.plane}
}
function plant(key,root,leg){
 const {ankle,worldHip:hip,length:a,side,pitch,rest}=leg
 const task=sub(ankle,hip),axis=unit(task),d=clamp(norm(task),15,a+shin-.2)
 const reach=(a*a-shin*shin+d*d)/(2*d)
 // A shared transverse hinge keeps the knee correction tangent to
 // the shin. The foot still points along the direction of travel.
 // When seated the ankle can be above the hip. In that pose the yaw of
 // the extended leg, rather than its vertical projection, defines the
 // patella plane. Both candidates are perpendicular to the IK target.
 const x=leg.plane?unit(blend([-axis[1],axis[0],0],[axis[2],0,-axis[0]],leg.plane)):unit([-axis[1],axis[0],0])
 const normal=leg.plane?[axis[1]*x[2]-axis[2]*x[1],axis[2]*x[0]-axis[0]*x[2],axis[0]*x[1]-axis[1]*x[0]]:
    unit(add([0,0,1],axis,-axis[2]))
 const knee=add(add(hip,axis,reach),normal,sqrt(max(0,a*a-reach*reach)))
 const frame=y=>[x,y,[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]]]
 const lower=frame(unit(sub(knee,ankle))),upper=frame(unit(sub(hip,knee)))
 const base=limb([0,0,0],rest)
 const world=relative(base,[[1,0,0],[0,1,0],[0,0,1]]).map(p=>apply(upper,p))
 const id=side<0?'Knee L':'Knee R'
 const thigh=side<0?'04a_leg_L':'04b_leg_R'
 key.pose[thigh]={q:quaternion(relative(root,world))}
 key.pose[id]={q:quaternion(relative(world,lower))}
 const flex=pitch-atan2(lower[1][2],lower[2][2])
 key.soles[id]=weights(flex,soleKeys)
 key.knees[thigh]=weights(Math.acos(clamp(dot(upper[1],lower[1]),-1,1)),kneeKeys)
 key.feet.push({side,knee,ankle,lower,flex,lift:leg.lift,floor:leg.floor,hip,
     error:abs(norm(sub(knee,ankle))-shin)})
}

// Interpolate rotations in each joint's own frame. The shoulder, elbow
// and wrist remain a linked chain even during an interrupted gesture.
function lowerArm(free,active,t){
 const s=Math.sign(free.shoulder[0])
 // Low hands need a wider arc around the flare of the skirt. Give
 // the supporting hand extra room when it starts across the body,
 // then ease out the lift before the rear swing.
 const cross=smooth((110-s*active.wrist[0])/162)
 const soft=smooth((38-active.wrist[1])/110)
 const curve=sin(PI*t**0.8)*soft
 const lift=-curve*smooth(t/.38)*(0.063+0.14*cross),swing=s*curve*(0.237+0.167*cross)
 const raise=axes(lift,0,swing)
 const upper=turnBasis(free.upper,active.upper,t).map(v=>apply(raise,v))
 const local=turnBasis(relative(free.upper,free.lower),relative(active.upper,active.lower),t)
 const lower=local.map(v=>apply(upper,v)),shoulder=free.shoulder
 const elbow=add(shoulder,upper[1],-upperLength),wrist=add(elbow,lower[1],-foreLength)
 const arm={shoulder,elbow,wrist,upper,lower,rotations:[quaternion(upper),quaternion(local)]}
 turnPalm(arm,free,active,t)
 return arm
}
function swingArm(s,arc,motion,tempo,breath,active,hold,release,spread){
 // In the shoulder frame, a positive backswing follows the opposite
 // boot. Keep the long walking arm outside the skirt, then fold at
 // the elbow and drive closer to the ribs as speed rises.
 // Lift the cuff slightly at mid-swing so the hands stay close to the
 // skirt in front view without cutting through its rim.
 const pass=sin(PI*arc)
 const step=[s*(204+13*pass-89*arc**3),-128+17*arc**2+9*pass,-80+241*arc+10*pass]
 const pump=[s*(154-45*arc**2),-88+85*arc**2,-9+134*arc]
 const rest=[s*193*cos(.661),-117+1.8*breath,193*sin(.661)-1.82*breath]
 if(spread){
   // The free hand drifts up and out as the legs absorb the drop.
   rest[0]+=s*54*spread
   rest[1]+=(49-7*s)*spread
   rest[2]-=(44+5*s)*spread
 }
 const reach=blend(rest,blend(step,pump,tempo),motion)
 // Taking a straight chord from rest to the back of the stride would
 // cut through the bell of the dress, especially with a partial stick.
 const clearance=45*sin(PI*motion)+6*motion*sin(PI*tempo)
 reach[0]+=s*clearance*(1-arc)**2
 const origin=[s*63,0,-18]
 const d=norm(sub(reach,origin))
 // A soft reach limit avoids snapping the elbow straight during a speed change.
 const reachScale=motion?(d+208-Math.hypot(d-208,7*motion))/(2*d):1
 let wrist=blend(origin,reach,reachScale)
 let up=[s*.152,-.85,.557],normal=[-s*.99,-.16,.21]
 let val=handPoses.rest.map((v,i)=>mix(v,handPoses.fist[i],motion*(.02+.54*tempo)))
 const swingBend=blend([s*.65,-1,.45],[s*mix(.51,.63,tempo),-1,-1.46],motion)
 // Open the elbow with the wrist. Moving only the cuff pulls the
 // bent forearm back across the skirt during the landing.
 const bend=spread?blend(swingBend,[s*1.06,-.65,-.16],spread*(1-motion)):swingBend
 const follow=(fore,weight)=>blend(
   blend(fore,unit(up),mix(.35,1,weight)),unit(add(fore,[0,-1,0],mix(.14,.10,tempo))),motion)
 if(hold)val=val.map((v,i)=>mix(v,active.val[i],hold))
 let arm
 if(release){
   const free=solveArm(s,wrist,fore=>follow(fore,0),normal,false,bend)
   // The walking target accelerates while the gesture fades. Use more
   // of the early frames to lower the arm so the two speeds don't peak
   // together just as the forearm swings behind the hip.
   const k=.5+Math.asin(2*hold-1)/PI
   arm=lowerArm(free,active,k*(.47+.53*k))
 }else{
   if(hold){
     wrist=blend(wrist,active.wrist,hold)
     // During the chin-rest gesture the arms cross at different heights.
     // Bow both cuffs forward until the supporting hand meets the elbow.
     if(active.brace){
       const arc=sin(PI*hold)*active.brace
       wrist[2]+=(s<0?22:15)*arc
       if(s>0){
         wrist[1]-=37*arc*hold**4
         wrist[2]+=49*arc*hold**3
       }
     }
     up=blend(up,active.palm[1],hold)
     normal=blend(normal,active.palm[2],hold)
   }
   arm=solveArm(s,wrist,fore=>follow(fore,hold),normal,false,bend,(active?.brace||0)*hold)
 }
 arm.val=val
 if(active?.brace)arm.brace=active.brace*hold
 return arm
}

// The same solve is used for real terrain, posed snapshots and export.
// Only the lower limbs take terrain corrections. Head and hand actions
// are still authored in the original shoulder frame.
export function groundPose({time=0,phase=0,amount=0,run=0,ground=null,action=null,turn=0,look=0,loop=false,travel=false,pivot=0,steps=null,sink=0,fit=null,landing=null,armMotion=null,posture=null}={}){
 const keys=action?gesturePose(action.id,action.p):null
 const hold=keys?clamp(action.weight??1,0,1):0
 const base=keys?.pose
 const pose={},arms={}
 const w=amount*(1-hold),u=tau*phase
 // In the rig, negative X is the right arm and the right boot.
 // Counter-swing the arms. The faster stride brings toe-off forward.
 const beat=speed=>travel?-cos(u-.08+.52*speed):cos(u-.22)
 const swing=beat(run)*w
 const breath=sin(tau*time/3.2)*(1-w)
 const bounce=-cos(2*u-mix(.145,1.66,run))*w
 const sway=sin(u)*w
 // Shoulder and hip pivots are 194 units apart, with the shoulders
 // 17.5 units behind the hips. Compensate that offset in the lean.
 const pitch=.018+.093*w+.21*w*run+mix(.012,-.022,run)*bounce+.008*breath+(landing?.fold||0)
 const twist=(.093+.071*run)*swing
 const lean=.032*sway-.115*turn
 const put=(name,x=0,y=0,z=0,t=null)=>{
   const from=base?.[name]
   if(from&&hold){
     x=mix(x,from.x||0,hold);y=mix(y,from.y||0,hold);z=mix(z,from.z||0,hold)
     if(from.t)t=blend(t||[0,0,0],from.t,hold)
   }
   return pose[name]={x,y,z,t}
 }
 const body=put('Body',pitch,twist,lean)
 if(posture){
   body.x+=posture.lean;body.y+=posture.twist
   body.z=posture.balanceRoll??body.z
   sink+=posture.dip/S
 }
 const root=axes(body.x,body.y,body.z)
 put('Head',-(travel?.69+.16*w+.05*w*run:.69)*pitch+.018*bounce,-twist*.72+turn*.24+look,.012*breath-lean*.48)
 put('15_brow_L',0,0,0,[0,0,0]);put('16_brow_R',0,0,0,[0,0,0])
 const motion=armMotion?.amount??amount
 const tempo=armMotion?.run??run
 const backswing=beat(tempo)
 for(const s of [-1,1]){
   const active=keys?.joints[s<0?'Right':'Left']
   const release=hold&&travel&&action.released!=null
   arms[s]=swingArm(s,.5-.5*s*backswing,motion,tempo,breath,active,hold,release,landing?.spread)
 }
 const trail=travel?.079*smooth(abs(turn)/.6):0
 put('01_back_veil',trail+.153*w+.232*w*run+.014*bounce,-twist*.43,-lean*.63+.024*swing)
 put('02_back_hair',trail+.337*w+.204*w*run+.018*bounce,-twist*.51,-lean*.67+.023*swing)
 put('04c_skirt',-.018-.074*w-.064*w*run+.021*bounce,-.53*twist,.037*sway)
 put('Back bow',.094*w+.171*run*w+.044*bounce,-.35*twist,.042*swing)
 for(const s of [-1,1]){
   const train=put('Train '+s,.117*w+.18*w*run+.063*bounce+.047*s*swing,-.46*twist,.031*sway+.037*s*w)
   // The longer back panels need space for the heels while pivoting.
   if(travel){
     train.x+=.043+.064*(1-w)+.096*abs(turn)
     train.z+=s*(.018+.034*(1-w)+.042*abs(turn)+.029*w*(1-run))
   }
   put('Petal '+s,-.039*w+.022*bounce-.067*s*swing,.045*s*sway,.041*s*w)
   put(s<0?'20_side_lock_L':'21_side_lock_R',.032*w+.028*bounce,.36*twist,.024*s*breath+.044*sway)
 }
 const blink=keys?keys.blink*hold:loop?0:clamp(1.21-abs((time+1.3)%4.57-2.65)*13,0,1)
 const key=attachHands(pose,arms,hold,blink,hold>.51&&keys.mouth)
 key.feet=[];key.soles={};key.knees={}
 const targets=steps||[-1,1].map(s=>strideTarget(s,phase,w,run,travel,pivot))
 const terrain=ground&&!ground.plant&&travel&&w?terrainProfile(ground):null
 if(terrain)terrain.run=run
 const legs=targets.map(target=>footTarget(target,ground,travel,terrain,fit))
 const side=-sway*(7.15-4.7*run)+.91*breath+(body.t?.[0]||0)/S
 // A crouch or reclining pose rotates around the pelvis, rather than
 // moving it with the chest. The sole targets stay in the floor frame.
 const fulcrum=posture?.hip||0
 const fore=(8+12*run)*w+97*fulcrum*root[1][2]
 const strideHeight=-w*mix(11.3,32.5,run)+bounce*mix(9.5,16.5,run)
 let high=537.7+1.14*breath+strideHeight-sink+min(0,(body.t?.[1]||0)/S)-97*fulcrum*(1-root[1][1])
 if(terrain){
   const {level,slope}=terrain
   const ahead=slope>0?.205:.142-.055*run
   high+=(level*smooth(w/.18)-abs(slope)*ahead*smooth(w/.87))/S
 }
 for(const leg of legs){
   const a=leg.worldHip=add(apply(root,leg.hip),[side,0,fore])
   const b=leg.ankle
   // Anchor the sole laterally. When the leg leans, the ankle sits
   // a little nearer the hip than the point directly under the boot.
   const support=b[1]-leg.floor-leg.lift
   b[0]=mix(b[0],a[0],(1-(leg.plane||0))*support/max(support,high+a[1]-leg.floor-leg.lift))
   const limit=sqrt(max(.1,(leg.length+shin-1.83)**2-(a[0]-b[0])**2-(a[2]-b[2])**2))+b[1]-a[1]
   const diff=high-limit
   high=.5*(high+limit-Math.hypot(diff,2.5+36*abs(terrain?.slope||0)))
 }
 body.t=[side*S,(high-566)*S,fore*S]
 for(const leg of legs){leg.worldHip[1]+=high;plant(key,root,leg)}
 return key
}

export function groundTake(id,p){
 const [, , ,seconds]=walks.find(k=>k[0]===id)
 const time=seconds*p
 const data=groundPose({time,phase:p*2,amount:id==='stand'?0:1,run:id==='run'?1:0,loop:true,travel:true})
 data.blink=clamp(1.26-abs(p-.68)*seconds*15,0,1)
 return data
}
