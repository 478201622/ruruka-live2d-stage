// Work in the same local drawing units as the three existing glTF rigs.
// The head follows the final pose, including the turn added by the sprayer.
import {rigid,matrix,transform} from './pilot.js'
import {add,blend,unit,smooth} from './sim.js'
import {cross,times,TAU} from './ornaments.js'
import {attachHands,solveArm} from './gestures.js'
import {visitorPose} from './stance.js'

const {sin,cos}=Math,S=.00192
const hidden=new Set(['06c_staff'])
const joint=(q,y)=>rigid(add([0,y*S,0],q.t||[0,0,0]),q.x,q.y,q.z)
export function prizeSlots(selection){
 const {head,hand}=selection||{}
 return {head:head==='fox_mask_red'||head==='fox_mask_blue'?head:'',
   hand:hand==='festival_fan'?hand:''}
}

export function maskMatrix(model,pose,skin){
 const socket=transform(joint(pose.Body,566),joint(pose.Head,168))
 const at=skin==='daily'?[55,108,48]:[60,110,51]
 const tilt=transform(rigid(times(at,S),-.10,.59),rigid([0,0,0],0,0,-.39))
 return transform(model,transform(socket,tilt))
}

// Advance only with the actor's clock. Mirrors, frozen photos and all
// exposure samples share the wrist and its fitted fist, even as water moves.
export function carryFan(frame,closet,busy,held=null){
 const {hero:h,walk,photo}=frame
 if(busy||walk?.audition||frame.trial||photo?.landscape||closet.grip!=='free'||
    !held&&(!walk||!h.gait||h.flight||h.gait.landing||h.gait.action?.weight))return null
 const {time:t=h.poseTime||0,phase=0,turn=0,armMotion}=h.gait||{}
 const {amount=0,run=0}=armMotion||h.gait||{}
 const key=held||visitorPose(h,closet.id,'free')
 const step=-cos(TAU*phase-.08+.52*run),walkWeight=smooth(amount)
 // The elbow lifts on the approach. A softer return of the wrist pauses
 // for a moment before the next pair of strokes.
 const breath=sin(1.83*t),beat=4.9*t+.48*sin(1.23*t)
 const wave=sin(beat)*(.74+.26*cos(1.23*t)),lift=cos(beat-.48)
 // When turning into the fan, reach past the long side curl before the
 // paper turns inward. Keep the crook of the elbow on the outside.
 const wrist=blend([-114+8*wave,-59+4*breath+4*lift,139+3*lift+4*Math.max(0,turn)],
   [closet.id==='daily'?-143:-155,-116+9*run+5*step,105+11*step],walkWeight)
 const axis=unit(blend([-.18+.077*breath,1,-.06-.19*wave],[-.31,1,.10+.08*step],walkWeight))
 // The socket bore is local X. Project the forearm onto its normal plane
 // so the wrist follows the stroke without a twist about the handle.
 const arm=solveArm(-1,wrist,fore=>cross(cross(axis,fore),axis),
   cross(axis,[0,0,1]),false,[-.75,-1,-.42])
 arm.val=[0,0,0,0,0];arm.socket=true
 const arms=attachHands({...key.pose},{'-1':arm,1:key.joints.Left},0,key.blink,key.mouth)
 const recital={...key,...arms,cape:[arms.cape[0],key.cape[1]]}
 const [x,y,z]=arm.palm
 const centre=add(add(add(add(wrist,[0,97,0]),x,9.72),y,22.89488),z,11.89903)
 // A small wrist roll shows the painted side and the folded edges in turn.
 const twist=.14+.047*lift+.36*walkWeight
 const front=add(times(y,cos(twist)),z,sin(twist))
 const mount=matrix(cross(x,front),x,front,times(centre,S))
 return {recital,hidden,local:transform(joint(key.pose.Body,566),mount)}
}
