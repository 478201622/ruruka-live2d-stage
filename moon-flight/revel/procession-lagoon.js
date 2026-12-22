// Open reaches of the bay seen from the footbridges. These routes never
// move a visitor onto the water. Ripples, reflections and taps sample the
// same metres along the course, even while an arch is being drawn.
import {add,angle,clamp,coords,flat,tilt,wrap,smooth} from '../sim.js'
import {lane,sampleLane} from './procession-roads.js'
import {freeCell} from '../grounds.js'
import {spectators} from './crowd-paths.js'
import {clearSight} from './sight.js'

const {max,min,sin,cos,floor,abs,PI}=Math
const water=[
  ['lagoon','月读川床 · 镜水南池',.83,2.16,0,[
    [51.66,-36.77,3.56],[51.54,-26.61,3.73],[54.33,-22.56,3.39],
    [61.11,-23.84,3.97],[71.43,-22.08,3.68],[77.46,-23.31,2.98],
    [76.29,-26.14,2.07],[70.39,-26.14,2.56],[70.72,-35.74,3.64],
    [65.09,-38.66,3.73],[58.78,-41.48,3.39],[53.55,-42.08,2.71]
  ]],
  ['petal','霞樱汀 · 水月阁外',.89,2.38,22,[
    [93.62,-22.99,3.14],[93.21,-6.01,3.34],[88.53,-2.18,2.6],[90.62,3.37,3.58],
    [91.43,18.41,4.6],[85.61,23.51,3.42],[89.68,25.61,2.2],
    [95.82,21.34,4.2],[97.87,3.4,4.81],[98.76,-18.55,3.51],[98.17,-23.52,2.65]
  ]],
  ['pool','花汀 · 风月间',.72,1.58,8,[
    [67.04,-1.55,2.42],[67.32,4.21,2.5],[72.46,4.33,2.64],
    [72.84,.52,1.88],[78.68,-.17,1.97],[78.53,-3.27,1.88],[73.57,-2.46,3.1]
  ]],
  ['cove','西汀 · 流灯浅湖',.83,1.87,19,[
    [-29.55,-55.78,4.1],[-23.7,-45.32,4.18],[-12.64,-48.93,4.29],
    [-20.83,-61.74,5.11],[-22.02,-70.05,2.3],[-25.09,-69.87,2.15],[-26.31,-60.42,4.19]
  ]]
]
export const waterLanes=water.map(([id,area,scale,speed,start,path],idx)=>{
  const L=lane(path)
  return {...L,id:'rays-'+id,east:id!=='cove',area,scale,speed,start,idx,
    period:L.length/speed,phrase:10.33+idx*1.33}
})

// Keep a jump already in flight when the second tap lands. There is a
// short breath between the two arcs. Each follower uses its own interval.
function event(c,t,index,call){
  const row=call?.jumps[index]
  if(row){
    for(let i=row.length-1;i>=0;i--){
      const e=row[i]
      if(t>=e.start&&t<e.start+e.duration+.85)return e
    }
    if(t<call.time+6.37)return null
  }
  const at=1.42+c.idx*1.84+.29*index
  const start=at+floor((t-at)/c.phrase)*c.phrase
  if(call&&start<call.time+6.37)return null
  return {start,duration:1.13,twist:false}
}

const tints=['#95f4ff','#ffbbdb','#97f9d6']
// The floating lanterns coast for the reply. Integrate smoothstep once
// to keep both the speed and position continuous on repeated taps.
function drift(t,call){
  if(!call)return {delay:0,slow:0}
  const age=max(0,t-call.time),enter=.47,hold=call.combo?3.51:2.01,exit=1.35
  const u=min(1,age/enter),v=clamp((age-hold)/exit,0,1)
  const area=x=>x*x*x*(1-.5*x)
  const delay=call.delay+enter*(u*call.slow+area(u)*(1-call.slow))+
    max(0,min(age,hold)-enter)+exit*(v-area(v))
  return {delay,slow:call.slow+(1-call.slow)*smooth(u)-smooth(v)}
}
function course(c,t,call){
  return (t-.68*drift(t,call).delay)*c.speed+c.start
}
export function sampleRays(c,t,calm=false,call){
  const base=course(c,t,call),k=calm?.24:1
  const speed=c.speed*(1-.68*drift(t,call).slow)
  const members=[0,1,2].map(index=>{
    const offset=([0,-4.26,-7.61][index])*c.scale
    const distance=base+offset
    const {p,yaw}=sampleLane(c,distance)
    const seed=17*c.idx+index*13
    const phase=t*2.16+seed,beat=t*1.67
    const scale=c.scale*[1,.693,.604][index]
    const e=event(c,t,index,call)
    const u=e?t-e.start:99,flight=e?.duration||1,arc=clamp(u/flight,0,1)
    const lift=4.905*max(0,u*(flight-u))*k
    const turn=wrap(sampleLane(c,distance+.61).yaw-sampleLane(c,distance-.61).yaw)
    const twist=e?.twist&&!calm?360*smooth((arc-.104)/.784)*(index===1?-1:1):0
    const bank=clamp(turn*.49,-17,17)
    const roll=k*(bank+4.9*cos(phase*.693))+twist
    const pitch=k*(3.24*cos(phase)+24*sin(2*PI*arc))
    const height=.071+scale*(.666+.095*sin(phase)*k)+lift*c.scale
    const age=call?max(0,t-call.time):99
    return {id:c.id,water:true,p:[...p,height],yaw,pitch,roll,scale,seed,index,variant:(c.idx+index)%3,
      distance,speed,time:t,beat,age,combo:!!call?.combo&&age<5.68,calm,
      jump:u,duration:flight,takeoff:(e?.position??course(c,t-u,call))+offset,
      landing:course(c,t-u+flight,call)+offset,flip:!!e?.twist,stop:sin(PI*arc),rise:lift}
  })
  const a=members[0],p=a.p
  return {id:c.id,name:'星纹鳐灯',kind:'rays',group:'rays',place:c.area,verb:'唤鳐灯',
    p,yaw:a.yaw,height:.47,tone:tints[c.idx%3],aim:p,route:c,members,time:t,
    age:a.age,combo:a.combo,beat:a.beat,distance:base,speed,stop:a.stop}
}
export class Lagoon{
  constructor(city){this.city=city;this.clear()}
  clear(){this.teams=[];this.calls=new Map();this.time=-1}
  update(t,calm=false){
    if(t===this.time&&this.calm===calm)return
    this.time=t;this.calm=calm
    this.teams=waterLanes.map(c=>sampleRays(c,t,calm,this.calls.get(c.id)))
  }
  call(m,index=0){
    const c=m.route,t=this.time,last=this.calls.get(m.id),combo=!!last&&t-last.time<2.3
    const jumps=m.members.map(a=>{
      const prev=event(c,t,a.index,last),out=[]
      let start=t+.13+.237*((a.index-index+3)%3)
      if(prev&&t>=prev.start&&t<prev.start+prev.duration){
        out.push({...prev,position:prev.position??course(c,prev.start,last)})
        start=max(start,prev.start+prev.duration+.19)
      }
      out.push({start,duration:combo?1.59:1.22,twist:combo})
      return out
    })
    const q={time:t,jumps,combo,...drift(t,last)}
    this.calls.set(m.id,q)
    return q
  }
  listen(p,dt,play,quiet=false){
    if(!(dt>0&&dt<.22))return
    for(const m of this.teams){
      if(flat(m.p,p)>25||quiet&&m.age>5.6)continue
      for(const a of m.members){
        const t=a.jump,d=flat(p,a.p),drop=t-a.duration
        if(d>17.5||abs(p[2]-a.p[2])>6.4||t>2.6)continue
        const cross=mark=>t>=mark&&t-dt<mark
        const splash=drop>=0&&drop<dt
        const note=cross(.39*a.duration)
        if(!splash&&!note)continue
        if(!clearSight(this.city,add(p,[0,0,1.56]),a.p))continue
        const gain=smooth((17.5-d)/12)*(a.age<5.68?.7:.31)
        if(note)play('starlit',a.index*2+1,a,gain)
        if(splash)play('water',0,a,gain*.83)
      }
    }
  }
  near(p,r=13){
    const eye=add(p,[0,0,1.57])
    let best=null
    for(const m of this.teams){
      if(p[2]>5||flat(m.p,p)>r+8)continue
      for(const a of m.members){
        const d=flat(p,a.p)
        if(d>=r||!clearSight(this.city,eye,a.p))continue
        best=m;r=d
      }
    }
    return best
  }
}

// The photo guide opens on an ordinary walkable terrace, facing the water.
// Include the leading edge of the next bend when checking the balustrade.
export function fromShore(city,c,stands=[]){
  const team=sampleRays(c,0),p=team.p
  const focus=sampleRays(c,.65).p,marks=[.16,.67,1.13,1.69,2.31,3.25].map(t=>sampleRays(c,t).p)
  let best=null,score=-Infinity
  for(let i=0;i<120;i++)for(let r=4.7;r<12.73;r+=.28){
    const seat=coords(p,team.yaw+3*i,r).slice(0,2)
    if(!freeCell(city,...seat))continue
    const z=city.height(...seat)
    if(z>2.64||z<.015||!c.east&&flat(seat,[-16,-42])<12.46)continue
    const eye=[...seat,z+1.57]
    if(!city.airFree(...eye)||!clearSight(city,eye,p))continue
    if(stands.some(s=>flat(s.p,seat)<1.27)||spectators.some(a=>flat(a.p,seat)<1.44))continue
    let rank=2.1-.39*abs(r-7.57)-abs(abs(wrap(3*i))-56)*.042
    if(stands.some(s=>flat(s.p,seat)<5.4))rank-=3.75
    for(const a of team.members){
      if(clearSight(city,eye,a.p))rank+=1.7
      if(clearSight(city,eye,add(a.p,[0,0,-.33])))rank+=.42
    }
    const yaw=angle(seat,focus)
    for(const q of marks){
      const dir=angle(eye,q)
      if(clearSight(city,eye,q)&&flat(q,seat)>3.2&&abs(wrap(dir-yaw))<32)rank+=1.34
      for(const x of [-1.25,-.61,0,.61,1.25]){
        if(!clearSight(city,eye,coords(q,dir,0,x,.12)))rank-=abs(x)<1?6.61:1.09
      }
      if(!c.east){
        for(let a=0;a<1;a+=.11){
          if(flat([seat[0]+a*(q[0]-seat[0]),seat[1]+a*(q[1]-seat[1])],[-16,-42])<5.22)rank-=1.09
        }
      }
    }
    if(rank<=score)continue
    score=rank
    best={seat,p:focus,place:c.area,kind:'rays',yaw,pitch:-tilt(eye,add(focus,[0,0,.42]))}
  }
  return best
}
