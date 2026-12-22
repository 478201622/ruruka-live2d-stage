import {add,sub,unit,blend} from '../sim.js'
import {cross} from '../ornaments.js'
import {pearl,rod,star,tau,X,Z} from './stagecraft.js'
import {lathe,offset} from './pavilions.js'
import {arc,up,plate,polar,around,noise,frac,ink,walnut,gold,lemon,copper,scarlet,rose,lapis,royal,ice,frost,milk,jade,amber} from './curio-craft.js'
const {sin,cos,PI,sqrt,abs}=Math
const O=[0,0,.95],radius=.336,ground=.763
const snow=[1.376,1.712,2.112],fir=[.013,.202,.193]

function snowBase(s,col){
  const n=s.simple?10:18
  const bands=[[.306,-.067,ink],[.316,.053,gold],[.289,.078,lapis],[.233,.206,copper],[.228,.233,col],
    [.228,.477,gold],[.248,.508,lapis],[.327,.622,copper],[.328,.679,col],[.306,.731,gold],[.284,.752]]
  lathe(s,0,0,bands,n,snow)
  plate(s,[0,0,.751],.278,.012,snow,frost,n)
  if(s.simple)return
  for(let i=0;i<n;i++){
    const theta=tau*i/n
    const p=(z,r=.233,a=theta)=>[r*cos(a),r*sin(a),z]
    const u=[-sin(theta),cos(theta),0]
    const b=p(.334,.242),v=add(b,u,.033)
    s.line(p(.219),p(.481),.005,copper)
    s.tri(p(.583,.306),p(.715,.318,theta-.139),p(.715,.318,theta+.139),ice)
    if(i%2===1){
      star(s,b,.067,milk,1,.501,.379,6,[u,Z])
      star(s,p(.334,.248),.029,royal,1,.501,.441,6,[u,Z])
    }else{
      s.tri(v,add(b,u,-.033),p(.283,.24),gold)
      s.tri(v,add(b,u,-.033),p(.407,.24),copper)
    }
    for(let j=0;j<3;j++){
      const a=theta+j*.039
      s.line(p(.674,.334,a),p(.534+.061*sin(4*i+j),.337,a),.006,j===1?milk:ice)
    }
  }
}
function tree(s,x,y,h,seasonal){
  const n=s.simple?5:8
  lathe(s,x,y,[[h*.088,ground,walnut],[h*.069,ground+h*.342]],n)
  for(let j=0;j<3;j++){
    const r=h*(.327-.062*j),z=ground+h*(.157+.224*j)
    lathe(s,x,y,[[r,z,fir],[r*.888,z+h*.057,seasonal?rose:snow],[.004,z+h*.394]],n)
    if(s.simple)continue
    for(let i=0;i<4;i++){
      const a=tau*i/4+j
      const p=[x+r*.922*cos(a),y+r*.922*sin(a),z+h*.056]
      star(s,p,.021*h,j%2?lemon:scarlet,1,a,.763,4)
    }
  }
  star(s,[x,y,ground+h],h*.073,lemon,1,PI/2,.521,5)
}
function castle(s,glow){
  for(let j=-1;j<=1;j++){
    const x=j*.116,y=j?-.064:.019,w=j?.061:.078
    const z=ground+(j?.161:.271),n=s.simple?6:10
    const roof=j?.141:.193
    lathe(s,x,y,[[w,ground,[.362,.548,.826]],[w,z-.025,lapis],[w*1.316,z,royal],
      [w*1.195,z+.028,snow],[.002,z+roof]],n,gold)
    for(let i=0;i<5;i++){
      const a=i*tau/5+.278
      const p=[x+w*1.012*cos(a),y+w*1.012*sin(a),z-.086]
      s.line(p,up(p,.036),.009,lemon)
      if(!s.simple)s.halo(p,.048,lemon,.556+glow*.256)
    }
    const pole=[x,y,z+roof]
    if(j===0){
      const tip=up(pole,.056)
      s.line(pole,tip,.003,copper)
      s.tri(tip,up(tip,-.041),offset(tip,.074,.018*sin(s.wind*3),-.013),scarlet)
    }else star(s,pole,.018,gold,1,.215,.419,5)
  }
  tree(s,-.144,.082,.253,false)
  tree(s,.157,.088,.176,false)
}
function snowman(s,x,y,k,awake){
  const p=(a,b,z)=>[x+a*k,y+b*k,ground+z*k]
  const ball=(o,r,c)=>{
    const n=r*k<.032?(s.simple?4:5):s.simple?6:k<.6?8:10
    pearl(s,o,[k*r,k*r,k*r],c,n,null,n>8?6:n>5?4:3)
  }
  ball(p(0,0,.112),.131,snow)
  ball(p(0,0,.273),.098,frost)
  lathe(s,x,y,[[.111*k,ground+.188*k,scarlet],[.108*k,ground+.223*k]],10,scarlet)
  s.line(p(.037,-.101,.221),p(.07,-.128,.127),.018*k,scarlet)
  for(const e of [-1,1]){
    ball(p(e*.035,-.093,.293),.009,ink)
    const a=p(e*.088,0,.141),b=p(e*.191,-.017,.192+awake*(.039+e*.041*sin(s.wind*4)))
    s.line(a,b,.008*k,walnut)
    ball(b,.025,scarlet)
  }
  for(let j=0;j<2;j++)ball(p(0,-.128,.14-j*.066),.011,lapis)
  rod(s,p(0,-.095,.267),p(.024,-.156,.251),k*.016,.002,amber,6)
  lathe(s,x,y,[[.108*k,ground+.326*k,royal],[.104*k,ground+.353*k,lapis],[.066*k,ground+.418*k]],10,royal)
  ball(p(0,0,.429),.033,milk)
}
function village(s,glow,wake){
  if(s.variation===1)castle(s,glow)
  else if(s.variation===2){
    tree(s,.002,.073,.442,true)
    tree(s,-.142,.047,.246,false)
    tree(s,.164,.032,.246,false)
    snowman(s,-.069,-.089,.531,wake)
    snowman(s,.088,-.092,.435,wake)
  }else{
    tree(s,.137,.081,.308,false)
    tree(s,-.146,.049,.234,false)
    snowman(s,-.017,-.038,.958,wake)
  }
}

// Draw the back of the shell first, then the front. Opaque miniatures have
// already written depth. Grazing angles pick up more sky than the centre.
function glassBall(s,wake){
  const f=unit(sub(s.eye,O)),u=unit(cross(abs(f[2])>.98?X:Z,f)),v=unit(cross(f,u))
  const n=s.far?10:s.simple?16:28,bands=s.far?4:s.simple?8:14
  const at=(angle,theta)=>add(polar(O,radius*sin(theta),angle,u,v),f,radius*cos(theta))
  let last
  for(let j=bands;j>=0;j--){
    const theta=PI*j/bands,row=[]
    for(let i=0;i<n;i++)row.push(at(tau*i/n,theta))
    if(last){
      const tangent=sin(theta+PI*.5/bands)**8
      const alpha=.043+.248*tangent
      for(let i=0;i<n;i++){
        const k=(i+1)%n
        const tint=blend(lapis,ice,.256+.482*tangent+.214*sin(tau*i/n))
        s.quad(last[i],last[k],row[k],row[i],tint,alpha)
      }
    }
    last=row
  }
  arc(s,O,radius*.993,.004,frost,n,0,tau,u,v,.833)
  if(s.far)return
  for(const [a,b,e,w] of [[1.977,2.482,1.014,.009],[2.547,2.716,1.014,.005],[4.94,5.793,1.232,.005]]){
    const m=s.simple?4:9
    for(let i=0;i<m;i++){
      const p=j=>at(a+(b-a)*j/m,e)
      s.line(p(i),p(i+1),w*(.358+.642*sin(PI*(i+.5)/m)),milk,.739)
    }
  }
  for(const a of [2.437,5.729]){
    const p=at(a,1.428)
    star(s,p,.024+.009*sin(s.wind*2+a),milk,.789,a,.279,4,[u,v])
    s.halo(p,.094,ice,.342+.287*wake)
  }
}
function littleSnow(s,wake){
  for(let j=0;j<(s.simple?13:43);j++){
    const h=noise(s.seed+j*8),y=frac(s.wind*.142+noise(s.seed+j+98))
    const a=j*2.323+s.wind*(.342+.138*h)+wake*(2+.7*y)
    const r=sqrt(1-(2*y-1)**2)*(.207+.091*h)
    const p=around(O,r,a,.296-.581*y)
    if(p[2]<ground)continue
    const k=sin(PI*y)*(.546+.241*wake)
    star(s,p,.005+.006*h,j%2?milk:frost,k,a,.599,4,[s.R,s.U])
  }
}
function snowflake(s,o,r,a,c,k,branches){
  if(!branches){
    star(s,o,r,c,k,a,.326,4,[s.R,s.U])
    return
  }
  for(let i=0;i<6;i++){
    const angle=a+tau*i/6
    const p=q=>polar(o,q*r,angle,s.R,s.U)
    s.line(o,p(1),.05*r,c,k)
    const q=p(.592)
    for(const d of [-1,1])s.line(q,polar(q,r*.317,angle+.924*d,s.R,s.U),r*.035,c,k)
  }
}
function snowSwirl(s,wake,burst,glint){
  if(!wake)return
  const count=s.far?6:s.simple?48:s.calm?92:148
  const pinkSnow=s.variation===2
  const drift=s.wind*.468+wake*.874+burst*.82
  for(let i=0;i<count;i++){
    const seed=i*17+s.seed
    const u=noise(seed),p=noise(seed+2)
    const t=frac(noise(seed+11)+s.wind*(.231+.156*u)+burst*.138)
    const a=tau*p+drift*(.483+.419*u)+.277*sin(6*t+i)
    const r=(.318+1.937*sqrt(u))*wake
    const z=1.167+wake*(1.264-2.376*t)
    const point=[r*cos(a)+wake*.135*sin(i+drift+5*t),.786*r*sin(a),z]
    const k=wake*sin(PI*t)*(.623+.271*p)
    const color=pinkSnow&&i%3===0?rose:i%2?milk:frost
    const etched=!s.simple&&i%10===0
    const size=(.009+.024*noise(seed+6))*(etched?2.74:1)
    snowflake(s,point,size,drift+i,color,k,etched)
    if(!s.simple&&i%4===1)s.halo(point,size*3.42,color,k*.519)
  }
  // A bell opens a short-lived crown of six large crystals.
  if(glint>0&&!s.simple)for(let i=0;i<6;i++){
    const a=tau*i/6+drift*.592
    const p=around(O,.573+.282*(1-glint),a,.688+.183*sin(3*a))
    const c=pinkSnow&&i%2?rose:ice
    snowflake(s,p,.116,a,c,glint*.912,true)
    s.halo(p,.264,c,glint*.353)
  }
}
export function snowGlobe(s){
  const wake=s.cue(.007,1.142,4.359,5.661)
  const glint=s.cue(.573,1.08,1.283,1.958)+s.cue(3.264,3.451,3.565,4.188)
  const burst=s.cue(1.814,2.581,3.272,4.568)
  if(s.far){
    lathe(s,0,0,[[.296,-.064,copper],[.233,.149,lapis],[.262,.639,gold],[.281,.76]],6,snow)
    lathe(s,0,0,[[.169,.762,royal],[.028,1.141]],6,ice)
  }else{
    snowBase(s,[lapis,jade,royal][s.variation-1])
    village(s,glint,wake)
    s.glass.push(()=>littleSnow(s,wake))
  }
  s.glass.push(()=>glassBall(s,wake))
  s.spark.push(()=>snowSwirl(s,wake,burst,glint))
  s.halo(up(O,.151),.472,ice,.144+.286*glint)
}
