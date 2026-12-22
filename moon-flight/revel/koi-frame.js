// A lantern maker's centreline. The wire hoops, silk, raised fins and paint
// all use the same moving station, regardless of camera and detail level.
import {rad,clamp,smooth,mix,add,blend} from '../sim.js'
import {times,cross} from '../ornaments.js'
const {sin,cos,min,max,floor}=Math
export const tau=Math.PI*2
export const sides=[-1,1]
export const ease=(t,a,b)=>smooth((t-a)/(b-a))

// Along the wire, half-beam, half-height, vertical offset. Positive stations
// run towards the nose. The broad rounded forehead narrows at the lips.
const mould=[
  [-8.14,.176,.334,.034],[-7.73,.326,.573,.033],[-7.12,.48,.738,.014],
  [-6.43,.718,1.014,.032],[-5.54,1.061,1.388,.081],[-4.56,1.496,1.83,.12],
  [-3.57,1.932,2.191,.131],[-2.471,2.299,2.528,.095],[-1.26,2.543,2.748,.04],
  [0,2.623,2.81,0],[1.184,2.595,2.78,.044],[2.45,2.494,2.663,.064],
  [3.52,2.394,2.546,.079],[4.581,2.229,2.274,.043],[5.368,2.011,1.929,-.01],
  [6.12,1.661,1.504,-.108],[6.712,1.319,1.181,-.214],[7.11,.997,.836,-.287],
  [7.373,.716,.563,-.349],[7.504,.402,.361,-.369],[7.57,.059,.059,-.387]
]
const count=90,zero=56,step=.25

// Yaw is clockwise from +Y. Positive pitch lifts the nose. Positive roll
// lowers the right fin. The central frame stays fixed at the supplied pose.
function axes(a,b,c){
  const f=[sin(a)*cos(b),cos(a)*cos(b),sin(b)]
  const right=[cos(a),-sin(a),0]
  const up=cross(right,f)
  const r=add(times(right,cos(c)),up,-sin(c))
  return {r,f,u:cross(r,f)}
}
function section(d,breath){
  let j=1
  while(j<mould.length-1&&mould[j][0]<d)j++
  const a=mould[j-1],b=mould[j]
  const f=clamp((d-a[0])/(b[0]-a[0]),0,1)
  const k=1+breath*ease(d,-6,1)*(1-ease(d,4.52,7.39))
  return [mix(a[1],b[1],f)*k,mix(a[2],b[2],f)*k,mix(a[3],b[3],f)]
}
export function koiPose(q){
  const scale=q.scale??1,t=q.time,beat=q.beat??0,variant=q.variant||0
  const root=axes((q.yaw||0)*rad,(q.pitch||0)*rad,(q.roll||0)*rad)
  const active=ease(beat,0,5)*(1-ease(beat,44,48))
  const flash=clamp(q.flash||0,0,1),move=q.calm?.307:1
  const phase=t*(q.calm?1.167:2.074)+variant*1.942+.232*active*sin(beat*.384)
  const breath=move*(.0154*sin(phase*1.136)+flash*.006)
  const turn=v=>add(add(times(root.r,v[0]),root.f,v[1]),root.u,v[2])
  const points=[],frames=[],sections=[]
  for(let j=0;j<=count;j++){
    const d=(j-zero)*step
    const aft=max(0,-d/13.3),fore=max(0,d/8)
    const wave=phase+.291*d
    const twist=move*(.683*aft**1.19+.077*fore)*sin(wave)
    const heave=move*(.097*aft+.029*fore)*cos(wave*.894)
    const bank=move*(.112*aft+.034*fore)*sin(wave+.497)
    const {r,f,u}=axes(twist,heave,bank)
    frames.push({r:turn(r),f:turn(f),u:turn(u)})
    sections.push(section(d,breath))
  }
  points[zero]=[...q.p]
  for(const e of sides){
    for(let j=zero+e;j>=0&&j<=count;j+=e){
      const prev=frames[j-e].f,next=frames[j].f
      const length=step*scale*e/Math.hypot(prev[0]+next[0],prev[1]+next[1],prev[2]+next[2])
      points[j]=add(points[j-e],add(prev,next),length)
    }
  }
  const index=d=>clamp(d/step+zero,0,count)
  function frame(d){
    const k=index(d),i=min(count-1,floor(k)),a=frames[i],b=frames[i+1],v=k-i
    return {r:blend(a.r,b.r,v),f:blend(a.f,b.f,v),u:blend(a.u,b.u,v)}
  }
  function at(d,x=0,z=0){
    const k=index(d),i=min(count-1,floor(k)),v=k-i
    const p=points[i],h=points[i+1],a=frames[i],b=frames[i+1]
    const r=x*scale,u=z*scale
    return [mix(p[0],h[0],v)+r*mix(a.r[0],b.r[0],v)+u*mix(a.u[0],b.u[0],v),
      mix(p[1],h[1],v)+r*mix(a.r[1],b.r[1],v)+u*mix(a.u[1],b.u[1],v),
      mix(p[2],h[2],v)+r*mix(a.r[2],b.r[2],v)+u*mix(a.u[2],b.u[2],v)]
  }
  // Circumference angle starts on the back and increases to the right.
  function surface(d,angle,lift=0){
    const k=index(d),i=min(count-1,floor(k)),a=sections[i],b=sections[i+1],v=k-i
    return at(d,sin(angle)*(mix(a[0],b[0],v)+lift),
      cos(angle)*(mix(a[1],b[1],v)+lift)+mix(a[2],b[2],v))
  }
  return {p:q.p,scale,t,variant,beat,active,flash,move,phase,breath,root,
    tier:clamp(q.tier??2,0,2),spine:points,frame,at,surface,
    nose:at(7.754,0,-.326),tail:at(-13.156)}
}
