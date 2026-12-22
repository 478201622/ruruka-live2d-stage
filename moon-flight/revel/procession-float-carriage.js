import {add,blend} from '../sim.js'
import {tau,Z} from './stagecraft.js'
import {ink,copper,gold,paper,lemon} from './curio-craft.js'
import {box,lathe,scale,offset} from './pavilions.js'
const {cos,sin,PI}=Math
const signs=[-1,1],ebony=[.031,.012,.009],oak=[.182,.044,.017]
export const wheelRadius=.355

// The iron running surface is circularly symmetric and keeps a bottom
// vertex on the road. Nails, gilded spokes and the hub all rotate together.
function wheel(s,x,y,h,side){
  const {dye:d,tier}=s
  const r=wheelRadius,z=h+r,n=[8,12,16,24][tier]
  const p=(a,r,w)=>[x+w*side,y+cos(a)*r,z+sin(a)*r]
  const profile=tier===3?[
    [.268,-.059,oak],[.345,-.059,ebony],[r,-.042,ebony],[r,.041,oak],
    [.345,.059,gold],[.33,.064,d.red],[.284,.064,copper],[.268,.059,oak],[.268,-.059]
  ]:tier===2?[
    [.27,-.058,oak],[r,-.058,ebony],[r,.06,gold],[.321,.065,d.red],[.27,.06,oak],[.27,-.058]
  ]:tier===1?[[r,-.056,ebony],[r,.06,gold],[.308,.062]]:[[r,-.056,ebony],[r,.06]]
  for(let i=0;i<n;i++){
    const a=i*tau/n-PI/2,b=a+tau/n,k=.82+.18*cos(a-1.68)
    for(let j=1;j<profile.length;j++){
      const [u,v,col]=profile[j-1],[f,g]=profile[j]
      s.quad(p(a,u,v),p(a,f,g),p(b,f,g),p(b,u,v),scale(col,k))
    }
    if(tier<2){
      s.tri([x+side*.06,y,z],p(a,profile.at(-1)[0],.06),p(b,profile.at(-1)[0],.06),tier?d.wood:oak)
      if(!tier)s.line(p(a,.347,.061),p(b,.347,.061),.013,gold)
      s.tri([x-side*.056,y,z],p(a,r,-.056),p(b,r,-.056),ebony)
    }
  }
  const spokes=[6,8,12,12][tier]
  for(let i=0;i<spokes;i++){
    const a=s.wheel+tau*(i+.5)/spokes
    if(tier<2){
      s.line(p(a,0,.068),p(a,.299,.068),tier?.018:.023,tier?gold:copper)
      continue
    }
    const root=(e,v)=>p(a+e*.151,.071,v*.028)
    const rim=(e,v)=>p(a+e*.061,.276,v*.026)
    for(const e of signs){
      s.quad(root(-1,e),root(1,e),rim(1,e),rim(-1,e),i%2===0?copper:d.red)
      s.quad(root(e,-1),root(e,1),rim(e,1),rim(e,-1),oak)
    }
    if(tier===3){
      s.line(p(a,.093,.03),p(a,.262,.03),.005,gold)
      const stud=p(a,.314,.083)
      s.tri(stud,p(a-.038,.302,.064),p(a+.038,.302,.064),copper)
      s.tri(stud,p(a-.038,.302,.064),p(a,.329,.064),gold)
      s.tri(stud,p(a+.038,.302,.064),p(a,.329,.064),paper)
    }
  }
  if(tier===0)return
  const caps=tier>1?12:6
  for(let i=0;i<caps;i++){
    const a=tau*i/caps+s.wheel,b=a+tau/caps
    if(tier>1){
      s.tri([x-side*.084,y,z],p(a,.091,-.081),p(b,.091,-.081),i%2?gold:copper)
      s.quad(p(a,.091,-.081),p(b,.091,-.081),p(b,.091,.069),p(a,.091,.069),scale(d.wood,.91+.2*sin(a)))
      s.quad(p(a,.091,.069),p(b,.091,.069),p(b,.077,.096),p(a,.077,.096),i%2?gold:copper)
    }
    s.tri([x+side*.124,y,z],p(a,.078,.096),p(b,.078,.096),i%2?d.enamel:d.red)
    if(tier===3)s.tri([x+side*.137,y,z],p(a,.046,.11),p(b,.046,.11),i%2?lemon:gold)
  }
}

// A clipped corner leaves space for the four free-hanging tassels.
function deck(s){
  const {tier,dye:d}=s
  const outline=(w,h,z)=>{
    const r=.127
    return [[-w+r,h,z],[w-r,h,z],[w,h-r,z],[w,-h+r,z],
      [w-r,-h,z],[-w+r,-h,z],[-w,-h+r,z],[-w,h-r,z]]
  }
  const layers=tier>=2?[
    [.749,1.139,.786,d.wood],[.792,1.182,.828,copper],[.792,1.182,.864,d.red],
    [.733,1.123,.894,d.wood],[.733,1.123,1.093,d.red],
    [.801,1.191,1.121,gold],[.841,1.231,1.159,ink],[.826,1.216,1.201]
  ]:[
    [.74,1.13,.786,d.wood],[.777,1.167,.845,d.red],
    [.777,1.167,1.108,gold],[.833,1.223,1.179]
  ]
  let prev
  for(let j=0;j<layers.length;j++){
    const row=outline(...layers[j])
    for(let i=0;i<8;i++){
      const k=(i+1)%8
      if(prev){
        const edge=i%2===1,col=layers[j-1][3]
        s.quad(prev[i],prev[k],row[k],row[i],edge&&j===4?copper:scale(col,.82+.17*sin(i*.785+2)))
        if(tier===3&&j===2)s.line(row[i],row[k],.005,gold)
      }
      if(j===layers.length-1)s.tri(row[i],row[k],[0,0,row[i][2]],d.wood)
      if(!j&&tier>=2)s.tri(row[i],row[k],[0,0,row[i][2]],oak)
    }
    prev=row
  }
  for(const side of signs)for(const flank of [true,false]){
    const half=flank?.973:.583
    const face=(x,z,v=0)=>{
      const y=(tier>1?(flank?.735:1.125):(flank?.779:1.169))+v
      return flank?[side*y,x,z]:[x,side*y,z]
    }
    // Gilded lozenges over a pierced silk screen. The central rosette
    // echoes the flower in the carving at the base of the lift.
    const count=tier?(flank?7:4):(flank?4:2)
    for(let i=-count;i<=count;i++){
      const x=i*half/(count+.5),w=i===0?.089:.057
      const a=face(x-w,.984),b=face(x,.894),c=face(x+w,.984),e=face(x,1.08)
      s.quad(a,b,c,e,i%2===0?d.enamel:copper)
      if(tier<2)continue
      s.tri(a,e,face(x,.96,.029),gold)
      s.tri(c,b,face(x,1.033,.03),d.silk)
      if(tier===3){
        s.line(b,a,.005,copper);s.line(c,e,.006,gold)
        s.line(face(x-.033,1.094,.002),face(x+.033,1.094,.002),.006,gold)
      }
    }
    if(tier===0)continue
    // Two scalloped silk swags attached with rosette pins.
    for(const end of signs){
      const rope=(u,h)=>face(end*half*u,.891-.166*sin(PI*u)+h,.076)
      const n=tier===3?12:tier===2?7:4
      for(let i=0;i<n;i++){
        const t=i/n,v=(i+1)/n
        s.quad(rope(t,0),rope(v,0),rope(v,-.043),rope(t,-.043),i%2?d.red:d.enamel)
        s.line(rope(t,0),rope(v,0),.008,gold)
        if(tier===3)s.line(rope(t,-.041),rope(v,-.041),.005,d.edge)
      }
      const x=end*half,tip=face(x,.89,.107)
      s.tri(face(x-.062,.884,.073),tip,face(x,.813,.073),copper)
      s.tri(face(x+.062,.884,.073),tip,face(x,.813,.073),gold)
    }
    if(tier<2)continue
    const crest=(a,r)=>face(cos(a)*r,.982+r*sin(a),.048)
    for(let i=0;i<8;i++){
      const a=i*tau/8
      s.quad(face(0,.982,.074),crest(a-.381,.069),crest(a,.112),crest(a+.381,.069),i%2?gold:lemon)
    }
    if(tier===3)for(let j=0;j<4;j++){
      const r=.036-.004*j
      s.line(face(0,.786-j*.058,.098),face(0,.73-j*.058,.098),r,j===1?gold:d.red)
    }
  }
}

// Lacquer finial, silk ribs, enamel cap and a silk knot. A passing
// flash of light follows the activation side around the carriage.
function lamp(s,x,y,corner){
  const {tier,dye:d}=s
  const u=.5+.5*cos(s.b*.25+corner*PI/2*s.side)
  const col=blend(d.lamp,paper,.094+.222*u+.274*s.lightUp)
  const z=y>0?1.659:1.724,r=.14
  if(tier>=2){
    lathe(s,x,y,[[.089,1.185,copper],[.089,1.25,gold],[.041,1.298,d.red],
      [.041,z-.207,copper],[.088,z-.177]],tier===3?9:6)
  }else s.line([x,y,1.14],[x,y,z],.034,copper)
  const profile=tier>=2?[
    [.087,-.188,ink],[.089,-.153,copper],[.121,-.117,scale(col,.713)],
    [r,-.07,col],[r,.07,scale(col,.83)],[.121,.117,scale(col,.61)],
    [.089,.153,ink],[.092,.182,gold],[.04,.192,d.red],[.012,.235]
  ]:[ [.082,-.176,col],[r,0,scale(col,.78)],[.082,.157,gold],[.01,.215] ]
  const n=[4,6,8,10][tier]
  lathe(s,x,y,profile.map(([rr,h,c])=>[rr,z+h,c]),n,gold)
  if(tier>=2){
    const pt=(a,r,h)=>[x+r*cos(a),y+r*sin(a),z+h]
    for(let i=0;i<n;i++){
      const a=tau*i/n,b=a+tau/n
      const hs=tier===3?[-.111,-.063,.063,.111]:[-.072,.072]
      for(const h of hs){
        const rr=h*h>.01?.126:.141
        s.line(pt(a,rr,h),pt(b,rr,h),.0031,copper)
      }
      if(tier===3)s.line(pt(a,r,-.072),pt(a,r,.072),.0029,copper)
    }
    for(const v of [0,PI/2,PI,3*PI/2]){
      if(tier===2){
        s.quad(pt(v-.27,.144,0),pt(v,.144,-.046),pt(v+.27,.144,0),pt(v,.144,.046),d.wood)
        continue
      }
      const flower=(a,k)=>pt(v+k*cos(a),.142,k*r*sin(a))
      for(let i=0;i<5;i++){
        const angle=PI/2+tau*i/5
        s.quad(flower(angle,.045),flower(angle-.51,.272),flower(angle,.385),flower(angle+.51,.272),d.wood)
      }
      s.line(pt(v,.146,-.009),pt(v,.146,.009),.012,d.edge)
    }
    const p=[x+Math.sign(x)*.139,y+Math.sign(y)*.11,1.207]
    const dx=.042*s.motion*sin(s.wind*2.22+corner)
    const q=offset(p,dx,-.037*s.speed,-.344)
    s.line(p,q,.011,gold)
    s.line(q,add(q,Z,-.055),.036,d.enamel)
    s.line(add(q,Z,-.061),add(q,Z,-.101),.023,copper)
    for(const i of [-1,0,1])s.line(offset(q,i*.009,0,-.093),offset(q,dx+.031*i,-.032,-.259),.013,i?d.red:d.silk)
  }
  s.halo([x*1.09,y*1.046,z],r*(2.31+.53*u),d.fire,.232+.22*u+.113*s.lightUp)
}

// The woven apron hangs between the axle beams. Paint its two faces
// independently: visitors behind the carriage see a second lit crest.
function apron(s,side){
  const {tier,dye:d}=s
  const p=(x,h,r=0)=>[x,side*(1.11+r),h]
  const n=tier===3?14:8
  const at=(u,v)=>{
    const x=(u-.5)*.692
    const drape=.312+.164*(2*u-1)**2
    return p(x,drape+(.718-drape)*v,.041+.014*cos(PI*u*n)+.014*(1-v))
  }
  for(let i=0;i<n;i++){
    const u=i/n,v=(i+1)/n
    s.quad(at(u,0),at(v,0),at(v,1),at(u,1),i%2?d.red:d.wood)
    s.line(at(u,0),at(v,0),.0097,gold)
    if(tier===3){
      s.line(at(u,.104),at(v,.104),.0064,copper)
      s.line(at(u,.164),at(v,.164),.0055,d.edge)
    }
  }
  const o=p(0,.525,.103)
  const petal=(a,r,v)=>p(cos(a)*r,.525+sin(a)*r,v)
  for(let i=0;i<8;i++){
    const a=PI*.25*i
    s.quad(o,petal(a-.343,.096,.089),petal(a,.149,.073),petal(a+.343,.096,.089),i%2?gold:d.edge)
    if(tier===3){
      s.line(petal(a,.023,.111),petal(a,.111,.1),.0073,d.enamel)
      s.line(petal(a,.159,.086),petal(a,.181,.086),.0093,d.silk)
    }
  }
  s.line(p(0,.493,.122),p(0,.557,.122),.031,lemon)
  s.halo(p(0,.527,.142),.17,d.jewel,.164+.213*s.lightUp)
  if(tier<2)return
  for(const e of signs){
    const knot=p(.421*e,.437,.104)
    const point=offset(knot,.024*s.motion*cos(2.49*s.wind+e),-.034*s.speed,-.108)
    s.line(knot,point,.009,gold)
    s.line(point,add(point,Z,-.057),.034,copper)
    s.line(add(point,Z,-.054),add(point,Z,-.12),.027,d.enamel)
    if(tier===3){
      for(let i=0;i<4;i++){
        const u=i*PI/2+.785
        s.line(offset(knot,.039*cos(u),0,.049*sin(u)),knot,.011,gold)
      }
      s.line(point,add(point,Z,-.029),.044,lemon)
    }
  }
}

// Small silk peonies are attached in pairs to the fore and aft gables.
function garland(s,side){
  const {tier,dye:d}=s
  for(const e of signs){
    const p=(x,y,z)=>[e*x,side*y,z]
    let top=p(.022,1.127,1.392)
    for(let j=0;j<6;j++){
      const u=(j+1)/6
      const q=p(.654*u,1.117-.108*u,1.276+.116*(1-u)**2)
      s.line(top,q,.026,d.red)
      s.line(add(top,Z,.023),add(q,Z,.023),.009,gold)
      if(tier===3)s.line(q,p(.654*u,1.117-.108*u,1.198),.013,copper)
      top=q
    }
    const count=tier===3?4:2
    for(let j=0;j<count;j++){
      const x=.136+j*.387/(count-1)
      const z=1.287+.039*sin(j*3.22)+.081*(1-j/count)
      const y=1.122-.042*j
      const ring=(a,r,k)=>p(x+r*cos(a),y+k,z+r*sin(a))
      const m=tier===3?7:5
      const size=tier===3?.091:.11
      for(let i=0;i<m;i++){
        const a=tau*i/m+j*.273
        const c=(i+j)%2===0?d.edge:d.silk
        s.quad(p(x,y+.075,z),ring(a-.38,size*.818,.032),ring(a,size,.024),ring(a+.38,size*.81,.038),c)
        if(tier===3)s.line(ring(a,size*.16,.077),ring(a,size*.61,.057),.004,d.red)
      }
      s.line(p(x,y+.073,z-.014),p(x,y+.073,z+.017),.023,gold)
    }
  }
}

export function carriage(s){
  const {dye:d,tier}=s
  const wheels=[]
  box(s,0,0,.35,.547,1.031,.421,d.wood)
  if(tier>0){
    box(s,0,0,.533,.567,1.075,.044,copper)
    box(s,0,0,.631,.574,1.088,.098,d.red)
    for(const side of signs){
      box(s,side*.42,0,.349,.041,1.176,.152,oak)
      if(tier>1)for(const e of signs)box(s,side*.42,e*1.169,.346,.047,.021,.157,copper)
    }
  }
  for(const end of signs){
    const y=end*.732
    const axle=[]
    for(const side of signs){
      const x=side*.701,h=s.ground(x,y)
      wheel(s,x,y,h,side)
      wheels.push([x,y,h])
      axle.push([x,y,h+wheelRadius])
    }
    if(tier>0)s.line(...axle,.058,ink)
  }
  deck(s)
  if(tier>0)for(const e of signs){
    apron(s,e)
    if(tier>=2)garland(s,e)
  }
  let j=0
  for(const side of signs)for(const end of signs)lamp(s,.656*side,.99*end,j++)
  if(tier>=2)for(const side of signs){
    for(let i=-2;i<=2;i++){
      const z=1.356+.009*cos(i*PI)
      box(s,.703*side,.376*i,1.2,.019,.019,z-1.2,d.red)
      if(tier===3)box(s,.703*side,.376*i,z,.023,.023,.037,copper)
    }
    for(const z of [1.264,1.349])box(s,.703*side,0,z,.027,1.085,.027,z>1.3?gold:d.red)
  }
  return wheels
}
