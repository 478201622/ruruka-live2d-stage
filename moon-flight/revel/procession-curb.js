import {angle,clamp,flat,mix,smooth,wrap} from '../sim.js'
import {sampleLane,circuits,scheduleAt} from './procession-roads.js'
import {clearSight} from './sight.js'
import {doorsteps,crossings} from './procession-curb-places.js'

const {abs,atan2,cos,floor,max,min,PI}=Math
const hands=['sleeve','lamp','sleeve','fan','wand','sleeve','lamp','sleeve','wand','fan']
const lerpYaw=(a,b,k)=>wrap(a+wrap(b-a)*k)

function party(route,rows,index,at,between){
  const centre=sampleLane(route,at).p
  const name='curb-'+route.id+'-'+index
  // Finish each walk before a neighbouring performance brings the queue
  // to a rest, so a guest is never held with a foot in midair.
  const gaps=route.stops.map(s=>s.s-at)
  const before=min(...gaps.map(d=>d<0?-d:route.length-d))
  const after=min(...gaps.map(d=>d>0?d:route.length+d))
  const residents=rows.map(([x,y,u,v],i)=>{
    const home=[x,y],seat=[u,v],length=flat(home,seat)
    const seed=3001+route.idx*179+index*37+i*13
    const prop=between?(i?['fan','wand','lamp'][seed%3]:'sleeve'):hands[seed%hands.length]
    const span=max(2.63,length*(1.96+(seed%5)*.17))
    const approach=min(5.82+(seed%7)*.39,before-span-.5)
    const depart=min(7.19+(seed%11)*.28,after-span-.5)
    return {id:name+'-'+i,party:name,between,seed,home,seat,length,prop,
      approach,depart,span,heading:angle(home,seat),facing:angle(seat,centre)}
  })
  for(const a of residents){
    const friend=residents.find(b=>a!==b&&flat(a.home,b.home)<3.7)
    a.rest=friend?angle(a.home,friend.home):a.heading+(a.seed%5-2)*17
  }
  return {at,residents}
}

const parties=new Map()
for(const c of circuits){
  const groups=doorsteps[c.id].map((rows,i)=>party(c,rows,i,c.stops[i].s,false))
  for(const [d,...rows] of crossings[c.id]||[])groups.push(party(c,rows,groups.length,d,true))
  parties.set(c.id,groups)
}

// Rank the one-off viewpoints for the photo guide. In particular, a shop
// visitor may wait in a different street while the larger parade is away.
export function waitingPlaces(city,p,time,stands,range){
  const people=[]
  for(const dt of [0,.72,1.54,2.31,3.1]){
    const teams=circuits.map(route=>{
      const motion=scheduleAt(route,time+dt)
      const xy=sampleLane(route,motion.distance).p
      return {...motion,id:route.id,route,p:xy,age:99,aim:[...xy,city.height(...xy)+1.5]}
    })
    for(const v of localGuests(city,teams,p.slice(0,2),range,stands)){
      if(people.every(x=>flat(v.p,x)>.24))people.push(v.p)
    }
  }
  return people
}

export function inTheWay(q,from,to,width=.64){
  const x=to[0]-from[0],y=to[1]-from[1]
  const k=(x*(q[0]-from[0])+y*(q[1]-from[1]))/(x*x+y*y||1)
  return k>0&&k<1.04&&(q[0]-from[0]-x*k)**2+(q[1]-from[1]-y*k)**2<width*width
}

// Reserve each doorstep's entire short walk. A passer-by can settle before
// the local has even left home and will still be out of the way on departure.
export function doorstepPaths(p){
  const near=[]
  for(const groups of parties.values())for(const party of groups)for(const v of party.residents){
    if(abs(v.home[0]-p[0])<8.1&&abs(v.home[1]-p[1])<8.1)near.push(v)
  }
  return near
}
export function byDoorstep(p,paths,gap){
  for(const {home,seat,length} of paths){
    const x=p[0]-home[0],y=p[1]-home[1]
    const u=seat[0]-home[0],v=seat[1]-home[1]
    const t=clamp((x*u+y*v)/(length*length),0,1)
    if((x-u*t)**2+(y-v*t)**2<gap*gap)return true
  }
  return false
}

function visitor(city,m,a,offset,eye,range){
  const {id,seed,prop,home,seat,span,length,heading,rest}=a
  const leaving=offset>0
  const u=1+(leaving?a.depart-offset:offset+a.approach)/span
  const amount=smooth(u)
  const p=[mix(home[0],seat[0],amount),mix(home[1],seat[1],amount)]
  const d=flat(p,eye)
  if(d>range)return
  // Skip a whole distant body only when both chest and head are hidden.
  if(d>=10&&eye.length>2){
    const z=city.height(...p)
    if(!clearSight(city,eye,[...p,z+1.44])&&!clearSight(city,eye,[...p,z+.85]))return
  }
  const w=smooth((u+.72)/.82)
  const speed=u>0&&u<1?min(1,6*u*(1-u)*length*m.speed/span):0
  const distance=length*(leaving?2-amount:amount)
  const walking=heading+(leaving?180:0)
  const straight=lerpYaw(rest,walking,w)
  const idle={id,seed,prop,p,party:a.party,between:a.between,yaw:straight,distance,amount:speed,local:true,
    weight:0,cheer:0,gaze:0,look:0}
  if(u<-.18)return idle
  const z=city.height(...p)
  // At first a local faces the gap where the band will appear. Keep one
  // fixed turn direction even if the leader slips briefly behind a post.
  const aligned=smooth((u-.10)/.86)
  const weight=smooth((u+.18)/.86)
  const aside=(seed%9-4)*2.8
  const focus=a.facing+aside
  const turn=wrap(angle(p,m.p)-focus)
  const tracking=aligned*smooth((165-abs(turn))/69)
  const bend=turn*tracking
  const yaw=wrap((u<.1?straight:lerpYaw(walking,focus,aligned))+.61*bend)
  const beat=(.5+.5*cos((m.beat-.086*(seed%5))*PI*(seed%3?1:2)))**2
  const reply=smooth((m.age-.035*(seed%6))*3.3)*smooth((4.65-m.age)/1.65)
  const cheer=weight*(1-.72*speed)*(.15+.32*beat+m.stop*(.18+.13*beat))
  return {...idle,yaw,weight,watching:m.id,
    look:.39*bend,
    gaze:clamp(atan2(m.aim[2]-z-1.4,max(.4,flat(p,m.p))),-.28,.57)*weight,
    cheer:min(1,cheer+weight*reply*(m.combo?.49:.26))}
}

// Use the distance along the circuit rather than frame deltas. The mirror,
// pointer picking and camera shutters can ask for the same instant in any order.
export function localGuests(city,teams,eye,range,stands=[]){
  const out=[]
  for(const m of teams){
    const queues=parties.get(m.id)
    if(!queues)continue
    for(const {at,residents} of queues){
      const d=m.distance-at,L=m.route.length
      const offset=d-L*floor(d/L+.5)
      for(const a of residents){
        if(abs(eye[0]-a.home[0])>range+4||abs(eye[1]-a.home[1])>range+4)continue
        const v=visitor(city,m,a,offset,eye,range)
        if(!v)continue
        if(stands.some(s=>!s.floor&&abs(s.p[0]-v.p[0])<s.radius+.42&&flat(s.p,v.p)<s.radius+.42))continue
        out.push(v)
      }
    }
  }
  return out
}
