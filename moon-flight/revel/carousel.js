// Clockwork horses · geometry and score in local metres, audience at −Y.
import {add,mix,smooth,clamp} from '../sim.js'
import {space,gate,tau,X,Z} from './stagecraft.js'
import {ink,palettes} from './carousel-craft.js'
import {paintPony} from './carousel-pony.js'
import {musicBox} from './carousel-box.js'
import {canopy} from './carousel-canopy.js'
const {sin,cos,max}=Math
const duration=5.66,period=.72
const ease=(t,a,b)=>smooth((t-a)/(b-a))
const turn=t=>clamp(t/duration,0,1)

// One stroke of the spring. Match both angle and angular velocity on a
// second wind. Complete an additional turn only after the half-way mark.
function travel(t,source){
  const u=turn(t),start=source?.angle||0,speed=source?.speed||0
  const target=start>.5?2:1
  const angle=(mix(start,target,smooth(u))+speed*t*(1-u)**3)%1
  const slope=6*u*(1-u)*(target-start)/duration+speed*(1-u)**2*(1-4*u)
  return {angle,speed:slope}
}
function phrase(t,encore=false){
  let pulse=0
  for(let j=1;j<=7;j++){
    const hit=period*j
    pulse=max(pulse,gate(t,hit-.104,hit,hit+.047,hit+.251))
  }
  const lamp=gate(t,.022,.42,5.161,duration)
  const lift=gate(t,.083,.642,5.183,5.653)
  const a=tau*t/period
  const wing=encore?gate(t,.516,1.286,4.677,5.36):0
  const shine=a=>gate(t,a-.365,a,a+.058,a+.522)
  return {lamp,pulse,lift,beat:lift*cos(a),step:lift*sin(a),wing,
    stars:wing*max(shine(1.44),shine(2.88),shine(4.32)),rock:lift*(.376-.17*cos(a/4))}
}
function score(t,source){
  const p=phrase(t,source?.encore)
  if(!source)return p
  const {age,held}=source
  if(t<.478){
    const old=phrase(age+t,source.before)
    for(const k in p){
      const out=mix(held[k],old[k],ease(t,0,.146))
      p[k]=mix(out,p[k],ease(t,0,.478))
    }
  }
  if(source.encore&&t<1.286)p.wing=max(p.wing,held.wing)
  return p
}

// Only the beginning of the current wind is retained per instrument.
// Evaluating a second view, seeking within a cue, or slowing playback does
// not advance the spring. A missing earlier visit defaults to a first tap.
const springs=new WeakMap()
function restart(s,c){
  const age=c.previousAge,id=c.serial>1?c.serial:0
  if(!c.active||!(age>=0&&age<6))return null
  const last=id&&springs.get(s)
  if(last&&last.id===id&&last.age===age)return last
  const source=last&&id===last.id+1?last:null
  const state={age,id,encore:age<2.2,before:source?.encore,
    held:score(age,source),...travel(age,source)}
  if(id)springs.set(s,state)
  return state
}
function leg(h,fore,e){
  const step=e*h.step,beat=e*h.beat
  const lean=fore?.121:-.137
  let p=h.at(lean,e*.049,-.021)
  const links=[p]
  // Distinct forearm/carpus and stifle/hock geometry. The joints turn
  // about the same pins in the carved leg at every speed.
  const pivot=(angle,length)=>{
    p=add(add(p,h.x,length*sin(angle)),h.z,-length*cos(angle))
    links.push(p)
  }
  if(fore){
    pivot(-.164+.179*e+.381*step,.074)
    pivot(.61+.311*e+.522*step-.232*beat,.119)
    pivot(-.201-.381*e+.719*beat+.291*step,.117)
    pivot(.149-.172*e+.506*beat,.043)
  }else{
    pivot(.346-.285*e-.515*step,.081)
    pivot(-.721-.188*e-.416*step+.233*beat,.116)
    pivot(-.379+.447*e-.613*beat-.281*step,.128)
    pivot(-.075+.241*e-.341*beat,.048)
  }
  return links
}
function rider(p,j){
  const a=p.turn+j*tau/3,lead=tau*j/3
  const x=[cos(a),sin(a),0],out=[sin(a),-cos(a),0]
  const beat=p.motion*(p.beat*cos(lead)-p.step*sin(lead))
  const step=p.motion*(p.step*cos(lead)+p.beat*sin(lead))
  const flutter=sin(p.wind*1.613+lead)
  const rise=.032*p.lift*p.motion-.084*beat+.011*flutter+.023*p.wing*p.motion
  const pitch=.073+.041*j+.101*step-.046*beat+.021*flutter
  const h={j,beat,step,angle:a,out,flutter,center:[.435*out[0],.435*out[1],1.009+rise],
    x:add(x.map(v=>v*cos(pitch)),Z,sin(pitch)),z:add(x.map(v=>-v*sin(pitch)),Z,cos(pitch))}
  h.at=(u,v,w)=>add(add(add(h.center,h.x,u),out,v),h.z,w)
  const nod=.133*step+.049*sin(1.93*p.wind+lead)+.063*p.wing
  h.head=(u,v,w)=>h.at(.192+u*cos(nod)-w*sin(nod),v,.231+w*cos(nod)+u*sin(nod))
  h.ear=h.head(.014,.033,.137)
  h.legs=[leg(h,true,1),leg(h,true,-1),leg(h,false,1),leg(h,false,-1)]
  return h
}
export function carouselPose(s,c){
  const t=c.active?c.age:6
  const source=restart(s,c),p=score(t,source)
  p.motion=c.calm?.426:1
  p.wind=(s.seed||0)*.341+c.time*(c.calm?.457:1)
  p.turn=(c.calm?p.rock:tau*travel(t,source).angle)+.082*sin(.861*p.wind)*p.motion
  p.horses=[0,1,2].map(j=>rider(p,j))
  return p
}

export function drawCarousel(g,s,c){
  const at=space(s),p=carouselPose(s,c)
  const variation=s.variation||1,mirror=!!g.view?.mirror
  const lights=[],sparks=[],far=!!(c.far||mirror)
  const a={...p,variation,dye:palettes[variation-1],far,full:!far&&!c.light,calm:!!c.calm,
    view:{R:X,U:Z},sparks,
    halo:(o,r,color,k)=>lights.push([at(...o),r,color,k]),
    line:(l,r,w,tint,k)=>g.line(at(...l),at(...r),w,tint,k),
    quad:(l,m,n,r,tint,k)=>g.quad(at(...l),at(...m),at(...n),at(...r),tint,k),
    tri:(l,m,r,tint,k)=>g.tri(at(...l),at(...m),at(...r),tint,k)}
  musicBox(a)
  for(const h of p.horses)paintPony(a,h)
  canopy(a)
  g.flush(0)
  if(!far){
    g.disk(at(0,0,.004),at.dir(.731,0,0),at.dir(0,.731,0),ink,.722)
    for(const h of p.horses){
      const {center:[x,y,z],angle}=h
      const u=at.dir(cos(angle)*.335,sin(angle)*.335,0)
      const v=at.dir(-sin(angle)*.135,cos(angle)*.135,0)
      g.disk(at(x,y,.466),u,v,ink,.454-(z-1)*.72)
    }
  }
  g.flush(1)
  if(!mirror){
    for(const spark of sparks)spark()
    for(const args of lights)g.glow(...args)
  }
  g.flush(2)
}
