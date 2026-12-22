// Hand-painted lacquer and foil. Every stencil works on the tangent
// plane of either a saddle cloth, a music-box panel or a scalloped eave.
import {add,unit,sub} from '../sim.js'
import {cross} from '../ornaments.js'
import {tau,star} from './stagecraft.js'
import {scale} from './pavilions.js'

const {sin,cos,abs}=Math
export const ink=[.012,.005,.012],leather=[.136,.019,.015],brass=[.951,.312,.038],
  gold=[2.15,.959,.147],milk=[2.679,1.834,.914],ivory=[1.86,1.462,1.191],
  blush=[2.36,1.15,1.12],glint=[4.62,3.094,1.482]
const ivoryMare=[ivory,[.819,.212,.073],[1.95,.736,.183]],
  piebald=[[.259,.351,.646],[1.854,1.514,1.368],[.941,1.13,1.819]],
  chestnut=[[1.14,.276,.09],[.18,.038,.026],[.468,.084,.035]]
export const palettes=[
  {dark:[.152,.006,.019],base:[.722,.018,.031],bright:[1.72,.062,.058],light:blush,
    jewel:[.018,.643,.527],trim:[.482,.009,.031],ponies:[ivoryMare,piebald,chestnut]},
  {dark:[.008,.013,.092],base:[.019,.077,.363],bright:[.071,.407,1.09],light:[.711,1.843,2.76],
    jewel:[1.46,.112,.235],trim:[.023,.019,.268],ponies:[[ivory,[.143,.185,.648],[.418,.711,1.631]],
      chestnut,[[.522,.324,.915],[1.983,1.478,.978],milk]]},
  {dark:[.006,.048,.077],base:[.014,.253,.231],bright:[.028,.856,.538],light:[.394,2.562,1.461],
    jewel:[1.226,.076,.458],trim:[.009,.154,.16],ponies:[[[1.949,1.105,.906],[.278,.038,.091],
      [.894,.171,.264]],[[.196,.842,.781],[.027,.067,.173],[.096,.328,.536]],ivoryMare]}
]

export function oval(s,o,x,y,rx,ry,tint,n=10,phase=0){
  let p
  for(let j=0;j<=n;j++){
    const a=tau*j/n+phase
    const q=add(add(o,x,rx*cos(a)),y,ry*sin(a))
    if(j)s.tri(o,p,q,tint)
    p=q
  }
}
export function crest(s,o,x,y,r,fill){
  const p=(a,b)=>add(add(o,x,r*a),y,r*b)
  if(!s.full){
    star(s,o,r,fill,1,.314,.499,s.variation===3?4:5,[x,y])
  }else if(s.variation===1){
    // Split tips on the five sakura petals.
    for(let j=0;j<5;j++){
      const a=tau*j/5,u=sin(a),v=cos(a)
      const pt=(h,w)=>p(u*h+v*w,v*h-u*w)
      const l=pt(.594,-.331),m=pt(.824,0),t=pt(.594,.331)
      s.quad(o,l,m,t,fill)
      s.tri(l,pt(.958,-.159),m,fill)
      s.tri(t,pt(.958,.159),m,fill)
    }
  }else if(s.variation===2){
    let a,b
    for(let i=0;i<=12;i++){
      const w=i/12
      const arc=(u,v,angle,z)=>p(u+z*cos(angle),v+z*sin(angle))
      const q=arc(-.044,.024,1.021+4.673*w,.944)
      const t=arc(.507,.146,1.661+3.34*w,.932)
      if(i)s.quad(a,b,t,q,fill)
      a=q;b=t
    }
    star(s,p(.519,.218),r*.439,fill,1,.071,.35,5,[x,y])
  }else{
    for(const e of [-1,1]){
      s.quad(p(0,-1),p(.951*e,.261),p(.462*e,.151),p(0,-.641),fill)
      s.quad(p(.023*e,-.458),p(e*.372,.239),p(0,.974),p(0,.02),fill)
      s.tri(p(.504*e,.429),p(e*.67,.793),p(.446*e,.872),fill)
    }
  }
}

// A closed, tapered solid along a chain of elliptical sections. A single
// point at either end is a pole, so no coincident rings at the muzzle.
export function carve(s,rows,tint,n){
  let previous
  for(const [center,x,y] of rows){
    let next
    if(!x)next=[center]
    else{
      next=[]
      for(let j=0;j<n;j++){
        const a=tau*j/n
        next.push(add(add(center,x,cos(a)),y,sin(a)))
      }
    }
    if(previous){
      for(let j=0;j<n;j++){
        const u=(j+1)%n,a=tau*(j+.5)/n
        const col=scale(tint,.717+.264*sin(a)+.116*cos(a)-.051*cos(2*a))
        if(previous.length===1)s.tri(previous[0],next[j],next[u],col)
        else if(next.length===1)s.tri(previous[j],previous[u],next[0],col)
        else s.quad(previous[j],previous[u],next[u],next[j],col)
      }
    }
    previous=next
  }
}

// Carve a ridged, tapering strip along a 3-D path. Width follows the
// tangent in profile, depth follows the outward normal.
export function plume(s,points,normal,radii,thickness,tint,ridge){
  let last
  for(let i=0;i<points.length;i++){
    const o=points[i],r=radii[i]
    const tangent=sub(points[i+1]||o,points[i-1]||o),side=unit(cross(tangent,normal))
    const m=add(o,normal,r*thickness),a=add(o,side,r),b=add(o,side,-r)
    if(last){
      s.quad(last.a,last.m,m,a,tint)
      s.quad(last.m,last.b,b,m,ridge)
      if(s.full&&abs(thickness)>.36)s.quad(last.a,last.b,b,a,scale(tint,.62))
    }
    last={a,b,m}
  }
}
