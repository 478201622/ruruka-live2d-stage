// Hinged silhouettes cut for these screens. Each bright inlay stands for an
// opening in the tinted leather. Articulated sections carry their own pins.
import {blend,mix} from '../sim.js'
import {star,tau} from './stagecraft.js'
import {offset} from './pavilions.js'
import {ink,ebony,gold,ivory,red,wine,jade,sky,pink,
  sides,front,ellipse,pin,petal,floret} from './atelier-craft.js'
const {sin,cos,max,abs,PI}=Math
function pivot(pt,x,z,a){
  const c=cos(a),h=sin(a)
  return (u,v,d=0)=>pt(x+c*u-h*v,z+c*v+h*u,d)
}
function joints(s,pt,sign,size,ground,child){
  const rabbit=s.variation===2,deer=s.variation===3
  let handle
  for(const e of sides)for(const frontLeg of [true,false]){
    const reach=frontLeg?1:-1
    const lift=child?.038*s.chase:s.hop
    const kick=s.kick*e
    const x=reach*(rabbit?.102:.14)+e*.016
    const root=pt(x,-.024,e*.008)
    const air=lift*(1+.184*e)
    const foot=pt(x+e*.048+reach*.031+reach*lift*.46+kick*.031,0,e*.009)
    foot[2]=ground+size*(air+.016)
    const hinge=blend(root,foot,.566)
    hinge[0]-=sign*size*(frontLeg?.008:rabbit?.064:.029)
    hinge[0]+=sign*size*(.029*kick+.144*lift)*reach
    const tone=e>0?ink:ebony
    if(!s.far){
      const paw=offset(foot,size*sign*(rabbit?.056:.032),0,-size*.001)
      s.line(foot,paw,size*(deer?.012:.016),tone)
      if(deer)s.tri(paw,offset(paw,-.007,0,.016),offset(paw,.021*size,0,-.008),tone)
      const r=rabbit&&!frontLeg?.085:deer?.031:.039
      ellipse(s,blend(root,hinge,.266),r*size,r*size*1.33,tone,9)
      if(!s.simple){
        ellipse(s,front(hinge,.003),.024*size,.024*size,tone,9)
        pin(s,front(hinge,.007),.009*size)
        s.line(front(blend(hinge,foot,.157),.002),front(blend(hinge,foot,.422),.002),.006*size,wine)
      }
    }
    s.line(root,hinge,(deer?.021:.026)*size,tone)
    s.line(hinge,foot,(deer?.01:.015)*size,tone)
    if(frontLeg&&e===1)handle=hinge
  }
  return handle
}
function brush(s,pt,size,accent){
  const swish=.171*sin(s.wind*2.033)+.31*s.kick+.268*s.bow
  const tail=pivot(pt,-.134,.021,-.273+.713*swish)
  const n=s.far?4:s.simple?8:17
  const at=(u,v,d=0)=>{
    const width=(.092-.013*u)*sin(PI*(.027+.97*u))**.686
    return tail(-.276*u+.023*sin(1.58*PI*u)+v*width*.597,.245*u+.037*sin(tau*u)+v*width*.922,d)
  }
  for(let j=0;j<n;j++){
    const a=j/n,b=(j+1)/n
    s.quad(at(a,-1),at(a,1),at(b,1),at(b,-1),ink)
    if(s.simple)continue
    const tint=j>n*.673?ivory:accent
    s.quad(at(a,-.706,.005),at(a,.68,.005),at(b,.68,.005),at(b,-.706,.005),tint)
    s.line(at(a,-.224,.009),at(b,-.224,.009),size*.0047,j<n*.63?gold:ink)
    if(j%3===0)s.tri(at(a,.761,.011),at(a,-.379,.011),at(b,.129,.011),ink)
  }
}
function head(s,pt,size,accent,child){
  const rabbit=s.variation===2,deer=s.variation===3
  const pitch=.064*sin(s.wind*2.347)+.168*s.kick-.477*s.bow-.121*s.land
  const neck=pivot(pt,rabbit?.101:.111,.025,pitch)
  const h=deer?.211:rabbit?.109:.123
  const o=neck(.102,h,.014)
  const face=pivot(neck,.102,h,.038+.108*sin(s.wind*2.54))
  const r=(rabbit?.116:.102)*size
  const tint=deer?ebony:ink
  const earAngle=.138*sin(3.176*s.wind)+.194*s.kick
  for(const e of sides){
    const ear=pivot(face,e*.052,.046,earAngle-e*.271+(rabbit?.403:0))
    const tip=rabbit?.228:deer?.088:.126
    s.tri(ear(-.043,0),ear(.044,0),ear(-.028,tip),tint)
    if(rabbit||deer){
      const tipAt=(u,v,d=0)=>ear(-u*.028+.042*v*sin(PI*u)**.482,u*tip,d)
      for(let j=0;j<7;j++){
        const u=j/7,v=(j+1)/7
        s.quad(tipAt(u,-1),tipAt(u,1),tipAt(v,1),tipAt(v,-1),tint)
        if(rabbit&&!s.far)s.quad(tipAt(u,-.549,.007),tipAt(u,.549,.007),tipAt(v,.549,.007),tipAt(v,-.549,.007),wine)
      }
    }
    if(!s.far){
      s.tri(ear(-.026,.016,.008),ear(.021,.02,.008),ear(-.026,tip*.85,.008),accent)
    }
  }
  if(deer){
    for(const e of sides){
      const horn=pivot(face,-.038+.027*e,.042,.401+.316*e)
      const a=horn(0,0),b=horn(.014,.091),c=horn(-.036,.143),d=horn(-.013,.199)
      s.line(a,b,.012*size,ink);s.line(b,c,.01*size,ink);s.line(c,d,.007*size,ink)
      s.line(b,horn(.061,.136),.008*size,ink)
      s.line(c,horn(-.084,.182),.007*size,ink)
      if(!s.simple)pin(s,front(d,.002),.012*size)
    }
  }
  s.line(neck(0,0),o,.073*size,tint)
  ellipse(s,o,r,r*(rabbit?.87:.914),tint,s.far?7:s.simple?11:22)
  const muzzle=rabbit?.126:deer?.163:.19
  const nose=face(muzzle,-.042,.018)
  s.tri(face(.044,.063,.014),nose,face(.016,-.083,.014),tint)
  if(!rabbit)s.tri(face(.05,-.011,.012),face(muzzle-.012,-.079-.029*s.hop,.012),face(.007,-.089,.012),ink)
  ellipse(s,nose,.016*size,.014*size,ink,s.far?5:10)
  const eye=face(.043,.009,.022)
  const blink=.169+.831*max(0,1-abs(sin(s.wind*1.134+(child?1:0)))**64)
  ellipse(s,eye,size*.021,size*.021*blink,ivory,s.simple?5:12)
  if(s.far)return
  ellipse(s,offset(eye,size*.004,-.002,0),size*.009,size*.014*blink,ink,9)
  s.line(face(-.002,.039,.023),face(.055,.047,.023),.006*size,gold)
  const collar=neck(.036,h*.324,.022)
  s.line(neck(-.022,h*.721,.021),neck(.108,.011,.021),.024*size,accent)
  s.line(neck(-.031,h*.621,.025),neck(.098,.003,.025),.005*size,gold)
  if(s.simple)return
  pin(s,front(collar,.011),size*.023)
  for(let j=0;j<3;j++){
    const a=face(-.015,-.011-j*.019,.021)
    s.tri(a,face(-.081,.002-j*.026,.021),face(-.049,-.029-j*.014,.021),j===1?accent:gold)
  }
  if(!deer)for(let j=0;j<3;j++){
    s.line(face(.094,-.036,.021),face(.209,-.019*j-.014,.021),.0026*size,ink)
  }
  const bell=neck(.13+.031*s.kick,-.041+.017*s.hop,.026)
  s.line(collar,bell,.004*size,red)
  pin(s,bell,size*.02)
}

function figure(s,child){
  const rabbit=s.variation===2,deer=s.variation===3
  const accent=child&&s.blueFox?sky:[red,jade,wine][s.variation-1]
  const sign=child?-1:1
  const size=child?(s.blueFox?.72:.57)*s.duet:(1-.177*s.duet)*(deer?.918:1)
  const ground=child?.698:.72
  const x=child?.583-.209*s.duet+.015*s.kick:mix(s.x,-.215+.184*s.x,s.duet)
  const y=child?-.109:-.071
  const h=(deer?.295:rabbit?.174:.216)+.007*sin(s.wind*2.711)-.024*s.land-.011*s.bow
  const z=ground+size*(h+(child?.038*s.chase:s.hop))
  const tilt=.141*s.kick-.304*s.bow
  const pt=(u,v,d=0)=>[x+size*sign*u,y-size*d,z+size*(v+tilt*u)]
  const handle=joints(s,pt,sign,size,ground,child)
  if(rabbit)ellipse(s,pt(-.182,.008),.066*size,.057*size,ink,10)
  else if(deer){
    petal(s,pt(-.113,.007),pt(-.268,.104+.026*sin(s.wind*3.31)),.047*size,ink)
  }else brush(s,pt,size,accent)
  const center=pt(0,0,.009)
  const angle=sign*tilt
  ellipse(s,center,(rabbit?.163:.204)*size,(rabbit?.134:.099)*size,ink,s.far?8:s.simple?12:24,angle)
  if(!s.far){
    const middle=pt(-.021,.027,.014)
    ellipse(s,middle,.131*size,.067*size,accent,14,angle)
    if(!s.simple){
      for(let j=0;j<7;j++){
        const a=.431+j*.388
        const u=.134*cos(a)-.019,v=.087*sin(a)+.001
        s.tri(pt(u,v,.02),pt(-.016,.009,.02),pt(u+.024,v-.018,.02),j%2?ink:gold)
        if(deer)ellipse(s,pt(u,v-.086,.021),.009*size,.008*size,ivory,6)
      }
      floret(s,front(middle,.011),.042*size,ivory,ink)
      for(const e of sides){
        const o=pt(e*.137,-.015,.018)
        ellipse(s,o,.034*size,.033*size,ebony,12)
        pin(s,front(o,.003),size*.019)
      }
      // Control rods run behind the leather, from a slot in the apron.
      for(const q of [handle,pt(-.111,-.01),pt(.183,h*.452)]){
        const a=[q[0],y+.018,q[2]],b=[q[0]-.064*sign,y+.021,.576]
        s.line(a,b,.0026,ebony)
      }
    }
  }
  head(s,pt,size,accent,child)
}
export function puppets(s){
  figure(s,false)
  if(s.duet>.01)figure(s,true)
  const f=s.wind
  const x=.312+.158*s.chase+.038*sin(f*1.799)-.327*s.duet
  const z=1.364+.056*sin(f*1.81)+.033*s.open+.052*s.kick+.072*s.duet
  const o=[x,-.097,z]
  const light=[gold,sky,pink][s.variation-1]
  for(const e of sides){
    const a=.776+.356*sin(11.2*f)
    const at=(u,v)=>offset(o,e*u*cos(a)-e*v*sin(a),0,u*sin(a)+v*cos(a))
    s.tri(o,at(.086,.027),at(.066,-.033),ink)
    if(!s.far)s.tri(front(o,.004),front(at(.076,.016),.004),front(at(.057,-.019),.004),light)
    s.tri(o,offset(o,e*.054,0,-.003),offset(o,e*.041,0,-.047),ebony)
  }
  ellipse(s,front(o,.007),.012,.036,ink,8)
  star(s,front(o,.012),.029,ivory,1,.173,.412)
  s.halo(front(o,.016),.187,light,.427+.386*s.open)
  if(!s.simple)for(let j=0;j<7;j++){
    const a=j*.85+f*.795
    const q=offset(o,.114*cos(a),0,.11*sin(a)-.096)
    star(s,q,.009+.004*sin(a*8.8),j%2?light:ivory,1,a,.413)
  }
}
