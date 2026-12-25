// Rigid inserts for small props. Hinges, cord tips and ribbons all share
// their parent's transform, even in the water pass or a still photo.
import {add} from '../sim.js'
import {star,tau,pearl} from './stagecraft.js'
import {gold,cream,ice,pink} from './market-craft.js'
const {sin,cos}=Math

export function joint(s,p,roll=0,pitch=0,yaw=0){
 const a=cos(roll),b=sin(roll),c=cos(pitch),d=sin(pitch),e=cos(yaw),f=sin(yaw)
 const dir=([x,y,z])=>{
   const u=x*a-z*b,h=x*b+z*a,v=y*c-h*d
   return [u*e-v*f,u*f+v*e,y*d+h*c]
 }
 const pt=q=>add(p,dir(q))
 const g={
   view:s.view,t:s.t,low:s.low,far:s.far,calm:s.calm,pt,
   line:(x,y,w,k,l)=>s.line(pt(x),pt(y),w,k,l),
   tri:(x,y,z,k,l)=>s.tri(pt(x),pt(y),pt(z),k,l),
   quad:(x,y,z,w,k,l)=>s.quad(pt(x),pt(y),pt(z),pt(w),k,l),
   glow:(x,r,k,l)=>s.glow(pt(x),r,k,l),
   ring:(x,y,z,w,k,l,n)=>s.ring(pt(x),dir(y),dir(z),w,k,l,n),
   path:(ps,w,k,l)=>s.path(ps.map(pt),w,k,l)
 }
 g.oval=(x,y,z,w,h,k,n=12)=>{
   const o=[x,y,z],at=i=>[x+w*cos(tau*i/n),y,z+h*sin(tau*i/n)]
   for(let i=0;i<n;i++)g.tri(o,at(i),at(i+1),k)
 }
 g.ball=(o,r,k,n=8)=>pearl(g,o,r,k,s.low?5:n,null,s.low?3:Math.max(4,n>>1))
 return g
}

// Finite, deterministic sparkles; no particle lists survive a change of town.
export function burst(s,o,age,r=1,colors=[gold,ice,pink,cream]){
 if(age<0||age>1.12||s.far)return
 const n=s.low||s.calm?6:15
 for(let j=0;j<n;j++){
   const f=age-j%4*.052
   if(f<=0||f>=.96)continue
   const a=tau*j/n+.031*sin(j*26),w=sin(f*3.27)
   const h=(.27+.059*(j%6))*r,m=h*(.11+f*(2.58-1.53*f))
   const p=add(o,[m*cos(a),.32*m*sin(3*a),m*sin(a)+f*(.44-f*.51)*r])
   const tint=colors[j%colors.length]
   star(s,p,Math.min(.084,.055*r)*w,tint,1,.37*j+2.8*f)
   if(j%2===0)s.glow(p,.119*r,tint,w*.65)
 }
}
