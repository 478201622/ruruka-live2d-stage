// Optional held-key guidance. These functions calculate waypoints and stick
// values only; the normal FreeFlight controller resolves inertia and collisions.
import {angle,clamp,dist,flat,rad,smooth,tilt,wrap} from '../sim.js'
import {pointAt,nearestAlong} from './chase-path.js'

function teaApproach(run){
 const p=run.p,home=run.site.end,i=run.hits.length
 const q=run.targets[i]
 if(!q)return [home[0],home[1],flat(p,home)>3.2?23.5:home[2]+2.75]
 // Arrive to one side of the lantern, facing it. A direct descent onto its
 // centre would put the target underneath the player and behind the staff.
 const prev=run.targets[i-1]||home
 const back=Math.min(.5,4.65/(flat(prev,q)||1))
 return [q[0]+(prev[0]-q[0])*back,q[1]+(prev[1]-q[1])*back,q[2]+3.25]
}

export function chaseGuide(run){
 if(!run.air)return null
 if(run.id==='tea'&&(run.phase==='stars'||run.phase==='return'||run.phase==='sit')){
   const p=run.p,to=teaApproach(run),d=flat(p,to)
   if(d>18&&p[2]<22)return [p[0],p[1],24]
   if(d>12)return [to[0],to[1],24]
   return to
 }
 if(run.phase!=='chase'&&run.phase!=='escort')return null
 const {path,p,nextRing,s}=run
 const escort=run.phase==='escort'
 const at=escort?nearestAlong(path,p).s:run.playerS
 let dest=nextRing>=0?run.gates[nextRing]:path.length
 if((escort&&run.waiting)||(!escort&&run.catchable&&nextRing<0))dest=s
 return pointAt(path,at+clamp(dest-at,-2.6,2.6))
}

export function chaseSteer(run,pilot,dt){
 if(!pilot||pilot.action||pilot.landing||!Number.isFinite(dt)||dt<=0)return null
 const via=chaseGuide(run)
 if(!via)return null
 const {p}=pilot,h=flat(p,via),dz=via[2]-p[2]
 const tea=run.id==='tea'
 const view=tea&&run.phase==='stars'&&h<.6?run.targets[run.hits.length]:via
 const yaw=flat(p,view)>.15?angle(p,view):pilot.yaw
 const pitch=clamp(6+.59*tilt(p,view),-24,39)
 const dx=clamp(wrap(yaw-pilot.yaw)*(1-Math.exp(-7*dt)),-156*dt,156*dt)
 const dy=clamp((pitch-pilot.pitch)*(1-Math.exp(-5*dt)),-71*dt,71*dt)
 const theta=wrap(angle(p,via)-pilot.yaw-dx)
 const turning=1-.59*smooth((Math.abs(theta)-38)/108)
 const max=run.phase==='escort'?.86:1
 let speed=clamp(h/(1+Math.abs(dz)),0,max)*turning
 let up=clamp(dz*.9,-1,1)
 if(pilot.ascent?.time<.31||dist(p,via)<.078){speed=0;up=0}
 const input={forward:Math.cos(theta*rad)*speed,side:Math.sin(theta*rad)*speed,up,fast:false,boost:run.multiplier}
 return {via,yaw,pitch,dx,dy,input}
}
