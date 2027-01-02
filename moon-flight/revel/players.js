// Original, articulated paper-theatre players. Geometry is built in metres in
// stage space. One final transform keeps costumes, props and shadows together.
import {add,sub,unit,blend,dist,PI,rad,mix} from '../sim.js'
import {playerPose,X,Y,Z,scale,cross} from './choreo.js'
import {costume} from './costume.js'
const {sin,cos,abs,max,min,sqrt}=Math, TAU=2*PI
const black=[.024,.012,.026], ink=[.043,.018,.037], gold=[1.75,.81,.165], honey=[.86,.323,.062]
const ivory=[1.28,.989,.726], scarlet=[1.095,.036,.032], coral=[1.13,.172,.12]
const charcoal=[.067,.046,.062], indigo=[.032,.067,.13], jade=[.043,.72,.75]
const leather=[1.155,.728,.411], tassel=[.738,.018,.037]
const circles=Array.from({length:37},(_,n)=>
  Array.from({length:n},(_,i)=>[cos(TAU*i/n),sin(TAU*i/n)]))

// The street renderer takes flat colours. Shade the facets before submitting
// them, keeping the key light and the cool, reflected fill fixed to the stage.
export function geometry(gfx,stage,light){
  const a=stage.yaw*rad, c=cos(a), s=sin(a), p=stage.p
  const world=([x,y,z])=>[p[0]+x*c+y*s,p[1]+y*c-x*s,p[2]+z]
  const {view}=gfx, distance=dist(view.eye,p)
  const full=!light && !view.mirror && distance<11, mid=!view.mirror && distance<22
  const sides=full?12:mid?8:5
  const tri=(a,b,c,tint)=>gfx.tri(world(a),world(b),world(c),tint)
  const quad=(a,b,c,d,tint)=>gfx.quad(world(a),world(b),world(c),world(d),tint)
  const paint=(a,b,w,tint)=>gfx.line(world(a),world(b),w,tint)
  const tone=(tint,a,b,d)=>{
    const x=b[0]-a[0], y=b[1]-a[1], z=b[2]-a[2]
    const u=a[0]-d[0], v=a[1]-d[1], w=a[2]-d[2]
    const nx=y*w-z*v, ny=z*u-x*w, nz=x*v-y*u
    const l=1/sqrt(nx*nx+ny*ny+nz*nz+1e-20)
    const k=.724+l*(.36*max(0,-nx*.56-ny*.48+nz*.677)+.206*nz)
    return [tint[0]*k,tint[1]*(k*.96+.029),tint[2]*(k*.82+.18)]
  }
  // Cross sections use two scaled axes, allowing a tunic, shoe or lock
  // of hair to taper, bend and twist using a common surface operation.
  function shell(rows,tint,n=sides,caps=true){
    let prev,prevWorld
    const ring=circles[n]
    for(let j=0;j<rows.length;j++){
      const [center,x,y]=rows[j], rim=[], worldRim=[]
      for(let i=0;i<n;i++){
        const u=ring[i][0],v=ring[i][1]
        const q=[center[0]+x[0]*u+y[0]*v,center[1]+x[1]*u+y[1]*v,center[2]+x[2]*u+y[2]*v]
        rim.push(q)
        worldRim.push(world(q))
      }
      const cap=caps && (j===0 || j===rows.length-1)?world(center):null
      for(let i=0;i<n;i++){
        const k=(i+1)%n
        const color=typeof tint==='function'?tint(max(0,j-1),i,n):tint
        if(j)gfx.quad(prevWorld[i],prevWorld[k],worldRim[k],worldRim[i],tone(color,rim[i],rim[k],prev[i]))
        if(cap)gfx.tri(worldRim[i],worldRim[k],cap,scale(color,j===0?.68:1.09))
      }
      prev=rim
      prevWorld=worldRim
    }
  }
  function rod(a,b,r,tint,r2=r,n=full?7:5,caps=true){
    if(!mid && r<.012)return paint(a,b,(r+r2)/2,tint)
    if(!mid && n<12)n=min(5,n)
    const dir=unit(sub(b,a))
    const x=unit(cross(abs(dir[2])<.86?Z:Y,dir)),y=cross(dir,x)
    shell([[a,scale(x,r),scale(y,r)],[b,scale(x,r2),scale(y,r2)]],tint,n,caps)
  }
  function ellipsoid(center,x,y,z,tint,n=sides,m=full?6:4){
    if(!mid){n=min(6,n);m=3}
    else if(!full)n=min(8,n)
    const rows=[]
    for(let i=0;i<=m;i++){
      const h=PI*(i/m-.5), r=max(.05,cos(h))
      rows.push([add(center,z,sin(h)),scale(x,r),scale(y,r)])
    }
    shell(rows,tint,n)
  }
  function gem(center,r,tint){
    const top=add(center,Z,r),bottom=add(center,Z,-r),n=full?6:4
    for(let j=0;j<n;j++){
      const a=TAU*j/n,b=TAU*(j+1)/n
      const l=add(center,[cos(a),sin(a),0],r),h=add(center,[cos(b),sin(b),0],r)
      tri(l,h,top,scale(tint,.91-.23*sin(a)))
      tri(l,h,bottom,scale(tint,.55-.17*cos(a)))
    }
  }
  function fringe(o,d,tint,wind){
    const end=add(o,[sin(wind)*.21,.08*cos(wind),-1],d)
    if(!mid)return paint(o,end,.011,tint)
    rod(o,end,.006,tint,.017)
    rod(o,blend(o,end,.24),.0104,gold,.0112)
    gem(o,.014,gold)
    if(full)for(const x of [-1,1])paint(add(o,X,x*.005),add(end,X,x*.012),.0018,ivory)
  }
  function shadow(o,rx,ry,yaw,k){
    const x=scale([cos(yaw-a),sin(yaw-a),0],rx), y=scale([-sin(yaw-a),cos(yaw-a),0],ry)
    gfx.disk(world([o[0],o[1],.006]),x,y,[.002,.002,.009],k)
  }
  return {full,mid,sides,tri,quad,paint,shell,rod,gem,ellipsoid,fringe,shadow,world}
}

// A waisted lacquer barrel with stretched hide, braided lacing and a
// three-comma crest. Contact points lie on the horizontal striking surface.
export function taiko(g,p){
  const {center:o,radius:r}=p.drum
  const n=g.full?36:g.mid?24:16, count=g.full?16:12
  const point=(a,r,z)=>add(o,[sin(a)*r,-cos(a)*r,z])
  const row=(z,w)=>[add(o,Z,z),scale(X,w),scale(Y,w)]
  const rim=(z,h,w,color)=>g.shell([row(z,w),row(z+h,w)],color,n,false)
  const wood=[.431,.03,.023], sides=[.183,.013,.019]
  // The stand reaches the floor, including its two front feet.
  for(const s of [-1,1]){
    const x=add(o,[s*.246,0,-.919])
    const y=add(o,[s*.214,0,-.62])
    for(const k of [-1,1]){
      const foot=add(x,Y,k*.234), shoulder=add(y,Y,k*.188)
      g.rod(foot,shoulder,.052,ink,.049,6)
      g.rod(foot,blend(foot,shoulder,.13),.053,honey,.052,6)
      if(s===1)g.rod(add(shoulder,X,-.428),shoulder,.039,sides)
      if(g.mid && k===-1)g.rod(foot,add(shoulder,X,-s*.27),.018,honey)
    }
    g.rod(add(x,Y,-.29),add(x,Y,.29),.034,wood)
    g.rod(add(y,Y,-.296),add(y,Y,.296),.056,ink)
  }
  g.shell([row(-.654,r),row(-.548,r+.019),row(-.32,r+.034),row(-.114,r+.019),row(-.024,r)],
    (j,i)=>scale(wood,(.82+(i%3)*.084)*(j===0?.75:1)),n)
  for(const bottom of [false,true]){
    const z=bottom?-.65:-.109
    rim(z,.095,r+.026,black)
    rim(z+.013,.009,r+.029,gold)
    rim(z+.074,.008,r+.029,honey)
    if(g.mid) for(let j=0;j<count*2;j++){
      const a=j*PI/count
      g.gem(point(a,r+.031,z+.047),.012,j%2===0?gold:ivory)
    }
  }
  const cord=[1.13,.759,.318]
  for(let j=0;j<count;j++){
    const a=TAU*j/count, b=TAU*(j+1)/count,m=(a+b)/2
    const lo=point(m,r+.026,-.561), hi=point(a,r+.026,-.108)
    const knot=point(m,r+.046,-.36)
    for(const t of [a,b]){
      const bend=point(mix(t,m,.71),r+.046,-.358)
      const end=point(t,r+.026,-.108)
      if(g.mid){
        g.rod(end,bend,.007,cord,.007,5,false)
        g.rod(bend,lo,.007,cord,.007,5,false)
      } else g.paint(end,lo,.007,cord)
      if(g.full)g.rod(bend,knot,.009,scarlet,.01,5)
    }
    if(g.full)g.gem(hi,.014,ivory)
    if(g.mid)g.gem(knot,.018,gold)
    if(j===2||j===count-3)g.fringe(knot,.196,tassel,p.t*1.59+.43*j)
  }
  // Raised edge and warm bands are separate from the mathematical hit plane.
  g.shell([row(-.04,r+.012),row(-.009,r+.01),row(0,r)],leather,n)
  for(let i=0;i<n;i++){
    const a=TAU*i/n,b=TAU*(i+1)/n
    for(const [w,v,color] of [[r+.013,r-.009,ink],[r-.009,r-.021,gold],[r-.021,r-.032,honey]]){
      g.quad(point(a,w,.001),point(b,w,.001),point(b,v,.001),point(a,v,.001),color)
    }
  }
  // Front medallion, viewed in its own X/Z plane.
  const face=add(o,[0,-r-.044,-.329])
  const crest=(x,z,d=0)=>add(face,[x,-d,z])
  g.rod(crest(0,0,-.047),face,.153,gold,.158,n)
  g.rod(face,crest(0,0,.006),.142,ink,.142,n)
  for(let m=0;m<3;m++){
    const a=m*TAU/3, L=g.full?20:10
    const curl=(i,t)=>{
      const q=i/L,h=a+q*2.25
      const rad=.055+.071*q+t*.037*sin(PI*q)**.6*(1.67-1.37*q)
      return crest(cos(h)*rad,sin(h)*rad,.01)
    }
    for(let j=0;j<L;j++)g.quad(curl(j,-1),curl(j,1),curl(j+1,1),curl(j+1,-1),gold)
  }
}
function stick(g,a){
  const {dir,center,radius}=a.prop, point=d=>add(a.grip,dir,d)
  // A rounded bachi end keeps its contact point on the stretched skin.
  g.rod(point(-.099),center,.018,ivory,radius)
  g.ellipsoid(center,scale(X,radius),scale(Y,radius),scale(Z,radius),ivory,8,4)
  g.rod(point(-.093),point(.084),.0197,scarlet)
  for(const d of [-.099,-.069,.076,.107,.32])g.rod(point(d),point(d+.011),.019, d===.107?ink:gold)
}

// A folding fan is a hinged set of pleats. The gilded ribs, the screen of
// coloured paper and the silhouette on it all follow the opening angle.
export function foldingFan(g,p,a){
  const {hub,dir,edge,radius,open}=a.prop
  const angle=mix(.099,2.48,open*open*.43+open*.57), n=g.full?24:g.mid?20:12
  const front=scale(cross(dir,edge),a.side)
  const fanPoint=(j,r,offset=0)=>{
    const q=angle*(j/n-.5)
    const p=add(add(hub,dir,r*cos(q)),edge,r*sin(q))
    return add(p,front,offset+(j%2===0?.005:-.005)*r/radius*open)
  }
  const rows=g.mid?[[.121,.134,ink],[.134,.144,gold],[.144,.213,[1.22,.378,.122]],
    [.213,.287,[1.95,1.092,.248]],[.287,.31,ivory],[.31,.329,[1.56,.62,.119]],
    [.329,.337,scarlet]]:[[.122,.21,coral],[.21,.322,gold],[.322,.337,scarlet]]
  for(let j=0;j<n;j++){
    for(const [r,f,color] of rows){
      const shade=1-.25*(j%2)+.15*cos(j*PI*2/n)
      g.quad(fanPoint(j,r),fanPoint(j+1,r),fanPoint(j+1,f),fanPoint(j,f),scale(color,shade))
    }
    if(j%2===0){
      const a=fanPoint(j,.043),b=fanPoint(j,.145)
      g.rod(a,b,.0039,honey,.0036,4,false)
      if(g.mid)g.paint(b,fanPoint(j,.333),.0018,honey)
    }
    if(g.mid && j%4===1 && open>.27){
      const c=fanPoint(j,.253,.002)
      const u=unit(sub(fanPoint(j,.33),c)),v=cross(front,u)
      const w=.016*open
      g.quad(add(c,u,-.026),add(c,v,w),add(c,u,.026),add(c,v,-w),scarlet)
      g.gem(c,.006,ivory)
    }
  }
  for(const j of [0,n]){
    g.rod(hub,fanPoint(j,.339),.007,ink,.005)
    if(g.full)g.rod(fanPoint(j,.3),fanPoint(j,.338),.006,gold)
  }
  g.rod(add(a.grip,dir,-.068),hub,.011,ink)
  g.gem(add(hub,front,.008),.013,gold)
  g.fringe(add(a.grip,dir,-.071),.116,coral,2.48*p.t+a.side)
}

function shinobue(g,p){
  const {mouth,dir,up,tip}=p.flute,point=d=>add(mouth,dir,d)
  const end=point(-.109), n=g.full?12:7
  g.rod(end,tip,.0152,[.241,.093,.039],.0141,n)
  for(const d of [-.11,-.063,.056,.242,.428,.478,.518]){
    g.rod(point(d),point(d+.021),.0167,indigo,.0167,n)
    g.rod(point(d+.003),point(d+.008),.0174,gold,.0174,n)
  }
  g.rod(tip,add(tip,dir,.007),.016,honey,.016,n)
  g.rod(add(tip,dir,.007),add(tip,dir,.008),.009,black,.009,n)
  if(g.mid){
    const holes=[mouth,...p.arms.flatMap(a=>a.prop.lifts.map((_,i)=>fingerHole(a,i)))]
    for(const q of holes)g.rod(add(q,up,.014),add(q,up,.016),.0066,black,.0066,7)
  }
  g.fringe(point(.474),.124,jade,p.t*1.8)
}
function fingerHole(a,i){
  return add(a.prop.center,a.prop.dir,.024*(i-(a.prop.lifts.length-1)/2))
}
export function hands(g,p,a){
  const {side:s,wrist,grip,prop}=a,drum=p.id==='drum'
  const shade=prop.glove || (drum?charcoal:[1.06,.623,.469])
  const dir=prop.dir
  g.rod(wrist,grip,.028,shade,.036)
  if(!g.mid)return
  const finger=(base,joint,tip,r=.009)=>{
    g.rod(base,joint,r,shade,r*.94,5,false)
    g.rod(joint,tip,r*.95,shade,r*.74,5)
  }
  if(p.flute){
    const {front,up}=p.flute
    g.ellipsoid(grip,scale(dir,.044),scale(front,.023),scale(up,.028),shade,8,4)
    for(let i=0;i<prop.lifts.length;i++){
      const hole=fingerHole(a,i)
      const knuckle=add(add(hole,front,-s*.042),up,.005)
      const mid=add(add(add(hole,front,-s*.023),up,.031+prop.lifts[i]*.65),dir,.005*(i-1))
      const tip=add(hole,up,.021+prop.lifts[i])
      g.rod(add(knuckle,up,-.022),knuckle,.0103,shade,.0097,5,false)
      finger(knuckle,mid,tip)
    }
    finger(add(grip,dir,-.027),add(prop.center,up,-.034),add(prop.center,up,-.018),.012)
  }else{
    const front=drum?unit(cross(dir,X)):scale(cross(dir,prop.edge),s)
    const edge=unit(cross(front,dir))
    const hand=(x,y,z)=>add(add(add(grip,dir,x),edge,y),front,z)
    g.ellipsoid(hand(0,0,-.024),scale(dir,.044),scale(edge,.036),scale(front,.025),shade,8,4)
    for(let j=0;j<4;j++){
      const d=.029-.019*j
      finger(hand(d,-.027,-.013),hand(d,-.026,.023),hand(d,.012,.026),.0104)
    }
    finger(hand(.033,.025,-.021),hand(.036,.024,.019),hand(.012,.008,.028),.013)
  }
}

export function drawPlayer(gfx,stage,clock){
  const p=playerPose(stage.id,clock),g=geometry(gfx,stage,clock.light)
  costume(g,p)
  if(p.drum)taiko(g,p)
  if(p.flute)shinobue(g,p)
  for(const arm of p.arms){
    if(p.drum)stick(g,arm)
    else if(!p.flute)foldingFan(g,p,arm)
    hands(g,p,arm)
  }
  gfx.flush(0)
  if(gfx.view.mirror)return
  g.shadow(p.root,.61,.414,0,.52)
  if(p.drum)g.shadow(p.drum.center,.65,.6,0,.62)
  for(const f of p.feet)g.shadow(f.ankle,.136,.285,f.yaw,.86-7*f.lift)
  gfx.flush(1)
}
