import {add,clear,coords} from '../sim.js'

// A crossing consumes part of the curve, never a period of invulnerability.
// There is always a valid position for brake, recast, B and photo mode.
export function passage(city,point,from,span,yaw=null){
 const n=Math.max(1,Math.ceil((1-from)*span/.065))
 for(let i=0;i<=n;i++){
   const t=from+(1-from)*i/n,p=point(t)
   if(!clear(null,p))return null
   if(!clear(city,p))continue
   // Skip tiny cavities in a wall where the body fits but cannot move.
   if(t<1){
     const ahead=from+(1-from)*Math.min(n,i+6)/n
     if(!clear(city,point(ahead)))continue
     if(yaw!=null&&!clear(city,coords(p,yaw,-.15)))continue
   }
   return {p,t}
 }
 // A card may run out right in the thickness of a pillar or parapet.
 // Grant a little forward run-out; never move an actual landing target.
 if(yaw!=null){
   const end=point(1)
   for(let i=1;i<=32;i++){
     const p=coords(end,yaw,i*.1)
     if(clear(city,p)&&clear(city,coords(p,yaw,-.16))&&clear(city,coords(p,yaw,.32))&&
       clear(city,add(p,[0,0,.08])))return {p,t:1}
   }
   // Prefer air alongside a bulky building or just above the roof. If
   // the entire facade is closed, leave braking room on the near side.
   for(let i=1;i<=80;i++){
     const d=i*.16
     for(const [along,side] of d<4.9?[[0,0],[0,-1],[0,1],[-1,0]]:[[0,0]]){
       const p=coords(end,yaw,along*d,side*d,along||side?0:d)
       if(clear(city,p)&&clear(city,coords(p,yaw,.42))&&clear(city,add(p,[0,0,.3]))&&
         clear(city,add(p,[0,0,-.1])))return {p,t:1}
     }
   }
 }
 return null
}
