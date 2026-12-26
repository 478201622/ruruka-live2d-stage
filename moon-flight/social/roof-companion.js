import {coords,flat} from '../sim.js'
import {roofLedge,probeRoof} from '../rooftops.js'

// Validate both soles and the seat itself. A standing point on the ridge
// behind the first seat does not guarantee leg clearance over the edge.
export function roofSidePerch(city,roof,p,yaw,side){
 if(!roof||roof.standOnly||!p||!Number.isFinite(yaw))return null
 const site=roof.site||roof
 if(!site.box)return null
 const anchor=roofLedge(city,p,yaw)
 if(!anchor)return null
 const [l,b,r,t]=site.box
 const along=r-l>t-b?90:0
 const axes=[yaw+90]
 if(Math.min(r-l,t-b)<1.8&&Math.abs(Math.sin((along-yaw-90)*Math.PI/180))>.1)axes.push(along)
 for(const axis of axes)for(const d of [.95,1.12,1.35,1.48,.88])for(const k of [side,-side]){
   const q=coords(p,axis,k*d)
   if(q[0]<l||q[0]>r||q[1]<b||q[1]>t)continue
   const hit=probeRoof(city,[q[0],q[1],p[2]+.6])
   if(!hit||hit.id!==site.id||flat(q,hit.p)>.02||Math.abs(hit.z-p[2])>.28)continue
   const seat=roofLedge(city,hit.p,yaw)
   if(!seat||flat(seat.p,anchor.p)<.85||Math.abs(seat.p[2]-anchor.p[2])>.28)continue
   return {...seat,feet:hit.p,side:k}
 }
 return null
}
