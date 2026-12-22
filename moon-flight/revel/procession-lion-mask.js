// Painted lion masks • eyes, ears and the hinged jaw share the head frame.
// +Y faces the direction of travel. All hair and silk bend in this local frame.
import {add,sub,unit,blend,mix,PI} from '../sim.js'
import {Z,at,scale,axis,cross} from './choreo.js'
import {blossom} from './costume.js'
import {tau} from './stagecraft.js'

const {sin,cos}=Math
const ring=(o,x,y,r,h=r)=>[o,scale(x,r),scale(y,h)]

function band(g,n,path,a,b,color){
  let left=path(0,a),right=path(0,b)
  for(let i=1;i<=n;i++){
    const l=path(i/n,a),r=path(i/n,b)
    g.quad(left,right,r,l,color)
    left=l;right=r
  }
}
function spot(g,o,x,z,r,color,n=8){
  let last=add(o,x,r)
  for(let j=1;j<=n;j++){
    const a=j*tau/n,next=add(o,axis(x,z,r*cos(a),r*sin(a)))
    g.tri(o,last,next,color)
    last=next
  }
}
function tuft(g,a,b,c,w,x,color){
  const {tier}=g
  if(tier<2){
    g.tri(add(a,x,w),sub(a,scale(x,w)),c,color)
    if(tier>0)g.tri(add(b,x,w),a,c,scale(color,.823))
    return
  }
  const side=unit(cross(x,sub(c,a)))
  const row=(o,r)=>ring(o,x,side,w*r,.73*w*r)
  const rows=tier===3?[row(a,.58),row(b,1),row(blend(b,c,.54),.777),row(c,.062)]:
    [row(a,.71),row(b,1),row(c,.03)]
  g.shell(rows,color,tier===3?5:4,false)
}
function eye(g,p,s){
  const {tier,N}=g,h=p.head
  const {cloth,shade,velvet,wool,fleece,gold,sun,bronze,ink,pupil,stone,milk}=g.painting
  const n=unit(add(axis(h.x,h.y,.254*s,1),h.z,.091))
  const x=unit(cross(n,h.z)),z=cross(x,n)
  const base=at(h,.192*s,.203,.073)
  const pt=(u,v,d)=>add(add(base,axis(x,z,u,v)),n,d)
  const rim=tier===0?[[-.061,.182,cloth],[.046,.19,gold],[.059,.158,wool],[.083,.124,wool]]:
    tier===1?[[-.082,.181,cloth],[.019,.193,gold],[.048,.179,velvet],[.058,.156,wool],[.082,.106,milk]]:
    [[-.095,.157,shade],[-.024,.192,cloth],[.009,.194,gold],[.021,.197,fleece],[.041,.186,wool],
    [.054,.173,bronze],[.059,.164,ink],[.066,.151,gold],[.071,.142,milk],[.086,.111,wool],[.09,.049,wool]]
  const sides=N(8,10,14,23)
  g.shell(rim.map(([d,r])=>ring(pt(0,0,d),x,z,r)),j=>rim[j][2],sides)
  const focus=.025*p.gaze-.008*s
  const center=(u,v,r)=>pt(focus+u,v-.006,r)
  const iris=tier<2?[[.076,.118,ink],[.086,.109,stone],[.092,.092,pupil],[.102,.082,pupil]]:
    [[.077,.119,ink],[.09,.119,ink],[.094,.109,gold],[.098,.096,stone],[.103,.089,pupil],[.114,.061,pupil]]
  const blink=tier<2?.111+.889*p.blink:1
  g.shell(iris.map(([d,r])=>ring(center(0,0,d),x,z,r,r*blink)),j=>iris[j][2],sides)
  const shine=center(-.033,.042*blink,.117)
  spot(g,shine,x,z,.028*blink,milk,N(4,5,8,12))
  if(tier>=2){
    spot(g,center(.044,-.034,.117),x,z,.013,stone)
    spot(g,center(.006,.071,.117),x,z,.009,milk)
    if(p.blink<.998){
      const path=(u,v)=>{
        const a=PI*(u-.5)
        return pt(.158*sin(a),.155*v*cos(a),.126+.003*v-.008*sin(a)**2)
      }
      const top=-.143+1.143*p.blink,bottom=-.143-.857*p.blink
      const c=N(0,0,8,13)
      band(g,c,path,top,1,cloth)
      band(g,c,path,-1,bottom,shade)
      band(g,c,(u,v)=>add(path(u,v),n,.0023),top,top+.107,gold)
      band(g,c,(u,v)=>add(path(u,v),n,.0029),top-.059,top,ink)
    }
  }
  const radial=(a,r,d)=>pt(s*r*cos(a),r*sin(a),d)
  const count=N(3,5,7,10)
  for(let j=0;j<count;j++){
    const u=(j+.37)/count,a=-.213+2.987*u
    const tangent=axis(x,z,-s*sin(a),cos(a))
    const brow=.239+.051*sin(PI*u)+p.amp*(.016*sin(4.623*p.t+u*4)-.043*(1-p.blink))
    const tip=add(radial(a,brow,.031),x,s*(.032-.028*u))
    tuft(g,radial(a,.154,.021),radial(a,.216,.049),tip,N(.077,.064,.051,.044),tangent,j%3?wool:fleece)
  }
  if(tier===3)for(let i=0;i<8;i++)g.gem(radial(PI*(1.089+.102*i),.18,.046),.011,i%2?sun:gold)
}
function ears(g,p,s){
  const {tier,N}=g,h=p.head
  const {shade,cloth,fleece,wool,sun,velvet,gold,stone}=g.painting
  const flap=p.amp*.133*sin(7.411*p.t+s)+.216*p.front.impact+.158*p.front.coil
  const a=.681+flap,n=axis(h.y,h.x,cos(a),s*sin(a))
  const right=cross(n,h.z),z=axis(h.z,right,cos(.41),s*sin(.41)),x=cross(n,z)
  const o=add(at(h,s*.331,-.024,.128),z,.129)
  const pt=(r,v,d)=>add(add(o,axis(x,z,r,v)),n,d)
  const rims=tier<2?[[-.059,.68,shade],[-.014,1,gold],[.024,.878,wool],[.044,.696,shade],[.037,.518,cloth]]:
    [[-.081,.514,velvet],[-.067,.841,cloth],[-.029,1,gold],[.017,1,wool],
    [.041,.869,fleece],[.038,.77,shade],[.019,.422,cloth]]
  g.shell(rims.map(([d,r])=>ring(pt(0,0,d),x,z,.139*r,.169*r)),j=>rims[j][2],N(5,7,12,16))
  if(tier>=2){
    band(g,N(0,0,10,18),(u,v)=>{
      const a=PI*u*1.681,r=.081*(1-u*.726)+v
      return pt(s*r*cos(a),r*sin(a)*1.24,.043)
    },-.009,.009,sun)
    g.gem(pt(-s*.014,.002,.056),.019,stone)
    if(tier===3)for(let j=0;j<4;j++){
      const a=j*.646
      tuft(g,pt(s*.101*cos(a),.126*sin(a),0),pt(s*.145*cos(a),.162*sin(a),.014),
        pt(s*.169*cos(a),.206*sin(a),.007),.031,x,wool)
    }
  }
}

function crown(g,p){
  const {tier,N}=g,h=p.head
  const {shade,cloth,wool,trim,velvet,stone,bronze,gold,sun}=g.painting
  const horn=tier<2?[[.281,.014,.124,cloth],[.367,-.026,.084,gold],[.555,-.21,.008,sun]]:
    [[.269,.036,.116,shade],[.324,.016,.129,gold],[.357,.009,.129,velvet],
    [.378,-.004,.103,cloth],[.419,-.018,.081,gold],[.438,-.03,.094,bronze],
    [.455,-.048,.078,gold],[.512,-.11,.054,sun],[.578,-.208,.004,sun]]
  g.shell(horn.map(([z,y,r])=>ring(at(h,0,y,z),h.x,h.y,r,.9*r)),j=>horn[j][3],N(5,7,8,12))
  const n=unit(axis(h.y,h.z,1,.301)),z=cross(h.x,n)
  const o=at(h,0,.201,.294)
  const pt=(x,v,d)=>add(add(o,axis(h.x,z,x,v)),n,d)
  const crest=tier<2?[[-.074,.119,gold],[.031,.091,stone]]:
    [[-.103,.09,shade],[-.011,.121,gold],[.011,.118,sun],[.034,.099,velvet],[.038,.078,trim]]
  g.shell(crest.map(([d,r])=>ring(pt(0,0,d),h.x,z,r)),j=>crest[j][2],N(6,9,14,19))
  if(tier>=2){
    if(p.variant){
      // Pearl crescent in blue enamel.
      band(g,18,(u,v)=>{
        const a=u*PI*1.528+.166,r=.059-v*.031*sin(PI*u)
        return pt(r*cos(a),r*sin(a),.041)
      },0,1,wool)
      g.gem(pt(.025,-.019,.052),.023,sun)
    }else{
      blossom(g,(x,y)=>pt(x,y,.044),.073,wool,.328+.115*sin(2.9*p.t))
      g.gem(pt(0,0,.05),.021,gold)
    }
  }
  g.light(pt(0,0,.069),.147,stone,.179)
  if(tier>=1)for(const s of [-1,1]){
    const bob=.027*p.amp*sin(5.997*p.t+s)+.037*p.front.impact
    const end=at(h,s*(.17+bob),.022,.417+bob)
    g.rod(at(h,s*.104,.094,.259),end,.012,gold,.008,5,false)
    g.ellipsoid(end,scale(h.x,.075),scale(h.y,.067),scale(h.z,.075),shade,N(4,5,7,10),N(2,3,4,5))
    if(tier>=2){
      g.gem(add(end,h.y,.071),.031,gold)
      tuft(g,add(end,h.z,.044),add(end,h.z,.08),add(end,axis(h.x,h.z,s*.067,.129)),.027,h.x,wool)
    }
  }
}

function snout(g,p){
  const h=p.head,{tier,N}=g
  const {wool,ink,shade,gold,flax,cloth,lit,sun,rouge}=g.painting
  const bulb=(x,y,z,w,d,k,c,n=N(5,6,9,12))=>
    g.ellipsoid(at(h,x,y,z),scale(h.x,w),scale(h.y,d),scale(h.z,k),c,n,N(2,3,4,5))
  for(const s of [-1,1]){
    bulb(s*.147,.293,-.103,.174,.099,.079,wool,N(5,7,10,15))
    if(tier>=1)bulb(s*.077,.347,-.047,.088,.081,.061,p.variant?shade:cloth)
    spot(g,at(h,s*.092,.429,-.043),h.x,h.z,.032,ink,N(4,6,8,11))
    if(tier<2)continue
    const whisker=(u,v)=>{
      const a=u*PI*1.61-.287,r=.069*(1-u*.767)+v
      return at(h,s*(.201+r*cos(a)),.391+.012*u,-.107+.661*r*sin(a))
    }
    band(g,N(0,0,9,15),whisker,-.009,.009,gold)
    for(let i=0;i<3;i++){
      const v=i*.5
      tuft(g,at(h,s*.184,.306,-.107),at(h,s*.309,.338,-.114+.059*v),
        at(h,s*(.418-.056*v),.259,-.048+.091*v),.035,h.z,i===1?flax:wool)
    }
    if(tier===3){
      bulb(s*.079,.425,-.014,.026,.011,.008,sun,7)
      for(let i=0;i<3;i++)g.gem(at(h,s*(.072+.021*i),.391,-.108+.018*(i%2)),.008,gold)
    }
  }
  if(tier===0)bulb(0,.338,-.05,.158,.076,.061,shade)
  else{
    bulb(0,.271,.095,.067,.086,.148,shade)
    bulb(0,.382,-.003,.061,.061,.052,p.variant?rouge:lit)
    if(tier>=2){
      g.gem(at(h,0,.368,.087),.035,gold)
      g.gem(at(h,0,.345,.161),.021,sun)
    }
  }
}

function jaw(g,p){
  const {N,tier}=g,h=p.head
  const {wool,fleece,velvet,gold,rouge,blush,pupil,ivory,shade}=g.painting
  const q=p.jaw
  const lip=(u,v,top,inset=0)=>{
    const a=(u-.5)*PI,f=cos(a)
    const z=top?-.12-.054*f:-.162-(.078+.11*q)*f
    const y=.032+f*((top?.332:.321-.035*q)-inset)
    return at(h,(.302-inset)*sin(a),y,z+v)
  }
  const lower=(u,v)=>lip(u,v,false,-.006),upper=(u,v)=>lip(u,v,true,-.004)
  const n=N(5,8,12,19)
  band(g,n,(u,v)=>blend(lip(u,0,true,.011),lip(u,0,false,.011),v),-.16,1.12,pupil)
  band(g,n,upper,.034,-.006,rouge)
  band(g,n,lower,.003,-.049,shade)
  band(g,n,lower,-.049,-.097,wool)
  if(tier>=1){
    band(g,n,(u,v)=>add(upper(u,v),h.y,.0024),.008,.001,gold)
    band(g,n,(u,v)=>add(lower(u,v),h.y,.0024),-.034,-.049,gold)
    band(g,n,(u,v)=>blend(h.p,lip(u,0,false),v),.46,1,velvet)
    band(g,N(0,5,6,9),(u,v)=>lip(.31+.38*u,v,false,.004),.027,-.002,blush)
  }
  if(tier>=2)for(let i=0;i<8;i++){
    const u=.17+.082*i,d=i===0||i===7?.052:.023
    const tooth=(x,v)=>lip(u+x,v,true,.001)
    g.quad(tooth(.002,0),tooth(.079,0),tooth(.07,-d),tooth(.009,-d),ivory)
    if(tier===3)g.quad(tooth(.009,-d),tooth(.07,-d),tooth(.062,-d-.006),tooth(.019,-d-.006),fleece)
  }
  const strands=N(5,8,11,17)
  for(let i=0;i<strands;i++){
    const u=.051+.898*i/(strands-1)
    const r=lower(u,-.055)
    const length=.059+(.147+.025*cos(PI*6*u))*sin(PI*u)
    const wind=p.amp*(.046*sin(4.2*p.t-3*u)+.022*cos(7*p.t+2*u)+.044*p.front.impact)
    const mid=add(add(r,h.y,.021),axis(h.x,Z,wind*.419,-.383*length))
    const tip=add(add(r,h.y,.023-.061*q),axis(h.x,Z,wind+(u-.5)*.09,-length))
    tuft(g,r,mid,tip,N(.078,.055,.046,.036),h.x,i%3?wool:fleece)
  }
}

function mane(g,p,s){
  const {N,tier}=g,h=p.head
  const {cloth,shade,fleece,gold,wool,trim,lit}=g.painting
  const count=N(5,7,8,12)
  for(let j=0;j<count;j++){
    const u=j/(count-1),a=PI*(.082+.448*u)
    const x=s*cos(a),y=-sin(a),across=axis(h.x,h.y,y,-x)
    const point=(r,d,z)=>at(h,r*x,y*d,z)
    const lift=.047*p.amp*sin(6.713*p.t+6.3*u)
    tuft(g,point(.355,.214,.157),point(.451,.341,.034),
      point(.483,.414,-.098+lift*.41),N(.16,.126,.096,.087),across,j%2?cloth:lit)
    if(tier>0)tuft(g,point(.353,.221,.056),point(.461,.354,-.111),
      point(.536,.452,-.276+lift),N(.129,.139,.102,.073),across,j%3?wool:fleece)
    if(tier===3){
      tuft(g,point(.298,.192,.209),point(.412,.281,.187),
        point(.467,.338,.066+lift),.058,across,j%3?shade:gold)
    }
  }
  if(tier>=1){
    const n=axis(h.x,h.y,s*.763,.646),r=cross(n,h.z)
    const o=at(h,s*.354,.149,-.063)
    const layer=(d,w)=>ring(add(o,n,d),r,h.z,w)
    g.shell([layer(-.041,.099),layer(.044,.094),layer(.048,.083),layer(.052,.063)],
      j=>[shade,gold,trim][j],N(0,6,9,15))
    blossom(g,(x,z)=>add(add(o,n,.057),axis(r,h.z,x,z)),.061,wool,.943)
  }
}

export function mask(g,p){
  const {N,painting:d,tier}=g,h=p.head
  const rows=tier<2?[[-.21,-.036,.253,.201],[-.071,-.019,.441,.258],
    [.128,-.006,.429,.281],[.241,-.008,.351,.224],[.327,-.034,.167,.103]]:
    [[-.198,-.033,.27,.188],[-.151,-.03,.39,.249],[-.032,-.022,.446,.279],
      [.089,-.014,.447,.306],[.186,-.026,.414,.281],[.245,-.031,.367,.237],
      [.311,-.037,.242,.189],[.345,-.051,.096,.111]]
  g.shell(rows.map(([z,y,w,l])=>ring(at(h,0,y,z),h.x,h.y,w,l)),
    (i,j)=>i===0?d.velvet:i===5?d.gold:j%3?d.cloth:d.shade,N(8,11,16,22))
  for(const s of [-1,1]){
    mane(g,p,s)
    ears(g,p,s)
    eye(g,p,s)
  }
  crown(g,p)
  jaw(g,p)
  snout(g,p)
}
