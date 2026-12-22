import {add,dist,flat,unit,smooth} from '../sim.js'
import {sampleLane} from './procession-roads.js'
import {inView,space,tau,star,Z,sea,ice,milk,gold,sakura,lilac} from './stagecraft.js'
import {drawGuide} from './procession-guides.js'
import {drawPrint} from './procession-prints.js'
import {clearSight} from './sight.js'

const {max,min,sqrt,sin,cos}=Math
const tint={crane:sakura,ruby:[2.78,.25,.146],peacock:sea,ivory:ice,tide:gold,reed:ice,moth:lilac,hare:[2.7,1.2,.72]}

// Give a small folded figure a forgiving touch target without turning the
// paving into buttons. A normal tap on an empty tile still walks there.
export function guideTap(city,v,q,u,y,near=Infinity){
  if(!q||q.scale<.32||q.turn!==99||q.age>4.96)return 0
  const dx=(2*u-1)*v.invl[0],dy=(1-2*y)*v.invl[1]
  const ray=unit(v.F.map((a,i)=>a+v.R[i]*dx+v.U[i]*dy))
  const p=q.p,d=dist(v.eye,p)
  if(d<.45||d>12.4)return 0
  const depth=p.reduce((s,x,i)=>s+(x-v.eye[i])*ray[i],0)
  const r=.376*q.scale+.105+d*.009
  const k=depth*depth+r*r-d*d
  if(depth<0||k<0||depth-sqrt(k)>near||!clearSight(city,v.eye,p))return 0
  return max(.02,depth-sqrt(k))
}

// An answering pulse reaches the next two pieces of paper just before a
// walker does. This is also visible in first person, above the near plane.
function warm(q,steps){
  for(let i=steps.length-1;i>=0;i--){
    const a=steps[i],age=q.time-a.time
    if(age>1.51)return
    if(q.id!==a.team)continue
    const ahead=(q.i-a.i)*(a.direction||1)
    if(ahead<1||ahead>2)continue
    const t=age-.13*ahead
    if(t<0||t>=.85)return
    q.age=t*1.48
    return
  }
}

// Two tiny fireflies peek past the sides of the traveller's silhouette.
function fringeLights(g,q,calm,low){
  const W=space(q),t=calm?0:q.time*3.19+q.seed
  const ink=tint[q.id],warm=q.age<1.14?smooth((1.14-q.age)/.74):0
  for(const s of [-1,1]){
    const x=s*.467,h=.015+warm*(calm?.012:.104)
    const k=q.alpha*(.23+.057*sin(t*s)+warm*.31)
    const p=W(x,.031,h)
    g.glow(p,.18+warm*.06,ink,k)
    if(!low){
      const A=W.dir(.011),B=W.dir(0,.065)
      star(g,p,1,milk,k*1.78,0,.32,4,[A,B])
    }
  }
}

function embers(g,q,low){
  const ink=tint[q.id],a=q.age,n=low?4:8
  const W=space(q)
  for(let i=0;i<n;i++){
    const t=a-i*.052
    if(t<=0||t>1.09)continue
    const b=q.seed*2.6+i*2.4+.82*t
    const r=.15+t*.207
    const p=W(sin(b)*r,cos(b)*r+t*.16,t*(1.43+.25*cos(i*2.5)-.92*t))
    const k=smooth(t/.14)*smooth((1.08-t)/.51)
    g.glow(p,.123,ink,k*.46)
    star(g,p,.036,i%2?milk:gold,k*.91,b)
  }
}

// The ribbons are sampled along the actual curve. Joining two positions by
// a long chord would run through shop walls on narrow switchbacks.
function fringe(g,a,q,m,low){
  if(!m||q.face>.975)return
  const n=low?7:16,ink=tint[q.id]
  const count=low?1:2
  for(let s=0;s<count;s++){
    let last=null
    for(let i=0;i<=n;i++){
      const u=i/n,d=q.distance-a.direction*u*min(2.21,q.age*2.73)
      const k=q.scale*(1-u)*(1-q.face)
      const phi=q.age*5.7-u*6.9+s*Math.PI
      const sample=sampleLane(m.route,d,sin(phi)*(.087+u*.078))
      const z=g.city.height(...sample.p)
      const h=.053+max(.052,q.p[2]-z-.136)*(1-.39*u)+.067*cos(phi)
      const p=[...sample.p,z+h]
      if(last)g.line(last,p,.005+.008*k,s?gold:ink,.61*k)
      if(!(i%3))g.glow(p,.105,s?gold:ink,.37*k)
      last=p
    }
  }
}
function sparks(g,q,calm,low){
  const t=q.turn
  if(t>=1.43||t<0)return
  const ink=tint[q.id],n=low?9:17,live=calm?.36:1
  const alpha=smooth(t/.16)*smooth((1.43-t)/.53)*q.scale
  for(let i=0;i<n;i++){
    const a=tau*i/n+live*t*.9,r=(.28+.38*smooth(t/.8))*live
    const h=.12*cos(i*1.43)+live*t*(1.2-1.16*t)
    const p=[q.p[0]+r*cos(a),q.p[1]+r*sin(a),q.p[2]+h]
    const color=i%3?ink:gold
    star(g,p,.048,color,alpha,t*1.88+a)
    g.glow(p,.128,color,alpha*.6)
  }
}

export function drawTrail(g,frame){
  if(!frame.walk||frame.watch||frame.follow)return
  const parade=frame.street?.parades,trail=parade?.trail
  if(!trail)return
  const {guide:q,calm,light}=frame,mirror=g.view.mirror
  if(q&&inView(g.view,q.p,.83)){
    const lights=[]
    const pen={view:g.view,tri:(...p)=>g.tri(...p),quad:(...p)=>g.quad(...p),glow:(...p)=>lights.push(p)}
    drawGuide(pen,q,calm,light)
    g.flush(0)
    if(!mirror){
      for(const p of lights)g.glow(...p)
      g.glow(add(q.p,Z,-.056),.37*q.scale,tint[q.id],.197*q.scale)
      if(!calm)fringe(g,trail.guide,q,parade.teams.find(m=>m.id===q.id),light)
      sparks(g,q,calm,light)
      g.flush(2)
    }
  }
  if(mirror)return
  const eye=frame.cam.p,maxDistance=light?12.4:18.6
  let drawn=false
  for(const q of trail.near(parade.teams,eye,maxDistance)){
    if(!inView(g.view,q.p,.58))continue
    const mark={...q}
    const d=flat(eye,mark.p),low=light||d>9.3
    mark.alpha*=smooth((maxDistance-d)/4.6)*(calm?.63:1)
    if(mark.alpha<.027)continue
    const fresh=mark.age<1.12
    if(!fresh)warm(mark,trail.steps)
    drawPrint(g,mark,calm,low)
    if(d<12)fringeLights(g,mark,calm,low)
    if(fresh&&!calm)embers(g,mark,light)
    drawn=true
  }
  if(drawn)g.flush(2)
}
