// The same path is sampled for stills, the reflection and the live view.
// Look ahead with the nose. A bend travelling down the back reaches the
// caudal fin a fraction of a second after the body starts to turn.
import {add,sub,unit,smooth} from '../sim.js'
import {times} from '../ornaments.js'
import {gate,sea,ice,milk,wave} from './stagecraft.js'
const {cos,sin,hypot,tanh}=Math

export function diving(t,phase=0){
  const u=t+phase
  return gate(u-Math.floor(u),.049,.365,.492,.839)
}
export function glide(path,slope=.47,lead=.196,pace=.17,turn){
  const tangent=u=>{
    const d=sub(path(u+.052),path(u-.052))
    const speed=hypot(d[0],d[1])
    // A fish can turn on the spot. Limit the pitch before the next stroke
    // and keep a horizontal component even when it nearly stops to eat.
    const pitch=slope*tanh(d[2]/(slope*hypot(speed,.104*pace)))
    const dir=speed>1e-8?[d[0]/speed,d[1]/speed,pitch]:[0,1,pitch]
    return unit(dir)
  }
  const dir=tangent(lead)
  if(turn){
    // At a crumb the velocity can briefly reverse through zero. Plan a
    // short turn between stroke headings so the fish never snaps around.
    const {age,step}=turn,f=age/step-Math.floor(age/step)
    const heading=u=>{
      const d=tangent(lead+u)
      return Math.atan2(d[1],d[0])
    }
    const a=heading(-f*step),delta=heading((1-f)*step)-a
    const yaw=a+Math.atan2(sin(delta),cos(delta))*(.58*f+.42*smooth(f))
    const speed=hypot(dir[0],dir[1])
    dir[0]=cos(yaw)*speed;dir[1]=sin(yaw)*speed
  }
  return {p:path(0),dir,tail:tangent(-.164)[2]}
}

// The harbour has already written its opaque depth at z=0 when the stage
// renders. Refract submerged vertices through the water (n=1.333) into a
// thin depth-ordered layer there. Motion and clearances stay in world metres.
export function throughWater(eye){
  return p=>{
    const [x,y,z]=p
    if(z>=0)return [x,y,z+.039]
    const dx=eye[0]-x,dy=eye[1]-y,h=eye[2]
    const d=.75*-z,u=d/(Math.sqrt(h*h+.4375*(dx*dx+dy*dy))+d)
    return [x+dx*u,y+dy*u,.039/(1-1.46*z)]
  }
}

const direct=p=>p
// Tiny rings form only at a surfacing mouth. When a fish pitches down,
// air escapes a little behind its head and trails back up to the surface.
export function wake(g,q,t,size,surface,project=direct,extra=false){
  const {p,dir}=q
  const nose=add(p,dir,size*.34)
  const depth=(surface-nose[2])/size
  const atTop=smooth((.63-depth)/.297)*smooth(depth/.09)
  const sink=smooth(-dir[2]*3.31)*smooth(depth/.39)
  const r=t*.992-Math.floor(t*.992)
  if(atTop>.015){
    wave(g,project([nose[0],nose[1],surface+.004]),size*(.114+r*.233),
      size*.012,sea,atTop*.8*sin(r*Math.PI),16)
  }
  if(sink<.008||g.view.mirror)return
  const count=extra?6:3
  for(let j=0;j<count;j++){
    const n=1.23*t+j/count,u=n-Math.floor(n)
    const o=add(nose,dir,-size*(u*.34+.13))
    o[0]+=size*.064*cos(8*u+j*2)
    o[1]+=size*.067*sin(6*u+3*j)
    o[2]+=(surface-o[2])*.9*u
    const k=sin(Math.PI*u)*sink
    const bubble=project(o),radius=size*(.019+(j%3)*.008)
    g.ring(bubble,times(g.view.R,radius),times(g.view.U,radius),size*.005,ice,k*.81,8)
    g.glow(bubble,.058*size,milk,k*.395)
  }
}
