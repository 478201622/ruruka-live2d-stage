// Star Rain and Star Shine. Timings in seconds so captures, mirrors and
// different refresh rates follow one performance.
import {add,sub,blend,clamp,dist,unit,smooth,mix,wrap,angle,tilt,rad} from './sim.js'
import {lensAt} from './walkview.js'
import {rigid,transform} from './pilot.js'
import {solveArm,relative,quaternion,attachHands} from './gestures.js'
import {shift,settleFingers} from './stance.js'

const {PI,sin,cos,ceil,max,min}=Math,unitSize=.00192,turn=2*PI
const fade=(t,a,b)=>smooth((t-a)/(b-a))
const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0)
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const point=(m,[x,y,z])=>[0,1,2].map(i=>m[i+12]+x*m[i]+y*m[i+4]+z*m[i+8])

export const skills={
 rain:{name:'星雨',jp:'アルカナスターレイン',tip:'点按快放，按住 K 或鼠标右键瞄准，松开施放'},
 shine:{name:'星耀',jp:'アルカナスターシャイン',tip:'点按快放，按住 K 或鼠标右键瞄准，松开施放'}
}
export function skillFor(look){
 if(look.id==='daily')return null
 return look.accessory==='shadow'?'rain':look.accessory==='white'?'shine':null
}
const duration=3.37
export function rodClock(){
 let active=null
 return {
   get active(){return active},
   cancel(){active=null},
   rangeAim(look,target,fire=false){
     if(!target){if(active?.gallery)active=null;return false}
     if(skillFor(look)!=='shine'||look.pending||!target.every(Number.isFinite))return false
     if(!active?.gallery)active={id:'shine',skin:look.id,grip:look.grip,time:2.2,gallery:true,manual:true,pulse:0}
     if(fire&&active.pulse>0)return false
     if(fire)active.pulse=.31
     if(fire||active.pulse<.15||!active.target)active.target=target.slice()
     return true
   },
   start(look,target){
     const id=skillFor(look)
     if(!id||active||look.pending)return false
     if(target!=null&&(!Array.isArray(target)||target.length!==3||!target.every(Number.isFinite)))return false
     active={id,skin:look.id,grip:look.grip,time:0}
     if(target)Object.assign(active,{target:target.slice(),manual:true})
     return true
   },
   prepare(f,look,water,dt){
     if(!active)return null
     if(water||(!f.free&&!f.walk)||f.walk?.audition||look.id!==active.skin||look.grip!==active.grip||skillFor(look)!==active.id){
       active=null;return null
     }
     if(!f.photo){
       if(active.gallery)active.pulse=max(0,active.pulse-dt)
       else active.time+=dt
     }
     if(active.time>=duration){active=null;return null}
     if(f.photo?.landscape)return null
     const q=castTrack(active.id,active.time)
     if(active.gallery){
       q.gallery=true
       q.orb=0
       q.fire=smooth(active.pulse/.21)
       q.recoil=sin(PI*active.pulse/.31)
       q.mouth=false
     }
     // The lock is a world point, not a direction relative to the camera.
     // Rotate only the rendered pose, never the player's steering or walk.
     if(active.target){
       const h=f.hero,p=active.target
       q.target=p
       q.yaw=h.yaw+wrap(angle(h.p,p)-h.yaw)*q.weight
       q.elevation=tilt(h.p,p)*rad
     }
     return q
   }
 }
}

export function castTrack(id,time){
 const at=(a,b)=>fade(time,a,b),span=(a,b,c,d)=>at(a,b)*(1-at(c,d))
 const rain=id==='rain'
 return {
   id,time,rain,weight:span(0,.295,2.93,duration),
   left:time>.123&&time<3.194,
   extension:time<=.123?1-at(0,.121):time>=3.194?at(3.195,duration):span(.123,.31,2.978,3.192),
   spin:rain?turn*2*at(.388,.882):0,
   petals:rain?0:span(.29,.47,.76,1.08),
   blink:span(.15,.34,rain?1.36:1.59,rain?1.51:1.73),
   tap:at(.268,.612),lift:at(.62,.925),sweep:at(.963,1.581),aim:at(1.55,1.963),
   focus:rain?0:at(1.975,2.13),
   orb:rain?0:span(2.084,2.28,2.298,2.484),
   fire:span(rain?2.01:2.266,rain?2.155:2.383,2.71,2.946),
   recoil:span(rain?2.027:2.29,rain?2.185:2.425,2.47,2.86),
   light:span(.19,.57,2.795,3.142),
   mouth:rain?span(1.32,1.476,1.86,2.035)>.5:span(1.63,1.756,2.137,2.31)>.5
 }
}

// At rest the back hair hides the activation. Cut to the hands, open
// out for the constellation and follow the shot over the shoulder.
// Steering releases this lens for the remainder of the cast.
export function castLens(city,f,q,session){
 const c=f.cam
 if(!q||!session||f.photo||session.manual)return c
 const {hero:h}=f,t=q.time
 const start=session.camera??={yaw:c.yaw,pitch:c.pitch,span:c.span}
 if((h.gait?.amount||0)>.052||(h.flight||0)>.115||!c.span||c.span<2||
    Math.abs(wrap(c.yaw-start.yaw))>1.4||Math.abs(start.pitch-c.pitch)>1.4||Math.abs(c.span-start.span)>.26){
   session.manual=true
   return c
 }
 const wide=fade(t,.676,1.51),returning=fade(t,2.63,3.35)
 const front=t<(q.rain?1.992:2.21)
 const turnTo=h.yaw+(q.rain?198:162)+(q.rain?-1:1)*wide*13
 const az=front?turnTo:h.yaw+57
 const offset=front?mix(.215,-.078,wide):-.074
 const range=front?mix(2.961,5.716,wide):5.53
 const yaw=az+wrap(c.yaw-az)*returning
 const aim=add(h.p,[0,0,offset])
 const shot=lensAt(city,aim,yaw,front?4.7:7.6,range,front?36.8:39,front?0:-.72,0,true)
 if(shot.span<range*.86){
   session.manual=true
   return c
 }
 if(returning===0)return shot
 return {...c,p:blend(shot.p,c.p,returning),yaw:shot.yaw,pitch:mix(shot.pitch,c.pitch,returning),
   roll:mix(shot.roll,c.roll||0,returning),fov:mix(shot.fov,c.fov,returning)}
}

// Angles are clockwise when seen from the front. The two rings turn in
// opposite directions. Each star has its own birth time and footprint.
export function starArray(q){
 const {time:t,rain,focus}=q,out=[]
 if(t>=3.12)return out
 if(focus===1)return [{ring:0,i:0,a:0,r:0,size:1-fade(t,2.81,3.118)}]
 for(const count of [7,12])for(let i=0;i<count;i++){
   const inner=count===7
   const birth=inner?(rain?1.032:.955)+.064*i:1.571+i*(rain?.030:.026)
   const age=t-birth
   if(age<=0)continue
   const a=(inner?(rain?PI:PI*4/3):-PI/6)+turn*i/count+(inner?.82:-1.09)*(t-(inner?1:1.55))
   const size=smooth(age/.085)*(1-fade(t,2.77+i*.006,3.057+i*.004))
   out.push({ring:count,i,a,r:(inner?.777:1.175)*(1-focus),size})
 }
 return out
}

export function beamLimit(city,from,to){
 const n=ceil(dist(from,to)/.074)
 for(let i=1;i<=n;i++){
   const p=blend(from,to,i/n)
   if(p[2]<.035||city.solid(...p))return blend(from,to,(i-1)/n)
 }
 return to
}

// Targets are in the shoulder frame. The elbow solver and the turn
// interpolation respect both bone lengths during the hand-off.
function perform(q){
 const {rain,tap,lift,sweep,aim,recoil}=q
 const angle=mix(PI*1.15,PI*2.80,sweep)
 const arc=[sin(angle),cos(angle),.064]
 const touch=rain?[55,-111,122]:[9,-116,125]
 const draw=[67+59*arc[0],-7+58*arc[1],148]
 const slope=clamp(q.elevation||0,-.9,.97)
 const liftVector=([x,y,z],a)=>[x,y*cos(a)+z*sin(a),z*cos(a)-y*sin(a)]
 const thrust=liftVector([113+13*recoil,-39+8*recoil,145-21*recoil],slope*.43)
 const wrist=blend(blend(touch,draw,lift),thrust,aim)
 const left=solveArm(1,wrist,[0,0,1],[-1,0,0],false,[.96,-.89,-.11])
 // On the left hand the joint's X axis goes along the rod. Its Z
 // reflection is applied only to the two fitted meshes at draw time.
 // Move around the clock face instead of interpolating across its centre.
 const bearing=mix(rain?-.653:.51,angle-turn,lift)
 const x=unit(blend([sin(bearing),cos(bearing),-.126+.19*lift],liftVector([-.405,.182+.065*recoil,.899],slope*.81),aim))
 const guide=blend([0,0,1],liftVector([-.55,.42,.64],slope*.81),aim)
 const y=unit(add(guide,x,-dot(x,guide)))
 left.palm=[x,y,cross(x,y)]
 left.rotations[2]=quaternion(relative(left.lower,left.palm))
 left.val=[0,0,0,0,0]

 // Centre the pads of the two extended fingers on the switch or card.
 // Withdraw along the page normal before the rest of the turn.
 const brush=rain?[mix(-44,-124,tap),59,121+21*fade(q.time,.422,.549)]:
   [mix(24,50,fade(q.time,.264,.442)),31,141+7*fade(q.time,.477,.607)]
 const brace=add(left.elbow,[-56,-22,17])
 const pullBack=blend([-114,-75,111],brace,aim)
 const hand=blend(brush,pullBack,fade(q.time,.544,.943))
 const wristAngle=mix(mix(rain?-.56:1.181,rain?-1.693:2.54,lift),1.445,aim)
 const up=unit([sin(wristAngle),cos(wristAngle),-.041*aim])
 const right=solveArm(-1,hand,up,[0,0,-1],false,blend([-1,-.54,.38],[-.43,-.58,1.28],aim))
 const fingers=rain?[.61,.98,.94,.79,.67]:[.52,1,.98,.218,.16]
 right.val=fingers.map((f,i)=>mix(mix(f,[.66,.896,.84,.76,.63][i],lift),[.55,1,.989,.942,.88][i],aim))
 return {left,right}
}

export function castPose(key,q,model){
 if(!key?.joints||!q.weight)return key
 const {weight:w,left:grip,blink,mouth,aim,recoil}=q
 const use=perform(q)
 const skirt=key.hem||0
 const left=shift(key.joints.Left,use.left,w,.26*skirt,.56*skirt)
 const right={...shift(key.joints.Right,use.right,w,-.32*skirt,.69*skirt),socket:!grip&&key.joints.Right.socket}
 const p={...key.pose}
 const relaxed=(key.relaxed||0)*(1-w)
 if(key.relaxed)settleFingers(p,key.joints.Right.socket,relaxed)
 const b=p.Body={...p.Body}
 const head=p.Head={...p.Head}
 // While running keep the hip frame used by the planted legs. In the
 // air bring the shoulders upright to let the rod sweep past the knees.
 if(!key.feet){
   b.x=mix(b.x||0,.022+.078*aim-.09*recoil,w)
   b.y=mix(b.y||0,.08-.19*aim,w)
   b.z=mix(b.z||0,.064*sin(q.sweep*turn)-.039*aim,w)
 }
 head.x=mix(head.x||0,-b.x+.116*(1-aim)-.058*recoil-.33*clamp(q.elevation||0,-.85,.85)*aim,w)
 head.y=mix(head.y||0,-b.y-.069*(1-aim),w)
 head.z=mix(head.z||0,-.44*b.z,w)
 const arms=attachHands(p,{'-1':right,1:left},.71*w,mix(key.blink,blink,w),mouth||key.mouth)
 const [dx,dy,dz]=b.t||[0,0,0]
 const body=transform(model,rigid([dx,566*unitSize+dy,dz],b.x,b.y,b.z))
 const handheld=(a,c,d)=>{
   const [x,y,z]=left.palm
   const v=add(add(add(left.wrist,x,a),y,c),z,-d)
   return point(body,add(v,[0,97,0]).map(x=>x*unitSize))
 }
 const tip=handheld(q.rain?356:318,23,12)
 const jewel=handheld(q.rain?280:263,23,12)
 return {...key,...arms,relaxed,hem:skirt*(1-w*w),twoHanded:false,leftGrip:grip,extension:q.extension,spin:q.spin,petals:q.petals,tip,jewel}
}
