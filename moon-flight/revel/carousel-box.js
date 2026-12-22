// Hexagonal music box, true meshing wheels and a turned spindle.
import {add,blend} from '../sim.js'
import {tau,Z,rod} from './stagecraft.js'
import {lathe,scale,polar,band} from './pavilions.js'
import {ink,leather,brass,gold,milk,glint,crest,oval} from './carousel-craft.js'
const {cos,sin}=Math

function wheel(s,o,x,y,r,teeth,phase){
  const pos=(a,d,z=0)=>add(add(add(o,x,d*r*cos(a)),Z,d*r*sin(a)),y,z)
  const rim=teeth===12?gold:brass
  const dt=tau/teeth
  for(let i=0;i<teeth;i++){
    const a=i*dt+phase,b=a+dt
    const p=pos(a,.876),q=pos(b,.876)
    const u=pos(a+dt*.055,1.104),v=pos(a+dt*.432,1.104)
    s.quad(p,q,pos(b,.676),pos(a,.676),rim)
    s.quad(p,u,v,blend(p,q,.49),rim)
    if(s.full){
      s.quad(p,u,add(u,y,-.017),add(p,y,-.017),brass)
      s.quad(u,v,add(v,y,-.017),add(u,y,-.017),milk)
      s.quad(v,blend(p,q,.49),add(blend(p,q,.49),y,-.017),add(v,y,-.017),leather)
      s.quad(pos(a,.681,.001),pos(b,.681,.001),pos(b,.739,.001),pos(a,.739,.001),milk)
    }
    if(i%2===0){
      s.quad(pos(a-.289,.181),pos(a-.116,.72),pos(a+.116,.72),pos(a+.289,.181),rim)
      if(s.full)oval(s,pos(a+.25*dt,.792,.002),x,Z,r*.052,r*.052,ink,6)
    }
  }
  oval(s,add(o,y,.001),x,Z,r*.291,r*.291,gold,teeth)
  oval(s,add(o,y,.003),x,Z,r*.197,r*.197,s.dye.jewel,8)
  if(s.full)oval(s,add(o,y,.004),x,Z,r*.084,r*.084,milk,6)
}

function wall(s,j){
  const a=tau*j/6,x=[cos(a),sin(a),0],y=[sin(a),-cos(a),0]
  const at=(u,w,d=.558)=>add(add([0,0,w],x,u),y,d)
  const panel=(r,h,d,tint)=>{
    const z=.211
    s.quad(at(-r,z-h,d),at(r,z-h,d),at(r,z+h,d),at(-r,z+h,d),tint)
  }
  panel(.324,.128,.558,s.dye.base)
  panel(.297,.119,.561,brass)
  panel(.286,.11,.563,s.dye.dark)
  if(s.far){
    if(j%2===0)for(const e of [-1,0,1]){
      const r=e?.053:.077
      oval(s,at(.151*e,.211,.571),x,Z,r,r,gold,8)
      oval(s,at(.151*e,.211,.574),x,Z,r*.59,r*.59,s.dye.dark,6)
    }
    return
  }
  const rhythm=.608+.31*s.lamp+.21*s.pulse
  const recess=scale(ink,1.413)
  if(j%2===0){
    panel(.273,.105,.564,recess)
    // 12/8 teeth, 3/2 speed ratio. Each face advances an integer
    // number of revolutions to regather neatly at the end of the tune.
    wheel(s,at(0,.211,.594),x,y,.09,12,s.turn*2)
    for(const e of [-1,1]){
      wheel(s,at(.15*e,.211,.594),x,y,.06,8,-3*s.turn)
      oval(s,at(.244*e,.211,.571),x,Z,.017,.06,s.dye.base,8)
      oval(s,at(.244*e,.211,.573),x,Z,.009,.047,scale(s.dye.light,rhythm),8)
    }
  }else{
    for(let i=-2;i<=2;i++){
      const d=.112*i
      const swatch=(w,h,col,b)=>{
        s.quad(at(d-w,.211,b),at(d,.211+h,b),at(d+w,.211,b),at(d,.211-h,b),col)
      }
      swatch(.056,.105,gold,.567)
      swatch(.05,.094,i%2?s.dye.jewel:s.dye.base,.569)
      if(!i||s.full)crest(s,at(d,.211,.572),x,Z,.035,scale(milk,rhythm))
    }
  }
  const p=at(.318,.101,.558)
  rod(s,p,add(p,Z,.22),.022,.022,gold,s.full?9:5)
  if(s.full)for(const e of [-1,1])for(const f of [-1,1]){
    const o=at(.272*e,.211+.096*f,.579)
    oval(s,o,x,Z,.0078,.0078,milk,6)
  }
}

function spindle(s){
  const {dye}=s
  if(s.far){
    lathe(s,0,0,[[.144,.452,gold],[.074,.625,dye.base],[.074,1.472,brass],[.21,1.68]],8)
    return
  }
  const trim=scale(dye.light,.42+.218*s.lamp+.093*s.pulse)
  lathe(s,0,0,[[.185,.45,brass],[.184,.488,gold],[.156,.516,dye.trim],[.135,.527,dye.base],
    [.116,.574,brass],[.112,.583,gold],[.128,.602,brass],[.108,.626,dye.dark],[.089,.669,dye.base],
    [.089,1.435,gold],[.113,1.448,brass],[.116,1.484,dye.base],[.142,1.509,brass],
    [.18,1.531,trim],[.243,1.611,gold],[.25,1.681]],s.full?24:12)
  for(let i=0;i<8;i++){
    const n=s.full?19:7
    const p=(j,w=0)=>polar(.091,tau*i/8+s.turn-2.99*j/n+w,.668+.767*j/n)
    for(let j=1;j<=n;j++){
      s.quad(p(j-1),p(j),p(j,.118),p(j-1,.118),i%2?brass:trim)
      if(s.full)s.line(p(j-1),p(j),.002,gold)
    }
  }
}

function table(s){
  const {dye}=s
  if(s.far){
    lathe(s,0,0,[[.666,-.027,dye.base],[.694,.058,gold],[.652,.101]],12,dye.dark)
    lathe(s,0,0,[[.629,.304,brass],[.721,.338,dye.base],[.724,.427,gold],[.685,.462]],16,dye.dark)
    for(let j=0;j<12;j++){
      const a=s.turn+tau*j/12
      const o=polar(.728,a,.389)
      oval(s,o,[-sin(a),cos(a),0],Z,.021,.021,glint,6)
      s.halo(o,.112,milk,.321)
    }
    return
  }
  const n=s.full?42:24
  lathe(s,0,0,[[.64,-.04,ink],[.677,.008,brass],[.693,.024,dye.trim],
    [.693,.048,gold],[.688,.055,dye.base],[.662,.081,brass],[.684,.089,gold],[.675,.104]],n,dye.dark)
  lathe(s,0,0,[[.66,.313,brass],[.681,.322,gold],[.691,.335,dye.trim],[.686,.346,dye.base],
    [.712,.367,brass],[.72,.381,dye.dark],[.72,.426,gold],[.726,.437,brass],[.714,.45,dye.trim],
    [.699,.46]],n,dye.base)
  band(s,.68,.024,.462,gold,n)
  band(s,.588,.008,.462,brass,n)
  band(s,.273,.012,.462,gold,n)
  // Running lights and gilded rays rotate with the platform.
  for(let j=0;j<36;j++){
    const a=s.turn+tau*j/36
    const y=[cos(a),sin(a),0],x=[-sin(a),cos(a),0]
    const p=polar(.721,a,.404)
    const b=.56+.32*s.lamp+.46*s.pulse+.24*cos(j*tau/3-3*s.turn)
    const r=j%3===0?.015:.01
    const c=j%3===0?glint:dye.light
    if(s.full)oval(s,p,x,Z,r+.004,r+.004,brass,9)
    oval(s,add(p,y,.002),x,Z,r,r,scale(c,b),s.full?8:5)
    if(j%3===0)s.halo(add(p,y,.004),.067,c,.291*b)
    if(j%2===1)continue
    const q=(u,d)=>polar(d,a+u,.461)
    s.quad(q(-.107,.26),q(.107,.26),q(.038,.654),q(-.038,.654),dye.trim)
    if(s.full)oval(s,polar(.62,a,.464),x,y,.013,.018,gold,5)
  }
}
export function musicBox(s){
  for(let j=0;j<6;j++)wall(s,j)
  table(s)
  spindle(s)
}
