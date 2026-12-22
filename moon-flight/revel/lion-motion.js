// Two dancers under one embroidered coat. The four shoes have alternating
// support phases, with the rear dancer taking off a little later.
import {PI,add,blend,mix,smooth,clamp} from '../sim.js'
import {Z,frame,axis,joint,response} from './choreo.js'
const {sin,cos,floor,max,atan2}=Math
const step=(x,a,b)=>smooth((x-a)/(b-a))
const pulse=(x,a,b,c,d)=>step(x,a,b)*(1-step(x,c,d))
export const landings=[8,16,24,32,40,44,47]
const durations=[1.15,1.35,1.52,1.21,1.48,1.32,1.07]
const bounce=(elapsed,duration)=>4.905*elapsed*(duration-elapsed)

function tossedBall(q){
  const t=q.age, r=.119, x=clamp(q.x??0,-1.65,1.65),y=clamp(q.y??-1,-1.165,-.895)
  const launch=[x*.31+.117*sin(q.seed??0),-1.209,.374]
  const first=[x,y,r],second=[x*.807,y-.025,r],third=[x*.686,y+.013,r]
  let center
  if(t<.86)center=add(blend(launch,first,t/.86),Z,bounce(t,.86))
  else if(t<1.28)center=add(blend(first,second,(t-.86)/.42),Z,bounce(t-.86,.42))
  else if(t<1.51)center=add(blend(second,third,(t-1.28)/.23),Z,bounce(t-1.28,.23))
  else center=add(third,[-.135*x,0,0],step(t,1.51,2.03))
  const radius=r*pulse(t,0,.097,1.649,2.125)
  if(t>=1.51)center[2]=radius
  return {center,radius,seed:q.seed??0,age:t,spin:(q.seed??0)+7.43*t}
}
function gestures(clock,orb){
  // Concert keeps fourteen touch events. Never mutate the shared buffer or
  // traverse an unbounded input when sampling a burst for a reflection.
  const events=(clock.touches||[]).slice(-14)
    .filter(q=>q.kind==='ball' && q.age>=0 && q.age<2.125)
    .sort((a,b)=>b.age-a.age)
  let target=orb.center,attention=0,pounce=0
  const paws=[0,0],balls=[]
  for(const e of events){
    const q=tossedBall(e),age=q.age
    const follow=pulse(age,0,.19,1.12,2.08)
    const reach=pulse(age,.221,.482,.632,.86)
    target=blend(target,q.center,follow)
    attention=max(attention,follow)
    pounce=max(pounce,pulse(age,.34,.57,.72,1.16))
    for(let k=0;k<2;k++){
      const direction=step((k===0?-1:1)*q.center[0],-.18,.18)
      paws[k]=mix(paws[k],reach*direction,follow)
    }
    balls.push(q)
  }
  return {target,attention,pounce,paws,balls}
}
function airborne(p,rear){
  let lift=0,impact=0,coil=0
  for(let i=0;i<landings.length;i++){
    const d=p.b-landings[i], duration=durations[i]-(rear?.137:0)
    if(d<0 && d>=-duration)lift=bounce((d+duration)*p.seconds,duration*p.seconds)
    impact=max(impact,pulse(d,-.05,.099,.171,.672))
    coil=max(coil,pulse(d,-duration-.72,-duration-.43,-duration-.32,-duration))
  }
  return {lift:lift*p.amp,impact,coil}
}
const route=[
  // beat, head carrier X/Y and body heading
  [0,.086,-.174,.537],[2,.086,-.174,.537],[5,-.224,-.166,-.305],
  [8,-.415,-.083,-.844],[11,-.071,-.26,-.283],[16,.438,-.143,.929],
  [19,.32,-.204,.452],[24,-.43,-.141,-.932],[27,-.175,-.206,-.476],
  [32,.407,-.16,.865],[36,.044,-.109,.306],[40,-.352,-.161,-.801],
  [44,.387,-.172,.862],[46.3,.086,-.174,.537],[48,.086,-.174,.537]
]
function routePoint(t,rear,amp){
  let k=1
  while(k<route.length-1 && t>route[k][0])k++
  const a=route[k-1],b=route[k],u=step(t,a[0],b[0])
  const channel=j=>mix(route[0][j],mix(a[j],b[j],u),amp)
  const yaw=channel(3),gap=rear?.817:0
  return {x:channel(1)-gap*sin(yaw),y:channel(2)+gap*cos(yaw),yaw}
}
function pair(p,rear,interaction){
  const {b,amp,act,bow}=p
  const i=floor(b), u=rear?(b-i)**1.378:b-i
  const guide=routePoint(b,rear,amp)
  const {lift:jump,impact,coil}=airborne(p,rear)
  const base=(t,s)=>{
    const q=routePoint(t+.5,rear,amp)
    const width=rear?.173:.186
    const ankle=[q.x+s*width*cos(q.yaw),q.y+s*width*sin(q.yaw),.076]
    return {ankle,yaw:.56*q.yaw+s*.219}
  }
  const feet=[-1,1].map((s,k)=>{
    const move=i%2===(rear?1-k:k)
    const mark=base(move?i-1:i,s),next=move?base(i+1,s):mark
    const q=blend(mark.ankle,next.ankle,smooth(u))
    const yaw=mix(mark.yaw,next.yaw,smooth(u))
    const stride=move?sin(PI*u)**2*amp*act:0
    const swipe=[10,17,33,40].includes(i)?stride*.796*(1-interaction.attention):0
    const reach=rear?0:max(swipe,amp*interaction.paws[k])
    const lift=jump+.086*stride+.173*reach
    const ankle=add(q,[s*(.053*stride+.161*reach),-.193*reach,lift])
    return {side:s,rear,ankle,lift,yaw}
  })
  const center=blend(feet[0].ankle,feet[1].ankle,.5)
  const dip=amp*(.151*coil+.099*impact+.078*interaction.pounce*(rear?.31:1)+bow*(rear?.026:.065))
  const weight=.039*act*amp*sin(PI*b+(rear?.826:0))
  const hip=frame([center[0]+weight,center[1],(rear?.629:.685)+jump-dip],guide.yaw)
  for(const f of feet){
    f.hip=add(hip.p,hip.x,.11*f.side)
    f.knee=joint(f.hip,f.ankle,axis(hip.x,hip.y,f.side*.672,-1),.338,.367)
  }
  return {feet,hip,jump,impact,coil,dip}
}
function teaser(b,amp,seconds,t){
  const angle=b<=40?PI*b/8:PI*(5+step(b,40,44))
  const x=1.069*cos(angle)+.147*amp*sin(PI*b/4)
  const radius=.138
  let z=radius
  for(const j of landings){
    const duration=j===47?1.24:2.01,d=b-j
    if(d<=0 && d>=-duration)z+=amp*bounce((d+duration)*seconds,duration*seconds)
  }
  return {center:[x,-1.036+.068*amp*sin(PI*b/6),z],radius,spin:x/radius+.181*amp*sin(t*1.928),seed:0}
}

export function lionPose(clock){
  const b=clock.playing?clamp(clock.beat,0,48):0,t=clock.time
  const amp=clock.calm?.4:1,seconds=60/(clock.bpm||136)
  const act=pulse(b,0,2.71,46.78,48)
  const orb=teaser(b,amp,seconds,t)
  const cue=response(clock),touch=gestures(clock,orb)
  const bow=pulse(b,25.05,26.66,27.071,28.49)*(1-touch.attention)
  const wake=pulse(b,.832,1.729,2.326,3.841)
  const p={b,t,act,amp,seconds,orb,balls:touch.balls,cue,bow}
  const front=pair(p,false,touch),back=pair(p,true,touch)
  const {target,pounce,attention}=touch
  const [x,y]=front.hip.p
  const look=clamp(atan2(target[0]-x,y-target[1]),-.976,.976)
  const follow=amp*(.24+.149*act+.456*attention)
  const turn=front.hip.x[1]*act*(1-attention)*(1-bow)
  const yaw=look*follow+amp*(.18*sin(t*1.343)+.111*act*sin(PI*b/2)+.17*cue.wave+.27*turn)
  const nap=1-act
  const nod=amp*(.038*sin(2*t)+.093*act*sin(PI*b)+.187*front.impact+
    .144*pounce+.352*bow-.147*wake-.172*cue.sky)
  const lift=amp*(.042*sin(2.62*t)+act*(.112+.058*sin(PI*b/2))-.078*nap+.082*cue.bloom+.123*wake-.222*bow)
  const height=max(.816,1.119+front.jump+lift-front.dip-.103*nod)
  const origin=[x+.164*sin(yaw)+.085*attention*look,y-.102-.061*pounce-.099*bow*amp,height]
  const pitch=nod-.109*amp*clamp((target[2]-.39)*1.4,0,1)
  const roll=amp*(.085*sin(2.913*t)+.114*act*cos(PI*b/2)-.086*look)
  const blink=1-pulse(t%3.767,1.44,1.535,1.556,1.739)
  p.blink=blink*(1-.89*front.impact)
  p.jaw=clamp(.251+.123*sin(3.94*t)+.29*act*(1+sin(PI*b))+.42*attention-.24*front.impact,.04,1)
  p.gaze=look
  p.tail=amp*(.431*sin(4.3*t)+.45*act*sin(PI*b))
  p.front=front;p.back=back
  p.head=frame(origin,yaw,pitch,roll)
  p.feet=[...front.feet,...back.feet]
  return p
}
