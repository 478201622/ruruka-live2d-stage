// Time and distance are unwrapped along an entire circuit. A lamp on the
// paving should not start sliding when the last drummer brakes for a solo.
import {flat,smooth,clamp,angle,wrap,mix} from '../sim.js'
import {shows} from './program.js'
import {space} from './stagecraft.js'
import {sampleLane} from './procession-roads.js'

const {abs,floor,round,min,max,sqrt,sign,sin,exp}=Math
const plans=new WeakMap()
export function trailPlan(c){
  let a=plans.get(c)
  if(!a){
    const count=round(c.length/1.62)
    a={count,step:c.length/count,tail:c.parts.at(-1)[1]}
    plans.set(c,a)
  }
  return a
}

// Inverse of the trapezoidal speed profile in scheduleAt. At a stop use
// the departure instant: the mark ahead must not light during a long solo.
export function passTime(c,d){
  const lap=floor((d-c.stops[0].s)/c.length),at=d-lap*c.length
  let j=c.stops.length-1
  while(j>0&&c.stops[j].s>at)j--
  const s=c.stops[j],r=s.ramp,span=s.move-r
  const u=clamp((at-s.s)/s.stride,0,span)
  const t=u<r*.5?sqrt(2*r*u):span-u<r*.5?s.move-sqrt(2*r*(span-u)):u+.5*r
  return (lap*c.beats+s.first+s.solo+t-c.phase)*60/c.bpm
}

// These starting points in the offline programme open a new promenade
// just after a march has passed. No marks are awarded or forced to appear.
const firstPrint={crane:33,ruby:15,tide:16,peacock:8,reed:9,ivory:26,moth:17,hare:51}
export function trailStart(c,city){
  const {tail,step}=trailPlan(c),d=step*firstPrint[c.id]
  const {p:seat,yaw}=sampleLane(c,d-.71),ahead=sampleLane(c,d+2.67)
  const time=passTime(c,d+7.61-tail)
  return {place:c.area,seat,yaw,p:[...ahead.p,city.height(...ahead.p)],pitch:15.4,
    time:time-floor(time/c.period)*c.period}
}

// The ink is printed on one slab. Leave the full width of a step or an
// existing instrument empty rather than spreading a paper motif over it.
function slab(city,floors,c,d){
  const {p,yaw}=sampleLane(c,d)
  const z=city.height(...p)
  for(const s of floors){
    if(flat(s.p,p)>5)continue
    const [x,y]=space(s).local([...p,z])
    if(abs(x)<2.04&&abs(y)<3.49)return null
  }
  const q={p:[...p,z],yaw},W=space(q)
  let high=z,low=z
  for(const x of [-.34,0,.34])for(const y of [-.48,0,.48]){
    const v=W(x,y),h=city.height(v[0],v[1])
    high=max(high,h);low=min(low,h)
  }
  if(high-low>.052)return null
  // On the low pier the raised trim sits up to 42 mm above the walk grid.
  q.p[2]=high+(high<2?.048:.025)
  return q
}
// Project the person back onto the short stretch they have walked since
// the third step. A chord across a U-turn can be several metres too short.
function nearestStep(c,d,dir,p,age){
  const start=d-dir*.87,reach=min(22,age*2.64+1)
  let best=Infinity,at=start
  for(let i=-min(3.68,reach);i<=reach+.26;i+=.44){
    const a=start+dir*i,r=sampleLane(c,a),W=space({...r,p:[...r.p,0]})
    const [side,y]=W.local(p),shift=clamp(y,-.235,.235)
    const score=side*side+(y-shift)**2
    if(score<best){best=score;at=a+shift}
  }
  return at
}

// Two arcs of the same street can run side-by-side. Fold up into a point
// of light if the returning cart comes between the bird and its viewer.
function opening(teams,p){
  let k=1
  for(const m of teams){
    if(flat(m.p,p)>11)continue
    for(const a of m.members){
      if(abs(a.p[0]-p[0])>2.4||abs(a.p[1]-p[1])>2.4||abs(a.p[2]-p[2])>1.45)continue
      const [x,y]=space(a).local(p)
      const gap=a.role==='float'?Math.hypot(max(abs(x)-1.12,0),max(abs(y)-1.48,0)):
        a.role==='lion'?Math.hypot(max(abs(x)-.64,0),max(abs(y)-1.21,0)):flat(p,a.p)-.39
      k=min(k,smooth((gap-.13)/.62))
      if(!k)return 0
    }
  }
  return k
}

const range=24,lag=.7

export class ParadeTrail{
  constructor(city,spots=[]){
    this.city=city
    this.floors=spots.filter(s=>s.floor)
    this.reserved=spots.concat(shows).filter(s=>!s.floor&&(s.keepOut||s.radius))
    this.beds=new Map()
    this.clearances=new Map()
    this.clear()
  }
  clear(){
    this.last=null
    this.steps=[]
    this.phrase=null
    this.guide=null
  }
  slab(c,k){
    let row=this.beds.get(c)
    if(!row)this.beds.set(c,row=new Map())
    if(!row.has(k))row.set(k,slab(this.city,this.floors,c,trailPlan(c).step*k))
    return row.get(k)
  }
  near(teams,eye,reach=18){
    const out=[]
    for(const m of teams){
      if(flat(m.p,eye)>reach+range+8)continue
      const c=m.route,{count,tail,step}=trailPlan(c)
      // A float's long stop can fall between three adjacent prints.
      // Leave time to reach the oldest one on foot in either direction.
      const span=c.group==='float'?28.8:24
      const toe=m.distance+tail-lag
      for(let i=floor(toe/step);i*step>toe-range;i--){
        const distance=i*step,when=passTime(c,distance-tail+lag),time=m.time
        const age=time-when
        if(age>=span)break
        if(age<=0)continue
        const seed=(i%count+count)%count,q=this.slab(c,seed)
        if(!q||flat(q.p,eye)>reach||abs(q.p[2]-eye[2])>5.6)continue
        const alpha=smooth(age/.49)*smooth((span-age)/5.2)*smooth((range-toe+distance)/4.8)
        if(alpha<=.002)continue
        const hit=this.steps.find(s=>s.team===m.id&&s.i===i)
        out.push({...q,id:m.id,i,distance,time,when,alpha,seed,beat:m.beat,age:hit?time-hit.time:99})
      }
    }
    return out
  }
  // Look along both sides of a corner before moving clear of a shoulder.
  // Cache half-metre sections so a doorpost cannot cause a one-frame dodge.
  shoulder(c,d,direction){
    const n=round(c.length/.5),delta=c.length/n
    const section=d/delta,k=floor(section)
    const allowance=i=>{
      const key=(2*c.idx+(direction>0?1:0))*1000+(i%n+n)%n
      if(this.clearances.has(key))return this.clearances.get(key)
      const a=sampleLane(c,i*delta),z=this.city.height(...a.p),W=space({...a,p:[...a.p,z]})
      let room=.53
      outer:for(const x of [.56,.76,.965])for(const y of [-.61,-.305,0,.305,.61]){
        for(const h of [.94,1.23,1.52,1.82,2.03]){
          if(!this.city.airFree(...W(direction*x,y,h))){room=max(0,x-.59);break outer}
        }
      }
      for(const s of this.reserved){
        if(abs(s.p[2]-z)>1||abs(a.p[0]-s.p[0])>5)continue
        room=min(room,max(0,flat(a.p,s.p)-(s.keepOut||s.radius)-.49))
      }
      this.clearances.set(key,room)
      return room
    }
    return mix(min(allowance(k-1),allowance(k),allowance(k+1)),
      min(allowance(k),allowance(k+1),allowance(k+2)),smooth(section-k))
  }
  pose(teams,t,calm=false){
    const a=this.guide
    if(!a||t<=a.time||t>=a.end)return null
    const m=teams.find(q=>q.id===a.id)
    if(!m)return null
    const age=t-a.time,c=m.route,direction=a.direction
    const life=smooth(age/.42)*smooth((a.end-t)/.86)
    if(life<.003)return null
    const turn=a.reply==null?99:t-a.reply
    const guest=this.last?.p
    const live=calm?.18:1
    // The paper figure rides a tangent and keeps a whole stride of space
    // behind the last person. Ease up to them, even during deceleration.
    const pace=calm?2.76:3.38
    let goal=a.distance+direction*(age*pace+(calm?.27:.87)*(1-exp(-age*1.6)))
    let face=0,bow=0,rise=0
    if(a.reply!=null){
      // Come back on the same winding street, pause for a little bow,
      // then return to the queue. Keep following a moving guest on foot.
      const settle=smooth((turn-.1)/a.approach)
      const leave=turn-a.approach-1.47
      const foot=nearestStep(c,a.distance,direction,guest,age)
      const nearby=foot+direction*1.58
      const depart=max(0,leave)
      const move=depart-(1-exp(-2.67*depart))/2.67
      const arc=(calm?.03:.22)*(1-exp(-turn*9))
      const visit=mix(a.at+direction*arc,nearby,settle)+direction*pace*move
      goal=visit
      face=smooth(turn/(calm?.77:.4))*(1-smooth((leave+.03)/(calm?.77:.52)))
      rise=smooth(turn/.48)*(1-smooth(leave/.59))
      bow=sin(Math.PI*smooth((turn-a.approach-.23)/.57))**2
    }
    const limit=m.distance+trailPlan(c).tail-1.39
    const distance=min(goal,limit)-max(0,.95-abs(goal-limit))**2/(4*.95)
    const point=d=>sampleLane(c,d).p,side=direction*.25
    const before=point(distance-side),after=point(distance+side)
    const offset=a.mode==='shoulder'&&face>0?rise*direction*this.shoulder(c,distance,direction):0
    const mid=point(distance)
    const span=offset?direction*min(abs(offset),max(0,flat(mid,guest)-1.13)):0
    const p=span?sampleLane(c,distance,span).p:mid
    const forward=angle(before,after)
    const gaze=face?clamp(wrap(angle(p,guest)-forward-180),-41,41):0
    const yaw=calm?forward:forward+(180+gaze)*face
    const ground=(this.city.height(...before)+2*this.city.height(...p)+this.city.height(...after))/4
    const lift=smooth(age/.63)
    const first=a.mode==='first'
    const drift=live*(sin(age*4.85+a.seed)*.086+.084*sin(age*2.71))
    const z=ground+.178+lift*(.987+drift*(1-.69*rise)+rise*((first?.168:.39)-(first?.11:.18)*bow*live))
    const clearance=guest&&abs(t-this.last.t)<.126?smooth((flat(guest,p)-.65)/.69):1
    const scale=life*(.92+.08*rise)*min(clearance,opening(teams,[...p,ground]))
    if(scale<.026)return null
    return {id:m.id,seed:a.seed,age,turn,beat:m.beat,scale,p:[...p,z],yaw,distance,face,bow}
  }
  turn(q,t,play,mode){
    const a=this.guide
    if(!a||a.reply!=null||!q||q.id!==a.id||q.scale<.32||t-a.time>4.96)return false
    const p=this.last?.p
    if(!p)return false
    const d=flat(p,q.p)
    if(d>12.6)return false
    a.reply=t
    a.mode=mode
    a.at=q.distance
    a.approach=clamp(.62+abs(d-1.58)*.18,.81,2.56)
    a.end=max(a.end,t+a.approach+3.48)
    play?.({p:q.p,team:q.id,index:4,time:t,finale:true})
    return true
  }
  // Called once for an actual step. Rendering reflections or taking a
  // photograph never causes a note, a second step or a new paper animal.
  step(teams,p,t,play,blocked=false){
    if(this.last&&t<this.last.t)this.clear()
    const prev=this.last
    this.last={t,p:[...p],blocked}
    while(this.steps.length&&t-this.steps[0].time>8.4)this.steps.shift()
    if(this.guide&&t>=this.guide.end)this.guide=null
    if(blocked||!prev||prev.blocked||t-prev.t>.27||flat(p,prev.p)>.84||abs(p[2]-prev.p[2])>.47){
      this.phrase=null;return
    }
    if(t<=prev.t||flat(p,prev.p)<.00045)return
    const last=this.steps.at(-1)
    if(last&&t-last.time<.16)return
    let best=.92,pick
    for(const q of this.near(teams,p,.93)){
      if(q.alpha<.17||q.age!==99||abs(q.p[2]-p[2])>.33)continue
      const d=flat(q.p,p)
      if(d<best){best=d;pick=q}
    }
    if(!pick)return
    const {id:team,i,distance,seed}=pick,old=this.phrase
    const gap=old?i-old.i:0,direction=sign(gap)
    const next=old&&old.team===team&&t-old.time<3.56&&abs(gap)<=2&&direction&&(!old.direction||old.direction===direction)
    const index=next?old.index+1:0
    const finale=index===2&&!this.guide
    this.phrase=index===2?null:{team,i,time:t,index,direction:next?direction:0}
    const event={team,i,p:pick.p,index,time:t,finale,direction:next?direction:0}
    this.steps.push(event)
    if(finale)this.guide={id:team,time:t,end:t+5.72,distance,seed,direction}
    play?.(event)
    return event
  }
}
