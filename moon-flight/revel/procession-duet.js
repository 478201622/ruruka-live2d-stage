// In the western alleys a flute calls paired paper swallows. On the bridge
// the same call sets a school of gilt carp swimming along the musicians.
import {add,angle,blend,clamp,coords,rad,smooth,tilt} from '../sim.js'
import {at,frame,scale} from './choreo.js'
import {sampleLane} from './procession-roads.js'
import {pearl,star,tau,gate} from './stagecraft.js'
const {sin,cos,min,max,abs}=Math
const cream=[2.14,1.78,1.16],gold=[3.22,1.34,.168],orange=[2.76,.31,.041],plum=[.64,.029,.101]
const mint=[.34,2.07,2.74],ice=[1.68,2.05,2.56],blue=[.067,.49,1.31],indigo=[.063,.071,.412]
const ink=[.027,.014,.07]

export function activeChorus(m){
  const k=m.combo?gate(m.age,.085,.72,3.65,4.78):.68*gate(m.age,.034,.39,1.85,2.92)
  return max(k,(m.stop||0)*.65*smooth((m.soloBeat-.48)/1.26),(m.breath||0)*smooth(1-m.age/.88))
}

// Sample the same bend as the lantern bearers. At a low eave the flock
// draws in towards the street axis and splits again beyond the doorway.
function ribbonPoint(m,t,side,spread){
  const u=sin(t),v=cos(t)
  const d=m.distance-.61+3.35*u
  const lane=sampleLane(m.route,d)
  const height=m.group==='band'&&m.id==='tide'?3.22:2.96
  const cross=side*v*(m.id==='tide'?1.34:.87)*spread
  const h=height+.47*cos(2*t+.43)*spread+.191*u
  return coords([...lane.p,m.p[2]],lane.yaw,0,cross,h)
}

export function duetSprites(city,m){
  const answer=activeChorus(m)
  if(!answer)return []
  const sky=m.id==='reed',live=m.calm?.32:1
  const n=m.calm?2:m.combo?7:m.stop>.3?4:2
  const row=[]
  for(let i=0;i<n;i++){
    const s=m.side*(i%2?-1:1)
    const t=m.beat*tau/9*(m.calm?.48:1)+tau*(i/n)+.32
    const scaleIn=m.combo?smooth((m.age-.081*i)/.51):1
    let spread=1
    const place=a=>ribbonPoint(m,a,s,spread)
    let p=place(t)
    if(sky&&city.airFree){
      for(let j=1;j<=6;j++){
        if(city.airFree(...p)&&city.airFree(p[0],p[1],p[2]+.15))break
        spread=1-j*.159;p=place(t)
      }
      if(!city.airFree(...p))continue
    }
    const size=answer*scaleIn*(i%3===0?1.19:.87)*(sky?.96:1.08)*(.51+.49*spread)
    if(size<.036)continue
    const a=place(t-.012),b=place(t+.012)
    const yaw=angle(a,b),pitch=clamp(tilt(a,b),-42,42),bank=s*live*(.49-.21*abs(cos(t)))
    const flap=live*sin(tau*(m.beat*(sky?1.12:.89)+i*.29))
    const trail=[]
    if(!m.calm)for(let j=0;j<=10;j++)trail.push(place(t-.032*j))
    row.push({p,yaw,pitch,bank,size,flap,trail,accent:i%3,kind:sky?'swallow':'carp'})
  }
  return row
}

function swallow(g,P,q,simple){
  const raised=.083+.183*q.flap
  const dark=q.accent===1?indigo:blue
  const beak=P(0,.267,0),neck=P(0,.143,.079),belly=P(0,.028,-.081)
  for(const s of [-1,1]){
    const chin=P(s*.073,.094,.007),tip=P(s*.457,-.117,raised-.066*q.flap)
    const elbow=P(s*.238,.09,raised),root=P(s*.069,.032,0),back=P(s*.063,-.111,0)
    const tail=P(s*.101,-.352,.045+q.flap*.024)
    g.tri(beak,neck,chin,dark)
    g.tri(beak,belly,chin,ice)
    g.tri(chin,neck,back,mint)
    g.tri(chin,back,belly,cream)
    g.tri(neck,back,P(0,-.203,0),dark)
    g.tri(chin,elbow,back,blue)
    g.tri(elbow,back,tip,ice)
    g.tri(elbow,P(s*.174,-.014,raised*.81),tip,mint)
    g.tri(P(0,-.09,.012),tail,back,mint)
    g.tri(P(0,-.086,.013),tail,P(0,-.184,.024),blue)
    if(simple)continue
    g.tri(root,elbow,P(s*.13,-.01,.009+raised*.71),ice)
    g.tri(P(0,.235,.014),P(0,.302,0),P(.023*s,.226,-.014),gold)
    g.line(P(s*.129,.098,.023+raised*.33),elbow,.008*q.size,cream)
    g.line(elbow,tip,.008*q.size,mint)
    pearl(g,P(.048*s,.169,.026),[.013,.013,.013].map(v=>v*q.size),ink,5,null,3)
  }
}
function carp(g,P,q,simple){
  const belly=q.accent===0?cream:gold
  const n=simple?5:8
  let ring
  for(const [y,w,h,k,tint] of [[.288,.015,.024,0,cream],[.232,.083,.079,0,gold],
      [.143,.117,.122,0,orange],[.034,.127,.132,.01,belly],[-.071,.107,.124,.024,gold],
      [-.19,.044,.061,.064,orange],[-.244,.021,.047,.088,cream]]){
    const rows=[]
    for(let j=0;j<n;j++)rows.push(P(w*cos(tau*j/n)+k*q.flap,y,h*sin(tau*j/n)))
    if(ring)for(let j=0;j<n;j++){
      const j1=(j+1)%n
      const c=j>n*.61?cream:j===1&&tint===gold?orange:tint
      g.quad(ring[j],ring[j1],rows[j1],rows[j],c)
    }
    ring=rows
  }
  const tail=P(.086*q.flap,-.236,0),tip=P(.179*q.flap,-.36,0)
  g.tri(P(0,.09,.093),P(.027*q.flap,-.06,.209),P(.063*q.flap,-.16,.071),orange)
  for(const s of [-1,1]){
    const end=P(.18*q.flap,-.471,s*.149)
    g.tri(tail,end,P(.149*q.flap,-.312,s*.134),orange)
    g.tri(tail,end,tip,gold)
    g.tri(P(s*.099,.114,0),P(s*.238,-.037,-.096+q.flap*.059),P(s*.114,-.046,-.039),plum)
    g.tri(P(s*.122,.057,0),P(s*.238,-.037,-.093+q.flap*.059),P(s*.197,-.074,-.085),gold)
    if(simple)continue
    g.line(tail,end,.009*q.size,cream)
    const eye=P(s*.104,.189,.042)
    pearl(g,eye,[.026,.026,.028].map(v=>v*q.size),ink,5,null,3)
    pearl(g,P(s*.119,.194,.057),[.011,.011,.011].map(v=>v*q.size),cream,5,null,3)
    g.line(P(s*.016,.274,-.014),P(s*.09,.307,-.041),.005,cream)
  }
}
export function drawDuet(g,m){
  if(!m.tier)return
  const row=duetSprites(g.city,m)
  if(!row.length)return
  for(const q of row){
    const h=frame(q.p,-q.yaw*rad,q.pitch*rad,q.bank)
    const P=(x,y,z)=>at(h,x*q.size,y*q.size,z*q.size)
    if(q.kind==='swallow')swallow(g,P,q,m.tier===1)
    else carp(g,P,q,m.tier===1)
  }
  g.flush(0)
  for(const q of row){
    const tint=q.kind==='swallow'?mint:gold
    g.glow(q.p,.57*q.size,tint,.26)
    let last=q.p
    for(let j=0;j<q.trail.length;j++){
      const p=q.trail[j],u=1-j/q.trail.length
      if(j===4||j===9)star(g,p,q.size*.065*u,tint,.81,m.time+.24*j)
      if(j)g.line(last,p,.012*q.size*u,tint,.65*u)
      last=p
    }
  }
  g.flush(2)
}

