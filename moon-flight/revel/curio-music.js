// Clockwork automata. The teeth follow the two recorded music-box phrases.
import {add,blend} from '../sim.js'
import {pearl,rod,star,tau,X,Z} from './stagecraft.js'
import {box,lathe,offset,scale} from './pavilions.js'
import {amber,ink,walnut,gold,lemon,paper,milk,copper,lapis,royal,rouge,mint,ice,rose,
  bead,arc,plate,polar,front,ease} from './curio-craft.js'
const {cos,sin,PI,max}=Math
const songs=[
 [[0,81],[.26,85],[.51,86],[.79,88],[1.23,85],[1.53,83],[1.75,81],[2.01,78],[2.41,76],[2.63,78],[2.92,81],[3.31,85],[3.57,86]],
 [[0,83],[.32,79],[.5,76],[.89,88],[1.16,86],[1.38,83],[1.67,81],[1.97,86],[2.14,83],[2.38,79],[2.71,78],[3.06,79],[3.29,83],[3.74,76]]
]
function gear(s,o,r,roll,teeth,col){
  const n=s.simple?teeth:teeth*3
  const p=(j,k)=>polar(o,r*k,roll+tau*j/n)
  for(let j=0;j<n;j++){
    s.quad(p(j,.693),p(j,.894),p(j+1,.894),p(j+1,.693),col)
    if(s.simple||j%3===0){
      const w=s.simple?.481:1.104
      s.quad(p(j,.877),p(j,1.121),p(j+w,1.121),p(j+w,.877),gold)
    }
  }
  for(let j=0;j<5;j++)s.line(o,p(j*n/5,.73),r*.07,col)
  bead(s,front(o,.005),r*.237,ink,gold)
}
function musicPedestal(s,lacquer,accent){
  const n=s.simple?8:14
  const profiles=[[.304,-.058,ink],[.311,.049,copper],[.287,.077,lacquer],[.251,.13,gold],[.211,.155,ink],
    [.188,.204,lacquer],[.16,.463,lacquer],[.215,.538,gold],[.221,.566,walnut],[.256,.638]]
  lathe(s,0,0,profiles,n,walnut)
  if(s.simple)return
  for(let i=0;i<n;i++){
    const a=tau*i/n,p=(r,h)=>[r*cos(a),r*sin(a),h]
    s.line(p(.188,.192),p(.169,.458),.006,copper)
    s.line(p(.169,.458),p(.217,.532),.006,copper)
    const o=p(.181,.346),side=[cos(a+PI/2),sin(a+PI/2),0]
    const x=add(o,side,.031),y=add(o,side,-.031)
    s.tri(x,y,p(.178,.448),gold)
    s.tri(x,y,p(.19,.279),accent)
  }
}
function lid(s,lacquer,accent,open,drive){
  const angle=open*1.751+.017+.011*sin(s.wind)
  const hinge=[0,.171,.902],v=[0,-cos(angle),sin(angle)],w=[0,sin(angle),cos(angle)]
  const p=(x,y,z)=>add(add(add(hinge,X,x),v,y),w,z)
  const rim=(i,d=0)=>p(i===0||i===3?-.291:.291,i<=1?.353:0,d)
  for(let j=0;j<4;j++){
    const k=(j+1)%4
    s.quad(rim(j),rim(k),rim(k,.065),rim(j,.065),scale(lacquer,[1,.739,.617,.82][j]))
    s.line(rim(j,.052),rim(k,.052),.008,gold)
    s.line(rim(j),rim(k),.008,copper)
  }
  for(const d of [0,.065])s.quad(rim(0,d),rim(1,d),rim(2,d),rim(3,d),d?lacquer:ink)
  // A winding key on the outside turns about the lid normal.
  const c=p(0,.177,.072),top=add(c,w,.098)
  const a=drive+.236*sin(s.wind*.87),u=add(scale(X,cos(a)),v,sin(a))
  bead(s,c,.086,copper,gold,X,v)
  s.line(c,top,.013,gold)
  for(const e of [-1,1]){
    const o=add(top,u,e*.041)
    arc(s,o,.047,.009,gold,s.simple?7:14,0,tau,u,w)
    star(s,p(e*.187,.176,.071),.063,accent,1,.064,.412,4,[X,v])
    if(s.simple)continue
    for(let j=0;j<4;j++){
      const q=p(e*(.047+j*.061),.335,.071)
      s.line(q,p(e*(.077+j*.061),.295,.072),.004,gold)
    }
    const pole=p(e*.231,.063,-.007)
    s.line([e*.239,.087,.9],pole,.007,gold)
  }
  if(open>.007){
    const o=p(0,.172,-.006)
    bead(s,o,.147,lacquer,gold,X,v)
    for(let j=0;j<8;j++){
      const q=polar(o,.109,tau*j/8,X,v)
      star(s,add(q,w,-.009),.017,lemon,1,.341,.386,4,[X,v])
    }
    star(s,add(o,w,-.012),.074,accent,1,drive*.25,.448,8,[X,v])
  }
}
function dancer(s,h,roll,pose,col,trim){
  if(h<.004)return
  // A single toe anchors the lift. The free hip, knee, elbows and wrists
  // form a second, slower figure while the turntable spins beneath them.
  const u=[cos(roll),sin(roll),0],v=[-u[1],u[0],0]
  const p=(x,y,z)=>add(add([0,-.039,.928+h*z],u,h*x),v,h*y)
  const rodAt=(a,b,r,R,c)=>rod(s,a,b,h*r,h*R,c,s.simple?4:7)
  const orb=(o,r,c,size=1)=>pearl(s,o,[r*h,r*h,size*r*h],c,s.simple?5:9,[u,v,Z],s.simple?3:5)
  const leg=p(.066,.012,.192),knee=p(.128,.006,.124+.033*pose)
  const foot=p(.193,-.018,.081+.066*pose)
  rodAt(p(0,0,0),p(0,0,.231),.012,.024,paper)
  rodAt(p(0,0,0),p(0,0,.052),.014,.012,trim)
  rodAt(leg,knee,.026,.017,paper);rodAt(knee,foot,.017,.011,paper)
  orb(foot,.017,trim)
  const waist=p(.009,0,.256),neck=p(-.014,0,.369)
  rodAt(waist,neck,.049,.036,col)
  rodAt(p(0,0,.291),p(-.002,0,.306),.046,.047,gold)
  const n=s.simple?10:22
  for(let j=0;j<n;j++){
    const q=(i,r,z)=>{
      const a=tau*i/n,fold=i%2?.928:1
      return p(.006+r*fold*cos(a),r*fold*sin(a),z+.127*r*sin(3*a+pose))
    }
    const hem=(f,z,c)=>s.quad(q(j,f[0],z[0]),q(j+1,f[0],z[0]),q(j+1,f[1],z[1]),q(j,f[1],z[1]),scale(c,.869+.13*sin(tau*j/n)))
    hem([.038,.139],[.28,.201],j%2?trim:col)
    hem([.139,.161],[.201,.166],j%2?col:trim)
    hem([.161,.168],[.166,.157],gold)
  }
  for(const e of [-1,1]){
    const a=p(.03*e,0,.349)
    const b=p(.114*e,-.018,.376+e*.039*pose)
    const c=p((.168-.045*e*pose)*e,-.043,.418+e*.096*pose)
    rodAt(a,b,.024,s.variation===1?.037:.049,col)
    if(s.variation===2){
      const fall=p(e*.137,-.02,.238+e*.061*pose)
      s.tri(a,b,fall,trim)
      s.line(b,fall,h*.007,gold)
    }
    rodAt(b,c,.013,.009,paper)
    orb(c,.016,milk)
    star(s,c,.043*h,lemon,1,pose,.23,4,[u,Z])
  }
  const head=p(-.019,-.008,.426)
  orb(head,.069,paper,1.11)
  orb(p(-.019,.011,.451),.072,ink,.988)
  if(s.variation===1)orb(p(.005,.043,.518),.041,ink,.931)
  for(const e of [-1,1]){
    if(s.variation===2)orb(p(-.016+.061*e,.022,.492),.034,ink)
    orb(p(-.018+e*.026,-.072,.424),.006,ink,1.298)
    orb(p(-.018+e*.061,-.031,.468),.017,trim)
    if(s.simple)continue
    s.line(p(-.019,-.075,.397),p(-.019+e*.011,-.075,.403),.0028*h,rouge)
    s.line(p(-.019+e*.034,-.069,.411),p(-.019+e*.046,-.061,.411),.0044*h,rose)
    s.line(p(-.019,-.064,.481),p(-.019+e*.05,-.056,.45),.011*h,ink)
  }
  star(s,p(-.016,-.046,.492),.033*h,gold,1,PI/2,.451,5,[u,Z])
}
function notes(s,score,accent){
  s.flights((time,k)=>{
    for(let i=0;i<score.length;i++){
      const [at,pitch]=score[i],t=(time-at)/1.342
      if(t<=0||t>=1)continue
      const e=i%2?1:-1,life=sin(t*PI)*k
      const x=e*(.195+.553*t+.122*sin(t*6.434+i))
      const p=[x,-.081+.127*cos(i+t*3.976),.888+t*(.918+(pitch-76)*.052)]
      const q=offset(p,.039,0,.133)
      const c=i%3?accent:lemon
      if(!s.simple){
        s.line(p,q,.007,c,.819*life)
        s.line(q,offset(q,.062,0,-.026),.011,c,.815*life)
        star(s,p,.041,c,.859*life,.186,.837,5)
      }
      s.halo(p,.144,c,.677*life)
    }
  })
}
export function musicBox(s){
  const first=s.variation===1,col=first?lapis:rouge,accent=first?mint:lemon
  const score=songs[first?0:1]
  const open=s.cue(0,.736,4.421,5.35),lift=s.cue(.321,1.032,3.956,4.616)
  const spin=t=>ease(t,.017,4.525)*tau*(s.calm?1:2)
  const drive=s.turn(spin)
  if(s.far){
    lathe(s,0,0,[[.29,-.063,copper],[.207,.133,col],[.169,.527,gold],[.263,.632]],7,col)
    box(s,0,0,.629,.281,.179,.287,col)
    s.line([-.27,-.179,.847],[.27,-.179,.847],.023,gold)
    s.line([0,.147,.902],[0,.147,.965+.318*open],.055,gold)
    if(lift>.01)star(s,[0,-.099,.957+.361*lift],.145*lift,accent,1,drive,.499,5)
    return
  }
  musicPedestal(s,col,first?royal:amber)
  box(s,0,0,.624,.295,.19,.048,copper)
  box(s,0,0,.671,.278,.171,.213,col)
  box(s,0,0,.879,.291,.184,.024,gold)
  for(const e of [-1,1]){
    box(s,e*.253,-.177,.672,.011,.012,.207,gold)
    box(s,e*.211,.164,.884,.037,.028,.036,copper)
  }
  lid(s,col,accent,open,drive)
  const rotation=drive+.131*sin(s.wind)
  for(const j of [-1,0,1]){
    const o=[.151*j,-.192,.769]
    gear(s,o,j?.069:.077,(j?1:-1)*rotation+(j?.075:.217),j?10:11,j?gold:copper)
    if(!s.simple)star(s,front(o,.014),.014,accent,1,rotation,.489)
  }
  for(let j=0;j<9;j++){
    const x=(j-4)*.051
    const f=s.value(t=>{
      let v=0
      for(const [at,p] of score)if((p-76)%9===j)v=max(v,ease(t-at,0,.006)*(1-ease(t-at,.006,.229)))
      return v
    })
    const a=[x,-.194,.853],b=[x,-.194-.017*f,.872+.045*f]
    s.line(a,b,.011,blend(copper,accent,f))
    if(f>.02)s.halo(b,.086,accent,f*.782)
  }
  if(open>.014){
    plate(s,[0,-.037,.902],.137,.025,ink,accent,14)
    const roll=drive*(first?1:-1)
    const pose=s.value(t=>sin(spin(t)*(first?1:-1)*1.444+.826))
    dancer(s,lift,roll,pose,first?royal:amber,first?ice:rose)
  }
  s.spark.push(()=>notes(s,score,accent))
}
