import {add,blend,dist,flat,smooth,rad} from '../sim.js'
import {Z,tau,milk,gold,sakura,ice,sea,lilac,star,gate} from './stagecraft.js'
import {relayPalm} from './crowd-people.js'

const {min,max,sin,cos,abs,ceil}=Math
const red=[2.84,.159,.076],lemon=[3.21,2.01,.27]
const colours={crane:sakura,ruby:red,ivory:ice,tide:gold,peacock:sea,reed:ice,moth:lilac,hare:ice}

// A short, gravity-curved hop between the two outstretched hands. A cart,
// the lion's mask or a low lintel interrupts the thread, never the reply.
export function arch(a,b,t,h){
  return add(blend(a,b,t),Z,4*t*(1-t)*h)
}
export function safeThrow(city,a,b,actors){
  const d=flat(a,b)
  if(d<.45||d>5.83||abs(a[2]-b[2])>.87)return 0
  const lift=min(1.27,.33+d*.189),count=ceil((d+lift*2)*11)
  for(let i=0;i<=count;i++){
    const p=arch(a,b,i/count,lift)
    if(city.solid?.(...p))return 0
    for(const m of actors){
      if(p[2]>m.p[2]+m.height+.1)continue
      if(abs(p[0]-m.p[0])<m.radius+.08&&flat(p,m.p)<m.radius+.08)return 0
    }
  }
  return lift
}

// The folded paper has a solid ridge and two differently coloured sides.
// A second, smaller tier on the open chrysanthemum turns against the first.
function rosette(g,v,o,r,live,low){
  const q=v.relay,a=colours[q.team],phi=v.yaw*rad+.3*sin(v.seed)
  const side=[cos(phi),-sin(phi),0],face=[sin(phi),cos(phi),0]
  const petals=q.group==='float'?8:q.group==='lion'?6:q.group==='lamps'?5:7
  const n=low?1:2
  for(let j=0;j<n;j++){
    const len=r*(j?.59:1),s=j?-1:1
    const spin=v.seed+live*s*(q.age*(q.group==='band'?5.7:2.32)-.4)
    const at=(d,x,h)=>add(add(add(o,side,len*x*cos(d)),Z,len*x*sin(d)),face,len*h)
    for(let k=0;k<petals;k++){
      const t=spin+k*tau/petals,half=(j?.53:.46)*tau/petals
      const base=at(t,.08,j*.17),tip=at(t,1,j*.31)
      const ridge=at(t,.68,.34+j*.22),lo=at(t-half,.63,.09+j*.19),hi=at(t+half,.63,.04+j*.21)
      const tint=j?gold:a
      g.tri(base,ridge,lo,tint)
      g.tri(base,hi,ridge,blend(tint,milk,.32))
      g.tri(lo,ridge,tip,blend(tint,milk,.44))
      g.tri(ridge,hi,tip,j?milk:tint)
    }
  }
}

function flare(g,v,p,live,low){
  const {age,team,manual,finale}=v.relay
  const tint=colours[team],u=max(0,age)
  const lit=gate(age,-.19,.01,.23,.58),hot=gate(age,-.04,.12,.43,1.01)
  const pop=manual?1.22:1
  if(lit>.002){
    g.glow(p,.52*pop,tint,lit*.39)
    g.glow(p,.222,milk,lit*.87)
    star(g,p,.088*pop,lemon,lit*.89,u*live*2)
  }
  if(hot<.003)return
  const count=low?6:14
  // Lift from the wrist, then let the little embers fall at different rates.
  for(let i=0;i<count;i++){
    const t=u-.073*(i%4)
    if(t<=0||t>=.81)continue
    const k=sin(i*42.11+v.seed),a=tau*i/count+.278*live*t
    const vel=(.46+.14*k)*live*pop
    const trail=s=>[p[0]+cos(a)*vel*s,p[1]+sin(a)*vel*s,
      p[2]+s*(1.05+.51*cos(i*7.72))*live+(.19-1.9*s)*s*live]
    const f=smooth(t/.13)*smooth((.81-t)/.35)*hot
    const b=trail(t),color=i%2?tint:gold
    g.line(trail(max(0,t-.068)),b,.008,color,f*.76)
    g.glow(b,.119,color,.49*f)
  }
  if(!finale&&live>.8&&hot>.14)g.glow(p,.292,tint,hot*.17)
}

function flight(g,a,b,actors,low){
  const {age,team}=a.v.relay
  const span=a.v.relay.when-b.v.relay.when
  if(age<.145||span>=-.25||span<-.86||age>-span+.17)return
  const h=safeThrow(g.city,a.p,b.p,actors)
  if(!h)return
  const d=-span-.145,r=(age-.145)/d
  const points=low?7:14,tint=colours[team]
  let last
  for(let i=0;i<=points;i++){
    const u=r-i*.54/points
    if(u<0||u>1)continue
    const p=arch(a.p,b.p,u,h),w=(1-i/(points+1))*smooth(u/.09)
    if(last)g.line(last,p,.008+.012*w,tint,.72*w)
    g.glow(p,i?.119:.274,i%3?tint:lemon,.64*w)
    if(i===0)star(g,p,.066,milk,w,u*3.1)
    last=p
  }
}

// On the return beat a second shell opens into a small heart above the
// person you greeted. The dots lift in depth, then drift down in the breeze.
function heart(g,v,low,calm){
  const {age}=v.relay
  if(age<.12)return
  const u=smooth((age-.12)/.53),k=gate(age,.12,.43,.88,1.44)
  if(k<.003)return
  const {R}=g.view,h=calm?.68:1
  const full=calm?1:u
  const up=calm?1.93:1.63+.71*full-.34*max(0,age-.66)**2
  const o=add(v.p,Z,up*v.scale)
  const r=.47*h*full*v.scale,n=low?18:34
  let last
  for(let i=0;i<=n;i++){
    const a=tau*i/n,x=sin(a)**3,y=(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))/16
    const q=add(add(o,R,r*x),Z,r*y)
    const j=.081*r*sin(3*a+age*h)
    q[0]+=j*R[1];q[1]-=j*R[0]
    if(last)g.line(last,q,.012,milk,.77*k)
    if(i){
      g.glow(q,.143,i%3?sakura:gold,k*.55)
      if(i%3===0)star(g,q,.037,lemon,k,a)
    }
    last=q
  }
  g.glow(o,r*1.4,sakura,k*.17)
}

export function drawSparks(g,people,frame,t){
  const {calm,light}=frame,mirror=g.view.mirror,live=calm?.24:1
  const sparks=[]
  for(const v of people){
    const q=v.relay
    if(!q||v.d>23)continue
    const p=add(relayPalm(v,t,calm),Z,.103*v.scale)
    const low=mirror||calm||light||v.d>12.4
    const f=gate(q.age,-.207,.003,.257,.594)
    if(f>.014)rosette(g,v,p,(q.manual?.208:.172)*v.scale*f,live,low)
    sparks.push({v,p,low})
  }
  if(!sparks.length)return
  g.flush(0)
  if(mirror)return
  for(const a of sparks){
    const {v,p,low}=a,q=v.relay
    flare(g,v,p,live,low)
    if(!calm&&q.next&&q.next!==v.id){
      const b=sparks.find(s=>s.v.id===q.next&&s.v.relay.index===q.index+1)
      if(b){
        const m=frame.street.parades.teams.find(s=>s.id===q.team)
        if(m)flight(g,a,b,m.members,low)
      }
    }
    if(q.finale)heart(g,v,low,calm)
  }
  g.flush(2)
}
