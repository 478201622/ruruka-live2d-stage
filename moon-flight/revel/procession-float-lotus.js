import {add,blend,clamp,mix} from '../sim.js'
import {tau,Z,gate} from './stagecraft.js'
import {ink,lemon,milk,gold,copper,frac,noise} from './curio-craft.js'
import {lathe,scale,offset} from './pavilions.js'
const {sin,cos,PI,max,exp}=Math
const signs=[-1,1]

// Two nested metal sleeves lift the bird while the cam turns. The upper
// crown, ankles and leg pins all use the same carriage datum.
function lift(s){
  const {z,tier,dye:d}=s
  const top=z-.447
  if(tier<2){
    lathe(s,0,0,[[.426,1.168,d.red],[.286,1.42,copper],[.168,top-.07,gold],
      [.268,top]],tier?8:5,d.red)
    return
  }
  lathe(s,0,0,[
    [.528,1.181,gold],[.553,1.219,d.wood],[.539,1.257,d.red],
    [.456,1.329,copper],[.391,1.369,d.shade],[.349,1.432]
  ],tier===3?24:14)
  lathe(s,0,0,[
    [.278,1.327,ink],[.254,1.493,copper],[.165,1.552,d.red],
    [.15,1.571,gold],[.109,1.576,lemon],[.109,top-.078,copper],
    [.193,top-.057,d.red],[.288,top-.038,gold],[.283,top]
  ],tier===3?14:9,d.wood)
  for(const side of signs){
    const a=[side*.318,0,1.398],b=[side*.295,0,top-.037]
    const k=.29+.254*(.661-(top-a[2]))
    const pivot=[side*k,0,mix(a[2],b[2],.5)]
    s.line(a,pivot,.035,copper);s.line(pivot,b,.027,gold)
    s.line(offset(pivot,0,-.044,0),offset(pivot,0,.044,0),.048,d.red)
  }
}

// Thin hammered leaves. Each half folds away from the central vein;
// the rim rolls up as the second whorl opens.
function petal(s,az,inner,i){
  const {tier,dye:d}=s
  const ping=.5+.5*cos(az*s.side-s.b/4)
  const light=ping**4*(.16+.39*s.stop+.42*s.lightUp)
  const theta=(inner?1.53:1.244)-s.open*(inner?.683:.853)+.047*cos(i*2.9+s.wind)*s.motion
  const l=inner?.723:.583,rise=l*sin(theta),reach=l*cos(theta)
  const span=tier===0?.713:tier===1?.546:.384
  const base=inner?.191:.345,foot=inner?1.398:1.342
  const pt=(u,v)=>{
    const curve=sin(PI*u),half=curve**.676
    const r=base+reach*u+curve*(inner?.045:.064)
    const z=foot+rise*u+.037*curve-.056*half*v*v+.061*light*u*u
    const a=az+v*half*span+.07*(inner?-1:1)*u*u
    return [r*cos(a),r*sin(a),z]
  }
  const n=[2,3,4,6][tier]
  for(let j=0;j<n;j++){
    const u=j/n,v=(j+1)/n,t=(u+v)*.5
    const start=inner?d.silk:d.shade,end=inner?d.edge:d.silk
    const col=blend(blend(start,end,t),milk,clamp(light*.45+.45*t**3,0,.86))
    const p=pt(u,0),q=pt(v,0)
    for(const side of signs){
      const a=pt(u,side),b=pt(v,side)
      s.quad(p,a,b,q,scale(col,side>0?1:.74))
      if(tier>1)s.line(a,b,.0065,inner?d.edge:gold)
      if(tier===3&&j>0&&j<n-1&&inner)
        s.line(pt(u,side*.672),pt(v,side*.672),.0038,d.silk)
    }
    if(tier===3)s.line(p,q,.0049,inner?milk:d.edge)
  }
  const tip=pt(1,0)
  if(tier>1){
    const pin=add(tip,Z,.043+.046*light)
    s.line(tip,pin,.0063,copper)
    s.line(pin,add(pin,Z,.029),.016,light>.5?milk:gold)
  }
  s.halo(tip,.115+light*.181,inner?d.edge:d.fire,.136+.642*light)
}

export function lotus(s){
  lift(s)
  for(let j=0;j<(s.tier?2:1);j++){
    const n=[6,7,10,12][s.tier]
    for(let i=0;i<n;i++){
      const az=tau*(i+j*.5)/n+.139*sin(s.b/8)*s.motion
      petal(s,az,j===1,i)
    }
  }
}

function paperBird(s,j){
  const {tier,side,age,flight,dye:d}=s
  const spin=side*(s.motion*2.1*age-.63)+j*PI
  const path=(u)=>{
    const a=spin-u*side
    return [(.512+.9*flight)*cos(a),(.445+.898*flight)*sin(a),
      2.024+flight*1.657+.157*sin(2*a+.77*j)-.161*u]
  }
  const center=path(0)
  const x=side*cos(spin),y=side*sin(spin),k=.282*flight
  const q=(u,v,z)=>offset(center,k*(u*x-v*y),k*(u*y+v*x),z*k)
  const wing=.626*sin(11.2*age*s.motion+j*1.332)
  const a=q(0,-.56,.011),b=q(0,.351,.063)
  const col=j?d.edge:milk
  for(const e of signs){
    const tip=q(e*.944,-.372,.315+wing),elbow=q(e*.436,.182,.157+.511*wing)
    const keel=q(e*.19,-.044,-.178),crown=q(e*.048,.485,.521)
    s.tri(b,elbow,keel,col)
    s.tri(keel,elbow,tip,scale(col,.742))
    s.tri(a,keel,tip,j?milk:d.silk)
    s.tri(q(0,-.886,.425),a,keel,gold)
    s.tri(keel,b,crown,col)
    s.tri(crown,b,q(0,.787,.377),gold)
    if(tier>=2)s.line(tip,elbow,.005*flight,lemon)
  }
  let last=center
  const n=[2,4,8,17][tier]
  for(let i=1;i<=n;i++){
    const u=i/(n+1),p=path(u*1.02*flight)
    const power=(1-u)*flight
    s.line(last,p,.013*power,col,.803*power)
    s.halo(p,.089,d.jewel,.74*power)
    last=p
  }
  s.halo(center,.234*flight,col,.413*flight)
}

// The bird's gear flings a handful of paper petals outward. Each has a
// different hang time, terminal drift and flutter. Only a new tap launches
// a large shower. A stationary solo releases a much smaller continuous one.
function shower(s,i,u,solo,power){
  if(u<.003||u>.998)return
  const {tier,dye:d,flight}=s
  const a=i*2.39996+.35*solo+s.side*.909,m=noise(i+7)
  const intensity=power*gate(u,0,.126,.694,1)
  if(intensity<.003)return
  const hi=solo?.714:1+.17*flight
  const r=.487+(1-exp(-u*3.3))*(.366+.96*m)*hi
  const sway=sin((u*17+5.64*m)*s.motion)
  const x=r*cos(a)+.119*sway,y=r*sin(a)-s.speed*.656*u*u
  const z=1.667+(4.32+.72*m)*hi*u-(5.501+.89*m)*hi*u*u
  const size=intensity*(.029+.029*m)*hi
  const point=(v,w,t=0)=>{
    const l=v*size,h=w*size
    return [x+l*cos(a)-h*sin(a),y+l*sin(a)+h*cos(a),z+size*t+h*.676*sway]
  }
  const tip=point(0,1.22,.64),start=point(0,-1.31,-.22)
  const color=i%3===0?milk:i%3===1?d.edge:d.silk
  s.quad(start,point(.711,.165),tip,point(-.689,.121,.116),color,.813*intensity)
  if(tier>1)s.line(start,point(0,.586,.344),size*.096,gold,.819*intensity)
  if(i%2===1||s.flight>.4)s.halo([x,y,z],.173,color,.284*intensity)
}

export function scatter(s){
  const n=max(1,Math.round([4,11,24,47][s.tier]*s.motion))
  if(s.stop>.003){
    for(let i=0;i<n*.38;i++)
      shower(s,i,frac(s.b/(tau*4)-noise(i+.586)),true,s.stop)
  }
  if(s.age>.001&&s.age<4.89){
    const count=n*(s.flight>.003?1.43:1)
    for(let i=0;i<count;i++){
      const delay=.111+noise(i+34)*2.066
      shower(s,i,(s.age-delay)/(1.809+.768*noise(i+526)),false,i<n?1:s.flight)
    }
  }
  if(s.flight>.007){
    paperBird(s,0)
    paperBird(s,1)
  }
}
