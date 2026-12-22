// The three original silhouettes share a joint rig, hand-painted surfaces
// and lacquer trim. No textures or external models are used.
import {add,sub,blend,unit,mix,PI,clamp} from '../sim.js'
import {at,frame,dot,scale,cross,Y,Z} from './choreo.js'
const {sin,cos,abs,min,max,sqrt,atan2}=Math, TAU=2*PI
const ink=[.021,.012,.03],black=[.009,.005,.014], hair=[.031,.017,.038]
const gold=[1.72,.85,.209],bronze=[.714,.251,.054],wax=[1.27,1.045,.864]
const vermilion=[1.028,.037,.029],ruby=[.623,.019,.041],russet=[.278,.013,.023]
const rose=[1.25,.295,.442],coral=[1.11,.095,.203],pink=[1.269,.663,.671]
const wine=[.311,.016,.075], plum=[.156,.027,.104],pearl=[1.325,1.198,1.074]
const teal=[.025,.326,.353],lagoon=[.022,.633,.714],mint=[.377,1.12,.965]
const navy=[.016,.056,.131],violet=[.074,.065,.18],skin=[.958,.537,.436]
const fabrics={
  drum:{coat:vermilion,top:ink,lapel:ink,obi:russet,border:gold,cord:wax,lining:russet,thread:vermilion},
  fan:{coat:pink,top:wax,lapel:coral,obi:plum,border:gold,cord:rose,lining:wine,thread:rose},
  flute:{coat:teal,top:lagoon,lapel:navy,obi:navy,border:mint,cord:gold,lining:navy,thread:mint}
}

const section=(f,h,w,d,y=0)=>[at(f,0,y,h),scale(f.x,w),scale(f.y,d)]
export function ribbon(g,path,a,b,tint,n=12){
  if(!g.mid)n=min(n,5)
  let l=path(0,a),r=path(0,b)
  for(let i=1;i<=n;i++){
    const u=path(i/n,a),v=path(i/n,b)
    g.quad(l,r,v,u,typeof tint==='function'?tint(i/n):tint)
    l=u;r=v
  }
}
// Flat gold leaf and floral embroidery, parameterized on the surface it sits on.
export function blossom(g,surface,r,tint,phase=0){
  const c=surface(0,0)
  for(let i=0;i<5;i++){
    const a=phase+TAU*i/5
    const pt=(x,y)=>surface(r*(x*cos(a)-y*sin(a)),r*(y*cos(a)+x*sin(a)))
    const l=pt(.64,.36),m=pt(.94,0),h=pt(.64,-.36)
    g.quad(c,l,m,h,i%2?tint:scale(tint,.83))
    if(g.full){
      g.tri(l,pt(.971,.205),m,tint)
      g.tri(h,pt(.971,-.205),m,tint)
    }
  }
  g.gem(c,.134*r,gold)
}
function sandals(g,p,f){
  const drum=!!p.drum, shoe=frame(f.ankle,f.yaw)
  const sole=(h,x,d,y)=>section(shoe,h,x,d,y)
  g.shell([sole(-.078,.064,.139,-.036),sole(-.055,.069,.144,-.036),
    sole(-.046,.068,.142,-.036)],j=>j?bronze:ink,g.sides)
  g.shell([sole(-.045,.063,.135,-.04),sole(-.023,.064,.129,-.036),
    sole(.009,.045,.069,.001),sole(.074,.043,.048,0)],drum?hair:wax,g.sides)
  if(g.mid){
    const knot=at(shoe,0,-.118,-.008)
    for(const s of [-1,1])g.rod(at(shoe,s*.055,-.021,-.014),knot,.009,p.flute?navy:ruby)
    g.gem(knot,.009,gold)
    if(!drum)g.paint(at(shoe,f.side*.021,-.16,-.02),knot,.002,ink)
  }
  if(!drum){
    g.rod(at(shoe,0,0,.06),add(f.knee,Z,-.11),.042,p.flute?navy:wax,.065)
    return
  }
  const {hip,knee,ankle}=f
  const place=(t,r)=>{
    const center=t<.5?blend(ankle,knee,t*2):blend(knee,hip,t*2-1)
    return [center,scale(shoe.x,r),scale(shoe.y,r*.94)]
  }
  const rows=[[.05,.046],[.25,.065],[.395,.066],[.41,.081],[.475,.093],
    [.539,.112],[.66,.119],[.91,.134],[1.035,.118]]
  g.shell(rows.map(([t,r])=>place(t,r)),(j,i)=>j<2?ink:j===2?bronze:
    scale([.064,.036,.062],1-.3*(i%2)))
  for(const h of [.124,.29,.354]){
    const r=h===.124?.058:.069
    g.shell([place(h,r),place(h+.024,r+.002)],h===.29?vermilion:wax,8,false)
  }
  if(g.full){
    for(let j=0;j<4;j++){
      const h=.13+j*.04
      const boot=(v,s)=>add(add(blend(ankle,knee,v*2),shoe.x,s*.036),shoe.y,-.052)
      g.paint(boot(h,1),boot(h+.04,-1),.004,ruby)
      g.paint(boot(h,-1),boot(h+.04,1),.004,ruby)
    }
  }
}

// The hem is solved in the floor plane, not in the torso's tilted plane.
// It can flare on a turn without one side dropping below the planks.
function skirt(g,p,c){
  const {waist:w,feet,t,amp,spin}=p, fan=!p.flute
  const n=g.full?40:g.mid?24:14, spinAbs=abs(spin)
  const flat=frame(p.root,atan2(w.x[1],w.x[0]))
  const top=at(w,0,0,.123), bottom=blend(feet[0].ankle,feet[1].ankle,.5)
  const knees=blend(feet[0].knee,feet[1].knee,.5)
  const curve=(a,v,off=0)=>{
    const phi=a-.39*spin*v+.041*amp*sin(2*t+a)*v*v
    const fold=sin(13*a)*(.006+.011*v)+.004*sin(6*a+t)
    const flare=v**2*((fan?.112:.066)+.135*spinAbs)+fold
    const radius=.156+.067*v+flare+off
    const depth=.109+.095*v+.71*flare+off
    const sway=amp*.034*v*v*sin(2*t+a)
    const h=.106+(fan?.038:.086)+.03*sin(3*a+t*1.62)*amp+.089*spinAbs
    const center=blend(top,bottom,v), bow=sin(PI*v)
    // Ease the fabric forward over the bent knees.
    center[0]+=bow*(knees[0]-p.root[0])*.68
    center[1]+=bow*(knees[1]-p.root[1])*.68
    center[2]=mix(top[2],h,v)
    return add(add(center,flat.x,sin(phi)*radius+sway),flat.y,-cos(phi)*depth)
  }
  const rows=[0,.16,.335,.55,.715,.831,.885,.908,.953,.978,1]
  const tones=fan?[wax,pink,pink,rose,rose,coral,wax,coral,wine,gold]:
    [teal,teal,teal,navy,navy,violet,mint,navy,ink,bronze]
  const grid=Array.from({length:n},(_,j)=>rows.map(v=>curve(TAU*j/n,v)))
  for(let j=0;j<n;j++){
    const a=TAU*j/n,b=TAU*(j+1)/n
    const k=.81+.169*cos(a+.5)-.101*(j%2)+.073*sin(13*a)
    const left=grid[j], right=grid[(j+1)%n]
    for(let i=1;i<rows.length;i++){
      g.quad(left[i-1],right[i-1],right[i],left[i],scale(tones[i-1],k))
    }
    const h=curve(a,.96,-.044),q=curve(b,.96,-.044)
    g.quad(left.at(-1),right.at(-1),q,h,c.lining)
    g.tri(q,h,add(bottom,Z,.118),scale(c.lining,.46))
  }
  // Sample the actual triangles. This keeps leaf and thread against the
  // cloth at the outer silhouette, even as the pleats rotate and billow.
  const onSilk=(a,v,offset)=>{
    const j=((a/TAU)%1+1)%1*n, k=Math.floor(j), f=j-k
    let r=1
    while(v>rows[r] && r<rows.length-1)r++
    const h=(v-rows[r-1])/(rows[r]-rows[r-1])
    const l=grid[k%n],m=grid[(k+1)%n]
    const q=h<f?add(blend(l[r-1],m[r-1],f),sub(m[r],m[r-1]),h):
      add(blend(l[r-1],l[r],h),sub(m[r],l[r]),f)
    return add(add(q,flat.x,offset*sin(a)),flat.y,-offset*cos(a))
  }
  // Overlapping front panel with a narrow brocade edge.
  const facing=(v,h)=>onSilk(.47-.93*v+h,v,.006)
  ribbon(g,facing,-.084,.046,c.lining)
  ribbon(g,facing,.046,.084,gold)
  if(!g.mid)return
  if(fan){
    for(let j=0;j<(g.full?17:8);j++){
      const a=j*2.39, v=.338+.493*(.5+.5*sin(1.51*j))
      const patch=(x,z)=>onSilk(a+x/.276,v-z,.0048)
      blossom(g,patch,.023+.026*(.5+.5*cos(1.97*j)),j%3===1?gold:wax,j*.25)
    }
  }else{
    // Two offset rows of repeating seigaiha waves.
    const count=g.full?14:9
    for(let j=0;j<count;j++)for(const row of [0,1]){
      const a=(j+row*.5)*TAU/count
      for(const r of g.full?[.047,.036,.024]:[.042]){
        const wave=(u,o)=>onSilk(a+PI/count*cos(PI*u)*(r+o)/.047,
          .76+.066*row-sin(PI*u)*(r+o)*1.23,.0048)
        ribbon(g,wave,-.0027,.0027,row?mint:lagoon,8)
      }
    }
  }
}
function shortCoat(g,p){
  const {waist:w,t,amp}=p
  const half=g.full?10:6
  for(const s of [-1,1]){
    const point=(u,v)=>{
      const sweep=.495+.675*v
      const a=s*mix(sweep,PI,u)
      const f=max(0,(v-.129)/.871), side=.163+.307*f-.077*f*f
      return at(w,side*sin(a),-(.111+.112*f)*cos(a)+f*(.063+amp*.032*sin(2*t)),
        .131-(.369+.066*u+.019*sin(4*u+t))*v)
    }
    const rows=[0,.37,.78,.85,.88,.96,1]
    const colors=[vermilion,ruby,ink,gold,ink,ruby]
    for(let i=0;i<half;i++)for(let j=1;j<rows.length;j++){
      const a=i/half,b=(i+1)/half
      g.quad(point(a,rows[j-1]),point(b,rows[j-1]),point(b,rows[j]),point(a,rows[j]),
        scale(colors[j-1],.98-.25*(i%2)))
    }
    ribbon(g,(v,u)=>point(u,v),-.012,.024,ink)
    ribbon(g,(v,u)=>point(u,v),.024,.034,gold)
  }
}

const chestShape=[
  [-.033,.175,.126,.004],[.087,.167,.121,0],[.183,.149,.099,0],[.26,.158,.111,-.009],
  [.343,.184,.132,-.016],[.412,.197,.121,-.002],[.46,.188,.093,.009],[.501,.069,.069,.012]
]
function chestPoint(w,z,u,d){
  let i=1
  while(i<chestShape.length-1 && chestShape[i][0]<z)i++
  const a=chestShape[i-1],b=chestShape[i],k=(z-a[0])/(b[0]-a[0])
  const r=mix(a[1],b[1],k),h=mix(a[2],b[2],k)
  return at(w,r*u,mix(a[3],b[3],k)-h*sqrt(max(0,1-u*u))-d,z)
}
export function torso(g,p,c){
  const w=p.waist,n=g.full?20:g.mid?12:8
  g.shell(chestShape.map(([z,r,d,y])=>section(w,z,r,d,y)),(j,i,m)=>{
    const a=TAU*(i+.5)/m
    return sin(a)<-.61?c.top:c.coat
  },n)
  g.rod(at(w,0,0,.442),at(p.head,0,.008,-.037),.063,skin,.057,g.sides)
  // Crossed kimono collars layer continuously over the upper chest.
  for(const s of [1,-1]){
    const surface=(u,v)=>{
      const z=mix(.485,.208,u)
      const f=.504*(1-u)-.634*u
      return chestPoint(w,z,s*(f+v),s===1?.0051:.0111)
    }
    ribbon(g,surface,-.184,-.095,wax,14)
    ribbon(g,surface,-.095,.127,p.drum?ruby:c.lapel,14)
    ribbon(g,surface,.127,.17,gold,14)
    if(p.drum){
      const stripe=(u,v)=>chestPoint(w,mix(.458,.219,u),s*(.613+.084*u+v),.018)
      ribbon(g,stripe,-.125,.132,ink,13)
      ribbon(g,stripe,.132,.171,gold,13)
      if(g.full)for(let j=0;j<3;j++){
        const t=.128+.195*j
        g.quad(stripe(t,-.09),stripe(t+.066,0),stripe(t,.087),stripe(t-.066,0),gold)
      }
    }
  }
  // Obi with brocade, a wrapped cord, split tails and a faceted fastening.
  const edges=[.064,.079,.096,.144,.157,.194,.212,.225]
  const colors=[c.lapel,c.border,c.obi,c.cord,c.obi,gold,c.lapel]
  g.shell(edges.map(h=>section(w,h,.193-.079*h,.141,-.004)),j=>colors[j],n)
  const knot=at(w,0,-.157,.15)
  if(!g.mid){g.gem(knot,.032,gold);return}
  for(const s of [-1,1]){
    const loop=at(w,s*.039,-.149,.153)
    g.ellipsoid(loop,scale(w.x,.045),scale(w.y,.021),scale(w.z,.027),c.cord,8,4)
    const end=at(w,s*.115,-.14,.05+.02*s)
    g.rod(knot,end,.008,c.cord)
    if(g.mid)g.fringe(end,.084+.03*s,c.thread,p.t*2+s)
  }
  g.gem(add(knot,w.y,-.02),.031,gold)
  g.gem(add(knot,w.y,-.036),.019,p.flute?lagoon:vermilion)
  if(!p.drum && !c.flatBack){
    for(const s of [-1,1]){
      const origin=at(w,s*.026,.155,.162)
      const reach=at(w,s*.202,.19,.196+.03*s)
      const axisZ=scale(w.z,.102)
      const panel=(u,h)=>add(blend(origin,reach,u),axisZ,(.37+u*.66)*h)
      ribbon(g,panel,-1,1,c.lapel,4)
      ribbon(g,panel,-.7,-.61,gold,4)
      ribbon(g,panel,.61,.7,gold,4)
      const tails=(u,h)=>at(w,s*(.081+.048*sin(4*u)+h),.19+.093*u+.038*u*sin(6*u+p.t),
        .204-u*(.337+.082*s))
      ribbon(g,tails,-.048,.048,c.lapel)
      ribbon(g,tails,-.05,-.043,gold)
    }
    g.ellipsoid(at(w,0,.206,.172),scale(w.x,.067),scale(w.y,.051),scale(w.z,.075),c.obi,8,5)
  }
}

function sleeves(g,p,c,a){
  const {side:s,shoulder,elbow,wrist}=a
  const {waist:w,t,amp}=p,fan=p.id==='fan'
  // Rounded sleeve cap, elbow folds and an actual cuff. The two long panels
  // are cut from the same shoulder-to-wrist curve as the fitted sleeve.
  const sleeveAxis=unit(sub(elbow,shoulder))
  const across=unit(cross(w.y,sleeveAxis)), vertical=cross(sleeveAxis,across)
  const ring=(v,r)=>[blend(shoulder,elbow,v),scale(across,r),scale(vertical,r*.96)]
  const cloth=p.drum?c.coat:p.flute?[.041,.416,.425]:[1.185,.544,.604]
  const upper=g.mid?[[-.22,.041],[-.105,.079],[.06,.091],[.242,.087],[.46,.094],[.57,.089],
    [.67,.098],[.78,.101],[.815,.106],[.906,.106],[.938,.111]]:[[-.22,.051],[.06,.088],[.94,.103]]
  const border=p.drum?ink:c.top
  g.shell(upper.map(([v,r])=>ring(v,r)),(j,i)=>{
    const base=j===7?gold:j>=6?border:cloth
    return j>=3 && i%3===0?scale(base,.89):base
  },g.sides)
  const hem=blend(elbow,wrist,.83)
  if(p.drum){
    g.ellipsoid(elbow,scale(w.x,.059),scale(w.y,.064),scale(w.z,.058),skin,g.sides,4)
    g.rod(elbow,blend(elbow,wrist,.36),.06,skin,.049,g.sides)
    g.rod(blend(elbow,wrist,.26),wrist,.061,hair,.035,g.sides)
    for(const f of [.28,.43,.59,.76,.91]){
      const r=.076-.04*f
      g.rod(blend(elbow,wrist,f),blend(elbow,wrist,f+.071),r,f===.28 || f===.91?gold:ruby,r-.002,8)
    }
    return
  }
  g.ellipsoid(elbow,scale(w.x,.082),scale(w.y,.078),scale(w.z,.082),cloth,g.sides,4)
  g.rod(elbow,wrist,.078,cloth,.054,g.sides)
  g.rod(blend(elbow,wrist,.68),hem,.078,c.lapel,.068,g.sides)
  g.rod(hem,blend(elbow,wrist,.89),.068,gold,.065,g.sides)
  const left=blend(shoulder,elbow,.42),right=blend(elbow,wrist,.79)
  const drape=(u,v,face)=>{
    const q=blend(blend(left,elbow,u),blend(elbow,right,u),u)
    const flare=sin(PI*v/2)
    const wave=amp*sin(4*v+3*u-2.4*t+s)
    const slip=(fan?.42:.276)+.07*u+.071*p.spin*s
    const side=s*(.014+flare*(.037+.123*(u-.5)+.055*wave))
    let y=(.048+.021*v)*face+.014*sin(17*u+v*4)+flare*(.082+.052*wave)
    if(p.flute && s<0){
      // The cross-body sleeve hangs in front of the obi.
      const depth=dot(sub(q,w.p),w.y)
      y=min(y,-.187+.036*face-depth-.013*wave)
    }
    return add(add(add(q,w.x,side),w.y,y),Z,.025-v*slip+.038*flare*cos(4*u+t))
  }
  const colors=fan?[pink,pink,rose,rose,coral,wax,wine,gold]:[teal,teal,teal,lagoon,navy,mint,navy,gold]
  const rows=[0,.22,.43,.62,.75,.837,.87,.971,1], count=g.full?8:5
  for(const face of [-1,1]){
    let prev=rows.map(v=>drape(0,v,face))
    for(let i=0;i<count;i++){
      const next=rows.map(v=>drape((i+1)/count,v,face))
      for(let j=1;j<rows.length;j++){
        g.quad(prev[j-1],next[j-1],next[j],prev[j],
          scale(colors[j-1],(face===-1?1:.81)-.157*(i%2)-.071*sin(j*1.62)))
      }
      prev=next
    }
    if(g.full && fan)for(let j=0;j<3;j++){
      const patch=(x,z)=>drape(.24+.25*j+2.32*x,.32+.15*j-2.25*z,1.12*face)
      blossom(g,patch,.031+.009*j,j===2?gold:wax,j)
    }
  }
  for(const u of [0,1])for(let j=1;j<rows.length;j++){
    const r=rows[j-1],d=rows[j]
    g.quad(drape(u,r,-1),drape(u,r,1),drape(u,d,1),drape(u,d,-1),u?c.lapel:c.lining)
  }
  for(let i=0;i<count;i++)for(const v of [0,1]){
    const a=i/count,b=(i+1)/count
    g.quad(drape(a,v,-1),drape(b,v,-1),drape(b,v,1),drape(a,v,1),v?c.lining:c.coat)
  }
  if(fan || s>0){
    const start=drape(.91,.86,1)
    // Narrow trailing silks coil up in a turn and lag behind the gesture.
    const tail=(v,o)=>{
      const q=v*PI, wave=amp*sin(5*v-2.19*t+s)
      const x=s*(.085+.122*wave+.23*abs(p.spin))*sin(q*.67)+s*.136*v
      const y=.284*v+.057*sin(q*2-t)*amp
      const z=-.44*v+.09*sin(q*1.72-t+s)*amp*v+v*.238*abs(p.spin)
      return add(add(add(start,w.x,x+o*cos(q)),w.y,y+o*sin(q)),Z,z+.62*o*sin(q))
    }
    ribbon(g,tail,-.047,.047,u=>blend(fan?pink:mint,c.thread,u),15)
    ribbon(g,tail,.047,.053,gold,15)
  }
}


// Mask drawings use millimetres relative to the head joint. The painted
// crests, eyes and edges are projected onto the same convex shell.
function facePaint(g,p){
  const h=p.head,fox=!!p.drum,koi=!!p.flute
  const pt=(x,y,z)=>at(h,.001*x,.001*y,.001*z)
  const surface=(x,z,d=0)=>pt(x,-121+.00587*x*x+.00196*z*z-d,z)
  const profile=fox?[[-103,23],[-93,46],[-74,66],[-47,91],[-7,108],[37,105],[79,91],[99,71],[108,34],[111,0]]:
    koi?[[-39,19],[-34,54],[-25,82],[1,103],[44,104],[78,87],[99,48],[108,13]]:
    [[-107,14],[-96,44],[-74,69],[-47,83],[-14,101],[32,103],[72,87],[96,63],[108,28]]
  const tint=fox?vermilion:koi?[.024,.474,.582]:pearl, rim=fox?gold:koi?mint:bronze
  const n=g.full?22:g.mid?14:8
  const sidePoint=(j,k,d)=>surface(profile[j][1]*(2*k/n-1),profile[j][0],d)
  for(let j=1;j<profile.length;j++){
    for(let i=0;i<n;i++){
      const x=abs((i+.5)*2/n-1)
      const shade=.81+.16*j/profile.length-.17*x*x+.06*cos(i*.46)
      const color=fox&&j<3?wax:koi&&j<3?lagoon:tint
      g.quad(sidePoint(j-1,i,0),sidePoint(j-1,i+1,0),sidePoint(j,i+1,0),sidePoint(j,i,0),scale(color,shade))
    }
    for(const k of [0,n]){
      const a=sidePoint(j-1,k,0),b=sidePoint(j,k,0)
      g.quad(a,b,sidePoint(j,k,-18),sidePoint(j-1,k,-18),rim)
      if(g.mid)g.paint(a,b,.0025,gold)
    }
  }
  for(const j of [0,profile.length-1])for(let i=0;i<n;i++){
    g.quad(sidePoint(j,i,0),sidePoint(j,i+1,0),sidePoint(j,i+1,-17),sidePoint(j,i,-17),rim)
  }
  const oval=(x,z,rx,rz,d,color)=>{
    const count=g.full?16:g.mid?9:6
    // Segment at the centre as well as the edge to follow the cheek curve.
    const point=q=>surface(x+rx*cos(q),z+rz*sin(q),d)
    for(let j=0;j<count;j++)g.tri(point(TAU*j/count),point(TAU*(j+1)/count),surface(x,z,d),color)
  }
  const brush=(s,points,d,col)=>{
    for(let j=1;j<points.length;j++){
      const [x,z,r]=points[j-1], [u,v,w]=points[j]
      const a=atan2(v-z,u-x)
      const brushPoint=(x,z,q)=>surface(s*(x-q*sin(a)),z+q*cos(a),d)
      g.quad(brushPoint(x,z,r),brushPoint(u,v,w),brushPoint(u,v,-w),brushPoint(x,z,-r),col)
      if(j>1)oval(s*x,z,r,r,d+.18,col)
    }
  }
  if(!g.mid){
    for(const s of [-1,1]){
      g.quad(surface(s*11,0,6),surface(s*42,-8,6),surface(s*85,18,6),surface(s*49,24,6),black)
      g.tri(surface(s*14,31,6),surface(s*44,48,6),surface(s*76,53,6),fox?wax:gold)
    }
    if(!koi)g.tri(surface(-31,-38,6),pt(0,-161,-63),surface(31,-38,6),fox?wax:gold)
    oval(0,66,21,21,4,koi?gold:fox?wax:vermilion)
    return
  }
  const crest=fox?wax:koi?gold:vermilion
  if(fox){
    g.quad(surface(0,95,2),surface(14,67,2),surface(0,39,2),surface(-14,67,2),gold)
    g.quad(surface(0,82,4),surface(7,67,4),surface(0,51,4),surface(-7,67,4),ruby)
  }else if(koi){
    for(let i=0;i<3;i++)for(let j=-i;j<=i;j+=2){
      const x=j*18,z=82-i*19
      oval(x,z,16,12,2,navy)
      oval(x,z+4,14,10,3,i===1?mint:gold)
    }
  }else{
    oval(0,71,26,25,4,vermilion)
    oval(0,69,16,16,6,ruby)
  }
  const eye=fox?gold:koi?mint:[1.564,.611,.319]
  const blink=.13+.87*clamp(abs((p.t+(fox?1.31:koi?.44:2.56))%4.22-1.83)*10.26,0,1)
  for(const s of [-1,1]){
    // Sweeping lines and asymmetric almond-shaped eye apertures.
    const brow=fox?wax:koi?navy:ink
    const arch=fox?[[11,32,1],[29,47,7],[53,53,6],[76,65,0]]:
      koi?[[10,33,1],[25,43,4],[49,48,6],[82,58,0]]:[[20,42,1],[36,51,5],[57,55,4],[78,54,0]]
    brush(s,arch,3,brow)
    brush(s,[[18,12,1],[34,22,9],[54,26,11],[73,30,9],[94,47,0]],3.6,crest)
    const count=g.full?12:8
    const lid=(i,h,d)=>{
      const u=i/count, x=14+72*u
      const z=fox?-2+20*u+2*sin(u*PI):koi?1+14*u+2.8*sin(u*PI):5+8*u+3.1*sin(u*PI)
      return surface(s*x,z+h*(sin(PI*u)**.8)*(2+(fox?12:11)*blink),d)
    }
    for(let i=0;i<count;i++){
      g.quad(lid(i,-.92,5),lid(i+1,-.92,5),lid(i+1,1.05,5),lid(i,1.05,5),black)
      if(g.mid)g.quad(lid(i,1.05,5),lid(i+1,1.05,5),lid(i+1,1.26,5),lid(i,1.26,5),gold)
    }
    if(blink>.27){
      const iris=fox?9:koi?10:11
      oval(s*45,iris,fox?7.2:9.3,9.35*blink,7,eye)
      oval(s*45,iris,fox?2.3:5.1,7.6*blink,8,ink)
      oval(s*42,iris+3.9*blink,2.9,2.7*blink,9,pearl)
    }
    if(fox){
      brush(s,[[20,-31,.2],[37,-36,8],[64,-26,11],[93,-7,0]],4,wax)
      brush(s,[[38,-52,.1],[59,-47,4],[81,-34,0]],4,gold)
      brush(s,[[5,-78,1],[23,-82,2.4],[44,-73,0]],5,ruby)
    }else if(koi){
      brush(s,[[14,-22,.1],[32,-20,4],[58,-13,4],[93,9,0]],3,navy)
      brush(s,[[44,-29,0],[64,-20,2.5],[91,-5,0]],4,mint)
    }else{
      brush(s,[[22,-20,0],[53,-13,7],[92,16,0]],4,vermilion)
      brush(s,[[36,-32,0],[60,-24,3],[83,-8,0]],3,bronze)
      brush(s,[[0,-76,1],[19,-78,2.6],[35,-75,0]],4,ruby)
    }
    if(g.mid)oval(s*76,52,4,5,5,gold)
  }
  if(koi){
    // The musician's half-mask stops above the embouchure.
    const tip=pt(0,-141,-33)
    for(const s of [-1,1])g.tri(surface(s*16,-28,5),surface(0,18,4),tip,s===1?teal:mint)
    g.ellipsoid(p.lip,scale(h.x,.019),scale(h.y,.004),scale(h.z,.004),ruby,8,3)
  }else{
    const tip=pt(0,fox?-165:-172,fox?-53:-54)
    const chin=surface(0,fox?-74:-68,3)
    for(const s of [-1,1]){
      const wing=surface(s*(fox?37:17),-42,5)
      g.tri(surface(0,20,1),wing,tip,fox?(s>0?pink:wax):(s>0?bronze:gold))
      g.tri(chin,wing,tip,fox?wax:ink)
    }
    if(fox){
      g.ellipsoid(tip,scale(h.x,.016),scale(h.y,.008),scale(h.z,.011),black,10,4)
      g.tri(pt(-13,-169,-54),pt(13,-169,-54),pt(0,-168,-68),ink)
      g.gem(pt(-6,-172,-49),.0031,pearl)
    }else g.paint(surface(0,15,3),tip,.0029,ink)
  }
}

// A layered triangular inset gives each ear or fin an edge, a recessed
// centre and a separately lit back when viewed in profile.
export function plumes(g,h,s,points,border,inside){
  const [a,b,c]=points.map(([x,y,z])=>at(h,s*x*.001,y*.001,z*.001))
  const center=blend(blend(a,c,.5),b,.34)
  const inset=q=>add(blend(center,q,.73),h.y,-.004)
  const back=add(center,h.y,.028)
  for(const [u,v] of [[a,b],[b,c],[c,a]]){
    g.quad(u,v,inset(v),inset(u),border)
    g.tri(u,v,back,scale(border,.55))
  }
  g.tri(inset(a),inset(b),inset(c),inside)
}

function hairAndJewels(g,p,c){
  const h=p.head,fox=!!p.drum,koi=!!p.flute
  const pt=(x,y,z)=>at(h,x,y,z)
  const ball=(o,x,y,z,color,n=g.sides)=>g.ellipsoid(o,scale(h.x,x),scale(h.y,y),scale(h.z,z),color,n)
  ball(pt(0,-.009,-.021),.09,.101,.105,skin)
  ball(pt(0,.031,.019),.119,.12,.136,koi?navy:hair,g.full?18:10)
  const crown=pt(0,fox?.089:koi?.127:.081,fox?.118:koi?.072:.139)
  ball(crown,.081,.078,.067,fox?hair:koi?navy:ink)
  const band=pt(0,.074,.106)
  g.rod(add(band,h.z,-.011),add(band,h.z,.012),.071,c.thread,.071,g.sides)
  if(!fox && g.mid){
    const pin=pt(0,.074,.131)
    g.rod(add(pin,h.x,-.169),add(pin,h.x,.185),.0041,gold)
    g.gem(add(pin,h.x,.18),.014,koi?mint:rose)
  }
  for(const s of [-1,1]){
    if(fox){
      plumes(g,h,s,[[24,-42,86],[109,-36,192],[112,-24,35]],vermilion,ink)
      plumes(g,h,s,[[50,-50,85],[102,-48,167],[96,-48,65]],gold,ruby)
    }else if(koi){
      plumes(g,h,s,[[73,-65,2],[155,-27,95],[103,-58,13]],gold,lagoon)
      plumes(g,h,s,[[84,-69,1],[151,-27,45],[89,-54,-31]],teal,mint)
      plumes(g,h,s,[[64,-63,52],[114,-25,113],[94,-45,18]],gold,navy)
    }else{
      ball(pt(.093*s,.041,.083),.058,.076,.082,hair)
      plumes(g,h,s,[[76,-51,21],[142,-32,132],[118,-35,23]],gold,pearl)
      plumes(g,h,s,[[87,-57,19],[164,-37,83],[112,-45,4]],pearl,ink)
      if(g.mid)blossom(g,(x,z)=>pt(s*.119+x,-.065,.067+z),.042,s>0?rose:vermilion)
    }
    if(!g.mid)continue
    const jewel=pt(s*.106,-.055,-.024)
    g.gem(jewel,.017,gold)
    g.gem(add(jewel,h.y,-.01),.01,c.thread)
    const pendant=add(jewel,[.02*sin(2.3*p.t+s)*p.amp,.015,-1],fox?.064:.092)
    g.rod(jewel,pendant,.003,gold)
    g.gem(pendant,.013,koi?mint:vermilion)
    if(!fox && g.mid)g.fringe(pendant,.089,c.thread,p.t*2.16+s)
    // Taper the hair off the cheek and under the jaw into a curved lock.
    const lock=(v,r)=>[pt(s*(.1+.021*sin(PI*v)+.015*p.amp*v*sin(2*p.t+s)),
      .003+.041*sin(PI*v)-.025*v,.078-v*(fox?.19:koi?.317:.279)),scale(h.x,r),scale(h.y,r*1.51)]
    g.shell([lock(1,.002),lock(.81,.012),lock(.56,.022),lock(.21,.026),lock(0,.017)],
      (j,i)=>i%3?koi?navy:hair:koi?teal:violet,g.mid?7:5)
    if(koi){
      const tail=(v,a)=>{
        const x=s*(.051+.108*v+.121*p.amp*v*sin(2*p.t+7*v+s))
        const y=.138+.132*v+.051*v*cos(5*v-p.t)
        const z=.097-.667*v
        return pt(x+a*cos(v*4),y+a*sin(v*4),z)
      }
      ribbon(g,tail,-.031,.031,u=>blend(mint,teal,u),16)
      ribbon(g,tail,.031,.035,gold,16)
    }
  }
}

export function costume(g,p){
  const c=fabrics[p.id]
  for(const foot of p.feet)sandals(g,p,foot)
  if(p.drum)shortCoat(g,p)
  else skirt(g,p,c)
  torso(g,p,c)
  for(const arm of p.arms)sleeves(g,p,c,arm)
  hairAndJewels(g,p,c)
  facePaint(g,p)
}
