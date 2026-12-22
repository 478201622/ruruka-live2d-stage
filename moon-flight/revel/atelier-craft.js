// Cabinet work in local metres. Paper, paint and brass in linear colour.
import {add,blend} from '../sim.js'
import {tau,star,X,Z} from './stagecraft.js'
import {box,offset,scale} from './pavilions.js'
const {cos,sin}=Math
export const ink=[.013,.006,.017],sumi=[.037,.01,.018],ebony=[.06,.015,.026]
export const walnut=[.219,.051,.028],cedar=[.414,.083,.029],copper=[.748,.232,.059]
export const brass=[1.102,.49,.087],gold=[2.206,1.089,.214],ivory=[2.701,1.964,1.19]
export const red=[1.224,.022,.031],wine=[.397,.012,.027],pink=[2.637,.299,.493]
export const jade=[.015,.208,.164],teal=[.008,.625,.524],mint=[.248,1.731,1.262]
export const navy=[.019,.041,.117],blue=[.029,.231,.738],sky=[.282,1.391,2.112]
export const sides=[-1,1]
export const front=(o,k)=>[o[0],o[1]-k,o[2]]
export const polar=(o,a,r,x=X,z=Z)=>add(add(o,x,r*cos(a)),z,r*sin(a))
export function ellipse(s,o,rx,rz,col,n=s.simple?8:16,a=0){
  const c=cos(a),h=sin(a)
  let prev=offset(o,c*rx,0,h*rx)
  for(let i=1;i<=n;i++){
    const x=rx*cos(tau*i/n),z=rz*sin(tau*i/n)
    const q=offset(o,c*x-h*z,0,h*x+c*z)
    s.tri(o,prev,q,col)
    prev=q
  }
}
export function ring(s,o,r,w,col,n=s.simple?13:28,start=0,end=tau){
  let a=polar(o,start,r),b=polar(o,start,r-w)
  for(let i=1;i<=n;i++){
    const u=start+(end-start)*i/n
    const c=polar(o,u,r),d=polar(o,u,r-w)
    s.quad(a,b,d,c,col)
    a=c;b=d
  }
}
export function pin(s,o,r,tint=gold){
  ellipse(s,o,r,r,copper,s.simple?5:10)
  if(!s.simple)ellipse(s,offset(o,-r*.17,-.003,r*.214),r*.735,r*.719,tint,8)
}
export function petal(s,a,b,w,col,trim){
  const x=b[0]-a[0],z=b[2]-a[2],l=w/(Math.hypot(x,z)||1)
  const o=front(blend(a,b,.441),w*.414)
  const lobe=blend(a,b,.384)
  for(const e of sides){
    const m=offset(lobe,e*l*z,0,-e*l*x)
    const n=offset(blend(a,b,.756),e*l*z*.6,0,-e*l*x*.6)
    const tint=e<0?scale(col,.634):col
    s.tri(a,o,m,tint);s.tri(m,o,n,tint);s.tri(o,b,n,tint)
  }
  if(trim&&!s.simple)s.line(front(a,.003),o,.0028,trim)
}
export function floret(s,o,r,col,core=gold){
  if(s.simple)return star(s,o,r,col,1,.311,.438,5)
  for(let i=0;i<5;i++){
    const a=i*tau/5+.314
    ellipse(s,polar(o,a,r*.611),r*.473,r*.324,col,7,a)
  }
  ellipse(s,front(o,.003),r*.252,r*.252,core,8)
}
export function feet(s,w,top){
  for(const sign of sides){
    const x=w*sign
    box(s,x,0,-.038,.106,.298,.132,ebony)
    box(s,x,0,.094,.083,.246,top-.094,walnut)
    if(s.far)continue
    box(s,x,0,.088,.108,.301,.019,brass)
    box(s,x,0,top-.029,.097,.282,.03,cedar)
    box(s,x,-.251,.112,.052,.009,top-.155,ebony)
    pin(s,[x,-.266,.169],.023)
  }
  box(s,0,0,top,w+.143,.293,.059,ebony)
  if(s.far)return
  box(s,0,0,top+.058,w+.151,.301,.021,brass)
  box(s,0,0,top+.078,w+.12,.277,.046,walnut)
  if(!s.simple)box(s,0,-.301,top+.009,w+.127,.009,.007,copper)
}
