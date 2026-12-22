// Padded festival coats, stitched to follow the belly through each stroke.
import {add,blend,sub,unit} from '../sim.js'
import {at,scale,cross,X,Y,Z} from './choreo.js'
import {tau} from './stagecraft.js'
import {gold,pearl,round,panel} from './procession-cats-paper.js'

const {sin,cos,min,max}=Math
export const milk=[1.755,1.369,.833],ivory=[1.88,1.681,1.307],umber=[.062,.022,.024]
export const coats=[
  {fur:[.945,.296,.103],shade:[.224,.055,.023],mask:[.101,.033,.027],
    cloth:[1.46,.066,.043],hem:[.534,.016,.029],leaf:[.105,.932,.16],bright:[.98,1.935,.31]},
  {fur:[1.693,.681,.188],shade:[.459,.134,.035],mask:[.154,.04,.019],
    cloth:[.026,.775,.689],hem:[.027,.166,.227],leaf:[.023,.678,.433],bright:[.566,2.041,1.099]},
  {fur:[.383,.328,.373],shade:[.114,.087,.163],mask:[.039,.032,.074],
    cloth:[.371,.133,.923],hem:[.111,.035,.271],leaf:[2.05,.291,.045],bright:[3.03,1.254,.226]}
]
const sides=[-1,1]

function tail(g,p,k,c){
  const pts=p.tail,rows=[]
  for(const i of k>1?[0,1,2,3,4,5,6,7,8,9]:[0,2,5,7,9]){
    const dir=unit(sub(pts[min(9,i+1)],pts[max(0,i-1)]))
    const x=unit(cross(dir,X)),r=.042+.068*sin(Math.PI*(i+.35)/9.45)
    rows.push([pts[i],scale(x,r),scale(cross(dir,x),r*.922)])
  }
  g.shell(rows,(j,i)=>{
    if(j>=rows.length-3)return c.mask
    if(j===rows.length-4||j===1)return c.shade
    return i===1?milk:c.fur
  },[4,6,9,12][k])
}

// A round embroidered badge at the back remains visible from the parade tail.
function badge(g,p,k,c){
  const f=panel(p.torso,0,-.214,.026,Math.PI)
  const n=k>2?20:12
  const row=(y,r)=>[at(f,0,y,0),scale(f.x,r),scale(f.z,-r)]
  g.shell([row(-.075,.136),row(.001,.126)],c.hem,n,false)
  round(g,f,0,.002,0,.126,.126,c.hem,n)
  round(g,f,0,.005,0,.114,.114,gold,n)
  round(g,f,0,.007,0,.104,.104,c.cloth,n)
  const count=[3,4,5][p.variant]
  for(let i=0;i<count;i++){
    const a=tau*i/count+.36
    const pt=(r,b,y)=>at(f,cos(a+b)*r,y,sin(a+b)*r)
    const tip=pt(.093,0,.011)
    g.quad(pt(.013,0,.011),pt(.06,.433,.011),tip,pt(.06,-.433,.011),milk)
    g.paint(pt(.032,0,.014),pt(.082,0,.014),.002,c.hem)
  }
  round(g,f,0,.016,0,.023,.023,gold,8)
  if(k===3)for(let j=0;j<16;j++){
    const t=tau*j/16
    round(g,f,.118*cos(t),.011,.118*sin(t),.005,.005,pearl,4)
  }
}

function coat(g,p,k,c){
  const f=p.torso,b=p.belly
  const row=(z,w,d)=>[at(f,0,0,z),scale(f.x,w),scale(f.y,d)]
  const rows=[row(-.254,.093,.101),row(-.206,.176,.161),row(-.116,.227,.194),
    row(-.012,.238,.211),row(.079,.221,.192),row(.157,.171,.141),row(.198,.113,.115)]
  const profile=k<2?[rows[0],rows[2],rows[4],rows[6]]:rows
  g.shell(profile,(j,i,n)=>{
    if(j===0)return c.shade
    const s=sin((i+.5)*tau/n)
    return s>.578?milk:s>.196?c.hem:c.cloth
  },[5,8,14,20][k])
  if(k>1){
    badge(g,p,k,c)
    const hem=[row(-.184,.195,.171),row(-.166,.213,.19),row(-.144,.218,.191)]
    g.shell(hem,(j,i)=>j===0||i%3===0?gold:c.hem,16,false)
    for(const s of sides){
      const seam=(z,x,d)=>at(f,x*s,d,z)
      const q=[seam(.136,.139,.139),seam(.052,.204,.121),seam(-.057,.21,.12),seam(-.166,.163,.139)]
      for(let j=1;j<q.length;j++){
        g.paint(q[j-1],q[j],.014,c.hem)
        g.paint(q[j-1],q[j],.005,gold)
        if(k===3)g.gem(blend(q[j-1],q[j],.44),.012,pearl)
      }
    }
  }
  if(k)g.ellipsoid(b.p,scale(b.x,b.w),scale(b.y,b.d),scale(b.z,b.h),milk,[0,7,9,16][k],[0,3,5,7][k])
  else g.shell([[-1,.21],[-.48,.85],[.34,.968],[1,.26]].map(([z,r])=>
    [at(b,0,0,b.h*z),scale(b.x,b.w*r),scale(b.y,b.d*r)]),milk,5)
  if(!k)return
  if(k>1){
    const knot=panel(f,0,.232,.118)
    const pt=(...v)=>at(knot,...v)
    for(const s of sides){
      const rim=pt(s*.155,-.047,.002)
      g.paint(pt(s*.041,0,.004),rim,.017,c.hem)
      g.paint(pt(s*.041,0,.007),rim,.007,gold)
      const wing=pt(s*.071,.006,.024)
      g.tri(knot.p,wing,pt(s*.062,.008,-.018),c.cloth)
      g.paint(wing,pt(s*.062,.008,-.018),.003,gold)
      if(k===3){
        g.paint(pt(s*.01,.008,.002),pt(s*.053,.009,.009),.0024,milk)
        const tip=pt(.04*s+.012*sin(p.idle),.032,-.046)
        g.tri(knot.p,add(tip,f.x,-.011),add(tip,f.x,.011),c.cloth)
        g.paint(add(tip,f.x,-.011),add(tip,f.x,.011),.0026,pearl)
      }
    }
    g.gem(pt(0,.011,0),.023,gold)
    round(g,knot,0,.035,0,.008,.008,c.hem,4)
  }
  const spot=panel(b,0,b.d+.004,-.018)
  round(g,spot,0,0,0,.023,.014,c.shade,6)
  if(k>1){
    round(g,spot,0,.003,-.002,.014,.008,c.fur,6)
    if(k===3)for(let i=0;i<8;i++){
      const t=tau*i/8
      const ray=d=>at(spot,d*cos(t),.001-d*d*1.7,d*sin(t))
      g.paint(ray(.036),ray(.047+.019*p.pulse),.003,p.pulse>.41?gold:ivory)
    }
    for(const s of sides){
      // Short stitches make the lacquer edging legible while the belly moves.
      const point=t=>at(b,b.w*.802*cos(t)*s,b.d*.607+.005,b.h*.802*sin(t))
      for(let i=0;i<10;i++){
        const u=-1.519+i*.28
        g.paint(point(u),point(u+.159),.004,c.fur)
      }
    }
  }
}

function boots(g,p,k,c){
  for(const f of p.feet){
    const {side,hip,knee,paw}=f,n=[4,5,6,8][k]
    if(k){
      g.rod(hip,knee,.093,c.fur,.069,n,false)
      g.rod(knee,paw,.071,c.shade,.054,n,false)
      if(k>1){
        g.ellipsoid(knee,scale(X,.076),scale(Y,.076),scale(Z,.077),c.fur,n,3)
        g.rod(blend(knee,paw,.37),blend(knee,paw,.537),.073,c.hem,.067,n,false)
        g.rod(blend(knee,paw,.365),blend(knee,paw,.436),.0735,gold,.071,n,false)
      }
      g.ellipsoid(paw,scale(X,.084),scale(Y,.116),scale(Z,.058),c.mask,n,k===3?5:3)
      if(k===3)for(let i=-1;i<=1;i++){
        const toe=add(paw,[.039*i+.006*side,.079-.007*i*i,-.006])
        g.ellipsoid(toe,scale(X,.032),scale(Y,.038),scale(Z,.037),c.shade,5,3)
      }
    }else{
      g.rod(hip,paw,.084,c.shade,.064,4,false)
      g.shell([[add(paw,Z,-.058),scale(X,.064),scale(Y,.09)],
        [add(paw,Z,.029),scale(X,.083),scale(Y,.123)]],c.mask,4)
    }
  }
}

function sleeves(g,p,k,c){
  for(const hand of p.hands){
    const {shoulder:a,elbow:b,paw}=hand,n=[4,5,7,9][k]
    g.rod(a,b,.089,c.cloth,.073,n,false)
    g.rod(b,paw,.069,c.shade,.042,n,false)
    if(!k){g.gem(paw,.071,c.mask);continue}
    if(k>1){
      g.ellipsoid(b,scale(X,.073),scale(Y,.073),scale(Z,.073),c.cloth,n,3)
      const q=t=>blend(b,paw,t)
      g.rod(q(.08),q(.446),.078,c.hem,.074,n,false)
      for(const t of [.107,.365])g.rod(q(t),q(t+.066),.079,gold,.078,n,false)
      if(k===3)for(let i=0;i<4;i++){
        const t=tau*i/4
        g.gem(add(q(.277),[.055*cos(t),-.004,.063*sin(t)]),.014,milk)
      }
    }
    g.ellipsoid(paw,scale(X,.068),scale(Y,.058),scale(Z,.072),c.mask,n,k>1?4:3)
    if(k>1){
      const s=hand.side
      for(const i of [-1,0,1]){
        const toe=add(paw,[(-.047+.01*i*i)*s,.018,.036*i])
        if(k===3)g.ellipsoid(toe,scale(X,.034),scale(Y,.038),scale(Z,.029),c.shade,6,3)
        g.paint(add(toe,[.006*s,.039,-.005]),add(toe,[-.014*s,.032,.005]),.0035,milk)
      }
    }
  }
}

export function drummer(g,p,k,c){
  tail(g,p,k,c)
  boots(g,p,k,c)
  coat(g,p,k,c)
  sleeves(g,p,k,c)
}
