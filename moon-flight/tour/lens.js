import {angle,tilt,mix,blend,clamp,smooth,coords} from '../sim.js'

export const look=(p,target,fov=45,roll=0)=>({p,yaw:angle(p,target),pitch:tilt(p,target),fov,roll})
export const between=(t,a,b)=>clamp((t-a)/(b-a),0,1)
export const ease=(t,a,b)=>smooth(between(t,a,b))
export function around(p,yaw,distance,elevation=0,up=0,fov=43,shift=0,roll=0){
 const target=coords(p,yaw,0,shift,up)
 return look(coords(target,yaw,-distance,0,elevation),target,fov,roll)
}
export const pass=(u,p,q,x,y,fov=45,roll=0)=>look(blend(p,q,u),blend(x,y,u),fov,roll)
export function portrait(f,u,a,b){
 // Relative to the live character pivot, with a small dolly throughout.
 return around(f.hero.p,...a.map((n,i)=>mix(n,b[i]??n,u)))
}
