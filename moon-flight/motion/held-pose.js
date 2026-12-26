import {add,blend,clamp,mix,smooth,unit} from '../sim.js'
import {attachHands,solveArm,gesturePose,airborne} from '../gestures.js'
import {groundPose,restPitch} from '../gait.js'
import {stance,shift,visitorPose} from '../stance.js'
import {ridePose} from '../paper-ride.js'
import {carryObject} from '../trinkets/poses.js'
import {rigid,transform} from '../pilot.js'
import {samples} from './postures.js'

const {sin,cos,PI}=Math
const S=.00192
const hidden=new Set(['06c_staff'])
const sideKey=s=>s<0?'Right':'Left'
const swing=t=>sin(t*(2*PI/3.4))

// All ankle paths are in the local floor frame. The root has already
// followed the hip; counter its drop to plant the boot at world height.
function soles(s,weights,time,drop,daily){
 const {sit_ground:g=0,sit_ledge:l=0,crouch:c=0,kneel_wish:k=0,
   lean_sky:b=0,tiptoe:r=0,hover_sit:h=0}=weights
 const back=s<0
 const idle=1-g-l-c-k-b-r-h
 const sway=s*swing(time),roll=.04*swing(time+.42)
 const pendulum=.084+.208*sway+roll
 const restLateral=daily?.128:.067,restZ=daily?-s*.112-.024:-s*.0263
 const lateral=s*(restLateral*idle+.062*l+.116*c+.101*k+.057*r)+
    (.23+s*.062)*g+(-.113+s*.068)*b+((daily?.275:.241)+s*.066)*h
 const forward=idle*restZ+g*(.615-s*.043)+l*(.363+.351*sin(pendulum))+
    c*(.046-s*.017)+k*(back?-.345:.397)+b*(.635+s*.035)+r*(.037-s*.021)+
    h*(.334+.054*sway-s*.027)
 const pitch=restPitch+g*(-.47+s*.046)+l*(.32-.71*pendulum)+
    k*(back?.961:0)-b*.463+r*PI*.1+h*(.39-.17*sway)
 // Small clearance waves only on the travelling foot. A crouch and the
 // forefoot balance have two planted supports throughout.
 const lift=drop+l*(-.364+.351*(1-cos(pendulum)))+h*(.337+.034*sway)+
   .042*(sin(g*PI)+sin(b*PI))+(back?.11:.035)*sin(k*PI)
 return {side:s,u:0,t:0,lateral,forward,pitch,lift,plane:g+b+l+h}
}

function bodyTake(frame,daily){
 const {weights:w,time:t,strength:v,drop}=frame.stance
 const {sit_ground:g=0,sit_ledge:l=0,crouch:c=0,kneel_wish:k=0,
   lean_sky:b=0,tiptoe:r=0,hover_sit:h=0}=w
 const lean=.032*g+.04*l+.373*c+.165*k-.575*b+.098*r-.054*h+.097*sin(PI*v)
 const twist=.112*g+.021*l-.096*k+.168*h
 const steps=[-1,1].map(s=>soles(s,w,t,drop,daily&&frame.free))
 const key=groundPose({time:t,steps,posture:{lean,twist,hip:v,dip:0,balanceRoll:.032*g+.019*k-.016*h}})
 const pose=key.pose
 pose.Head.x+=-.063*g-.035*l-.184*c+.053*k-.145*b-.27*r+.023*h
 pose.Head.y+=.047*g-.086*k+.135*h+.045*v*sin(t*.67)
 pose.Head.z+=.065*g-.054*k+.046*l-.057*h+.014*v*sin(t*1.12)
 // The shoulder mantle follows the chest, but the skirt still hangs
 // from the hips. Counter-rotate it before shaping its overlapping folds.
 pose['04c_skirt']={x:-.018-lean,y:-twist*.73,z:-pose.Body.z*.84}
 const wind=.126*(g+b+l+h)+.075*c+.066*k+.037*r+.017*sin(1.67*t)
 pose['02_back_hair']={x:wind-lean*.38,y:-twist*.5,z:.017*sin(.77*t)}
 pose['01_back_veil']={x:wind*.8-lean*.33,y:0,z:0}
 const rest=g+b+c+k+l+h
 key.seated=smooth(rest)
 const lift=(daily?.77:.12)*sin(g*PI)*(1-smooth((g-.58)/.31))
 key.lap=[g+lift,b+.47*sin(b*PI),h,k]
 key.paperSeat=daily?h:0
 key.floorRest=frame.walk?{height:mix(frame.walk.p[2],frame.stance.ledge?.[2]??frame.walk.p[2],l),spread:g+b+c+k,edge:l}:null
 return key
}

function hand(s,w,key,t){
 const {sit_ground:g=0,sit_ledge:l=0,crouch:c=0,kneel_wish:k=0,lean_sky:b=0,
   tiptoe:r=0,hover_sit:h=0}=w
 const breath=sin(1.67*t+.54*s),left=s>0
 let wrist=[s*78,-98+1.2*breath,128],up=[-.55*s,-.18,.89],palm=[-.17*s,-1,-.27]
 let pole=[s*.94,-.93,-.41],val=[.64,.81,.77,.73,.66],amount=0
 const aim=(v,point,direction,normal,elbow=pole,values=val)=>{
   if(!v)return
   amount+=v
   const f=v/amount
   wrist=blend(wrist,point,f);up=blend(up,direction,f);palm=blend(palm,normal,f)
   pole=blend(pole,elbow,f);val=blend(val,values,f)
 }
 aim(l,[s*74,-93+1.8*breath,129],up,palm)
 const settle=smooth((h-.63)/.36)
 aim(h,[s*74+32,-63+1.1*breath-settle*((left?46:56)+(key.paperSeat?2:0)),129],
    [-.55*s,left?-.38:-.22,.89],palm,[s*1.22,-.43,-.12])
 aim(g,[s*70+36,6+1.6*breath,154],up,palm,[s*1.32,-.33,-.17])
 aim(c,[s*73,-15+breath,151],[-.33*s,.14,.86],[-.15*s,-.89,-.44])
 aim(k,left?[68,-62,139]:[-73,-48,126],[-.32*s,-.19,.92],[-.06*s,-1,-.21])
 aim(r,left?[205,-124,46]:[-102,86,112],left?[.17,-.85,.61]:[.82,.32,.32],
    left?[-.92,-.17,.18]:[.12,-.83,.42])
 if(b){
   const a=key.pose.Body.x,z=-99,cs=cos(a),sn=sin(a)
   // Invert the chest pitch and breathing offset. Left and right cuffs
   // have different scallop depths; the left palm takes a steeper angle.
   const depth=left?.0365:.0312
   const y=((.752+depth-key.pose.Body.t[1])/S-566+z*sn)/cs-97
   aim(b,[s*146,clamp(y,-183,-142),z],[s*.4,-sn+(left?-.071:.041),-cs],[-.13*s,-cs,sn],
      [s*.81,.24,-1],[.91,1,1,1,1])
 }
 const d=add(wrist,[s*63,0,-18],-1)
 if(Math.hypot(...d)>211.75)wrist=add([s*63,0,-18],unit(d),211.75)
 const j=solveArm(s,wrist,up,palm,false,pole)
 j.val=val
 return j
}

export function manner(key,mood){
 if(!mood)return key
 const pose={...key.pose},head=pose.Head
 const shy=mood==='shy',smile=shy||mood==='happy'||mood==='smile',think=mood==='think'
 const surprise=mood==='surprise',puff=mood==='puff',calm=mood==='calm'
 const closed=mood==='closed'
 pose.Head={...head,x:(head.x||0)+(shy?.086:surprise?-.081:puff?.041:0),
    z:(head.z||0)+(think?.165:shy?-.101:smile?.021:0),y:(head.y||0)+(think?-.097:0)}
 for(const s of [-1,1]){
   const id=s<0?'15_brow_L':'16_brow_R'
   const z=surprise?.059:think?.062*s:shy?.067:puff?-.145:0
   pose[id]={...pose[id],z:s*z,t:[0,surprise?.008:smile?.0024:puff?-.0035:think?.003*s:0,0]}
   if(think||shy)pose[s<0?'11_iris_L':'12_iris_R']={t:think?[.0027,.0018,-s*.00081]:[-.0021,-.002,.00066*s]}
 }
 const blink=closed?1:Math.max(key.blink||0,shy?.37:smile?.20:calm?.12:0)
 if(puff||surprise)pose['18_mouth_closed']={t:[0,puff?.003:0,.0004]}
 return {...key,pose,blink,smile:smile?1:closed?.46:0,puff:puff?1:0,mouth:surprise}
}

function addHands(key,base,track,action){
 const {strength:v,weights:w,time:t}=track
 const arms={},pose={...key.pose}
 const hold=action?.weight||0
 const gesture=hold?gesturePose(action.id,action.p):null
 if(gesture){
   const head=gesture.pose.Head
   for(const q of ['x','y','z'])pose.Head[q]+=hold*(head?.[q]||0)
 }
 for(const s of [-1,1]){
   let arm=base.joints[sideKey(s)]
   if(v){
     // Hands clear the side panels first, then descend onto the lap.
     // Behind a reclined torso, follow an outward arc to the floor.
     const behind=(w.lean_sky||0)/v
     const phase=1-(1-v)**(1.46-.46*behind)
     const out=.51+behind*(.44*(1-smooth(v/.34))-.13)
     const reach=.39-.65*behind+.51*(w.sit_ground||0)
     arm=shift(arm,hand(s,w,key,t),phase,s*out,reach)
   }
   if(hold){
     // A single-hand gesture leaves the supporting palm on the floor.
     const lead=['point','peace'].includes(action.id)?1:-1
     const both=['clap','think','cheek','rally'].includes(action.id)
     if(both||s===lead)arm=shift(arm,gesture.joints[sideKey(s)],hold,s*.105,.062)
   }
   arms[s]=arm
 }
 const parts=attachHands(pose,arms,0,Math.max(key.blink||0,(gesture?.blink||0)*hold),
   !!gesture?.mouth&&hold>.6)
 return {...key,...parts,hem:(base.hem||0)*(1-smooth(v/.46)),twoHanded:false}
}

function basePose(f,skin,ride){
 if(ride)return ridePose(ride,'free',skin)
 if(f.walk)return visitorPose({...f.hero,gait:{...f.hero.gait,action:null}},skin,'free')
 const h=f.hero
 return stance(airborne({...h.cues,time:h.poseTime,flight:h.flight,bank:h.bank,turn:h.turn,lean:h.lean}),
   'free',{time:h.poseTime},smooth(((h.flight||0)-.04)/.55))
}

// Reuse the hand/prop sockets after the lower body and expression are
// solved. Prop previews never enter the inventory, wallet or snack clock.
export function heldPose(f,closet,prizes={},bite=null,ride=null){
 const track=f.stance
 if(!track||!f.hero||f.seat||f.catch||f.climb||f.trial||f.watchTank||f.walk?.audition||f.photo?.landscape)return null
 const {time,preview,emotion,face}=track
 const action=f.photo&&'action' in f.photo?f.photo.action:f.hero.gait?.action??track.action
 // Pure expressions retain the currently equipped item and hand rig.
 if(!track.strength&&!action&&!preview)return null
 const skin=closet.id
 const base=basePose(f,skin,ride)
 if(!base?.joints)return null
 const key=track.strength?bodyTake(f,skin==='daily'):base
 const bare=addHands(key,base,track,action)
 const mood=manner(bare,emotion||face)
 const present=preview&&Object.hasOwn(samples,preview)
 const gear=present?preview==='mint_cone'?{food:{id:preview,bites:0}}:{hand:preview}:prizes
 const show=present||closet.grip==='free'
 const active=show&&(!action?.weight||!!bite||['point','peace'].includes(action?.id))
 const prop=active?carryObject(f,{id:skin,grip:'free'},gear,present?null:bite,false,null,mood):null
 return {recital:prop?.recital||mood,hidden,prop}
}

// While the everyday rider sits sideways, the supporting fold rises to
// the hip and turns under the thighs. Both knees clear its leading edge.
export function seatedPlane(model,track){
 const k=track?.weights?.hover_sit||0
 const turn=smooth(k/.77)
 return k?transform(model,rigid([-.107*turn,.75*k,-.617*turn],0,-.9*turn,0)):model
}
