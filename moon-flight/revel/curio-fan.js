import {blend} from '../sim.js'
import {tau,star} from './stagecraft.js'
import {box,wood,scale,offset} from './pavilions.js'
import {ink,walnut,copper,gold,lemon,paper,milk,amber,scarlet,rouge,pink,rose,jade,lapis,royal,ice,mint,
  bead,up,front} from './curio-craft.js'
const {PI,sin,cos,max}=Math

// Lacquer lamp with a silk screen behind the crossed wooden bars.
function lanternStand(s){
  box(s,0,0,-.058,.246,.174,.128,ink)
  box(s,0,0,.069,.251,.18,.032,copper)
  box(s,0,0,.098,.191,.117,.461,[1.097,.403,.109])
  box(s,0,0,.548,.249,.165,.067,rouge)
  box(s,0,0,.615,.273,.183,.027,gold)
  for(const e of [-1,1]){
    for(const f of [-1,1])wood(s,[.204*e,.139*f,.101],[.204*e,.139*f,.552],.023,.018,walnut)
    wood(s,[0,.027,.641],[.146*e,.028,.804],.024,.018,ink)
    s.line([.146*e,.028,.804],[.188*e,.031,.882],.016,copper)
    s.line([.149*e,.028,.801],[.149*e,-.126,.801],.018,gold)
  }
  if(s.simple)return
  for(let j=0;j<4;j++){
    const p=(x,z)=>[(x-2)*.099,-.128,.113+.108*z]
    for(let k=0;k<4;k++)s.line(p(j,k+j%2),p(j+1,k+1-j%2),.005,walnut)
  }
  bead(s,[0,-.142,.326],.118,rouge,gold)
  star(s,[0,-.151,.326],.086,paper,1,PI/2,.597,5)
  star(s,[0,-.157,.326],.042,scarlet,1,-PI/2,.554,5)
  s.halo([0,-.174,.326],.324,lemon,.267+.092*cos(s.wind))
}
const paints=[
  [rose,rouge,scarlet,paper],
  [lapis,royal,scarlet,lemon],
  [paper,jade,lapis,mint]
]
function foldingScreen(s,hinge,f){
  const [silk,hills,edge,lustre]=paints[s.variation-1]
  const n=s.far?10:s.simple?18:32
  const angle=.637+.865*f+.026*sin(s.wind*1.25)
  const r=.456+.286*f
  const swing=.058*sin(s.wind*.9)+.069*f*cos(3*s.wind)
  const at=(u,h,d=0)=>{
    const a=(2*u-1)*angle+swing
    const fold=.022*h*cos(u*n*PI)*(.886-.456*f)
    return offset(hinge,r*h*sin(a),fold+.059*h-d,r*h*cos(a))
  }
  const z=u=>.471+.047*cos(20*u)
  const m=u=>max(z(u)+.024,.62+.123*sin(PI*u*4.14)+.066*cos(23*u))
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n
    const band=(l,h,col)=>{
      const lo=typeof l==='function'?l:()=>l,hi=typeof h==='function'?h:()=>h
      s.quad(at(a,lo(a)),at(b,lo(b)),at(b,hi(b)),at(a,hi(a)),scale(col,i%2?.706:1))
    }
    band(.351,z,edge)
    band(z,m,hills)
    band(m,.936,silk)
    band(.936,1,edge)
    if(s.far)continue
    s.line(at(a,.003),at(a,1),.004,copper)
    if(s.simple)continue
    for(const v of [.368,.926,.997])s.line(at(a,v,.004),at(b,v,.004),.004,gold)
    s.line(at(a,m(a),.005),at(b,m(b),.005),.005,lustre)
    if(i%2===0){
      s.line(at(a,.045,.008),at(a,.346,.009),.007,gold)
      const p=at((a+b)*.5,.861,.018)
      star(s,p,.011+f*.007,milk,1,PI/2,.57,5)
    }
  }
  if(!s.far){
    for(let i=0;i<10;i++){
      const p=u=>at(.805-.355*u,.774-.26*u+.021*sin(11*u),.031)
      s.line(p(i/10),p((i+1)/10),.008-.004*i/10,ink)
      if(i%2===1){
        const o=p(i/10),q=offset(o,.035,0,.036)
        s.line(o,q,.005,ink)
        star(s,q,.024+f*.016,lustre,1,i,.617,5)
        star(s,front(q,.006),.012,edge,1,i,.489,5)
      }
    }
    for(const u of [0,1])s.line(hinge,at(u,1.019,.015),.013,walnut)
    bead(s,front(hinge,.026),.057,ink,gold)
    star(s,front(hinge,.032),.046,gold,1,s.wind*.596,.541,6)
    const fringe=offset(hinge,.046*sin(s.wind),-.149,-.186)
    s.line(hinge,fringe,.007,scarlet)
    for(let j=-2;j<=2;j++)s.line(fringe,offset(fringe,.011*j,.001,-.068),.005,j?scarlet:gold)
  }
  return at
}

function butterfly(s,o,r,phase,tint){
  const flap=.934+.736*sin(phase*3.756)
  const angle=.392*cos(phase*.795)
  for(const e of [-1,1]){
    const p=(x,h,d=0)=>{
      const u=e*x*(.704+.284*cos(flap*1.663))
      return offset(o,(u*cos(angle)-h*sin(angle))*r,(sin(flap)*x*.68-d)*r,(h*cos(angle)+u*sin(angle))*r)
    }
    const b=p(.847,.086),c=p(.649,-.519),peak=p(1,.893)
    s.tri(o,peak,b,tint)
    s.tri(o,b,c,tint)
    s.tri(o,c,p(.413,-.899),rouge)
    s.line(o,peak,.029*r,gold)
    s.line(peak,b,.022*r,lemon)
    s.line(b,c,.021*r,lemon)
    if(s.simple)continue
    s.tri(o,p(.832,.648,.027),p(.741,.225,.027),milk)
    s.tri(o,p(.714,.016,.027),p(.538,-.478,.027),paper)
    star(s,p(.675,.355,.094),r*.123,rouge,1,phase,.632,5)
    star(s,p(.527,-.269,.096),r*.081,milk,1,phase,.592,5)
    s.line(p(0,.128),p(.145,.412),.012*r,ink)
  }
  s.line(up(o,-.351*r),up(o,.187*r),r*.054,gold)
  s.halo(o,r*1.162,tint,.339)
}
function paintedFlight(s,at){
  const cool=s.variation===3
  const count=cool?5:3
  for(let j=0;j<count;j++){
    const delay=.204*j
    const f=s.cue(.92+delay,1.819+delay,3.763+.078*j,4.643+.084*j)
    const a=s.wind*1.436+tau*j/count
    const source=at(.232+.117*j,.751,.044)
    const flight=[(.784+.123*sin(3*a))*cos(a),-.152+.271*sin(a),1.817+.364*sin(a)]
    const r=(j===0?.197:.133)*f+.042
    const o=blend(source,flight,f)
    const color=cool?(j%2?ice:mint):(j%2?rose:pink)
    butterfly(s,o,r,a,color)
    if(f>.01&&!s.simple){
      s.spark.push(()=>{
        for(let i=0;i<9;i++){
          const h=.116*(i+1)
          const p=[(.784+.123*sin(3*(a-h)))*cos(a-h),-.143+.271*sin(a-h),1.822+.364*sin(a-h)]
          const k=(1-i/9)*f
          star(s,blend(source,p,f),.018*k,color,k*.886,a+h,.476,5)
        }
      })
    }
  }
}
// Painted peaks separate from the pleats into three layers of a sunrise.
function mountains(s,at){
  const lift=s.cue(.721,1.773,3.838,4.638)
  const start=at(.29,.793,.043)
  const o=blend(start,[.259,.342,2.007],lift)
  const r=.054+.189*lift
  bead(s,o,r,amber,lemon)
  s.halo(o,r*1.638,lemon,.287+.325*lift)
  if(lift<.002)return
  const origin=at(.498,.691,.044)
  const q=(x,z,d=0)=>blend(origin,[x,.273-d,z],lift)
  for(let j=0;j<3;j++){
    const h=1.508-.036*j
    const p=(x,z)=>q(x+.071*sin(s.wind*.812+j),h+z,.082*j)
    const top=p([-.213,.492,-.466][j],[.672,.511,.376][j])
    const left=p(-.881+.177*j,0),right=p(.835-.093*j,.008)
    const center=p(.04,.037)
    const col=[lapis,royal,jade][j]
    s.tri(top,left,center,col)
    s.tri(top,center,right,scale(col,.587))
    s.line(top,left,.006*lift,gold)
    s.line(top,right,.006*lift,copper)
    const a=blend(top,left,.168),b=blend(top,right,.168)
    s.tri(front(top,.005),front(a,.005),front(b,.005),paper)
    if(s.simple)continue
    for(let i=0;i<=5;i++){
      const n=blend(top,i%2?left:right,.247+i*.086)
      s.line(front(n,.009),front(blend(n,center,.434),.009),.004*lift,ice)
    }
  }
  for(let j=0;j<7;j++){
    const x=.696*sin(j*3.784+.552*sin(s.wind+j))
    const z=1.457+.083*j
    s.line(q(x-.142,z,.354),q(x+.079,z,.354),.012*lift,j%2?paper:gold)
    s.line(q(x-.046,z-.037,.354),q(x+.169,z-.037,.354),.005*lift,lemon)
  }
}
export function paintedFan(s){
  const f=s.cue(0,1.179,4.423,5.643)
  const h=offset([0,-.081,.734],0,-.038*f,.139*f)
  if(s.far){
    box(s,0,0,-.067,.203,.142,.692,amber)
    s.line([0,0,.622],h,.036,walnut)
  }else lanternStand(s)
  const at=foldingScreen(s,h,f)
  if(s.variation===2)mountains(s,at)
  else paintedFlight(s,at)
}
