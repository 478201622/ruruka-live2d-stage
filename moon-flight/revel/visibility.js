import {dist} from '../sim.js'

// Use the static voxel volume, never a synchronous depth-buffer read on hover.
// The smaller, exact solid() cells matter along fences and next to wooden posts.
export function clearSight(city,eye,p){
 if(!city.solid)return true
 // Sample twice per 1/8 m cell. A fixed step from the eye makes every
 // visible prefix of a ray agree, even if the surface depth changes.
 const n=dist(eye,p)*16
 if(n<=1)return true
 const dx=(p[0]-eye[0])/n,dy=(p[1]-eye[1])/n,dz=(p[2]-eye[2])/n
 for(let j=1;j<n;j++)if(city.solid(eye[0]+dx*j,eye[1]+dy*j,eye[2]+dz*j))return false
 return true
}
