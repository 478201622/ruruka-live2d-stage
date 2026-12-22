import {add,dist,flat,smooth} from '../sim.js'
import {gate,inView,space,star,tau,wave} from './stagecraft.js'
import {clearSight} from './sight.js'
import {drawLanternRay} from './procession-ray.js'
import {rayFrame} from './procession-ray-frame.js'
import {sampleLane} from './procession-roads.js'

const {sin,cos,min,max}=Math
const colors=[[.27,1.89,2.98],[2.94,.64,1.57],[.22,2.46,1.72]]
const gleam=[2.91,1.89,.63],foam=[1.49,2.21,2.82]

// A V along the real surface. Each sample is the earlier tangent around
// the corner, so the wake curls behind the tails instead of turning with them.
function wake(g,c,a,detail,calm){
  const ink=colors[a.variant],s=a.scale,k=(calm?.43:1)*(1-.78*smooth(a.rise))
  const P=space({p:[a.p[0],a.p[1],.079],yaw:a.yaw})
  g.disk(P(),P.dir(1.83*s),P.dir(0,1.68*s),ink,.173*k)
  const n=detail?17:9
  for(const side of [-1,1]){
    let before
    for(let i=0;i<=n;i++){
      const f=i/n,d=(.02+3.81*f)*s
      const offset=side*(.72+f*1.03+.038*sin(a.distance*5+f*14))*s
      const q=sampleLane(c,a.distance-d,offset).p
      const p=[...q,.065+.009*sin(8*f)]
      if(i){
        const power=k*(1-f)*smooth(f*6)*(.36+.29*cos(22*f+5*a.time))
        if(power>.025)g.line(before,p,.022*s,ink,power)
      }
      before=p
    }
  }
}

function splash(g,c,a,detail,calm){
  const {jump:t,duration:h}=a
  if(t>h+1.57)return
  const radius=a.scale,ink=colors[a.variant]
  for(const delay of [0,h]){
    const age=t-delay
    if(age<0||age>1.48)continue
    const d=delay?a.landing:a.takeoff
    const q=sampleLane(c,d).p
    const o=[...q,.071],energy=(calm?.36:1)*(a.flip?1:.68),k=smooth((1.48-age)/.99)*energy
    wave(g,o,radius*(.37+age*(2.74-age*.66)),.028*radius,ink,.78*k,detail?42:23)
    if(!detail||calm)continue
    // Each bead starts at the point of contact, then falls back to the lake.
    for(let j=0;j<18;j++){
      const v=age-(j%4)*.044
      if(v<0)continue
      const theta=j*tau/18+1.83*a.index
      const dz=v*((2.3+1.8*(.5+.5*sin(47*j)))-4.905*v)
      if(dz<=0)continue
      const r=(.35+v*(2.51+.63*cos(12*j)))*radius
      const p=add(o,[r*cos(theta),r*sin(theta),dz*radius])
      const shine=.73*k*smooth(dz*8)
      g.glow(p,(.09+.09*radius),j%3?foam:ink,shine)
      if(j%4===0)star(g,p,.056*radius,foam,shine,theta+v*7)
    }
  }
}

function trick(g,c,a,light){
  const {jump:t,duration:h}=a
  const k=gate(t,.023,.41,h-.28,h+.153)
  if(k<.004||!a.flip||a.calm)return
  const ink=colors[a.variant]
  // Trace the bright leading edges of a somersault as two counter-wound
  // ribbons. Their course and height are both sampled in world metres.
  const steps=light?8:17
  for(const s of [-1,1]){
    let prev
    for(let i=0;i<=steps;i++){
      const f=i/steps,lag=f*.49,u=t-lag
      if(u<=0)break
      const d=a.distance-a.speed*lag
      const phi=tau*smooth((u/h-.104)/.784)*(a.index===1?-1:1)
      const q=sampleLane(c,d,1.49*s*a.scale*cos(phi))
      const z=.073+a.scale*(.67+1.49*s*sin(phi))+4.905*u*max(0,h-u)*c.scale
      const p=[...q.p,z],faint=k*(1-f)
      if(prev)g.line(p,prev,.053*(1-f)*a.scale,s<0?gleam:ink,.83*faint)
      if(i%3===0)g.glow(p,.211*a.scale,s<0?gleam:ink,.68*faint)
      prev=p
    }
  }
}

export function drawLagoon(g,frame){
  const {lagoon}=frame.street.parades
  if(!lagoon)return
  const {calm,light}=frame,eye=frame.cam.p,{mirror}=g.view
  const far=mirror?28:light?32:48
  for(const m of lagoon.teams){
    if(flat(eye,m.p)>far+8)continue
    for(const a of m.members){
      const d=dist(eye,a.p)
      if(d>=far||!inView(g.view,a.p,3.6)||d<.93*a.scale&&!mirror)continue
      if(d>16&&!clearSight(g.city,eye,a.p)&&!clearSight(g.city,eye,add(a.p,[0,0,.54])))continue
      const tier=d<11?3:d<19?2:d<28?1:0
      drawLanternRay(g,{...a,tier,calm,light})
      if(mirror||tier===0)continue
      const detail=tier>1&&!light
      if(d<23)wake(g,m.route,a,detail,calm)
      splash(g,m.route,a,detail,calm)
      if(!calm)trick(g,m.route,a,light)
      g.flush(2)
    }
  }
}

export function rayTargets(m,calm,hit){
  for(const a of m.members){
    const {at,scale}=rayFrame({...a,calm},false)
    hit(at(0,.23,0),.712*scale,a.index)
    hit(at(0,-.428,0),.55*scale,a.index)
    for(const sign of [-1,1]){
      hit(at(.84*sign,.062,0),.581*scale,a.index)
      hit(at(1.39*sign,-.09,0),.47*scale,a.index)
    }
  }
}
