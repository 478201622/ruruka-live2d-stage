// A backlit mulberry-paper window. The hanging silk is a pleated surface,
// in front of the cut leather figures and their moving control rods.
import {blend,mix} from '../sim.js'
import {star,tau} from './stagecraft.js'
import {box,lathe,offset,scale} from './pavilions.js'
import {ink,ebony,walnut,cedar,brass,gold,ivory,wine,red,pink,jade,teal,
  navy,blue,sides,front,ellipse,ring,pin,petal,floret,feet} from './atelier-craft.js'
import {puppets} from './atelier-puppets.js'
const {sin,cos,PI,abs}=Math
const curtains=[[wine,red,teal],[navy,blue,pink],[jade,teal,red]]
const paper=[[1.971,1.112,.417],[1.796,1.398,.886],[2.012,1.194,.713]]
const mist=[[.609,.189,.047],[.174,.216,.332],[.338,.112,.093]]
const leaves=[[.246,.033,.021],navy,[.161,.027,.039]]

function landscape(s){
  const k=s.variation-1,t=s.wind
  const light=scale(paper[k],.859+.316*s.open+.022*sin(t*1.073))
  box(s,0,.121,.534,.721,.083,1.207,walnut)
  const rect=(l,r,b,h,y,col)=>s.quad([l,y,b],[r,y,b],[r,y,h],[l,y,h],col)
  if(s.far)rect(-.703,.703,.532,1.727,.023,light)
  else{
    const n=s.simple?7:19
    for(let i=0;i<n;i++){
      const f=sin(PI*(i+.5)/n)
      const l=1.408*(i/n-.5),r=l+1.408/n
      const col=scale(light,.757+.243*f)
      rect(l,r,.564,1.704,.021,col)
      if(!s.simple&&i>0)rect(l,l+.002,.568,1.701,.019,scale(col,.847))
    }
  }
  const moon=[k===2?.303:-.288,.011,1.394+.046*s.open]
  const radius=k===1?.174:.144
  ellipse(s,moon,radius,radius,ivory,s.far?9:s.simple?17:31)
  s.halo(front(moon,.011),radius*2.64,ivory,.081+.114*s.open)
  if(!s.simple){
    ring(s,front(moon,.006),radius+.012,.0044,gold,36)
    for(let i=0;i<2;i++){
      const p=offset(moon,(i?-.902:1.126)*radius+.038*sin(t*.693+i),-.01,i?-.063:.046)
      const cloud=scale(light,.832)
      for(let j=-2;j<=2;j++)ellipse(s,offset(p,j*.047,0,.019*cos(j*2.186)),
        .061,.015+.021*(1-.437*abs(j)),cloud,8)
    }
  }
  // The three gauze layers move at different speeds behind the puppets.
  const n=s.far?7:s.simple?13:26
  for(let j=0;j<(s.far?1:3);j++){
    const y=-.006-.008*j
    const hl=k===1?.694:.919
    const at=i=>{
      const u=i/n,x=1.386*(u-.5),m=(u+s.open*.028)*tau
      const h=hl-.134*j+.084*sin(2*m+j*1.157)+.051*cos(3*m+1.4)+.126*abs(x)
      return [x,y,k===1?.826-.065*j+.021*sin(3*m+j+t*.311):h]
    }
    for(let i=0;i<n;i++){
      const a=at(i),b=at(i+1),color=blend(light,mist[k],.211+.254*j)
      s.quad([a[0],y,.556],[b[0],y,.556],b,a,color)
      if(k===1&&!s.simple&&i%2)s.line(front(a,.003),front(b,.003),.0034,ivory)
    }
  }
  if(s.simple)return
  for(const side of sides){
    const start=[.659*side,-.029,.681]
    const end=[.543*side,-.029,1.194+side*.061]
    const branch=u=>{
      const b=blend(start,end,u)
      b[0]+=side*.034*sin(u*5.142)
      return b
    }
    for(let i=1;i<=7;i++)s.line(branch((i-1)/7),branch(i/7),.021-i*.002,leaves[k])
    for(let j=0;j<6;j++){
      const root=branch(.186+j*.134),dir=j%2?1:-1
      const tip=offset(root,side*dir*(.034+.033*sin(j*3.77)**2),0,
        .061+.034*cos(j)+.011*sin(t*1.297+side+j))
      s.line(root,tip,.005,leaves[k])
      if(k===2){
        floret(s,front(tip,.006),.033,red)
        star(s,front(blend(root,tip,.614),.006),.019,pink,1,.482,.566,5)
      }else for(let i=0;i<3;i++)petal(s,tip,
        offset(tip,side*dir*(.046-.021*i),0,-.106+.067*i),.016,leaves[k])
    }
  }
}
function silk(s){
  const [dark,cloth,accent]=curtains[s.variation-1],count=s.far?3:s.simple?6:16
  const breeze=.012*sin(s.wind*1.92)
  for(const e of sides){
    const wing=(u,v,layer=0)=>{
      const drape=.238+.052*cos(PI*v*1.92)+.061*(1-v)**4-.148*s.open
      const rim=.706-drape+v*breeze*e
      const x=e*mix(.718,rim,u)
      return [x,-.149-.042*sin(tau*4.42*u+.762*v)-.021*v-layer,
        1.727-1.114*v+.049*sin(PI*u)*v**3]
    }
    const rows=s.simple?2:7
    for(let i=0;i<count;i++){
      const a=i/count,b=(i+1)/count
      for(let j=0;j<rows;j++){
        const lo=j/rows,hi=(j+1)/rows
        const tint=blend(dark,cloth,.53+.42*sin(4.42*tau*(a+b)*.5+.726*lo))
        s.quad(wing(a,lo),wing(b,lo),wing(b,hi),wing(a,hi),scale(tint,.646+.347*hi))
        if(i===count-1)s.line(wing(b,lo,.012),wing(b,hi,.012),.009,gold)
      }
      if(s.far)continue
      s.quad(wing(a,.524,.009),wing(a,.579,.009),wing(b,.579,.009),wing(b,.524,.009),brass)
      if(!s.simple){
        s.line(wing(a,.563,.015),wing(b,.563,.015),.005,gold)
        s.line(wing(a,.972,.013),wing(b,.972,.013),.007,gold)
        if(i%4===1)star(s,wing(a,.822,.014),.019,ivory,1,.22,.411)
      }
    }
    if(!s.far){
      const o=wing(.588,.548,.065)
      floret(s,o,.051,accent)
      s.line(front(o,.008),offset(o,.023*e,-.009,-.145),.006,gold)
      pin(s,offset(o,.023*e,-.011,-.145),.017)
    }
  }
  const n=s.far?2:s.simple?5:12
  for(let j=0;j<5;j++){
    const scallop=(u,v)=>[(j-2.5+u)*.286,-.196-.042*sin(PI*u),
      1.745-(.093+.046*sin(PI*u)+.018*cos(j*PI)-.029*s.open)*v]
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n
      s.quad(scallop(a,0),scallop(a,1),scallop(b,1),scallop(b,0),blend(dark,cloth,.71*sin(PI*a)))
      s.line(scallop(a,1),scallop(b,1),.009,gold)
    }
    if(!s.simple)floret(s,front(scallop(.5,.552),.008),.028,ivory,accent)
  }
}

function cabinet(s){
  const [dark,cloth,accent]=curtains[s.variation-1]
  feet(s,.626,.212)
  box(s,0,.008,.316,.711,.198,.224,walnut)
  box(s,0,.006,.507,.758,.236,.051,ebony)
  box(s,0,0,.563,.784,.274,.041,brass)
  box(s,0,0,1.711,.787,.237,.097,ebony)
  if(!s.far){
    box(s,0,-.19,.321,.671,.016,.183,dark)
    box(s,0,-.239,.511,.704,.011,.019,brass)
    box(s,0,-.241,1.767,.799,.011,.018,gold)
    for(let j=-4;j<=4;j++){
      const o=[j*.144,-.219,.412]
      star(s,o,.079,j%2===0?brass:cloth,1,0,.614,4)
      star(s,front(o,.004),.064,ebony,1,0,.63,4)
      if(!s.simple)floret(s,front(o,.009),.042,j%2===0?accent:gold)
    }
  }
  for(const e of sides){
    const x=.732*e
    if(s.simple)box(s,x,0,.296,.061,.226,1.464,walnut)
    else{
      for(const d of [-1,1]){
        lathe(s,x,.137*d,[[.074,.314,ebony],[.077,.564,brass],[.069,.609,cedar],
          [.057,.665,brass],[.056,.697,walnut],[.056,1.593,brass],
          [.058,1.624,cedar],[.074,1.67,ebony],[.073,1.763]],10,brass)
      }
      for(let i=0;i<5;i++){
        const o=[x,-.199,.794+i*.172]
        star(s,o,.042,brass,1,0,.449)
        star(s,front(o,.004),.026,dark,1,0,.461)
        pin(s,front(o,.008),.01)
      }
    }
    const n=s.far?3:s.simple?6:16
    const roof=(u,v)=>[e*(.798+.061*v)*u,-.023+(.241-.521*v),
      1.936-.078*v-.043*sin(PI*u)+.068*u**6]
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n
      s.quad(roof(a,0),roof(b,0),roof(b,1),roof(a,1),i%2?dark:scale(dark,.714))
      s.line(roof(a,1),roof(b,1),.018,brass)
      const sill=u=>[e*u*.789,.216,1.801]
      s.quad(roof(a,0),roof(b,0),sill(b),sill(a),walnut)
      if(!s.simple){
        s.line(roof(a,0),roof(a,1),.0065,cedar)
        s.line(roof(a,0),roof(b,0),.011,brass)
      }
    }
    if(s.far)continue
    const x1=e*.792
    for(const z of [.668,1.604])s.line([x1,-.135,z],[x1,.135,z],.021,brass)
    if(!s.simple)for(let j=0;j<5;j++){
      const a=[x1,-.116,.676+j*.18],b=[x1,.114,.852+j*.18]
      s.line(a,b,.01,cedar)
      s.line(offset(a,0,0,.176),offset(b,0,0,-.176),.009,cedar)
    }
    const hook=[e*.806,-.242,1.792],drop=offset(hook,e*.017*sin(2.37*s.wind+e),0,-.327)
    s.line(hook,drop,.006,ink)
    const bell=blend(hook,drop,.673)
    lathe(s,bell[0],bell[1],[[.045,1.501,brass],[.045,1.53,cloth],
      [.052,1.542,red],[.038,1.632,brass],[.026,1.652]],s.simple?5:9,gold)
    pin(s,drop,.019)
    s.halo(front(bell,.044),.139,ivory,.294+.476*s.open)
  }
  if(!s.far){
    // The lamp can be reached through a pair of latticed service doors.
    for(const e of sides){
      const at=(u,v,d=0)=>[e*(.026+u*.627),.211+d,.681+v*.953]
      s.quad(at(0,0),at(1,0),at(1,1),at(0,1),ebony)
      s.quad(at(.057,.041,.005),at(.944,.041,.005),at(.944,.959,.005),at(.057,.959,.005),dark)
      for(let i=0;i<=5;i++)s.line(at(i/5,0,.011),at(i/5,1,.011),.009,cedar)
      for(let i=0;i<=8;i++)s.line(at(0,i/8,.012),at(1,i/8,.012),.009,cedar)
      if(!s.simple)for(let j=0;j<4;j++)for(let i=0;i<3;i++){
        const center=at(.1+i*.4,.189+j*.239,.018)
        star(s,center,.041,i===1?accent:brass,1,0,.472)
      }
      ring(s,at(.069,.49,.026),.044,.009,gold,11)
    }
    const crest=[0,-.288,1.779]
    ellipse(s,crest,.114,.081,ebony)
    ring(s,front(crest,.004),.073,.009,gold)
    floret(s,front(crest,.009),.057,accent)
  }
}
export function shadow(s){
  landscape(s)
  puppets(s)
  silk(s)
  cabinet(s)
}
