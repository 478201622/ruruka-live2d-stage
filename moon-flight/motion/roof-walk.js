import {coords,mix} from '../sim.js'
import {roofStep} from '../rooftops.js'

const {hypot,exp,abs}=Math
// This surface is outside the ground navigation grid. Sweep a short
// braking distance in addition to the exact displacement. If a foot can
// slide along the rim, retain that component of its velocity.
export function roofWalk(w,dt,forward,side,pace){
 const {city,actor:a,p}=w
 const stick=hypot(forward,side)
 if(!stick&&hypot(a.vel[0],a.vel[1])<.0004){a.vel[0]=a.vel[1]=0;return}
 const scale=Math.min(1,1/(stick||1))*Math.min(1.13,pace*.48)
 const [vx,vy]=coords([0,0,0],w.viewYaw,forward*scale,side*scale)
 let dx=mix(a.vel[0],vx,1-exp(-17*dt)),dy=mix(a.vel[1],vy,1-exp(-17*dt))
 const ahead=(x,y,t)=>roofStep(city,p,p[0]+x*t,p[1]+y*t)
 const along=(x,y)=>{
   if(abs(x)+abs(y)<.00004)return 0
   if(ahead(x,y,.21))return 1
   if(ahead(x,y,.082))return .58
   if(ahead(x,y,.031))return .25
   return ahead(x,y,dt)?.12:0
 }
 if(!ahead(dx,dy,.21)){
   const x=along(dx,0),y=along(0,dy)
   dx*=x;dy*=y
 }
 let next=ahead(dx,dy,dt)
 if(!next){
   if(dx&&(next=ahead(dx,0,dt)))dy=0
   else if(dy&&(next=ahead(0,dy,dt)))dx=0
   else{a.vel[0]=a.vel[1]=0;return}
 }
 const [x,y,z]=next.p
 a.p=[x,y,z+1.6];a.vel[0]=dx;a.vel[1]=dy
 w.roof=next
}

export function roofHint(w){
 if(w.roof.standOnly)return '瓦顶驻足 · 取景'
 if(w.motion.pendingSeat)return '取消入座'
 if(w.motion.holding)return '起身 · B 离顶'
 const heading=w.roof.yaw
 if(!Number.isFinite(heading))return '面向边缘 · 悬腿坐'
 const names=['北','东北','东','东南','南','西南','西','西北']
 return '朝'+names[(Math.round(heading/45)+8)%8]+'近檐 · 悬腿坐'
}
