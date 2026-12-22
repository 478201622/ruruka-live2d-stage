import {add,angle,clamp,coords,flat,mix,rad,wrap,smooth,tilt} from '../sim.js'
import {freeCell,lensAt} from '../grounds.js'
import {strideLength} from '../gait.js'
import {sampleLane} from './procession-roads.js'
import {clearSight} from './sight.js'
import {activeChorus} from './procession-duet.js'
import {rails} from './procession-rails.js'
import {spectators,routePose} from './crowd-paths.js'
import {festivalWalkers} from './procession-neighbours.js'
import {Processions} from './processions.js'
import {walkPast} from './crowd.js'
import {localGuests,waitingPlaces,inTheWay} from './procession-curb.js'
import {shows} from './program.js'

const {min,max,hypot,abs}=Math
const head=(p,h)=>add(p,[0,0,h])

// The directory brings us to a real point on the pavement. Rank views of
// the whole procession, including its approach, not simply a distance ring.
export function kerbSeat(city,m,stands=[],ratio=16/9){
  const {route:c,p,yaw,aim}=m
  let best=null,rank=-Infinity
  const road=[]
  for(let i=-6;i<16;i+=.49)road.push(sampleLane(c,m.distance+i).p)
  const wide=m.group==='float',low=m.group==='lion'
  const target=head(p,wide?1.8:low?1.05:m.group==='lamps'?2.21:1.22)
  // Residents move out to the curb as the team goes by. Rank both the
  // first sight line and the next steps, including the hit width of stalls.
  const near=q=>flat(q,p)<12.7&&(q[2]==null||abs(q[2]-p[2])<1.87)
  const shops=stands.filter(a=>!a.floor&&near(a.p))
  const stages=shows.filter(s=>!s.large&&near(s.p))
  const locals=waitingPlaces(city,p,m.time,stands,13)
  const seated=spectators.filter(w=>near(w.p))
  // A jump across town starts a fresh local audience. Project their actual
  // curb position, including the detour around the doorway, before ranking.
  const forecast=new Processions(city,stands)
  forecast.update(m.time,{p})
  const neighbours=localGuests(city,forecast.teams,p,16,stands)
  for(const a of neighbours)a.ground=[...a.p,city.height(...a.p)]
  // Compose the arrival with a spectator beside the performers. A narrow
  // lens easily crops out both pavements or hides the crowd behind a lion.
  const audience=m.atRest?neighbours.filter(a=>
    a.watching===m.id&&a.weight>.56&&flat(a.p,p)<11):[]
  const fov=54+clamp((1.05-ratio)*1.8,0,1)*14
  const margin=Math.atan(Math.tan(fov*rad*.5)*ratio*.826)/rad
  const moving=[]
  for(const w of festivalWalkers)if(flat(w.center,p)<w.radius+14){
    const pose=forecast.audience.pose(w,m.time)
    const q=walkPast(city,w,pose.p,stands,neighbours,null)
    if(m.atRest&&pose.watching===m.id&&pose.weight>.56&&flat(q,p)<11)
      audience.push({p:q,ground:[...q,city.height(...q)]})
    if(near(q))moving.push({q,size:w.prop==='shade'?.74:.46,person:w})
    if(forecast.audience.places.has(w))continue
    for(const dt of [.82,1.64,2.46]){
      const q=routePose(w,m.time+dt).p
      if(near(q))moving.push({q,size:w.prop==='shade'?.72:.48})
    }
  }
  const next=sampleLane(c,m.distance+m.speed*1.7).p
  function consider(seat,side){
    const [x,y]=seat
    if(!freeCell(city,x,y))return
    const z=city.height(x,y)
    if(abs(z-p[2])>1.09)return
    const eye=[x,y,z+1.57]
    const d=flat(seat,p)
    if(d<2.84||d>11||!city.airFree(...eye)||!city.airFree(x,y,z+.51))return
    if(m.members.some(a=>flat(a.p,seat)<a.radius+.45))return
    let space=12
    for(const q of road)space=min(space,flat(seat,q))
    const rotation=angle(p,seat)
    const turn=abs(wrap(rotation-yaw))
    const ideal=wide?35:low?30:40
    let r=3.3*min(space,wide?2.38:1.75)-abs(d-(wide?6.79:low?4.96:5.42))*.61-abs(turn-ideal)*.037
    if(side<0)r+=.04
    if(r<rank)return
    for(const a of shops){
      const radius=max((a.radius||.54)+.19,a.height*(a.stall?.44:a.actor?.32:.45)+.11)
      if(flat(a.p,seat)<radius+.51||inTheWay(a.p,seat,p,radius))r-=16
      else if(inTheWay(a.p,seat,next,radius))r-=3.1
    }
    for(const a of stages)if(flat(a.p,seat)<1.42||inTheWay(a.p,seat,p,1.24))r-=15
    if(r<rank)return
    for(const a of seated)if(flat(a.p,seat)<1.08||inTheWay(a.p,seat,p,.63))r-=12
    if(neighbours.some(v=>inTheWay(v.p,seat,p,.59)))r-=32
    if(locals.some(q=>flat(q,seat)<1.06||inTheWay(q,seat,p,.58)))r-=9
    if(locals.some(q=>inTheWay(q,seat,next,.54)))r-=1.7
    if(r<rank)return
    for(const a of moving){
      const {q,size,person}=a
      if(person){
        // Someone within arm's reach can sidestep around the arriving
        // player, so include that same final small correction here.
        const close=flat(q,seat)<2
        const final=close?walkPast(city,person,q,[],[],[x,y,z]):q
        if(inTheWay(final,seat,p,size))r-=32
        else if(close&&flat(final,seat)<size+.73)r-=3
      }else if(flat(q,seat)<size+.29||inTheWay(q,seat,p,size))r-=1.74
      else if(inTheWay(q,seat,next,size))r-=.67
    }
    for(const a of m.members){
      if(!a.offset)continue
      const u=flat(seat,a.p)
      if(u<d&&abs(wrap(angle(seat,a.p)-angle(seat,p)))<9)r-=1.4
    }
    if(r<rank||!clearSight(city,eye,aim)||!clearSight(city,eye,target))return
    for(const q of [head(p,.36),head(p,wide?3.56:2.04),head(m.members[0].p,1.52),head(m.members.at(-1).p,1.32)]){
      if(!clearSight(city,eye,q))r-=1.3
    }
    if(audience.length){
      let framed=0,visible=0
      for(const a of audience){
        const gap=flat(seat,a.p)
        if(gap<(m.group==='lamps'?(ratio<.84?4.13:2.76):1.71)||gap>12.93)continue
        const off=abs(wrap(angle(a.p,seat)-rotation))
        if(off>margin||!clearSight(city,eye,head(a.ground,1.45)))continue
        const hidden=b=>inTheWay(b.p,seat,a.p,b.role==='float'?1.5:b.role==='fan'?.77:b.radius+.16)
        if(m.members.some(hidden))continue
        visible++
        if(shops.some(b=>inTheWay(b.p,seat,a.p,max(.57,b.radius||.54,b.height*.47+.17))))continue
        if(neighbours.some(b=>b!==a&&flat(b.p,seat)<gap-.17&&inTheWay(b.p,seat,a.p,.45)))continue
        if(moving.some(b=>b.person&&flat(b.q,seat)<gap-.17&&inTheWay(b.q,seat,a.p,.42)))continue
        framed++
      }
      if(!framed)r-=visible?8:15
      else if(framed<2)r-=.82
    }
    if(r<=rank)return
    rank=r
    best={seat,p,kind:'procession',yaw:angle(seat,p),pitch:-tilt(eye,target)}
  }
  for(const side of [-1,1])for(const a of [32,39,28,50,23,64,19,82,14,106,135,157]){
    for(const r of [5.42,6.79,4.94,4.27,7.65,3.66,8.85]){
      consider(coords(p,yaw+a*side,r).slice(0,2),side)
    }
  }
  if(!best||rank<-.3)for(let i=0;i<72;i++)for(let r=3.12;r<10.91;r+=.52)
    consider(coords(p,yaw+i*5,r).slice(0,2),1)
  return best
}

export function walkBehind(w,m,dt){
  const c=m.route,d=m.distance+m.members.at(-1).offset-1.93
  const {p:xy,yaw}=sampleLane(c,d),p=[...xy,w.city.height(...xy)]
  const stride=dt>0?flat(w.p,p):0
  w.time+=dt
  w.run=clamp((m.speed-1.16)/1.16,0,1)
  w.amount=clamp(m.speed/.95,0,1)
  w.turn=clamp(wrap(yaw-(w.yaw??yaw))*.16,-1,1)
  w.phase=(w.phase+stride/strideLength(w.run))%1
  w.distance+=stride
  w.p=p;w.actor.p=head(p,1.6);w.height=p[2]
  w.actor.yaw=w.yaw=yaw
  w.viewYaw=angle(xy,sampleLane(c,d+2.7).p)
  w.pitch=4.15;w.pan=0
}

// Each rail is a short list of turns and safe distances surveyed offline.
// Interpolate by distance, so the view stays still during a performance.
function readRail(m,style){
  const keys=rails[m.id][style]
  const f=m.distance/m.route.length
  const k=(f-Math.floor(f))*keys.at(-3)
  let i=0,j=keys.length/3-1
  while(j-i>1){
    const b=(i+j)>>1
    if(keys[3*b]<=k)i=b
    else j=b
  }
  const a=i*3,u=(k-keys[a])/(keys[a+3]-keys[a])
  const yaw=keys[a+1]/10+u*wrap((keys[a+4]-keys[a+1])/10)
  return {yaw,span:mix(keys[a+2],keys[a+5],u)/100}
}

export function followLens(city,m,style=0,ratio=1.77,calm=false){
  const front=style===0,side=style===1,wide=m.group==='float',low=m.group==='lion'
  const portrait=clamp((1.06-ratio)*1.6,0,1)
  const h=wide?1.81:low?1.04:m.group==='lamps'?1.74:1.24
  const target=head(m.p,h)
  const {yaw,span}=readRail(m,style)
  const elev=front?(wide?8:12):side?23:24
  const distance=(front?(wide?6.91:low?5.49:6.05):side?7.19:9.17)+portrait*.8
  const fov=(front?(m.group==='lamps'?49:wide?45.6:41):side?51:49)+portrait*(front?19:27)
  const cam=lensAt(city,target,yaw,elev,min(distance,span),fov)
  cam.fov=min(94,2*Math.atan(Math.tan(fov*rad*.5)*distance/cam.span)/rad)
  if(m.group==='lamps')cam.pitch=tilt(cam.p,head(m.p,2.21))
  if(m.group==='band'){
    const t=calm?1:activeChorus(m)
    const air=t*(m.id==='tide'?1:.87)
    cam.pitch=tilt(cam.p,head(m.p,h+.54*air))
    cam.fov=min(94,cam.fov+air*(front?7.9:4.8))
  }
  cam.target=target
  return cam
}

export function concertLevel(reel,p){
  if(!reel.running||reel.paused||abs(p[2]-reel.stage.p[2])>5.32)return 0
  return clamp((19-flat(p,reel.stage.p))/13,0,1)
}

export function heardTeam(city,teams,p,view,following=''){
  let best=null
  for(const m of teams){
    if(following&&m.id!==following)continue
    const d=hypot(m.p[0]-p[0],m.p[1]-p[1],(m.p[2]-p[2])*3.1)
    if(d>30)continue
    const gain=following?1:smooth((29.8-d)/24.7)
    if(gain<=.006||best&&best.gain>=gain)continue
    const eye=view?.eye||head(p,1.57),R=view?.R||[1,0,0]
    const pan=clamp(((m.p[0]-eye[0])*R[0]+(m.p[1]-eye[1])*R[1])*.134,-.86,.86)
    const dry=following||clearSight(city,eye,m.aim)
    const g=gain*(dry?1:.32)
    if(!best||g>best.gain)best={team:m,gain:g,pan}
  }
  return best
}
