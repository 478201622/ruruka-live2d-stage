import {add,blend,rad,smooth} from '../sim.js'
import {times} from '../ornaments.js'
import {tau,star,space,gold,milk,ice,sakura,sea,lilac} from './stagecraft.js'

const {sin,cos}=Math
const vermilion=[1.65,.13,.045],plum=[.39,.021,.11],butter=[2.9,1.59,.42]
const pink=[1.96,.79,1.04],paper=[1.71,1.47,1.17],aqua=[.11,.86,.74]
const tint={lamp:gold,shade:sakura,fan:milk,bag:sea,wand:ice,sleeve:ice}

// The paper panels bulge above a brass foot. Two little knotted tassels
// stream behind the leading edge as the wish lamp rises.
function wish(g,Q,t,low,size) {
  const n=low?6:8,spin=.86*t
  const body=(i,r,z)=>Q(r*cos(i*tau/n+spin),r*sin(i*tau/n+spin),z)
  const rows=[[-.92,.46],[-.78,.5,plum],[-.43,.89,vermilion],[.46,.98,butter],
    [.83,.68,gold],[.92,.67,plum],[1,.04,vermilion]]
  for(let i=0;i<n;i++){
    for(let j=1;j<rows.length;j++){
      const [z,r]=rows[j-1],[h,w,color]=rows[j]
      g.quad(body(i,r,z),body(i+1,r,z),body(i+1,w,h),body(i,w,h),times(color,.84+.17*sin(i+spin)))
    }
    if(!low){
      const a=body(i,.89,-.43),b=body(i,.98,.46)
      g.line(a,b,.014*size,vermilion)
      if(i%2===0){
        const middle=body(i,.954,.015)
        g.quad(body(i,.932,-.25),blend(middle,body(i+1,.95,.015),.31),
          body(i,.98,.28),blend(middle,body(i-1,.95,.015),.31),vermilion)
      }
    }
  }
  for(const s of [-1,1]){
    const knot=Q(.23*s,0,-.9),end=Q(.35*s+.24*sin(4*t),.02,-1.36)
    g.line(knot,end,.022*size,gold)
    g.tri(end,Q(.35*s+.34*sin(4*t),.07,-1.83),Q(.53*s+.34*sin(4*t),-.06,-1.73),vermilion)
  }
}

// A folded ridge keeps the near and far wing facets distinct while they flap.
function crane(g,Q,t,low,size) {
  const stern=Q(-.44,0,.05),chest=Q(.46,0,.02),keel=Q(.09,0,-.49),crown=Q(.11,0,.52)
  const neck=Q(.71,0,.91),beak=Q(1.19,0,.57),tail=Q(-1.33,0,.74)
  const flap=.16+.71*sin(t*8.2)
  for(const d of [-1,1]){
    const side=Q(.08,d*.23,.015),jaw=Q(.83,d*.046,.69),root=Q(-.44,d*.14,-.14)
    g.tri(stern,tail,root,d>0?pink:paper)
    g.quad(root,keel,chest,side,d>0?pink:paper)
    g.tri(chest,side,neck,paper)
    g.tri(chest,neck,jaw,d>0?pink:milk)
    g.tri(neck,beak,jaw,vermilion)
    g.tri(side,crown,chest,d>0?paper:milk)
    const tip=Q(-.74,d*1.78*cos(flap),1.66*sin(flap)+.26)
    const fold=Q(-.37,d*.77,.19+.45*sin(flap))
    g.tri(side,root,tip,d>0?milk:pink)
    g.tri(side,fold,tip,d>0?pink:paper)
    g.tri(side,chest,tip,paper)
    if(!low){
      g.tri(keel,root,side,vermilion)
      g.line(side,tip,.016*size,gold)
    }
  }
}

function blossom(g,Q,t,low,size) {
  const at=(a,r,d)=>Q(cos(a)*r,d,sin(a)*r)
  const o=Q(0,0,0)
  for(let i=0;i<5;i++){
    const a=i*tau/5+t*.62
    const l=at(a-.49,.56,.09),r=at(a+.49,.56,.09)
    const left=at(a-.16,1,.24),right=at(a+.16,1,.24)
    const notch=at(a,.82,.13)
    g.tri(o,l,left,pink)
    g.quad(o,left,notch,right,i%2?paper:pink)
    g.tri(o,right,r,pink)
    g.tri(o,l,r,sakura)
    if(!low)g.line(o,at(a,.41,.255),.018*size,gold)
  }
  star(g,Q(0,.17,0),.16*size,gold,1,t,.62,5)
}

function sweet(g,Q,t,low) {
  const n=low?6:10
  const edge=(i,x,r)=>{
    const a=i*tau/n+x*.69+t*1.7
    return Q(x,r*cos(a),r*sin(a))
  }
  for(let i=0;i<n;i++){
    const a=edge(i,0,.69),b=edge(i+1,0,.69)
    const color=i%2?paper:sakura
    for(const d of [-1,1]){
      const c=edge(i,.63*d,.48),q=edge(i+1,.63*d,.48)
      const l=edge(i,.76*d,.17),r=edge(i+1,.76*d,.17)
      g.quad(a,b,q,c,color)
      g.quad(c,q,r,l,gold)
      const tip=j=>edge(j,d*(1.39+.11*(j%2)),.57)
      g.quad(l,r,tip(i+1),tip(i),i%2?aqua:sea)
    }
  }
}

// A small faceted lucky star with a tilted orbit and three moving beads.
function starCharm(g,Q,t,low,size) {
  const top=Q(0,.37,0),bottom=Q(0,-.37,0)
  const rim=i=>{
    const a=i*tau/10+t*.61,r=i%2?.46:1
    return Q(r*sin(a),0,r*cos(a))
  }
  for(let i=0;i<10;i++){
    const a=rim(i),b=rim(i+1)
    g.tri(top,a,b,i%2?butter:milk)
    g.tri(bottom,b,a,i%2?gold:butter)
  }
  const at=a=>Q(1.34*cos(a),.92*sin(a),.47*sin(a)+.4*cos(a))
  const n=low?14:28
  for(let i=0;i<n;i++)g.line(at(i*tau/n),at((i+1)*tau/n),.017*size,ice)
  for(let i=0;i<3;i++)star(g,at(t*2.93+i*tau/3),.13*size,i===1?lilac:sea,1,t)
}

const designs={lamp:wish,fan:crane,shade:blossom,bag:sweet,wand:starCharm,sleeve:starCharm}
const heights={lamp:1.26,fan:1.52,shade:1.97,bag:1.26,wand:1.66,sleeve:1.66}

// Intersect the upper edge of the lens with a vertical line through the
// gift. At close range, let it drift beside the guest instead of cropping.
function ceiling({eye,F,U,invl},p) {
  const k=invl[1]*.95,slope=U[2]-k*F[2]
  if(slope<.01)return Infinity
  return eye[2]+((p[0]-eye[0])*(k*F[0]-U[0])+(p[1]-eye[1])*(k*F[1]-U[1]))/slope
}

// World-space gifts follow a moving guest. The event stores no world point
// and has no frame delta, so seeking, culling or pausing cannot orphan a gift.
export function drawGreeting(g,visitor,frame,event) {
  if(!event||!(event.age>=0&&event.age<2.7)||g.view.mirror)return
  const {age,seed=0,serial=0,repeat}=event
  const {prop,scale}=visitor,at=space(visitor)
  const design=designs[prop]||starCharm,color=tint[prop]||ice
  const low=frame.light||frame.calm||visitor.d>11
  const drift=frame.calm?.24:1,phase=seed*.73+serial*2.39996
  const t=phase+age*drift,umbrella=prop==='shade'
  const fade=smooth(age/.15)*smooth((2.7-age)/.51)
  const center=(x,y,z)=>at(x*scale,y*scale,z*scale)
  const launch=heights[prop]||1.56
  const hand=center(.4,.27,launch)
  const facing=frame.cam.yaw*rad
  const across=[cos(facing),-sin(facing),0]
  const gifts=[]
  for(let i=0;i<(repeat?2:1);i++){
    const elapsed=age-i*.19,release=smooth((elapsed-.23)/.43)
    const rise=smooth((elapsed-.58)/1.95)
    const side=i?1:-1
    const size=.184*scale*release*fade*(i?.71:1)
    const x=(umbrella?.81:.56)+.08*sin(t*1.8)*drift+.04*i
    const z=(umbrella?2.06:1.88)+drift*(.47*rise+.071*sin(2.3*t))-i*.106
    const target=add(visitor.p,across,side*scale*x)
    const cap=ceiling(g.view,target)-scale*(prop==='fan'?.39:.25)
    target[2]=Math.max(visitor.p[2]+1.5*scale,Math.min(cap,visitor.p[2]+z*scale))
    const o=blend(hand,target,release)
    gifts.push({o,size})
    if(size<.003)continue
    const turn=facing+Math.PI+drift*(.42*sin(t*1.4)+.1)+i*.26
    const c=cos(turn),s=sin(turn),roll=prop==='bag'?.38*sin(2.78*t):0
    const u=cos(roll)*size,v=sin(roll)*size
    const Q=(x,y,z)=>{
      const a=x*u-z*v,b=y*size
      return [o[0]+a*c+b*s,o[1]-a*s+b*c,o[2]+x*v+z*u]
    }
    design(g,Q,t+i*.46,low,size)
  }
  g.flush(0)
  for(const {o,size} of gifts)g.glow(o,.11*scale+size*2.59,color,.42*fade)

  // Gather a few motes during the bow, then scatter them at the .66 s chime.
  const count=low?4:10,scatter=smooth((age-.43)/1.18)
  for(let i=0;i<count;i++){
    const a=t*1.81+tau*i/count,d=(.104+.049*cos(i*3.76)+.59*scatter)*drift+.064
    const h=launch+(umbrella?.27:.68)*smooth((age-.19)/.56)
      +drift*(.15*sin(2*a)+scatter*(.47*sin(i*3.23)-.31))
    const o=center(.39*(1-scatter)+d*cos(a),.24+.53*d*sin(a),h)
    const r=scale*fade*(.023+.014*sin(a*3.1))
    if(umbrella){
      const left=add(o,g.view.R,r*.7),right=add(o,g.view.R,-r*.7)
      g.quad(add(o,g.view.U,r*1.5),left,add(o,g.view.U,-r*1.5),right,i%2?pink:sakura,fade)
    }else star(g,o,r,i%2?milk:color,fade,a)
    g.glow(o,r*3.7,color,.54*fade)
  }
  g.flush(2)
}
