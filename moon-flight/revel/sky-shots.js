// A sky tap fixes a world-space point before the fuse starts. Rotating
// or walking away cannot drag the falling stars across the skyline.
import {add,angle,clamp,dist,unit} from '../sim.js'
import {drawShell} from './hanabi.js'

export function skyAim(v,city,w,u,y){
  if(!v||!(u>=0&&u<=1&&y>=0&&y<=1))return null
  const dx=(2*u-1)*v.invl[0],dy=(1-2*y)*v.invl[1]
  const ray=unit(v.F.map((f,i)=>f+dx*v.R[i]+dy*v.U[i]))
  if(!(ray[2]>.025))return null
  const floor=Math.max(.04,w.p[2])
  const d=Math.min(21,(floor+16-v.eye[2])/ray[2])
  if(d<9)return null
  // A roof takes precedence even when a shortcut is used, or in the gap
  // between two streamed scenery tiles.
  for(let k=.31;k<d;k+=.31)if(!city.airFree(...add(v.eye,ray,k)))return null
  const target=add(v.eye,ray,d)
  if(!city.airFree(...target))return null
  const p=[target[0],target[1],floor]
  const yaw=angle(v.eye,p)
  // Start above the parapet when the burst is seen beyond a roof.
  for(let z=target[2]-.24;z>floor;z-=.21){
    if(!city.airFree(p[0],p[1],z)){p[2]=z+.31;break}
  }
  const z=target[2]-p[2]
  if(z<1.47)return null
  const size=Math.min(1,Math.sqrt(v.invl[0]/v.invl[1]))
  const r=clamp(Math.min(z*.66,d*.205)*size,1.14,4.52)
  return {p,yaw,z,r,side:u<.46?-1:u>.54?1:0}
}

export function drawStreetShell(g,q,frame){
  if(!q.rocket||q.age>4.23||dist(g.view.eye,q.rocket.p)>54)return
  drawShell(g,q.rocket,q,frame.light||frame.calm||g.view.mirror,frame.calm?.44:1)
}
