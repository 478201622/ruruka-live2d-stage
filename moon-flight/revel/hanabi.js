// Night over the west shoal. Fireworks are evaluated analytically from the
// playhead, so a photographed or scrubbed burst has the same stars every time.
import {clamp,random,blend,add,mix,smooth} from '../sim.js'
import {space,gate,wave,star,gold,sea,ice,lilac,sakura,milk,tau,Z} from './stagecraft.js'

const {cos,sin,exp,abs,pow,PI,max,min,floor,sqrt}=Math
const travel=.94,red=[3.8,.128,.08],mint=[.32,2.7,1.2],sun=[3.9,1.67,.33]
const palette=[[sun,sakura],[ice,sea],[red,gold],[mint,lilac],[sakura,milk],[lilac,sun],[gold,ice],[sakura,red]]
const forms=['willow','halo','peony','comet','sakura','heart','willow','peony']
const side=([x])=>x<-.55?-1:x>.55?1:0
export function fireAt(reel,point){
  const [x,h]=point||[0,6.9]
  const recent=reel.touches.filter(t=>t.kind==='shell'&&t.age<3).slice(-2)
  const secret=recent.length===2&&side([x])&&recent.every(t=>side([t.x]))&&side([recent[0].x])===side([x])&&side([recent[1].x])!==side([x])
  return reel.touch('shell',{x:clamp(x,-17,17),z:clamp(h,2,14),secret:!!secret})
}
export function shells(c){
  const list=[]
  if(c.playing){
    for(const [i,b] of (c.hanabiBeats||[]).entries()){
      const t=(c.beat-b)*60/c.bpm
      if(t< -travel||t>3.36)continue
      const put=(x,z,r,type,color,depth=0,delay=0)=>{
        if(t-delay>=-travel)list.push({x,z,r,type,color,depth,score:true,t:t-delay,seed:1031*b+Math.round((x+40)*249)})
      }
      const k=b%4===0?1:-1
      if(b===4)put(0,7.05,4.56,'peony',0)
      else if(b===8){for(const a of [-1,1])put(a*6.76,6.3,3.85,'halo',a<0?1:4,a*.65)}
      else if(b===12){put(0,8.5,4.83,'sakura',4);for(const a of [-1,1])put(a*9.72,4.4,2.65,'willow',0,-2,.16)}
      else if(b===16||b===18||b===20||b===22){
        put(k*8.05,5.32+.18*(b-16),3.8,'comet',i%4,.6)
        put(k*2.58,7.27,3.41,b===18?'heart':'peony',i%4+2,2,.17)
      }else if(b===24){
        for(const a of [-1,0,1])put(a*8,8.25-abs(a)*2.33,4.94-abs(a)*1.12,a?'halo':'butterfly',a?3:6,a?0:1)
      }else if(b===28){
        put(0,8.72,5.31,'willow',0,1)
        for(const a of [-1,1])put(a*9.2,5.5,3.27,'peony',2,-1,.094)
      }else if(b<40){
        for(const a of [-1,1])put(a*(3.03+(b-32)*1.12),8.8-(b-32)*.59,3.3,b===34?'heart':b===38?'sakura':'willow',i%8,a*.7)
      }else if(b<44){
        put((b-41.5)*6.07,6.82+sin(i)*1.39,3.88,b%2?'halo':'peony',i%6,1)
      }else if(b===44){
        put(0,8.5,4.4,'sakura',4)
        for(const a of [-1,1])put(a*9.84,6.33,3.35,'comet',3)
      }else if(b===45){
        for(const a of [-1,1])put(a*5.92,6.28,3.64,'peony',2)
      }else{
        for(const a of [-1,0,1])put(a*9.6,a?7.4:8.78,a?3.99:5.91,a?'willow':'peony',a?0:6)
      }
    }
  }
  for(const p of c.touches||[]){
    if(p.kind!=='shell'||p.age>4.26)continue
    const j=p.seed%8,t=p.age-travel
    list.push({x:p.x,z:p.z,r:clamp(p.z*.59,1.86,4.6),type:p.secret?'butterfly':forms[j],color:j,depth:0,t,seed:p.seed*143})
  }
  for(const p of c.cues||[]){
    if(p.age>4.26)continue
    const is=p.kind==='sky',wave=p.kind==='wave'
    for(const j of (is?[0]:[-1,1])){
      list.push({x:j*(wave?7:5.6),z:wave?4.54:7.33,r:is?4.91:3.5,type:is?'willow':wave?'halo':'sakura',
        color:is?0:wave?1:4,depth:-1.58,t:p.age-travel,seed:p.seed*221+j})
    }
  }
  return list
}

// The lift and shell velocities use different drag. The rocket slows just
// before the star charge breaks. Twin spools trace its rise from the float.
export function flight(b,t){
  const u=clamp(1+t/travel,0,1)
  return [b.x*(.71+.29*u)+sin(PI*u)*.088*sin(12*u+b.seed),b.depth-1.4*(1-u),mix(.25,b.z,1-pow(1-u,1.54))]
}
function lift(g,at,b,low,fade){
  const q=at(...flight(b,b.t)),r=low?10:22
  let last=q
  const flame=palette[b.color][0]
  for(let j=1;j<=r;j++){
    const u=j/r
    if(b.t-u*.63< -travel)break
    const p=at(...flight(b,b.t-u*.63))
    g.line(last,p,.008+.019*(1-u),gold,fade*(1-u)*1.8)
    if(!low){
      const a=tau*3.5*u
      const spark=add(p,at.dir(cos(a),sin(a),-.7),u*.23)
      g.glow(spark,.19*(1-.5*u),flame,1.6*(1-u)*fade)
    }
    last=p
  }
  g.glow(q,.95,gold,1.1*fade);g.glow(q,.34,milk,2*fade)
}
function direction(b,i,n,rng){
  const f=i/n,u=f*tau,type=b.type
  if(type==='sakura'){
    const r=.82+.235*cos(5*(u-PI/2))-.08*pow(abs(cos(2.5*(u-PI/2))),10)
    return [r*cos(u),.175*sin(u*5),r*sin(u)]
  }
  if(type==='heart')return [pow(sin(u),3),.097*cos(u*3),(13*cos(u)-5*cos(2*u)-2*cos(3*u)-cos(4*u))/16+.129]
  if(type==='butterfly'){
    const side=f<.5?1:-1,y=(f*2)%1
    // Two scalloped wings, narrow lower lobes and a pair of fine antennae.
    if(y>.932){const v=(y-.932)/.068;return [side*(.03+.24*v*v),0,-.43+v*1.1]}
    const q=y/.932,upper=q<.58,v=upper?q/.58:(q-.58)/.42
    const a=PI*v,r=sin(a)**.82
    const x=.047+r*(upper?1.065:.692)*(.96+.06*sin(4*a))
    const z=upper?.64*r+.254*sin(2*a)+.074:-.59*r-.219*sin(2*a)-.007
    return [side*x,.147*cos(a*2),z]
  }
  if(type==='halo'){
    const a=i%2?1:.68
    return [cos(u)*a,.37*sin(u)*a,sin(u)*a+.12*cos(u)*(i%2?1:-1)]
  }
  const z=2*(i+.5)/n-1
  const a=i*2.399963+b.seed,r=sqrt(max(0,1-z*z))
  const m=type==='willow'?.86+.18*rng():.86+.14*rng()
  return [m*r*cos(a),m*r*sin(a),m*z*(type==='willow'?.76:1)+(type==='willow'?.19:0)]
}
function bloom(g,at,b,low,fade,density){
  const {x,z,r,t,type,depth}=b
  const [tint,edge]=palette[b.color],origin=at(x,depth,z)
  const willow=type==='willow',comet=type==='comet',round=type==='peony'
  const life=willow?3.18:comet?2.46:1.98
  if(t>life)return
  const rng=random(b.seed),n=max(28,floor(density*(low?48:comet?79:round?167:137)))
  const steps=low?3:willow?10:comet?7:5,gravity=willow?.611:round?.35:.221,wind=.11*cos(b.seed)
  const drag=willow?1.42:comet?1.76:2.78
  const burst=1-smooth(t/.22)
  if(burst>0){
    g.glow(origin,r*.74,milk,2.48*burst*fade)
    g.glow(origin,r*1.7,tint,.75*burst*fade)
    star(g,origin,r*.56,tint,.9*burst*fade,b.seed,.029,8)
  }
  const spread=1-exp(-drag*t)
  if(!low){
    const glow=(1-smooth(t/life))*.072*fade
    g.disk(origin,at.dir(r*spread*1.49),[0,0,r*spread*1.28],tint,glow)
  }
  for(let i=0;i<n;i++){
    const [a,d,h]=direction(b,i,n,rng)
    const end=life*(.67+.33*rng()),age=t/end,phase=rng()*tau
    const bright=.69+.55*rng(),spark=.83+.17*sin(24*t+phase)
    const dur=willow?.94+rng()*.4:comet?.44+rng()*.42:round?.16+rng()*.29:.26
    if(age>1)continue
    const alpha=fade*bright*(1-smooth((age-.43)/.57))
    const drift=comet?.48:.06
    const point=q=>{
      const k=r*(1-exp(-drag*q))
      const off=q*q
      return at(x+a*k+wind*off+sin(phase+q*9)*drift*q,depth+d*k,z+h*k-off*gravity)
    }
    const head=point(t)
    if(head[2]<.03)continue
    const base=(i%5===1||type==='halo'&&i%2)?edge:tint
    const tint2=blend(base,willow?red:edge,smooth((age-.29)*1.7)*.71)
    let prev=head
    for(let j=1;j<=steps;j++){
      const f=j/steps
      const q=point(max(0,t-dur*f))
      const weight=(1-f)*.88+.12
      g.line(prev,q,(low?.018:.0138)*weight+.0043,tint2,alpha*weight*1.28)
      if(!low&&j%3===0&&(willow||comet||i%4===0))g.glow(q,.105,tint2,weight*alpha*.89)
      if(t-dur*f<=0)break
      prev=q
    }
    g.glow(head,(low?.264:.178)*(.66+spark*.41),tint2,alpha*spark*1.95)
    if(!low&&i%6===0){
      g.glow(head,.43,tint2,alpha*spark*.55)
      g.glow(head,.09,milk,alpha*1.82)
    }
  }
  if((round||type==='sakura'||willow)&&t<1.36){
    for(let i=0;i<(low?13:43);i++){
      const q=i*2.39996,w=r*(.23+.19*abs(sin(i*3.5)))*spread
      const o=at(x+cos(q)*w,depth-.6+.217*sin(q),z+sin(q)*w-.51*t*t)
      g.glow(o,.28,edge,fade*(1-t/1.36)*1.86)
    }
  }
}
function pontoons(g,at,c){
  const {time,playing,beat,light}=c
  for(let j=-2;j<=2;j++){
    const x=j*4.95,y=-1.76+.28*j*j,h=.092+.032*sin(time*1.28+j)
    const pad=(u,v,z)=>at(x+u,y+v,h+z)
    const dark=[.147,.039,.045]
    for(const side of [-1,1]){
      g.quad(pad(-.83,side*.34,.15),pad(.83,side*.34,.15),pad(.79,side*.29,-.019),pad(-.79,side*.29,-.019),dark)
      g.line(pad(-.83,side*.34,.15),pad(.83,side*.34,.15),.018,gold)
      g.lantern(pad(side*.711,0,.316),.161,j%2?sakura:gold,time*.2,true)
    }
    g.quad(pad(-.84,-.34,.145),pad(-.84,.34,.145),pad(.84,.34,.145),pad(.84,-.34,.145),dark)
  }
  g.flush(0)
  for(let j=-2;j<=2;j++){
    const y=-1.76+.28*j*j,x=j*4.95
    const pulse=.67+.3*cos(beat*PI-j*2+time)
    const tint=j%2?sakura:gold
    for(const side of [-1,1])g.glow(at(x+side*.711,y,.4),1.32,tint,pulse*.59)
    if(c.far)continue
    const age=(time*.47+.21*j+1)%1
    wave(g,at(x,y,.063),.82+age*1.78,.017,tint,.24*(1-age),24)
    // The five floats carry fans of small fountain stars between large salvos.
    const amp=playing?(.63+1.52*c.energy)*gate(beat,0,1,46,48):.42
    const count=light?14:41
    for(let i=0;i<count;i++){
      const t=(time*(playing?1.43:.85)+i*.618+j*.32+1)%1
      const dx=sin(79.01*i+j)*t*amp*.58
      const v=2.84+sin(i*2.71)*1.04
      const a=at(x+dx,y+.14*sin(i+time),.28+amp*t*(v-t*3.64))
      if(a[2]<.15)continue
      const r=tint
      g.glow(a,.179,r,(1-t)*1.2)
      g.line(a,add(a,at.dir(dx*.05,0,amp*.034*(v-7.28*t))),.012,milk,(1-t)*.9)
    }
  }
  g.flush(2)
}
export function drawShell(g,s,q,low,fade){
  const {p,yaw,z,r,butterfly}=s
  const at=space({p,yaw})
  const j=q.seed%8
  const b={x:0,z,r,type:butterfly?'butterfly':forms[j],color:j,depth:0,t:q.age-travel,seed:q.seed*143}
  if(b.t<0)lift(g,at,b,low,fade)
  else bloom(g,at,b,low,fade,.76)
  g.flush(2)
}
export function drawHanabi(g,s,c){
  const at=space(s)
  if(!c.far||c.distance<52)pontoons(g,at,c)
  const low=c.light||c.calm||c.far||g.view.mirror
  const list=shells(c)
  // A shell keeps its particle count throughout its life even if the next one launches.
  for(const b of list){
    const fade=(c.calm?.46:c.far?.74:1)*(b.score&&c.playing?1-smooth((c.beat-47.32)/.68):1)
    if(b.t<0)lift(g,at,b,low,fade)
    else bloom(g,at,b,low,fade,b.score?1:.66)
    if(b.t>.38||c.far||g.view.mirror)continue
    const q=flight(b,min(0,b.t)),tint=palette[b.color][0]
    const k=fade*(b.t<0?.36:1-smooth(b.t/.38))
    g.disk(at(q[0],q[1],.082),at.dir(3,0,0),at.dir(0,5,0),tint,k*.23)
  }
  g.flush(2)
}
