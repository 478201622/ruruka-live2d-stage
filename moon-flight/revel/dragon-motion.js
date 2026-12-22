// 游龙逐珠 · the neck and tail ride the head's earlier positions, even after
// a click. All times are reconstructed from the festival clock, without a
// mutable frame cache, so a reflection, a seek and a paused frame agree.
import {PI,add,sub,unit,dist,mix,blend,clamp,smooth} from '../sim.js'
import {at,axis,scale,frame,cross,dot,Z} from './choreo.js'
const {sin,cos,max,min,abs,atan2,hypot,round}=Math
const TAU=PI*2
const throws=[[4,8],[12,16],[20,24],[28,32],[36,40],[42,44]]
const drum=[0,4,8,12,16,20,24,28,32,35,36,38,40,42,44,45,47]
const step=(t,a,b)=>smooth((t-a)/(b-a))
const window=(t,a,b,c,d)=>step(t,a,b)*(1-step(t,c,d))
const spacing=.472,count=38
const touchRadius=2.084
const eventStrength=a=>window(a,0,.86,1.013,2.763)
function events(c){
  return (c.touches||[]).slice(-14)
    .filter(e=>e.kind==='pearl'&&e.age>=0&&e.age<=9)
    .map(({age,x,z})=>{
      const target=[clamp(x,-7,7),-2.91,clamp(z,3.5,12)]
      const side=x>=0?1:-1
      const yaw=.431*side,pitch=.241
      const center=add(target,frame(target,yaw,pitch).y,touchRadius)
      return {age,side,target,yaw,pitch,center}
    }).sort((a,b)=>b.age-a.age)
}
// Accelerate in and out of the score phase without interrupting the patrol.
function glide(u){
  const edge=.151
  if(u<=0||u>=1)return clamp(u,0,1)
  if(u<edge)return u*u/(2*edge*(1-edge))
  if(u>1-edge)return 1-glide(1-u)
  return (u-.5*edge)/(1-edge)
}
function state(c){
  const active=c.playing,b=active?clamp(c.beat,0,48):0,seconds=60/(c.bpm||120)
  const t=c.time,omega=c.calm?.547:PI*.25
  const phase=round((t-seconds*b)*1e6)*1e-6*omega
  const align=c.calm?0:.5*atan2(-sin(2*phase),cos(2*phase))
  const p={b,t,active,seconds,omega,align,amp:c.calm?.416:1,calm:!!c.calm,events:[]}
  // Each new chase starts at the position and velocity reached by its
  // predecessor, including a previous chase interrupted before its catch.
  for(const e of events(c)){
    e.start=sample(p,e.age).p
    const delta=sub(e.center,e.start)
    const velocity=sub(e.start,sample(p,e.age+.031).p)
    const speed=hypot(...velocity)
    e.initial=scale(velocity,1/max(.031,speed/13))
    e.polar=e.target[2]>7.617?-1:1
    e.landing=[3.221*e.side,-1.344,3.014*e.polar]
    const lift=(e.start[2]+e.center[2])*.5>9.5?-1:1
    const lateral=delta[0]<0?-1:1
    const normal=unit([-lateral*delta[2],0,abs(delta[0])+.861])
    e.bend=scale(normal,lift*min(2.299,hypot(...delta)*.187))
    e.lead=atan2(delta[0],max(3.813,-delta[1]))
    p.events.push(e)
  }
  return p
}

function chase(e,a,q,calm){
  if(a<=0||a>=2.763)return q
  let path
  if(a<=.86){
    const u=a/.86,v=1-u
    const tangent=axis(e.initial,e.landing,v,-u)
    path=add(blend(e.start,e.center,smooth(u)),tangent,.86*u*v)
    path=add(path,e.bend,16*u*u*v*v)
  }else{
    const dt=a-.86,theta=2.467*dt,arc=1-cos(theta)
    const sweep=add(e.center,e.landing,sin(theta)/2.467)
    const spiral=add(sweep,[-.793*e.side,1.791,1.527*e.polar],arc)
    path=blend(spiral,q,step(dt,.214,1.903))
  }
  return calm?blend(q,path,.416*step(a,0,.417)):path
}
function turn(b,phi,p){
  const barrel=p.calm?0:TAU*(step(b,16.79,23.83)-step(b,30.651,37.718))
  return barrel+p.amp*(.201*sin(phi+.34)+.081*sin(3*phi))
}
function sample(p,ago){
  const t=p.t-ago,b=p.active?p.b-ago/p.seconds:-1
  const phi=t*p.omega+p.align*(glide(b/12)-glide((b-28)/12))
  const coil=window(b,6.5,9.125,14.23,17.25)
  const skim=window(b,15.52,20.315,24.41,29.64)
  const rise=window(b,28.797,32.86,35.174,39.314)
  const act=p.amp*(p.calm?1-step(b,29,34):1)
  const width=8.36-1.33*act*coil
  const near=act*(1.053*window(b,0,2,4.772,8.228)-(4.75+1.847*cos(phi))*skim)
  const z=8.122+2.142*sin(2*phi-.299)+.256*cos(4*phi+.34)+
    act*(1.622*coil*sin(PI*(b-8)/4)-.774*skim+4.121*rise)
  // The western roof projects into the low part of the flight corridor.
  const x=width*sin(phi)
  let q=[x+.492*step(-x,6.039,8.36),3.604+2.798*cos(phi)+near,z]
  // An incoming pearl briefly redirects the actual flight path. Newer
  // gestures take over continuously from the older attraction field.
  for(const e of p.events)q=chase(e,e.age-ago,q,p.calm)
  return {p:q,phi,b,ago}
}

function spine(p,start){
  const nodes=[start]
  let prev=start,t=0
  // Resample the chronological curve at fixed arc-length intervals. Preserve
  // the unused distance after a rib to avoid cutting corners on rapid turns.
  let span=0
  while(nodes.length<=count && t<15){
    t+=.021
    const next=sample(p,t),d=dist(prev.p,next.p)
    while(nodes.length<=count && span+d>=nodes.length*spacing){
      const u=(nodes.length*spacing-span)/d
      nodes.push({p:blend(prev.p,next.p,u),ago:mix(prev.ago,next.ago,u),
        b:mix(prev.b,next.b,u),phi:mix(prev.phi,next.phi,u)})
    }
    span+=d;prev=next
  }
  // Carry a tangent frame along the chain. A gradual return to the vertical
  // keeps the belly seam underneath; the two barrel rolls travel down the silk.
  let x
  for(let i=0;i<nodes.length;i++){
    const q=nodes[i]
    const prev=nodes[max(0,i-2)],next=nodes[min(nodes.length-1,i+2)]
    const direction=scale(sub(next.p,prev.p),1/(spacing*(min(nodes.length-1,i+2)-max(0,i-2))))
    const guide=unit([-8.36*cos(q.phi),2.798*sin(q.phi),-4.284*cos(2*q.phi-.299)])
    const aim=dot(guide,direction)
    const y=unit(blend(guide,direction,.302+.698*step(aim,-.63,.711)))
    const side=unit(cross(guide,Z))
    const target=add(side,y,-dot(side,y))
    if(i===0)x=unit(target)
    else x=unit(add(add(x,y,-dot(x,y)),target,1.371))
    const z=cross(x,y),roll=turn(q.b,q.phi,p)
    q.x=axis(x,z,cos(roll),-sin(roll));q.y=y;q.z=cross(q.x,y)
    q.u=i/count
    q.r=(.592+.148*sin(PI*q.u)+.074*(1-q.u))*(1-.79*step(q.u,.521,1))
  }
  return nodes
}

function heading(phi){
  const base=.5*PI-phi
  const tangent=atan2(8.36*cos(phi),2.798*sin(phi))
  return base+atan2(sin(tangent-base),cos(tangent-base))-.706*sin(tangent)+.104*sin(2*tangent)
}
function expression(p,start){
  const {phi,b}=start
  let yaw=heading(phi)
  const present=window(b,20.26,22.679,25.918,27.974)*p.amp
  yaw-=.442*sin(yaw)*present
  let pitch=-.367*atan2(4.284*cos(2*phi-.299),hypot(8.36*cos(phi),2.798*sin(phi)))
  let roll=turn(b,phi,p)
  let catchHit=0,beat=0,air=0,combo=0
  for(const [up,down] of throws){
    const u=clamp((b-up)/(down-up),0,1)
    air=max(air,sin(PI*u)**2)
    catchHit=max(catchHit,window(b,down-.338,down,down+.116,down+.759))
  }
  for(const hit of drum)beat=max(beat,window(b,hit-.092,hit+.061,hit+.122,hit+.638))
  beat*=step(b,0,.133)
  pitch+=.109+.184*present+p.amp*(.096*sin(4.261*p.t)-.231*air+.094*catchHit)
  const contacts=[]
  for(const q of p.events){
    const a=q.age,k=eventStrength(a)*p.amp
    if(!k)continue
    const aim=sample(p,a-.86)
    const branch=q.yaw+TAU*round((heading(aim.phi)-q.yaw)/TAU)
    const bank=TAU*round(turn(aim.b,aim.phi,p)/TAU)
    const lead=window(a,0,.328,.469,.854)
    yaw=mix(yaw,branch+(q.lead-q.yaw)*lead,k)
    pitch=mix(pitch,q.pitch,k);roll=mix(roll,bank,k)
    catchHit=max(catchHit,window(a,.682,.86,.913,1.209))
    contacts.push(q)
  }
  for(let i=2;i<contacts.length;i++){
    if(contacts[i-2].age-contacts[i].age<.723)
      combo=max(combo,window(contacts[i].age,0,.19,.657,1.978))
  }
  const head=frame(start.p,yaw,pitch,roll)
  const mouth=at(head,0,-touchRadius,0)
  const offset=(1-catchHit)*(.623+.241*sin(p.t*2.198))*p.amp
  let center=add(mouth,head.y,-offset)
  const h=air*p.amp
  center=add(center,[-h*.219*center[0],-h*1.071,h*(3.567+.717*sin(p.t*1.76))])
  center[2]=min(16.817,center[2])
  center[1]=max(-4.21,center[1])
  center[0]=max(-10.044,center[0])
  for(const e of p.events)center=blend(center,e.target,window(e.age,0,.441,1.001,1.923))
  const pearl={p:center,r:.346+.063*air+.044*combo,air}
  const blink=1-window(p.t%4.176,2.44,2.541,2.565,2.731)
  const jaw=clamp(.301+.154*sin(p.t*3.206)+.29*air+.31*catchHit+.118*beat,.063,1)
  return {head,pearl,blink,jaw,beat,catchHit,combo,gold:window(b,44.654,45.566,47.173,48)}
}
export function dragonPose(c){
  const p=state(c),start=sample(p,0),ribs=spine(p,start)
  return {b:p.b,t:p.t,amp:p.amp,calm:p.calm,spine:ribs,...expression(p,start)}
}
