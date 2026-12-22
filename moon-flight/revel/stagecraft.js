// Performer's right, depth away from the audience, height above the stage.
import {add,sub,blend,unit,rad,smooth,clamp} from '../sim.js'
import {cross,times} from '../ornaments.js'

export const tau=2*Math.PI,Z=[0,0,1],X=[1,0,0],Y=[0,1,0]
export const gold=[2.68,1.19,.23],milk=[2.4,2.2,1.62],ice=[.28,1.48,3.05],sakura=[2.74,.32,.84],sea=[.053,1.77,1.9],lilac=[1.35,.55,2.87]
const {cos,sin,max}=Math

// gpu.view supplies homogeneous clipping planes, with lengths depending on
// field of view and aspect ratio. Compare against a sphere in world metres.
export function inView(view,p,r,h=0){
  for(const [x,y,z,w] of view.planes){
    const d=x*p[0]+y*p[1]+z*(p[2]+h)+w
    if(d<0&&d*d>r*r*(x*x+y*y+z*z))return false
  }
  return true
}

export function space(s){
  const {p:[x,y,h]}=s,c=cos(s.yaw*rad),k=sin(s.yaw*rad)
  const world=(r=0,d=0,z=0)=>[x+c*r+k*d,y-k*r+c*d,h+z]
  world.dir=(r=0,d=0,z=0)=>[c*r+k*d,-k*r+c*d,z]
  world.local=p=>[(p[0]-x)*c-(p[1]-y)*k,(p[0]-x)*k+(p[1]-y)*c,p[2]-h]
  return world
}
export const gate=(t,a,b,c,d)=>smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)))
export function ribbon(g,points,width,tint,k=1){
  for(let i=1;i<points.length;i++){
    const f=i/points.length
    g.line(points[i-1],points[i],width*(1-.75*f),tint,k*(1-f))
  }
}
export function vase(g,o,rows,n=12,phase=0){
  const at=(row,i)=>g.around(o,row[1],phase+tau*i/n,row[0])
  for(let j=1;j<rows.length;j++){
    const a=rows[j-1],b=rows[j]
    for(let i=0;i<n;i++){
      const tint=times(b[2]||a[2],.8+.21*sin(phase+tau*(i+.5)/n))
      g.quad(at(a,i),at(b,i),at(b,i+1),at(a,i+1),tint)
    }
  }
}
// An oriented, shaded ellipsoid. Set radii in metres along its three axes.
export function pearl(g,center,size,tint,n=12,axis=null,bands=Math.max(4,Math.ceil(n*.58))){
  const [a,b,c]=axis||[X,Y,Z]
  let prev
  for(let j=0;j<=bands;j++){
    const u=(j/bands-.5)*Math.PI,r=cos(u),z=sin(u),row=[]
    const base=add(center,c,size[2]*z)
    for(let i=0;i<n;i++){
      const t=tau*i/n
      row.push(add(add(base,a,size[0]*r*cos(t)),b,size[1]*r*sin(t)))
    }
    if(j>0)for(let i=0;i<n;i++){
      const i2=(i+1)%n,q=tau*(i+.5)/n
      const k=.72+.18*z+.185*r*cos(q+.77)
      const color=times(tint,k)
      g.quad(prev[i],prev[i2],row[i2],row[i],color)
    }
    prev=row
  }
}
export function rod(g,a,b,r,R,tint,n=8){
  const u=unit(sub(b,a)),x=unit(cross(u,Math.abs(u[2])>.92?Y:Z)),y=cross(u,x)
  let l=add(a,x,r),h=add(b,x,R)
  for(let j=1;j<=n;j++){
    const d=add(times(x,cos(tau*j/n)),y,sin(tau*j/n)),q=add(a,d,r),p=add(b,d,R)
    g.quad(l,h,p,q,times(tint,.84+.16*cos(tau*j/n)));l=q;h=p
  }
}
export function star(g,o,r,tint,k=1,a=0,ratio=.26,arms=4,axes){
  const {R,U}=g.view
  const [x,y]=axes||[R,U]
  let prev
  for(let j=0;j<=arms*2;j++){
    const u=r*(j%2?ratio:1),t=a+j*Math.PI/arms
    const v=add(add(o,x,u*cos(t)),y,u*sin(t))
    if(j)g.tri(o,v,prev,tint,k)
    prev=v
  }
}
export function wave(g,o,r,w,tint,k,n=48){
  if(r<.018||k<.002)return
  g.ring(o,[r,0,0],[0,r,0],w,tint,k,n)
  g.ring(add(o,Z,.006),[r*.88,0,0],[0,r*.88,0],w*.52,tint,k*.46,n)
}
// Intersect a camera ray with the vertical plane of a show. The coordinates
// remain correct after a zoom, orbit, resize or change of aspect ratio.
export function screenPoint(v,stage,u,t,plane=0){
  const at=space(stage),a=at.local(v.eye)
  const vx=(2*u-1)*v.invl[0],vy=(1-2*t)*v.invl[1]
  const b=at.local(v.eye.map((x,i)=>x+v.F[i]+vx*v.R[i]+vy*v.U[i]))
  const d=b[1]-a[1],k=(plane-a[1])/d
  if(Math.abs(d)<.06||k<.1||k>80)return null
  return [a[0]+k*(b[0]-a[0]),a[2]+k*(b[2]-a[2])]
}
export function onLake(v,stage,u,t){
  const at=space(stage),a=at.local(v.eye)
  const vx=(2*u-1)*v.invl[0],vy=(1-2*t)*v.invl[1]
  const b=at.local(v.eye.map((x,i)=>x+v.F[i]+vx*v.R[i]+vy*v.U[i]))
  const d=b[2]-a[2],k=-a[2]/d
  if(d>-.001||k<.1||k>60)return null
  return [a[0]+k*(b[0]-a[0]),a[1]+k*(b[1]-a[1])]
}
