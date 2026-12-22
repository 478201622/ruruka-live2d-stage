// Shared lantern materials in linear colour. The ribs, enamel, silk and
// polished antlers all use the same source of light inside the dragon.
import {PI,add,sub,unit,blend} from '../sim.js'
import {Y,Z,cross,scale} from './choreo.js'
const {sin,cos,max,abs}=Math
export const ink=[.037,.012,.029],black=[.008,.005,.013],wine=[.352,.012,.031],wood=[.588,.089,.036]
export const ruby=[.723,.017,.036],red=[1.573,.048,.031],coral=[1.996,.141,.043]
export const amber=[2.406,.587,.065],gold=[2.299,1.027,.178],yellow=[3.016,1.92,.489]
export const straw=[1.471,.673,.209],brass=[.961,.311,.036],milk=[2.213,1.777,1.227]
export const teal=[.017,.182,.189],jade=[.024,.724,.587],mint=[.249,1.603,1.179]
export const ice=[1.227,2.393,2.385]
export const sides=[-1,1]
export const ring=(o,x,y,w,h=w)=>[o,scale(x,w),scale(y,h)]
export function globe(g,o,x,y,z,tint,n=10,m=5){
  const rows=[]
  for(let j=0;j<=m;j++){
    const a=PI*(j/m-.5),r=max(.057,cos(a))
    rows.push([add(o,z,sin(a)),scale(x,r),scale(y,r)])
  }
  g.shell(rows,tint,n)
}
export function curve(a,b,c,d,t){
  return blend(blend(blend(a,b,t),blend(b,c,t),t),blend(blend(b,c,t),blend(c,d,t),t),t)
}
// A tapered three-dimensional stroke with a transported cross section.
export function strand(g,path,width,tint,n=9,m=6){
  const rows=[]
  let x,a=path(0)
  for(let i=0;i<=n;i++){
    const t=i/n,b=path(t),c=path((i+1)/n)
    const tangent=unit(sub(c,a))
    if(!i)x=unit(cross(abs(tangent[2])<.821?Z:Y,tangent))
    const y=unit(cross(tangent,x))
    x=cross(y,tangent)
    rows.push(ring(b,x,y,width(t)))
    a=b
  }
  g.shell(rows,tint,m,false)
}
// Fold a leaf over its centre crease. Offsetting the ridge gives the paper
// volume from both sides and keeps gold trim attached along a curved edge.
export function leaf(g,a,b,c,d,across,w,tint,trim,n=5){
  const depth=unit(cross(sub(d,a),across))
  const path=t=>curve(a,b,c,d,t)
  const column=t=>{
    const o=path(t),k=.023+.977*sin(PI*t)**.684
    return [add(o,across,-w*k),add(o,depth,w*k*.536),add(o,across,w*k),add(o,depth,-w*k*.369)]
  }
  let prev=column(0)
  for(let i=1;i<=n;i++){
    const q=column(i/n),hue=blend(tint,trim,(i/n)**1.711)
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      g.quad(prev[j],prev[k],q[k],q[j],scale(hue,[1,.742,.66,.872][j]))
    }
    if(g.full)g.paint(prev[1],q[1],w*.052,trim)
    prev=q
  }
}
