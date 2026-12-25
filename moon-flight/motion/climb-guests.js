import {coords,dist} from '../sim.js'
import {hosts} from '../npc.js'
import {companionPose} from '../social/companion-pose.js'

export const adventureCast=Object.freeze({
 hat:'arch',crane:'tml',owl:'kirishima-mio',koi:'star_lan',whale:'ds',tea:'hiakari-inori'
})
const {sin}=Math
const fix=()=>({x:0,y:0,lift:0,roll:0,gather:0,arm:0,forward:0,depth:0})
function station(site,phase){
 if(phase==='intro')return site.friend
 if(phase!=='done')return null
 if(site.friendSeat){
   const {p,yaw}=site.friendSeat
   // The Live2D plane turns toward the lens. Leave enough clearance
   // past the gilt edge for the near sleeve and the hanging shins.
   return coords(p,yaw,.403,0,-.775)
 }
 return site.friendEnd
}

// A temporary cast is never appended to the room roster. Keeping one life
// cycle for the stage lets the guest return after an airborne interval
// without reloading or changing the player's chosen shopkeeper.
export function createAdventureCast({load,ready,release}){
 let held=null,sequence=0
 function clear(){
   const old=held
   held=null
   if(old)release(old.actor.id)
 }
 function prepare(site,phase='intro'){
   const model=site&&adventureCast[site.id]
   const p=model&&station(site,phase)
   if(!p)return Promise.resolve(false)
   if(held&&held.actor.model===model&&!held.failed)return held.pending
   clear()
   const [x,y,z]=p
   const actor={model,x,y,z,id:'adventure.'+site.id+'.'+(++sequence),
     role:'guest',name:hosts[model][0],adventure:site.id,yaw:null,
     size:model==='ds'?1.43:model==='tml'?1.54:1.68}
   const job=held={actor,shown:false}
   job.pending=Promise.resolve().then(()=>load(actor)).then(()=>{
     if(job!==held){release(actor.id);return false}
     return ready(actor)
   }).catch(()=>{job.failed=true;return false})
   return job.pending
 }
 function frame(f){
   const a=f.adventure
   if(!a?.site){
     if(held?.shown)clear()
     return
   }
   if(f.watchTank||f.walk?.audition||f.trial||f.photo?.landscape)return
   const {site,phase}=a
   const p=station(site,phase)
   if(!p||!adventureCast[site.id]||dist(f.cam.p,p)>42)return
   if(held?.actor.model!==adventureCast[site.id])prepare(site,phase)
   const i=held.actor
   held.shown=true
   if(!ready(i))return
   ;[i.x,i.y,i.z]=p
   i.seated=phase==='done'&&!!site.friendSeat
   i.scenePhase=phase
   return i
 }
 function visible(figures,f){
   const i=frame(f)
   if(!i)return f.climb?figures.filter(q=>!q.companion):figures
   return [...figures.filter(q=>q.model!==i.model&&!q.companion&&!q.rareGuest),i]
 }
 return {prepare,clear,visible,get actor(){return held?.actor||null},
   get ready(){return !!held&&ready(held.actor)}}
}

// Work through the resident's own paired sleeve/leg channels. Reuse the
// already matched greetings, excluding the unrelated gift props.
export function adventurePose(i,face,t,photo){
 const walk={legs:[fix(),fix()],energy:0,weight:0,head:0,chest:0,facing:0,rise:0,turn:0}
 const breath=sin(t*2.1),nod=sin(t*1.57)
 if(photo)face.left=face.right=1
 face.smile=.71+.14*nod;face.blush=.31;face.mouth=.12
 if(i.seated){
   walk.seated=true
   face.x=10+5*nod;face.y=7+5*breath;face.z=6+3*nod
   face.gaze=.23+.22*nod;face.bodyX=4.7;face.bodyZ=1.4*nod
   for(const [k,leg] of walk.legs.entries()){
     const side=k?-1:1
     leg.x=-.009*side-.019;leg.gather=.26;leg.roll=.197*side-.13
     leg.y=.142+.007*side*sin(2.8*t);leg.lift=.073
     leg.arm=side*.22+.06*breath
   }
   return {walk}
 }
 const toast=companionPose(i,face,walk,null,{time:1.4+.36*nod},false)
 if(i.adventure==='hat'){
   face.y=13;face.x=6*nod;face.brow=.44
   face.left=face.right=1;face.mouth=.29+.16*breath
   walk.rise=.026*nod**4
 }else if(i.adventure==='owl'&&i.scenePhase==='done'){
   face.x=11;face.y=6;face.gaze=.5
 }else if(i.adventure==='tea'){
   face.brow=.16;face.gaze=-.41;face.y=4*nod
   walk.legs[0].arm=.65+.66*breath
 }
 return {walk:toast?.walk||walk}
}
