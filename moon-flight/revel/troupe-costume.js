// Three original roles: the laughing tanuki, the jade court musician
// and a flame-crested dancer. Geometry and paint are authored in stage metres.
import {add,sub,unit,blend,PI,mix,clamp} from '../sim.js'
import {at,frame,scale,cross,X,Y,Z} from './choreo.js'
import {ribbon,blossom,torso,plumes} from './costume.js'
const {cos,sin,abs,max,min}=Math, TAU=2*PI
const ink=[.019,.012,.026],hair=[.026,.017,.042],gold=[1.69,.82,.189],bronze=[.66,.249,.049]
const ivory=[1.322,1.154,.94],jade=[.036,.273,.188],water=[.132,.624,.473],mint=[.463,.996,.794]
const pine=[.028,.168,.102],leaf=[.145,.438,.139],apricot=[1.263,.304,.061]
const red=[.981,.046,.029],coral=[1.277,.18,.106],skin=[1.048,.629,.495]
const grape=[.138,.048,.26],plum=[.048,.022,.127],violet=[.339,.097,.468],ember=[1.805,.252,.029]
const wear={
  umbrella:{coat:apricot,top:[1.104,.137,.032],lapel:pine,obi:jade,border:gold,cord:ivory,thread:red},
  koto:{coat:mint,top:ivory,lapel:water,obi:[.444,.243,.062],border:gold,cord:jade,thread:mint,flatBack:true},
  poi:{coat:grape,top:plum,lapel:ember,obi:ink,border:gold,cord:violet,thread:ember,flatBack:true}
}
const row=(f,h,w,d,y=0)=>[at(f,0,y,h),scale(f.x,w),scale(f.y,d)]
function footwear(g,p,f){
  const shoe=frame(f.ankle,f.yaw),poi=p.id==='poi'
  const base=(z,w,d,y)=>row(shoe,z,w,d,y)
  g.shell([base(-.078,.059,.135,-.036),base(-.056,.068,.143,-.04),base(-.046,.067,.14,-.04)],
    j=>j?bronze:ink)
  g.shell([base(-.045,.061,.134,-.04),base(-.017,.061,.128,-.04),
    base(.018,.046,.056,0),base(.069,.042,.046,0)],poi?plum:ivory)
  if(g.mid){
    const tie=at(shoe,0,-.107,-.001)
    for(const s of [-1,1])g.rod(at(shoe,s*.055,-.017,-.014),tie,.008,poi?ember:jade)
    g.gem(tie,.013,gold)
  }
  if(p.koto){
    g.rod(f.ankle,f.knee,.042,ivory,.066)
    return
  }
  const leg=(u,r)=>{
    const q=u<.5?blend(f.ankle,f.knee,2*u):blend(f.knee,f.hip,2*u-1)
    return [q,scale(shoe.x,r),scale(shoe.y,r*.98)]
  }
  const rows=poi?[[.05,.047],[.209,.061],[.326,.059],[.4,.066],[.426,.071],[.489,.082],
    [.55,.084],[.731,.105],[.816,.11],[.986,.112],[1.047,.113]]:
    [[.05,.043],[.209,.053],[.306,.058],[.359,.057],[.389,.074],[.428,.076],
      [.45,.101],[.58,.13],[.768,.15],[.94,.125],[1.038,.112]]
  const colors=poi?[ink,plum,ink,ember,grape,plum,plum,bronze,grape,grape]:
    [pine,ivory,ivory,red,leaf,pine,jade,pine,jade,pine]
  g.shell(rows.map(([u,r])=>leg(u,r)),(j,i)=>scale(colors[j],i%2?.836:1.03))
  if(g.mid)for(const h of [.131,.251,.3]){
    const r=h===.131?.055:.065
    g.shell([leg(h,r),leg(h+.021,r+.001)],h===.131?gold:poi?ember:pine,8,false)
  }
}

function outerPanels(g,p){
  const {waist:w,amp,t}=p,poi=p.id==='poi'
  const moving=amp*(.72+.28*cos(2.3*t))
  for(const s of [-1,1]){
    const cloth=(u,v)=>{
      const f=max(0,(v-.116)/.884), wind=sin(2.23*t+5*f+s)
      const angle=s*mix(.36+f*.92,PI,u)
      const x=sin(angle)*(.159+f*(poi?.205:.18))+s*.036*wind*f*amp
      const y=-cos(angle)*(.106+.135*f)+f*(.066+.045*moving*wind)
      const hem=poi?.477+.184*u+.063*sin(PI*u*2):.371+.051*u
      return at(w,x,y,.127-v*hem+.061*f*moving*wind)
    }
    const rows=[0,.27,.55,.81,.869,.932,.957,1]
    const colors=poi?[plum,grape,grape,violet,ember,gold,ink]:[red,apricot,apricot,ivory,pine,gold,pine]
    const n=g.full?12:7
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n
      for(let j=1;j<rows.length;j++){
        const u=rows[j-1],v=rows[j]
        g.quad(cloth(a,u),cloth(b,u),cloth(b,v),cloth(a,v),scale(colors[j-1],i%2?.794:1.04))
      }
    }
    ribbon(g,(v,u)=>cloth(u,v),-.019,.019,gold)
    if(poi){
      const streamer=(v,o)=>at(w,s*(.152+o+.128*v+.235*v*moving*sin(4*v+t*2.2+s)),
        .093+v*.304+o*sin(PI*v),.127-v*.603+.147*v*moving*cos(6*v+t*2.59))
      ribbon(g,streamer,-.044,.044,u=>blend(ember,red,u))
      ribbon(g,streamer,.044,.052,gold)
    }
  }
}

// A kneeling robe needs separate lap and shin contours. Its lower rows stay
// at the floor when the shoulders bow, and the upper folds wrap the bench.
function seatedRobe(g,p){
  const {root,waist:w}=p
  const bench=frame([0,.334,.396],0)
  for(const s of [-1,1])for(const k of [-1,1]){
    g.rod([s*.179,.335+k*.105,.008],[s*.179,.335+k*.105,.378],.035,ink)
  }
  g.shell([row(bench,-.036,.258,.187),row(bench,-.005,.259,.19),
    row(bench,.012,.261,.194),row(bench,.047,.241,.178)],j=>[ink,gold,jade][j],g.sides)
  const coords=[[.096,.263,.158,-.048],[.112,.268,.166,-.042],[.139,.268,.17,-.045],
    [.169,.263,.162,-.044],[.271,.247,.158,-.04],[.392,.248,.149,-.039],
    [.471,.25,.151,-.031],[.509,.258,.202,.026],[.538,.263,.253,.102],
    [.562,.247,.274,.152],[.585,.212,.196,.227]]
  const rows=coords.map(([h,r,d,y])=>[[root[0]*h*.62,y,h],scale(X,r),scale(Y,d)])
  rows.push(row(w,.101,.168,.114))
  const colors=[gold,jade,water,mint,water,mint,mint,ivory,mint,water,jade]
  g.shell(rows,(j,i)=>scale(colors[j],i%2?.867:1.04),g.full?24:14)
  const fold=(u,v)=>[mix(-.138,.121,u)+v,-.215+.017*sin(PI*u),.115+.364*u]
  ribbon(g,fold,-.023,.016,jade)
  ribbon(g,fold,.016,.022,gold)
  if(g.mid)for(let i=0;i<5;i++){
    const x=.136*cos(2.2*i),z=.158+.06*i
    const edge=-.042-.157*Math.sqrt(1-(x/.258)**2)
    blossom(g,(dx,dz)=>[x+dx,edge-.007+dx*x*2.28,z+dz],.028,i%2?ivory:gold,i)
  }
}

function sleeves(g,p,c,a){
  const {side:s,shoulder,elbow,wrist}=a,{waist:w}=p, poi=p.id==='poi'
  const dir=unit(sub(elbow,shoulder)),side=unit(cross(w.y,dir)),across=cross(dir,side)
  const ring=(u,r)=>[blend(shoulder,elbow,u),scale(side,r),scale(across,r)]
  const radii=poi?[.048,.08,.086,.083,.072,.073,.069,.064,.061]:
    [.039,.079,.092,.093,.095,.101,.103,.104,.108]
  const colors=poi?[grape,grape,plum,ember,ink,gold,grape,plum]:
    p.koto?[mint,mint,water,mint,mint,water,gold,jade]:
      [apricot,apricot,apricot,red,apricot,ivory,leaf,pine]
  g.shell([-.22,-.08,.1,.412,.57,.641,.751,.819,.91].map((u,i)=>ring(u,radii[i])),j=>colors[j])
  g.ellipsoid(elbow,scale(w.x,.061),scale(w.y,.063),scale(w.z,.067),p.koto?mint:poi?plum:skin,g.sides,4)
  g.rod(elbow,wrist,.059,p.koto?ivory:poi?grape:skin,.036,g.sides)
  const cuff=(a,b,r1,r2,c)=>g.rod(blend(elbow,wrist,a),blend(elbow,wrist,b),r1,c,r2,g.sides)
  if(p.koto){
    cuff(.04,.58,.075,.081,mint)
    cuff(.58,.726,.082,.073,jade)
    cuff(.726,.77,.073,.071,gold)
    cuff(.77,.887,.069,.061,ivory)
    const fall=(u,v,f)=>{
      const base=blend(blend(shoulder,elbow,.47),blend(elbow,wrist,.49),u)
      const wind=.031*sin(4.1*v+1.63*p.t+s)*p.amp
      return [base[0]+s*(.066*f+.013*sin(u*12)+.046*v+wind*v),
        max(.118,base[1]+v*(.175-.165*u))+.053*f*cos(PI*u),base[2]-.37*v-.089*u*v]
    }
    for(const f of [-1,1]){
      const levels=[0,.331,.66,.835,.876,.949,1],colors=[mint,mint,water,gold,jade,ivory]
      for(let j=0;j<levels.length-1;j++){
        ribbon(g,(u,v)=>fall(u,v,f),levels[j],levels[j+1],colors[j],g.full?10:5)
      }
    }
    for(const u of [0,1])ribbon(g,(v,f)=>fall(u,v,f),-1,1,jade,6)
    ribbon(g,(u,f)=>fall(u,1,f),-1,1,ivory,6)
    return
  }
  cuff(.337,.941,.059,.04,poi?plum:pine)
  for(const v of [.335,.502,.818,.929]){
    const r=.074-.033*v
    cuff(v,v+.043,r,r-.001,v===.502?c.thread:gold)
  }
  if(poi){
    const patch=(u,a)=>add(blend(shoulder,elbow,u),w.y,a)
    const crown=add(shoulder,w.z,.092)
    g.tri(patch(.121,.083),patch(.121,-.083),crown,ember)
    g.tri(patch(.121,-.083),crown,add(add(shoulder,w.z,.041),w.x,s*.198),gold)
  }
}

function faceTools(g,h){
  const q=(x,y,z)=>at(h,x*.001,y*.001,z*.001)
  const orb=(x,y,z,w,d,r,col,n=g.sides)=>g.ellipsoid(q(x,y,z),scale(h.x,w*.001),
    scale(h.y,d*.001),scale(h.z,r*.001),col,n,5)
  const curve=(x,z,l=0)=>q(x,-118+.0052*x*x+.00186*z*z-l,z)
  const oval=(x,z,w,r,l,col)=>{
    const n=g.full?18:10,center=curve(x,z,l),edge=a=>curve(x+w*cos(a),z+r*sin(a),l)
    for(let j=0;j<n;j++)g.tri(center,edge(TAU*j/n),edge(TAU*(j+1)/n),col)
  }
  const stroke=(s,a,b,c,t,l,col)=>{
    const point=(u,v)=>{
      const x=a[0]*(1-u)**2+2*b[0]*u*(1-u)+c[0]*u*u
      const z=a[1]*(1-u)**2+2*b[1]*u*(1-u)+c[1]*u*u+v*(sin(PI*u)**.54)
      return curve(x*s,z,l)
    }
    ribbon(g,point,-t,t,col,g.full?14:8)
  }
  return {q,orb,curve,oval,stroke}
}

function tanuki(g,p,h,f){
  const {q,orb,oval,stroke}=f
  const clay=[.619,.171,.057],muzzle=[1.266,.844,.396]
  for(const s of [-1,1]){
    orb(s*88,-13,92,46,33,46,ink)
    orb(s*91,-37,92,35,21,34,clay)
    orb(s*92,-53,92,23,8,22,coral)
    oval(s*51,9,47,33,6,ink)
    oval(s*48,7,29,19,10,muzzle)
    stroke(s,[25,4],[45,24],[70,4],4.7,15,ink)
    stroke(s,[23,42],[40,61],[72,42],6.3,5,ivory)
    if(g.mid)for(let j=0;j<3;j++)stroke(s,[62,-24-5*j],[81,-26-6*j],[98,-18-10*j],1.75,5,ink)
  }
  oval(0,-48,66,46,9,muzzle)
  oval(0,-65,30,15,16,ink)
  oval(0,-73,18,6,19,red)
  for(const s of [-1,1]){
    orb(22*s,-126,-39,33,21,24,ivory)
    stroke(s,[0,-48],[21,-68],[38,-49],2.3,31,ink)
  }
  orb(0,-145,-28,22,16,15,ink)
  g.gem(q(-8,-162,-24),.0047,ivory)
  for(const s of [-1,1]){
    const pin=q(s*106,-58,-15)
    g.gem(pin,.016,gold)
    if(g.mid)g.fringe(pin,.096,red,p.t*1.9+s)
  }
  g.shell([row(h,.062,.116,.119),row(h,.086,.119,.123),row(h,.094,.115,.117)],j=>j?gold:pine)
  const leafPoint=q(7,-77,172),root=q(-38,-97,91)
  g.tri(leafPoint,q(-49,-101,145),root,leaf)
  g.tri(leafPoint,q(20,-99,118),root,jade)
  g.paint(leafPoint,root,.002,gold)
  g.gem(q(0,-122,76),.011,gold)
}

function musician(g,p,h,f){
  const {q,orb,curve,oval,stroke}=f
  const blink=clamp(abs((p.t+1.69)%4.3-2.42)*9.7,.09,1)
  const lips=[.657,.024,.054],brow=[.126,.041,.04]
  for(const s of [-1,1]){
    stroke(s,[16,35],[44,53],[74,35],3.1,4,brow)
    stroke(s,[17,3],[43,6+15*blink],[76,11],6.4*blink,4,ivory)
    stroke(s,[18,4],[44,8+17*blink],[78,12],3.5,7,ink)
    stroke(s,[53,6],[71,7],[81,19],1.8,8,lips)
    if(blink>.23){
      const y=7+6.6*blink
      oval(s*43,y,8.1,6.6*blink,9,jade)
      oval(s*43,y,4.9,5.7*blink,10,ink)
      oval(s*41,y+2,2.1,2*blink,11,ivory)
    }
    stroke(s,[47,-16],[58,-24],[77,-15],3.5,4,[1.173,.306,.272])
    g.tri(curve(0,19,2),curve(12*s,-25,2),q(0,-136,-27),s<0?ivory:skin)
    orb(s*104,21,63,53,86,74,hair)
    orb(s*113,9,82,43,61,31,jade)
    const pin=q(s*129,-49,65)
    g.gem(pin,.023,gold)
    if(g.mid)blossom(g,(x,z)=>add(add(pin,h.x,x),h.z,z),.039,ivory,.24)
    for(let j=0;j<3;j++){
      const top=q(s*(104+j*11),-46,43-11*j)
      const low=add(top,[.116*sin(p.t*1.67+j),-.08,-1],.089+.013*j)
      g.rod(top,low,.0022,gold)
      g.gem(low,.009,j%2?gold:mint)
    }
  }
  stroke(1,[-24,-54],[0,-64],[24,-54],4.9,5,lips)
  stroke(1,[-13,-60],[0,-68],[13,-60],2.2,6,coral)
  g.quad(curve(0,67,5),curve(-8,54,5),curve(0,43,5),curve(8,54,5),jade)
  orb(0,76,128,88,81,58,hair)
  g.rod(q(-186,46,128),q(171,46,142),.005,gold)
  g.gem(q(-186,46,128),.017,mint)
  for(let i=-4;i<=4;i++){
    const a=i*.22
    const stem=q(41*sin(a),-19,99)
    const end=q(112*sin(a),-26,104+61*cos(a))
    g.rod(stem,end,.004,gold,.003)
    g.gem(end,.011,i%2?jade:mint)
  }
}
function fireMask(g,p,h,f){
  const {q,orb,curve,oval,stroke}=f
  for(const s of [-1,1]){
    plumes(g,h,s,[[46,-42,59],[121,-6,197],[96,-36,20]],ember,grape)
    plumes(g,h,s,[[78,-54,42],[154,-22,133],[110,-42,-3]],gold,red)
    plumes(g,h,s,[[79,-49,2],[164,-3,49],[101,-46,-39]],violet,ember)
    stroke(s,[14,3],[48,38],[97,47],10,6,ember)
    stroke(s,[14,-4],[44,5],[84,24],10,7,ink)
    stroke(s,[22,1],[46,4],[71,18],5,10,gold)
    oval(s*47,8,2.9,5.6,13,ivory)
    stroke(s,[23,-35],[67,-24],[99,4],5,6,red)
    stroke(s,[26,-47],[62,-36],[84,-24],3,6,gold)
    g.tri(curve(s*16,-27,2),curve(0,32,3),q(0,-149,-41),s===1?grape:violet)
    g.tri(curve(s*47,-59,5),curve(0,-103,4),q(0,-149,-41),s===1?ink:plum)
    const e=q(s*103,-54,-21)
    g.gem(e,.017,gold)
    if(g.mid)g.fringe(e,.125,ember,p.t*2+s)
  }
  g.quad(curve(0,98,6),curve(-19,61,6),curve(0,28,6),curve(19,61,6),gold)
  g.quad(curve(0,86,8),curve(-11,61,8),curve(0,41,8),curve(11,61,8),red)
  orb(0,83,131,57,56,46,ember)
  const lock=(u,w)=>[q(83*u*sin(5*u+p.t*2.19)*p.amp,85+184*u,139+68*sin(4*u)-313*u*u),
    scale(h.x,w),scale(h.y,w)]
  g.shell([lock(1,.007),lock(.87,.031),lock(.61,.048),lock(.4,.056),lock(.17,.042),lock(0,.031)],
    (j,i)=>j===0?ember:i%2?hair:grape,g.sides)
}

function face(g,p){
  const h=p.head,f=faceTools(g,h), {orb,curve}=f
  const tan=!!p.canopy, musicianRole=!!p.koto
  const pigment=tan?[.711,.213,.066]:musicianRole?[1.144,.793,.673]:plum
  orb(0,-4,-15,94,101,111,skin)
  orb(0,29,21,116,113,134,hair)
  const outline=tan?[[-101,34],[-82,72],[-44,105],[-9,111],[33,102],[69,84],[96,57],[107,9]]:
    [[-106,19],[-91,47],[-61,73],[-24,92],[7,99],[41,99],[79,86],[106,46],[111,8]]
  const n=g.full?20:g.mid?14:8
  let prev
  for(const [h,w] of outline){
    const next=Array.from({length:n+1},(_,j)=>curve(w*(2*j/n-1),h))
    if(prev)for(let j=0;j<n;j++){
      const shade=.981-.176*abs(j*2/n-1)+.045*sin(j*.41)
      g.quad(prev[j],prev[j+1],next[j+1],next[j],scale(pigment,shade))
    }
    if(prev)for(const j of [0,n]){
      const edge=a=>add(a,p.head.y,.027)
      g.quad(prev[j],next[j],edge(next[j]),edge(prev[j]),musicianRole?skin:gold)
    }
    prev=next
  }
  if(tan)tanuki(g,p,h,f)
  else if(musicianRole)musician(g,p,h,f)
  else fireMask(g,p,h,f)
}

export function dressTroupe(g,p){
  const c=wear[p.id]
  for(const f of p.feet)footwear(g,p,f)
  if(p.koto)seatedRobe(g,p)
  else outerPanels(g,p)
  torso(g,p,c)
  for(const a of p.arms)sleeves(g,p,c,a)
  face(g,p)
}
