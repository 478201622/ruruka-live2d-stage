// 短法被 · 裙袴 · 钵卷。The coat and the instrument share the same arm frames.
import {PI,add,sub,blend,mix,unit} from '../sim.js'
import {X,Y,scale,cross} from './choreo.js'
import {head} from './procession-band-head.js'
import {workshop,dyes,mon} from './procession-band-insignia.js'

const {cos,sin,sqrt,max}=Math,tau=2*PI
const ink=[.021,.01,.027],navy=[.025,.038,.092]
const pearl=[1.65,1.31,.896],white=[1.52,1.48,1.42]
const gold=[2.62,1.23,.278],brass=[1.626,.724,.119]
const hair=[[.041,.018,.037],[.286,.339,.498],[.195,.047,.04],[.032,.022,.064],
  [.285,.086,.038],[.076,.022,.052],[.027,.067,.076],[.151,.046,.131],[.341,.179,.114]]
const cheeks=[[1.131,.73,.586],[.99,.556,.388],[1.15,.67,.477],
  [.831,.401,.251],[1.177,.683,.563],[.899,.505,.36]]

export function livery(a){
  const {index,role,seed=7*index}=a
  const id=workshop(a),col=dyes(id)
  const odd=index%2===1,silk=role==='fan'||role==='flute'
  const coat=col.cloth[+odd],skirt=silk?blend(col.skirt,coat,.51):col.skirt
  // Seven between players, nineteen between teams. A step of seven
  // traverses all six faces. The hairstyle advances on a separate clock.
  const face=seed%6,style=Math.floor(seed/7)%6
  const skin=cheeks[face],locks=hair[seed%hair.length]
  return {...col,id,odd,coat,skirt,skin,locks,silk,face,style,gold,brass,pearl}
}

function bloom(g,P,c,spin=0){
  const mid=P(0,0)
  for(let i=0;i<5;i++){
    const a=tau*i/5+spin,u=cos(a),v=sin(a)
    g.quad(mid,P(.57*u-.33*v,.57*v+.33*u),P(u,v),P(.57*u+.33*v,.57*v-.33*u),c)
  }
}

function boots(g,f,d,k){
  const {ankle:heel,knee,hip,s,pitch}=f
  const axis=[0,cos(pitch),sin(pitch)]
  const W=(x,y,z)=>add(heel,[x,axis[1]*y-axis[2]*z,axis[1]*z+axis[2]*y])
  if(!k){
    g.paint(W(0,0,-.042),W(0,.126,-.038),.051,ink)
    g.paint(W(-.044,.084,-.044),W(.044,.084,-.044),.033,d.shade)
    g.paint(heel,knee,.061,pearl)
    g.paint(knee,hip,.098,d.shade)
    return
  }
  const foot=(z,r,h,y)=>[W(0,y,z),scale(X,r),scale(axis,h)]
  const rows=[foot(-.078,.048,.114,.035),foot(-.056,.056,.127,.036),
    foot(-.041,.055,.122,.038),foot(-.025,.05,.113,.039),foot(.023,.045,.058,0)]
  g.shell(rows,j=>[ink,brass,d.belt,white][j],[0,5,7,9][k])
  if(k>=2){
    for(const v of [-1,1])g.paint(W(.057*v,.036,-.032),W(-s*.01,.13,-.012),.009,d.coat)
    if(k===3)g.paint(W(-s*.01,.13,-.013),W(-s*.009,.155,-.031),.003,navy)
  }
  // The shin wrap follows the knee. Following the ankle instead would pull
  // the braid through the sock when the rear foot clears a stair.
  const row=(u,r)=>[u<1?blend(heel,knee,u):blend(knee,hip,u-1),scale(X,r),scale(Y,r*1.14)]
  if(k===1){
    g.shell([row(0,.04),row(.49,.06),row(.61,.086),row(1,.085),row(1.85,.074)],
      j=>[pearl,brass,d.belt,d.shade][j],5,false)
    return
  }
  const bands=[[0,.042,white],[.106,.055,white],[.169,.055,d.shade],[.428,.073,pearl],
    [.473,.077,d.shade],[.513,.077,gold],[.554,.088,d.shade],[.69,.092,d.belt],
    [.72,.092,d.coat],[.97,.097,d.shade],[1.12,.102,d.shade],[1.56,.087,d.shade],[2,.063,d.shade]]
  g.shell(bands.map(b=>row(...b)),j=>bands[j+1][2],k===3?8:6,false)
  if(k===3)for(const v of [-1,1]){
    const a=add(blend(heel,knee,.162),[v*.033,.049,0])
    const b=add(blend(heel,knee,.453),[-v*.049,.075,0])
    g.paint(a,b,.005,d.coat)
  }
}

// The large mon faces the people following the procession. Its hem and
// crest are wrapped around the cylinder of the back, not a flat banner.
function crest(g,p,d,k){
  const B=p.B
  const mark=(x,z,y=0)=>B(.112*x,-.15+.018*x*x-y,1.193+.112*z)
  const wheel=(r,a,y)=>mark(r*cos(a),r*sin(a),y)
  const n=[5,9,16,24][k]
  for(let i=0;i<n;i++){
    const a=i*tau/n,b=(i+1)*tau/n
    g.tri(mark(0,0),wheel(.99,a),wheel(.99,b),d.shade)
    g.quad(wheel(.854,a,.002),wheel(.854,b,.002),wheel(1,b,.002),wheel(1,a,.002),gold)
  }
  const r=d.id==='crane'?.717:.815
  mon(g,d,(x,z,h)=>mark(x*r,z*r,.006+h*.004),d.pale,k>=2&&d.lacquer)
}

// Build a circumscribed skirt around both legs at each height. Adjacent
// supporting lines meet at a pleat. A forward knee lifts just its own
// panel, leaving the back hem and the other ankle free to move.
const hemAngles=[8,8,12,20].map(n=>Array.from({length:n},(_,i)=>{
  const a=i*tau/n
  return {x:sin(a),y:cos(a),tx:sin(a+PI/n),ty:cos(a+PI/n),
    c:.5/cos(PI/n),s:.5/sin(PI/n),tone:.87+.18*sin(a+.83)-.126*(i%2)}
}))
function wrapLeg(f,z){
  const {ankle,knee,hip}=f
  const low=z<knee[2],a=low?ankle:knee,b=low?knee:hip
  const t=(z-a[2])/(b[2]-a[2])
  const [x,y]=blend(a,b,t)
  return {x,y,r:low?.128:mix(.137,.082,t)}
}
function hemProfile(p,d,k,t){
  const center=p.body.p
  const bottom=(d.silk?.364:.514)+.42*(center[2]-.85)
  const z=mix(bottom,center[2]-.016,t)
  const legs=p.feet.map(f=>wrapLeg(f,z))
  const w=mix(d.silk?.292:.257,.174,t),r=mix(.183,.144,t)
  const angles=hemAngles[k]
  const limits=angles.map(({tx:x,ty:y})=>{
    let u=sqrt((w*x)**2+(r*y)**2)+x*center[0]
    for(const leg of legs){
      const v=x*leg.x+y*leg.y+leg.r
      // A rounded maximum avoids a snap as the leading leg changes.
      u=.5*(u+v+sqrt((u-v)**2+.00048))
    }
    return u
  })
  const n=angles.length
  return angles.map(({x,y,c,s},i)=>{
    const before=limits[(i+n-1)%n],after=limits[i]
    const R=(before+after)*c,T=(after-before)*s
    return [R*x+T*y,R*y-T*x,z]
  })
}
function skirt(g,p,d,k){
  const angles=hemAngles[k],n=angles.length
  const bands=k<2?[0,.134,.484,.751,1]:[0,.064,.145,.182,.374,.617,.803,1]
  const rows=bands.map(t=>t===1?
    angles.map(({x,y})=>p.B(.198*x,.157*y,.814)):hemProfile(p,d,k,t))
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    const ink=scale(d.skirt,angles[i].tone)
    for(let m=1;m<bands.length;m++){
      const color=k<2?(m===1?brass:ink):m===1?d.shade:m===2?d.accent:m===3?gold:ink
      g.quad(rows[m-1][i],rows[m-1][j],rows[m][j],rows[m][i],color)
    }
    g.tri(rows[0][i],rows[0][j],[0,.033,rows[0][i][2]+.01],d.shade)
    if(k<2)continue
    const point=(u,v,m)=>{
      const pos=blend(blend(rows[m][i],rows[m][j],u),blend(rows[m+1][i],rows[m+1][j],u),v)
      return add(pos,[angles[i].tx,angles[i].ty,0],.004)
    }
    g.tri(point(.066,.09,3),point(.936,.09,3),point(.5,.843,3),i%3?d.shade:d.pale)
    if(k===3){
      if(i%3===1)bloom(g,(x,y)=>point(.5+.362*x,.51+.39*y,4),d.pale,.31+i)
      else g.paint(point(.39,.48,4),point(.65,.48,4),.0065,d.pale)
    }
  }
}

function robes(g,p,d,k){
  const {B,body,gait}=p
  const {coat,belt,shade}=d
  const cloth=(z,w,r)=>[B(0,0,z),scale(body.x,w),scale(body.y,r)]
  skirt(g,p,d,k)
  if(!k){
    g.shell([cloth(.814,.198,.157),cloth(.999,.174,.129),cloth(1.271,.231,.139),cloth(1.385,.077,.081)],
      j=>[belt,coat,shade][j],hemAngles[k].length)
  }else{
    const bands=[cloth(.814,.198,.157),cloth(.874,.179,.139),
      cloth(.889,.178,.139),cloth(.954,.174,.133),cloth(.971,.174,.131),
      cloth(1.018,.165,.122),cloth(1.219,.215,.143),cloth(1.309,.22,.127),cloth(1.36,.15,.102),
      cloth(1.385,.078,.067)]
    const shades=[belt,brass,belt,pearl,belt,coat,coat,coat,shade]
    g.shell(bands,j=>shades[j],hemAngles[k].length)
    crest(g,p,d,k)
  }
  // The crossed lapels follow the changing depth from shoulder to sash.
  function chest(x,z,y){
    const hi=z>1.309,mid=z>1.219
    const t=hi?(z-1.309)/.051:mid?(z-1.219)/.09:(z-1.018)/.201
    const w=hi?mix(.22,.15,t):mid?mix(.215,.22,t):mix(.165,.215,t)
    const r=hi?mix(.127,.102,t):mid?mix(.143,.127,t):mix(.122,.143,t)
    return B(x,r*sqrt(max(.067,1-(x/w)**2))+y,z)
  }
  const lapel=(s,t,w,extra)=>chest(s*(.111-.181*t+w),1.36-.338*t,
    .011+(s>0?.006:0)+extra)
  if(k>=2){
    const silk=(u,v)=>{
      return chest(u*.096*(1-v),1.352-.189*v,.0065)
    }
    const cloth=d.silk?scale(pearl,.882):d.shade
    for(let i=0;i<5;i++){
      const u=i/5,v=(i+1)/5
      for(const s of sides){
        g.quad(silk(0,u),silk(s,u),silk(s,v),silk(0,v),cloth)
        g.paint(silk(s*.89,u),silk(s*.89,v),.0036,d.gold)
      }
    }
    g.gem(silk(0,.31),.022,d.belt)
    g.gem(add(silk(0,.31),body.y,.012),.016,d.gold)
  }
  for(const s of sides){
    const t1=s<0?.675:1
    if(!k){
      const joint=B(0,.15,1.177)
      g.paint(B(.11*s,.107,1.347),joint,.017,d.pale)
      if(s>0)g.paint(joint,B(-.076,.132,1.032),.017,d.pale)
      continue
    }
    const n=[0,3,6,9][k]
    const at=(i,x,y=0)=>lapel(s,i*t1/n,x,y)
    for(let i=0;i<n;i++){
      g.quad(at(i,-.025),at(i,.039),at(i+1,.039),at(i+1,-.025),d.shade)
      g.paint(at(i,-.023,.003),at(i+1,-.023,.003),.006,d.pale)
      if(k>=2)g.paint(at(i,.029,.003),at(i+1,.029,.003),.003,gold)
      if(k===3&&i%2===1)g.gem(at(i,.003,.006),.009,i%4===1?d.accent:brass)
    }
    if(k>=2){
      const front=chest(s*.145,1.237,.009)
      const low=chest(s*.111,1.116,.018)
      const tassel=blend(front,low,.588)
      g.paint(front,tassel,.0055,d.shade)
      g.rod(tassel,low,.0076,d.silk?d.shade:brass,.0156,5,false)
      g.gem(front,.017,gold)
      g.gem(tassel,.012,d.silk?brass:pearl)
      const knot=B(0,-.162,.904),up=B(s*.149,-.162,.976),down=B(s*.142,-.165,.806)
      g.tri(up,down,knot,d.belt)
      g.tri(up,down,B(s*.123,-.092,.871),shade)
      g.paint(up,down,.007,gold)
      const end=B(s*.092+.034*gait,-.211,.709+s*.039)
      g.quad(knot,up,end,add(end,body.x,-s*.05),d.shade)
      g.paint(end,add(end,body.x,-s*.05),.011,pearl)
    }
  }
  if(k){
    g.gem(B(0,.141,.913),.039,gold)
    g.gem(B(0,-.177,.912),.052,k===1?brass:d.accent)
  }
  g.rod(B(0,0,1.346),B(0,0,1.506),.069,d.skin,.06,k===3?10:6,false)
}

function jacket(g,p,d,k,a){
  const {grip,elbow,shoulder,s}=a
  const cuff=blend(elbow,grip,.738)
  if(!k){
    g.paint(shoulder,elbow,.109,d.coat)
    g.paint(elbow,cuff,.091,d.coat)
    g.paint(cuff,grip,.045,d.skin)
    return
  }
  const n=[0,5,7,9][k]
  const {x}=p.body
  // Both sections follow the elbow hinge through high fan poses, without
  // flipping their seam when the forearm crosses the horizontal.
  const w=unit(cross(sub(shoulder,elbow),sub(grip,elbow)))
  function tube(from,to,rows){
    const dir=unit(sub(to,from)),v=cross(dir,w)
    const ring=([t,r])=>[blend(from,to,t),scale(w,r),scale(v,r)]
    g.shell(rows.map(ring),i=>rows[i+1][2],n)
  }
  if(k===1){
    g.rod(shoulder,elbow,.104,d.coat,.094,5)
    g.rod(elbow,cuff,.107,d.coat,.079,5)
    g.paint(cuff,grip,.044,d.skin)
  }else{
    const wide=d.silk?.107:.087
    tube(shoulder,elbow,[[-.17,.063],[-.04,.112,d.coat],[.25,.114,d.coat],
      [.41,.108,d.shade],[.46,.106,gold],[.88,.097,blend(d.coat,d.skirt,.38)],[1.14,.078,d.coat]])
    tube(elbow,grip,[[-.131,.079],[.075,.108,d.coat],[.486,wide+.016,d.coat],
      [.53,wide+.02,d.accent],[.67,wide+.006,d.shade],[.711,wide+.005,gold],[.745,wide,d.shade]])
    tube(elbow,grip,[[.71,.048],[.865,.041,d.skin],[.895,.042,brass],[.967,.036,d.skin]])
  }
  // A loose rectangular tamoto hangs below the forearm. The fabric trails
  // the wrist slightly, making the order of the note and the flourish legible.
  const depth=(d.silk?.227:.122)+.027*p.live*sin(p.t*3.47+p.index+s)
  const skew=-.044*p.walk-.034*p.live*cos(p.b*PI+s)
  const end=blend(elbow,cuff,.84)
  const drop=(u,v,low)=>add(add(blend(elbow,end,u),x,s*v*(.077-.013*u)),
    [0,skew*low,-(depth*(1.18-.37*u))*low])
  for(const v of k===1?[1]:sides){
    const a=drop(0,v,0),b=drop(1,v,0),c=drop(1,v,1),e=drop(0,v,1)
    g.quad(a,b,c,e,v>0?d.skirt:d.shade)
    g.paint(c,e,.009,gold)
    if(k===3&&v>0){
      mon(g,d,(x,z,h)=>drop(.372+.214*x,1.061+.046*h,.612-.273*z),d.pale,d.shade)
      g.paint(a,e,.008,d.shade)
      g.paint(drop(0,1.05,.894),drop(1,1.05,.894),.005,d.shade)
      if(d.silk)bloom(g,(x,y)=>drop(.788+.135*x,1.07,.756+.142*y),gold,.2)
    }
  }
  if(k>1){
    for(const u of [0,1])g.quad(drop(u,-1,0),drop(u,1,0),drop(u,1,1),drop(u,-1,1),d.shade)
    g.quad(drop(0,1,1),drop(0,-1,1),drop(1,-1,1),drop(1,1,1),d.coat)
  }
}

export function hand(g,p,d,k,a){
  const {grip,tool:{dir},s,elbow}=a
  if(k<2){
    g.gem(grip,.053,d.skin)
    return
  }
  const across=unit(cross(dir,unit(sub(elbow,grip))))
  const back=cross(across,dir)
  const F=(u,v,w)=>add(add(add(grip,dir,u),across,v),back,w)
  const size=p.role==='flute'?.037:.046
  g.ellipsoid(F(0,0,.015),scale(dir,size),scale(across,.037),scale(back,.033),d.skin,k===3?8:6,k===3?4:3)
  if(p.role==='flute')return
  // Use a continuous arc per finger. The tube radius follows the shaft
  // of the prop so the fingers close on it without exposing a cut end.
  const shaft=p.role==='drum'?.014:p.role==='fan'?.015:.016
  if(k===3){
    for(let i=0;i<4;i++){
      const u=.027-.0185*i
      const ring=(t,r)=>{
        const v=-s*cos(t),w=-sin(t)
        return [F(u,v*(shaft+r),w*(shaft+r)),scale(dir,r),
          add(scale(across,v*r),back,w*r)]
      }
      g.shell([ring(-.527,.0105),ring(.164,.011),ring(.914,.01),
        ring(1.664,.0098),ring(2.215-.044*i,.0081)],d.skin,6)
    }
    const root=F(-.006,s*.022,.019),m=F(.023,s*.029,.006),e=F(.032,s*.019,-.019)
    g.rod(root,m,.016,d.skin,.014,6)
    g.rod(m,e,.014,d.skin,.011,6)
  }else{
    for(const u of [-.019,.019])g.paint(F(u,-s*.022,-.018),F(u,s*.012,-.024),.019,d.skin)
    g.paint(F(.022,s*.029,.01),F(.033,s*.021,-.016),.015,d.skin)
  }
}

const sides=[-1,1]
export function costume(g,p,d,k){
  for(const f of p.feet)boots(g,f,d,k)
  robes(g,p,d,k)
  for(const arm of p.arms)jacket(g,p,d,k,arm)
  head(g,p,d,k)
}
