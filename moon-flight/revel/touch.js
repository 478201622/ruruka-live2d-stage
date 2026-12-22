import {clamp,add,smooth,blend} from '../sim.js'
import {project} from '../sky.js'
import {space,onLake,screenPoint,gate,star,pearl,gold,milk,sakura,sea,ice,lilac,Z,tau} from './stagecraft.js'
import {strike,bellPositions} from './bells.js'
import {writeSky} from './skywrite.js'
import {pickWish,releaseWish} from './caravan-route.js'
import {fireAt} from './hanabi.js'
import {jetPress,pearlChase} from './gestures.js'
import {troupePose} from './troupe.js'

const {abs,min,max,sin,cos,floor,round,hypot}=Math
const tones=[ice,sea,gold,sakura,lilac]
// Pick the physical hanging bell, including its freely moving paper strip.
function chime(v,s,c,x,y){
  let near=null,best=Infinity
  for(const q of bellPositions(s,c)){
    const a=project(v,q.p),b=project(v,q.tape),r=project(v,add(q.p,v.R,q.r))
    if(!a||!b||!r)continue
    const u=clamp(((x-a.x)*(b.x-a.x)+(y-a.y)*(b.y-a.y))/(.01+(b.x-a.x)**2+(b.y-a.y)**2),0,1)
    const d=hypot(x-a.x-u*(b.x-a.x),y-a.y-u*(b.y-a.y))
    if(d<max(24,abs(r.x-a.x)*1.25)&&d<best){best=d;near={kind:'tone',index:q.index}}
  }
  return near
}
// Test the two sloped segments of each string in screen space. Even when
// orbiting the instrument the method still selects the projected chord.
function pluck(v,s,c,x,y){
  const at=space(s)
  const strings=troupePose('koto',c).koto.strings
  let best=14,play=null
  for(let index=0;index<strings.length;index++){
    const q=strings[index]
    for(const [a,b] of [[q.start,q.bridge],[q.bridge,q.end]]){
      const p=project(v,at(...a)),r=project(v,at(...b))
      if(!r||!p)continue
      const dx=r.x-p.x,dy=r.y-p.y
      const u=clamp(((x-p.x)*dx+(y-p.y)*dy)/(dx*dx+dy*dy+.001),0,1)
      const d=hypot(x-p.x-u*dx,y-p.y-u*dy)
      if(d<best){
        best=d;play={kind:'string',index,x:a[0]+(b[0]-a[0])*u,y:a[1],z:a[2]+(b[2]-a[2])*u}
      }
    }
  }
  return play
}
// The whole surface is playable at the scenic stops. On an actor's platform
// the face and torso stay reserved for the play/pause gesture.
export function pickFeature(v,s,c,x,y){
  if(!v)return null
  const u=x/innerWidth,t=y/innerHeight
  if(s.id==='caravan')return pickWish(v,c,u,t)
  const hit=screenPoint(v,s,u,t,s.id==='dragon'?-2.91:s.offset||0)
  const [a,z]=hit||[0,0],r=abs(a)
  if(s.id==='skywrite'&&hit&&r<=16.9&&z>s.aim-8.8&&z<s.aim+11.2)return {kind:'stamp',x:a,z:z-s.aim+12}
  if(s.id==='hanabi')return {kind:'shell',point:hit||[(u-.5)*24,12*(1-t)]}
  if(s.id==='dragon')return {kind:'pearl',x:hit?a:(u-.5)*17,z:hit?z:12*(1-t)+1}
  if(s.id==='fountain'){
    let best=Infinity,found=null
    for(const {p,top,index} of c.keys||[]){
      const base=project(v,p),tip=project(v,top),edge=project(v,add(p,v.R,.8))
      if(!base||!tip)continue
      const dx=base.x-tip.x,dy=base.y-tip.y
      const z=clamp(((x-tip.x)*dx+(y-tip.y)*dy)/(.01+dx*dx+dy*dy),0,1)
      const d=hypot(x-tip.x-z*dx,y-tip.y-z*dy)
      if(d<max(24,edge?abs(edge.x-base.x):0)&&d<best){best=d;found={kind:'jet',index}}
    }
    return found
  }
  if(s.id==='bells')return chime(v,s,c,x,y)
  if(s.id==='whale'||s.id==='boats'){
    const p=onLake(v,s,u,t)
    if(c.playing||p&&abs(p[1])<4.45||r>1.55){
      const q=p&&abs(p[1])<4.45?p:[hit?a:10*(u-.5),0]
      return {kind:s.id==='boats'?'lotus':'shoal',x:clamp(q[0],-5.5,5.5),y:clamp(q[1],-3,3)}
    }
    return null
  }
  if(s.id==='koto'){
    const note=pluck(v,s,c,x,y)
    if(note)return note
  }
  if(!hit)return null
  if(s.id==='orrery'&&r<2.34&&z>0&&z<3.35)return {kind:'orbit',x:a,z}
  if(s.id==='lion'&&r<3.2&&(r>.65||z<.52))return {kind:'ball',x:clamp(a,-1.65,1.65),y:-1}
  if(s.id==='screen'&&r<3.28&&z>-.42&&z<3.63&&(r>.47||z>2.04))return {kind:'cheer',x:a,z}
  if(s.id==='umbrella'&&r<2.6&&(z>1.72||r>.45))return {kind:'juggle',x:a,z}
  if(s.id==='koto'&&r<1.32&&z<1.09&&z>.23)return {kind:'string',x:clamp(a,-.78,.78),index:clamp(floor((a+.91)*7.14),0,12)}
  if(s.id==='poi'&&r>.44&&r<3.2)return {kind:'ember',x:a,z}
  if(s.id==='drum'&&r<.4&&z>.53&&z<1.06)return {kind:'beat',x:clamp(a,-.285,.285)}
  if(s.id==='fan'&&r>.46&&r<3.1)return {kind:'fold',x:a,z:clamp(z,.17,2.21)}
  if(s.id==='flute'&&r>.41&&r<3.2)return {kind:'spring',x:a,z:clamp(z,.16,2.12)}
  return null
}
const kinds={drum:'beat',fan:'fold',flute:'spring',umbrella:'juggle',koto:'string',poi:'ember',
  whale:'shoal',screen:'cheer',bells:'tone',dragon:'pearl',fountain:'jet',orrery:'orbit',lion:'ball',boats:'lotus',hanabi:'shell'}
const sounds={beat:'drumTap',fold:'paper',spring:'water',juggle:'kite',string:'kotoTap',ember:'paper',
  shoal:'water',cheer:'applause',tone:'bell',jet:'jet',pearl:'pearl',orbit:'drone',ball:'lion',lotus:'water'}
export function shortcut(s,serial){
  const sign=serial%2?1:-1
  if(s.id==='caravan')return {kind:'wish',x:sign*(6.1+serial%3),z:serial%4+1}
  if(s.id==='skywrite')return {kind:'stamp',x:sign*1.5,z:12.4}
  if(s.id==='dragon')return {kind:'pearl',x:sign*(2.1+serial%3*1.61),z:6.46+serial%4*1.25}
  if(s.id==='fountain')return {kind:'jet',index:serial%7}
  return {kind:kinds[s.id],x:sign*(s.id==='drum'?.139:s.id==='koto'?.6:1.23),y:-.92,z:1.34,
    index:s.id==='koto'?serial%13:serial%5,point:[sign*(serial%3+1)*2.4,6+serial%4]}
}
export function perform(reel,p,music){
  if(!p?.kind)return
  const {kind}=p
  if(kind==='stamp'||kind==='ink')return writeSky(reel,p,music)
  if(kind==='wish'){
    const h=releaseWish(reel,p)
    music.touch('wish',h.key,h.x/15)
    return
  }
  if(kind==='tone')strike(reel,p.index)
  else if(kind==='jet')jetPress(reel,p.index)
  else if(kind==='pearl')pearlChase(reel,p)
  else if(kind==='shell'){fireAt(reel,p.point);music.cue('sky');return}
  else reel.touch(kind,p)
  const pan=kind==='tone'?(p.index-2)*.38:kind==='jet'?(p.index-3)*.275:kind==='pearl'?clamp(p.x/8,-1,1):clamp((p.x||0)/2.5,-1,1)
  const index=kind==='beat'?(reel.touches.at(-2)?.kind==='beat'&&reel.touches.at(-2).age<.32?2:Math.abs(p.x)>.19?1:0):p.index||0
  music.touch(sounds[kind],index,pan)
}

// A short personal reply on each stage, entirely separate from the score.
export function accents(g,s,c){
  if(c.far||!c.touches?.length)return
  const at=space(s),own=c.touches.filter(q=>q.age<2.73).slice(-5)
  const soft=c.calm?.42:1
  if(s.id==='umbrella'){
    const hub=troupePose(s.id,c).canopy.hub
    for(const q of own)if(q.kind==='juggle'){
      for(let j=0;j<4;j++){
        const a=q.age-.138*j
        if(a<0||a>1.48)continue
        const x=a/1.48,k=gate(x,0,.08,.84,1)
        const o=at(hub[0]+(q.x<0?-1:1)*(.45+1.54*x),hub[1]+.25*sin(tau*x),hub[2]+(2.91*a-2.83*a*a)*soft)
        const n=.088*k
        pearl(g,o,[n,n,n],tones[(q.seed+j)%5],8)
        g.ring(o,[n,0,0],[0,n,0],.012*k,milk,1,14)
      }
    }
    g.flush(0)
  }
  for(const q of own){
    const a=q.age,k=(1-smooth((a-.22)/1.59))*soft
    if(k<=0)continue
    const o=at(q.x??0,0,q.z??1),x=at.dir(1)
    if(q.kind==='beat'){
      const p=at(q.x,-.333,.99)
      g.ring(p,at.dir(a*.68),at.dir(0,a*.68),.021,gold,k,33)
      g.glow(p,.45,milk,k)
      for(let i=0;i<14;i++)g.glow(at(q.x+a*sin(2.4*i)*.37,-.33+a*cos(i)*.27,1+a*(1.57-.54*sin(i)-1.6*a)),.128,gold,k)
    }else if(q.kind==='string'){
      const col=tones[q.index%tones.length],y=q.y>-.3?q.y:-.254+.278*q.index/12,p=at(q.x,y,q.z<1?q.z:.851)
      g.glow(p,.45,col,k)
      for(let j=0;j<25;j++){
        const t=j/25
        const h=.89+.098*cos(18*t-17*a)*k
        g.glow(at(1.72*(t-.5),y,h),.069,col,k)
      }
      for(let j=0;j<14;j++){
        const p=at(q.x+.26*sin(j*39+a)*a,-.13+.23*sin(3*j),.86+a*(.66+.27*sin(j)))
        g.glow(p,.113,gold,k)
      }
    }else if(q.kind==='fold'||q.kind==='ember'){
      const fire=q.kind==='ember',d=q.x<0?-1:1,m=fire?2.33:.96
      const origin=fire?at(1.55*d,.14,1.29):o
      const point=j=>{
        const f=j/42,u=(f-.5)*m+a*(fire?6:2)
        const r=.14+.65*smooth(a*3.1)+.49*a
        return add(add(origin,x,r*cos(u)*d),Z,r*sin(u))
      }
      for(let i=0;i<42;i++){
        const p=point(i),w=sin(Math.PI*i/42)
        g.line(p,point(i+1),.019,fire?gold:sakura,k*w)
        if(!fire&&i%4===1)g.line(origin,p,.007,milk,k)
        g.glow(p,.145,fire?[3.19,.33,.052]:sakura,w*k)
        if(i%4===1)star(g,p,.054,milk,k,i+a)
      }
    }else if(q.kind==='spring'){
      for(let i=0;i<17;i++){
        const t=i/17,age=(t+.53*a)%1
        const p=add(o,at.dir(.17*sin(i*28+a)+.47*a,.42*cos(t*26),age*.82))
        g.ring(p,at.dir(.039+.03*t),[0,0,.039+.03*t],.005,ice,k,13)
        g.glow(p,.14,sea,k*.71)
      }
    }
  }
  g.flush(2)
}
