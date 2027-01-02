import {add,angle,blend,clamp,coords,rad,smooth,sub,unit,wrap} from '../sim.js'
import {cross,times} from '../ornaments.js'
import {bodyMatrix,rigid,transform} from '../pilot.js'
import {visitorPose} from '../stance.js'
import {attachHands,solveArm} from '../gestures.js'
import {dip} from './line.js'

import {heldPose} from '../motion/held-pose.js'
import {docks,skyLanes,pierView} from './sites.js'
export {anglingSite,lanes,bank} from './sites.js'
const {cos,sin,PI}=Math
const localVector=(m,v)=>[0,1,2].map(i=>m[i]*v[0]+m[4+i]*v[1]+m[8+i]*v[2])
const up=[0,0,1],hide=new Set(['06c_staff'])
export function lineStage(s){
 const {age,phase,time,tension}=s
 const progress=s.roof&&s.progress&&phase!=='caught'?s.progress-(1-smooth(age/.47))/3:s.progress
 const casting=phase==='cast',reeling=phase==='reel'
 const lift=phase==='lift'?smooth(age/1.21):phase==='caught'?1:0
 const lost=phase==='lost'?smooth(age/.54):0
 const pull=reeling?s.roof?.22*(1-smooth(age/.44)):(s.held?.138:0)+.104*tension:0
 const swing=casting?sin(PI*smooth(age/.63)):0
 const flight=casting?smooth((age-.17)/.62):phase==='aim'?0:1-lost
 const lineY=(s.roof?.584:.254)+.092*(1-flight)+.64*swing+.435*lift+pull+.022*sin(time*2.3)
 const bend=.117*swing+.168*(reeling?tension:0)+.085*lift+.012*sin(time*3.18)
 return {lift,flight,lineY,bend,swing,progress,tug:dip(s)}
}
export function fishingFrame(frame,skin,s,ratio){
 const {age,time:t,phase}=s
 const m=lineStage(s),{swing,lift,lineY,bend,flight,progress,tug}=m
 const dock=docks[s.site||'angling'],roof=s.roof
 const targets=roof?skyLanes(frame.cam,ratio):dock.targets
 const target=targets[s.kind],aim=phase==='aim'?0:flight
 const yaw=roof?frame.hero.yaw:dock.yaw+wrap(angle([...dock.p,0],target)-dock.yaw)*aim*.62
 const hero=frame.hero={...frame.hero,yaw,gait:{...frame.hero.gait,time:t,turn:0,action:null}}
 const seated=roof&&heldPose(frame,{id:skin,grip:'free'})
 const key=seated?.recital||visitorPose(hero,skin,'free')
 // Use the fitted closed-grip mesh on the right and the actual wrist
 // socket for the rod. The left wrist curls towards the reel on each turn.
 const pitch=Math.min(1.12,lineY),direction=unit([-.061,sin(pitch),cos(pitch)])
 const normal=unit(cross(direction,[.22,-1,.45]))
 const flex=swing*.58+lift*.43+(phase==='reel'&&s.held?.17:0)
 const wrist=[-78-28*flex,-62+104*flex+3*sin(t*2.1),135-34*flex]
 const right=solveArm(-1,wrist,cross(normal,direction),normal,false,[-.66,-1,.18])
 right.val=[0,0,0,0,0];right.socket=true
 const crank=progress*PI*12
 const left=solveArm(1,[-12-16*flex,-83+68*flex+10*sin(crank),123-22*flex+10*cos(crank)],
   [-.76,.19,.62],[-.28,-1,.24],false,[.9,-1,.08])
 left.val=[.62,.62,.68,.74,.83]
 const pose=attachHands({...key.pose},{'-1':right,1:left},0,key.blink,!!lift)
 frame.catch={recital:{...key,...pose},hidden:hide}
 const body=pose.pose.Body
 const [x,y,z]=body.t,scale=.00192
 const world=transform(bodyMatrix(hero.p,yaw,hero.size||1.07),rigid([x,566*scale+y,z],body.x,body.y,body.z))
 const [X,Y,Z]=right.palm
 const grip=add(add(add(wrist,[0,97,0]),X,9.72),Y,22.89488)
 const origin=add(world.subarray(12,15),localVector(world,add(grip,Z,11.89903)),scale)
 const along=unit(localVector(world,X))
 const spline=u=>add(add(origin,along,2.44*u),up,-bend*u*u*(1+.98*u))
 const tip=spline(1)
 const hook=blend(target,roof?coords(origin,yaw,1.94,.32,1.26):dock.near,progress*.944)
 const wobble=sin(t*3.1)*.046
 hook[0]+=wobble+(phase==='reel'?.137*sin(t*6):0)
 hook[2]+=roof?.118*sin(t*1.67)-tug*.053:.024*sin(t*4.37)-tug*.222
 const high=roof?skyLanes(frame.cam,ratio).petal:coords(origin,yaw,1.2,.39,.37+.07*sin(t*2.9))
 if(roof){
   const near=blend(frame.cam.p,high,.64)
   high.splice(0,3,...add(near,up,.23+.064*sin(t*2.52)))
 }
 const float=blend(blend(add(tip,up,-.74),hook,flight),high,lift)
 if(phase==='cast')float[2]+=.89*sin(PI*flight)
 frame.angling={s,m,origin,spline,tip,float,crank,targets,dock:roof?null:dock}
 if(s.finish)frame.angling.rodRight=[Math.cos(yaw*rad),-Math.sin(yaw*rad),0]
 if(roof)return frame
 if(s.site&&s.site!=='angling'){
   frame.cam=pierView(dock,target,aim*(1-lift),lift,high,ratio)
   return frame
 }
 // Keep island and torii reflections in the upper third. Pull in on the
 // landing without replacing the water with a still or turning the walker.
 const width=Math.max(.1,ratio)
 const camera=[74.47,30.72,3.23]
 const tight=aim*(1-lift)
 const eye=blend(camera,[74.44,30.62,3.22],tight)
 const focus=blend([73.36,25.63,.48],add(target,up,.36),tight*.28)
 const near=blend(eye,[74.92,29.79,2.67],lift)
 const goal=blend(focus,add(high,[-.58,0,-.16]),lift)
 const pitchCam=Math.atan2(goal[2]-near[2],Math.hypot(goal[0]-near[0],goal[1]-near[1]))*180/PI
 frame.cam={p:near,yaw:angle(near,goal),pitch:pitchCam,fov:clamp((49-2.4*tight-7*lift)*Math.max(1,1.26/width),42,86),roll:0}
 return frame
}
