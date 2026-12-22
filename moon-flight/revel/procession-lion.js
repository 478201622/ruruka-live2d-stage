// Street lions • two costumes and one four-footed dancing rig.
// Cross-sections of the brocade run from the crest down to the moving hem.
import {PI,add,blend,mix} from '../sim.js'
import {X,Y,Z,axis,at,frame,scale} from './choreo.js'
import {space} from './stagecraft.js'
import {geometry} from './players.js'
import {blossom} from './costume.js'
import {streetLionPose} from './procession-lion-motion.js'
import {mask} from './procession-lion-mask.js'
import {gifts} from './procession-lion-gifts.js'
export {streetLionPose}

const {cos,sin,max,min,abs}=Math
const shared={
  gold:[2.17,1.05,.192],sun:[2.53,1.661,.442],bronze:[.757,.32,.059],
  ink:[.016,.007,.029],pupil:[.004,.001,.011],flax:[1.461,.883,.351],
  ruby:[.89,.018,.043],rouge:[1.183,.049,.061],teal:[.041,.712,.69],
  ivory:[1.538,1.361,1.037],milk:[1.628,1.536,1.371],blush:[1.32,.154,.212]
}
const colors=[
  {...shared,cloth:[1.223,.039,.017],lit:[1.412,.117,.026],shade:[.614,.011,.026],
    velvet:[.269,.004,.029],trim:[.016,.414,.365],stone:[.032,1.055,.781],
    fleece:[1.462,1.258,.981],wool:[1.553,1.455,1.307],ground:[.041,.08,.124]},
  {...shared,cloth:[1.271,1.44,1.493],lit:[1.529,1.686,1.728],shade:[.024,.506,.56],
    velvet:[.022,.102,.252],trim:[.038,.247,.495],stone:[.98,.068,.16],
    fleece:[.517,1.059,1.258],wool:[1.398,1.631,1.711],ground:[.039,.082,.204]}
]

function foot(g,f){
  const {ink,cloth,shade,velvet,fleece,gold,sun,wool,trim}=g.painting
  const {tier,N}=g,h=frame(f.ankle,f.yaw),n=N(4,5,7,9)
  const shoe=(z,w,d,y)=>[at(h,0,y,z),scale(h.x,w),scale(h.y,d)]
  const rim=tier<2?
    [[-.074,.098,.135,.024,ink],[-.044,.109,.158,.032,gold],[.053,.101,.105,.01,cloth]]:
    [[-.074,.094,.133,.028,ink],[-.053,.108,.152,.031,gold],[-.04,.114,.156,.034,shade],
    [.009,.116,.159,.036,cloth],[.033,.11,.14,.024,cloth],[.084,.084,.081,-.012,cloth]]
  g.shell(rim.map(row=>shoe(...row)),j=>rim[j][4],n)
  if(tier>=1)for(let i=-1;i<=1;i++){
    const root=at(h,i*.065,.151-.021*abs(i),.01)
    const tip=at(h,i*.079,.225-.031*abs(i),-.038)
    const l=add(root,h.x,-.037),r=add(root,h.x,.037),top=add(root,Z,.031)
    g.tri(l,top,tip,gold);g.tri(top,r,tip,sun)
    if(tier>=2)g.tri(l,r,tip,shade)
    if(tier===3)g.rod(root,add(root,h.y,.027),.036,fleece,.024,6,false)
  }
  const rows=tier>=2?[
    [.019,.094,fleece],[.172,.124,wool],[.29,.123,gold],[.364,.117,shade],
    [.587,.132,cloth],[.664,.137,gold],[.742,.136,trim],[.82,.127,fleece],
    [.907,.128,velvet],[1,.149,cloth],[1.28,.143,shade],[1.67,.138,velvet],[2,.125,velvet]]:
    [[.03,.101,wool],[.322,.132,cloth],[.717,.136,gold],[1,.129,shade],[2,.108,velvet]]
  const bend=t=>t>1?blend(f.knee,f.hip,t-1):blend(f.ankle,f.knee,t)
  g.shell(rows.map(([u,r])=>[bend(u),scale(h.x,r),scale(h.y,r*.896)]),
    j=>rows[j][2],n,false)
  if(tier===3)for(let i=-2;i<=2;i++){
    const u=i*.646,out=axis(h.x,h.y,sin(u),cos(u))
    const point=add(bend(.236),out,.112),end=add(add(point,out,.025),Z,-.096-.014*cos(i*4))
    end[2]=max(end[2],f.ground+.013)
    g.rod(point,end,.043,i%2?wool:fleece,.008,5,false)
  }
}

// Enamel rosette on a gilt sunburst, stitched to the rear apron. The face
// and the plume are both readable from a follow camera in a narrow lane.
function rosette(g,origin,p){
  const {gold,sun,velvet,wool,trim,stone}=g.painting
  const point=(a,r,d)=>add(origin,[r*cos(a),-d,r*sin(a)])
  const ring=(r,d)=>[add(origin,Y,-d),scale(X,r),scale(Z,r)]
  const n=g.N(5,6,12,18),r=.156
  g.shell([ring(r,.002),ring(.141,.036),ring(.127,.037),ring(.113,.043)],
    j=>[gold,velvet,trim][j],n)
  if(g.tier>=2){
    for(let i=0;i<8;i++){
      const a=i*PI/4
      g.quad(point(a,.097,.045),point(a-.18,.118,.045),point(a,.149,.034),
        point(a+.18,.118,.045),i%2?gold:sun)
    }
    blossom(g,(x,z)=>add(origin,[x,-.048,z]),.109,wool,.079)
    g.gem(point(0,0,.056),.037,stone)
    // Twin ribbons tug against the little brass bells. Their response lags
    // the rear carrier by a fraction of a step, even after a sudden stop.
    for(const side of [-1,1]){
      const t=5.15*p.t+side*.617
      const ribbon=(u,v)=>{
        const r=.032*(1-.183*u)
        return add(origin,[side*(.11+.142*u+.034*sin(u*PI))+.083*p.tail*u+v*r,
          -.024-.112*u-.021*cos(2.3*PI*u+t)*p.amp*u,-.029-.246*u+.033*p.amp*u*sin(t-2.31*u)+.01*v])
      }
      const count=g.tier===3?9:5
      for(let i=1;i<=count;i++){
        const a=(i-1)/count,b=i/count
        g.quad(ribbon(a,-1),ribbon(a,1),ribbon(b,1),ribbon(b,-1),g.painting.shade)
        g.paint(ribbon(a,.38),ribbon(b,.38),.005,sun)
      }
      const bell=ribbon(1,0),n=g.tier===3?7:4
      const loop=(z,r)=>[add(bell,Z,z),scale(X,r),scale(Y,r)]
      g.shell([loop(.03,.013),loop(.01,.038),loop(-.026,.029),loop(-.035,.039)],
        j=>j===1?sun:gold,n,false)
      g.gem(add(bell,Z,-.04),.013,velvet)
    }
  }
}

function plume(g,p){
  const {N,tier}=g
  const {shade,cloth,wool,fleece,gold,trim}=g.painting
  const hip=p.back.hip
  const root=add(hip,[0,-.264,.174])
  const path=(u,r=0)=>{
    const t=u*PI*.823,bend=p.tail*(.192+.037*sin(PI*u))
    const o=add(root,[bend*u,-.217*sin(t)-.009*u,.617*u-.071*sin(PI*u)+.043*p.tail*u])
    const d=axis(Y,Z,sin(t),cos(t))
    return [o,scale(X,r),scale(d,r)]
  }
  const rows=tier>=2?[[0,.115,trim],[.134,.114,gold],[.201,.116,shade],[.387,.103,cloth],
    [.571,.084,gold],[.627,.096,fleece],[.741,.103,shade],[.936,.057,cloth]]:
    [[0,.108,trim],[.51,.097,gold],[.796,.081,cloth],[1,.048,shade]]
  g.shell(rows.map(([u,r])=>path(u,r)),j=>rows[j][2],N(4,5,7,10),false)
  const q=path(.965)[0]
  g.ellipsoid(q,scale(X,.134),scale(Y,.124),scale(Z,.157),wool,N(4,5,7,9),N(2,3,4,6))
  if(tier>=1){
    const count=N(0,4,7,12)
    for(let j=0;j<count;j++){
      const a=2*PI*j/count,d=axis(X,Y,cos(a),sin(a))
      const v=add(add(q,d,.074),Z,-.046)
      const end=add(add(v,d,.065),[.037*p.tail,.049,.184+.041*sin(3*a+p.tail)])
      g.rod(v,end,.061,j%2?wool:fleece,.003,N(3,3,4,6),false)
    }
  }
}

function brocade(g,p){
  const {N,tier}=g
  const {cloth,gold,sun,velvet,trim,wool,fleece,shade,bronze,lit}=g.painting
  const f=p.front.hip,r=p.back.hip,h=p.head.p
  const start=add(f,[0,.21,0]),end=add(r,[0,-.164,0])
  const wave=u=>sin(6.3*p.t-5.7*u+p.variant)*p.amp
  const pointAt=u=>{
    const w=wave(u),hump=sin(PI*u),point=blend(start,end,u)
    const width=.297+.064*hump-.053*u**8+.016*cos(12*PI*u)+.014*w
    const x=point[0]+.032*w*hump
    const top=mix(h[2]+.09,r[2]+.446,u)+(.064+.026*w)*hump
    const hem=point[2]-.209-.077*sin(4*PI*u)**2+.033*w
    return (s,v,offset=0)=>{
      const side=width*sin(v*1.862)+.011*w*v+offset
      const fold=sin(4*PI*u)**2*.067*sin(v*PI)
      return [x+s*side,point[1],mix(top,hem,v**1.495)-fold]
    }
  }
  const bands=[
    [[0,cloth],[.414,trim],[.484,shade],[.759,gold],[.861,cloth],[.928,wool],[1,wool]],
    [[0,cloth],[.24,gold],[.302,trim],[.366,cloth],[.449,gold],[.508,shade],[.741,gold],[.8,trim],[.85,cloth],[.91,wool],[1,wool]],
    [[0,cloth],[.193,gold],[.255,trim],[.331,cloth],[.477,sun],[.516,velvet],[.734,gold],
      [.789,lit],[.857,shade],[.916,wool],[1,wool]],
    [[0,cloth],[.137,lit],[.196,gold],[.239,trim],[.309,bronze],[.339,cloth],[.459,velvet],
      [.496,sun],[.537,shade],[.721,bronze],[.746,gold],[.79,trim],[.828,cloth],
      [.888,gold],[.909,fleece],[.944,wool],[1,wool]]
  ][tier]
  const n=N(8,12,16,24),folds=Array.from({length:n+1},(_,i)=>pointAt(i/n))
  const panel=(count,column,level)=>{
    let prev=column(0)
    for(let i=1;i<=count;i++){
      const next=column(i),light=level(i/count)
      for(let j=1;j<bands.length;j++){
        g.quad(prev[j-1],prev[j],next[j],next[j-1],scale(bands[j-1][1],light))
      }
      prev=next
    }
  }
  for(const s of [-1,1]){
    panel(n,i=>bands.map(([v])=>folds[i](s,v)),u=>.939+.094*wave(u)+.078*cos(12*PI*u)+.06*s)
    if(tier===0)continue
    for(let j=0;j<4;j++){
      const u=.125+j*.25
      const pattern=(x,y)=>pointAt(u+x)(s,.639+y,.013)
      blossom(g,pattern,tier===3?.083:.077,sun,.18*j)
      if(tier===3){
        const edge=(v,z)=>pointAt(u-.118+.236*v)(s,.382+.055*sin(v*PI)+z,.012)
        for(let k=0;k<6;k++){
          const a=k/6,b=(k+1)/6
          g.quad(edge(a,0),edge(a,.016),edge(b,.016),edge(b,0),gold)
        }
        g.gem(pattern(0,0),.021,trim)
      }
    }
    if(tier===1)continue
    const count=tier===3?20:11
    for(let j=0;j<count;j++){
      const u=(j+.5)/count,o=pointAt(u)
      g.rod(o(s,.936),add(o(s,1),[s*.029,-.012,-.056-.012*wave(u)]),
        tier===3?.038:.056,j%3?wool:fleece,.006,4,false)
    }
  }
  for(const rear of [false,true]){
    const edge=folds[rear?n:0]
    const path=(w,v)=>{
      const curl=sin(w*PI)
      return add(blend(edge(-1,v),edge(1,v),w),[0,(rear?-.156:.116)*curl*sin(1.918*v),-.066*v*curl])
    }
    const cols=rear?N(2,3,4,6):N(2,3,3,4)
    panel(cols,i=>bands.map(([v])=>path(i/cols,v)),u=>.763+.231*sin(PI*u))
    if(rear&&tier>=1)rosette(g,add(path(.5,.712),[0,-.004,.018]),p)
    if(tier===3&&rear)for(let i=0;i<7;i++){
      const w=(i+.5)/7
      g.rod(path(w,.929),add(path(w,1),Z,-.076),.047,wool,.005,4,false)
    }
  }
  if(tier>=2)for(let j=0;j<8;j++){
    const u=.043+.118*j
    const tuft=(v,z,r)=>[add(pointAt(min(1,u+v))(1,0),Z,z),scale(X,r),scale(Z,r*.87)]
    g.shell([tuft(0,-.036,.082),tuft(.063,.048,.083),
      tuft(.134,.063+.031*wave(u),.042),tuft(.151,.099+.043*wave(u),.003)],
      i=>i?wool:fleece,tier===3?7:4,false)
  }
  plume(g,p)
}

function shadow(g,p){
  for(const f of p.feet){
    const [x,y]=f.ankle,n=f.yaw
    const r=.159,d=.236
    const a=axis(X,Y,r*cos(n),r*sin(n)),b=axis(X,Y,-d*sin(n),d*cos(n))
    g.gfx.disk(g.world([x,y,.009+f.ground]),g.dir(...a),g.dir(...b),g.painting.ink,.65/(1+11*f.lift))
  }
  const z=(p.front.floor+p.back.floor)*.5+.008
  g.gfx.disk(g.world([0,-.019,z]),g.dir(.465,0,0),g.dir(0,1.018,0),g.painting.ink,.49/(1+4*p.front.jump))
}

export function drawStreetLion(gfx,a){
  const mirror=gfx.view.mirror
  const tier=min(a.tier??3,mirror?0:a.far?1:a.light?2:3)
  const g=geometry(gfx,a,tier<3)
  const p=streetLionPose(a,gfx.city?.height?(x,y)=>gfx.city.height(x,y):undefined)
  const lights=[]
  g.tier=tier
  g.N=(a,b,c,d)=>tier===0?a:tier===1?b:tier===2?c:d
  g.painting=colors[p.variant===1?1:0]
  g.gfx=gfx
  g.dir=space(a).dir
  g.light=(o,r,col,k)=>{if(!mirror&&k>0)lights.push([g.world(o),r,col,k])}
  for(const f of p.feet)foot(g,f)
  brocade(g,p)
  mask(g,p)
  gifts(g,p)
  gfx.flush(0)
  if(mirror)return
  shadow(g,p)
  gfx.flush(1)
  for(const q of lights)gfx.glow(...q)
  gfx.flush(2)
}
