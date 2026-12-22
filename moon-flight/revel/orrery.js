import {add,blend,clamp,smooth,random,rad} from '../sim.js'
import {times} from '../ornaments.js'
import {space,gate,vase,pearl,rod,star,wave,milk,gold,sea,sakura,lilac,ice,Z,tau} from './stagecraft.js'
import {crane} from './origami.js'

const {sin,cos,max,min,abs,exp,PI}=Math
const ink=[.013,.033,.092],cobalt=[.024,.103,.217],brass=[.92,.41,.069],sun=[3.41,1.84,.43],ivory=[1.73,1.27,.721],copper=[.39,.137,.041]
const colors=[sakura,sea,gold,ice]
const point=(o,a,b,r,t)=>add(add(o,a,r*cos(t)),b,r*sin(t))
export function instrument(s,c){
  const t=c.time,b=c.beat,k=c.calm?.36:1,at=space(s)
  let spin=0,charge=0
  for(const q of c.touches||[])if(q.kind==='orbit'){
    const f=gate(q.age,0,.34,1.38,3.46)
    spin+=(q.x<0?-1:1)*f
    charge=max(charge,f)
  }
  spin=clamp(spin,-1.8,1.8)
  const energy=c.energy,open=gate(b,0,8,42,48)
  const burst=gate(b,32,40,43,47)
  const pace=k*(t*.27+tau*smooth(b/48)+spin*.72)
  const origin=at(0,0,1.43+.086*sin(t*1.26)*k+.14*energy+.081*charge)
  const strike=c.playing?exp(-2.67*(b%8)):0
  const rings=colors.map((color,i)=>{
    const turn=i*1.164+pace*(i%2?1:-1)*.72+spin*.356
    const tilt=(.34+.274*i)+.311*sin(.65*t+i*2.9)*k+.453*k*open+.31*spin
    const a=at.dir(cos(turn),sin(turn),0),b=at.dir(-sin(turn)*cos(tilt),cos(turn)*cos(tilt),sin(tilt))
    const radius=.559+i*.19+(.048+.042*i)*(energy+.4*charge)
    const phase=i*1.813+(i%2?-1:1)*(t*k*(.87-i*.117)+tau*(4-i)*smooth(c.beat/48)+spin*1.63)
    const size=[.075,.11,.149,.095][i]
    return {a,b,radius,color,phase,size,p:point(origin,a,b,radius,phase)}
  })
  return {at,origin,rings,energy,pace,spin,burst,open,charge,strike}
}

function dial(g,d,low){
  const {at,pace,energy}=d
  const foot=at()
  vase(g,foot,[[0,1.05],[.041,1.119,ink],[.074,1.12,brass],[.116,1.078,ink],[.128,1.06,gold],
    [.129,.473,cobalt],[.162,.438,copper],[.178,.464,ivory],[.225,.43,ink],[.287,.31,cobalt],
    [.302,.324,brass],[.354,.285,ivory],[.431,.114,ink],[.504,.095,brass],[.53,0,gold]],low?20:44)
  const o=at(0,0,.142)
  for(let j=0;j<48;j++){
    const a=j*tau/48+pace*.47
    g.line(g.around(o,j%4?.958:.845,a),g.around(o,1.043,a),j%4?.004:.011,j%4?brass:gold)
    if(j%4===0){
      const p=g.around(o,.742,a,.014)
      star(g,p,.077,milk,1,a,.31,4,[[1,0,0],[0,1,0]])
    }
  }
  for(let i=0;i<4;i++){
    const a=i*PI*.5+PI*.25
    const x=cos(a),y=sin(a),v=(r,z)=>at(x*r,y*r,z)
    rod(g,v(.585,.134),v(1.246,.501),.128,.063,copper,7)
    rod(g,v(1.246,.501),v(1.41,.84),.071,.041,brass,7)
    rod(g,v(1.41,.84),v(1.39,.993),.041,.067,copper,7)
    const top=v(1.39,1.034)
    const tint=colors[i]
    pearl(g,top,[.084,.084,.104],tint,9)
    g.ring(top,[.113,0,0],[0,.113,0],.011,gold,1,16)
    g.line(v(1.39,1.185),v(1.39,1.85),.0038,brass)
    star(g,v(1.39,1.871+.056*sin(pace*4+i)),.083,tint,1,pace,.25)
  }
  for(let j=0;j<3;j++){
    const n=24+j*6,r=.405+j*.061,center=at(0,0,.219+j*.082)
    const turning=pace*(j%2?1:-1)
    g.ring(center,[r,0,0],[0,r,0],.027,copper,1,n*2)
    for(let i=0;i<n;i++){
      const a=i*tau/n+turning
      const p=(k,u)=>g.around(center,r+k,a+u*tau/n)
      g.quad(p(0,0),p(.069,.094),p(.069,.497),p(0,.58),i%4?brass:ivory)
    }
  }
}
function hoop(g,origin,ring,i,low){
  const {a,b,radius,p,size,color,phase}=ring
  const n=low?32:68
  const v=(k,r)=>point(origin,a,b,radius+r,k*tau/n)
  for(let j=0;j<n;j++){
    g.quad(v(j,-.013),v(j+1,-.013),v(j+1,.018),v(j,.018),j%3===0?ivory:brass)
    if(j%2===0)g.line(v(j,-.018),v(j,j%6?.033:.067),.0054,sun)
  }
  g.ring(origin,times(a,radius-.028),times(b,radius-.028),.006,ivory,1,n)
  pearl(g,p,[size,size,size],color,low?7:15)
  if(i===2||i===1){
    g.ring(p,times(a,size*1.56),times(b,size*1.56),.014,ivory,1,26)
    g.ring(p,times(a,size*1.32),times(b,size*1.32),.006,brass,1,26)
  }
  const axis=point(origin,a,b,radius,phase+PI)
  pearl(g,axis,[.05,.05,.05],ivory,7)
  g.line(axis,origin,.005,brass)
  if(i===2)g.line(p,origin,.009,gold)
}
function moon(g,d,low){
  const {origin:o,at,pace,energy,charge,strike}=d
  const r=.289+.028*energy+.039*charge
  const X=at.dir(1),Y=at.dir(0,1)
  const row=(u,v)=>add(o,at.dir(cos(u)*cos(v)*r,sin(u)*cos(v)*r,sin(v)*r))
  const n=low?16:32
  for(let j=1;j<=n*.5;j++){
    const a=PI*(j/(n*.5)-.5),b=a-tau/n
    for(let i=0;i<n;i++){
      const u=i*tau/n+pace*.164,v=u+tau/n
      const phase=cos(u+pace*.69-.765)*cos(a)+.31*sin(a)
      const tint=blend(cobalt,sun,smooth((phase+.135)/.261))
      const col=times(tint,.88+.132*abs(sin(57*i-j*31))+.21*strike)
      g.quad(row(u,a),row(v,a),row(v,b),row(u,b),col)
    }
  }
  g.ring(o,times(X,r+.083),times(Z,r+.083),.013,ivory,1,42)
  for(let i=0;i<16;i++){
    const u=tau*i/16+pace*.4
    g.line(point(o,X,Z,r+.074,u),point(o,X,Z,r+(i%2?.106:.169),u),i%2?.006:.011,gold)
  }
}
function constellations(g,d,c){
  const {at,origin,rings,pace,open,burst,energy,charge,strike}=d
  const tint=charge>.4?sakura:gold
  const lite=c.light||c.calm
  const rng=random(423)
  for(const {p,a,b,size,radius,phase,color} of rings){
    g.glow(p,size*3.73,color,.461+.31*strike+.37*charge)
    let last=p
    for(let j=1;j<=(lite?13:31);j++){
      const f=j/(lite?13:31)
      const q=point(origin,a,b,radius,phase-1.93*f)
      const k=(1-f)*(.34+energy+.29*charge)
      g.line(last,q,.013,color,k)
      if(j%2)g.glow(q,.131,color,k*.67)
      last=q
    }
  }
  const spark=alpha=>alpha*(c.calm?.43:1)
  g.glow(origin,1.391,sun,spark(.214+strike*.26))
  for(let j=0;j<7;j++){
    const n=6+j%4
    let last
    for(let i=0;i<n;i++){
      const h=.65+1.694*rng(),theta=j*tau/7+.69*i/n+pace*.17
      const r=(1.47+.74*open+.28*charge)+.17*rng()
      const point=at(r*cos(theta),r*sin(theta),h)
      const k=(.58+.38*sin(c.time*1.85+j+i))*(.29+.55*open+.59*charge)*(sin(theta)<-.31?.38:.71)
      if(last)g.line(last,point,.005,i%2?ice:gold,spark(k*.64))
      g.glow(point,.142,milk,spark(k))
      if(i%3===0)star(g,point,.028+.041*k,tint,spark(k),pace,.23)
      last=point
    }
  }
  g.disk(at(0,0,.021),at.dir(2.27),at.dir(0,2.27),ice,spark(.17+energy*.21))
  for(let j=0;j<3;j++){
    const t=c.playing?((c.beat+j*2.6)%8)/8:0
    if(t>0)wave(g,at(0,0,.017),1.21+t*1.96,.008,gold,spark(energy*(1-t)))
  }
  for(const q of (c.touches||[]).slice(-4)){
    if(q.kind!=='orbit'||q.age>3.5)continue
    const t=q.age,k=gate(t,0,.11,1.29,3.42)
    for(let j=0;j<(lite?22:57);j++){
      const u=j*tau/28+t*2.37,r=(.51+t*.68)*(1+.137*cos(5*u))
      const o=add(origin,at.dir(cos(u)*r,sin(j*.6+t)*.33,sin(u)*r*.72))
      g.glow(o,.152,colors[j%4],spark(k))
      if(j%6===0)star(g,o,.061,milk,k,u,.24)
    }
  }
}
export function drawOrrery(g,s,c){
  const d=instrument(s,c),{at,origin,rings,pace,energy,charge}=d
  if(c.far){
    g.ring(origin,at.dir(1.113),Z,.032,gold,1,19)
    pearl(g,origin,[.268,.268,.268],milk,6)
    g.flush(0);g.glow(origin,1.73,gold,.58);g.flush(2)
    return
  }
  dial(g,d,c.light)
  moon(g,d,c.light)
  for(const [i,ring] of rings.entries())hoop(g,origin,ring,i,c.light)
  const f=max(energy,charge)
  for(let i=0;i<4;i++){
    const a=pace*1.79+PI*i*.5,r=1.58+.29*f
    const z=1.61+.55*sin(1.82*c.time+i)+.32*f
    const o=at(r*cos(a),r*sin(a),z)
    crane(g,o,s.yaw-a/rad,(.113+.136*f)*(i%2?.79:1),sin(c.time*6.91+i*.9),i%2?gold:milk)
  }
  g.flush(0)
  constellations(g,d,c)
  g.flush(2)
}
