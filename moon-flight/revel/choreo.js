// Local stage frame: +X to the audience's right, -Y downstage, Z up.
// The show, a paused exposure, reflections and prop effects sample the same pose.
import {add,sub,blend,dist,mix,clamp,smooth,unit,PI,rad} from '../sim.js'
const {sin,cos,min,max,abs,sqrt,floor}=Math
export const X=[1,0,0], Y=[0,1,0], Z=[0,0,1]
export const scale=(a,s)=>[a[0]*s,a[1]*s,a[2]*s]
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const axis=(a,b,t,u)=>[t*a[0]+u*b[0],t*a[1]+u*b[1],t*a[2]+u*b[2]]
export const at=({p,x,y,z},r,d,h)=>[
  p[0]+r*x[0]+d*y[0]+h*z[0],
  p[1]+r*x[1]+d*y[1]+h*z[1],
  p[2]+r*x[2]+d*y[2]+h*z[2]
]
export function frame(p,yaw,pitch=0,roll=0){
  const r=[cos(yaw),sin(yaw),0], back=[-r[1],r[0],0]
  const y=axis(back,Z,cos(pitch),sin(pitch)), up=cross(r,y)
  return {p,x:axis(r,up,cos(roll),-sin(roll)),y,z:axis(r,up,sin(roll),cos(roll))}
}
const transition=(u,a,b)=>smooth((u-a)/(b-a))
const swell=(u,a,b,c,d)=>transition(u,a,b)*(1-transition(u,c,d))
const sides=[-1,1]

// Analytic two-bone chain. The pole is expressed in the dancer's current
// frame so that an elbow does not flip when the performer turns away.
export function joint(a,b,pole,upper,lower){
  const d=dist(a,b), v=unit(sub(b,a))
  const bend=unit(add(pole,v,-dot(pole,v)))
  const t=(upper*upper-lower*lower+d*d)/(2*d)
  return add(add(a,v,t),bend,sqrt(max(0,upper*upper-t*t)))
}

export function response(clock){
  let bloom=0,wave=0,sky=0
  for(const {age,kind} of clock.cues||[]){
    if(age<0||age>1.9)continue
    const w=swell(age,0,.28,.41,1.9)
    if(kind==='wave')wave=max(wave,w)
    if(kind==='bloom')bloom=max(bloom,w)
    if(kind==='sky')sky=max(sky,w)
  }
  return {bloom,wave,sky}
}

// A turn pivots over one planted foot. Each foot moves only on its own
// count and draws a small arc before it lands for the next support phase.
const walkPath=[
  [-1,-.09,0],[4,.31,.10],[8,.04,-.05],[11,-.19,-.12],[16,-.19,-.12],
  [19,.06,-.06],[23,.32,.08],[27,.02,.02],[32,.02,.02],[35,-.22,.10],
  [39,.11,-.04],[45,.11,-.04],[47,-.09,0]
]
function steps(b,calm){
  const revolutions=t=>transition(t,11.2,16.4)-transition(t,27.2,32.4)+transition(t,39.6,44.9)
  const heading=t=>calm?.33*sin(PI*t/6):.31*sin(PI*t/6)+2*PI*revolutions(t)
  const yaw=heading(b), stride=calm?.49:1
  const point=(t,s)=>{
    // Land the final two steps on the same marks used at the opening.
    if(t>=47)t-=48
    let k=1
    while(k<walkPath.length-1 && t>walkPath[k][0])k++
    const a=heading(t+.5), prev=walkPath[k-1],next=walkPath[k]
    const f=(t-prev[0])/(next[0]-prev[0])
    return [stride*mix(prev[1],next[1],f)+s*.129*cos(a),
      stride*mix(prev[2],next[2],f)+s*.129*sin(a),.079]
  }
  const i=floor(b), f=b-i
  const feet=sides.map((s,k)=>{
    const move=i%2===k, phase=move?sin(PI*f):0
    const lift=phase*phase*(calm?.027:.055)
    const ankle=move?blend(point(i-1,s),point(i+1,s),smooth(f)):point(i,s)
    ankle[0]+=.081*s*phase**2*cos(yaw)
    ankle[1]+=.081*s*phase**2*sin(yaw)
    ankle[2]+=lift
    return {side:s,ankle,yaw:yaw+s*.127,lift}
  })
  const center=blend(feet[0].ankle,feet[1].ankle,.5)
  const spin=calm?0:sin(PI*revolutions(b))*(b>=27 && b<=33?-1:1)
  return {feet,center,yaw,spin}
}
function stance(drum){
  return sides.map(side=>({side,yaw:side*(drum?.33:.17),
    ankle:[side*(drum?.292:.124),drum?.33+.05*side:.052*side,.079],lift:0}))
}

// Bachi travel on a wrist arc. The endpoint is solved from the drumhead
// backwards at impact, then the staff rotates around the grip at fixed length.
function stroke(s,p){
  const {b,t,idle,calm,gesture,drum}=p
  const i=floor(b)
  let last=-2,next=51,rimWeight=0
  for(let n=max(0,i-2);n<=min(47,i+2);n++){
    const own=n%2===(s+1)/2
    if(n%8===0 || n===47 || own){
      if(b>=n)last=max(last,n)
      else next=min(next,n)
    }
    // The rim voice is played on the rebound of the same hand. Leave
    // the fast subdivisions to the accompanying small drum in calm mode.
    if(!idle && !calm && own && n<47 && (n%2===1 || (n>=8&&n<24) || n>=28)){
      const beat=n+.5
      if(b>=beat)last=max(last,beat)
      else next=min(next,beat)
      rimWeight=max(rimWeight,smooth(1-abs(b-beat)/.5))
    }
  }
  const arc=.69+.21*swell(b,6,9,19,23)+.11*sin(.5*PI*b+s)+.25*swell(b,33,39,47,48)
  const rise=1-(1-min(1,(b-last)/.88))**2.3, drop=smooth((next-b)/.64)
  const rebound=next-last===.5?.197*sin(PI*2*(b-last)):min(rise,drop)*arc
  const windup=idle?.24+.11*sin(t*1.5+s)+.49*gesture*(s>0?1:.34):
    rebound*(1-.65*transition(b,47.21,48))
  const h=clamp(windup*(calm?.64:1),0,1)
  const target=add(drum.center,[s*.115,-.01,0]), rim=add(drum.center,[s*.325,-.096,.001])
  const hit=blend(target,rim,rimWeight), aim=mix(-.36,-.054,rimWeight)
  const r=.383, elevation=mix(-.361,1.342,h), azimuth=s*mix(aim,.72,h)
  const dir=[cos(elevation)*sin(azimuth),-cos(elevation)*cos(azimuth),sin(elevation)]
  const radius=.015
  const base=add(add(hit,Z,radius),[-s*cos(.361)*sin(aim),cos(.361)*cos(aim),sin(.361)],r)
  const grip=add(base,[s*(.137+.102*sin(PI*h)),.075,.524],h)
  const center=add(grip,dir,r)
  return {grip,prop:{dir,target,rim,center,radius,tip:add(center,Z,-radius)}}
}

// Each phrase has an asymmetric silhouette: exchange, cross, turn, lift,
// fold, then present both fans at the downstage edge.
const fanScore=[
  // beat, left and right elevation, forward reach, left and right opening
  [0, -45,-36,47,.10,.14], [2, -14, 40,25,.15,.81], [4, 31, 63,13,.96,1],
  [6,  65, 11,24,1,.78], [8,  7, -8, 9,1,1], [10,-29,52,24,.32,1],
  [12, 17, 55,31,1,.97],[14,47,17,11,1,.95],[16,61,-11,18,1,1],
  [18, -6,-26,61,.16,.18],[20,-34,  8,39,.11,.93],[22,22,65, 9,.8,1],
  [24, 61, 58,13,1,1],[26,36,-27,27,.96,.46],[28,-11, 4, 9,1,.94],
  [30, 32, 27, 5,1,1],[32,42, -4,18,1,.84],[34,-34,42,29,.12,1],
  [36, -9,-29,53,.13,.14],[38,55,18,22,1,.88],[40,25,53,13,1,1],
  [42, -4, 29, 5,1,1], [44,58, 5,20,1,1],[45.5,42,53,8,1,1],
  [47, -4, -4,17,.94,.88],[48,-44,-36,47,.1,.14]
]
function fanPhrase(p,s){
  const {b,t,idle,gesture}=p
  if(idle)return [-27+s*12+sin(t*1.28+s)*10+gesture*(s<0?18:48),31+8*sin(t),.54+.37*gesture]
  let k=1
  while(k<fanScore.length-1 && b>fanScore[k][0])k++
  const a=fanScore[k-1],d=fanScore[k], f=transition(b,a[0],d[0])
  return [s<0?1:2,3,s<0?4:5].map(j=>mix(a[j],d[j],f))
}
function fanArm(p,s,shoulder){
  const {waist:{x,y,z},b,t,idle,calm,cue}=p
  const [degrees,forward,spread]=fanPhrase(p,s)
  const lift=degrees*rad*(calm?.75:1)+cue.sky*.15+cue.wave*s*.11
  const angle=forward*rad+.081*sin(t*2+s)
  const reach=.531+.054*cos(b*.75+s)+.031*cue.bloom
  const along=axis(x,z,s*cos(lift),sin(lift))
  const dir=axis(along,y,cos(angle),-sin(angle))
  // Two answering gestures present one fan beneath the eyes, then fold it.
  const veil=(s>0?swell(b,16.14,17.09,17.53,18.51):swell(b,34.1,35.01,35.44,36.45))*(calm?.55:1)
  const grip=blend(add(shoulder,dir,reach),at(p.waist,s*.142,-.396,.241),veil)
  const tilt=mix(lift+.245+.214*sin(t*2.1+s),1.923,veil)
  const yaw=mix(.095+.24*cos(1.74*t+s),.088,veil)
  const long=axis(x,z,s*cos(tilt),sin(tilt))
  const center=axis(long,y,cos(yaw),-sin(yaw))
  const roll=(idle?.23:calm?.29:.64)*sin(1.87*t+s)*(1-veil*.82)
  const edge=axis(axis(x,z,-s*sin(tilt),cos(tilt)),axis(y,long,cos(yaw),sin(yaw)),cos(roll),sin(roll))
  const hub=add(grip,center,.042), radius=.337
  return {grip,prop:{dir:center,edge,hub,radius,open:min(1,mix(spread,.92,veil)+.11*cue.bloom),
    tip:add(hub,center,radius)}}
}

function flutePose(p){
  const {head,b,t,lip,idle,gesture,calm}=p
  const breath=idle?1-gesture*.71:.54*(1-transition(b,0,.4))+transition(b,47.5,48)+
    swell(b%8,7.5,7.71,7.78,8)*.18
  const away=min(1,breath)
  const mouth=add(add(lip,head.y,-.012-.111*away),head.z,-.346*away)
  const tilt=-.075+.051*sin(t*1.3)-.31*away
  const sweep=-.39+(calm?.026:.083)*sin(t*.84)+.18*away
  const along=axis(head.x,head.y,cos(sweep),sin(sweep))
  const dir=axis(along,head.z,cos(tilt),sin(tilt))
  const up=axis(head.z,along,cos(tilt),-sin(tilt))
  const front=cross(dir,up)
  return {mouth,dir,up,front,tip:add(mouth,dir,.534),breath:away}
}
function fluteHand(p,s){
  const {mouth,dir,up,front,breath}=p.flute
  const center=add(mouth,dir,s<0?.144:.325)
  const grip=add(add(center,front,s<0?.029:-.024),up,-.023)
  const lifts=Array.from({length:s<0?3:4},(_,i)=>{
    const phase=(i+1.5*s)*1.64+p.b*(i%2?PI:PI*1.5)
    return .016*smooth(.47+.78*sin(phase))*(1-breath*.69)
  })
  return {grip,prop:{center,lifts,dir}}
}

function movement(id,clock){
  const drum=id==='drum',fan=id==='fan'
  const b=clamp(clock.beat||0,0,48), idle=!clock.playing && b===0 && !clock.age
  const calm=!!clock.calm, amp=calm?.47:1
  const t=idle?clock.time:clock.age, cue=response(clock)
  const gesture=idle?swell((t+(fan?1.6:drum?0:.6))%7.8,2,3.4,4.1,5.6):0
  const dance=fan?steps(b,calm):null
  const feet=dance?.feet||stance(drum)
  const [x,y]=dance?.center||blend(feet[0].ankle,feet[1].ankle,.5)
  const spin=dance?.spin||0
  const sway=idle?.018*sin(.91*t):drum?-.048*cos(PI*b):fan?.035*sin(PI*b/2):.039*sin(PI*b/4)
  const bounce=idle?.006*sin(2*t):drum?-.027*cos(PI*2*b):fan?.023*sin(PI*(b-.2)):.012*sin(PI*b/2)
  const bow=(idle?.52*gesture:transition(b,46.76,47.54))*.29
  const yaw=(dance?.yaw||0)+amp*((drum?-.14:.096)*sin(drum?PI*b:1.17*t)+.113*cue.wave)
  const root=[x+amp*sway,y+(drum?-.025:0),(drum?.844:.888)+amp*(bounce-.042*bow)]
  const lean=(drum?.144:.033)+amp*(bow+(drum&&!idle?.049*cos(PI*2*b):.036*sin(1.74*t))-.041*cue.sky)
  const leanSide=amp*(sway*1.33+.046*cue.bloom)
  const waist=frame(root,yaw,lean,leanSide)
  const nod=amp*((drum&&!idle?.084*cos(PI*2*b):.047*sin(1.46*t))-.192*cue.sky-.078*cue.bloom)
  const glance=amp*(.15*sin(.82*t)+.216*cue.wave+.31*spin)
  const head=frame(at(waist,0,-.025,.651),yaw+glance,lean*.48+nod+bow*.48,-leanSide+.038*sin(1.7*t))
  const lip=at(head,0,-.11,-.058)
  const p={id,b,t,calm,idle,gesture,spin,amp,cue,waist,head,root,feet,lip}
  if(drum)p.drum={center:[0,-.333,.955],radius:.361}
  if(id==='flute')p.flute=flutePose(p)
  p.arms=sides.map(s=>drum?stroke(s,p):fan?fanArm(p,s,at(waist,s*.172,0,.453)):fluteHand(p,s))
  return p
}

// Settle onto an idle or downbeat posture before solving the joints. Blend
// grip and orientation separately to keep handles and the flute rigid.
function settle(p,end,k){
  function basis(a,b){
    const x=unit(blend(a.x,b.x,k)), z=unit(cross(x,blend(a.y,b.y,k)))
    return {p:blend(a.p,b.p,k),x,y:cross(z,x),z}
  }
  p.waist=basis(p.waist,end.waist)
  p.root=p.waist.p
  p.head=basis(p.head,end.head)
  p.head.p=at(p.waist,0,-.025,.651)
  p.lip=at(p.head,0,-.11,-.058)
  if(p.flute){
    const a=p.flute,b=end.flute
    a.dir=unit(blend(a.dir,b.dir,k))
    a.front=unit(cross(a.dir,blend(a.up,b.up,k)))
    a.up=cross(a.front,a.dir)
    a.breath=mix(a.breath,b.breath,k)
    a.mouth=add(add(p.lip,p.head.y,-.012-.111*a.breath),p.head.z,-.346*a.breath)
    a.tip=add(a.mouth,a.dir,.534)
  }
  p.arms=p.arms.map(({grip,prop:a},j)=>{
    const {grip:rest,prop:b}=end.arms[j]
    if(p.flute){
      const hand=fluteHand(p,sides[j])
      hand.prop.lifts=a.lifts.map((v,i)=>mix(v,b.lifts[i],k))
      return hand
    }
    grip=blend(grip,rest,k)
    a.dir=unit(blend(a.dir,b.dir,k))
    if(p.drum){
      a.center=add(grip,a.dir,.383)
      a.tip=add(a.center,Z,-a.radius)
    }else{
      a.edge=unit(cross(cross(a.dir,blend(a.edge,b.edge,k)),a.dir))
      a.hub=add(grip,a.dir,.042)
      a.tip=add(a.hub,a.dir,a.radius)
      a.open=mix(a.open,b.open,k)
    }
    return {grip,prop:a}
  })
}

export function playerPose(id,clock){
  const p=movement(id,clock)
  const close=transition(p.b,p.flute?47.5:p.drum?47.18:46.83,48)
  if(close)settle(p,movement(id,{...clock,playing:!!clock.loop,age:0,beat:0}),close)
  // Ornament sway and blinks stay on the continuous scenery clock.
  p.t=clock.time
  const {waist,root,feet,drum}=p,fan=id==='fan'
  const hipFrame=frame(root,Math.atan2(waist.x[1],waist.x[0]))
  for(const foot of feet){
    const s=foot.side
    foot.hip=at(hipFrame,s*.098,0,0)
    foot.knee=joint(foot.hip,foot.ankle,axis(hipFrame.x,hipFrame.y,s*(drum?.64:.17),-1),.418,.423)
  }
  p.arms=p.arms.map(({grip,prop},j)=>{
    const s=sides[j],shoulder=at(waist,s*(drum?.192:.172),0,.453)
    const pole=p.flute && s<0?axis(waist.x,waist.y,-1.1,-.82):
      axis(waist.x,waist.y,s*(fan?.52:.86),fan?.81:.39)
    const elbow=joint(shoulder,grip,add(pole,Z,-1),.302,.334)
    const wrist=add(grip,unit(sub(elbow,grip)),.077)
    return {side:s,shoulder,elbow,wrist,grip,prop}
  })
  p.anchors=p.flute?[p.flute.tip]:p.arms.map(a=>drum?a.prop.target:a.prop.tip)
  return p
}
