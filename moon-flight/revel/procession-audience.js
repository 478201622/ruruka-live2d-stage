import {angle,coords,clamp,flat,mix,wrap,smooth} from '../sim.js'
import {festivalWalkers} from './procession-neighbours.js'
import {routePose,spectators} from './crowd-paths.js'
import {sampleLane} from './procession-roads.js'
import {byDoorstep,doorstepPaths} from './procession-curb.js'
import {clearSight} from './sight.js'

const {sin,cos,hypot,abs,max,min,sqrt}=Math
const near=(a,b,r)=>abs(a[0]-b[0])<r&&abs(a[1]-b[1])<r&&flat(a,b)<r
const toward=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k)]
const turnTo=(a,b,k)=>wrap(a+wrap(b-a)*k)
const eye=(city,p)=>[...p,city.height(...p)+1.49]
function distance(p,m){
  let d=Infinity
  for(const q of m.members)d=min(d,flat(q.p,p))
  return d
}
// The curb is measured from the entire upcoming bend, including the last
// drummer. Avoid crossing to the other side just as the lead lantern arrives.
function road(m){
 if(m.road)return m.road
 const row=[]
 const small=m.group==='trio'
 // On the short bridge loops the trio can double back before a spectator
 // has started walking again. Include the return lane in the clearance.
 for(let i=small?-9:-28;i<=(small?29:41);i+=small?.27:.48)row.push(sampleLane(m.route,m.distance+i))
 return m.road=row
}
function margin(p,row){
  let d=Infinity
  for(const s of row)d=min(d,hypot(p[0]-s.p[0],p[1]-s.p[1]))
  return d
}
function spaceFor(city,p,w,h){
 const z=city.height(...p)
 if(abs(z-h)>.39||city.cell(...p)>>10<9)return false
 for(const height of [.29,.51,.73,.94,1.1,1.3,1.49,1.69])if(!city.airFree(p[0],p[1],z+height))return false
 if(w.prop==='shade')for(let i=0;i<8;i++){
   const a=i*Math.PI/4
   if(!city.airFree(p[0]+.58*cos(a),p[1]+.58*sin(a),z+1.85))return false
 }
 return true
}
function chooseCurb(city,stands,w,base,m,seats){
 const row=road(m),q=base.p,h=city.height(...q)
 let closest,dist=Infinity
 for(const s of row)if(flat(s.p,q)<dist){dist=flat(s.p,q);closest=s}
 const center=[...closest.p,0],a=closest.yaw
 const away=coords(center,a,0,1)
 const offset=(away[0]-center[0])*(q[0]-center[0])+(away[1]-center[1])*(q[1]-center[1])
 const side=abs(offset)>.12?Math.sign(offset):w.mate?-Math.sign(w.mate):w.seed%2?1:-1
 const free=m.group==='float'?2.03:m.group==='lion'?1.41:m.group==='trio'?.98:1.17
 const room=free+(w.prop==='shade'?.31:0),gap=w.prop==='shade'?.97:.72
 const paths=doorstepPaths(q)
 const allowed=p=>!byDoorstep(p,paths,gap)&&spaceFor(city,p,w,h)&&city.line(q,p)&&
   !seats.some(s=>near(p,s,gap))&&!spectators.some(s=>near(p,s.p,.81))&&
   !stands.some(s=>!s.floor&&near(p,s.p,s.radius+.46))
 if(dist>=room&&allowed(q))return q
 // First prefer a safe shoulder close to the walker. A narrow one-way lane
 // may have only a recessed doorway, so consider both directions along it.
 let best=null,score=-Infinity
 function consider(p){
   const d=flat(p,q)
   if(d>3.34)return
   const space=margin(p,row)
   const value=2.8*min(space,room+.05)-d
   if(value<=score||!allowed(p))return
   score=value;best=p
 }
 consider(q)
 for(const sign of [side,-side]){
   for(const extra of [.11,.83,-.21,-.45]){
     for(const along of [0,-.83,.83,-1.68,1.68]){
       const p=coords(center,a,along,sign*(room+extra)).slice(0,2)
       consider(p)
     }
     if(best&&margin(best,row)>=room-.06)break
   }
   if(best&&margin(best,row)>=room-.06)break
 }
 // A recessed doorway can lie beyond the edge of the normal shoulder.
 if(!best||margin(best,row)<room-.33){
   for(const r of [.72,1.02,1.44,1.91,2.47,3.13]){
     for(let j=0;j<16;j++)consider([q[0]+r*cos(j*Math.PI/8),q[1]+r*sin(j*Math.PI/8)])
     if(best&&margin(best,row)>=room-.08)break
   }
 }
 return best||q
}
// The straight lines from two seats to the pavement can cross as friends
// head home. Keep the shoulder on the side of their chosen viewing spot and
// let the one with a longer walk make most of the detour.
function separateFriends(city,places){
  const seen=[]
  for(const [w,a] of places){
    for(const [other,b] of seen){
      const p=a.pose.p,q=b.pose.p
      if(!near(p,q,1.02))continue
      const d=flat(p,q),gap=.64
      if(d>=gap)continue
      const seats=flat(a.goal,b.goal)
      if(seats<.1)continue
      const axis=[(a.goal[0]-b.goal[0])/seats,(a.goal[1]-b.goal[1])/seats]
      const x=p[0]-q[0],y=p[1]-q[1],along=x*axis[0]+y*axis[1]
      const detour=sqrt(max(0,gap*gap-d*d+along*along))-along
      const width=min(.62,detour,(gap-d)*2.36),u=a.room/(a.room+b.room||1)
      function tryStep(out,who,v){
        const next=[out[0]+axis[0]*v,out[1]+axis[1]*v]
        if(!spaceFor(city,next,who,city.height(...out))||!city.line(out,next))return false
        out[0]=next[0];out[1]=next[1]
        return true
      }
      const right=tryStep(p,w,width*u)
      if(!tryStep(q,other,right?width*(u-1):-width)&&right)tryStep(p,w,width*(1-u))
    }
    seen.push([w,a])
  }
}
// Local clocks accrue the time spent watching. On departure a visitor walks
// back to where they stepped out and resumes, without snapping ahead to make up time.
export class ParadeAudience{
 constructor(city,stands){
   this.city=city;this.stands=stands
   this.clear()
 }
 clear(){this.delays=new Map();this.departures=new Map();this.places=new Map();this.last=-1;this.checkAt=0}
 pose(w,t){
   return this.places.get(w)?.pose||routePose(w,t-(this.delays.get(w)||0))
 }
 update(teams,time,player){
   if(time===this.last||!player)return
   const jump=this.last<0||time<this.last||time-this.last>.68
   if(jump)this.clear()
   this.last=time
   const scan=time>=this.checkAt
   if(scan)this.checkAt=time+.145
   if(scan){
     const local=teams.filter(m=>near(m.p,player,58))
     const seats=[...this.places.values()].map(q=>q.goal)
     if(local.length)for(const w of festivalWalkers){
       if(this.places.has(w)||!near(player,w.center,46+w.radius))continue
       const base=this.pose(w,time),departed=this.departures.get(w)
       let show,range=8.75+(w.seed%13)*.264
       for(const m of local){
         if(!near(m.p,base.p,range+6))continue
         const d=distance(base.p,m)
         if(m.group==='trio'&&d>5.17+(w.seed%7)*.24)continue
         if(d>=range||d>6&&departed?.id===m.id&&time<departed.until)continue
         const head=eye(this.city,base.p)
         if(abs(head[2]-m.p[2]-1.49)>1.19||!clearSight(this.city,head,m.aim))continue
         range=d;show=m
       }
       if(!show)continue
       const goal=chooseCurb(this.city,this.stands,w,base,show,seats)
       const travel=flat(goal,base.p),duration=max(.53,travel*1.1+.21)
       const since=jump&&(time===0||time>.68)?time-duration:time
       this.places.set(w,{start:time,since,base,goal,travel,duration,seen:time,show:show.id})
       seats.push(goal)
     }
   }
   for(const [w,a] of this.places){
     const m=teams.find(m=>m.id===a.show)
     if(!m){this.places.delete(w);continue}
     const {base,goal,travel,duration}=a
     const arrive=time-a.since
     if(scan&&!a.back){
       if(distance(base.p,m)<3.48+travel*1.39||
          distance(goal,m)<(m.group==='trio'?5.3:8.6)+(w.seed%7)*.36&&clearSight(this.city,eye(this.city,goal),m.aim))a.seen=time
       if(time-a.seen>1.03+(w.seed%5)*.171&&arrive>duration+.61)a.back=time
     }
     const leaving=a.back!=null,u=leaving?(time-a.back)/duration:arrive/duration
     if(leaving&&u>=1&&(!a.pose||flat(a.pose.p,base.p)<max(.012,1.71*(time-a.time)))){
       this.delays.set(w,(this.delays.get(w)||0)+time-a.start)
       this.departures.set(w,{id:m.id,until:time+4.5})
       this.places.delete(w);continue
     }
     const amount=leaving?1-smooth(u):smooth(u)
     const p=toward(base.p,goal,amount),face=angle(p,m.p)
     const move=u<1?min(1,6*u*(1-u)*travel/duration):0
     const look=smooth(arrive/.66)*(leaving?1-smooth(u):1)
     const speed=max(move,base.amount*(leaving?smooth((u-.45)/.55):1-smooth(arrive/.45)))
     const chase=leaving?angle(goal,base.p):angle(base.p,goal)
     let yaw=turnTo(base.yaw,face,look*.84)
     if(travel>.28&&move>.001)yaw=turnTo(yaw,chase,move*.84)
     if(a.pose)yaw=turnTo(a.pose.yaw,yaw,min(1,12*(time-a.time)))
     const cue=smooth((m.age-.05)*3)*smooth((4.12-m.age)/1.38)
     const beat=(.5+.5*cos((m.beat-.18-.047*(w.seed%6))*Math.PI*(w.seed%3?1:2)))**2
     const energy=max(m.stop,cue)
     const cheer=look*(1-speed*.75)*(.11+.28*beat+energy*(.36+.24*beat))
     const tilt=clamp(Math.atan2(m.aim[2]-this.city.height(...p)-1.4,max(.3,flat(m.p,p))),-.3,.52)
     a.previous=a.pose?.p
     a.stride=(time-a.time)*1.83
     a.time=time
     a.room=.04+amount*(1-amount)*travel*4+.07*look
     a.pose={...base,p,yaw,amount:speed,distance:base.distance+(leaving?2-amount:amount)*travel,
       watching:m.id,weight:look,look:clamp(wrap(face-yaw),-59,59)*look,gaze:tilt*look,cheer}
   }
   separateFriends(this.city,this.places)
   for(const a of this.places.values())if(a.previous){
     const step=flat(a.previous,a.pose.p)
     if(step>a.stride)a.pose.p=toward(a.previous,a.pose.p,a.stride/step)
   }
 }
}
