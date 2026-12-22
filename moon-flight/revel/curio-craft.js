// Materials in linear HDR. Thin gold inlay is brighter than the brass case.
import {add,smooth} from '../sim.js'
import {tau,X,Y,Z} from './stagecraft.js'
import {lathe,offset} from './pavilions.js'
const {sin,cos,floor}=Math
export const ink=[.022,.011,.033],walnut=[.189,.04,.018],copper=[.612,.222,.045],gold=[1.776,.816,.174]
export const paper=[1.64,1.18,.728],milk=[2.43,1.961,1.46],lemon=[3.34,1.78,.392],amber=[1.486,.32,.053]
export const lapis=[.022,.079,.259],royal=[.091,.283,.891],jade=[.015,.373,.318],mint=[.178,1.759,1.41]
export const ice=[.314,1.667,2.538],frost=[1.469,2.122,2.987],lilac=[1.184,.577,2.154]
export const rouge=[.395,.016,.057],scarlet=[1.16,.027,.04],pink=[2.261,.236,.618],rose=[2.56,.886,1.297]
export const ease=(v,a,b)=>smooth((v-a)/(b-a))
export const frac=u=>u-floor(u)
export const noise=n=>frac(sin(n*37.56+179.149)*983.83)
export const up=(o,d)=>add(o,Z,d)
export const front=(o,d)=>add(o,Y,-d)
export const polar=(o,r,a,x=X,y=Z)=>add(add(o,x,r*cos(a)),y,r*sin(a))
export const around=(o,r,a,z=0)=>offset(o,r*cos(a),r*sin(a),z)
export function arc(s,o,r,w,color,n,a=0,b=tau,x=X,y=Z,k=1){
  let p=polar(o,r,a,x,y)
  for(let i=1;i<=n;i++){
    const q=polar(o,r,a+(b-a)*i/n,x,y)
    s.line(p,q,w,color,k)
    p=q
  }
}
export function plate(s,o,r,h,col,top,n=12){
  return lathe(s,o[0],o[1],[[r,o[2],col],[r,o[2]+h]],n,top)
}
// Recessed circular moulding with a bright inner bevel.
export function bead(s,o,r,fill,trim,x=X,y=Z){
  const n=s.simple?6:12
  for(let i=0;i<n;i++){
    const a=polar(o,r,tau*i/n,x,y),b=polar(o,r,tau*(i+1)/n,x,y)
    s.tri(o,a,b,fill)
    s.line(a,b,r*.092,trim)
  }
}
