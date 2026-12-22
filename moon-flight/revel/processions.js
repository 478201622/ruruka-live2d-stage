// A single snapshot feeds the ordinary walk, reflections, stills, picking and
// sound. Sampling the street twice must not advance an actor by two steps.
import {flat,add,clamp} from '../sim.js'
import {circuits,sampleLane,scheduleAt,marchersAt} from './procession-roads.js'
import {Lagoon} from './procession-lagoon.js'
import {AlleyTroupes} from './procession-alleys.js'
import {activeChorus} from './procession-duet.js'
import {ParadeTrail} from './procession-traces.js'
import {StreetRelay} from './procession-relay.js'
import {ParadeAudience} from './procession-audience.js'

export function sampleTeam(c,time,city,reply){
  const motion=scheduleAt(c,time),members=marchersAt(c,motion,city)
  const center=members.find(a=>!a.offset),p=center.p
  const age=reply?Math.max(0,time-reply.when):99
  return {route:c,...motion,members,id:c.id,name:c.name,p,yaw:center.yaw,group:c.group,
    tone:c.ink,verb:c.verb,kind:'procession',height:c.height,place:c.area,
    age,breath:reply?.breath||0,side:reply?.side||1,combo:!!reply?.combo&&age<5.3,
    aim:add(p,[0,0,c.group==='float'?2.31:c.group==='lion'?1.32:c.group==='lamps'?2.14:1.23])}
}

export class Processions{
  constructor(city,stands){
    this.city=city
    this.audience=new ParadeAudience(city,stands)
    this.trios=new AlleyTroupes(city)
    this.lagoon=new Lagoon(city)
    this.replies=new Map()
    this.relay=new StreetRelay(city)
    this.trail=new ParadeTrail(city,stands)
    this.clear()
  }
  clear(){
    this.follow=this.featured=''
    this.style=0
    this.passing=null
    this.replies.clear()
    this.relay.clear()
    this.trail.clear()
    this.audience.clear()
    this.trios.clear()
    this.lagoon.clear()
    this.time=-1
    this.teams=[]
  }
  snapshot(time){
    if(time!==this.time){
      this.time=time
      this.teams=circuits.map(c=>sampleTeam(c,time,this.city,this.replies.get(c.id)))
    }
    return this.teams
  }
  find(id){
    const route=circuits.find(c=>c.id===id)
    return route?this.teams.find(a=>a.id===id)||sampleTeam(route,Math.max(0,this.time),this.city):null
  }
  update(time,trip,calm=false){
    const teams=this.snapshot(time)
    this.trios.update(time,trip.p)
    this.lagoon.update(time,calm)
    this.audience.update(teams.concat(this.trios.teams),time,trip.p)
    this.relay.update(teams,time,trip.p)
  }
  answer(id,side=1){
    const last=this.replies.get(id)
    const reply={when:this.time,side:side<0?-1:1,combo:!!last&&this.time-last.when<2.3}
    this.replies.set(id,reply)
    const m=this.teams.find(q=>q.id===id)
    if(m?.group==='band')reply.breath=activeChorus(m)
    if(m)Object.assign(m,reply,{age:0})
    return reply
  }
}
