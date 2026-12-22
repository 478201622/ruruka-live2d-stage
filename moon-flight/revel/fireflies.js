// 萤光庭. The luminous swarm lives in front of the crescent, not on the HUD.
// Screen input, wings and trails all use the same vertical world plane.
import {clamp,mix,smooth} from '../sim.js'
import {screenPoint} from './stagecraft.js'

const {sin,cos,abs,hypot,min,max}=Math
export function gladeGesture(v,s,u,t,local=false){
 const p=screenPoint(v,s,u,t,-.48)
 if(!p||!Number.isFinite(p[0]+p[1]))return
 if(local&&(abs(p[0])>1.52||p[1]<.58||p[1]>3))return
 return {kind:'mote',spot:s,x:clamp(p[0],-1.46,1.46),z:clamp(p[1],.67,2.92)}
}
function isCircle(line){
 const p=line.at(-1),q=line[0]
 if(line.length<8||hypot(p.x-q.x,p.z-q.z)>.28)return false
 let area=0,length=0
 for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i]
   area+=(a.x-q.x)*(b.z-q.z)-(a.z-q.z)*(b.x-q.x)
   length+=hypot(a.x-b.x,a.z-b.z)
 }
 // Ignore short taps and lines drawn out and straight back.
 return abs(area)>.61&&length>2.04
}
export function lanternAnswer(street,p,sound,focus=street.watch){
 const s=p?.spot
 if(!s||s.kind!=='glade'||s!==focus||!Number.isFinite(p.x+p.z))return false
 const q=street.visits.get(s)
 if(!q)return false
 const t=street.time,x=clamp(p.x,-1.46,1.46),z=clamp(p.z,.67,2.92)
 const ink=q.ink??={line:[],until:0,twin:null,lastNote:-Infinity,lastStroke:-Infinity}
 if(p.first||t-ink.lastStroke>1.45){ink.line=[];ink.complete=false}
 const prior=ink.line.at(-1)
 ink.until=t+3.55;ink.lastStroke=t
 if(prior&&hypot(x-prior.x,z-prior.z)<.028)return false
 ink.line.push({x,z,t})
 if(ink.line.length>168)ink.line=ink.line.filter((_,j)=>!(j%2))
 if(t-ink.lastNote>=.16){
   ink.lastNote=t
   const note=clamp(Math.round((z-.67)*1.79),0,4)
   sound?.('firefly',note,s,.91)
 }
 if(!ink.complete&&isCircle(ink.line)){
   ink.twin=t;ink.complete=true
   sound?.('starlit',6,s,.65)
 }
 return true
}

// Use the real stroke samples and their ages instead of frame-dependent springs.
// A fixed instant renders identically on the screen, water and photo passes.
export function flightPattern(s,c){
 const {time,ink,calm}=c
 const life=c.active?c.age:0,phase=time*(calm?.32:1)
 const flow=(s.variation-1)*2.79
 const envelope=smooth((life-.38)/1.46)*smooth((5.88-life)/1.39)
 const val=ink?smooth((ink.until-time)/.93):0
 const strength=max(envelope,val)
 const move=calm?.19:1
 const u=life*1.64+flow
 let x=.89*move*sin(u)*sin(1.1*life)
 let z=1.47+.58*strength+move*.194*sin(2.14*life+flow)
 const last=ink?.line.at(-1)
 const held=last?val*smooth((2.31-(time-last.t))/.92):0
 if(last){
    x=mix(x,last.x,held);z=mix(z,last.z,held)
 }
 const together=ink?.twin!=null&&time-ink.twin<3.35
 const pair=together?smooth((time-ink.twin)/.51)*smooth((3.35-time+ink.twin)/.76):0
 const spin=together?(time-ink.twin)*(calm?.8:3.5):0
 const aside=.51*pair*cos(spin),lift=.25*pair*sin(spin)
 const flutter=phase*(calm?5.2:8.9)+flow
 const mates=[{x:x*(1-.33*pair)+aside,z:z+lift,y:-.48,
   scale:(.17+.91*strength)*(1-.26*pair),flap:.42+.38*cos(flutter),roll:.23*sin(u)*move}]
 if(together)mates.push({x:x*(1-.33*pair)-aside,z:z-lift,y:-.55,
   scale:max(.0001,.72*pair),flap:.43+.36*cos(flutter+1.26),roll:-.27*sin(u)*move})
 return {strength,held,phase,flutter,mates,pair}
}

// Springing swarms. Each firefly has its own orbit at rest, then the points
// thread along a loose double spiral before outlining the two wings.
export function motePosition(q,i,c){
 const seed=i*2.39996323,theta=seed+q.phase*(.33+i%7*.068)
 const low=c.calm?.28:1
 const d=.46+.32*sin(seed*1.7)+.09*sin(seed+q.phase*1.3)
 const lift=.5+.5*sin(i*1.93+q.phase*(.48+i%5*.086))
 const x=cos(theta)*d*1.13,y=sin(theta)*d*.71,z=.68+lift*1.68
 const wing=q.mates[i%q.mates.length],s=(i%2?-1:1)
 let px=wing.x,py=wing.y,pz=wing.z
 const line=c.ink?.line
 if(q.held>.08&&line?.length>1){
   const j=Math.max(0,line.length-1-((i*7)%min(39,line.length)))
   const sample=line[j]
   const w=q.held*smooth(1-(c.time-sample.t)/1.1)
   px=mix(px,sample.x,w);pz=mix(pz,sample.z,w)
 }
 const n=(.09+(.5+.5*cos(seed*1.742))*.41)*wing.scale
 const f=c.time*(c.calm?.4:2.73)+seed
 const scale=q.strength*(.47+.52*sin(i*1.13)**2)
 return [mix(x,px+s*n*cos(f),scale),mix(y,py+n*.43*sin(f),scale),
   mix(z,pz+n*(.32+.64*sin(f*1.27)),scale),.62+.38*sin(q.phase*2.04+seed*3.17)*low]
}
