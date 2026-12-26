// Actor sockets use the same Y-up art units on the white, shadow and everyday rigs.
import {add,sub,unit,blend,mix,smooth} from '../sim.js'
import {matrix,transform,rigid} from '../pilot.js'
import {cross,times,TAU} from '../ornaments.js'
import {solveArm,attachHands,airborne,elbowAt} from '../gestures.js'
import {visitorPose,stance,shift} from '../stance.js'
import {carryFish} from '../fish-bag.js'
import {carryFan,maskMatrix} from '../prize-pose.js'

export const S=.00192
const {sin,cos}=Math
const hidden=new Set(['06c_staff'])
const headIDs=new Set(['fox_mask_red','fox_mask_blue','sakura_pin','goldfish_clip','star_beret','shadow_veil_eye'])
const handIDs=new Set(['festival_fan','sparkler_stick','glow_pinwheel','paper_umbrella','instant_cam'])
const auraIDs=new Set(['sakura_step','tear_ripple','star_trail','firefly_orbit','moon_petal_halo','gold_bell_note'])
// The two numbers are the centre height and radius of the next edible part.
// The renderer and the inverse solve both use these values.
export const servings={
 mint_cone:[[90,16.8],[64,18.3],[48,11]],
 sakura_taiyaki:[[82,14],[65,12],[47,10]],
 candied_apple:[[62,23],[55,17],[44,10]],
 seasalt_dango:[[88,11.7],[65.5,11.7],[43,11.7]],
 osmanthus_jelly:[[63,18],[55,14],[46,10]],
 star_shaved_ice:[[77,19],[62,16],[51,11]]
}
const edible=id=>Object.hasOwn(servings,id)
export function selection(raw={}){
 const {head,hand,aura,food,dye}=raw||{}
 return {head:headIDs.has(head)?head:'',hand:handIDs.has(hand)?hand:'',
   aura:auraIDs.has(aura)?aura:'',dye:['sakura','moon','dusk'].includes(dye)?dye:'',
   food:edible(food?.id)&&Number.isInteger(food.bites)&&food.bites>=0&&food.bites<3?
     {id:food.id,bites:food.bites}:null}
}
export const fits=(id,skin)=>id==='star_beret'?skin!=='shadow':
  id==='shadow_veil_eye'||id==='moon_petal_halo'?skin==='shadow':true

export function snackClock(){
 let bite=null
 return {
   get bite(){return bite},
   start({id,bites}={}){
     if(bite||!edible(id)||!Number.isInteger(bites)||bites<1||bites>3)return false
     bite={id,bites,time:0}
     return true
   },
   sync(food){
     if(bite&&(food?bite.id!==food.id||bite.bites!==food.bites:bite.bites!==3))bite=null
   },
   advance(dt){
     if(bite&&(bite.time+=dt)>=1.28)bite=null
   }
 }
}

const joint=(q={},y)=>rigid(add([0,y*S,0],q.t||[0,0,0]),q.x,q.y,q.z)
const local=(p,x=0,y=0,z=0)=>rigid(times(p,S),x,y,z)
export const point=(m,[x,y,z])=>[0,1,2].map(i=>m[12+i]+S*(m[i]*x+m[4+i]*y+m[8+i]*z))
export function headMatrix(model,pose,skin,id){
 if(!fits(id,skin)||!headIDs.has(id))return null
 if(id.startsWith('fox_'))return maskMatrix(model,pose,skin)
 const base=transform(transform(model,joint(pose.Body,566)),joint(pose.Head,168))
 if(id==='shadow_veil_eye')return base
 const daily=skin==='daily'
 if(id==='star_beret')return transform(base,local(daily?[41,121,13]:[50,125,19],.15,.2,-.47))
 return transform(base,local(daily?[55,94,52]:[60,98,48],-.08,.69,-.24))
}

const offset=(basis)=>add(add(times(basis[0],9.72),basis[1],22.89488),basis[2],11.89903)
const project=(v,n)=>unit(cross(cross(n,v),n))
// The forearm points through the grip. The axis of the grip stays fixed
// relative to the object even when its pitch turns toward the lips.
function grasp(centre,axis,pole){
 let wrist=add(centre,[.42,.23,1],-21),y,z
 for(let i=0;i<10;i++){
   const elbow=elbowAt([-63,0,-18],wrist,pole)
   z=unit(cross(axis,sub(wrist,elbow)))
   y=cross(z,axis)
   wrist=sub(centre,offset([axis,y,z]))
 }
 const arm=solveArm(-1,wrist,y,z,false,pole)
 arm.val=[0,0,0,0,0]
 arm.socket=true
 return arm
}
function inHand(key,id,centre,axis,pole,front,other=key.joints.Left){
 const arm=grasp(centre,axis,pole)
 const parts=attachHands({...key.pose},{'-1':arm,1:other},0,key.blink,key.mouth)
 const recital={...key,...parts,cape:[parts.cape[0],other===key.joints.Left?key.cape[1]:parts.cape[1]]}
 const pivot=add(add(arm.wrist,[0,97,0]),offset(arm.palm))
 const y=arm.palm[0],z=project(front,y)
 const m=matrix(cross(y,z),y,z,times(pivot,S))
 return {id,recital,hidden,local:transform(joint(key.pose.Body,566),m)}
}
const envelope=(t,a,b,c,d)=>smooth((t-a)/(b-a))*smooth((d-t)/(d-c))
function chew(key,t){
 const reach=envelope(t,.02,.46,.59,1.1),nod=envelope(t,.17,.47,.55,.87)
 const happy=envelope(t,.43,.74,.94,1.28)
 const nibble=sin(2*Math.PI*(t-.55)*3.65)*happy
 const pose={...key.pose},head=pose.Head
 pose.Head={...head,x:mix(head.x||0,.113,nod)-.036*happy+.016*nibble,
   y:mix(head.y||0,-.124,reach),z:(head.z||0)+.038*happy-.042*reach}
 for(const side of [-1,1]){
   const eye=side<0?'11_iris_L':'12_iris_R',brow=side<0?'15_brow_L':'16_brow_R'
   // Preserve the curved eye surface. Moving the iris straight down would
   // bury it in the sclera as the head turns toward the raised hand.
   const gaze=pose[eye]?.t||[0,0,0]
   pose[eye]={t:blend(gaze,[-.00135,-.00087,.00049*side+.00018],reach)}
   const browPose=pose[brow]||{}
   pose[brow]={...browPose,t:blend(browPose.t||[0,0,0],[0,.0021,0],happy),
     z:mix(browPose.z||0,-.036*side,happy)}
 }
 pose['18_mouth_closed']={t:[0,.00082*nibble,.00011*happy]}
 return {...key,pose,smile:mix(key.smile||0,1,happy),
    blink:Math.max(key.blink||0,.97*envelope(t,.376,.548,.744,.99)),mouth:t>.26&&t<.561}
}
function carryFood(key,food,bite,step,w,breath){
 const id=bite?.id||food.id,t=bite?.time||0
 const before=bite?bite.bites-1:food.bites
 const level=before+Number(t>=.555)
 const [height,r]=servings[id][before]
 const lift=envelope(t,0,.455,.57,1.13)
 // Mouth centre in the shoulder frame, including the current head nod.
 // Rest the back of the scoop against the lips. No collision is guessed
 // from the camera or from a single specially posed screenshot.
 if(bite)key=chew(key,t)
 const lips=times(point(joint(key.pose.Head,71),[0,26.5,57.3]),1/S)
 const contact=add(lips,unit([-.21,-.47,.86]),r+.75)
 const take=unit([.18,1,-.9])
 const to=sub(contact,times(take,height))
 const rest=[-102-21*w,-39+2.2*breath-33*w+6*step,145+5*w+9*step]
 const centre=blend(rest,to,lift)
 centre[2]+=21*sin(lift*Math.PI)
 const axis=unit(blend([-.115,1,-.024+.05*step],take,lift))
 const pole=blend([-.85,-1,-.45],[-1.5,-1,-.64],lift)
 const hold=inHand(key,level<3?id+'_'+level:'',centre,axis,pole,[.1,0,1])
 hold.eating=!!bite
 hold.level=level
 return hold
}
// Keep the actual arm lengths as the empty hand opens or returns to a bag.
// A prop won't reappear until its grip has settled in the restored pose.
function release(hold,goal,t){
 const k=hold.recital,w=smooth((t-.57)/.676)
 if(!w)return
 const right=shift(k.joints.Right,goal.joints.Right,w,-.143,.028)
 if(w<1)right.socket=!!goal.joints.Right.socket||w<.1
 const left=k.joints.Left===goal.joints.Left?k.joints.Left:shift(k.joints.Left,goal.joints.Left,w)
 const parts=attachHands({...k.pose},{'-1':right,1:left},0,k.blink,k.mouth)
 parts.cape=parts.cape.map((v,i)=>mix(v,goal.cape[i],w))
 hold.recital={...k,...parts}
}
export function carryObject(f,closet,prizes,bite,busy=false,bagAfter=null,held=null){
 const {hero:h,walk,photo}=f,{hand:id,food}=prizes
 if(busy||(!bite&&!food&&!id)||walk?.audition||f.trial||photo?.landscape||
    closet.grip!=='free'||h.gait?.landing||!held&&h.gait?.action?.weight)return null
 const flying=!walk&&f.free&&id==='glow_pinwheel'&&!food&&!bite&&!h.gait
 if(!held&&!flying&&(!walk||!h.gait||h.flight))return null
 if(!food&&!bite&&id==='festival_fan'){
   const fan=carryFan(f,closet,false,held)
   return fan&&{...fan,id}
 }
 const {time:t=h.poseTime||0,armMotion,phase=0}=h.gait||{}
 const {amount=0,run=0}=armMotion||h.gait||{},w=smooth(amount)
 const step=-w*cos(TAU*phase-.08+.52*run),breath=sin(t*1.76)
 const key=held||(flying?stance(airborne({...h.cues,time:t,flight:h.flight,bank:h.bank,turn:h.turn,
    drive:h.drive,lean:h.lean,carry:false}),'free',{time:t},smooth(((h.flight||0)-.04)/.55)):
    visitorPose(h,closet.id,'free'))
 if(!key?.joints?.Left)return null
 if(food||bite){
   const hold=carryFood(key,food,bite,step,w,breath)
   if(hold.level===3){
     const resume=bagAfter?carryFish(f,closet,bagAfter):carryObject(f,closet,{hand:id})
     release(hold,resume?.recital||key,bite.time)
   }
   return hold
 }
 const pole=[-.79,-1,-.38]
 if(id==='instant_cam'){
   const high=photo?1:0
   const centre=[-49,-80+59*high+2*breath+3*step,146+7*high+5*step]
   const axis=unit([.04,1,-.042+.038*breath])
   const other=solveArm(1,[66,centre[1]-19,centre[2]-21],[-.29,.66,.67],[-1,.05,-.22],false,[.59,-1,-.42])
   other.val=[.57,.62,.56,.55,.52]
   return inHand(key,id,centre,axis,pole,[0,0,1],other)
 }
 if(id==='paper_umbrella'){
   const centre=[-142-8*w,-13+1.3*breath+4*step,119+5*step]
   return inHand(key,id,centre,unit([.27-.012*breath,1,-.29-.02*step]),pole,[0,0,1])
 }
 if(id==='glow_pinwheel'){
   const centre=flying?[-202,-43,98]:[-146-18*w,-48+3*breath-18*w+6*step,126+11*step]
   return inHand(key,id,centre,unit([-.226,1,.125+.044*step]),pole,[-.16,0,1])
 }
 if(id==='sparkler_stick'){
   const arc=sin(t*2.24)*(.76+.24*sin(t*1.14)),tip=cos(t*2.24)
   const centre=[-133+31*arc-22*w,-43+18*tip-27*w+4*step,138+6*step]
   return inHand(key,id,centre,unit([-.24+.23*arc,1,.17-.13*tip]),pole,[0,0,1])
 }
 return null
}
