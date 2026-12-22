// Local boat coordinates use +X towards the bow, -Y towards the audience.
// The entire rig, including the ferryman's workspace, follows pitch and roll.
import {add,blend,mix,unit,smooth} from '../sim.js'
import {times} from '../ornaments.js'
import {tau,Z,gold,milk,pearl,rod,star} from './stagecraft.js'

const {sin,cos,PI,abs,max,min}=Math
const ink=[.029,.012,.025],wood=[.247,.07,.034],wine=[.333,.028,.032],ruby=[1.16,.044,.019]
const teal=[.012,.241,.219],navy=[.013,.067,.133],silk=[1.61,.905,.49],brass=[.777,.323,.048]
const blush=[1.741,.221,.337],peach=[2.481,.495,.176],paper=[1.516,1.261,.944],cream=[1.973,1.639,1.284]
const glow=[3.28,1.718,.453],lagoon=[.053,.851,.755]
function frame(s,pose){
  const {x,y,yaw,pitch,roll,bob,scale,flip}=pose
  const a=s.at.dir(cos(yaw),sin(yaw),0),b=s.at.dir(-sin(yaw),cos(yaw),0)
  const horizontal=times(a,flip)
  const X=add(times(horizontal,cos(pitch)),Z,sin(pitch))
  const normal=add(times(Z,cos(pitch)),horizontal,-sin(pitch))
  const Y=add(times(b,cos(roll)),normal,sin(roll))
  const up=add(times(normal,cos(roll)),b,-sin(roll))
  const o=s.at(x,y,-s.datum+(.017+bob)*scale)
  const dir=(i,j,k)=>[X[0]*i+Y[0]*j+up[0]*k,X[1]*i+Y[1]*j+up[1]*k,X[2]*i+Y[2]*j+up[2]*k]
  const p=(i,j,k)=>add(o,dir(i,j,k),scale)
  p.axes=[X,Y,up];p.dir=dir;p.scale=scale
  return p
}
function bead(g,p,o,size,c,n=7,axis=p.axes,bands=4){
  pearl(g,o,times(size,p.scale),c,n,axis,bands)
}

// Sheer and beam are evaluated at each station. The gunwale curls upwards
// into gilded volutes, with red lacquer outside and darker boards inboard.
function hull(s,p,hero,blue){
  const {g}=s,n=s.far?8:hero&&!s.simple?20:12,r=p.scale
  const c=blue?teal:wine,trim=blue?lagoon:ruby
  const at=(u,e,h,beam=1)=>{
    const q=abs(u),width=.54*max(0,1-q**2.631)**.776
    const z=.353+.167*q**2+.221*q**5
    return p(u*(1.475+.374*h),e*width*beam*(.666+.334*h),mix(-.137,z,h))
  }
  for(let i=0;i<n;i++){
    const u=i*2/n-1,v=u+2/n,k=.81+.169*cos(u*4)
    for(const e of [-1,1]){
      const plank=(a,b,color,l=1,h=1)=>g.quad(at(u,e,a,l),at(v,e,a,l),at(v,e,b,h),at(u,e,b,h),times(color,k))
      plank(0,.478,ink,.86,1.024)
      plank(.478,.544,brass,1.024,1.048)
      plank(.544,.866,c,1.048,1)
      plank(.866,.935,trim)
      plank(.935,1,gold)
      if(hero&&!s.simple){
        const mid=(u+v)/2
        const point=(t,h)=>at(t,e,h,1.065)
        g.quad(point(u,.724),point(mid,.852),point(v,.724),point(mid,.588),i%2?brass:gold)
        g.line(point(u,.545),point(v,.545),.006,ivoryEdge)
      }
    }
    g.quad(at(u,-1,1),at(v,-1,1),at(v,1,1),at(u,1,1),times(wood,i%2?.874:1.145))
    if(!s.far)g.line(at(u,-1,1),at(u,1,1),r*.005,ink)
  }
  for(const e of [-1,1]){
    const path=t=>p(e*(1.677+.361*t-.14*t*t),0,.537+.346*t+.088*sin(PI*t))
    let a=path(0)
    for(let i=1;i<=4;i++){
      const b=path(i/4)
      g.line(a,b,r*.074,trim)
      g.line(add(a,Z,.043*r),add(b,Z,.043*r),r*.024,gold)
      a=b
    }
    const tip=path(1)
    if(s.far)continue
    bead(g,p,tip,[.064,.061,.072],gold,6)
    const tassel=p(e*1.974,-.056,.438)
    g.line(tip,tassel,r*.01,gold)
    g.line(tassel,add(tassel,Z,-.143*r),r*.033,trim)
    if(!hero||s.simple)continue
    for(const d of [-1,1]){
      for(let j=0;j<=5;j++){
        const u=e*(.124+j*.122)
        if(e===1&&d===-1&&j<4)continue
        const foot=at(u,d,1),cap=add(foot,p.axes[2],.107)
        g.line(foot,cap,.017,trim)
        g.line(cap,add(cap,p.axes[2],.028),.021,gold)
        if(j!==5)g.line(cap,add(at(u+e*.122,d,1),p.axes[2],.107),.013,brass)
      }
    }
  }
}
const ivoryEdge=[1.46,.853,.302]
function lamp(s,p,o,r,tint,phase,bright){
  const {g}=s,n=s.simple?5:8
  const at=(u,a,z)=>add(o,p.dir(u*cos(a),u*sin(a),z),r*p.scale)
  const rows=[[-1.136,.525,ink],[-.88,.628,tint],[-.544,.951,tint],[.547,.951,tint],[.947,.628,ink],[1.132,.525]]
  for(let i=0;i<n;i++){
    const a=phase+tau*i/n,b=phase+tau*(i+1)/n,k=.833+.156*cos(a+1.426)
    const v=(j,t)=>at(rows[j][1],t,rows[j][0])
    for(let j=0;j<rows.length-1;j++)g.quad(v(j,a),v(j,b),v(j+1,b),v(j+1,a),times(rows[j][2],k))
    if(p.scale>.95&&!s.simple&&i%2===0)g.line(v(1,a),v(4,a),.0034,brass)
  }
  const tail=add(o,p.axes[2],-r*p.scale)
  g.line(tail,add(tail,p.axes[2],-r*.789*p.scale),r*.079*p.scale,ruby)
  s.lights.push([add(o,p.axes[1],-.821*r*p.scale),r*2.896*p.scale,glow,.243+.554*bright])
}

function sail(s,p,hero,dye){
  const {g,wind}=s,r=p.scale,compact=s.simple||!hero
  const top=p(-.444,.251,2.882)
  // Use the boat axes even for a near-vertical mast. This keeps the facets
  // fixed relative to the deck through a change of heading or camera.
  const mast=(i,top)=>{
    const d=top?.019:.032
    return p(-.444+d*cos(i),.251+d*sin(i),top?2.882:.354)
  }
  const segments=compact?5:8
  for(let i=0;i<segments;i++){
    const a=tau*i/segments,b=tau*(i+1)/segments
    g.quad(mast(a,false),mast(b,false),mast(b,true),mast(a,true),i%2?wood:brass)
  }
  const point=(u,v,front=0)=>{
    const fullness=sin(PI*v)*(1-.74*u*u)
    const gust=sin(wind*1.436+2*u+3*v)
    return p(-.444+u*(.917-.139*v),.242-(.193+.047*gust)*fullness-front,
      .789+1.821*v+.096*u*u+.027*gust*u)
  }
  const n=compact?5:10,m=compact?5:9
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
    const u=-1+2*i/n,v=u+2/n,a=j/m,b=(j+1)/m
    const shade=.865+.115*sin(PI*a+.56*u)+.027*cos(i*PI)
    const c=j===0?navy:j===1?teal:blend(dye,paper,.152+.782*a)
    g.quad(point(u,a),point(v,a),point(v,b),point(u,b),times(c,shade))
    if(i===0||i===n-1){
      const edge=i===0?-1:1
      g.line(point(edge,a),point(edge,b),.018*r,brass)
    }
    if(!compact&&j>1&&j%2===0)g.line(point(u,a,.008),point(v,a,.008),.0044,brass)
  }
  for(const v of [0,1]){
    const width=v?.024:.019
    for(let i=0;i<n;i++){
      const a=i*2/n-1,b=(i+1)*2/n-1
      g.line(point(a,v),point(b,v),r*width,wood)
      g.line(point(a,v,.021),point(b,v,.021),r*.009,gold)
    }
  }
  // The sun and folded white heron are drawn on the billowing sail, using
  // the same surface as the grid so wind carries every piece of the design.
  const disk=(a,u)=>point(.034+.49*cos(a)*u,.603+.235*sin(a)*u,.042)
  for(let i=0;i<2*n;i++){
    const a=tau*i/(2*n),b=tau*(i+1)/(2*n)
    g.tri(disk(a,1),disk(b,1),disk(0,0),hero?ruby:teal)
    g.line(disk(a,1.037),disk(b,1.037),.01*r,gold)
  }
  const q=(u,v)=>point(u,v,.077)
  const neck=q(.269,.58),head=q(.416,.723),body=q(-.091,.482),tail=q(-.587,.423)
  g.tri(tail,neck,body,cream)
  g.tri(body,q(-.146,.804),neck,paper)
  g.tri(q(-.146,.804),q(.063,.589),neck,milk)
  g.tri(tail,body,q(-.636,.669),milk)
  g.tri(neck,q(-.049,.572),head,cream)
  g.tri(head,q(.383,.669),q(.677,.675),navy)
  g.line(head,q(.421,.742),r*.021,ruby)
  if(!compact){
    for(let j=0;j<3;j++){
      const wave=u=>point(u,.104+j*.053+.058*sin(5*u+1.577*j),.023)
      for(let i=0;i<25;i++)g.line(wave(i*.08-1),wave((i+1)*.08-1),.009,j===1?gold:milk)
    }
    for(const side of [-1,1])for(let j=0;j<3;j++){
      const o=q(side*(.764+.067*sin(j*3.22)),.394+.221*j)
      star(g,o,j%2?.061:.037,gold,1,.502*j,.37,5,[p.axes[0],p.axes[2]])
    }
  }
  bead(g,p,top,[.083,.076,.091],gold,6)
  for(const e of [0,1]){
    const strip=(t,d)=>p(-.444-.946*t,.253+t*.139*sin(PI*t+wind),2.871-.142*e-.142*t+t*.091*sin(wind*2.826-6*t+e)+d*.071)
    const n=compact?4:9
    for(let j=0;j<n;j++){
      const a=j/n,b=(j+1)/n
      g.quad(strip(a,0),strip(a,-1),strip(b,-1),strip(b,0),e?gold:ruby)
    }
  }
  if(!hero)return
  const a=point(1,1),b=p(1.72,.142,.696)
  const rope=t=>add(blend(a,b,t),Z,-.091*sin(t*PI))
  g.line(point(-1,1),p(-1.787,.109,.738),.007,brass)
  for(let i=0;i<5;i++)g.line(rope(i/5),rope((i+1)/5),.007,brass)
  for(let i=0;i<3;i++){
    const t=wind*1.13+i*.584,hook=rope(.181+i*.196)
    const o=add(hook,p.dir(.057*sin(t),-.047,-.209),1)
    g.line(hook,o,.008,ink)
    lamp(s,p,o,i===1?.137:.112,i===1?peach:glow,t*.112,s.pulse(i*.47))
  }
}

function ferryman(s,p){
  const {g,wind,simple,playing,beat,calm}=s
  const unitBeat=beat*PI
  // One pull per two beats. The same shaft fixes both wrists, while the
  // submerged end sweeps back and then clears the surface on the return.
  const k=calm?.34:1
  const pull=mix(.42*cos(wind*.873),cos(unitBeat),playing)*k
  const lift=mix(.39*sin(wind*.873),sin(unitBeat),playing)*k
  const shaft=unit(p.dir(.642+.341*pull,-.426,-.819+.463*lift))
  const pivot=p(.735+.081*pull,-.431,.789+.066*lift)
  const oar=u=>add(pivot,shaft,u)
  const cx=.644+.041*pull,cy=-.104
  const body=(x,y,z)=>p(cx+x,cy+y,z)
  const head=(x,y,z)=>body(x-.036*pull,y-.061,1.198+.045*lift+.017*sin(wind*1.675)+z)
  bead(g,p,body(0,0,.702),[.305,.231,.331],teal,simple?7:11,p.axes,simple?4:7)
  // A flared festival coat, braided waist cord and two feet on the planks.
  const hem=(i,h,r)=>body(r*cos(i),.808*r*sin(i),h)
  for(let i=0;i<(simple?8:14);i++){
    const a=tau*i/(simple?8:14),b=tau*(i+1)/(simple?8:14)
    const panel=(lo,u,hi,v,c)=>g.quad(hem(a,lo,u),hem(b,lo,u),hem(b,hi,v),hem(a,hi,v),times(c,.804+.196*cos(a+1.571)))
    panel(.446,.321,.576,.286,i%2?teal:navy)
    panel(.576,.293,.655,.308,ruby)
    panel(.601,.306,.621,.308,gold)
  }
  for(const d of [-1,1])bead(g,p,body(.145*d,-.149,.438),[.123,.139,.062],cream,7)
  star(g,body(.037,-.259,.619),.072,gold,1,.304,.471,5,[p.axes[0],p.axes[2]])
  for(const e of [-1,1]){
    const shoulder=body(.205*e,-.026,.862),hand=oar(e<0?-.264:.16)
    rod(g,shoulder,hand,.088,.103,navy,simple?5:8)
    rod(g,blend(shoulder,hand,.769),hand,.109,.112,gold,6)
    bead(g,p,hand,[.074,.072,.079],cream,simple?5:8)
    g.line(body(e*.171,-.151,.937),body(-.081*e,-.23,.707),.037,ruby)
    if(!simple)g.line(body(e*.163,-.17,.949),body(-.08*e,-.246,.721),.009,gold)
  }
  const bell=body(.012,-.251,.884)
  bead(g,p,bell,[.055,.037,.058],gold,6)
  const skull=head(0,0,0)
  bead(g,p,skull,[.367,.311,.344],cream,simple?10:17,p.axes,simple?5:10)
  const blink=1-.941*smooth((cos(wind*1.947)-.976)/.024)
  for(const e of [-1,1]){
    // Tapered, independently tilting ears. The inner velvet follows their
    // front surface instead of remaining pinned to a billboard.
    const a=e*(.286+.095*sin(wind*2.709+e))+.094*pull
    const ex=p.dir(cos(a),0,-sin(a)),ez=p.dir(sin(a),0,cos(a))
    const earBase=head(e*.129,.031,.239)
    const ear=(u,v,d)=>add(add(add(earBase,ex,u),ez,v),p.axes[1],d)
    const axes=[ex,p.axes[1],ez]
    bead(g,p,ear(0,.221,0),[.113,.085,.324],cream,simple?6:10,axes,simple?4:7)
    bead(g,p,ear(0,.261,-.061),[.067,.028,.242],[1.77,.409,.504],simple?5:9,axes,simple?4:6)
    const eye=head(e*.147,-.284,.019)
    bead(g,p,eye,[.042,.024,.061*blink],ink,simple?6:9)
    if(!s.far){
      bead(g,p,head(e*.151-.01,-.312,.019+.021*blink),[.011,.006,.014*blink],milk,5)
      bead(g,p,head(e*.196,-.249,-.046),[.063,.026,.034],[1.67,.597,.542],8)
      bead(g,p,head(e*.038,-.296,-.081),[.068,.032,.047],milk,7)
      for(let j=0;j<2;j++)
        g.line(head(e*.234,-.241,-.071-.034*j),head(e*.413,-.254,-.043-.073*j),.0046,paper)
    }
    g.line(head(0,-.332,-.064),head(e*.023,-.333,-.087),.0065,ink)
    g.line(head(e*.023,-.333,-.087),head(e*.052,-.332,-.081),.0065,ink)
  }
  g.tri(head(-.025,-.337,-.044),head(.025,-.337,-.044),head(0,-.341,-.071),wine)
  if(!simple){
    const hat=(a,z)=>head(.299*cos(a),.261*sin(a),z+.014*sin(a))
    for(let i=0;i<20;i++){
      const a=tau*i/20,b=tau*(i+1)/20
      g.quad(hat(a,.18),hat(b,.18),hat(b,.239),hat(a,.239),ruby)
      g.line(hat(a,.232),hat(b,.232),.009,gold)
    }
    const brooch=head(-.22,-.18,.237)
    star(g,brooch,.089,blush,1,1.57,.556,5,[p.axes[0],p.axes[2]])
    bead(g,p,add(brooch,p.axes[1],-.01),[.027,.02,.027],gold,6)
  }
  rod(g,oar(-.367),oar(1.06),.018,.027,brass,simple?5:8)
  const blade=(d,u,w)=>add(oar(u),p.axes[0],w*d)
  for(const d of [-1,1]){
    g.quad(oar(.867),oar(1.351),blade(d,1.304,.095),blade(d,1.012,.103),d<0?ruby:wood)
    g.line(blade(d,1.304,.095),blade(d,1.012,.103),.008,gold)
  }
  const tip=oar(1.33)
  // Intersect the moving blade with the actual water plane for the splash.
  if(tip[2]<.11){
    const u=(pivot[2]-.016)/(pivot[2]-tip[2]),o=blend(pivot,tip,min(u,1))
    o[2]=.031
    const k=smooth((.11-tip[2])/.219)
    s.splashes.push([o,k])
  }
}

function pavilion(s,p,side){
  const {g}=s,r=p.scale,lit=s.pulse(side<0?.68:1.974)
  const tint=blend(side===1?peach:silk,glow,.243+.368*lit)
  for(const e of [-1,1]){
    const q=(x,z)=>p(x,e*.36,z)
    g.quad(p(-.786,e*.343,.376),p(.786,e*.343,.376),p(.786,e*.343,1.236),p(-.786,e*.343,1.236),tint)
    for(let i=-2;i<=2;i++){
      const x=i*.392
      g.line(q(x,.366),q(x,1.294),r*(abs(i)===2?.047:.021),wine)
      if(i===2)continue
      const mid=x+.196
      g.quad(q(x+.028,.751),q(mid,.504),q(mid+.166,.751),q(mid,.978),side>0?ruby:teal)
      if(!s.simple)g.line(p(mid,e*.379,.695),p(mid,e*.379,.811),r*.049,ivoryEdge)
    }
    for(const h of [.456,1.086,1.161])g.line(q(-.813,h),q(.813,h),r*.026,brass)
    const end=(v,z)=>p(e*.785,v,z)
    g.quad(end(-.342,.378),end(.342,.378),end(.342,1.226),end(-.342,1.226),gold)
    const o=p(e*1.203,0,.752)
    if(!s.far)lamp(s,p,o,.164,tint,s.wind*.154,lit)
    g.line(p(e*1.174,0,.419),o,.024*r,brass)
  }
  // The hips turn up towards all four corners; an upper ridge carries a lotus.
  const roof=(u,v)=>p(u*1.129,v*.501,1.21+.384*(1-abs(v))**1.551+.198*u**4)
  const n=s.simple?6:10
  for(let j=0;j<n;j++){
    const u=2*j/n-1,v=2*(j+1)/n-1
    for(const side of [-1,1]){
      for(let k=0;k<3;k++){
        const a=side*k/3,b=side*(k+1)/3
        g.quad(roof(u,a),roof(v,a),roof(v,b),roof(u,b),times(navy,.831+.253*k))
        if(!s.simple)g.line(roof(u,a),roof(u,b),.014*r,teal)
      }
      g.line(roof(u,side),roof(v,side),.047*r,brass)
    }
    g.line(roof(u,0),roof(v,0),.039*r,gold)
  }
  for(const e of [-1,1]){
    g.tri(roof(e,-1),roof(e,0),roof(e,1),teal)
    g.line(roof(e,-1),roof(e,0),.028*r,gold)
    g.line(roof(e,0),roof(e,1),.028*r,gold)
  }
  s.crowns.push([p(0,0,1.598),r*.819,side>0?0:1,lit])
  s.lights.push([p(0,-.371,.818),.869*r,glow,.226+.292*lit])
}

function lanternBasket(s,p){
  const {g}=s
  const q=(a,h,r)=>p(-.738+.339*cos(a)*r,-.214+.163*sin(a)*r,h)
  const n=s.simple?8:14
  for(let i=0;i<n;i++){
    const a=tau*i/n,b=tau*(i+1)/n
    g.quad(q(a,.393,.778),q(b,.393,.778),q(b,.563,1),q(a,.563,1),i%2?brass:wood)
    g.line(q(a,.563,1),q(b,.563,1),.016,ivoryEdge)
    if(!s.simple)g.line(q(a,.483,.936),q(b,.483,.936),.009,ink)
  }
  for(const e of [-1,1])s.crowns.push([p(-.739+e*.146,-.214,.526),.196,e>0?1:0,.54])
}
function distantRig(s,p,hero){
  const {g}=s
  if(!hero){
    g.quad(p(-.824,-.368,.363),p(.824,-.368,.363),p(.824,-.368,1.273),p(-.824,-.368,1.273),glow)
    g.quad(p(-1.139,-.491,1.312),p(1.139,-.491,1.312),p(.943,0,1.711),p(-.943,0,1.711),teal)
    g.line(p(-1.139,-.491,1.312),p(1.139,-.491,1.312),.028,gold)
    return
  }
  g.line(p(-.444,.251,.354),p(-.444,.251,2.882),.033,wood)
  g.quad(p(-1.362,.217,.737),p(.476,.217,.737),p(.335,.217,2.706),p(-1.223,.217,2.706),silk)
  g.quad(p(-1.362,.189,.737),p(.476,.189,.737),p(.458,.189,1.089),p(-1.344,.189,1.089),teal)
  star(g,p(-.444,.173,1.883),.452,ruby,1,0,.966,7,[p.axes[0],p.axes[2]])
  bead(g,p,p(.644,-.104,.742),[.319,.233,.381],teal,6)
  bead(g,p,p(.644,-.174,1.199),[.367,.311,.344],cream,7)
  for(const e of [-1,1])g.line(p(.644+e*.139,-.119,1.375),p(.644+e*.283,-.054,1.949),.081,paper)
  g.line(p(.512,-.373,1.006),p(1.507,-1.097,.019+.153*sin(s.wind)),.031,brass)
}
export function drawCraft(s,pose){
  const p=frame(s,pose),hero=pose.rank===0
  hull(s,p,hero,pose.side<0)
  if(s.far){
    distantRig(s,p,hero)
    return p
  }
  if(pose.rank===1)pavilion(s,p,pose.side)
  else{
    sail(s,p,hero,hero?silk:pose.side>0?lagoon:blush)
    if(hero){
      ferryman(s,p)
      lanternBasket(s,p)
      const o=p(-1.382,0,.814)
      lamp(s,p,o,.182,blush,s.wind*.17,s.pulse(.381))
      s.g.line(o,p(-1.371,0,.477),.023,brass)
    }
  }
  return p
}
