// A hollow, painted head with an articulated jaw. Its local -Y axis points
// along the muzzle; ears, antlers and the trailing mane follow its roll.
import {PI,add,unit,blend} from '../sim.js'
import {at,axis,scale,cross} from './choreo.js'
import {ribbon} from './costume.js'
import {black,ink,wine,ruby,red,coral,amber,gold,yellow,straw,brass,milk,teal,jade,mint,
  ice,sides,ring,globe,strand,curve,leaf} from './dragon-ink.js'
const {sin,cos,max,min,abs}=Math

function eye(g,p,s){
  const h=p.head
  const n=unit(add(axis(h.x,h.y,.661*s,-.818),h.z,.153))
  const x=unit(cross(h.z,n)),z=cross(n,x)
  const o=at(h,s*.493,-.608,.314)
  const pt=(u,v,d)=>add(add(o,n,d),axis(x,z,u,v))
  const row=(d,w,l=w)=>ring(pt(0,0,d),x,z,w,l)
  const count=g.full?20:g.mid?12:7
  if(!g.mid){
    g.shell([row(-.116,.296),row(.124,.304),row(.169,.269),
      row(.183,.175),row(.211,.15)],j=>[ruby,gold,milk,ink][j],count)
    g.gem(pt(-.039,.046,.221),.044,milk)
    return
  }
  const rim=[red,brass,gold,teal,jade,ink,red]
  g.shell([row(-.192,.27),row(.021,.341,.303),row(.071,.337,.297),
    row(.117,.312,.267),row(.141,.284,.246),row(.159,.255,.217),
    row(.172,.239,.204),row(.169,.16,.123)],j=>rim[j],count)
  const blink=max(.031,p.blink)
  g.shell([row(.171,.236,.207*blink),row(.194,.211,.186*blink),row(.217,.133,.111*blink)],milk,count)
  const iris=.025*sin(p.t*2.79)-s*.038
  const pupil=(d,w,l)=>ring(pt(iris,.016,d),x,z,w,l*blink)
  g.shell([pupil(.204,.159,.172),pupil(.222,.144,.168),pupil(.234,.113,.149),
    pupil(.247,.079,.127),pupil(.258,.056,.105)],(j,i,n)=>j===0?ink:j===1?i>n/2?amber:brass:
    j===2?gold:black,count)
  if(blink>.32){
    g.gem(pt(iris-.038,.079*blink,.261),.038*blink,ice)
    if(g.full)g.gem(pt(iris+.037,-.054*blink,.261),.018*blink,milk)
  }
  // The upper border curls into a long, swept-back flame.
  const brow=(u,v)=>{
    const a=PI*u
    return pt(s*(u*.739-.228),.171+.108*sin(a)+.236*u**4+v,.194-.232*u*u)
  }
  ribbon(g,brow,-.013,.061,gold,10)
  ribbon(g,brow,.061,.104,red,10)
  if(g.full){
    leaf(g,brow(.413,.047),brow(.619,.39),brow(.826,.039),brow(1.15,.167),z,.131,red,amber,7)
    for(let i=0;i<5;i++){
      const a=PI*(1.053+.183*i)
      g.gem(pt(.298*cos(a),.259*sin(a),.131),.026,i%2?yellow:gold)
    }
  }
}

function antler(g,p,s){
  const h=p.head
  const pt=(x,y,z)=>at(h,s*x,y,z)
  const stem=u=>curve(pt(.404,.136,.468),pt(.496,.211,1.199),
    pt(1.021,1.083,1.139),pt(1.204,1.461,2.038),u)
  const ivory=(j,i)=>i%3===0?straw:j<2?brass:gold
  strand(g,stem,u=>.166-.146*u,ivory,g.full?11:g.mid?7:4,g.mid?8:5)
  const tips=[
    [stem(.383),pt(.696,.316,1.059),pt(.731,.378,1.608),pt(.923,.089,1.873)],
    [stem(.634),pt(.748,1.003,1.336),pt(.837,1.215,1.794),pt(.621,1.537,2.136)],
    [stem(.842),pt(1.17,1.148,1.409),pt(1.384,1.459,1.822),pt(1.593,1.293,1.864)]
  ]
  for(let i=0;i<(g.mid?3:1);i++){
    const pts=tips[i]
    strand(g,t=>curve(...pts,t),t=>(.096-.021*i)*(1-.919*t),
      j=>j<2?gold:yellow,g.full?6:g.mid?4:3,g.mid?6:4)
  }
  if(g.mid){
    g.rod(stem(.071),stem(.198),.161,teal,.144,10)
    g.rod(stem(.111),stem(.163),.169,gold,.159,10)
    if(g.full)for(const v of [.293,.614,.848]){
      const r=.16-.119*v
      g.rod(stem(v),stem(v+.041),r,brass,r*.978,8,false)
    }
  }
}
function mane(g,p,s){
  const h=p.head
  const pt=(x,y,z)=>at(h,s*x,y,z)
  const beat=.13*p.beat
  const ear=pt(1.286,.769,.707+beat)
  const base=pt(.494,-.119,.249)
  const earAxis=unit(axis(h.x,h.z,s*.327,-1))
  leaf(g,base,pt(.972,-.116,.279),pt(.951,.349,.87),ear,earAxis,.284,ruby,gold,g.mid?6:3)
  if(g.mid)leaf(g,base,pt(.992,-.17,.306),pt(1.037,.238,.9),ear,earAxis,.151,teal,mint,5)
  const count=g.full?9:g.mid?6:3
  for(let i=0;i<count;i++){
    const u=i/(count-1)
    const a=.276+1.885*u
    const wave=p.amp*.183*sin(p.t*3.992+u*5.392+s)
    const r=.944+.264*sin(u*PI)+.082*(i%2)+beat
    const loc=(d,y,z=0)=>pt(sin(a)*d,y,cos(a)*d+z)
    const axisU=axis(h.x,h.z,s*cos(a),-sin(a))
    const root=loc(.497,-.181)
    const tip=loc(r,.926+.327*(i%2)+wave,.299+wave)
    const first=loc(r,-.074,.087),second=loc(r-.213,.567,-.119)
    leaf(g,root,first,second,tip,axisU,g.full?.221:.266,i%2?red:ruby,i%3?amber:gold,g.full?6:g.mid?4:3)
    if(g.full){
      const t=loc(r+.145,.669+wave,.121+wave)
      leaf(g,loc(.594,-.369),loc(.979,-.094),loc(.931,.371,-.125),t,
        axisU,.103,i%2?gold:teal,i%2?milk:mint,5)
    }
  }
}
function muzzle(g,p){
  const h=p.head,n=g.full?18:g.mid?12:7
  const row=(y,z,w,d)=>ring(at(h,0,y,z),h.x,h.z,w,-d)
  g.shell([row(-1.612,.053,.256,.129),row(-1.502,.067,.432,.211),
    row(-1.262,.091,.446,.225),row(-.873,.101,.401,.258),
    row(-.599,.057,.519,.401),row(-.391,.036,.56,.514)],
    (j,i,count)=>i<count/2?j===0?gold:straw:j<2?red:ruby,n)
  for(const s of sides){
    const point=(x,y,z)=>at(h,s*x,y,z)
    const pad=point(.241,-1.457,.157)
    globe(g,pad,scale(h.x,.244),scale(h.y,.211),scale(h.z,.167),
      jade,g.full?12:g.mid?8:5,g.mid?5:3)
    const norm=unit(add(axis(h.x,h.y,.26*s,-1),h.z,.679))
    const x=unit(cross(h.z,norm)),z=cross(norm,x)
    const lid=(d,w,k)=>ring(add(pad,norm,d),x,z,w,k)
    g.shell([lid(.177,.139,.088),lid(.21,.126,.073),lid(.213,.107,.057),lid(.201,.074,.038)],
      j=>[teal,gold,ink][j],g.full?13:7)
    if(!g.mid)continue
    const curl=(u,v)=>{
      const a=PI*1.837*u-.813
      const r=.213*(1-.81*u)+v
      return point(.582+.082*cos(a),-.717+r*cos(a),-.066+r*sin(a))
    }
    ribbon(g,curl,-.027,.027,gold,18)
    for(let j=0;j<3;j++){
      const v=j/2
      leaf(g,point(.334,-1.319,-.052),point(.501,-1.161,-.191+.19*v),
        point(.513,-.834,-.037+.14*v),point(.716,-.473,.059+.151*v),
        h.z,.089,j%2?gold:milk,amber,g.full?6:4)
    }
  }
  // Chased gold along the bridge and a raised jade jewel on the forehead.
  if(g.mid)for(let i=0;i<5;i++){
    const Y=-1.263+.17*i
    const z=.316+.031*i+.042*max(0,i-2)
    const mark=(x,d)=>at(h,x,Y+d,z-.131*abs(x))
    g.quad(mark(-.166,0),mark(0,-.111),mark(.166,0),mark(0,.119),i%2?amber:gold)
  }
  g.gem(at(h,0,-.422,.621),.19,gold)
  g.gem(at(h,0,-.499,.71),.133,mint)
}

function jaw(g,p){
  const h=p.head
  const opening=.116+p.jaw*.311
  const pivot=at(h,0,-.371,-.112)
  const back=axis(h.y,h.z,cos(opening),sin(opening)),up=cross(h.x,back)
  const pt=(x,d,z)=>add(add(pivot,h.x,x),axis(back,up,-d,z))
  const row=(d,z,w,r)=>ring(pt(0,d,z),h.x,up,w,-r)
  const n=g.full?16:g.mid?10:6
  g.shell([row(1.213,-.092,.175,.099),row(1.093,-.098,.374,.148),
    row(.847,-.103,.423,.137),row(.469,-.112,.405,.163),row(0,-.097,.473,.19)],
    (j,i,m)=>i>=m/2?wine:j===0?gold:ruby,n)
  for(const s of sides){
    const upper=u=>at(h,s*(.324+.023*sin(u*PI)),-.368-1.056*u,-.094)
    const lower=u=>pt(.318*s,u*1.116,.013)
    ribbon(g,(u,v)=>blend(upper(u),lower(u),v),-.183,1.31,ink,g.mid?9:4)
    if(!g.mid)continue
    strand(g,u=>pt(.389*s*sin(PI*(.174+.646*u)),u*1.161,-.047),
      ()=>.037,gold,8,5)
    for(let i=0;i<4;i++){
      const u=.241+.195*i
      const root=add(upper(u),h.x,s*.062),length=i===3?.274:.126
      g.rod(root,add(root,axis(h.y,h.z,.066,-length)),.063,milk,.007,6)
      const tooth=add(lower(u),h.x,s*.021)
      g.rod(tooth,add(tooth,up,i===0?.166:.099),.048,milk,.006,5)
    }
    const root=pt(.281*s,1.103,-.003)
    const spike=u=>curve(root,pt(.414*s,1.142,.163),pt(.423*s,1.228,.159),
      pt(.379*s,1.294,.349),u)
    strand(g,spike,u=>.067*(1-.936*u),milk,g.full?6:4,5)
  }
  g.quad(at(h,-.333,-1.421,-.098),at(h,.333,-1.421,-.098),
    pt(.331,1.118,0),pt(-.331,1.118,0),wine)
  if(g.mid){
    globe(g,pt(0,.961,.04),scale(h.x,.266),scale(back,.25),scale(up,.051),coral,10,4)
    for(const s of sides){
      const root=at(h,s*.177,-1.511,-.043)
      g.rod(root,add(root,axis(h.y,h.z,.049,-.167)),.056,milk,.016,6)
    }
  }
  const count=g.full?9:g.mid?5:3
  for(let i=0;i<count;i++){
    const v=2*i/(count-1)-1,a=abs(v)
    const wind=p.amp*.184*sin(4.291*p.t+v)
    const start=pt(.313*v,1.017-.162*a,-.208)
    const tip=add(start,axis(back,up,.769+.149*wind,-1.092+.482*a))
    leaf(g,start,add(start,back,-.244),add(start,up,-.664),
      add(tip,h.x,.201*v+wind),h.x,g.full?.093:.139,i%2?straw:milk,i%2?yellow:milk,g.mid?5:3)
  }
}


function whiskers(g,p,s){
  const h=p.head
  const wind=p.amp*sin(p.t*3.276+s)
  const pt=(x,y,z)=>at(h,s*x,y,z)
  const root=pt(.334,-1.501,.091)
  const hook=pt(1.68,-.531,.115+.261*wind)
  const silk=u=>curve(root,pt(1.126,-1.926,.303),add(hook,h.z,-.716),hook,u)
  strand(g,silk,u=>.047-.021*u,(j,i)=>i%3===1?yellow:gold,g.full?17:g.mid?10:5,g.mid?6:4)
  g.gem(root,.079,gold)
  if(!g.mid)return
  const center=add(hook,h.x,-.306*s)
  const spiral=u=>{
    const a=PI*1.726*u,r=.306*(1-.781*u)
    return add(center,axis(h.x,h.z,s*r*cos(a),r*sin(a)))
  }
  strand(g,spiral,u=>.031-.022*u,yellow,g.full?17:10,5)
  g.gem(spiral(1),.037,gold)
  // Split ribbons trail down the actual neck instead of rotating rigidly
  // with the head. Both gilt edges follow the same twisting cloth.
  const color=s>0?jade:coral
  const strip=(u,v)=>{
    const index=u*8
    const k=Math.floor(index),w=index-k
    const point=f=>at(f,s*(1.023+.462*sin(PI*u)+v*cos(7*u)),
      .152*u,-.242+v*sin(7*u)+u*(.736*sin(u*6.89-3.91*p.t+s)*p.amp-.289))
    const body=blend(point(p.spine[k]),point(p.spine[k+1]),w)
    return blend(pt(.621+v,-.198,-.093),body,min(1,u*3.7))
  }
  const n=g.full?20:10
  ribbon(g,strip,-.087,.087,color,n)
  ribbon(g,strip,.086,.103,gold,n)
  if(g.full)ribbon(g,strip,-.096,-.081,gold,n)
}

export function dragonHead(g,p){
  const h=p.head
  const row=(y,z,w,d)=>ring(at(h,0,y,z),h.x,h.z,w,-d)
  const n=g.full?22:g.mid?13:8
  g.shell([row(-.871,.112,.361,.268),row(-.684,.107,.588,.414),
    row(-.424,.024,.776,.642),row(-.097,.031,.878,.734),
    row(.267,.047,.851,.742),row(.574,.083,.723,.619),
    row(.858,.048,.546,.474)],(j,i,m)=>i<m/2?j<2?straw:wine:j===3?coral:red,n)
  for(const s of sides){
    mane(g,p,s)
    antler(g,p,s)
    eye(g,p,s)
    whiskers(g,p,s)
  }
  jaw(g,p)
  muzzle(g,p)
  const tuft=(y,z)=>at(h,0,y,z)
  leaf(g,tuft(-.393,.46),tuft(-.319,1.017),tuft(.679,.869),
    tuft(.891,1.27),h.y,.421,red,gold,g.full?8:4)
}
