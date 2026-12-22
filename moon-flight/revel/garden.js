// The night garden. A wooden plinth, glazed porcelain, brasswork and
// several separately hinged layers of silk petals surround a small light.
import {add,blend,mix,clamp,smooth} from '../sim.js'
import {vase,space,rod,pearl,gate,star,tau,Z} from './stagecraft.js'
import {ink,walnut,copper,gold,milk,lemon,lapis,jade,ice,rose,rouge,royal,pink,mint,lilac,noise} from './curio-craft.js'

const {cos,sin,exp,min,max,abs,sqrt,PI}=Math
const olive=[.029,.176,.058],lime=[.416,.816,.154],petrol=[.01,.095,.089],green=[.159,.56,.23]
const blush=[1.76,.491,.58],crimson=[.651,.012,.065],violet=[.11,.038,.573],shell=[1.83,1.39,.58]
const scale=(c,k)=>c.map(v=>v*k)
const styles=[
  {case:lapis,trim:rose,petal:crimson,edge:blush,spot:lemon},
  {case:petrol,trim:mint,petal:violet,edge:ice,spot:lilac},
  {case:rouge,trim:gold,petal:[1.16,.073,.318],edge:shell,spot:mint}
]
const amount=t=>gate(t,.16,1.5,4.38,5.89)
export function gardenState(c){
  const t=c.active?c.age:6
  const twin=c.active&&c.previousAge<2
  const before=c.active&&Number.isFinite(c.previousAge)?c.previousAge:6
  const bloom=mix(amount(before+t),amount(t),smooth(t/.93))
  return {t,bloom,twin,wind:c.time*(c.calm?.24:1),low:!!(c.light||c.far),far:!!c.far}
}
function dais(g,s,at,q,pal){
  const wide=s.variation===3
  const rows=[[.016,.439,ink],[.076,.452,walnut],[.095,.457,copper],[.128,.413,ink],
    [.359,.38,pal.case],[.418,.407,gold],[.467,.508,walnut],[.502,.494,copper],[.517,.43,ink],[.523,0,ink]]
  vase(g,s.p,rows,q.low?8:18,PI/18)
  const pot=wide?[[.5,.24,ink],[.57,.31,rouge],[.698,.521,rouge],[.767,.552,copper],[.788,.563,gold],
    [.819,.513,ink],[.789,.482,copper],[.786,.01,[.036,.26,.414]]]:
    [[.494,.184,ink],[.55,.218,gold],[.698,.312,pal.case],[.762,.328,pal.case],[.81,.296,copper],
      [.934,.175,pal.case],[.989,.111,pal.case],[1.035,.166,gold],[1.062,.16,copper],[1.069,.002,ink]]
  vase(g,s.p,pot,q.low?9:19)
  if(q.low)return
  // Brass petals inlaid on the curved ceramic body.
  for(let i=0;i<16;i++){
    const a=i*tau/16
    const o=(r,h,b=0)=>at(r*cos(a+b),r*sin(a+b),h)
    g.quad(o(.393,.136),o(.409,.241,-.127),o(.4,.349),o(.409,.241,.127),i%2?pal.case:copper)
    const dot=o(.414,.243)
    pearl(g,dot,[.023,.023,.029],i%2?pal.trim:gold,5)
    if(!wide)g.quad(o(.279,.657),o(.332,.743,-.123),o(.312,.805),o(.332,.743,.123),i%2?ice:gold)
    else g.line(o(.404,.619),o(.557,.759),.0065,gold)
  }
}
function leaf(g,at,o,a,size,h,low,tint=green){
  const f=at.dir(cos(a),sin(a)),r=at.dir(-sin(a),cos(a))
  const atLeaf=(t,x,z=0)=>add(add(add(o,f,t*size),r,size*x),Z,t*h+size*(.175*sin(t*PI)+z))
  let old=o,L=o,R=o
  const n=low?3:6
  for(let i=1;i<=n;i++){
    const t=i/n,w=.251*(sin(PI*t)**.82)
    const c=atLeaf(t,0),l=atLeaf(t,w,-w*.34),r=atLeaf(t,-w,-w*.34)
    g.quad(L,l,c,old,blend(olive,tint,t))
    g.quad(R,r,c,old,blend(petrol,tint,t*.688))
    if(!low)g.line(old,c,.0047,lime)
    L=l;R=r;old=c
  }
}
function petal(g,at,o,a,r,width,angle,color,edge,low){
  const f=at.dir(cos(a),sin(a)),side=at.dir(-sin(a),cos(a))
  const bend=.291+r*.112
  const n=low?3:6
  let L=o,M=o,R=o
  for(let i=1;i<=n;i++){
    const t=i/n,u=sin(PI*t)
    const span=width*powSilk(t)
    const radius=r*(.07+sin(angle)*t+.067*u)
    const lift=r*(cos(angle)*t-bend*u*.55+sin(angle)*.136*t*t)
    const m=add(add(o,f,radius),Z,lift)
    const offset=add(add(m,Z,span*.322),f,-span*.21)
    const l=add(offset,side,span),k=add(offset,side,-span)
    const tint=blend(color,edge,clamp((t-.13)*.96+.032*u,0,1))
    g.quad(L,l,m,M,tint)
    g.quad(R,k,m,M,scale(tint,.66))
    if(!low){
      g.line(L,l,.0029,edge)
      if(i>1&&i<5)g.line(M,m,.0024,pink)
    }
    L=l;M=m;R=k
  }
}
const powSilk=t=>sin(PI*t)**.57*(.64+.63*t)
function corolla(g,at,o,size,b,pal,low,lotus){
  const count=low?5:lotus?9:7
  for(let j=0;j<(low?2:3);j++){
    const k=b*(1-.23*j)
    const theta=lotus?.34+1.13*k:.28+.99*k
    for(let i=0;i<count;i++){
      const a=tau*(i+.48*j)/count
      const u=theta+.16*cos(i*7.31+j*2.64)
      const tint=blend(pal.petal,rose,(2-j)*.113)
      petal(g,at,o,a,size*(1-.172*j),size*(.295-.043*j),u,tint,pal.edge,low)
    }
  }
  const center=add(o,Z,size*.29)
  pearl(g,center,[size*.184,size*.184,size*.177],lemon,low?6:11)
  if(!low)for(let i=0;i<12;i++){
    const a=i*tau/12
    const bud=add(center,at.dir(cos(a),sin(a),.56+.24*cos(i*2.5)),size*.234)
    g.line(o,bud,.0048,gold)
    pearl(g,bud,[.012,.012,.018],shell,4)
  }
}
function pompom(g,at,o,size,b,pal,low,seed){
  const count=low?14:45,radius=size*(.483+.52*b)
  pearl(g,o,[radius*.89,radius*.88,radius*.91],pal.petal,low?6:11)
  for(let i=0;i<count;i++){
    const z=1-1.87*(i+.3)/count,a=i*2.39996+seed
    const m=sqrt(1-z*z)
    const n=at.dir(cos(a)*m,sin(a)*m,z)
    const x=at.dir(-sin(a),cos(a)),y=at.dir(-cos(a)*z,-sin(a)*z,m)
    const p=add(o,n,radius)
    const r=radius*(low?.54:.285)
    const tint=blend(pal.petal,i%4?[.42,.21,1.16]:[.069,.638,1.26],.12+.8*noise(i+seed))
    for(let j=0;j<4;j++){
      const phi=PI*j/2+seed
      const edge=(d,h,s)=>add(add(add(p,x,d*r*cos(phi+h)),y,d*r*sin(phi+h)),n,r*s)
      g.quad(p,edge(.72,-.77,.41),edge(1.04,0,.17),edge(.72,.77,.38),tint)
      if(!low)g.line(p,edge(.69,.02,.27),.0029,blend(tint,milk,.35))
    }
    const k=add(p,n,r*.34)
    g.line(k,add(k,n,.022),.0146,lemon)
  }
}

// Each branch has independent joints. The long top bud lags the others.
function stems(g,at,style,q,pal){
  const {low,bloom,wind}=q,lotus=style===3,cluster=style===2
  const tips=lotus?[[-.296,.026,1.13,.363],[.294,.064,1.42,.337]]:
    cluster?[[-.362,.041,1.34,.238],[.311,.059,1.463,.241],[.007,-.163,1.28,.204],[.039,.125,1.718,.278]]:
    [[-.458,.069,1.367,.294],[.366,.112,1.54,.332],[.046,-.164,1.284,.247],[-.138,.085,1.825,.371]]
  const spots=[]
  for(let i=0;i<tips.length;i++){
    const [x,y,z,r]=tips[i]
    const end=at(x+.029*sin(wind*1.73+i*2),y,z+.041*bloom+.018*cos(i+wind*2.11))
    let before=at(0,0,lotus?.762:1.048)
    const k=clamp(bloom*1.32-.088*i,0,1)
    const count=low?3:5
    for(let j=1;j<=count;j++){
      const t=j/count
      const p=blend(at(0,0,lotus?.762:1.048),end,t)
      const after=add(p,at.dir(.072*sin(i+8*t),.047*cos(PI*t+i),.043),sin(PI*t))
      rod(g,before,after,.026-.015*t,.021-.012*t,lotus?green:cluster?olive:walnut,low?4:7)
      if(j===2||(!low&&j===4))leaf(g,at,after,i*1.982+j*1.54,.224+.124*k,.064+.14*k,low,cluster?mint:green)
      before=after
    }
    const t={...pal}
    if(q.twin){t.petal=blend(pal.petal,[.197,.045,.765],.32);t.edge=blend(pal.edge,[.65,.61,1.26],.23)}
    if(cluster)pompom(g,at,end,r,k,t,low,i*1.23)
    else corolla(g,at,end,r,k,t,low,lotus)
    spots.push(add(end,Z,r*(cluster?.67:.34)))
  }
  if(lotus){
    for(let i=0;i<6;i++){
      const a=tau*i/6
      const o=at(.234*cos(a),.258*sin(a),.802+i*.006)
      leaf(g,at,o,a,.293,.022,low)
    }
  }
  return spots
}

function lattice(g,at,style,q,pal){
  const r=style===3?.72:.823
  const center=at(0,.226,style===3?1.143:1.244)
  const X=at.dir(1)
  const low=q.low
  const n=low?32:70
  // A lacquered backplate separates the paper petals from bright shop windows.
  const back=add(center,at.dir(0,.146,0))
  const inside=style===1?[.035,.022,.092]:style===2?[.009,.062,.067]:[.095,.017,.053]
  let prev=add(back,X,r)
  for(let i=1;i<=n;i++){
    const a=tau*i/n
    const p=add(add(back,X,cos(a)*r),Z,sin(a)*r)
    g.tri(back,prev,p,scale(inside,.62+.38*sin(a)))
    prev=p
  }
  if(!low)for(let i=0;i<49;i++){
    const a=tau*i/49,d=r*(.62+.262*noise(i*9.5))
    const p=add(add(center,X,d*cos(a)),Z,d*sin(a))
    star(g,p,.008+.015*noise(i),i%5?copper:gold,.77,a,.32,4,[X,Z])
  }
  g.ring(center,scale(X,r),[0,0,r],.014,copper,1,n)
  if(!low)g.ring(center,scale(X,r-.043),[0,0,r-.043],.0054,gold,1,n)
  for(const d of [-1,1]){
    const x=d*(r-.023)
    const h=center[2]-at()[2]
    const from=at(x,.203,h+.02)
    const end=at(x+.031*sin(q.wind*2+d),.085,h-.228)
    g.line(from,end,.0079,copper)
    g.lantern(end,.084,pal.trim,.34,q.low)
    if(!low)for(let i=-1;i<=1;i++){
      g.line(add(end,at.dir(i*.011,0,-.081)),add(end,at.dir(.012*i+.018*sin(q.wind*3+d),0,-.232)),.0059,gold)
    }
  }
}
function butterfly(g,at,o,c,t,i,size,low){
  const flutter=sin(t*12.61+i*2.38)
  const jaw=.72+.54*flutter
  const bank=sin(t*3.063+i)*.36,dir=.51*cos(t*2.1+i)
  const left=at.dir(cos(dir),sin(dir)),behind=at.dir(-sin(dir),cos(dir))
  const up=add(scale(Z,cos(bank)),left,sin(bank))
  const side=add(scale(left,cos(bank)),Z,-sin(bank))
  for(const sign of [-1,1]){
    const axis=add(scale(side,sign*cos(jaw)),behind,sin(jaw))
    const wing=(x,y)=>add(add(o,axis,size*x),up,size*y)
    for(const direction of [-1,1]){
      let a=wing(.02,0)
      const n=low?4:9
      for(let j=1;j<=n;j++){
        const u=j/n,a0=PI*u
        const x=sin(a0)**.81*(direction===1?1.12:.74)*(.95+.06*sin(5*a0))
        const z=direction*(.414*(1-cos(a0))+.034*cos(a0*6))
        const b=wing(x,z)
        const tint=blend(scale(c,.43),direction===1?gold:violet,u*.51)
        g.tri(o,a,b,tint)
        if(!low){
          g.line(a,b,.0048,ink)
          if(j%3===1)g.line(o,b,.0029,ink)
        }
        a=b
      }
    }
    if(!low){
      g.line(wing(.006,.19),wing(.22,.46),.0038,copper)
      pearl(g,wing(.774,.347),[.014,.014,.016],milk,4)
    }
  }
  g.line(add(o,up,-size*.3),add(o,up,size*.31),.011,copper)
}

export function drawGarden(g,s,c){
  const at=space(s),q=gardenState(c),pal=styles[s.variation-1]
  const {wind,bloom,t,twin,low,far}=q
  if(far){
    dais(g,s,at,q,pal)
    for(let i=0;i<3;i++){
      const o=at(.341*cos(i*2.39),0,1.276+.19*i)
      g.line(at(0,0,.77),o,.018,green)
      pearl(g,o,[.24,.22,.214],pal.trim,6)
    }
    g.flush(0)
    g.glow(at(0,0,1.56),1.74,pal.spot,.44)
    g.flush(2)
    return
  }
  dais(g,s,at,q,pal)
  lattice(g,at,s.variation,q,pal)
  const tips=stems(g,at,s.variation,q,pal)
  const drift=smooth((t-.7)*1.17)*smooth((5.57-t)*1.09)
  const flying=[]
  const n=low?3:twin?11:6
  if(drift)for(let i=0;i<n;i++){
    const a=t*(c.calm?.56:1.34)+i*2.3983
    const home=tips[i%tips.length]
    const p=at((.801+.23*sin(2.1*a))*cos(a),-.37+.284*sin(a),1.74+.47*sin(i*6.62+a*1.77)+.157*cos(a))
    const o=blend(home,p,drift),color=(i%2?pal.trim:(twin?mint:lemon))
    if(i%2===0||twin)butterfly(g,at,o,color,wind,i,(i%3===1?.126:.104)*drift,low)
    flying.push({o,color})
  }
  g.flush(0)
  const force=c.calm?.43:1
  for(const p of tips)g.glow(p,.259+.257*bloom,pal.spot,force*(.11+.18*bloom))
  for(const {o,color} of flying)g.glow(o,.172*drift,color,.412*drift*force)
  const count=low?12:twin?63:39
  for(let i=0;i<count;i++){
    const d=noise(i+4.48),phase=(d+wind*(.185+.06*d))%1
    const a=i*2.39996+wind*(.49+d*.53),r=(.416+d*.38)*(1+bloom*.54)
    const p=at(cos(a)*r,-.106+.369*sin(a),.634+phase*(1.28+.51*bloom))
    const k=sin(phase*PI)*(.23+.74*bloom)*force
    const tint=i%3?pal.trim:lemon
    if(!low&&i%6===0)star(g,p,.041,tint,k,a,.235,4)
    g.glow(p,.092+.07*d,tint,k)
  }
  g.flush(2)
}
