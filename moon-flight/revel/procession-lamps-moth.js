// The upper and lower pairs are separate hinged panels. The scalloped
// hem, enamel eyespots and swallow tails follow the same moving hinge.
import {blend,PI} from '../sim.js'
import {times} from '../ornaments.js'
import {gold,edge,sun,ice,milk,ink,rose,silk,jewel,stitch,embroidery,seal} from './procession-lamps-paper.js'

const {cos,sin}=Math
const plum=[.108,.017,.279],iris=[.697,.165,1.937]
export const violet=[1.27,.395,2.719],mist=[2.117,.924,2.535]
const dusk=[.19,.033,.681],blue=[.142,.653,2.606],peach=[2.386,.54,.909]
const fore=[
  [.043,.154],[.142,.381],[.323,.549],[.53,.674],[.747,.751],[.911,.792],
  [.991,.718],[.965,.593],[.886,.521],[.936,.442],[.88,.377],[.772,.352],
  [.824,.275],[.77,.199],[.636,.16],[.63,.093],[.476,.011],[.232,-.049],[.056,-.055]
]
const aft=[
  [.054,.067],[.262,.094],[.445,.046],[.601,.018],[.723,-.079],[.772,-.173],
  [.711,-.27],[.62,-.313],[.658,-.395],[.543,-.439],[.45,-.411],[.381,-.345],
  [.316,-.404],[.212,-.337],[.152,-.242],[.084,-.179],[.04,-.081]
]
const foreSimple=fore.filter((_,i)=>i%2===0||i===5)
const aftSimple=aft.filter((_,i)=>i%2===0)

function eye(g,F,k,upper){
  const [x,z,r]=upper?[.634,.457,.145]:[.434,-.19,.113]
  const n=[6,8,12,18][k]
  if(!k){
    embroidery(g,(x,z)=>F(x,z,.018),x,z,r*.69,r*.69,ice,n)
    return
  }
  for(const h of [-1,1]){
    const P=d=>(x,z)=>F(x,z,h*d)
    embroidery(g,P(.014),x,z,r,r*.878,upper?gold:mist,n)
    embroidery(g,P(.017),x,z,r*.906,r*.767,plum,n)
    embroidery(g,P(.02),x,z,r*.661,r*.599,upper?ice:peach,n)
    if(k>1){
      embroidery(g,P(.024),x,z,r*.435,r*.417,upper?blue:dusk,n)
      seal(g,P(.028),x,z,r*.422,milk)
      if(k===3)embroidery(g,P(.031),x+r*.36,z+r*.358,.011,.011,milk,7)
    }
  }
}

function panel(g,q,F,k,upper){
  const rim=upper?(k<2?foreSimple:fore):(k<2?aftSimple:aft)
  const [cx,cz]=upper?[.386,.276]:[.383,-.145]
  const center=F(cx,cz,0),n=rim.length
  let end
  for(let i=0;i<=n;i++){
    const [x,z]=rim[i%n],p=s=>F(cx+(x-cx)*s,cz+(z-cz)*s,0)
    const row=k?[p(1),p(.863),p(.49)]:[p(1)]
    if(i){
      const shade=(i%2?.93:1.153)+.095*q.answer+.071*q.live*sin(q.b+z)
      const tone=times(upper?iris:blue,shade)
      if(k){
        g.quad(end[0],row[0],row[1],end[1],plum)
        if(k===1)g.quad(end[1],row[1],row[2],end[2],tone)
        else{
          // Cut the lighter petal into the silk itself so it never flickers
          // against the surface at an oblique viewing angle.
          const l=blend(end[1],row[1],.303),r=blend(end[1],row[1],.697)
          const tip=blend(end[2],row[2],.54)
          const bright=upper?i%2?mist:ice:i%2?peach:mist
          g.quad(end[1],l,tip,end[2],tone)
          g.tri(l,r,tip,bright)
          g.quad(r,row[1],row[2],tip,tone)
        }
        g.tri(end[2],row[2],center,times(upper?violet:iris,shade))
        g.line(row[0],end[0],.012*q.size,gold)
        if(k>1){
          g.line(row[1],end[1],.005*q.size,mist)
          g.line(row[1],center,.005*q.size,i%2?dusk:plum)
          if(i>2&&i<n-1){
            const ball=k===3?.016:.012
            jewel(g,(x,y,z)=>F(x,z,y),[cx+(x-cx)*.931,0,cz+(z-cz)*.931],ball,i%2?sun:ice)
          }
        }
      }else g.tri(end[0],row[0],center,tone)
    }
    end=row
  }
  eye(g,F,k,upper)
  if(k>1){
    const line=upper?[[.067,.116],[.273,.32],[.402,.428],[.679,.623],[.906,.748]]:
      [[.076,.002],[.256,-.056],[.533,-.085],[.733,-.155]]
    for(const s of [-1,1])stitch(g,line.map(([x,z])=>F(x,z,.009*s)),.0056*q.size,gold)
  }
}

function streamer(g,q,F,k,s){
  const {size,b,live,phase}=q
  const n=[2,4,8,12][k]
  let last
  for(let i=0;i<=n;i++){
    const t=i/n,w=.058-.05*t
    const x=.467+t*(.186+.121*live*cos(b*.5+s*.325-3.91*t))
    const y=.087*live*t*sin(phase-4.76*t),z=-.392-.225*t
    const ring=[F(x-w,z,y),F(x+w,z,y)]
    if(i){
      g.quad(last[0],ring[0],ring[1],last[1],i%2?violet:iris)
      g.line(last[0],ring[0],.007*size,gold)
      if(k>1)g.line(last[1],ring[1],.006*size,mist)
    }
    last=ring
  }
  if(k)jewel(g,(x,y,z)=>F(x,z,y),[.467+.186+.121*live*cos(b*.5+s*.325-3.91),
    .087*live*sin(phase-4.76),-.617],.024,ice)
}

function core(g,q,at,k){
  const {size,live,b,phase}=q
  const n=[6,8,14,18][k],m=[3,4,6,8][k]
  silk(g,at,[0,0,-.043],[.096,.105,.335],gold,n,m,k>1?.006*size:0)
  silk(g,at,[0,.024,.233],[.121,.118,.109],sun,n,m)
  for(const s of [-1,1]){
    const F=(x,z)=>at(x,.134,z)
    embroidery(g,F,s*.046,.239,.016,.022,ink,k>1?10:6)
    const antenna=[]
    for(let i=0;i<=n;i++){
      const t=i/n
      const x=s*(.044+.113*t+.058*t*sin(t*1.52*PI)+live*.023*t*t*cos(b))
      antenna.push(at(x,.058+.029*t,.292+.193*t+.053*t*sin(t*PI)))
    }
    stitch(g,antenna,.009*q.size,edge)
    if(k)jewel(g,at,[s*(.157+.058*sin(1.52*PI)+live*.023*cos(b)),.087,.485],.035,sun)
    if(k>1){
      const y=s*.092
      silk(g,at,[0,y,.043],[.072,.037,.125],ice,n,m)
      jewel(g,at,[0,s*.135,.042],.038,milk)
    }
  }
  if(k){
    const x=.066*live*sin(phase),y=.043*live*cos(b*.5)
    g.line(at(0,0,-.33),at(x,y,-.551),.009*size,plum)
    for(let i=0;i<3;i++)jewel(g,at,[x*i/3,y*i/3,-.345-i*.066],.028,i%2?rose:gold)
    jewel(g,at,[x,y,-.54],.051,ice)
  }
}

export function moth(g,q,at,k){
  const {live,b,stop,answer,festival}=q
  for(const s of [-1,1])for(const upper of [false,true]){
    const flap=sin(b-(upper?0:.392)-s*.079)
    const angle=.276+live*(.397+.092*stop+.147*answer)*flap-.074*festival-(upper?0:.47)
    const c=cos(angle),d=sin(angle),shift=upper?.02:-.02
    const F=(x,z,y=0)=>at(s*(c*x-d*y),d*x+c*y+shift+.095*z,z)
    panel(g,q,F,k,upper)
    if(!upper)streamer(g,q,F,k,s)
  }
  core(g,q,at,k)
}
