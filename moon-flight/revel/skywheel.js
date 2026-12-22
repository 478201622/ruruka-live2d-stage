// The hand crank powers the outer dial. A fixed axle keeps the little
// enamel picture upright, matching the last firework over the street.
import {add,blend,mix,smooth} from '../sim.js'
import {space,gate,rod,star,tau,X,Y,Z} from './stagecraft.js'
import {box,lathe,offset,scale,wood} from './pavilions.js'
import {ink,walnut,copper,gold,lemon,milk,bead,polar,arc,ease} from './curio-craft.js'
import {pictureFor,fireColors} from './skywheel-patterns.js'
import {launches,mouths,wheelFireworks} from './skywheel-stars.js'

const {sin,cos,min,max,PI,round}=Math
const bronze=[.431,.136,.027],brass=[1.126,.457,.073],cherry=[.732,.024,.019]
const styles=[
  null,
  {base:[.025,.044,.168],panel:[.088,.202,.546],glass:[1.992,1.11,.361],gem:[.368,1.287,2.515]},
  {base:[.318,.011,.049],panel:[.815,.044,.088],glass:[2.38,.606,.313],gem:[2.84,.408,.915]},
  {base:[.008,.107,.123],panel:[.019,.387,.421],glass:[.316,1.257,1.173],gem:[.167,2.013,1.788]}
]
const axle=.844
const face=(d,x=0,h=0)=>[x,-d,axle+h]

function pedestal(s){
  const {base,panel}=s.style,n=s.far?8:s.simple?12:20
  const profile=s.far?
    [[.603,-.046,ink],[.636,.058,brass],[.462,.119,base],[.391,.407,brass],[.481,.474]]:
    [[.615,-.048,ink],[.646,.021,bronze],[.652,.051,gold],[.632,.064,base],
     [.553,.108,brass],[.457,.126,ink],[.427,.168,brass],[.411,.191,base],
     [.356,.348,panel],[.399,.392,gold],[.432,.401,ink],[.459,.443,copper],[.461,.478]]
  lathe(s,0,0,profile,n,walnut)
  lathe(s,0,.091,[[.311,.46,base],[.292,.957,copper],[.328,.994,base],[.308,1.113]],n,ink)
  for(const side of [-1,1]){
    const x=side*.365
    wood(s,[x,.043,.419],[x,.043,1.036],.071,.04,base)
    wood(s,[x,.043,.534],[0,.103,.869],.027,.041,copper)
    box(s,x,.043,.489,.078,.087,.033,brass)
  }
  if(s.far)return
  for(let i=0;i<n;i++){
    const a=tau*(i+.5)/n,radius=cos(PI/n)
    const frame=(x,h)=>{
      const r=(.417-h*.055)*radius
      return [r*cos(a)-x*sin(a),r*sin(a)+x*cos(a),.191+.157*h]
    }
    const tip=frame(0,.9),foot=frame(0,.054),l=frame(-.047,.51),r=frame(.047,.51)
    const bright=.729+.213*sin(i*2.09+s.wind)+s.power*.343
    s.tri(tip,r,l,scale(i%2?panel:gold,bright))
    s.tri(foot,r,l,scale(i%2?brass:s.style.glass,bright))
    if(s.simple)continue
    const t=tau*i/n
    s.line([.412*cos(t),.412*sin(t),.19],[.357*cos(t),.357*sin(t),.349],.006,copper)
    s.line([.608*cos(t),.608*sin(t),.077],[.565*cos(t),.565*sin(t),.099],.008,honeyShade(s))
  }
}
const honeyShade=s=>blend(brass,lemon,.17+.67*s.power)

function lanterns(s){
  const {base,glass,gem}=s.style
  for(const side of [-1,1]){
    const x=.554*side,y=.018
    const wind=.046*sin(s.wind*1.31+side)*s.move
    const z=.948+.014*s.move*sin(1.312*s.wind+side)
    const center=[x,y,z],p=(a,b,h)=>offset(center,a,b,h)
    // The scroll is fixed to a post. The silk below it sways independently.
    wood(s,[side*.333,y,.889],[side*.433,y,1.153],.033,.019,bronze)
    wood(s,[side*.431,y,1.146],[side*.643,y,1.17],.021,.018,gold)
    s.line([x,y,1.169],p(0,0,.119),.008,bronze)
    const pigment=scale(glass,.706+.085*cos(s.wind*1.87+side)+.47*s.power)
    const size=s.v===2?.116:s.v===3?.099:.111
    const rows=s.far?[[.072,z-.13,base],[size,z-.095,pigment],[size,z+.084,base],[.069,z+.127]]:
      [[.061,z-.137,brass],[.079,z-.118,base],[size,z-.079,pigment],[size+.007,z+.012,pigment],
        [size,z+.077,base],[.076,z+.11,gold],[.075,z+.136]]
    lathe(s,x,y,rows,s.far?6:s.simple?8:12,base)
    const knot=p(wind,0,-.201)
    s.line(p(0,0,-.124),knot,.012,brass)
    rod(s,knot,add(knot,[wind*.461,0,-.118]),.017,.037,cherry,s.simple?4:8)
    if(!s.far){
      const stamp=p(0,-size-.013,-.006)
      star(s,stamp,.058,base,1,s.v*.36,.57,s.v+3)
      star(s,add(stamp,Y,-.002),.029,lemon,1,s.v*.36,.48,s.v+3)
      s.halo(stamp,.329,glass,.202+s.power*.133)
      if(!s.simple)for(let i=0;i<8;i++){
        const a=tau*i/8+.379
        const ring=h=>p((size+.011)*cos(a),(size+.011)*sin(a),h)
        s.line(ring(-.081),ring(.08),.0036,brass)
      }
    }
    if(!s.simple){
      s.halo(knot,.072,gem,.57)
      for(let i=-1;i<=1;i++)s.line(knot,add(knot,[wind*.461+i*.017,-.016,-.144]),.0034,gold)
    }
  }
}

function dial(s){
  const {base,panel,gem}=s.style,a=s.angle
  const n=s.far?12:s.simple?24:48
  const facePoint=([x,z,d])=>face(d,x,z)
  const turner={
    quad:(a,b,c,d,t)=>s.quad(facePoint(a),facePoint(b),facePoint(c),facePoint(d),t),
    tri:(a,b,c,t)=>s.tri(facePoint(a),facePoint(b),facePoint(c),t)
  }
  const body=s.far?[[.359,.036,base],[.401,.241,brass],[.388,.317,panel],[.35,.342]]:
    [[.322,.012,ink],[.41,.105,bronze],[.421,.181,base],[.421,.269,copper],[.411,.28,base],
     [.411,.297,gold],[.382,.322,panel],[.364,.336,ink],[.356,.341]]
  lathe(turner,0,0,body,n,base)
  if(!s.far){
    // The approach from the market sees the back of the case. The small
    // escapement there turns in opposition to the heavy handwheel.
    const o=[0,.414,.739],rot=-2*a
    rod(s,[0,.261,.739],o,.197,.193,base,s.simple?8:16)
    bead(s,o,.199,ink,brass)
    const small=add(o,Y,.008),teeth=s.simple?8:16
    const at=(r,t)=>polar(small,r,t+rot)
    for(let i=0;i<teeth;i++){
      const angle=i*tau/teeth,u=tau/teeth
      s.quad(at(.111,angle),at(.146,angle),at(.146,angle+u),at(.111,angle+u),brass)
      s.quad(at(.141,angle),at(.169,angle),at(.169,angle+.44*u),at(.141,angle+.44*u),gold)
      if(i%2===0)s.line(small,at(.127,angle),.008,brass)
    }
    bead(s,add(small,Y,.008),.048,gem,copper)
    s.halo(add(small,Y,.013),.146,gem,.31)
    for(const side of [-1,1]){
      const x=.24*side
      wood(s,[x,.3,.52],[x,.29,1.004],.021,.018,bronze)
      for(let i=0;i<5;i++)s.line([x,.326,.598+.079*i],[x*.848,.343,.632+.079*i],.011,gold)
    }
  }
  const center=face(.349)
  const bladeCount=s.v===2?12:10
  for(let i=0;i<bladeCount;i++){
    const b=a+tau*i/bladeCount
    const at=(d,u,h=0)=>polar(add(center,Y,-h),d,b+u)
    const l=at(.26,-.143),h=at(.26,.143),root=at(.166,0),tip=at(.34,0)
    s.tri(l,root,h,brass);s.tri(l,tip,h,i%2?panel:gold)
    if(s.far)continue
    const mid=at(.278,0,.002)
    s.tri(l,mid,tip,i%2?gold:panel)
    const stud=at(.325,.002,.005)
    bead(s,stud,.017,i%2?lemon:gem,copper)
    if(i%2===0)s.halo(stud,.082,gem,.313+s.power*.522)
    if(!s.simple){
      const key=PI/bladeCount
      const inner=at(.225,key),end=at(.307,key)
      s.line(inner,end,.004,brass)
      s.line(l,tip,.0031,lemon)
      bead(s,inner,.011,gem,gold)
    }
  }
  // Fixed bezel and pawls surround the turning enamel ring.
  if(!s.far){
    arc(s,face(.344),.357,.0062,gold,n)
    arc(s,face(.352),.189,.0093,copper,n)
    if(!s.simple)for(let i=0;i<36;i++){
      const b=i*tau/36
      s.line(polar(face(.325),.381,b),polar(face(.319),.399,b),.0066,i%3?bronze:gold)
    }
  }
  // The hand grip turns about a real pivot and stays clear of the bezel.
  const axleEnd=face(.392),handle=polar(axleEnd,.309,a)
  wood(s,axleEnd,handle,.047,.031,brass)
  s.line(add(axleEnd,Y,-.049),add(handle,Y,-.032),.007,gold)
  rod(s,handle,add(handle,Y,-.22),.032,.027,bronze,s.far?5:10)
  rod(s,add(handle,Y,-.064),add(handle,Y,-.194),.042,.051,cherry,s.far?5:12)
  bead(s,add(handle,Y,-.214),.042,gold,copper)
  const seal=s.far?[[.17,.358,copper],[.171,.452]]:[
    [.173,.338,bronze],[.189,.418,brass],[.181,.447,base],[.177,.459,gold],[.161,.468]]
  lathe(turner,0,0,seal,s.far?10:s.simple?21:39,ink)
  if(s.far){
    star(s,face(.471),.117,lemon,1,0,.38,s.v+3)
    return
  }
  for(const {points,tint,weight} of pictureFor(s.v)){
    if(s.simple&&weight<.79)continue
    const point=([x,z])=>face(.473,x*.0592,z*.0592)
    const step=s.simple?6:3
    let prev=point(points[0])
    for(let j=step;j<points.length+step-1;j+=step){
      const p=point(points[min(j,points.length-1)])
      s.line(prev,p,(s.simple?.0041:.00325)*weight,tint)
      prev=p
    }
  }
  s.halo(face(.484),.326,gem,.11+.26*s.power)
}

function groundLight(g,s){
  const {at,power,echo}=s
  if(s.far)return
  const origin=at(0,0,-.017)
  g.disk(origin,at.dir(.989,0,0),at.dir(0,.907,0),s.style.glass,.106+.293*power)
  if(echo<.005)return
  const count=s.simple?6:12
  for(let i=0;i<count;i++){
    const a=s.angle*.39+i*tau/count,r=.929+.128*cos(s.t*4.31+i)*s.move
    const x=cos(a),y=sin(a)
    const p=at(x*r,y*r,-.013)
    const tint=i%2===0?s.style.gem:lemon
    g.disk(p,at.dir(.41*x,.41*y,0),at.dir(-.156*y,.156*x,0),tint,.328*echo)
    g.glow(p,.146,tint,echo*.533)
  }
}

export function drawSkywheel(g,spot,c){
  const at=space(spot),v=spot.variation||1,mirror=!!g.view.mirror
  const far=!!c.far||mirror,simple=!!c.light||far
  const t=c.active?c.age:6,wind=(c.time||0)*(c.calm?.32:1)+.73*(spot.seed||0)
  const move=c.calm?.43:1
  const prev=c.previousAge
  const cross=Number.isFinite(prev)&&prev>=0&&prev<6?1-ease(t,0,.64):0
  const value=f=>cross?mix(f(t),f(t+prev),cross):f(t)
  const spin=a=>c.calm?tau*ease(a,0,5.59):
    tau*(ease(a,0,.812)+ease(a,1.128,1.979)+ease(a,2.37,3.281)+ease(a,3.21,5.693))
  // On a re-tap take the nearest complete revolution. The old hand and sparks
  // keep moving briefly while the new crank accelerates.
  const carry=cross?tau*round(spin(prev)/tau):0
  const angle=-.869+.037*sin(wind)*move+value(spin)+carry*(1-cross)
  const duet=Number.isFinite(prev)&&prev>=0&&prev<2.2
  const echo=duet?gate(t,0,.342,4.937,5.819)*move:0
  const charge=launches.map(a=>value(b=>gate(b,a-.351,a-.013,a+.035,a+.461)))
  const piston=launches.map(a=>move*value(b=>gate(b,a,a+.064,a+.089,a+.296)))
  const power=move*max(...charge,...launches.map(a=>value(b=>gate(b,a+.865,a+.94,a+.99,a+1.412))))
  const lights=[]
  const s={at,t,v,wind,far,simple,move,style:styles[v],angle,piston,charge,power,echo,calm:!!c.calm,
    view:{R:X,U:Z},
    tri:(a,b,d,col,k=1)=>g.tri(at(...a),at(...b),at(...d),col,k),
    quad:(a,b,d,e,col,k=1)=>g.quad(at(...a),at(...b),at(...d),at(...e),col,k),
    line:(a,b,w,col,k=1)=>g.line(at(...a),at(...b),w,col,k),
    glow:(p,r,col,k=1)=>g.glow(at(...p),r,col,k),
    halo:(p,r,col,k=1)=>lights.push([at(...p),r,col,k])
  }
  pedestal(s)
  lanterns(s)
  for(let i=0;i<3;i++)chimney(s,i)
  dial(s)
  g.flush(0)
  if(!far)g.disk(at(0,0,-.019),at.dir(.839,0,0),at.dir(0,.784,0),ink,.733)
  g.flush(1)
  groundLight(g,s)
  for(const args of lights)g.glow(...args)
  if(Number.isFinite(prev)&&t<1.69)wheelFireworks(s,prev+t,false,prev)
  wheelFireworks(s,t,duet)
  g.flush(2)
}

function chimney(s,i){
  const {base,panel}=s.style,[x,y,z]=mouths[i]
  const tint=fireColors(s.v)[i]
  const n=s.far?6:s.simple?9:16,r=i===2?.128:.101,k=s.piston[i]
  const top=z-.043*k
  function point(p){
    return [p[0]+(p[2]-z)*x*.55,p[1],p[2]]
  }
  const turned={quad:(a,b,c,d,t)=>s.quad(point(a),point(b),point(c),point(d),t)}
  const rows=s.far?[[r,.927,base],[r,top-.094,panel],[r*1.22,top-.041,gold],[r*1.22,top]]:
    [[r*1.174,.925,bronze],[r*1.186,1.064,panel],[r,1.115,base],[r,top-.152,brass],
     [r*1.08,top-.131,panel],[r*1.223,top-.076,copper],[r*1.322,top-.059,base],[r*1.322,top-.014,gold],
     [r*1.29,top,bronze],[r*.81,top-.012,ink],[r*.703,top-.069]]
  lathe(turned,x,y,rows,n)
  const throat=point([x,y,top-.071])
  const charge=s.charge[i]
  for(let j=0;j<n;j++){
    const pos=(a,d,h)=>point([x+d*r*cos(a),y+d*r*sin(a),top+h])
    const a=j*tau/n,b=a+tau/n
    s.tri(pos(a,.823,-.067),pos(b,.823,-.067),throat,blend(ink,tint,.092+.782*charge))
    if(!s.simple&&j%2===0){
      const u=pos(a,1.038,-.161),l=pos(a-.128,1.025,-.193),h=pos(a+.128,1.025,-.193)
      s.tri(u,l,h,gold)
      s.tri(l,h,pos(a,1.034,-.252),tint)
    }
  }
  const pilot=point([x,y,top+.022+.012*cos(2*s.wind+i)])
  s.halo(pilot,.138+.26*charge,tint,.654+.52*charge)
  if(!s.far){
    const hot=add(pilot,Z,.011)
    star(s,hot,.024+.021*charge,milk,1,s.wind*.46,.24,4)
    s.halo(hot,.068,lemon,1.016)
    if(!s.simple)for(let j=0;j<3;j++){
      const a=s.wind*1.48+i+j*2.093
      s.halo(offset(pilot,r*.57*cos(a),r*.41*sin(a),.048+.039*cos(a*2)),.039,tint,.613)
    }
  }
}
