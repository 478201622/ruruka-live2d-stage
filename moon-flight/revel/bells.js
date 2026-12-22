import {add,sub,unit,blend,smooth,clamp,rad} from '../sim.js'
import {times,cross} from '../ornaments.js'
import {space,vase,pearl,rod,star,gate,tau,Z,ice,gold,milk,sakura,lilac,sea} from './stagecraft.js'
import {mascot} from './smallfolk.js'

const {cos,sin,PI,abs,max,min,exp,floor}=Math
const dyes=[ice,sea,gold,sakura,lilac]
const lacquer=[.48,.037,.04],ebony=[.061,.014,.022],brass=[1.22,.542,.127],ivory=[1.35,1.047,.65]
const glass=[.56,1.66,2.21]
const x=i=>(i-2)*.79
const rise=i=>1.438+.121*(2-abs(i-2))
const arch=d=>2.41+.193*cos(d*1.28)
export function strike(concert,index){
  index=clamp(Math.round(index),0,4)
  const last=concert.touches.filter(e=>e.kind==='tone'&&e.age<3.8).slice(-4)
  const secret=new Set([...last.map(e=>e.index),index]).size===5
  return concert.touch('tone',{index,secret})
}
export function phrase(c){
  const found=(c.touches||[]).findLast(e=>e.kind==='tone'&&e.secret)
  return found?gate(found.age,0,.18,2.19,3.37):0
}
export function bellPositions(s,c){
  const at=space(s),last=Array(5).fill(Infinity)
  for(const e of c.touches||[])if(e.kind==='tone')last[e.index]=min(last[e.index],e.age)
  if(c.playing)for(const n of c.glass||[]){
    if(c.beat<n.beat||c.beat-n.beat>4)continue
    last[n.index]=min(last[n.index],(c.beat-n.beat)*60/c.bpm)
  }
  const secret=phrase(c)
  return dyes.map((tint,index)=>{
    const age=last[index],hit=age>2?0:exp(-2.27*age),r=.286-.009*index
    const kick=hit===0?0:sin(11.4*age)*exp(-1.83*age)
    const swing=(.058*sin(c.time*2.58-index*.72)+.258*kick+.073*secret*sin(index+c.time*6))*(c.calm?.36:1)
    const z=rise(index)+.067*kick+.087*secret
    const top=at(x(index),0,arch(x(index))-.074),dx=sin(swing)*(arch(x(index))-z)
    const p=at(x(index)+dx,0,z),tape=at(x(index)+dx+sin(swing*2)*.744,0,z-.772)
    return {index,p,r,z,tint,hit,kick,swing,top,tape,age}
  })
}

function stand(g,at,low){
  for(const d of [-1,1]){
    const foot=at(2.217*d,.012,0)
    vase(g,foot,[[0,.259],[.09,.267,ebony],[.119,.22,brass],[.22,.127,lacquer],
      [.246,.138,gold],[.274,.094,brass],[1.91,.074,lacquer],[1.96,.103,brass],
      [2.034,.082,ebony],[2.37,.082,lacquer],[2.435,.1,brass],[2.46,.028,gold],[2.514,0,brass]],low?7:12)
    rod(g,at(d*2.217,.03,1.86),at(1.71*d,.03,2.31),.032,.054,brass)
    g.line(at(2.214*d,-.066,.27),at(d*2.214,-.066,2.12),.011,brass)
    const o=at(2.482*d,0,2.29)
    g.lantern(add(o,Z,-.282),.132,sakura,d,low)
    g.line(o,add(o,Z,-.344),.007,ivory)
    for(let i=0;i<4;i++)g.line(add(o,Z,-.376),at((2.48+.034*cos(3*i))*d,.03*sin(i),1.59),.009,i%2?gold:lacquer)
  }
  const n=low?12:28
  for(let j=0;j<n;j++){
    const a=(j/n-.5)*5.16,b=((j+1)/n-.5)*5.16
    const beam=(d,h)=>at(d,0,arch(d)+h)
    rod(g,beam(a,.024),beam(b,.024),.061,.061,lacquer,8)
    g.line(at(a,-.061,arch(a)+.032),at(b,-.061,arch(b)+.032),.014,brass)
    // A twisted two-tone straw rope under the lacquered beam.
    for(let k=0;k<2;k++){
      const cord=v=>at(v,-.046+.014*cos(v*26+k*PI),arch(v)-.072+.014*sin(v*26+k*PI))
      g.line(cord(a),cord(b),.012,k?ivory:brass)
    }
  }
  for(let j=-4;j<=4;j++){
    const d=.532*j
    star(g,at(d,-.067,arch(d)+.023),j?.057:.137,gold,1,.08,.48,5,[at.dir(1),Z])
  }
}

function ornament(g,at,p,tint,i,r,low){
  const front=at.dir(0,-1),right=at.dir(1)
  const v=(x,z)=>add(add(p,right,x*r),Z,z*r)
  // Painted sun, petals and stars sit just above the front of each dome.
  const flower=(x,z,size,kind)=>{
    const o=v(x,z)
    if(kind%2)star(g,o,size*r,milk,1,.18,.31,kind===1?5:4,[right,Z])
    else{
      for(let j=0;j<5;j++){
        const a=tau*j/5
        const petal=(u,b)=>v(x+u*size*cos(b),z+u*size*sin(b))
        g.quad(o,petal(.61,a-.54),petal(1,a),petal(.61,a+.54),milk)
      }
      star(g,add(o,front,.003),size*r*.3,brass,1,.33,.68,5,[right,Z])
    }
  }
  flower(0,0,.257,i)
  if(!low){flower(-.483,-.178,.113,i+1);flower(.42,.21,.137,i+1)}
}
function cords(g,at,q,low){
  const {p,r,top,tape,swing,hit,index:i,tint}=q
  const X=at.dir(1),Y=at.dir(0,1)
  const cap=add(p,Z,r*.914)
  g.line(top,cap,.009,ivory)
  pearl(g,top,[.046,.046,.055],gold,7)
  pearl(g,cap,[r*.193,r*.193,r*.128],brass,8)
  const hammer=add(p,at.dir(.27*sin(swing*2),0,-.18))
  g.line(cap,hammer,.0097,brass)
  pearl(g,hammer,[.038,.038,.051],gold,8)
  const start=add(hammer,at.dir(.24*sin(swing*1.7),0,-.174))
  g.line(hammer,start,.0089,brass)
  const w=add(times(X,.079),Z,.091*swing)
  g.quad(sub(start,w),add(start,w),add(tape,w),sub(tape,w),times(tint,.51+.19*hit))
  g.line(sub(start,w),sub(tape,w),.008,ivory);g.line(add(start,w),add(tape,w),.008,ivory)
  for(let j=0;j<=2;j++){
    const f=.29+j*.2,pt=add(blend(start,tape,f),Y,-.005)
    star(g,pt,.024+.008*j,milk,1,PI*.5+j*.24,.42,4,[X,Z])
  }
  g.line(sub(tape,w),add(tape,w),.014,gold)
  const lip=add(p,Z,-r*.408)
  g.ring(lip,times(X,.963*r),times(Y,.963*r),.011,gold,1,low?14:32)
  g.ring(add(lip,Z,r*.116),times(X,.987*r),times(Y,.987*r),.005,tint,1,low?14:32)
  const face=add(add(p,Y,-r*.968),Z,r*.146)
  ornament(g,at,face,tint,i,r,low)
}
function dome(g,at,q,low){
  const {p,r,tint,hit}=q
  const N=low?12:24,M=low?5:9
  for(let i=0;i<N;i++){
    let prev
    for(let j=0;j<=M;j++){
      const f=j/M,a=f*1.96
      const angle=(i+.5)*tau/N
      const shape=k=>add(p,at.dir(r*cos(tau*k/N)*sin(a),r*sin(tau*k/N)*sin(a),r*.968*cos(a)))
      const row=[shape(i),shape(i+1)]
      if(j){
        const edge=abs(cos(angle)*sin(a))
        const sheen=.096+.41*edge**3+.164*(1-f)+.095*hit
        const col=blend(tint,glass,(1-f)*.63)
        g.quad(prev[0],prev[1],row[1],row[0],col,sheen)
        if((i===floor(.614*N)||i===floor(.867*N))&&j>2&&j<M-1)g.line(row[0],prev[0],.011,milk,.68)
      }
      prev=row
    }
  }
}
function music(g,at,q,c){
  const {p,r,tint,hit,age,index}=q
  const f=.66+.34*cos(c.time*2.46+index),X=at.dir(1),Y=at.dir(0,1)
  const k=c.calm?.48:1
  g.glow(p,r*2.47,tint,.166*f+hit*.9*k)
  const floor=at(x(index),0,.014)
  g.disk(floor,times(X,.58),times(Y,.61),tint,.094+hit*.53*k)
  if(age>2)return
  const a=(1-smooth(age*.59))*k
  const ring=r+.58*(1-exp(-3.49*age))
  const o=add(p,Z,.41*age)
  g.ring(o,times(X,ring),times(Z,ring),.008,tint,a*.53,36)
  for(let j=0;j<(c.light?8:18);j++){
    const u=tau*j/18-.34*age
    const t=age*(.68+.32*cos(j*37))
    const v=add(p,at.dir(cos(u)*ring,.29*sin(u),sin(u)*ring+t-.33*t*t))
    g.glow(v,.117,milk,a)
    if(j%3===0)star(g,v,.047,tint,a,u,.35)
  }
}
export function drawBells(g,s,c){
  const at=space(s),all=bellPositions(s,c),e=phrase(c),low=c.light
  if(c.far){
    for(const {p,tint} of all)g.lantern(p,.176,tint,0,true)
    g.flush(0)
    for(const {p,tint} of all)g.glow(p,.89,tint,.42)
    g.flush(2);return
  }
  stand(g,at,low)
  for(const q of all)cords(g,at,q,low)
  for(const d of [-1,1]){
    const fav=all[d<0?0:4].hit
    const beat=c.playing?c.beat:c.time*.78
    const hop=(.017+.031*c.energy+.11*fav+.205*e)*max(0,sin(PI*beat+d*1.03))
    const o=at(1.923*d,-.276,.023)
    const t=c.time+d*1.25
    mascot(g,o,s.yaw+14*d,'rabbit',{s:.88,t,hop,look:d*(.38+.29*cos(t)),wave:.385+.386*sin(2*t)+.4*e,cheer:max(fav,e),bib:d<0?[.053,.47,.72]:[1.46,.107,.14],low})
  }
  g.flush(0)
  for(const q of all)dome(g,at,q,low)
  for(const d of [-1,1])g.disk(at(1.923*d,-.276,.014),at.dir(.43),at.dir(0,.29),[.006,.008,.012],.65)
  g.flush(1)
  for(const q of all)music(g,at,q,c)
  if(e>0){
    const n=c.light?46:97
    for(let i=0;i<n;i++){
      const u=i/n,a=tau*2*u+c.time*3
      const y=sin(a)*.25,h=.48+.18*cos(a)+.25*sin(PI*u)
      const p=at((u-.5)*4.28,-.33+y,h),col=dyes[floor(u*5)]
      g.glow(p,.136,col,e*(.83+.1*sin(i)))
      if(i%6===0)star(g,p,.096,milk,e,a,.37)
    }
  }
  g.flush(2)
}
