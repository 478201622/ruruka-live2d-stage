// The neighbours along a pavement pass a light to each other on the beat.
// Times are read from the same street clock as the march, never from a draw
// call. A reflection, a photograph and a slow frame all see the same hand.
import {add,flat,smooth,wrap,angle} from '../sim.js'
import {doorsteps} from './procession-curb-places.js'
import {clearSight} from './sight.js'

const {abs,sin,max,min,floor}=Math
const Z=[0,0,1]
const tip=v=>add(v.p,Z,1.53)

// Keep the same group when the camera turns. Visit the nearer neighbours
// first, so a light runs down one side of a shopfront before crossing over.
function phrase(m,line,first,repeat,manual){
  const interval=60/m.route.bpm
  const ordered=[line[0]],others=line.slice(1)
  while(others.length&&ordered.length<6){
    const from=ordered.at(-1)
    let i=0
    for(let j=1;j<others.length;j++)
      if(flat(others[j].p,from.p)<flat(others[i].p,from.p))i=j
    ordered.push(others.splice(i,1)[0])
  }
  if(repeat)ordered.push(ordered[0])
  const steps=ordered.map((v,index)=>{
    const next=ordered[index+1],prior=ordered[index-1]
    // A small circle still needs time to lower the first arm before its
    // final catch. Leave a beat of space rather than reversing the wrist.
    const slot=repeat&&!next?max(index,Math.ceil(1.54/interval)):index
    const when=first+slot*interval
    return {id:v.id,team:m.id,group:m.group,index,p:v.p,when,interval,manual,
      prev:prior?.id,next:next?.id,to:next?.p,finale:repeat&&!next}
  })
  return {steps,start:first-.5,end:steps.at(-1).when+1.46,team:m.id}
}

function streetScore(city,m){
  const {route,index}=m
  const name='curb-'+m.id+'-'+index+'-'
  const group=doorsteps[m.id][index].map(([, ,x,y],i)=>({
    id:name+i,p:[x,y,city.height(x,y)+.012]
  }))
  // The opening gesture changes sides on the return lap.
  const lap=floor(m.beat/route.beats)
  if((index+lap)%2)group.reverse()
  const pickup=route.stops[index].solo===16?7:5
  const first=m.time+(pickup-m.soloBeat)*60/route.bpm
  return phrase(m,group,first,false,false)
}

export class StreetRelay{
  constructor(city){
    this.city=city
    this.scheduled=new Map()
    this.active=[]
    this.clear()
  }
  clear(){
    this.time=-Infinity;this.heard=-Infinity
    this.teams=[];this.called=null;this.replaced=null
    this.active.length=0
    this.scheduled.clear()
  }
  invite(v,people,repeat){
    const m=this.teams.find(a=>a.id===v.watching)
    if(!m||!doorsteps[m.id])return false
    const guests=[v]
    for(const q of people){
      if(q.id===v.id||q.watching!==m.id||q.interest<.53||q.amount>.31)continue
      if(flat(v.p,q.p)>12.6||abs(q.p[2]-v.p[2])>1.42)continue
      if(guests.some(a=>a.id===q.id||flat(q.p,a.p)<.46))continue
      if(clearSight(this.city,tip(v),tip(q)))guests.push(q)
    }
    // Guests outside the current picture can still answer from the stalls.
    if(m.atRest){
      const group=streetScore(this.city,m)
      for(const a of group.steps){
        if(flat(v.p,a.p)>11.8||guests.some(q=>q.id===a.id||flat(q.p,a.p)<.46))continue
        if(clearSight(this.city,tip(v),tip(a)))guests.push(a)
      }
    }
    // Allow the bow to finish, then catch the next beat in the tune.
    const part=1-(m.beat-floor(m.beat))
    const beat=60/m.route.bpm
    const delay=(part*beat<.4?part+1:part)*beat
    if(m.atRest)this.replaced={team:m.id,station:m.index,lap:floor(m.beat/m.route.beats)}
    this.called=phrase(m,guests,this.time+delay,repeat,true)
    this.called.time=this.time
    this.called.end=max(this.called.end,this.time+1.92)
    this.active.length=0
    this.active.push(this.called)
    return true
  }
  update(teams,t,p){
    if(t<this.time)this.clear()
    this.time=t;this.teams=teams
    this.active.length=0
    const call=this.called
    if(call){
      if(t>=call.end||!teams.some(m=>m.id===call.team))this.called=null
      else if(flat(call.steps[0].p,p)<31)this.active.push(call)
    }
    for(const m of teams){
      if(!m.atRest||m.id===this.called?.team||!doorsteps[m.id]||flat(m.p,p)>33)continue
      if(this.replaced?.team===m.id&&this.replaced.station===m.index&&
         this.replaced.lap===floor(m.beat/m.route.beats))continue
      const solo=m.route.stops[m.index].solo
      if(m.soloBeat<(solo===16?5.9:3.9))continue
      let cue=this.scheduled.get(m.id)
      const key=m.index+':'+floor(m.beat/m.route.beats)
      if(!cue||cue.key!==key){
        cue=streetScore(this.city,m);cue.key=key
        this.scheduled.set(m.id,cue)
      }
      if(t>=cue.start&&t<cue.end)this.active.push(cue)
    }
  }
  // Allow the guest who was greeted to take the last flower home. Only
  // the original sender keeps the cue. Everyone else can turn away normally.
  senderTeam(id,p){
    const a=this.called?.steps[0]
    if(a&&a.id===id&&flat(a.p,p)<8.4&&abs(a.p[2]-p[2])<1.65)return a.team
  }
  pose(v){
    if(!v.watching||!this.active.length)return null
    let best=null,score=-1
    for(const row of this.active){
      if(row.team!==v.watching)continue
      for(const s of row.steps){
        if(s.id!==v.id)continue
        const age=this.time-s.when
        if(age<-.49||age>1.45)continue
        // In a one-person echo the return may overlap the original catch.
        const rank=age<0?smooth((age+.49)/.44):1-smooth((age-.18)/.86)
        if(rank<score)continue
        score=rank
        const dir=s.to?sin(wrap(angle(v.p,s.to)-v.yaw)*Math.PI/180):.4
        const side=(smooth((age+.16)/.46)*2-1)*(.66+.34*dir)
        best={...s,age,raise:max(0,min(1,rank)),side}
      }
    }
    return best
  }
  listen(dt,p,sound,people){
    if(this.time===this.heard)return
    const after=max(this.heard,this.time-dt-1e-7)
    this.heard=this.time
    if(!sound||!(dt>0&&dt<.23)||!this.active.length)return
    for(const row of this.active)for(const s of row.steps){
      if(s.when<=after||s.when>this.time)continue
      const now=s.manual&&people?.find(q=>q.id===s.id)
      const event=now?{...s,p:now.p}:s
      const d=flat(event.p,p)
      if(d>12||abs(event.p[2]-p[2])>2.17)continue
      const clear=clearSight(this.city,add(p,Z,1.57),tip(event))
      const gain=(s.manual?.73:.425)*smooth((12-d)/6.4)*(clear?1:.27)
      if(gain>.007)sound(event,gain)
    }
  }
}
