import {blend,clamp,mix,smooth} from '../sim.js'
import {space,star,tau,gold,sakura,sea,ice,milk,lilac} from './stagecraft.js'
import {sharePose} from './sight.js'
import {fleet,lightCount} from './constellation.js'
export {lightCount}

const {sin,cos,min,max,round,floor,hypot,abs,PI}=Math
const palette=[gold,sakura,lilac,ice,sea,milk]
const inkTime=6.4
const delta=(p,q)=>hypot(p[0]-q[0],p[1]-q[1])

function seal(x,z,index){
  const pts=[]
  const r=index===0?3.29:3.76
  x=clamp(x,-9.9,9.9);z=clamp(z,-3.41,4.22)
  for(let i=0;i<=90;i++){
    const u=i/90,t=tau*u
    if(index===0){
      pts.push([x+r*sin(t)**3,z+r*(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t)+2)/16])
    }else if(index===1){
      const b=.76+.217*cos(5*(t-PI/2))-.07*abs(cos(2.5*(t-PI/2)))**14
      pts.push([x+r*b*cos(t),z+r*b*sin(t)])
    }else if(index===2){
      const a=(t+PI/2)
      const alpha=abs(tau*round(u*5)/5-t)*5
      const b=.35+.65*(1-alpha/PI)
      pts.push([x+cos(a)*b*r,z+sin(a)*b*r])
    }else{
      pts.push([x+r*sin(t),z+r*sin(t)*cos(t)*1.17])
    }
  }
  return pts
}

function start(reel,stamp){
  const old=reel.touches.at(-1)
  if(!stamp&&old?.kind==='ink'&&!old.stamp&&old.age<1.48)return old
  const ink=reel.touch('ink',{paths:[],start:reel.time,lastNote:-101,stamp,closed:false})
  return ink
}

// A stroke belongs only to this playhead. We keep short polylines; once
// long, the oldest path is simplified before any newer stroke loses detail.
function limit(ink){
  if(ink.paths.length>8)ink.paths.shift()
  if(ink.paths.reduce((n,p)=>n+p.length,0)>320){
    const p=ink.paths.find(v=>v.length>32)
    if(p)ink.paths[ink.paths.indexOf(p)]=p.filter((_,i)=>i%2===0||i===p.length-1)
    else ink.paths.shift()
  }
}
export function writeSky(reel,touch,music){
  const x=clamp(touch.x,-16.6,16.6),z=clamp(touch.z-12,-8.8,11.2)
  if(!Number.isFinite(x+z))return
  const stamp=touch.kind==='stamp'
  const ink=start(reel,stamp)
  ink.age=0
  if(stamp)ink.paths=[seal(x,z,(ink.seed-1)%4)]
  else{
    if(touch.first||!ink.paths.length)ink.paths.push([])
    const path=ink.paths.at(-1)
    const point=[x,z]
    if(path.length&&delta(point,path.at(-1))<.089)return
    path.push(point)
    limit(ink)
    if(!ink.closed&&path.length>=5&&delta(point,path[0])<.79&&path.some(p=>delta(p,path[0])>3)){
      ink.closed=true
      ink.closedAt=reel.time
      music.cue('encore')
    }
  }
  if(reel.time-ink.lastNote>.142||touch.first||stamp){
    const key=clamp(round(3.5+z*.41),0,7)
    music.touch('starlit',key,clamp(x/12,-.92,.92))
    ink.lastNote=reel.time
  }
}

// Arclength sampling crosses discontinuities only when the pen is lifted.
// Each pen stroke is kept as a separate object in the same drawing.
function trace(ink){
  const pieces=[]
  let length=0
  for(const line of ink.paths){
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],d=delta(a,b)
      if(d<.00001)continue
      pieces.push({a,b,start:length,d})
      length+=d
    }
  }
  if(length<.38)return
  return {pieces,length}
}
export function formation(c){
  const lights=fleet(c)
  const ink=c.touches?.at(-1)
  if(ink?.kind!=='ink'||ink.age>inkTime)return lights
  const w=trace(ink)
  if(!w)return lights
  const {pieces,length}=w
  const opacity=smooth((c.time-ink.start)/.92)*smooth((inkTime-ink.age)/1.4)
  let j=0
  for(let i=0;i<lightCount;i++){
    const s=(i+.5)/lightCount,d=s*length
    while(j<pieces.length-1&&pieces[j+1].start<=d)j++
    const {a,b,start,d:k}=pieces[j]
    const u=clamp((d-start)/k,0,1)
    const nx=mix(a[0],b[0],u),nz=mix(a[1],b[1],u)
    const phi=i*2.39996+c.time*(c.calm?.153:1.71)
    const thick=ink.stamp?.148:.239
    // Stagger points along the ray from the central audience rather than
    // sliding the glowing centreline away from the original pen stroke.
    const dy=.26*sin(7*s)+.19*sin(phi),scale=1+dy/27.29
    const item=lights[i],p=[nx*scale+cos(phi)*thick,dy,nz*scale+.476*dy+sin(phi)*thick]
    const a0=s*4+ink.seed
    const tint=blend(palette[floor(a0)%6],palette[(floor(a0)+1)%6],a0%1)
    item.p=blend(item.p,p,opacity)
    item.color=blend(item.color,tint,opacity)
    item.size*=mix(1,clamp(.48+.0081*length,.5,1),opacity)
  }
  return lights
}

function drawInk(g,at,c,ink){
  if(ink.age>=inkTime)return
  const alpha=smooth((inkTime-ink.age)/1.79)
  const field=(x,z)=>at(x,0,z)
  const lineAlpha=alpha*(1-smooth((ink.age-.11)/.46))
  for(const line of ink.paths){
    let prior=null
    for(const p of line){
      const q=field(...p)
      if(prior&&lineAlpha>.004)g.line(prior,q,.035,milk,.63*lineAlpha)
      prior=q
    }
    if(!prior)continue
    const size=alpha*(.32+.22*smooth((.56-ink.age)/.49))
    star(g,prior,size,gold,.83*alpha,.32*c.time,.19,4,[g.view.R,g.view.U])
    g.glow(prior,size*2,milk,alpha*.86)
  }
  if(ink.closed){
    const age=c.time-ink.closedAt
    if(age<2.67){
      const glow=smooth(age/.33)*smooth((2.67-age)/1.42)*(c.calm?.49:1)
      const n=c.light?27:73
      for(let i=0;i<n;i++){
        const a=i/n*tau,r=6+age*2.7-.47*cos(a*8)
        const p=at(cos(a)*r*1.31,sin(a*7),sin(a)*r*.72)
        const color=i%4?gold:ice
        g.glow(p,.44,color,glow)
        if(i%5===0)star(g,p,.24,milk,glow,a+age,.18,4,[g.view.R,g.view.U])
      }
    }
  }
}

export function drawSkywrite(g,s,c,frame){
  const cheap=c.light||c.far||g.view.mirror
  const xf=space(s)
  const at=(x,y,z)=>xf(x,s.offset+y,z+s.aim)
  const k=c.calm?.67:1
  const ink=c.touches?.at(-1),lights=formation(c)
  const step=c.far?2:1
  sharePose(frame,g,s,mark=>{
    for(let i=0;i<lights.length;i+=step){
      const l=lights[i]
      if(l.size>.05)mark(at(...l.p),.32*l.size)
    }
  })
  for(let i=0;i<lights.length;i+=step){
    const {p,color,size}=lights[i]
    const o=at(...p)
    const twinkle=(.85+.15*sin(c.time*3.2+p[0]*.61+i*2.3))*(1+(c.energy||0)*.14)
    const r=(c.far?.63:.38)*size*twinkle
    const intensity=k*twinkle*(c.far?.91:1)
    g.glow(o,r,color,intensity*1.69)
    if(cheap)continue
    g.glow(o,.142*size,milk,intensity*1.7)
    if(i%5===0)g.glow(o,r*2.16,color,intensity*.25)
    if(i%28===0)star(g,o,.173*size,color,intensity*.79,i+(c.calm?.66:.352*c.time),.19,4,[g.view.R,g.view.U])
  }
  if(ink?.kind==='ink'&&!c.far)drawInk(g,at,c,ink)
  g.flush(2)
}
