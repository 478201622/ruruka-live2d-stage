// The air finish uses the same arm lengths, finger channels, clothing and
// paper-plane model as ordinary flight. Only the gesture is temporary.
import {airborne,attachHands,solveArm} from '../gestures.js'
import {paperRide,ridePose,rideBase} from '../paper-ride.js'
import {shift} from '../stance.js'
import {bodyMatrix,rigid,transform} from '../pilot.js'
import {add,mix,smooth} from '../sim.js'
import {point,S} from '../trinkets/poses.js'

const hidden=new Set(['06c_staff'])
const {sin}=Math

function receive(crane,t,contact,weight){
 // Let the elbow settle under the load. The bird alights on fingers
 // with a slight curl, the broad brim rests across the flatter palm.
 const down=(crane?6:12)*contact
 const wrist=[261+2*weight,(crane?20:33)-down+2*sin(2.16*t),(crane?39:35)+4*weight]
 const fingers=[.91,crane?.05+.08*contact:-.04,.48]
 const arm=solveArm(1,wrist,fingers,[-.05,1,.02],true,[0,-1,-.72])
 const fold=crane?[.075,.136,.14,.16,.17]:[.025,.009,.007,.012,.018]
 arm.val=[.8,1,1,.987,.971].map((v,j)=>v-contact*fold[j])
 return arm
}

function balance(t,sink){
 const arm=solveArm(-1,[-206,-103-4*sink,12+6*sin(t*2.32)],[-.92,-.42,.12],[.48,-.7,-.21],true)
 arm.val=[.61,.9,.86,.804,.731]
 return arm
}

function contactPoint(model,recital,crane){
 const body=recital.pose.Body
 const pivot=add([0,566*S,0],body.t||[0,0,0])
 const chest=transform(model,rigid(pivot,body.x,body.y,body.z))
 const {palm,wrist}=recital.joints.Left
 const centre=add(add(add(wrist,[0,97,0]),palm[1],crane?29:27),palm[2],crane?7.1:9.5)
 return point(chest,centre)
}

export function catchPose(f,skin,time,city){
 const a=f.adventure,h=f.hero,id=a?.site?.id
 if(!f.free||!h||a?.phase!=='done'||(id!=='hat'&&id!=='crane')||f.photo?.landscape){
   if(f.catch){
     if(a&&a.grip===f.catch.touch){
       delete a.grip;delete a.gripYaw;delete a.gripScale
     }
     delete f.catch
   }
   return null
 }
 const t=h.poseTime??f.photo?.poseTime??time??a.time??0
 const age=a.age??1,crane=id==='crane'
 const open=smooth(age/.42),settled=smooth((age-.39)/.29)
 const sink=sin(Math.PI*smooth((age-.4)/.44))
 const ride=paperRide(f,skin,t,city)
 const model=ride?ride.model():bodyMatrix(h.p,h.yaw,h.size||1.07)
 const base=ride?ridePose({...ride,hero:{...h,recital:null}},'free','daily'):airborne({...h.cues,time:t,flight:h.flight??1,
   drive:h.drive,lean:h.lean,bank:h.bank,turn:h.turn})
 const b=base.pose.Body,head=base.pose.Head
 const upright={...b,x:mix(b.x,.046+.05*sink,open),
   y:mix(b.y,.014,open),z:mix(b.z,-(ride?.roll||0)+.022+.027*settled,open)}
 // On a banked plane solve hips, knees and soles around the new torso.
 // Rotating the root after the support solve would drag both shoes.
 const support=ride?rideBase(ride,{lean:upright.x-b.x,twist:upright.y-b.y,balanceRoll:upright.z}):base
 const pose={...support.pose,Body:ride?support.pose.Body:upright}
 pose.Head={...head,x:mix(head.x,.116+.079*settled+.036*sink,open),
   y:mix(head.y,.307-.127*settled,open),z:mix(head.z,.031+.056*settled,open)}
 const left=shift(base.joints.Left,receive(crane,t,settled+.48*sink,open),open)
 const right=shift(base.joints.Right,balance(t,sink),smooth(age/.56))
 const arms=attachHands(pose,{'-1':right,1:left},open,base.blink,false)
 const recital={...support,...arms,smile:.81*settled}
 a.grip=contactPoint(model,recital,crane)
 a.gripYaw=h.yaw
 a.gripScale=crane?.85:.81
 f.catch={recital,hidden,touch:a.grip}
 return f.catch
}
