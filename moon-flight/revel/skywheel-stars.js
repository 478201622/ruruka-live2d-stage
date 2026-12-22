// Local street fireworks. Every trail is sampled analytically from the same
// clock as the hand crank and chimes. A replay never advances the particles.
import {add,blend,clamp,mix,smooth} from '../sim.js'
import {tau,gate} from './stagecraft.js'
import {fireColors,pictureFor} from './skywheel-patterns.js'

const {PI,sin,cos,max,min,sqrt,exp}=Math
const pearl=[3.71,3.15,2.11],honey=[3.48,1.48,.198],ember=[2.75,.273,.039]
const flight=.94
export const launches=[.38,1.54,2.78]
export const mouths=[[-.322,.093,1.361],[.322,.093,1.361],[0,.093,1.539]]
const peaks=[[-.428,.064,4.1],[.317,.093,5.94],[0,0,7]]

function trail(s,start,end,t,tint,k,satellite){
  if(t<0||t>flight+.43)return
  const flare=1-smooth((t-flight)/.43)
  const rise=u=>{
    const v=clamp(u/flight,0,1),swirl=sin(PI*v)
    const p=blend(start,end,v)
    p[0]+=swirl*(start[0]*.52+.032*sin(11*v))*s.move
    p[1]+=swirl*(.18+.047*sin(9.7*v))*s.move
    p[2]=mix(start[2],end[2],v*(1.68-.68*v))
    return p
  }
  const p=rise(t),live=1-smooth((t-flight)/.035)
  const power=k*flare*(satellite?.556:1)
  const count=s.far?6:s.simple||satellite?13:27
  if(live>0){
    s.glow(p,.337,tint,power*live)
    s.glow(p,.154,pearl,1.73*power*live)
  }
  if(!satellite&&!s.far&&t<.376){
    const n=s.simple?7:18
    for(let i=0;i<n;i++){
      const a=2.4*i,v=.554+.417*sin(7.7*i)
      const h=t*(1.462+.27*sin(5*i)-4.905*t)
      if(h<0)continue
      const spark=add(start,[v*t*cos(a),v*t*sin(a),h],s.move)
      s.glow(spark,.046,i%2?ember:pearl,power*(1-smooth(t/.376)))
    }
  }
  const now=min(t,flight),last=max(0,t-.43)
  let prev=p
  for(let j=1;j<=count;j++){
    const f=j/count,at=mix(now,last,f),q=rise(at)
    const w=1-f*.927
    if(now>last)s.line(prev,q,.004+.016*w,j%3?tint:pearl,power*w*1.27)
    if(!s.far&&j%2===0){
      const a=j*2.38+t*3.57
      const tail=add(q,[cos(a),sin(a),-.86*f],.093*f*s.move)
      s.glow(tail,.086,w>.5?pearl:honey,power*w*.93)
    }
    prev=q
  }
}

function flash(s,p,t,tint,k,big){
  const hot=(1-smooth(t/.213))*k
  if(hot<.001)return
  s.glow(p,big?1.34:.914,tint,.81*hot)
  s.glow(p,.51,pearl,2.6*hot)
  if(!s.simple)for(let i=0;i<9;i++){
    const a=tau*i/9+t
    s.line(p,add(p,[cos(a),0,sin(a)],(.111+1.86*t)*s.move),.011,tint,hot)
  }
}

// The first shot is a wheel of petals. The second is a sphere of short
// falling comets. The secondary mortars echo both sides on an early re-tap.
function shower(s,p,t,k,index,side=0){
  const small=!!side,spokes=index===0
  const life=small?1.42:spokes?1.56:1.486
  if(t<0||t>=life)return
  const colors=fireColors(s.v)
  const color=colors[small?side>0?2:1:index]
  const n=s.far?small?11:31:s.simple?small?19:56:small?45:spokes?105:155
  const steps=s.far?0:s.simple?2:small?3:6
  const fade=k*(small?.75:1),radius=small?.493:spokes?1.21:1.569
  flash(s,p,t,color,fade*(small?.5:1),false)
  if(spokes&&t>.034&&t<1.187){
    const open=1-exp(-3.61*(t-.034)),ringCount=s.far?8:s.simple?16:34
    for(let i=0;i<ringCount;i++){
      const theta=tau*i/ringCount
      const dr=.411*open*(.83+.17*cos(theta*4))
      const o=add(p,[cos(theta)*dr,-.46*sin(theta)*dr,.887*sin(theta)*dr-.332*t*t*s.move])
      s.glow(o,.121,i%4?honey:pearl,k*gate(t,.034,.198,.74,1.187))
    }
  }
  for(let i=0;i<n;i++){
    const phase=2.399963*i+index*1.41+side,phi=spokes?i*tau/n:phase
    const lifeI=life*(.885+.115*cos(i*1.724)),u=t/lifeI
    if(u>=1)continue
    const z=spokes?sin(phi):2*(i+.5)/n-1
    const r=spokes?1:sqrt(1-z*z)
    const spread=radius*(spokes?.782+.213*cos(phi*8):.864+.124*cos(phase*2.714))
    const v=[r*cos(phi),spokes?.233*cos(3*phi):r*sin(phi),z]
    const point=a=>{
      const l=spread*(1-exp(-(spokes?3.46:3.79)*a))
      const q=add(p,v,l)
      q[2]-=a*a*(small?.54:spokes?.432:.685)*s.move
      return q
    }
    const glow=fade*(1-smooth((u-.51)/.49))*(.829+.17*cos(phase*4.7+t*17*s.move))
    const tint=i%5===0?honey:i%4===0?colors[(index+2)%3]:color
    const head=point(t)
    let prev=head
    for(let j=1;j<=steps;j++){
      const f=j/steps,a=max(0,t-f*(small?.19:spokes?.27:.34))
      const q=point(a)
      s.line(prev,q,(small?.009:.014)*(1-.81*f),tint,glow*(1-.87*f))
      if(a===0)break
      prev=q
    }
    s.glow(head,small?.084:s.simple?.159:.128,tint,glow*1.64)
    if(i%5===0&&!s.simple)s.glow(head,.227,pearl,glow*.44)
  }
}

function painting(s,p,t,k){
  if(t<0||t>=2.171)return
  const hues=fireColors(s.v)
  flash(s,p,t,hues[0],k,true)
  if(!t)return
  const step=s.far?4:s.simple?2:1
  const steps=s.far?0:s.simple?1:3
  const paths=pictureFor(s.v)
  const fan=s.v===2,fish=s.v===3
  // Tilt by 33.4° towards an observer at street level. Small differences
  // in depth leave a legible silver edge even from the side of the platform.
  for(let j=0;j<paths.length;j++){
    const {points,tint,weight}=paths[j]
    for(let i=0;i<points.length;i+=step){
      const seed=i*2.39996+j*7.31
      const elapsed=t-.034*(1+sin(3*seed))
      const life=1.84+.143*sin(seed*1.36)+.104*cos(seed*5.71)
      if(elapsed<=0||elapsed>=life)continue
      const u=elapsed/life,[x,z]=points[i]
      const drift=sin(seed*1.43)*.044
      function point(a){
        const expanded=1-exp(-4.685*a),end=smooth((a-.981)*.993)
        const roll=fish?s.move*max(0,x-.62)*.081*sin(5.8*a+x):0
        const d=.059*sin(seed)*expanded
        const h=(z+(fan?.283:0)+roll)*expanded
        const fall=.084*a*a+.483*end*(1.1+.72*cos(seed))
        return [p[0]+x*expanded+drift*(.3+end),p[1]-.55*h+d,p[2]+.835*h-s.move*fall]
      }
      const head=point(elapsed)
      const fade=gate(u,0,.102,.591,1)*k
      const twinkle=.858+.127*cos(s.move*t*14.3+seed)
      const intensity=weight*twinkle*fade
      const r=(s.far?.174:s.simple?.135:.109)*(.891+.163*sin(seed*3.12))
      const tail=.179+.064*sin(seed)+(i%4===1?.146:0)
      let prev=head
      for(let h=1;h<=steps;h++){
        const q=point(max(0,elapsed-h*tail/steps))
        s.line(prev,q,(s.simple?.012:.008)*(1-.667*h/steps),tint,(1-.71*h/steps)*intensity*.83)
        prev=q
      }
      s.glow(head,r,tint,intensity*(s.far?2.16:1.641))
      if(!s.simple&&i%4===0){
        s.glow(head,.211,tint,intensity*.461)
        if(i%8===0)s.glow(head,.048,pearl,fade*1.36)
      }
    }
  }
  if(s.far)return
  // Loose gold grains at the edge drift independently of the cut-paper line.
  const count=s.simple?26:75
  for(let i=0;i<count;i++){
    const a=i*2.399963,life=1.717+.31*sin(i*6.12)
    if(t>=life)continue
    const shaft=(fan?1.87:2.334)+.128*sin(i*3.74)
    const r=shaft*(1-exp(-3.143*t))
    const q=add(p,[cos(a),-.12*sin(3*a),sin(a)],r)
    q[2]-=.316*t*t*s.move
    s.glow(q,.112,i%4?honey:hues[2],k*(1-smooth(t/life))*(.731+.223*cos(a+t*18*s.move)))
  }
}

export function wheelFireworks(s,age,duet,prior){
  if(age<launches[0]||age>=5.9)return
  for(let i=0;i<3;i++){
    if(prior!=null&&prior<launches[i])break
    const a=age-launches[i]
    if(a<0)continue
    const t=a-flight+1e-9,p=peaks[i],tint=fireColors(s.v)[i]
    // The chime has already scheduled the break of any airborne shot. Let
    // it reach its mark. Only spent trails fade from the instant of the tap.
    let k=s.calm?.592:1
    if(prior!=null)k*=prior<launches[i]+flight?1-smooth((t-.21)/.53):1-smooth(s.t/.64)
    if(k<.001)continue
    trail(s,mouths[i],p,a,tint,k,false)
    if(i===2)painting(s,p,t,k)
    else shower(s,p,t,k,i)
    if(!duet||i<1)continue
    for(const side of [-1,1]){
      const q=[side*1.512,.009,i===2?4.98:4.496]
      trail(s,mouths[side===1?1:0],q,a,tint,k,true)
      shower(s,q,t,k,1,side)
    }
  }
}
