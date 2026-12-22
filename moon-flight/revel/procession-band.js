// Six marching performers. All decorations are attached to the same local
// frames used to solve the wrists, including in photos and water reflections.
import {add,blend,mix,smooth,PI} from '../sim.js'
import {scale,axis,cross} from './choreo.js'
import {geometry} from './players.js'
import {space,star} from './stagecraft.js'
import {marcherPose} from './procession-band-motion.js'
import {costume,livery,hand} from './procession-band-costume.js'
import {mon} from './procession-band-insignia.js'
export {marcherPose}

const {sin,cos,max,min,abs}=Math,tau=2*PI,sides=[-1,1]
const ochre=[.834,.378,.073],rope=[1.293,.729,.226]
const ebony=[.026,.012,.021]

const wheel=(x,y,a,r)=>axis(x,y,r*sin(a),r*cos(a))
const ring=(p,X,Y,r,h=r)=>[p,scale(X,r),scale(Y,h)]

function tassel(g,p,d,k,o,length,tint,f=0){
  const wind=p.live*(.27*sin(p.t*4.2-p.index+f)+.135*sin(p.b*PI))
  const end=add(o,[wind,-.36*p.walk+.14*sin(p.t*3.3+f),-.92],length)
  if(k<2){g.paint(o,end,.012,tint);return}
  const knot=blend(o,end,.34)
  g.paint(o,knot,.004,d.gold)
  g.gem(knot,.018,d.brass)
  g.rod(knot,end,.009,tint,.021,5,false)
  if(k===3)for(const side of sides)g.paint(knot,add(end,[side*.017,.009,.003]),.0026,rope)
}

// Side lacing crosses the lacquered staves between the two brass hoops.
function drum(g,p,d,k,lights){
  const {center,dir,edge,front,radius}=p.prop
  const point=(u,r,z)=>add(add(center,dir,z),wheel(edge,front,u,r))
  const n=[7,10,16,28][k]
  const mahogany=d.lacquer
  let wood=[[-.233,.216],[-.186,.228,ebony],[-.043,.226,mahogany],[-.012,.229,ebony],
    [0,.216,d.pearl],[0,.01,d.pearl]]
  if(k>0)wood=[[-.238,.21],[-.223,.228,ebony],[-.201,.23,d.brass],
    [-.181,.228,ebony],[-.114,.236,mahogany],[-.051,.228,mahogany],
    [-.03,.231,ebony],[-.015,.234,d.gold],[-.005,.229,ebony],[0,radius,d.pearl],[0,.015,d.pearl]]
  const rows=wood.map(([z,r])=>ring(add(center,dir,z),edge,front,r))
  g.shell(rows,(j,i)=>wood[j+1][2]===mahogany&&i%2?d.shade:wood[j+1][2],n)
  const count=k===3?14:k>=1?8:5
  for(let j=0;j<count;j++){
    const u=tau*j/count,v=tau*(j+1)/count
    const bottom=point((u+v)*.5,.235,-.19)
    for(const a of [u,v]){
      const top=point(a,.233,-.044)
      if(k>=2){
        const mid=point(mix(a,(u+v)*.5,.54),.253,-.116)
        g.paint(top,mid,.006,rope)
        g.paint(mid,bottom,.006,rope)
        if(k===3)g.gem(mid,.011,d.brass)
      }else g.paint(top,bottom,.006,d.gold)
    }
    if(k>=2){
      g.gem(point(u,.234,-.031),.009,d.gold)
      g.gem(point(u,.233,-.213),.008,d.gold)
      g.paint(point(u,.19,.002),point(v,.19,.002),.004,ochre)
    }
  }
  if(k>1){
    const seal=(x,y,z)=>add(add(add(center,dir,.002+z*.0015),edge,x*.104),front,-y*.105)
    mon(g,d,seal,d.lacquer,k===3&&d.accent)
    if(k===3)for(let j=0;j<24;j++){
      const a=j*tau/24
      g.paint(point(a,.114,.002),point(a,.173,.002),.003,j%3?rope:d.lacquer)
      g.paint(point(a+.042,.154,.002),point(a+.094,.161,.002),.003,ochre)
    }
  }
  for(const arm of p.arms){
    const {s,grip,tool}=arm
    const start=p.B(.121*s,.049,1.341),lug=point(.486*PI*s,.238,-.105)
    const cord=p.B(.22*s,.221,1.183)
    for(const [a,b] of [[start,cord],[cord,lug]]){
      g.paint(a,b,.022,d.belt)
      if(k)g.paint(a,b,.009,d.brass)
    }
    if(k>1){
      g.gem(lug,.029,d.gold)
      tassel(g,p,d,k,lug,.175,d.accent,s)
    }
    const cap=add(tool.tip,dir,.013)
    const butt=add(grip,tool.dir,-.084)
    if(k<2)g.paint(butt,cap,.013,d.pearl)
    else{
      g.rod(butt,cap,.012,d.pearl,.011,k===3?8:6)
      g.rod(butt,blend(grip,cap,.21),.0145,d.lacquer,.014,6,false)
      g.rod(blend(grip,cap,.204),blend(grip,cap,.285),.0145,d.gold,.0133,6,false)
      g.ellipsoid(cap,scale(edge,.013),scale(front,.013),scale(dir,.013),d.pearl,8,4)
      if(k===3){
        g.gem(butt,.015,d.brass)
        g.rod(blend(grip,cap,.793),blend(grip,cap,.904),.0125,d.coat,.0124,6,false)
      }
    }
    const impact=1-smooth(tool.h/.22)
    if(impact>.004)lights.push([cap,.181,d.lit,.57*impact])
  }
}

function flute(g,p,d,k,lights){
  const {mouth,dir,front,up}=p.prop
  const F=(x,y=0,z=0)=>add(add(add(mouth,dir,x),front,y),up,z)
  if(k<2)g.paint(F(-.101),F(.481),.017,ebony)
  else g.rod(F(-.101),F(.481),.016,d.lacquer,.015,k===3?10:7)
  for(const x of [-.091,.053,.204,.226,.407,.464]){
    if(k<2)g.paint(F(x-.012),F(x+.012),.019,d.gold)
    else{
      g.rod(F(x-.012),F(x+.012),.0174,d.accent,.0174,7,false)
      for(const s of sides)g.rod(F(x+.009*s),F(x+.014*s),.0181,d.gold,.0181,7,false)
    }
  }
  for(const a of p.arms){
    const {center,lifts}=a.tool
    if(k<2){g.paint(a.grip,center,.032,d.skin);continue}
    for(let i=0;i<3;i++){
      const hole=add(center,dir,.034*(i-1))
      const lift=lifts[i]
      g.gem(add(hole,up,.014),.006,ebony)
      if(k===3){
        const joint=(x,y,z,t,r)=>{
          const pos=add(add(add(hole,dir,x),front,a.s*y),up,z)
          return [pos,scale(dir,r),axis(front,up,a.s*r*cos(t),r*sin(t))]
        }
        g.shell([joint(-.009*(i-1),.028,-.024,-.21,.011),
          joint(0,.037,.009,.023,.01),joint(0,.029,.032+.64*lift,.68,.01),
          joint(0,.013,.035+.772*lift,1.61,.0098),joint(0,.002,.029+lift,2.56,.0094),
          joint(0,0,.017+lift,PI,.004)],d.skin,6)
      }else{
        const base=add(a.grip,dir,.025*(i-1))
        const palm=add(add(hole,front,a.s*.037),up,.009)
        const bend=add(add(hole,front,a.s*.018),up,.036+.6*lift)
        const tip=add(hole,up,.02+lift)
        for(const [l,r] of [[base,palm],[palm,bend],[bend,tip]])g.paint(l,r,.011,d.skin)
      }
    }
    if(k===3){
      g.rod(a.grip,add(center,up,-.019),.014,d.skin,.011,5,false)
      g.paint(F(.481),F(.485),.009,d.gold)
    }
  }
  const tuft=F(.452)
  tassel(g,p,d,k,tuft,.209,d.accent)
  if(k>1){
    tassel(g,p,d,k,F(.434),.158,d.gold,1.45)
    const tip=F(.449,.006,-.058)
    const charm=(x,z,u)=>add(add(add(tip,dir,x*.028),up,z*.028),front,.013+.002*u)
    g.paint(F(.449),tip,.004,d.gold)
    g.ellipsoid(tip,scale(dir,.035),scale(up,.035),scale(front,.012),d.lacquer,8,4)
    if(k===3)mon(g,d,charm,d.pale,d.lacquer)
  }
  lights.push([tuft,.109,d.lit,.41])
}

// A raised bell and turned lip make each cymbal readable in profile, even
// as it rotates in to meet the other one on the odd beats.
function cymbals(g,p,d,k,lights){
  for(const {s,grip,tool} of p.arms){
    const {center,dir,up,edge,open}=tool
    const point=(a,r,h)=>add(add(center,dir,h),wheel(up,edge,a,r))
    const n=[7,10,16,24][k]
    const rings=k>=2?[[0,.152],[.008,.151,d.gold],[.012,.14,d.lacquer],[.017,.13,d.gold],
      [.021,.106,rope],[.028,.063,d.brass],[.05,.049,d.gold],[.069,.028,ochre],[.071,.013,d.gold]]:
      [[0,.152],[.013,.141,d.gold],[.032,.058,rope],[.071,.024,d.lacquer]]
    g.shell(rings.map(([z,r])=>ring(add(center,dir,z),up,edge,r)),
      (j,i)=>scale(rings[j+1][2],.91+.23*sin(2*tau*i/n+p.b*.47+s)),n,false)
    const star=add(center,dir,.034)
    for(let i=0;i<n;i++){
      const a=tau*i/n,b=tau*(i+1)/n
      g.tri(point(a,.152,0),point(b,.152,0),star,i%2?ochre:d.brass)
      if(k>=2){
        g.paint(point(a,.118,.003),point(b,.118,.003),.0043,d.lacquer)
        g.paint(point(a,.062,.017),point(b,.062,.017),.0026,d.pearl)
      }
      if(k===3){
        g.paint(point(a,.138,.016),point(b,.138,.016),.002,rope)
        if(i%2)g.paint(point(a,.074,.029),point(a,.123,.022),.002,d.gold)
        if(i%4===0)g.quad(point(a,.108,.004),point(a+.162,.094,.009),point(a,.069,.016),
          point(a-.162,.094,.009),d.lacquer)
      }
    }
    g.paint(star,grip,.017,d.lacquer)
    const knot=add(grip,dir,.046)
    g.gem(knot,.025,d.accent)
    tassel(g,p,d,k,knot,.21,d.accent,s)
    const hit=1-smooth(open/.264)
    if(hit>0)lights.push([point(s*.74,.15,.007),.211,d.lit,.64*hit])
  }
}

// Crease every other rib into the paper. The gold arc, printed mon and
// openwork at the hinge all fold on the very same ribs as the outer edge.
function fan(g,p,d,k,lights){
  for(const {s,grip,tool} of p.arms){
    const {dir,edge,open}=tool
    const pivot=add(grip,dir,.042),v=cross(dir,edge)
    const n=[4,8,12,20][k]
    const point=(u,r,z=0)=>add(add(pivot,wheel(edge,dir,(u/n-.5)*open*2.24,r)),
      v,z+.014*open*(r/.302)*(1-cos(PI*u))*.5)
    const n1=add(grip,dir,-.043)
    g.paint(n1,pivot,.015,ebony)
    for(let i=0;i<n;i++){
      const a=point(i,.319),b=point(i+1,.319)
      const color=i%2?d.coat:scale(d.coat,1.37)
      if(!k){g.tri(pivot,a,b,color);continue}
      const r0=k===1?.102:.124
      const cut=[r0,.191,.252,.289,.308,.319]
      if(k===1)g.quad(point(i,r0),point(i+1,r0),b,a,color)
      else for(let j=1;j<cut.length;j++){
        const y=cut[j-1],z=cut[j]
        const tint=[null,d.shade,color,i%2?d.gold:d.pale,d.accent,d.brass][j]
        g.quad(point(i,y),point(i+1,y),point(i+1,z),point(i,z),tint)
      }
      g.paint(a,b,.005,d.gold)
      g.paint(pivot,point(i,k===1?.149:.194),.0039,d.brass)
      if(k>1){
        g.paint(point(i,.184),point(i,.29),.0021,d.pearl)
        g.tri(point(i,.254,.002),point(i+.47,.217,.009),point(i+1,.254,.002),d.gold)
      }
    }
    if(k>1)for(const face of sides){
      const seal=(x,y,t)=>point(n*(.5+.119*x),.176+.043*y,face*(.012+.004*t))
      mon(g,d,seal,d.pale,k===3&&d.lacquer)
      if(k===3)for(const step of [.154,.846]){
        const mark=(x,y,t)=>point(n*(step+.075*x),.169+.028*y,face*(.011+.003*t))
        mon(g,d,mark,d.accent)
      }
    }
    for(const u of [0,n])g.paint(pivot,point(u,.319),.0065,ebony)
    if(k)g.gem(pivot,.017,d.gold)
    tassel(g,p,d,k,n1,.127,d.accent,s)
    if(open>.62)lights.push([point(n*.5,.254),.162,d.lit,.212*open])
  }
}

function staff(g,p,d,k){
  const {center,dir}=p.prop
  const at=z=>add(center,dir,z)
  const top=p.role==='pearl'?.89:.706
  if(k<2)g.paint(at(-.644),at(top),.018,ochre)
  else g.rod(at(-.644),at(top),.016,d.lacquer,.0155,k===3?9:6)
  for(const z of [-.613,-.299,.292,.587]){
    const a=at(z-.041),b=at(z+.041)
    if(k<2)g.paint(a,b,.024,d.gold)
    else{
      g.rod(a,b,.022,d.coat,.022,6,false)
      g.rod(a,at(z-.021),.023,d.gold,.023,6,false)
      g.rod(b,at(z+.021),.023,d.gold,.023,6,false)
    }
  }
  g.gem(at(-.647),.029,d.brass)
}

// Gold tape crisscrosses the embroidered pearl in the partner lion’s colours.
function pearl(g,p,d,k,lights){
  staff(g,p,d,k)
  const {tip,dir,edge,front}=p.prop
  const spin=(p.t*1.84+.62*sin(p.b*PI)*p.combo)*p.live
  const x=wheel(front,edge,spin,1),y=cross(dir,x)
  const n=[6,9,13,24][k]
  const q=[3,5,8,13][k]
  const r=.185
  const stripe=u=>u%4<2?d.coat:d.id==='ivory'?d.belt:ochre
  const layers=[]
  for(let j=0;j<=q;j++){
    const t=PI*j/q
    layers.push(ring(add(tip,dir,r*cos(t)),x,y,max(.003,r*sin(t))))
  }
  g.shell(layers,(j,i)=>stripe(Math.floor(i*12/n)+Math.round(.7*sin(j))),n)
  const R=(a,u)=>add(add(tip,dir,.188*cos(u)),wheel(x,y,a,.188*sin(u)))
  for(let j=0;j<(k===0?2:6);j++){
    const a=j*tau/6
    for(let i=0;i<q;i++){
      const u=PI*i/q,v=PI*(i+1)/q
      g.paint(R(a,u),R(a,v),k===3?.007:.009,d.gold)
      if(k===3){
        g.paint(R(a+.32*sin(u*4),u),R(a+.32*sin(v*4),v),.003,rope)
        g.paint(R(a-.32*sin(u*4),u),R(a-.32*sin(v*4),v),.003,d.pearl)
      }
    }
    if(k>=2)g.gem(R(a,PI*.5),.019,d.pearl)
  }
  if(k>0){
    let first=R(0,PI*.5)
    for(let i=1;i<=n;i++){
      const next=R(tau*i/n,PI*.5)
      g.paint(first,next,.009,d.gold)
      first=next
    }
  }
  g.gem(add(tip,dir,.19),.035,d.gold)
  // Two silk tails pick up angular speed as the jewel swings round.
  for(const s of sides){
    const n=[3,5,8,14][k]
    const strip=(u,v)=>add(add(add(tip,dir,-.167-.408*u),edge,
      s*(.102+u*.139+.047*sin(u*7-p.t*6)*p.live+v*(.033-.014*u))),front,
      -.257*u*(p.walk+.32)+.084*u*cos(7.37*u-p.t*6)*p.live)
    for(let j=1;j<=n;j++){
      const a=(j-1)/n,b=j/n
      g.quad(strip(a,-1),strip(a,1),strip(b,1),strip(b,-1),s>0?d.coat:d.accent)
      if(k>=2)g.paint(strip(a,1),strip(b,1),.004,d.gold)
    }
  }
  lights.push([tip,.395,d.lit,.315+.22*p.answer])
}

function pennants(g,p,d,k,F){
  const n=[3,4,6,10][k]
  const l=F(-.344,0,1.067),r=F(.344,0,1.067)
  if(k<2)g.paint(l,r,.014,ebony)
  else g.rod(l,r,.014,ebony,.014,6)
  for(const s of sides){
    const top=F(s*.331,0,1.067)
    if(k)g.gem(top,.029,d.brass)
    const strip=(u,v,t=0)=>{
      const wind=.044*sin(p.t*4.76-u*5+s)*u*p.live
      return F(s*(.279+.057*v+.042*u+wind),-.271*u*p.walk+wind+t,1.049-.651*u-.016*v*u)
    }
    for(let i=1;i<=n;i++){
      const a=(i-1)/n,b=i/n
      const color=i===n?d.shade:i===n-1?d.gold:i<3?d.lacquer:d.coat
      g.quad(strip(a,-1),strip(a,1),strip(b,1),strip(b,-1),color)
      if(k>=2)for(const side of sides)g.paint(strip(a,side),strip(b,side),.0034,d.gold)
    }
    if(k>=1)for(let i=0;i<(k===1?1:3);i++){
      const u=.153+.174*i
      for(const t of [-.01,.01])
        g.quad(strip(u-.063,0,t),strip(u,-.65,t),strip(u+.063,0,t),strip(u,.65,t),
          d.id==='ivory'&&i?d.shade:d.pearl)
    }
    if(k>=2)tassel(g,p,d,k,strip(1,0),.128,d.accent,s)
  }
}

function lantern(g,p,d,k,lights){
  staff(g,p,d,k)
  const {center,dir,edge,front}=p.prop
  const F=(x,y,z)=>add(add(add(center,edge,x),front,y),dir,z)
  const color=d.lamp
  const rows=k<2?[[.508,.095],[.549,.112,ebony],[.626,.179,color],
    [.929,.179,color],[1.02,.119,color],[1.044,.116,ebony]]:
    [[.493,.056],[.508,.12,d.gold],[.549,.126,ebony],[.569,.148,d.gold],
      [.618,.18,color],[.689,.19,color],[.861,.19,color],[.933,.18,color],
      [.984,.147,color],[1.004,.129,d.gold],[1.044,.126,ebony],[1.058,.114,d.gold]]
  const n=[6,9,15,24][k]
  g.shell(rows.map(([z,r])=>ring(F(0,0,z),edge,front,r)),
    (i,j)=>scale(rows[i+1][2],.93+.137*cos(tau*j/n)),n)
  const rim=(u,z,r)=>F(r*sin(u),r*cos(u),z)
  if(k>=2){
    for(const z of k===2?[.627,.932]:[.604,.626,.651,.666,.886,.902,.926,.948]){
      const r=.193-.69*max(abs(z-.777)-.118,0)
      for(let i=0;i<n;i++)
        g.paint(rim(tau*i/n,z,r),rim(tau*(i+1)/n,z,r),.0036,d.shade)
    }
  }
  for(const side of [0,PI]){
    const seal=(x,y,h)=>rim(side+x*.613,.777+.101*y,.203+h*.005)
    mon(g,d,seal,d.shade,k>=2&&d.lamp)
  }
  g.paint(F(0,0,1.037),p.prop.tip,.018,d.brass)
  g.gem(p.prop.tip,.04,d.gold)
  pennants(g,p,d,k,F)
  lights.push([F(0,0,.762),.525,d.lit,.414+.128*p.answer])
}

const tools={drum,flute,cymbal:cymbals,fan,lantern,pearl}
// A tap is answered on each instrument. Small echoes stay close to the
// prop and never use timers, so a paused portrait keeps its exact beat.
function accents(g,P,p,d,k){
  const intensity=max(.65*p.stop,p.answer)*p.live
  if(k<2||intensity<.004)return
  if(p.role==='drum'){
    const u=(p.b*(p.combo>.5?2:1))%1
    if(u>=.62)return
    const alpha=intensity*(1-u/.62)
    const {center,edge,front,dir}=p.prop
    const F=t=>P(...add(add(center,dir,.008+.106*u),wheel(edge,front,t,.055+.314*u)))
    let last=F(0)
    for(let j=1;j<=18;j++){
      const next=F(tau*j/18)
      g.line(last,next,.006,d.gold,alpha)
      last=next
    }
  }else if(p.role==='cymbal'){
    const {center,edge,up,open}=p.arms[0].tool
    if(open>.35)return
    const h=(1-open/.35)*intensity
    for(let j=0;j<8;j++){
      const a=j*tau/8
      const q=P(...add(center,wheel(edge,up,a,.189+.115*open)))
      star(g,q,.047*h,d.gold,h,a)
    }
  }else if(p.role==='flute'){
    const {R,U}=g.view
    const origin=add(p.prop.mouth,p.prop.dir,.481)
    for(let i=0;i<3;i++){
      const u=(p.b*.38+i/3)%1
      const f=intensity*sin(PI*u)**2*(i===2?p.combo:1)
      const q=P(...add(origin,[.17*sin(PI*u),-.122*u,.54*u]))
      const tip=add(add(q,R,.029),U,.11)
      g.disk(q,scale(R,.034),scale(U,.021),d.lit,f)
      g.line(add(q,R,.023),tip,.0051,d.gold,f)
      g.line(tip,add(add(tip,R,.042),U,-.028),.011,d.lit,f)
    }
  }
}

function answerStars(g,P,p,d,k){
  if(!k||p.answer<.01)return
  const amount=p.answer*(.62+.38*p.live)
  const count=(k===1?2:5)+(p.combo>.01?3:0)
  const side=p.side
  for(let i=0;i<count;i++){
    const t=(p.t*.84+i*.263+p.index*.294)%1
    const pulse=sin(PI*t)**2*amount*(i>=(k===1?2:5)?p.combo:1)
    const a=p.b*.44+i*2.39
    const pos=P(side*(.372+.126*sin(a)+.104*t),.244*cos(a),1.033+.927*t)
    const tint=i%3?d.gold:d.lit
    star(g,pos,.049*pulse,tint,.869,a)
    if(k>=2)g.glow(pos,.132,tint,pulse*.29)
  }
}

export function drawMarcher(gfx,a){
  const mirror=gfx.view.mirror
  const k=mirror?0:min(a.tier,a.far?1:a.light?2:3)
  const p=marcherPose(a,gfx.city),d=livery(a),g=geometry(gfx,a,k<3),lights=[]
  costume(g,p,d,k)
  tools[a.role](g,p,d,k,lights)
  for(const arm of p.arms)hand(g,p,d,k,arm)
  gfx.flush(0)
  if(mirror)return
  const P=space(a)
  if(k){
    gfx.disk(P(0,0,.009),P.dir(.276),P.dir(0,.254),[.003,.004,.014],.46)
    if(k>1)for(const f of p.feet)gfx.disk(P(f.ankle[0],f.ankle[1]+.033,f.floor+.008),
      P.dir(.089),P.dir(0,.163),[.003,.001,.009],.74-4.1*f.rise)
    gfx.flush(1)
  }
  for(const [o,r,c,v] of lights)gfx.glow(g.world(o),r,c,v*(.62+.38*p.live))
  accents(gfx,P,p,d,k)
  answerStars(gfx,P,p,d,k)
  gfx.flush(2)
}
