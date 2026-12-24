// Coordinates are defined once by the physical stall. Both the camera ray and
// the jet from the actual nozzle intersect this rectangle in world space.
import {sub,add,angle,tilt,dist,clamp} from '../sim.js'

const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export function rackPlane(site){
 const {origin,toWorld}=site
 const right=sub(toWorld(1,0),origin),forward=sub(toWorld(0,0,1),origin)
 function hit(p,d,limit=Infinity){
   const speed=dot(d,forward)
   if(speed<1e-8)return null
   const u=dot(sub(origin,p),forward)/speed
   if(u<=0||u>limit)return null
   const world=add(p,d,u),local=sub(world,origin),x=dot(local,right),z=local[2]
   if(Math.abs(x)>1.685||z<.22||z>3.08)return null
   return {world,x,z,u}
 }
 return {
   hit,
   at(view,uv){
     if(!view)return null
     const dx=(uv[0]*2-1)*view.invl[0],dy=(1-uv[1]*2)*view.invl[1]
     return hit(view.eye,add(add(view.F,view.R,dx),view.U,dy))
   },
   // No crossing means no score. The collider only faces the street.
   cross(a,b){
     const contact=hit(a,sub(b,a),1)
     if(!contact)return null
     const [x,y,z]=contact.world
     return {x,y,z,material:'bubble',nx:-forward[0],ny:-forward[1],nz:0,rack:contact}
   },
   near(p){return Math.abs(p[0]-origin[0])<26&&Math.abs(p[1]-origin[1])<26&&Math.abs(p[2]-origin[2])<14}
 }
}

// The player stands to the left of the centre line. The camera can look over
// the right shoulder without putting the first row behind the head or gun.
export function rangeCamera(site,aspect){
 const ratio=clamp(aspect,.4,3)
 const eye=site.toWorld(.56,2.19,-5.69)
 const aim=site.toWorld(-.42,1.65)
 const fov=Math.max(40.5,Math.atan(2.57/(dist(eye,aim)*ratio))*360/Math.PI)
 return {p:eye,yaw:angle(eye,aim),pitch:tilt(eye,aim),fov,roll:0}
}
