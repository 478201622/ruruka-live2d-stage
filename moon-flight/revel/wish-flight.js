// The procession is reconstructed from two clocks: breeze time continues at
// rest, score time returns to the same formation on the 48 → 0 downbeat.
import {add,clamp,rad,smooth} from '../sim.js'
import {gate,space,tau} from './stagecraft.js'

const {sin,cos,abs,hypot,exp}=Math
const ease=(v,a,b)=>smooth((v-a)/(b-a))
const pulse=(a,delay,span)=>exp(-((a-delay)**2)/(span*span))

// Give the larger shades right of way where two spiralling lanes meet.
// Only the later lamp moves. Removing the distant layer cannot move the rest.
function separate(lamps,p,r){
  for(const q of lamps){
    const margin=1.08*(r+q.r),dx=p[0]-q.p[0]
    if(abs(dx)>=margin)continue
    const dy=p[1]-q.p[1],dz=p[2]-q.p[2]
    const square=dx*dx+dy*dy+dz*dz
    if(square>=margin*margin||square<1e-9)continue
    const factor=margin/Math.sqrt(square)-1
    p[0]+=dx*factor;p[1]+=dy*factor;p[2]+=dz*factor
  }
}

function release(pose,touch,calm){
  const {seed=0,age,x=0,z=0,secret=false,dir=[1,0]}=touch
  const len=hypot(dir[0],dir[1])||1
  // The click axes stay in world space as the camera and fish turn. Bring a
  // light forward along the original sightline when the belly is behind it.
  const right=[dir[0]/len,dir[1]/len,0],front=[right[1],-right[0],0]
  const drift=calm?.43:1,u=age*drift
  const lift=age*(calm?.84:1.17)*ease(age,0,1.1)
  const aside=ease(age,0,2.7)*(.75*sin(.76*u+seed*2.16)+.21*sin(1.31*u+seed))
  const forward=(6.38+.46*sin(seed*4.16))*(1-.63*ease(abs(x),9,12))*(pose.scale??1)
  const p=add(add(pose.p,right,x+aside),front,forward+ease(age,0,3)*.49*sin(u))
  p[2]+=z+lift
  const exit=1-ease(age,7.1,9),open=ease(age,0,.62)
  return {p,right,front,age,seed,secret,exit,open,rank:3,player:true,
    r:(.55+.13*(secret?1:0))*(.12+.88*open)*exit,
    heat:1+.51*pulse(age,.92,.273)*drift,tone:secret?2:1}
}

export function wishFlight(pose,c,far=false){
  const beat=c.playing?clamp(c.beat??0,0,48):0
  const calm=!!c.calm,motion=calm?.39:1,wind=(c.time??0)*(calm?.34:1)
  const open=gate(beat,0,8,43,48),wide=gate(beat,5,18,28,41)*motion
  const turn=gate(beat,21,28,36,43)*motion,close=gate(beat,37,42,45,48)*motion
  const accent=[40,42,44,46].reduce((v,b)=>v+pulse(beat,b,.42),0)*close
  const scene=space(pose),scale=pose.scale??1
  const pitch=sin(rad*(pose.pitch||0)),bank=sin(rad*(pose.roll||0))
  const lamps=[],wishes=(c.touches||[]).slice(-14)
    .filter(q=>q.kind==='wish'&&q.age>=0&&q.age<9).map(q=>release(pose,q,calm))
  let pull=0
  for(const q of wishes)pull+=q.open*q.exit*sin(q.age*.46)*Math.sign(
    (q.p[0]-pose.p[0])*q.right[0]+(q.p[1]-pose.p[1])*q.right[1])
  pull=clamp(pull,-1,1)*motion
  function lamp(rank,x,y,z,r,id){
    // Lanterns ride the heading, but gravity keeps the paper and tassels
    // upright. Banking only lifts one strand, never the whole horizon.
    const phi=id*2.39996,theta=wind*(.54+.09*sin(phi))+phi
    const sway=.42+.14*rank
    x+=sway*sin(theta)+.33*sin(1.17*theta)
    y+=sway*.67*cos(.74*theta)+pull*.71*sin(phi)
    z+=.41*sin(theta*1.36)+.24*cos(theta*.7)+clamp(.48*y*pitch-.26*x*bank,-2.43,2.43)
    const p=scene(x*scale,y*scale,z*scale)
    separate(lamps,p,r*scale)
    const first=ease(beat,0,1.4)*ease(beat,2.1-y*.109,5.41-y*.109)*(1-ease(beat,44,48))
    const shimmer=cos(theta*3.14)+.47*sin(theta*4.5)
    const response=(.5+.5*cos(tau*(beat*.25+phi*.045+y*.017)))**6
    const wick=pulse(beat,4.28-y*.109,.67)*open
    const heat=.69+.051*shimmer+.217*first+motion*(.15*open*response+.39*accent+.32*wick)
    lamps.push({p,r:r*scale,rank,heat,seed:id,tone:id%7===1?2:id%3===0?1:0})
  }

  // Two broken garlands leave the flank, face and the two attendant fish open.
  // The first phrase passes a little flame from the nose towards the tail.
  for(const side of [1,-1]){
    const n=side>0?10:6
    for(let i=0;i<n;i++){
      const id=i+(side>0?1:11),u=i/(n-1),a=u*tau
      const roll=sin(a+beat*.68)*turn
      const y=13.1-(31+8.9*wide-4.7*close)*u+1.08*sin(8.8*id)+pull*1.1*cos(a)
      const x=6.1+4.7*sin(a-.66)+wide*(1+1.9*cos(a))+3.61*roll
      const rise=ease(beat,3*u,3*u+4)*(1-ease(beat,44,48))
      const z=side*(7.83+.77*cos(a+side)+1.03*sin(id*5.54)+.93*wide)+
        motion*(rise-.45*open)+1.33*roll+close*side*.74+.64*pull*cos(a)
      lamp(3,x,y,z,.423+.182*(.5+.5*cos(6.96*id)),id)
    }
  }
  // A rising double wake coils behind the tail during the roof turn. A
  // smaller leading arc frames the space ahead of the nose.
  // Complete one turn rather than unwinding the accumulated angle while the
  // garlands settle. The reduced-motion version only rocks a little.
  const rotation=calm?.45*turn*sin(beat*.37):tau*ease(beat,21,42)
  for(let lane=0;lane<3;lane++)for(let i=0;i<14;i++){
    const u=i/13,id=17+lane*14+i,side=lane===1?-1:1
    const a=tau*(u*.71+.381*lane)+.13*sin(id*2.07)
    let x,y,z
    if(lane===2){
      x=4.2+11.2*u+4*cos(a)+wide*4.4+turn*3*sin(a+beat*.47)
      y=13.6+6.2*u+1.97*cos(8.54*id)+wide*3.72-close*2.86
      z=-5.2+18.6*u+1.67*sin(7.82*id)+turn*2.72*cos(a+beat*.63)
    }else{
      const twist=a+rotation
      x=3.9+side*7.64*cos(twist)+3.3*wide+3.5*turn*sin(a)
      y=-17.8-(15+6*wide-4.3*close)*u+.83*sin(id*4.337)
      z=2.87+8.82*side*sin(twist)+1.4*cos(id*7.5)+3.41*u+1.6*close
    }
    lamp(2,x,y,z,.287+.117*(1+sin(id*4.815)),id)
  }
  if(!far){
    // Small distant drifts break up the ordered foreground. Gaps between
    // knots leave sky, buildings and the four firework blooms visible.
    for(let i=0;i<92;i++){
      const id=59+i,k=Math.floor(i/5),f=(i%5)-2
      const a=k*2.39996,v=wind*.137+id
      const y=29*cos(a)+f*1.62+sin(v)*1.32+wide*3.72*sin(k)
      const x=19.76+7.38*cos(a*.74)+f*1.06+2.1*sin(id*2.42)
      const z=6.6+10.63*sin(2.634*a)+2.82*cos(id*5.1)+1.36*f+2.1*wide
      lamp(1,x,y,z,.13+.082*(1+cos(3.113*id)),id)
    }
  }
  return {lamps,wishes,scene,scale,wind,beat,calm,motion,open,wide,turn,close,accent}
}
