// Visitors have no extra clock or saved state. Sample the same street events
// as the performers, including during a reflection or a high-resolution photo.
import {add,angle,clamp,flat,smooth,wrap} from '../sim.js'
import {clearSight} from './sight.js'

const up=[0,0,1]
const pulse=(t,start)=>smooth((t-start)/.29)*smooth((start+1.13-t)/.65)

export function streetEvents(frame,range){
  const {walk,street,calm,cam}=frame
  const list=[]
  if(!walk||!street)return list
  for(const s of street.spots||[]){
    if(flat(s.p,cam.p)>range+12)continue
    const q=calm?street.read?.(s):street.rehearsal?.(s)
    if(!q?.active)continue
    const wheel=s.kind==='skywheel'
    const height=wheel?1.48+2.62*smooth((q.age-.4)/.87)+1.84*smooth((q.age-1.54)/.81)+1.06*smooth((q.age-2.78)/.81):
      s.floor?.26:s.animal?.72:s.kind==='glade'?1.9:1.45
    const pair=q.ink?.twin,remain=q.ink?Math.max(0,q.ink.until-q.time):0
    list.push({target:add(s.p,up,height),radius:wheel?11.6:6.88,t:q.age,
      end:q.ambient?5.7:Math.max(6,q.age+remain),weight:q.ambient?.57:1,wheel,duet:pair==null?null:q.time-pair})
  }
  if(!frame.watch&&!frame.follow)for(const m of street.parades?.trios?.teams||[]){
    if(flat(m.p,cam.p)>range+6)continue
    const reply=m.age<5
    list.push({target:m.kind==='fox'?m.aim:add(m.p,up,.67),radius:reply?7.13:4.83,
      t:reply?m.age:2.47,end:5.07,weight:reply?.87:.41+.31*m.stop})
  }
  if(!frame.watch&&!frame.follow)for(const m of street.parades?.lagoon?.teams||[]){
    if(flat(m.p,cam.p)>range+16)continue
    const reply=m.age<5.3
    list.push({target:m.p,radius:14.85,t:reply?m.age:1.28,end:5.33,
      weight:reply?.92:.32+.48*m.stop})
  }
  for(const q of street.cues||[]){
    const r=q.rocket
    if(!r||q.age>=4.23||flat(q.spot.p,cam.p)>range+14)continue
    const z=r.z*(.31+.69*smooth(q.age/.87))
    list.push({target:add(r.p,up,z),radius:28,t:q.age,end:4.23,weight:1,rocket:true})
  }
  return list
}

// Walking guests glance to the side. Someone waiting at a turn can pivot
// more deeply. A direct greeting takes precedence over watching the crowd.
export function streetReaction(events,city,p,yaw,walk,seed,attention,calm){
  if(attention>=.999)return
  let chosen,best=0
  for(const e of events){
    const d=flat(p,e.target)
    if(d>=e.radius||d<.23)continue
    const turn=wrap(angle(p,e.target)-yaw)
    const delay=(seed%7)*.055
    const age=e.t-delay
    const life=smooth((age-.11)/.46)*smooth((e.end-e.t)/.65)
    const weight=life*e.weight*(1-attention)*smooth((e.radius-d)/(e.radius*.5))*
      smooth((161-18*walk-Math.abs(turn))/53)
    if(weight<=best)continue
    const eye=add(p,up,1.49)
    if(!clearSight(city,eye,e.target))continue
    const tilt=clamp(Math.atan2(e.target[2]-eye[2],d),-.26,.49)
    const beat=e.wheel?Math.max(pulse(age,1.32),pulse(age,2.48),pulse(age,3.72)):
      e.rocket?pulse(age,.94):Math.max(pulse(age,1.22),pulse(age,3.43),e.duet==null?0:pulse(e.duet-delay,.02))
    const f=weight*(calm?.33:1)
    const body=clamp(turn*(.45-.26*walk),-47,47)
    chosen={turn:body*f,look:clamp(turn-body,-56,56)*f,gaze:tilt*f,
      cheer:f*(.062+beat*(e.rocket||e.wheel?.91:.74))*(1-.41*walk)}
    best=weight
  }
  return chosen
}
