// Painted mulberry paper, gold leaf and bamboo. Colours are linear radiance.
// Every helper receives world points, but radii and widths are in model metres.
import {add,sub,unit,blend,mix} from '../sim.js'
import {cross,times} from '../ornaments.js'
import {tau,ease} from './koi-frame.js'
const {sin,cos,abs}=Math
export const ink=[.016,.007,.018],onyx=[.004,.006,.014],brown=[.307,.061,.016]
export const bamboo=[.684,.228,.048],brass=[1.269,.459,.056],gold=[2.58,1.17,.21]
export const honey=[2.83,.773,.106],lemon=[3.218,2.068,.539],cream=[2.26,1.74,1.17]
export const snow=[3.18,2.792,2.261],paper=[1.31,.658,.264]
const paints=[
  {dye:[1.594,.018,.012],light:[2.606,.205,.027],mid:[.733,.01,.019],
    pearl:cream,trim:[.011,.265,.226],foil:gold,glaze:[2.468,.273,.087]},
  {dye:[.012,.881,.718],light:[.056,1.632,1.129],mid:[.009,.281,.311],
    pearl:[1.947,2.141,1.556],trim:[.019,.127,.319],foil:lemon,glaze:[.499,2.087,1.803]},
  {dye:[1.819,.089,.473],light:[2.513,.461,.869],mid:[.741,.016,.315],
    pearl:[2.388,1.556,1.503],trim:[.272,.038,.413],foil:[3.113,1.438,.436],glaze:[1.397,.314,1.986]}
]
export function workshop(g,p){
  const coat=paints[p.variant]||paints[0],full=p.tier===2,mid=p.tier>0
  const lights=[],veil=[]
  const flare=1+.316*p.flash
  // Light one set of ribs at a time from the head backwards. The start
  // and end of the score have the same glow, even with a continuous clock.
  const heat=(d,a=0)=>{
    const k=(7.7-d)*.219
    const opened=ease(p.beat,k,k+2.15)*(1-ease(p.beat,44+k*.226,48))
    return (.818+.196*opened+.068*cos(p.phase*1.353+d*.726)
      +.065*sin(d*3.187+.174*cos(a*3))+.036*cos(a*2.1))*flare
  }
  const line=(a,b,r,c,k)=>g.line(a,b,r*p.scale,c,k)
  const halo=(o,r,c,k)=>lights.push([o,p.scale*r,c,k])
  const film=(a,b,c,d,tint,k)=>veil.push([a,b,c,d,tint,k])
  return {...p,full,mid,coat,lights,veil,flare,heat,
    tri:(a,b,c,d)=>g.tri(a,b,c,d),quad:(a,b,c,d,e)=>g.quad(a,b,c,d,e),line,halo,film}
}
export const move=(s,p,v,d)=>add(p,v,d*s.scale)
export const plane=(s,p,x,y)=>(u,v)=>add(add(p,x,u*s.scale),y,v*s.scale)
export const orbit=(s,p,x,y,r,a,h=r)=>add(add(p,x,s.scale*r*cos(a)),y,s.scale*h*sin(a))
export function patch(s,point,tint,n){
  const o=point(0,0)
  let a=point(1,0)
  for(let i=1;i<=n;i++){
    const t=tau*i/n,b=point(cos(t),sin(t))
    s.tri(o,a,b,tint)
    a=b
  }
}
// Loft closed cross-sections with a shaded seam. This keeps the jewellery
// and the rims of the eyes solid in an end-on shot.
export function lathe(s,rows,n,cap=true){
  let prev
  for(let j=0;j<rows.length;j++){
    const [pt,tint]=rows[j]
    const ring=[]
    for(let i=0;i<n;i++)ring.push(pt(cos(tau*i/n),sin(tau*i/n)))
    if(j){
      const color=rows[j-1][1]
      for(let i=0;i<n;i++){
        const k=(i+1)%n
        const c=typeof color==='function'?color(i,n):times(color,.872+.154*sin((i+.5)*tau/n-.69))
        s.quad(prev[i],prev[k],ring[k],ring[i],c)
      }
    }
    if(cap&&(j===0||j===rows.length-1)){
      const o=pt(0,0)
      for(let i=0;i<n;i++)s.tri(o,ring[i],ring[(i+1)%n],typeof tint==='function'?tint(i,n):tint)
    }
    prev=ring
  }
}
export function gem(s,o,r,tint,n=6){
  const {r:x,f:y,u:z}=s.root
  const a=move(s,o,z,r),b=move(s,o,z,-r)
  let prev=move(s,o,x,r)
  for(let i=1;i<=n;i++){
    const q=orbit(s,o,x,y,r,tau*i/n)
    s.tri(a,prev,q,times(tint,.966+.214*sin(tau*i/n)))
    s.tri(b,prev,q,times(tint,.669-.167*sin(tau*i/n)))
    prev=q
  }
}
export const cubic=(a,b,c,d,t)=>blend(blend(blend(a,b,t),blend(b,c,t),t),
  blend(blend(b,c,t),blend(c,d,t),t),t)
export const bezier=(a,b,c,d,t)=>mix(mix(mix(a,b,t),mix(b,c,t),t),mix(mix(b,c,t),mix(c,d,t),t),t)
// Transport a circular section along a curved wire. On the smaller tiers
// use a continuous strip with the same moving spine.
export function cord(s,path,width,tint,n=18,m=5){
  let a=path(0),x
  const rows=[]
  for(let i=0;i<=n;i++){
    const t=i/n,b=path(t)
    const color=typeof tint==='function'?tint(t):tint
    const r=typeof width==='function'?width(t):width
    if(m<3){
      if(i)s.line(a,b,r,color)
    }else{
      const c=path(Math.min(1,t+1/n))
      const f=unit(sub(c,a))
      if(!x){
        const nu=s.root.u
        const dot=f[0]*nu[0]+f[1]*nu[1]+f[2]*nu[2]
        x=unit(cross(f,abs(dot)<.83?nu:s.root.f))
      }
      const y=unit(cross(f,x))
      x=cross(y,f)
      rows.push([plane(s,b,times(x,r),times(y,r)),color])
    }
    a=b
  }
  if(m>=3)lathe(s,rows,m,false)
}
export function flower(s,at,r,color,center,angle=0){
  const petals=s.full?5:4
  for(let j=0;j<petals;j++){
    const a=tau*j/petals+angle
    const petal=(x,y)=>at(r*((.574+.428*x)*cos(a)-.276*y*sin(a)),
      r*((.574+.428*x)*sin(a)+.276*y*cos(a)))
    patch(s,petal,color,s.full?8:4)
  }
  patch(s,(x,y)=>at(r*.223*x,r*.223*y),center,s.full?9:5)
}
