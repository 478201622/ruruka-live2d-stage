// Stage coordinates throughout: X across the apron, Y upstage, Z above the floor.
// All colour is linear. Use small luminous accents against darker lacquer.
import {add,blend,mix} from '../sim.js'
const {PI,cos,sin,abs,max,sqrt}=Math,TAU=2*PI,Z=[0,0,1]
const ruby=[.65,.022,.017],scarlet=[1.16,.044,.025],ink=[.025,.009,.023],wine=[.134,.019,.025]
const brass=[.8,.276,.044],gold=[1.81,.875,.18],pale=[2.8,1.7,.66],ivory=[1.32,.884,.53]
const scale=(c,k)=>[c[0]*k,c[1]*k,c[2]*k]
const polar=(r,a,z)=>[r*cos(a),r*sin(a),z]
const offset=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z]
export {lathe,box,band,wood,offset,polar,scale}

// A shaded turned profile. The upper cap lies exactly on the supplied datum.
function lathe(s,x,y,profile,n,cap){
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n,t=.79+.19*cos(a+1.9)+.06*sin(3*a)
    const at=(j,u)=>[x+profile[j][0]*cos(u),y+profile[j][0]*sin(u),profile[j][1]]
    for(let j=0;j<profile.length-1;j++)
      s.quad(at(j,a),at(j,b),at(j+1,b),at(j+1,a),scale(profile[j][2],t))
    if(cap){
      const k=profile.length-1
      s.tri(at(k,a),at(k,b),[x,y,profile[k][1]],cap)
    }
  }
}
function box(s,x,y,z,w,d,h,color){
  const corner=(i,l)=>[x+(i===1||i===2?w:-w),y+(i>1?d:-d),z+l*h]
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    s.quad(corner(i,0),corner(j,0),corner(j,1),corner(i,1),scale(color,[1,.59,.65,.86][i]))
  }
  s.quad(corner(0,1),corner(1,1),corner(2,1),corner(3,1),scale(color,1.18))
}
// Tapered wood with a broad lit face and two narrower return faces.
function wood(s,a,b,r,h,color){
  const dx=b[0]-a[0],dz=b[2]-a[2],norm=sqrt(dx*dx+dz*dz)||1
  const u=[dz/norm,0,-dx/norm],v=[0,1,0]
  const p=(o,i,w)=>add(add(o,u,i===1||i===2?w:-w),v,i>1?w:-w)
  for(let i=0;i<4;i++)s.quad(p(a,i,r),p(a,(i+1)%4,r),p(b,(i+1)%4,h),p(b,i,h),scale(color,[1,.56,.68,1.27][i]))
}
function band(s,r,w,z,color,n){
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n
    s.quad(polar(r-w,a,z),polar(r,a,z),polar(r,b,z),polar(r-w,b,z),color)
  }
}
// Lacquered comma crest. The same stencil fits a level dais or an inclined skin.
function tomoe(s,at,r,color){
  const n=s.far?4:s.simple?7:13
  for(let i=0;i<3;i++){
    const p=(j,d)=>{
      const t=j/n,a=i*TAU/3+t*2.7
      const w=.375*sqrt(max(0,1-(t*2-1)**2))*(1-t)**1.29
      const rr=r*(.408+t*.498+d*w)
      return at(rr*cos(a),rr*sin(a))
    }
    for(let j=0;j<n;j++)s.quad(p(j,-1),p(j,1),p(j+1,1),p(j+1,-1),color)
  }
}

function drumFloor(s){
  const n=s.far?20:s.simple?36:72
  lathe(s,0,0,[[1.57,-.055,ink],[1.57,-.018,brass],[1.54,0]],n,[.315,.029,.033])
  band(s,1.526,.028,.003,gold,n)
  band(s,1.253,.014,.003,brass,n)
  tomoe(s,(x,y)=>[x,y,.003],1.17,[.51,.066,.031])
  if(s.simple)return
  // Scallops echo the sea surrounding the shrine.
  for(let i=0;i<24;i++){
    const a=(i+.5)*TAU/24
    const p=(u,r)=>add(polar(1.276,a,.004),polar(r,a+u,.0))
    for(let j=0;j<7;j++){
      const u=(j/7-.5)*PI,v=((j+1)/7-.5)*PI
      for(const r of [.154,.088])
        s.quad(p(u,r),p(v,r),p(v,r+.012),p(u,r+.012),i%2?brass:gold)
    }
  }
}
function odaiko(s,side,outer){
  const r=outer?.415:.562,x=side*(outer?2.51:1.525),y=outer?.32:1.22,z=outer?.697:1.04
  const q=[x,y,z],a=-side*(outer?.52:.25),tilt=outer?.34:.16
  const ux=[cos(a),sin(a),0],front=[sin(a)*cos(tilt),-cos(a)*cos(tilt),sin(tilt)]
  const up=[-sin(a)*sin(tilt),cos(a)*sin(tilt),cos(tilt)]
  const face=(t,u,v)=>add(add(add(q,front,r*t),ux,r*u),up,r*v)
  const p=(t,rho,b)=>face(t,rho*cos(b),rho*sin(b))
  const n=s.far?8:s.simple?12:outer?18:24
  if(!s.mirror)s.shadows.push([[x,y,-.017],[r*1.57,0,0],[0,.66,0],ink,.63])
  // The barrel bows out between iron hoops. Each shoulder is lashed separately.
  for(const e of [-1,1]){
    const lo=side=>offset(add(q,ux,side*r*.81),0,e*.19,-z-.065)
    const end=side=>offset(add(q,ux,side*r*1.04),0,e*.19,-.24*r)
    wood(s,lo(-1),end(1),.056,.037,wine)
    wood(s,lo(1),end(-1),.056,.037,ink)
    s.line(end(-1),end(1),.023,brass)
  }
  for(let i=0;i<n;i++){
    const b=i*TAU/n,d=(i+1)*TAU/n,k=.77+.22*cos(b-2.06),stripe=i%2?.92:1
    const hoop=(u,v,l,h,c)=>s.quad(p(u,l,b),p(u,l,d),p(v,h,d),p(v,h,b),scale(c,k))
    hoop(-.62,0,.94,1.04,scale(ruby,stripe))
    hoop(0,.53,1.04,.94,scale(scarlet,stripe))
    if(s.far)hoop(.53,.695,.94,.886,ink)
    else{
      hoop(.53,.6,.94,.978,brass)
      hoop(.6,.68,.978,.936,ink)
      hoop(.68,.695,.936,.886,ivory)
    }
    if(!s.simple){
      hoop(.695,.695,.886,.814,ivory)
      s.quad(p(.695,.814,b),p(.695,.814,d),p(.695,.731,d),p(.695,.731,b),scale(ivory,.61+.07*sin(b)))
    }
    const rim=s.simple?.886:.731
    s.tri(p(.695,rim,b),p(.695,rim,d),face(.695,0,0),scale(ivory,.76+.065*sin(b)))
    s.tri(p(-.62,.94,b),p(-.62,.94,d),face(-.62,0,0),scale(ivory,.51))
    if(!s.simple){
      const mid=(b+d)*.5
      s.line(p(.705,.85,b),p(.705,.85,d),r*.012,ruby)
      s.line(p(.669,.958,mid),p(.684,.939,mid),r*.024,gold)
      s.line(p(-.62,.95,b),p(0,1.052,mid),.007,brass)
      s.line(p(0,1.052,mid),p(.53,.952,d),.007,brass)
    }
  }
  tomoe(s,(u,v)=>face(.704,u,v),.716,scale(wine,1+s.strong*1.4))
  if(s.energy>0)s.lights.push([face(.712,0,0),r,pale,.2*s.energy])
}

function paperLantern(s,o,r,k,red){
  const color=blend(red?[1.78,.076,.019]:[2.36,.615,.083],pale,.55*k)
  const [x,y,z]=o
  const n=s.simple?7:10
  if(s.far){
    lathe(s,x,y,[[.56*r,z-r,scale(color,.64)],[r,z,color],[.56*r,z+r]],5,brass)
    return
  }
  lathe(s,x,y,[
    [.56,z-r*1.15,ink],[.56,z-r*.96,scale(color,.51)],[.86,z-r*.73,scale(color,.86)],
    [1,z-r*.4,color],[1,z+r*.4,scale(color,.86)],[.86,z+r*.73,scale(color,.55)],
    [.56,z+r*.96,ink],[.56,z+r*1.15]
  ].map(([rr,v,c])=>[rr*r,v,c]),n,brass)
  if(s.simple)return
  for(const h of [-.65,-.4,.4,.65]){
    const rr=(abs(h)>.5?.917:1.006)*r
    s.ring(add(o,Z,h*r),[rr,0,0],[0,rr,0],.0045,abs(h)>.5?wine:brass,1,n)
  }
  const v=[x,y-r*1.025,z]
  const p=(u,w)=>offset(v,u*r,0,w*r)
  s.quad(p(-.276,0),p(0,-.299),p(.276,0),p(0,.299),red?pale:ruby)
}

// Bent crossbars, paper shades and tassels are independent of the performer.
function lanternRack(s,side){
  const x=2.245*side,y=2.19,z=2.915
  for(const i of [-1,1]){
    const u=x+.789*i
    box(s,u,y,-.054,.18,.264,.131,ink)
    box(s,u,y,.077,.14,.172,.062,brass)
    box(s,u,y,.139,.057,.064,z-.01,ruby)
    for(const v of [z-.207,z+.029,.35])box(s,u,y,v,.071,.079,.064,gold)
  }
  box(s,x,y,z-.056,1.13,.081,.12,wine)
  box(s,x,y,z+.064,1.19,.109,.041,ink)
  box(s,x,y,z-.19,1,.049,.052,ruby)
  for(const i of [-1,1]){
    const u=x+i*1.125
    box(s,u,y,z-.055,.03,.086,.13,brass)
    wood(s,[u,y,z+.08],[u+i*.185,y,z+.17],.043,.021,ink)
  }
  for(let j=0;j<5;j++){
    const i=j-2,breathe=sin(s.wind*1.18+x*.7+j*.66)
    const r=i===0?.221:.157,m=abs(i),u=x+i*.427
    const light=s.pulse((side>0?4-j:j)*.22),v=z-.545-.278*m+.012*breathe
    const o=[u+.036*breathe,y+.023*sin(s.wind+u),v]
    s.line([u,y,z-.14],add(o,Z,r),.009,ink)
    paperLantern(s,o,r,light,!!(m%2))
    if(!s.simple){
      const tip=offset(o,.044*breathe,0,-r*1.92)
      s.line(add(o,Z,-r),tip,.012,gold)
      s.line(tip,offset(tip,.047*breathe,0,-.17),.021,scarlet)
    }
    s.lights.push([o,r*2.54,[2.9,.52,.084],.28+.62*light])
  }
}
function shrine(s){
  drumFloor(s)
  for(const side of [-1,1]){
    if(s.clear(side*2.25,2.2,1.25))lanternRack(s,side)
    if(s.clear(side*1.52,1.22,.65))odaiko(s,side,false)
    if(s.clear(side*2.51,.32,.53))odaiko(s,side,true)
  }
}

const plum=[.139,.021,.06],rose=[1.5,.113,.281],shell=[1.985,.834,1.194]
const charcoal=[.039,.013,.037],indigo=[.038,.043,.103]

function flowerFloor(s){
  const n=s.far?20:s.simple?30:60
  lathe(s,0,0,[[1.61,-.344,plum],[1.61,-.083,brass],[1.605,-.062,ink],[1.59,-.025,gold],[1.566,0]],n,[.154,.045,.079])
  band(s,1.538,.028,.003,brass,n)
  band(s,1.231,.013,.003,brass,n)
  band(s,1.17,.018,.003,[.701,.273,.291],n)
  // Ten folded petals in the centre, a row of interlocking stars at the edge.
  for(let i=0;i<10;i++){
    const a=i*TAU/10
    const mid=polar(.087,a,.003),tip=polar(1.06,a,.003)
    for(const side of [-1,1]){
      const edge=polar(.807,a+side*.263,.003)
      s.tri(mid,edge,tip,side<0?[.228,.058,.097]:[.324,.079,.121])
      s.line(edge,tip,.008,brass)
    }
  }
  if(!s.simple)for(let i=0;i<30;i++){
    const a=i*TAU/30
    for(const side of [-1,1]){
      const tip=polar(1.362,a+side*.101,.006),start=polar(1.49,a,.006),root=polar(1.251,a,.006)
      s.line(root,tip,.005,brass)
      s.line(start,tip,.007,gold)
      s.tri(polar(1.31,a,.006),polar(1.366,a+side*.054,.006),polar(1.44,a,.006),i%3?rose:ivory)
    }
  }
}
function flower(s,o,r,facing,col){
  const p=(u,v)=>offset(o,r*cos(u)*v,-.011*v,r*sin(u)*v)
  for(let i=0;i<5;i++){
    const a=i*TAU/5+facing
    const left=p(a-.49,.71),right=p(a+.49,.71)
    if(s.simple)s.tri(o,p(a-.41,1),p(a+.41,1),i%2?col:shell)
    else{
      const notch=p(a,.79)
      s.tri(o,left,p(a-.196,1),col)
      s.tri(o,right,p(a+.196,1),shell)
      s.quad(o,p(a-.196,1),notch,p(a+.196,1),col)
    }
  }
  if(!s.simple){
    const q=offset(o,0,-.012,0)
    s.line(q,offset(q,0,0,r*.12),r*.19,gold)
  }
}
// A painted byōbu. The upper shoji rail and a cloud band follow every fold.
function screen(s,side){
  const n=3
  const stop=i=>[side*(.95+.627*i),1.89+(i%2)*.265,side===1?1.71:1.95]
  for(let i=0;i<n;i++){
    const a=stop(i),b=stop(i+1)
    const point=(t,z,d=0)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)-d,z]
    const strip=(lo,hi,d,col)=>s.quad(point(0,lo,d),point(1,lo,d),point(1,hi,d),point(0,hi,d),col)
    const h=a[2]+.027*sin(i*2.1)
    strip(-.263,h,0,scale(indigo,i%2?.79:1.08))
    strip(.09,.273,.009,plum)
    for(const z of [.052,.28,h-.055]){
      s.line(point(0,z,.024),point(1,z,.024),.029,ink)
      s.line(point(0,z+.025,.037),point(1,z+.025,.037),.008,gold)
    }
    for(const k of [0,1]){
      box(s,point(k,0)[0],point(k,0)[1],-.231,.019,.042,h+.231,ink)
      s.line(point(k,.036,.052),point(k,h,.052),.007,brass)
    }
    if(s.simple)continue
    // Gold leaf over indigo silk. Overlapping ridges are continuous at the folds.
    for(let j=0;j<3;j++){
      const ridge=t=>.405+.176*j+.123*sin(2.48*(i+t)+j)+.036*sin(6.35*(i+t)+j)
      const p=(t,h)=>point(t,h,.018-.004*j)
      for(let k=0;k<6;k++){
        const u=k/6,v=(k+1)/6
        s.quad(p(u,.32),p(v,.32),p(v,ridge(v)),p(u,ridge(u)),[plum,[.102,.102,.163],[.201,.113,.149]][j])
        s.line(p(u,ridge(u)),p(v,ridge(v)),.006,j%2?brass:gold)
      }
    }
    for(let j=0;j<5;j++){
      const t=.46+.267*cos(i+j*3.87)
      const z=.991+.117*j+.04*sin(i+j)
      const w=.11+.061*sin(j*.861)
      s.line(point(t-w,z,.014),point(t+w,z,.014),j%2?.017:.009,j%2?brass:gold)
      s.line(point(t-w*.51,z-.043,.014),point(t+w*1.186,z-.043,.014),.006,brass)
    }
    for(let j=0;j<9;j++){
      const t=(j+.5)/9
      const p=point(t,.177,.016)
      s.line(offset(p,0,0,-.039),offset(p,0,0,.039),.011,i%2?brass:gold)
    }
  }
}

// The spread of a wagasa is a hinge angle. As the radius contracts, each
// bamboo rib rotates about its crown and retains its length.
function parasol(s,side,small){
  const red=small?side===1:side===-1
  const x=side*(small?1.265:1.965),y=small?.957:1.034,z=small?.57:side<0?1.488:1.926
  const r=small?.503:side<0?1.012:.967
  const t=s.beat+(side<0?0:8)+(small?4:0)
  const dance=.5-.5*cos(t*TAU/16)
  const open=.951+.038*sin(s.wind*.6+side)-(s.calm?.095:.49)*s.strong*dance**3*(1-s.finale)
  const roll=s.wind*(red?.094:-.065)+s.strong*(s.calm?.19:.71)*sin(t*TAU/8)
  const slant=side*(small?.24:.382),pitch=small?.746:.557
  const u=[cos(slant),sin(slant),0],v=[-sin(slant)*sin(pitch),cos(slant)*sin(pitch),cos(pitch)]
  const w=[sin(slant)*cos(pitch),-cos(slant)*cos(pitch),sin(pitch)]
  const top=add([x,y,z],w,r*.335),hub=add(top,w,-r*.842)
  const length=sqrt(1.107-open*open)
  const point=(a,t,d=0)=>{
    const b=a+roll,l=r*open*t
    return add(add(add(top,u,cos(b)*l),v,sin(b)*l),w,r*(d-t*length+.086*t*(1-t)))
  }
  const near=red?[1.18,.047,.047]:[1.593,.92,.757],trim=red?ivory:rose
  const n=s.far?10:s.simple?16:small?20:32
  const base=[hub[0],hub[1],-.311]
  box(s,hub[0],hub[1],-.364,.118,.126,.394,charcoal)
  wood(s,base,hub,.029,.018,brass)
  s.line(hub,add(top,w,.054),.018,ink)
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n,k=(i%2?.8:1.009)*(.97+.095*sin(a+roll))
    const panel=(lo,hi,col)=>s.quad(point(a,lo),point(b,lo),point(b,hi),point(a,hi),scale(col,k))
    if(s.simple)panel(0,1,near)
    else{
      panel(0,.196,red?wine:plum)
      panel(.196,.689,near)
      panel(.689,.755,trim)
      panel(.755,.91,near)
      panel(.91,.969,red?ivory:ruby)
      panel(.969,1,ink)
      for(const t of [.199,.775,.889])s.line(point(a,t,.009),point(b,t,.009),.005,brass)
      s.line(point(a,.25,.016),point(a,.7,.019),.0047,red?brass:plum)
      if(!small&&i%2===0){
        const m=(a+b)*.5
        s.quad(point(a,.451,.028),point(m,.562,.029),point(b,.451,.028),point(m,.367,.029),trim)
      }
      s.line(hub,point(a,.5,-.024),.006,brass)
    }
    s.line(point(a,.049,.006),point(a,.999,.006),.0047,red?wine:brass)
    s.line(point(a,1),point(b,1),.011,charcoal)
    s.tri(point(a,.104,.013),point(b,.104,.013),add(top,w,.079),i%2?brass:ink)
  }
  const glow=s.pulse(side===1?1.32:.275)
  s.lights.push([add(top,w,.082),r*.483,pale,.084+.427*glow])
}

function bough(s,side){
  // A windswept branch arches inward from the outer screen hinge.
  const t=s.wind*.724+side*.84
  const drift=.048*sin(t)+s.strong*.16*(.5+.5*sin(s.beat*PI/8+side*1.47))
  const point=(x,y,z)=>[side*(x-drift*max(0,z-1)),y,z+drift*.27]
  const joints=[[2.835,2.107,.041],[2.989,1.779,1.428],[2.818,1.604,2.236],
    [2.066,1.598,2.498],[1.649,1.701,2.83],[.9,1.62,2.996]]
  const main=joints.map(p=>point(...p))
  for(let j=1;j<main.length;j++)
    wood(s,main[j-1],main[j],.095-.015*j,.08-.014*j,charcoal)
  const twigs=[
    [2,[3.05,1.52,2.53],[3.21,1.43,2.86]],
    [2,[2.579,1.59,2.714],[2.643,1.63,3.066]],
    [3,[1.918,1.49,2.319],[1.483,1.457,2.343]],
    [4,[1.903,1.541,2.975],[1.983,1.569,3.22]],
    [5,[.783,1.583,2.782],[.482,1.526,2.706]]
  ]
  for(const [index,b,c] of twigs){
    const start=main[index],middle=point(...b),tip=point(...c)
    wood(s,start,middle,.027,.017,charcoal)
    wood(s,middle,tip,.017,.006,wine)
    const n=s.simple?2:4
    for(let i=0;i<n;i++){
      const v=i/(n-1),a=(i+index)*2.383+side
      const p=blend(middle,tip,v),q=offset(p,.103*cos(a),-.043,.088*sin(a))
      s.line(p,q,.008,wine)
      const k=s.pulse(index*.43)
      flower(s,q,(.092+.029*cos(a))*(1+k*.41),a+t*.073,i%2?[1.76,.459,.717]:[2.034,1.215,1.381])
      if(i===0)s.lights.push([add(q,[0,-.02,0]),.24,shell,.126+.473*k])
    }
  }
}
function garden(s){
  flowerFloor(s)
  for(const side of [-1,1]){
    if(s.clear(side*1.987,1.93,1.091)){
      screen(s,side)
      bough(s,side)
    }
    if(s.clear(side*1.965,1.034,1.067))parasol(s,side,false)
    if(s.clear(side*1.265,.957,.57))parasol(s,side,true)
  }
}

const jade=[.016,.207,.246],lagoon=[.011,.047,.094],teal=[.05,.535,.57],aqua=[.198,1.866,1.813]
const moon=[1.122,2.069,2.277]
function lotusFloor(s){
  const n=s.far?24:s.simple?36:72
  lathe(s,0,0,[[1.16,s.water-.083,lagoon],[1.21,-.13,brass],[1.26,-.098,jade],
    [1.31,-.049,brass],[1.31,-.023,teal],[1.288,0]],n,[.017,.105,.133])
  band(s,1.253,.022,.003,aqua,n)
  band(s,1.172,.021,.003,gold,n)
  band(s,.91,.009,.003,teal,n)
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    const o=polar(.094,a,.004),p=polar(1.124,a,.004)
    for(const side of [-1,1]){
      const b=polar(.732,a+side*.24,.004)
      s.tri(o,b,p,side>0?[.022,.22,.263]:[.024,.159,.218])
      if(!s.simple)s.line(b,p,.005,brass)
    }
    if(!s.simple){
      const q=polar(1.082,a+PI/12,.004)
      s.quad(q,polar(1.015,a+.205,.004),polar(.965,a+PI/12,.004),polar(1.015,a+.318,.004),moon)
    }
  }
  // Low, broad outer sepals and a shorter second whorl. The raised centre
  // vein is shared by the lit side and the shaded side of each curved petal.
  for(let row=0;row<2;row++)for(let i=0;i<16;i++){
    const a=(i+row*.5)*TAU/16,tip=row?1.655:1.894
    const light=s.pulse(i*.24),rise=.035*sin(a*3+s.wind*.69)+light*.063
    const h=(row?.25:.108)+rise+.133*sin(a)
    const p=(u,e)=>{
      const half=sin(u*PI)**.78
      const r=mix(row?1.228:1.06,tip,u)
      const z=(row?-.11:s.water-.022)+h*u*u+.065*u-.089*abs(e)*half
      return polar(r,a+e*.206*half,z)
    }
    const n=s.simple?2:5
    for(let j=0;j<n;j++){
      const u=j/n,v=(j+1)/n
      const c=row?blend([.146,.381,.497],moon,u*.96):blend(jade,teal,u)
      for(const side of [-1,1]){
        s.quad(p(u,0),p(u,side),p(v,side),p(v,0),scale(c,side>0?.72:1))
        if(row&&!s.simple)s.line(p(u,side),p(v,side),.008,side>0?teal:moon)
      }
    }
    if(row)s.lights.push([p(1,0),.15,aqua,.21+light*.65])
  }
}
function pendant(s,o,r,turn,lit){
  const n=s.simple?4:7
  const top=add(o,Z,r*1.7),lower=add(o,Z,-r*1.69)
  for(let i=0;i<n;i++){
    const a=turn+i*TAU/n,b=a+TAU/n
    const p=add(o,polar(r,a,.26*r)),q=add(o,polar(r,b,.26*r))
    const c=blend(jade,moon,.54+.39*sin(a*2+1.5)+.055*lit)
    s.tri(top,p,q,scale(c,1.092))
    s.tri(lower,p,q,scale(c,.46+.279*cos(a)))
    if(!s.simple){
      s.line(top,p,.0046,brass)
      s.line(p,q,.0046,pale)
    }
  }
  s.line(add(top,Z,-r*.36),add(top,Z,r*.11),r*.251,gold)
  s.line(lower,add(lower,Z,-.081),r*.18,brass)
  s.lights.push([offset(o,0,-r,0),r*(2.346+.56*lit),aqua,.244+.519*lit])
}
function reeds(s,side){
  const x=1.922*side,y=1.431
  lathe(s,x,y,[[.245,s.water-.08,lagoon],[.298,s.water+.08,brass],[.264,s.water+.13,jade],[.156,.127]],10,brass)
  const p=(u,v=0)=>[x+side*(.343*sin(u*PI*1.44)+.085*u),y+.094*sin(PI*u)+v,.07+u*2.62]
  const n=s.simple?7:15
  for(let i=0;i<n;i++){
    const a=p(i/n),b=p((i+1)/n)
    wood(s,a,b,.055-.028*i/n,.055-.028*(i+1)/n,lagoon)
    s.line(offset(a,0,-.053,0),offset(b,0,-.053,0),.014,gold)
  }
  const arm=u=>[side*(1.124+u*1.89),y-.089*u,2.484+.213*sin(u*PI)+.261*u]
  for(let i=0;i<n;i++){
    const a=arm(i/n),b=arm((i+1)/n)
    wood(s,a,b,.032,.032,jade)
    s.line(offset(a,0,-.032,.025),offset(b,0,-.032,.025),.014,gold)
  }
  const count=s.simple?3:5
  for(let j=0;j<count;j++){
    const i=j*(s.simple?2:1),a=arm(i/4)
    const t=s.wind*1.036+i*.594+side*.807
    const r=i===2?.157:i%2?.089:.115
    const len=.466+.26*(1+cos(i*2.261+side*.52))
    const vx=.104*sin(t)+s.strong*.051*sin(s.beat*.774+i)
    const o=offset(a,vx*len,.077*cos(t)*len,-len*sqrt(1-vx*vx))
    s.line(a,o,.006,brass)
    const lit=s.pulse(side===1?2.76-.487*i:.487*i)
    pendant(s,o,r,t*.423,lit)
    const q=add(o,Z,-r*1.69-.057)
    const end=offset(q,.086*sin(t-.444),0,-.23-.108*sin(i+side))
    s.line(q,end,.005,moon)
    s.line(end,offset(end,.024*sin(t),0,-.067),.018,gold)
    if(!s.simple)pendant(s,blend(a,o,.34),.039,-t,lit)
  }
}

function lightBoat(s,side,j){
  const t=s.wind*(.213+.018*j)+j*1.33+side
  const drift=s.strong*(.63+.28*sin(s.beat*.274+j))
  const x=side*(2.81+.943*j+.347*cos(t)-drift*.284)
  const y=.347+j*2.073+.531*sin(t*1.297)+drift+side*.24
  const z=s.water-.027+.021*sin(t*5)
  const heading=side*(.19+.564*cos(t))
  const u=[cos(heading),sin(heading),.032*sin(t*3)],v=[-sin(heading),cos(heading),.032*cos(t*3)]
  const p=(a,b,h)=>add(add([x,y,z+h],u,a),v,b)
  const loft=(i,d,h)=>{
    const a=(i-3)/3
    return p(a*.567,d*.194*(1-abs(a)**2.36),h+.137*a*a)
  }
  for(let i=0;i<6;i++){
    for(const d of [-1,1]){
      const q=(j,h)=>loft(j,d,h)
      s.quad(q(i,-.123),q(i,.059),q(i+1,.059),q(i+1,-.123),i%2?wine:lagoon)
      s.quad(q(i,.059),q(i,.09),q(i+1,.09),q(i+1,.059),brass)
    }
    s.quad(loft(i,-1,.091),loft(i+1,-1,.091),loft(i+1,1,.091),loft(i,1,.091),ink)
  }
  const lit=s.pulse(j*.631),o=p(0,0,.316)
  const color=blend([1.91,.592,.136],pale,.16+.688*lit)
  for(let i=0;i<4;i++){
    const corner=(j,h)=>p(j===1||j===2?.157:-.157,j>1?.129:-.129,h)
    const next=(i+1)%4
    s.quad(corner(i,.092),corner(next,.092),corner(next,.483),corner(i,.483),scale(color,i%2?.671:1))
    s.tri(corner(i,.483),corner(next,.483),p(0,0,.56),i%2?jade:teal)
    s.line(corner(i,.092),corner(i,.483),.013,wine)
    for(const h of [.133,.471])s.line(corner(i,h),corner(next,h),.012,ink)
  }
  if(!s.simple){
    s.quad(p(-.085,-.13,.31),p(0,-.13,.41),p(.085,-.13,.31),p(0,-.13,.21),scarlet)
    s.line(p(-.526,0,.222),p(-.526,0,.363),.014,brass)
  }
  s.lights.push([offset(o,0,-.146,0),.519,gold,.317+.41*lit])
  s.lights.push([p(-.526,0,.393),.139,pale,.535])
}
function waterGarden(s){
  lotusFloor(s)
  for(const side of [-1,1]){
    if(s.clear(side*2.034,1.431,.913))reeds(s,side)
    for(let j=0;j<(s.far?1:s.simple?2:4);j++)lightBoat(s,side,j)
  }
}

export function drawSet(s){
  if(s.id==='drum')shrine(s)
  if(s.id==='fan')garden(s)
  if(s.id==='flute')waterGarden(s)
}
