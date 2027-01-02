import {rad} from '../sim.js'
import {space,inView,pearl,X,Z} from '../revel/stagecraft.js'
import {scale} from '../revel/pavilions.js'

export const ink=[.018,.009,.033],wood=[.25,.058,.03],brass=[.83,.286,.051]
export const cinnabar=[1.12,.048,.039],shell=[1.93,1.4,1],rose=[2.42,.26,.56]
export const teal=[.018,.362,.377],plum=[.18,.039,.19],navy=[.047,.058,.173]
export const orange=[2.84,.56,.086],purple=[1.13,.233,2.43],stone=[.48,.58,.673]
export const sides=[-1,1]
export const fract=x=>x-Math.floor(x)
export const towards=(s,x,y)=>Math.atan2(s.x-x,y-s.y)
const {cos,sin,hypot}=Math

// Each workshop has local +X to the audience's right, -Y out of the stall.
// Turn rotates this front towards +X. Anchor and player yaw use game degrees.
export function street(g,view,anchor,{id=null,t=0,x=0,y=0,yaw=0,cleared=false}){
  const at=space(anchor),eye=at.local(view.eye),film=[],halos=[]
  const seen=(a,b,z,r)=>inView(view,at(a,b,z),r)
  function place(a,b,z=0,turn=0,size=1){
    const o=at(a,b,z),angle=turn-anchor.yaw*rad,c=cos(angle)*size,h=sin(angle)*size
    const point=p=>[o[0]+c*p[0]-h*p[1],o[1]+h*p[0]+c*p[1],o[2]+size*p[2]]
    const d=hypot(a-x,b-y)
    return {
      t,id,near:d<9,far:d>17,view:{R:X,U:Z},
      tri(p,q,r,col,k=1){
        if(k===1)g.tri(point(p),point(q),point(r),col)
        else if(k>.001)film.push(['tri',point(p),point(q),point(r),col,k])
      },
      wash(p,q,r,col,a,b,d){
        if(a>.001||b>.001||d>.001)film.push(['tri',point(p),point(q),point(r),col,a,b,d])
      },
      quad(p,q,r,s,col,k=1){
        if(k===1)g.quad(point(p),point(q),point(r),point(s),col)
        else if(k>.001)film.push(['quad',point(p),point(q),point(r),point(s),col,k])
      },
      line(p,q,w,col,k=1){
        if(k===1)g.line(point(p),point(q),w*size,col)
        else if(k>.001)film.push(['line',point(p),point(q),w*size,col,k])
      },
      disk(p,w,l,col,k){
        if(k>.001)film.push(['disk',point(p),[c*w,h*w,0],[-h*l,c*l,0],col,k])
      },
      glow(p,r,col,k){
        if(k>.001)halos.push([point(p),size*r,col,k])
      }
    }
  }
  function finish(){
    g.flush(0)
    for(const [method,...args] of film)g[method](...args)
    g.flush(1)
    for(const args of halos)g.glow(...args)
    g.flush(2)
  }
  return {seen,place,finish,id,t,x,y,yaw,eye,cleared}
}

// Thin water lets the paving show through at the edge. Interpolate the
// opacity in the existing translucent pass, with no opaque rim or extra draw.
export function wetStone(q,edge,col){
  const core=[0,0,edge[0][2]]
  const rings=[.62,.84,1.045].map((r,i)=>edge.map(([x,y,z],j)=>{
    const a=2*Math.PI*j/edge.length
    const f=r+(.05-.01*i)*sin(5*a)+.022*cos(9*a)
    return [f*x,f*y,z]
  }))
  for(let j=0;j<edge.length;j++){
    const n=(j+1)%edge.length
    q.wash(core,rings[0][j],rings[0][n],col,.83,.68,.68)
    for(let i=0;i<2;i++){
      const a=rings[i],b=rings[i+1],k=i?.28:.68,h=i?0:.28
      q.wash(a[j],b[j],b[n],col,k,h,h)
      q.wash(a[j],b[n],a[n],col,k,h,k)
    }
  }
}

export function ball(q,o,w,d,h,tint,n=8){
  const steps=q.far?5:q.near?n:Math.min(n,6)
  pearl(q,o,[w,d,h],tint,steps,null,steps>8?6:steps>5?4:3)
}

export function stroke(q,path,w,tint,k=1){
  for(let j=1;j<path.length;j++)q.line(path[j-1],path[j],w,tint,k)
}

// Flat coloured face on the local XZ plane. Unlike g.disk this keeps a hard
// silhouette when used for painted eyes, the clockwork drum and the moon.
export function oval(q,[x,y,z],w,h,tint,n=10,k=1){
  const edge=i=>[x+w*cos(i*2*Math.PI/n),y,z+h*sin(i*2*Math.PI/n)]
  let p=edge(0)
  for(let i=1;i<=n;i++){
    const v=edge(i)
    q.tri([x,y,z],p,v,tint,k);p=v
  }
}

export function ear(q,x,y,z,w,h,fur,inside,side=Math.sign(x)){
  const l=[x-w,y,z],r=[x+w,y,z],top=[x+.31*w*side,y+.026,z+h],root=[x,y+w,z]
  q.tri(l,r,top,fur)
  q.tri(root,l,top,scale(fur,.72))
  q.tri(root,r,top,scale(fur,.51))
  q.tri([x-w*.62,y-.006,z+.014],[x+w*.62,y-.006,z+.014],[x+.235*w*side,y+.009,z+h*.78],inside)
}

export function smile(q,[x,y,z],w,h,tint,r){
  stroke(q,[-1,-.55,0,.55,1].map(u=>[x+w*u,y,z+h*(u*u-1)]),r,tint)
}
