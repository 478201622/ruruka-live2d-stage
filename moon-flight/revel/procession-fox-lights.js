import {add,blend,smooth,dist} from '../sim.js'
import {Z,star,tau,space,gate,gold,milk} from './stagecraft.js'
import {fireAt} from './procession-foxfire.js'
import {foxPose} from './procession-fox-motion.js'

const {max,sin,cos,PI}=Math
export const foxTints=[[3.58,.42,.126],[.18,1.83,3.47],[2.11,.63,3.63]]
const wick=[2.7,2.28,1.38]

export function cityTeam(m,calm){
  const poses=m.members.map(a=>foxPose({...a,calm}))
  const tips=poses.map((p,i)=>space(m.members[i])(...p.tip))
  return {poses,tips}
}
// Little flames lean alternately towards the next footprint.
export function drawStepWisp(g,W,side,ink,k){
  const at=(x,y)=>W((x+.09)*side,y,.004)
  const left=at(-.087,-.028),bottom=at(0,-.125),right=at(.084,-.023)
  const tip=at(.054,.153),knot=at(-.044,.072),edge=at(.078,.068)
  g.tri(bottom,left,right,ink,.64*k)
  g.tri(left,knot,right,ink,.76*k)
  g.tri(knot,right,edge,ink,.46*k)
  g.tri(tip,knot,edge,ink,.37*k)
  g.tri(at(-.04,-.044),at(.055,-.03),at(.029,.07),milk,.76*k)
  g.tri(bottom,at(-.04,-.044),at(.055,-.03),gold,.67*k)
}

// A curled paper flame on the moving pin. The bright inner core is a
// smaller cone rising through the centre of the outer faceted shell.
function flame(g,q,colour,low,live){
  const o=q.p,phase=q.t*live,k=q.k*(1-q.pop)
  if(k<.01)return
  const w=.117*(.86+.14*sin(phase*17))*k
  const at=(u,r,z)=>[o[0]+w*(r*cos(u)+.41*z*z*sin(phase*6.6)),o[1]+w*(r*sin(u)+.39*z*cos(phase*6)),o[2]+w*z]
  const n=low?5:9
  for(let i=0;i<n;i++){
    const a=tau*i/n+phase*3,b=a+tau/n
    const tip=at(a+.66,.18,2.38+.57*sin(a*3+phase*19))
    const l=at(a,.86,.79),r=at(b,.86,.79)
    g.tri(o,l,r,colour,.47*k)
    g.tri(l,r,tip,colour,.58*k)
    if(!low)g.tri(o,at(a,.46,.51),at(b+.2,.19,1.74+.28*cos(a)),wick,.62*k)
  }
  const heart=at(0,0,.78)
  star(g,heart,.064*k,milk,k,phase*2.1)
  g.glow(heart,.217,wick,.91*k)
  g.glow(heart,.493,colour,.57*k)
}

function tail(g,m,tips,colour,low){
  const n=low?6:13
  let last
  for(let i=0;i<=n;i++){
    const q=fireAt(m,tips,false,.226*i/n)
    if(!q)break
    const k=q.k*(1-q.pop)*(1-i/(n+1))
    if(k<.011)break
    const p=add(q.p,Z,.079*k)
    if(last&&dist(last,p)>.002)g.line(last,p,.004+.013*k,colour,.83*k)
    if(i%2===1)g.glow(p,.18,colour,.52*k)
    if(!low&&i%3===2)star(g,add(p,[.054*sin(i+q.t*14),.062*cos(i*2),.072],1),.037*k,wick,.84*k,i)
    last=p
  }
}

const outline=[[0,-.69],[.37,-.57],[.72,-.31],[.91,.04],[.77,.11],[.9,.36],[.88,.97],[.54,.8],[.314,.577],[0,.637]]
const inside=[[.51,.47],[.772,.762],[.724,.266],[.51,.47]]
const stroke=[[.158,.13],[.32,.04],[.501,.069],[.606,.177]]
const whisker=[[.471,-.119],[.725,-.031]]
const smile=[[0,-.324],[.09,-.406],[.21,-.35]]

// A pair of willow showers draws the halves of a fox mask. Set its
// azimuth from the original caller so that it stays in the world if the
// camera turns. A small curl in depth keeps the outline off a flat plane.
function foxShell(g,q,colour,low,calm){
  const k=q.pop
  if(k<.003)return
  const dt=q.t-3.04,s=calm?.18:1
  const open=calm?1:1-(1-smooth(dt/.331))**2
  const size=(calm?.396:.518)*(.2+.8*open)
  const sink=s*max(0,dt-.72)**2*.43
  const c=space({p:add(q.p,Z,-sink),yaw:q.yaw})
  const point=(x,z)=>c(x*size,size*(.182-.252*x*x-.218*z*z),z*size)
  const trace=(path,sign,ink,w,beads)=>{
    let prev
    for(const [x,z] of path){
      const p=point(x*sign,z)
      if(prev){
        g.line(prev,p,w,ink,.95*k)
        if(!low&&beads)g.glow(blend(prev,p,.5),.093,colour,.52*k)
      }
      if(beads)g.glow(p,.136,colour,k*.52)
      prev=p
    }
  }
  for(const side of [-1,1]){
    trace(outline,side,milk,.015,true)
    trace(inside,side,colour,.018,false)
    trace(stroke,side,wick,.021,false)
    trace(whisker,side,colour,.015,false)
    if(!low)trace([[.43,-.22],[.64,-.207]],side,colour,.013,false)
    trace(smile,side,gold,.015,false)
    star(g,point(.877*side,.965),.071*open,wick,k,s*dt)
  }
  const nose=point(0,-.294)
  g.tri(point(-.119,-.193),point(.119,-.193),nose,colour,k)
  g.glow(nose,.142,colour,.49*k)
  star(g,point(0,.321),.096*open,colour,k,s*dt,.41)
  g.glow(point(0,.321),.106,colour,k*.72)
  if(!calm)for(let j=0;j<(low?9:22);j++){
    const u=dt-.038*(j%5)
    if(u<=0||u>1.21)continue
    const a=j*2.4,v=.93+.31*sin(j*61.05)
    const pos=t=>{
      const d=v*(1-Math.exp(-t*4.6))
      return c(sin(a)*d,.21*sin(j*2.47)*d,.43*d*cos(a)+t*(.53-.68*t))
    }
    const p=pos(u),ink=j%2?colour:gold,bright=gate(u,0,.08,.39,1.16)
    g.line(pos(max(0,u-.053)),p,.009,ink,bright*.91)
    g.glow(p,.102,ink,bright*.48)
    if(!low&&j%2)star(g,p,.029,wick,bright,u)
  }
}

export function drawFoxFire(g,m,row,calm,light){
  if(g.view.mirror||!m.ember)return
  const {tips}=row,q=fireAt(m,tips,calm)
  if(!q||g.city?.solid?.(...q.p))return
  const low=calm||light
  const first=m.members[m.ember.start],colour=foxTints[first.variant]
  if(!calm)tail(g,m,tips,colour,low)
  flame(g,q,colour,low,calm?.15:1)
  for(const a of m.members)if(a.catch>.012){
    const p=tips[a.index],flash=a.catch*(calm?.48:1)
    const ink=foxTints[a.variant]
    g.glow(p,.491,ink,.37*flash)
    star(g,p,.155*flash,wick,.86*flash,PI*.21)
    if(!low)for(let i=0;i<7;i++){
      const u=i*tau/7,r=.14+.13*(1-flash)
      const v=add(p,[r*cos(u),r*sin(u),.13*(1-flash)])
      star(g,v,.04,ink,flash,i)
    }
  }
  foxShell(g,q,colour,low,calm)
  g.flush(2)
}
