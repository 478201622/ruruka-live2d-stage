import {add,sub,unit,blend,dist,angle,wrap,smooth,mix,clamp} from '../sim.js'
import {star,ice,gold,sakura,milk} from './stagecraft.js'
import {drawKoi,koiPose} from './koi.js'

const {sin,cos,PI}=Math
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const ray=(v,u,t)=>unit(add(add(v.F,v.R,(2*u-1)*v.invl[0]),v.U,(1-2*t)*v.invl[1]))
function clear(city,a,b){
  const steps=Math.ceil(dist(a,b)/.234)
  for(let k=1;k<=steps;k++)if(!city.airFree(...blend(a,b,k/steps)))return false
  return true
}

// Only the luminous body is interactive. Use the animated spine and the
// original city's roof volume so a tap through a wall can't summon a koi.
export function traceKoi(v,fish,city,u,t){
  if(!fish)return
  const n=ray(v,u,t),origin=v.eye
  function misses(p,r){
    const depth=dot(sub(p,origin),n)
    return depth<1||dist(add(origin,n,depth),p)>r
  }
  if(misses(fish.p,15))return
  const f=koiPose(fish)
  for(const [d,r] of [[1,2.74],[3.4,2.59],[5.6,2.16],[-1.5,2.63],[-4,2.11],[-6,1.64],[-9,1.29]]){
    const p=f.at(d)
    if(misses(p,r))continue
    const start=add(origin,n,dot(sub(p,origin),n))
    if(!clear(city,origin,start))return
    const normal=unit(blend(n,v.F,.79)),center=add(origin,normal,4.27)
    let end=center
    if(!clear(city,origin,end)||!clear(city,end,start))end=add(origin,n,4.27)
    return {start,end,right:v.R.slice(),up:v.U.slice(),yaw:angle(origin,end),
      span:clamp(v.invl[0]*1.92,.46,1),side:u>.5?1:-1}
  }
}

// Do not move the camera or cancel a ground route. World points are frozen
// on the tap. Leaving, stopping or moving away retires the brief encounter.
export function callKoi(street,path,trip,sound){
  const pair=street.callers.some(q=>q.age<2.42)
  const seed=++street.counter
  const q={...path,age:0,seed,variant:pair?2:1,p:trip.p.slice()}
  street.callers.push(q)
  if(street.callers.length>2)street.callers.shift()
  sound?.('wish',pair?3:0,q)
}
export function tickKoi(street,dt,sound){
  for(const q of street.callers){
    if(q.age<1.32&&q.age+dt>=1.32&&q.age+dt<1.62)sound?.('wish',q.variant===1?2:4,{p:q.end})
    q.age+=dt
  }
  while(street.callers[0]?.age>=4.78)street.callers.shift()
}

export function visitingPose(q,t,calm){
  const side=q.variant===1?1:-1
  const approach=smooth(t/1.67),exit=smooth((t-3.07)/1.71)
  const reach=1-(1-approach)**2
  const k=calm?.42:1
  const drift=sin(PI*(t-1.31)*.53)*k
  const x=q.span*side*(.81*drift+2.58*exit)*reach
  const z=.39*side+.17*cos(t*3.36)*k+exit*2.81
  const centre=blend(q.start,q.end,reach*(1-.076*exit))
  const p=add(add(centre,q.up,z*reach),q.right,x)
  const yaw=q.yaw+side*(171-smooth((t-.69)/.78)*73-22*drift-48*exit)
  const scale=q.span*mix(.133,.078,reach)*(1-smooth((t-3.78)/.96))
  return {p,yaw:wrap(yaw),pitch:-15+reach*(14+28*exit+5*cos(t*3)),roll:9*k*sin(t*2),
    scale,time:t*1.5,beat:t*2,flash:sin(PI*smooth((t-1.17)/1.69)),tier:1,variant:q.variant,calm}
}

export function drawVisitors(g,frame){
  const {street,calm,light,watch}=frame
  if(!frame.walk||watch||!street?.callers?.length)return
  const low=light||g.view.mirror
  for(const q of street.callers){
    const t=q.age
    if(dist(g.view.eye,q.end)>17||t>4.74)continue
    const fish=visitingPose(q,t,calm)
    drawKoi(g,{...fish,tier:low||t<.68?0:t<1.08?1:2})
    if(g.view.mirror)continue
    const c=q.variant===1?ice:sakura
    const n=low||calm?11:26,span=q.span
    for(let i=0;i<n;i++){
      const u=i/n,h=t-u*.78
      if(h<0)break
      const past=visitingPose(q,h,calm)
      const v=add(add(past.p,q.right,span*(.081+.52*u)*sin(i*41)),q.up,span*(.087+.68*u)*cos(i*5))
      const alpha=(1-u)*(1-smooth((t-3.64)/1.02))
      g.glow(v,(.171-.052*u)*span,i%2?c:gold,alpha)
      if(i%5===0)star(g,v,.082*span,milk,alpha,t,.159,4)
    }
    g.flush(2)
  }
}
