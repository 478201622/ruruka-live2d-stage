// 北街 · two tiny hand-built theatres. Both shows are sampled from the
// street clock, so pauses, a second view in a puddle and a seek agree.
import {mix,smooth} from '../sim.js'
import {gate,space,tau,X,Z} from './stagecraft.js'
import {ink} from './atelier-craft.js'
import {shadow} from './atelier-shadow.js'
import {warbler} from './atelier-warbler.js'

const {PI,sin,cos,max}=Math
const ease=(t,a,b)=>smooth((t-a)/(b-a))
const calls=[.9,1.2,1.5,2.1,2.4,2.7,3,3.6,3.9,4.2,4.8]
const pitches=[4,2,3,1,2,4,5,3,1,2,0]
const climb=t=>ease(t,.115,5.59)
const leapHeight=[.147,.176,.119,.087]

function shadowPose(t,p){
  const open=gate(t,.014,.723,5.241,5.911)
  const bow=gate(t,4.75,5.098,5.244,5.662)
  let hop=0,kick=0,land=0
  for(let i=0;i<4;i++){
    const contact=(i+1)*1.2
    const u=(t-contact+.854)/.854
    if(u>=0&&u<=1){
      hop=4*u*(1-u)*leapHeight[i]*(p.variation===2?1.12:1)*p.move
      kick=sin(tau*u)*p.move
    }
    land=max(land,gate(t,contact-.092,contact,contact+.052,contact+.267))
  }
  const x=-.061+p.move*(-.044*gate(t,0,.271,.414,.795)+.112*gate(t,.362,1.148,2.413,3.574)
    +.132*gate(t,1.421,2.331,2.46,3.518)-.104*gate(t,2.684,3.52,3.958,4.792))
  const chase=.5+.5*cos(PI*t/1.2)
  return {open,bow,hop,kick,land,x,chase:chase*open}
}
function birdPose(t,p){
  const open=gate(t,.018,.743,5.084,5.833)
  const lift=gate(t,.232,.902,4.936,5.661)*(.899+.063*sin(t*3.81)+.023*sin(t*7.35))
    *(p.calm?.602:1)
  let sing=0,answer=0,pitch=0
  for(const [j,a] of calls.entries()){
    const voice=gate(t,a-.072,a,a+.064,a+.183)
    sing=max(sing,voice)
    if(j!==0&&j!==3&&j!==7)answer=max(answer,voice)
    pitch+=pitches[j]*gate(t,a-.1,a,a+.073,a+.198)
  }
  const flap=open*(.518-.482*cos(tau*t/(p.calm?.78:.3)))*p.move
  const air=gate(t,1.41,2.083,4.144,4.791)*p.move
  const swing=sin((t-1.711)*2.711)*air
  const song={open,lift,sing,answer,flap,pitch,air,swing,note0:0,note1:0,note2:0}
  for(const [i,hit] of calls.entries()){
    const u=(t-hit)/.818
    if(u>0&&u<1)song['note'+i%3]=u
  }
  return song
}
export function atelierPose(s,c){
  const t=c.active?c.age:6
  const p={variation:s.variation||1,calm:!!c.calm,move:c.calm?.493:1,
    wind:c.time*(c.calm?.42:1)+(s.seed||0)*.758}
  const sample=s.kind==='shadow'?shadowPose:birdPose
  const q=sample(t,p),previous=c.previousAge
  const restart=previous>=0&&previous<6
  const weight=restart?1-ease(t,0,.564):0
  if(weight){
    const old=sample(previous+t,p)
    for(const key in q)q[key]=mix(q[key],old[key],weight)
  }
  // The pinions turn 3:2. Two complete turns return every tooth, spoke and
  // pointer to the idle position. Keep their shared shaft moving on a tap.
  let turns=climb(t)
  if(weight)turns=mix(turns+Math.round(climb(previous)),climb(previous+t),weight)
  const roll=p.calm?.385*q.open:(turns%1)*tau*2
  const blueFox=s.id==='shadow1'&&c.active&&c.partner==='fox_mask_blue'
  const duet=blueFox||restart&&previous<2?gate(t,.322,1.13,4.666,5.489):0
  return {...p,...q,roll,duet,blueFox}
}

export function drawAtelier(g,s,c){
  const paint=s.kind==='shadow'?shadow:s.kind==='warbler'?warbler:null
  if(!paint)return
  const at=space(s),p=atelierPose(s,c),mirror=!!g.view.mirror
  const lights=[],far=!!(c.far||mirror)
  const a={
    ...p,mirror,far,simple:!!(far||c.light),view:{R:X,U:Z},
    tri:(l,m,r,col,k)=>g.tri(at(...l),at(...m),at(...r),col,k),
    quad:(w,x,y,z,col,k)=>g.quad(at(...w),at(...x),at(...y),at(...z),col,k),
    line:(l,r,width,col,k)=>g.line(at(...l),at(...r),width,col,k),
    halo:(o,r,col,k)=>lights.push([at(...o),r,col,k])
  }
  paint(a)
  g.flush(0)
  if(!far)g.disk(at(0,0,.004),at.dir(.816,0,0),at.dir(0,.347,0),ink,.685)
  g.flush(1)
  if(!mirror)for(const light of lights)g.glow(...light)
  g.flush(2)
}
