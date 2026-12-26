import {angle,blend,clamp,coords,flat,rad,wrap} from '../sim.js'
import {pos} from '../npc.js'
import {sharedLens} from '../town/snack-counter.js'
import {landing} from './companion-walk.js'
import {lensAt} from '../walkview.js'

// A staged duet can be left outside the frame after a manual pan. Only
// remember a shutter with both faces inside the selected aspect ratio.
export function framedPair(f,i){
 const d=f.base.walk?.duet
 if(!i||i.obscured||f.landscape)return false
 if(d?d.id!==i.id||!d.companion:!f.base.free||!i.floating)return false
 const {cam,hero}=f.frame(),a=cam.yaw*rad,b=cam.pitch*rad,r=(cam.roll||0)*rad
 const [w,h]=f.format.split(':').map(Number)
 const inside=([x,y,z],lift)=>{
   const dx=x-cam.p[0],dy=y-cam.p[1],dz=z+lift-cam.p[2]
   const forward=dx*Math.sin(a)+dy*Math.cos(a),side=dx*Math.cos(a)-dy*Math.sin(a)
   const depth=forward*Math.cos(b)+dz*Math.sin(b),up=dz*Math.cos(b)-forward*Math.sin(b)
   const pad=depth*Math.tan(cam.fov*rad/2)-.07
   return depth>.22&&Math.abs(side*Math.cos(r)+up*Math.sin(r))<pad*w/h&&
     Math.abs(up*Math.cos(r)-side*Math.sin(r))<pad
 }
 const guest=d||i
 return inside(hero.p,.53)&&inside([guest.x,guest.y,guest.z],guest.size*(guest.perched>.5?.58:.79))
}

// Perched friends keep their actual skeleton, ledge and heading. Move only
// the lens toward open sky instead of staging a standing street portrait.
function roofPortrait(c,finder){
 const {actor:i,w}=c,base=finder.base
 if(!i.floating||!w.roof||i.obscured)return
 const duet={...spot(i,pos(i)),roofPair:true}
 const walk={...base.walk,duet,casualPair:!c.request}
 const seated=!!i.perched
 let cam=base.cam
 if(c.request||seated){
   const center=blend(base.hero.p,pos(i),.5)
   center[2]+=seated?.28:.54
   const [x,y]=finder.format.split(':').map(Number)
   const span=Math.max(i.body3D==='lady_koi'?3.64:3.21,(flat(base.hero.p,pos(i))+1.95)*1.4*y/x)
   for(const angle of [0,21,-21]){
     const view=lensAt(w.city,center,wrap(w.yaw+180+angle),8,span,43)
     if(view.span>span*.9){cam=view;break}
   }
 }
 finder.base={...base,walk,cam}
 finder.reset()
 finder.eyes=true
 c.caption?.('和'+i.name+(seated?'并肩坐在屋檐上':'一起看屋顶上的夜景'))
 return duet
}

const spot=(i,p)=>({...i,x:p[0],y:p[1],z:p[2],rhythm:null})
const degrees=[90,-90,70,-70,110,-110,145,-145,40,-40,0,180]

// Return a frame-local figure; the following feet stay where the player
// paused. Reserve the width of the cushion and the long curls behind it.
export function bySeat(c,seat,figures=[]){
 const w=c.w,i=c.actor
 if(!seat||!i)return i
 const others=figures.filter(q=>q.id!==i.id)
 for(const d of [1.36,1.64,1.18]){
   for(const deg of [91,-91,69,-69,46,-46]){
     const p=landing(w.city,w.p,coords(seat.base,seat.yaw+deg*c.side,d),others,.73)
     if(p&&flat(seat.base,p)>1.08)return spot(i,p)
   }
 }
 return flat(seat.base,pos(i))>1.03?spot(i,pos(i)):null
}

// Check the actual frame gate, not the browser aspect ratio. SharedLens
// already guards the line of sight to both faces, including temporary props.
function fit(cam,ratio,a,b,size){
 const c=Math.cos(cam.yaw*rad),s=Math.sin(cam.yaw*rad)
 const up=Math.sin(cam.pitch*rad),along=Math.cos(cam.pitch*rad)
 let tangent=0
 for(const [p,top,radius] of [[a,1.96,.43],[b,size+.06,.36]]){
   const dx=p[0]-cam.p[0],dy=p[1]-cam.p[1]
   const forward=dx*s+dy*c,side=dx*c-dy*s
   for(const z of [-.04,top]){
     const dz=p[2]+z-cam.p[2],depth=forward*along+dz*up
     if(depth<.25)return 180
     tangent=Math.max(tangent,Math.abs(dz*along-forward*up)/depth,(Math.abs(side)+radius)/(depth*ratio))
   }
 }
 return 2*Math.atan(tangent/.88)/rad
}

function obstruction(city,eye,p){
 if(!city.solid)return 0
 let cost=0
 for(const [z,price] of [[1.51,36],[.94,21],[.3,8]]){
   const q=[p[0],p[1],p[2]+z]
   for(let k=1;k<64;k++){
     if(city.solid(...blend(eye,q,k/64))){cost+=price;break}
   }
 }
 return cost
}

export function pairPortrait(c,finder){
 const base=finder.base,w=c.w,i=c.actor
 if(!base.walk||base.walk.audition||base.watchTank||base.trial)return
 const friends=base.walk.figures||[]
 const seat=base.seat?.seat
 const anchored=base.walk.companionPortrait
 if(anchored){
   // A snack invitation already has its own camera and player pose.
   const guest=friends.find(q=>q.model&&flat(anchored,pos(q))<.1)
   if(!guest)return
   finder.base={...base,walk:{...base.walk,duet:{...spot(guest,pos(guest)),special:c.special(guest.model)}}}
   return
 }
 if(!i||!w)return
 if(c.pause==='air'&&w.roof)return roofPortrait(c,finder)
 if(c.pause)return
 if(!c.request&&(w.sky?.water?.active||w.sky?.rod?.active||c.onAssignment?.()))return
 const [x,y]=finder.format.split(':').map(Number)
 const aspect=x/y
 const center=seat?.base||w.p,subject=seat?{...w,p:center}:w
 const others=friends.filter(q=>q.id!==i.id)
 let pair,cam,best=Infinity
 const tryPair=actor=>{
   if(!actor)return
   const view=sharedLens(subject,actor),b=pos(actor)
   const needed=fit(view,aspect,center,b,actor.size)
   const bearing=Math.abs(90-Math.abs(wrap(view.yaw-angle(center,b))))
   const score=Math.max(0,needed-46)*2+Math.max(0,2.8-view.span)*25+bearing*.14+
     Math.abs(wrap(view.yaw-w.viewYaw))*.013+flat(b,pos(i))*.14+
     obstruction(w.city,view.p,center)+obstruction(w.city,view.p,b)+(c.overlap?.(view,center,b,others)||0)
   if(score<best){
     best=score
     pair=actor
     cam={...view,fov:clamp(Math.max(view.fov,needed),36,78)}
   }
 }
 if(seat)tryPair(bySeat(c,seat,friends))
 else for(const offset of degrees){
   const radius=c.reach??(i.model==='arch'?1.02:1.18)
   const q=landing(w.city,w.p,coords(w.p,w.viewYaw+offset*c.side,radius),others,.7)
   if(q)tryPair(spot(i,q))
   if(best<1.3)break
 }
 if(!pair)tryPair(spot(i,pos(i)))
 if(!pair||flat(pos(pair),center)<.85)return
 pair.special=!!i.model&&c.special(i.model)
 // Reserve both subjects' silhouettes when the festival crowd is rendered.
 // An ordinary P shot may still participate in wildlife and postcard grading.
 const walk={...base.walk,duet:pair,companionPortrait:pos(pair),casualPair:!c.request,
   figures:friends.map(q=>q.id===i.id?pair:q)}
 finder.base={...base,walk,cam}
 finder.reset()
 if(!seat){
   // A staged tea visit sets its own body angle so the two cups meet.
   // For a walk, start both 3D and Live2D portraits facing the lens.
   if(i.companion)finder.pair()
   else finder.facing=true
   finder.pose=pair.special?c.profile.pose:'wave'
   finder.p=i.model==='star_lan'?.47:.54
 }
 c.caption?.(pair.special?c.profile.quote:'和'+i.name+'合影'+(i.model?' · 赠送最爱小吃可开启专属姿势':''))
 return pair
}
