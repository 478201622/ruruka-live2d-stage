// Three illuminated pop-up books. Positions index both the stars and the
// folded panels of the little swan, sailing vessel or hunter.
import {add,blend} from '../sim.js'
import {tau,star,Z} from './stagecraft.js'
import {box,wood,scale,offset} from './pavilions.js'
import {ink,walnut,copper,gold,lemon,paper,milk,lapis,royal,ice,frost,lilac,mint,rouge,
  bead,up,arc,noise} from './curio-craft.js'
const {sin,cos,PI}=Math
const skies=[
  {
    tint:ice, // Swept wings, a curled neck and a little pointed bill.
    stars:[[-.84,.023],[-.236,-.285],[.191,-.334],[.496,-.142],[.39,.23],[.5,.434],[.673,.395],[.815,.288],
      [-.148,.314],[-.599,.683],[-.493,.233],[-.748,.425],[-.499,.018],[.013,.507],[.188,.813],[.25,.221],[.003,-.028]],
    paths:[[0,1,2,3,4,5,6,7],[0,12,11,10,9,8,16,1],[8,13,14,15,3,16,2],[12,8]],
    folds:[[0,1,16],[1,2,16],[2,3,16],[16,3,15],[16,8,15],[8,13,15],[13,14,15],[8,9,10],[10,11,12],[10,8,12],[12,8,16],[4,5,6],[5,6,7]]
  },
  {
    tint:mint, // Two asymmetric lateen sails, a pennant and a low keel.
    stars:[[-.814,-.168],[-.373,-.529],[.405,-.506],[.887,-.168],[.043,-.168],[.043,.768],[.352,.647],
      [-.662,-.039],[-.069,.529],[-.069,.017],[.704,.052],[.166,.438],[.166,.038],[-.021,-.371]],
    paths:[[0,1,13,2,3,4,0],[4,5,6,5],[7,8,9,7],[10,11,12,10],[4,13]],
    folds:[[0,1,13],[0,13,4],[13,2,3],[13,4,3],[7,8,9],[10,11,12]]
  },
  {
    tint:lilac, // The three belt stars sit between two raised arms.
    stars:[[-.173,.728],[.033,.665],[.154,.41],[-.32,.302],[-.521,.397],[-.489,.744],[-.344,.809],
      [-.171,-.168],[.007,-.081],[.151,-.026],[.318,-.694],[-.401,-.644],[.481,.286],[.636,.504],[.75,.158],[.725,-.171],[.57,-.353]],
    paths:[[0,1,2,3,0],[3,4,5,6],[3,7,8,9,2],[7,11,10,9],[2,12,14],[13,14,15,16]],
    folds:[[0,1,2],[0,2,3],[3,7,8],[3,8,2],[2,8,9],[7,8,11],[8,9,10],[2,12,14],[13,14,15],[12,14,16]]
  }
]
function readingStand(s,color){
  for(const e of [-1,1]){
    wood(s,[e*.237,-.14,-.079],[-e*.237,-.095,.824],.041,.031,walnut)
    wood(s,[e*.237,.14,-.079],[-e*.237,.095,.824],.041,.031,walnut)
    for(const end of [-1,1]){
      box(s,e*.229,end*.142,-.071,.061,.054,.119,ink)
      box(s,e*.229,end*.142,.033,.059,.052,.017,copper)
    }
    wood(s,[e*.25,-.187,.733],[e*.25,.178,.942],.031,.031,walnut)
  }
  box(s,0,-.136,.708,.281,.047,.061,copper)
  box(s,0,.124,.864,.281,.028,.055,copper)
  bead(s,[0,-.163,.375],.096,lapis,gold)
  star(s,[0,-.173,.375],.08,color,1,s.wind*.396,.469,8)
  const sway=.042*sin(s.wind)
  for(let j=0;j<5;j++){
    const p=(u,e)=>[.196+e*.039+sway*u,-.198-.029*sin(PI*u),.827-.351*u]
    const a=j/5,b=(j+1)/5
    s.quad(p(a,-1),p(a,1),p(b,1),p(b,-1),j===4?gold:rouge)
  }
}
function pages(s,fold,color){
  const n=s.simple?4:10
  for(const e of [-1,1]){
    const page=(u,v,d=0)=>[.317*e*u,.377*(v-.5),.932+.221*(v-.5)+.047*sin(PI*u)+d]
    const edge=(i,v,d)=>page(i/n,v,d)
    for(let i=0;i<n;i++){
      for(const v of [0,1]){
        s.quad(edge(i,v,-.071),edge(i+1,v,-.071),edge(i+1,v,0),edge(i,v,0),paper)
        if(!s.simple)for(const d of [-.013,-.038,-.064])s.line(edge(i,v,d),edge(i+1,v,d),.002,copper)
      }
      s.quad(edge(i,0,0),edge(i,1,0),edge(i+1,1,0),edge(i+1,0,0),scale(paper,.758+.137*sin(PI*i/n)))
      s.quad(edge(i,0,-.08),edge(i,1,-.08),edge(i+1,1,-.08),edge(i+1,0,-.08),lapis)
      s.line(edge(i,0,-.074),edge(i+1,0,-.074),.011,lapis)
      if(s.simple)continue
      s.line(edge(i,.072,.003),edge(i+1,.072,.003),.006,copper)
      s.line(edge(i,.934,.003),edge(i+1,.934,.003),.006,copper)
      for(let j=0;j<5;j++){
        const q=.143+j*.066
        if(i===0||i>n*.834)continue
        s.line(edge(i,q,.009),edge(i+1,q,.009),.0026,j===4?rouge:walnut)
      }
    }
    s.quad(page(1,0,-.077),page(1,1,-.077),page(1,1),page(1,0),milk)
    s.line(page(1,0,-.079),page(1,1,-.079),.009,lapis)
    // Separate leaves stand up from their valley folds as the chart rises.
    const theta=.124+fold*1.182
    for(let j=0;j<3;j++){
      const h=[.21,.271,.173][j],x=.042+.083*j
      const peak=[e*(x+.041),.141-h*cos(theta),1.083+h*sin(theta)]
      const a=page(x/.317,.875,.028),b=page((x+.081)/.317,.875,.028)
      const c=offset(blend(a,b,.5),0,-.083*cos(theta),.027)
      s.tri(peak,a,c,lapis)
      s.tri(peak,b,c,royal)
      s.line(a,peak,.005,gold)
      s.line(b,peak,.005,color)
    }
  }
  s.line([0,-.19,.829],[0,.194,1.047],.008,copper)
}
function chart(s,sky,lift,burst){
  const t=s.wind*.412
  const yaw=.121*sin(t)+.084*lift
  const x=[cos(yaw),sin(yaw),0],y=[-sin(yaw),cos(yaw),0]
  const center=[.053*sin(t)*lift,.036-.073*lift,1.083+.594*lift]
  const r=.109+.473*lift,n=s.far?10:s.simple?24:52
  const p=(a,b,d=0)=>add(add(up(center,b*r),x,a*r),y,d*r)
  const edge=(angle,k=1,d=0)=>p(k*cos(angle),k*sin(angle),d)
  const spin=t+.589*lift
  for(let i=0;i<n;i++){
    const a=i*tau/n,b=(i+1)*tau/n
    s.tri(p(0,0,.198),edge(a,1,.037),edge(b,1,.037),scale(lapis,.487+.084*sin(4*a)+.118*(i%2)))
    s.line(edge(a),edge(b),r*.012,gold)
    if(s.far)continue
    const tick=i%4===0?.915:.962
    s.line(edge(a+spin,tick,-.017),edge(a+spin,1.006,-.017),.005*r,lemon)
    if(s.simple)continue
    const b0=[noise(i)*tau,noise(i+71)*.845]
    const q=edge(...b0,-.015)
    star(s,q,r*(.005+.008*noise(i+19)),i%3?ice:milk,1,a,.417,4,[x,Z])
  }
  const c=p(0,0,-.034)
  if(!s.simple){
    arc(s,c,r*.901,.003,copper,n,0,tau,x,Z)
    const u=add(scale(x,.953),Z,.302)
    const v=add(scale(x,-.092),Z,.283)
    arc(s,c,r*1.147,.004,copper,n,0,tau,u,v)
    for(let i=0;i<4;i++){
      const q=edge(i*PI/2,1.013,-.052)
      star(s,q,.084*r,gold,1,0,.331,4,[x,Z])
    }
  }
  // A raised pictogram floats just ahead of the rotating plate.
  const turn=.072*sin(t+.338),h=.824+.116*lift
  const nodes=sky.stars.map(([a,b],i)=>p(h*(a*cos(turn)-b*sin(turn)),h*(b*cos(turn)+a*sin(turn)),-.128-.083*lift*sin(i)))
  if(!s.far)sky.folds.forEach(([a,b,c],j)=>{
    const q=i=>add(nodes[i],y,r*.035)
    s.tri(q(a),q(b),q(c),scale(sky.tint,.142+.087*(j%3)))
  })
  for(const path of sky.paths)for(let i=1;i<path.length;i++)
    s.line(nodes[path[i-1]],nodes[path[i]],r*.008,sky.tint)
  nodes.forEach((o,i)=>{
    const point=add(o,y,-.009)
    const radius=r*(i%3?.038:.064)*(.883+.132*sin(s.wind*2.6+i)+burst*.455)
    star(s,point,radius,i%3?frost:lemon,1,spin*.378,.318,4,[x,Z])
    if(!s.simple)s.halo(point,radius*2.946,sky.tint,.412+.387*burst)
  })
  if(s.far||!lift)return
  for(let i=0;i<8;i++){
    const a=spin*1.642+i*tau/8
    const q=edge(a,1.052+.103*sin(3*a+i),-.142)
    const radius=lift*(.022+.028*burst)
    star(s,q,radius,i%2?milk:sky.tint,1,a,.279)
    s.halo(q,.171,sky.tint,lift*(.284+.397*burst))
  }
}
export function starBook(s){
  const sky=skies[s.variation-1]
  const fold=s.cue(.01,.964,4.519,5.628),lift=s.cue(.596,1.72,4.012,5.177)
  const burst=s.cue(1.61,1.72,1.789,2.143)+s.cue(2.366,2.48,2.531,2.95)+s.cue(3.401,3.52,3.584,4.012)
  if(s.far){
    for(const e of [-1,1]){
      s.line([e*.231,0,-.069],[-e*.231,0,.863],.041,walnut)
      s.line([0,0,.891],[e*.32,0,.972],.058,paper)
    }
  }else{
    readingStand(s,sky.tint)
    pages(s,fold,sky.tint)
  }
  chart(s,sky,lift,burst)
}
