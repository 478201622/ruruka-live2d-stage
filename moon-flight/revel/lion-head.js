// One carved lacquer head. The cheeks, brow locks, ears and jaw each have a
// different pivot so that the lion can still emote when the feet are planted.
import {PI,add,sub,blend,unit,mix} from '../sim.js'
import {Z,at,axis,cross,scale} from './choreo.js'
import {ribbon,blossom} from './costume.js'
const {sin,cos,max}=Math
const red=[1.14,.042,.027], ruby=[.704,.014,.03], burgundy=[.29,.009,.019]
const ink=[.017,.007,.019], black=[.007,.003,.009], coral=[1.26,.107,.082]
const gold=[1.84,.825,.155], yellow=[2.12,1.354,.385], brass=[.82,.305,.047]
const jade=[.013,.486,.406],mint=[.145,1.01,.852],pearl=[1.39,1.175,.97]
const milk=[1.53,1.391,1.219], flax=[1.001,.595,.289], pink=[1.22,.202,.322]
const sparkle=[2.67,2.38,1.968]
const around=(o,x,y,w,d)=>[o,scale(x,w),scale(y,d)]

// A tuft of curled wool, with its broadest part just beyond the root.
// The frame is carried to the tip so the locks never face the camera.
function lock(g,a,b,c,w,color,side){
  if(!g.mid)return g.rod(a,c,w,color,.009,4)
  const u=unit(sub(c,a)),v=unit(cross(u,side)),r=cross(v,u)
  const row=(o,k)=>around(o,r,v,w*k,w*k*.78)
  g.shell([row(a,.46),row(blend(a,b,.76),1),row(blend(b,c,.468),.794),row(c,.087)],
    (j,i)=>i%3===1?scale(color,.861):color,g.full?6:4,false)
}
function disc(g,o,x,y,radius,color,n){
  let q=add(o,x,radius)
  for(let i=1;i<=n;i++){
    const a=2*PI*i/n,p=add(o,axis(x,y,cos(a),sin(a)),radius)
    g.tri(o,q,p,color)
    q=p
  }
}

function eye(g,p,s){
  const h=p.head
  const n=unit(add(axis(h.x,h.y,.194*s,-1),h.z,.068))
  const x=unit(cross(h.z,n)),z=cross(n,x)
  const o=at(h,s*.211,-.216,.077)
  const pt=(u,v,d)=>add(add(o,axis(x,z,u,v)),n,d)
  const ring=(r,d)=>around(pt(0,0,d),x,z,r,r)
  const count=g.full?26:g.mid?18:10
  const rim=g.mid?[
    [ring(.164,-.116),ruby],[ring(.203,-.029),gold],[ring(.202,-.009),milk],
    [ring(.19,.026),pearl],[ring(.175,.035),brass],[ring(.164,.036),red],
    [ring(.156,.041),ink],[ring(.151,.045),gold],[ring(.144,.05),milk],
    [ring(.128,.062),milk],[ring(.065,.069),pearl]
  ]:[[ring(.199,-.11),red],[ring(.201,.004),pearl],[ring(.166,.031),gold],
    [ring(.151,.05),milk],[ring(.126,.062),pearl]]
  g.shell(rim.map(a=>a[0]),j=>rim[j][1],count)
  // Gaze shifts the entire enamel iris beneath the two movable lids.
  const gaze=.023*p.gaze-.012*s
  const pupil=(u,v,d)=>pt(gaze+u,v-.009,d)
  const layer=(r,d)=>around(pupil(0,0,d),x,z,r,r)
  g.shell([layer(.116,.065),layer(.116,.072),layer(.105,.079),
    layer(.089,.081),layer(.082,.084),layer(.066,.091)],
    (j,i,n)=>j===0?ink:j===1?i>n/2?jade:ink:j===2?i>n/2?gold:brass:j===3?ink:black,count)
  disc(g,pupil(-.033,.044,.093),x,z,.028,sparkle,g.mid?12:6)
  if(g.mid){
    disc(g,pupil(.037,-.036,.093),x,z,.011,mint,8)
    disc(g,pupil(.006,.058,.093),x,z,.009,milk,8)
  }
  const lid=(u,v,offset=0)=>{
    const q=sin(PI*(u-.5)),r=cos(PI*(u-.5))
    return pt(.152*q,.156*r*v,.107-.009*q*q+.002*v*v+offset)
  }
  if(p.blink<.999){
    const edge=-.29+1.29*p.blink
    const lower=-.29-.71*p.blink
    ribbon(g,lid,1,edge,red,count)
    ribbon(g,lid,lower,-1,ruby,count)
    ribbon(g,(u,v)=>lid(u,v,.001),edge,edge+.106,gold,count)
    ribbon(g,(u,v)=>lid(u,v,.002),edge-.062,edge+.022,ink,count)
  }
  if(!g.mid)return
  const m=g.full?9:5
  for(let i=0;i<m;i++){
    const u=i/(m-1),a=mix(-.139,2.799,u)
    const high=sin(PI*u)
    const w=(r,d)=>pt(s*r*cos(a),r*sin(a),d)
    const hair=.009*p.amp*sin(p.t*4.67+3*u)+.031*(1-p.blink)
    const c=add(w(.217+.064*high,.008),axis(x,z,s*(.052-.031*u),.023+hair))
    lock(g,w(.163,.021),w(.216+.019*high,.048),c,
      g.full?.041:.061,i%3===1?pearl:milk,x)
  }
  // Small gold beads are attached to the outside of the rigid lower rim.
  if(g.full)for(let i=0;i<8;i++){
    const a=PI*(1.12+i*.107)
    g.gem(pt(.189*cos(a),.189*sin(a),.028),.0118,i%2?yellow:gold)
  }
}

function ear(g,p,s){
  const h=p.head
  const flap=p.amp*(.131*sin(6.43*p.t+s)+.24*p.front.impact+.15*p.front.coil)
  const a=.715+flap
  const x=axis(h.x,h.y,cos(a),s*sin(a)),y=axis(h.x,h.y,-s*sin(a),cos(a))
  const z=axis(h.z,x,cos(.497),s*sin(.497))
  const r=cross(y,z)
  const o=add(at(h,s*.369,.064,.113),z,.145)
  const pt=(w,v,d)=>add(add(o,axis(r,z,w,v)),y,-d)
  const row=(d,k)=>around(pt(0,0,d),r,z,.141*k,.183*k)
  const colors=[ruby,red,gold,milk,pearl,ruby,coral]
  g.shell([row(-.077,.58),row(-.057,.91),row(-.028,1),row(.003,1.025),row(.036,.91),
    row(.041,.79),row(.024,.739),row(.012,.26)],j=>colors[j],g.mid?16:8)
  if(!g.mid)return
  ribbon(g,(u,v)=>{
    const a=u*PI*1.49,r=(1-u*.81)*.088+v
    return pt(s*r*cos(a),r*sin(a)*1.37,.044)
  },-.009,.009,yellow,16)
  g.gem(pt(-s*.008,-.016,.055),.024,jade)
  for(let i=0;i<(g.full?5:2);i++){
    const a=i*.61
    lock(g,pt(s*.12*cos(a),.16*sin(a),0),pt(s*.142*cos(a),.18*sin(a),.02),
      pt(s*.184*cos(a)+s*.035,.225*sin(a),.001),.033,pearl,r)
  }
}

function crown(g,p){
  const h=p.head
  const row=(z,d,w)=>around(at(h,0,d,z),h.x,h.y,w,w*.931)
  const colors=[burgundy,gold,red,ruby,yellow,brass,gold,yellow]
  g.shell([row(.284,.04,.138),row(.352,.035,.137),row(.375,.039,.143),row(.409,.039,.113),
    row(.432,.055,.089),row(.453,.065,.092),row(.489,.088,.074),
    row(.564,.153,.041),row(.609,.242,.005)],j=>colors[j],g.sides)
  const n=unit(axis(h.y,h.z,-1,.295)),z=cross(n,h.x)
  const o=at(h,0,-.224,.318)
  const pt=(x,v,d)=>add(add(o,axis(h.x,z,x,v)),n,d)
  const disk=(d,r)=>around(pt(0,0,d),h.x,z,r,r)
  g.shell([disk(-.134,.121),disk(.003,.123),disk(.023,.116),disk(.024,.099),
    disk(.028,.084),disk(.03,.073)],(j,i)=>[ruby,i%2?gold:brass,yellow,red,jade][j],g.mid?18:9)
  if(g.mid){
    blossom(g,(u,v)=>pt(u,v,.034),.071,pearl,p.t*.341*p.amp)
    disc(g,pt(0,0,.041),h.x,z,.021,gold,10)
  }
  for(const s of [-1,1]){
    const bob=.024*p.amp*sin(6*p.t+s)
    const point=at(h,s*(.205+bob),-.038,.432+bob)
    g.rod(at(h,s*.121,-.084,.298),point,.012,gold,.011)
    g.ellipsoid(point,scale(h.x,.083),scale(h.y,.074),scale(h.z,.083),red,g.sides,5)
    if(g.mid){
      const tassel=add(point,h.y,-.065)
      g.gem(tassel,.037,gold)
      g.gem(add(tassel,h.y,-.026),.02,mint)
      lock(g,add(point,h.z,.041),add(point,h.z,.084),add(point,axis(h.x,h.z,s*.062,.106)),.029,coral,h.x)
    }
  }
}


function snout(g,p){
  const h=p.head
  const bulb=(x,y,z,w,d,k,color,n=g.sides)=>
    g.ellipsoid(at(h,x,y,z),scale(h.x,w),scale(h.y,d),scale(h.z,k),color,n,5)
  for(const s of [-1,1]){
    bulb(s*.152,-.308,-.112,.182,.103,.087,pearl,16)
    bulb(s*.081,-.361,-.052,.092,.083,.067,red,14)
    bulb(s*.096,-.428,-.053,.043,.021,.027,ink)
    if(!g.mid)continue
    bulb(s*.083,-.427,-.024,.025,.009,.009,gold,7)
    const smile=(u,v)=>{
      const a=-.458+u*PI*1.596,r=.068*(1-.787*u)+v
      return at(h,s*(.211+r*cos(a)),-.41-.013*u,-.117+r*.684*sin(a))
    }
    ribbon(g,smile,-.01,.01,brass,16)
    for(let i=0;i<3;i++){
      const v=i/2
      lock(g,at(h,s*.194,-.321,-.112),at(h,s*.347,-.342,-.128+.066*v),
        at(h,s*(.429-.071*v),-.284,-.053+.116*v),.039,i===1?flax:milk,h.z)
      if(g.full)g.gem(at(h,s*(.091+.021*i),-.406,-.114+.017*(i%2)),.0094,brass)
    }
  }
  bulb(0,-.303,.124,.063,.079,.166,ruby)
  bulb(0,-.389,-.009,.057,.056,.054,coral)
  if(g.mid){
    bulb(0,-.435,.008,.018,.009,.009,sparkle,8)
    g.gem(at(h,0,-.386,.096),.035,gold)
    g.gem(at(h,0,-.382,.171),.022,mint)
  }
}

function jaw(g,p){
  const h=p.head,q=p.jaw
  // Matching arches on either side of the hinge. The velvet lining bridges
  // the lips, and the tongue follows the moving lower set of teeth.
  const outline=(u,top,v,inset)=>{
    const a=PI*(u-.5),c=cos(a)
    const z=top?-.131-.061*c:-.16-(.089+.118*q)*c
    const y=top?-.027-.347*c:-.027-(.338-.056*q)*c
    return at(h,(.327-inset)*sin(a),y+c*inset,z+v)
  }
  const lower=(u,v)=>outline(u,false,v,-.009)
  const upper=(u,v)=>outline(u,true,v,-.007)
  const mouth=(u,v)=>blend(outline(u,true,0,.012),outline(u,false,0,.012),v)
  const n=g.full?20:g.mid?14:8
  ribbon(g,mouth,-.127,1.13,black,n)
  ribbon(g,(u,v)=>add(h.p,sub(outline(u,false,0,0),h.p),v),.57,1,burgundy,n)
  ribbon(g,upper,.042,0,red,n)
  ribbon(g,upper,.009,.001,yellow,n)
  ribbon(g,lower,.002,-.05,red,n)
  ribbon(g,lower,-.035,-.05,gold,n)
  ribbon(g,lower,-.05,-.103,pearl,n)
  ribbon(g,(u,v)=>outline(.298+.404*u,false,v,.003),.024,-.004,pink,8)
  if(g.mid)for(let i=0;i<8;i++){
    const u=.183+.07925*i, length=i===0||i===7?.05:.024
    const pt=(w,h)=>outline(u+w,true,h,.001)
    g.quad(pt(.002,.003),pt(.077,.003),pt(.069,-length),pt(.009,-length),milk)
    if(g.full)g.quad(pt(.009,-length),pt(.069,-length),pt(.06,-length-.006),pt(.019,-length-.006),pearl)
  }
  const strands=g.full?19:g.mid?11:5
  for(let i=0;i<strands;i++){
    const u=.043+.914*i/(strands-1),weight=sin(PI*u)
    const root=lower(u,-.042)
    const length=.06+(.143+.027*cos(PI*6*u))*weight
    const wind=p.amp*(.064*sin(4*p.t-3*u)+.022*cos(7*p.t+2*u)+.043*p.front.impact)
    const mid=add(add(add(root,h.y,-.03),h.x,wind*.439),Z,-.426*length)
    const tip=add(add(add(root,h.y,-.029+.063*q),h.x,wind+(u-.5)*.099),Z,-length)
    tip[2]=max(.023,tip[2])
    mid[2]=max(.028,mid[2])
    lock(g,root,mid,tip,g.full?.036:.049,i%3===0?pearl:milk,h.x)
  }
}

export function drawLionHead(g,p){
  const h=p.head
  const row=(z,d,w,l)=>around(at(h,0,d,z),h.x,h.y,w,l)
  g.shell([row(-.209,.04,.291,.235),row(-.173,.023,.417,.276),
    row(-.026,.01,.477,.307),row(.122,.02,.454,.326),
    row(.253,.031,.381,.256),row(.328,.026,.239,.174),row(.361,.031,.068,.089)],
    (j,i)=>j===0?burgundy:j===4?gold:i%3===0?ruby:red,g.full?22:g.mid?16:9)
  for(const s of [-1,1]){
    // Scalloped cape of wool wrapped from the cheek to the nape.
    const count=g.full?12:g.mid?8:4
    for(let i=0;i<count;i++){
      const u=i/(count-1),a=PI*(.083+u*.46)
      const x=s*cos(a),y=sin(a)
      const pt=(w,d,z)=>at(h,x*w,y*d,z)
      const wind=p.amp*.056*sin(p.t*5.83+u*6.13)
      const side=axis(h.x,h.y,y,-x)
      lock(g,pt(.395,.234,.164),pt(.484,.366,.035),pt(.499,.47,-.094+wind*.32),.09,ruby,side)
      if(g.mid)lock(g,pt(.412,.279,.107),pt(.486,.373,-.143),
        pt(.563,.458,-.287+wind),g.full?.069:.087,i%3===0?pearl:milk,side)
    }
    if(g.mid){
      const n=axis(h.x,h.y,s*.74,-.672),r=cross(h.z,n)
      const center=at(h,s*.394,-.158,-.063)
      const layer=(d,w)=>around(add(center,n,d),r,h.z,w,w)
      g.shell([layer(-.041,.107),layer(.029,.092),layer(.032,.082),layer(.037,.068)],
        j=>[ruby,gold,jade][j],g.full?16:10)
      blossom(g,(x,z)=>add(add(center,n,.038),axis(r,h.z,x,z)),.062,pearl,.91)
    }
    ear(g,p,s)
    eye(g,p,s)
  }
  crown(g,p)
  jaw(g,p)
  snout(g,p)
}
