// The umbrella is built from twelve bowed silk gores. The hems kick
// upward at the ribs, casting a brass silhouette against the night.
import {add} from '../sim.js'
import {tau,Z,rod,pearl} from './stagecraft.js'
import {lathe,polar,scale} from './pavilions.js'
import {ink,brass,gold,milk,glint,crest,oval} from './carousel-craft.js'
const {sin,cos}=Math
const span=tau/12

function silk(s,a,j){
  const {dye}=s
  const n=s.far?2:s.full?6:3,m=s.far?2:s.full?5:3
  const pt=(u,v,up=0)=>{
    const bow=sin(Math.PI*u)
    const r=.109+.676*v-.045*v**4*bow
    const w=2.134-.416*v-.029*sin(Math.PI*v)+.082*v**6
    return polar(r,a+(u-.5)*span,w+up-.055*bow*v**4+.017*bow*sin(Math.PI*v))
  }
  const tint=j%2?dye.bright:dye.light
  for(let i=0;i<n;i++){
    const u=i/n,v=(i+1)/n
    for(let k=0;k<m;k++){
      const p=k/m,q=(k+1)/m
      const shine=.664+.296*sin(Math.PI*(u*.613+.081))+.071*s.lamp
      const col=scale(tint,shine*(1.04-.234*p))
      s.quad(pt(u,p),pt(v,p),pt(v,q),pt(u,q),col)
      if(s.full&&(i===1||i===n-2)){
        const f=i===1?.073:.927
        s.line(pt(f,p,.004),pt(f,q,.004),.0037,j%2?milk:gold)
      }
    }
    s.quad(pt(u,1),pt(v,1),pt(v,1,-.029),pt(u,1,-.029),brass)
    const base=t=>polar(.691,a+(t-.5)*span,1.693)
    s.quad(base(u),base(v),pt(v,1,-.029),pt(u,1,-.029),dye.dark)
    s.line(pt(u,1),pt(v,1),s.far?.012:.006,gold)
    if(!s.far)s.line(pt(u,1,-.024),pt(v,1,-.024),.0043,milk)
  }
  for(let k=0;k<m;k++){
    s.line(pt(0,k/m,.002),pt(0,(k+1)/m,.002),.011,gold)
    if(s.full)s.line(pt(0,k/m,.009),pt(0,(k+1)/m,.009),.0036,milk)
  }
  if(s.far)return
  // Paper lantern at each upturned corner.
  const end=pt(0,1,.014),r=.012
  const tint2=scale(glint,.594+.269*s.lamp+.287*s.pulse)
  if(s.full)pearl(s,end,[r,r,r*1.8],tint2,6,null,4)
  s.halo(end,.111,tint2,.502)
}

function scallop(s,a,j){
  const {dye}=s
  const x=[-sin(a),cos(a),0],y=[cos(a),sin(a),0]
  const pos=(u,w,d=.69)=>add(add([0,0,w],x,u),y,d)
  const n=s.far?2:s.full?8:4
  const curve=(i,h)=>pos((i/n-.5)*.374,1.648-.076*sin(Math.PI*i/n)**1.542+h)
  const tint=j%2?dye.base:dye.trim
  const bulb=scale(j%2?dye.light:milk,.771+.191*s.lamp+.187*s.pulse)
  for(let i=0;i<n;i++){
    const p=curve(i,0),q=curve(i+1,0)
    const top=u=>pos(u,1.734-.023*(1-Math.abs(u)/.187))
    s.quad(curve(i,.016),curve(i+1,.016),top(.374*((i+1)/n-.5)),top(.374*(i/n-.5)),tint)
    s.quad(p,q,curve(i+1,.016),curve(i,.016),gold)
    if(!s.far)s.line(add(curve(i,.032),y,.002),add(curve(i+1,.032),y,.002),.0029,milk)
  }
  const lamp=pos(0,1.661,.703)
  if(s.far){
    oval(s,lamp,x,Z,.045,.045,bulb,7)
    s.halo(lamp,.174,bulb,.491)
    return
  }
  const gloss=scale(glint,.741+.341*s.lamp+.29*s.pulse+.241*cos((j-3)*span*3-6*s.turn))
  for(const e of [-1,1]){
    const o=pos(.148*e,1.692,.694)
    if(s.full){
      oval(s,o,x,Z,.023,.023,brass,11)
      const arc=[pos(e*.057,1.645,.695),pos(e*.083,1.684,.695),pos(e*.097,1.66,.695),
        pos(e*.08,1.646,.695),pos(e*.119,1.661,.695)]
      for(let i=1;i<arc.length;i++)s.line(arc[i-1],arc[i],.0038,gold)
      s.line(pos(e*.062,1.698,.695),pos(e*.119,1.718,.695),.0036,gold)
    }
    oval(s,add(o,y,.002),x,Z,.014,.014,gloss,s.full?9:6)
    s.halo(add(o,y,.003),.092,gloss,.456)
  }
  // Framed cloisonné plaques repeat the design on the horses' saddles.
  const n2=s.full?17:9
  oval(s,pos(0,1.661,.692),x,Z,.068,.068,gold,n2)
  oval(s,pos(0,1.661,.694),x,Z,.06,.06,dye.dark,n2)
  if(s.full){
    oval(s,pos(0,1.661,.695),x,Z,.053,.053,brass,n2)
    oval(s,pos(0,1.661,.696),x,Z,.049,.049,dye.trim,n2)
  }
  crest(s,lamp,x,Z,.042,bulb)
  s.halo(lamp,.107,bulb,.216+.127*s.lamp)
}

function chime(s,a,j){
  const x=[-sin(a),cos(a),0],y=[cos(a),sin(a),0]
  const tilt=s.motion*(.146*sin(3.201*s.wind+j)-.246*s.lift-.074*s.beat)
  const stem=[x[0]*sin(tilt),x[1]*sin(tilt),-cos(tilt)]
  const top=polar(.677,a,1.702),at=t=>add(top,stem,t)
  s.line(top,at(.08),.004,brass)
  rod(s,at(.065),at(.09),.012,.036,gold,6)
  rod(s,at(.09),at(.146),.035,.032,s.dye.light,s.full?12:6)
  rod(s,at(.146),at(.16),.032,.016,brass,6)
  s.line(at(.16),at(.237),.0097,s.dye.bright)
  if(s.full){
    for(let i=0;i<6;i++){
      const normal=add(scale(x,cos(tau*i/6)),y,sin(tau*i/6))
      s.line(add(at(.09),normal,.036),add(at(.146),normal,.033),.0023,brass)
    }
    for(let u=-1;u<=1;u++){
      s.line(at(.164),add(at(.24+.016*(1-Math.abs(u))),x,u*.012),.0037,u?gold:milk)
    }
  }
  s.halo(add(at(.11),y,.039),.135,s.dye.light,.287+.149*s.lamp)
}

function crown(s){
  const {dye}=s
  const glow=scale(glint,.661+.227*s.lamp+.286*s.pulse)
  const n=s.full?20:s.far?8:12
  lathe(s,0,0,[[.141,2.116,brass],[.145,2.134,gold],[.114,2.158,dye.trim],
    [.104,2.174,gold],[.072,2.19,brass],[.062,2.202,glow],
    [.077,2.242,glow],[.071,2.268,glow],[.046,2.293,brass],[.052,2.302,gold],
    [.033,2.313,gold],[.004,2.349]],n)
  if(!s.far){
    for(let j=0;j<10;j++){
      const a=tau*j/10-s.turn
      const chain=[polar(.062,a,2.202),polar(.077,a,2.242),polar(.071,a,2.268),polar(.046,a,2.293)]
      for(let i=1;i<4;i++)s.line(chain[i-1],chain[i],.0037,brass)
    }
    s.halo([0,0,2.326],.223,glow,.364)
  }
}

function underside(s){
  const n=s.far?12:s.full?36:18
  const {dye}=s
  const col=scale(dye.light,.251+.132*s.lamp)
  lathe(s,0,0,[[.041,1.694,ink],[.218,1.68,dye.base],[.536,1.657,brass],
    [.561,1.648,col],[.661,1.648,brass],[.692,1.66,dye.dark],[.713,1.725]],n)
  if(!s.far){
    for(let j=0;j<12;j++){
      const a=tau*j/12+s.turn
      const p=polar(.191,a,1.643),q=polar(.619,a,1.641)
      rod(s,p,q,.026,.015,brass,s.full?7:4)
      s.line(add(p,Z,-.023),add(q,Z,-.013),.005,gold)
    }
  }
}
export function canopy(s){
  underside(s)
  for(let j=0;j<12;j++){
    const a=j*span+s.turn-tau/4
    silk(s,a,j)
    scallop(s,a,j)
    if(j%4===2&&!s.far)chime(s,a-.5*span,j)
  }
  crown(s)
}
