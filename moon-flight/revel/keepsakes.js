import {add,sub,blend,unit,smooth,clamp,random,rad,angle} from '../sim.js'
import {times,cross} from '../ornaments.js'
import {space,vase,rod,pearl,gate,star,wave,sea,ice,gold,milk,sakura,lilac,Z,tau} from './stagecraft.js'
import {mascot} from './smallfolk.js'
import {fish} from './whale.js'
import {coatFor,drawGoldfish} from './pond-fish.js'
import {crane} from './origami.js'

const {abs,sin,cos,floor,min,max,exp,PI}=Math
const cedar=[.519,.218,.069],straw=[1.23,.747,.296],forest=[.036,.164,.17],earth=[.277,.076,.033],night=[.033,.028,.079]
const jade=[.123,.745,.46],berry=[1.92,.175,.322],scarlet=[1.058,.039,.057],cream=[1.42,1.099,.755]
const shades=[gold,sakura,lilac,sea,ice]
const directions=[1,-1]
const tiny=(g,o,r,c,n=7)=>pearl(g,o,[r,r,r],c,n)

function base(g,s,at,c,r=.37,h=.33,hue=scarlet){
  const n=c.light?10:18
  vase(g,at(),[[-.04,r*.73],[h*.12,r*.72,night],[h*.17,r*.79,straw],
    [h*.23,r*.703,earth],[h*.79,r*.76,hue],[h*.83,r*.86,gold],
    [h*.94,r,night],[h*.984,r,cedar],[h,r*.949,straw],[h,0,earth]],n)
  const m=c.light?6:10
  for(let j=0;j<m;j++){
    const a=j*tau/m,p=g.around(at(),r*.753,a,h*.507)
    const x=[-sin(a),cos(a),0]
    star(g,p,h*.151,straw,1,j*.17,.48,j%2?4:5,[x,Z])
  }
  g.flush(0)
  if(!g.view.mirror&&!s.rail){
    g.disk(at(0,0,.006),at.dir(r*1.78),at.dir(0,r*1.58),[.006,.004,.024],.61)
    g.flush(1)
  }
}

function coin(g,o,r,t,dy){
  const x=[cos(t),sin(t),0],y=[-sin(t),cos(t),0]
  const ring=(j,k)=>add(add(o,x,cos(tau*j/16)*r*k),Z,sin(tau*j/16)*r*k*1.39)
  for(let j=0;j<16;j++){
    const a=ring(j,1),b=ring(j+1,1)
    g.tri(a,b,o,j%3===0?gold:straw)
    g.line(a,b,r*.069,gold)
  }
  for(const i of directions)star(g,add(o,y,i*r*.041),r*.72,dy,1,0,.32,4,[x,Z])
}
function petStand(g,s,c,at){
  const t=c.time,a=c.age,pet=s.kind==='cat',index=s.variation
  const active=c.active?gate(a,0,.39,4.11,5.88):0,encore=c.previousAge<2.27
  const skip=c.calm?.38:1,low=c.light,dy=shades[index%5]
  const breed=pet?['calico','calico','cat','calico','fox','cat'][index]:'rabbit'
  const hue=pet?[scarlet,scarlet,forest,night,scarlet,forest][index]||forest:forest
  base(g,s,at,c,.438,.362,hue)
  vase(g,at(0,0,.364),[[0,.327],[.044,.361,scarlet],[.074,.322,berry],[.079,.067,scarlet],[.079,0,berry]],low?9:16)
  // Give every stop a different little present on the rim.
  const wave=active*(.52+.46*sin(9.64*a))
  const cheer=active*(.45+.39*cos(9.64*a))
  const bounce=active*skip*max(0,sin(a*6.43))**2
  const yaw=s.yaw+9*sin(t*1.34)+active*sin(a*4.86)*13
  mascot(g,at(0,.014,.433),yaw,breed,{s:pet?.955:.848,t:t+s.seed,wave:wave+.16,hop:bounce*.139,cheer,
    look:.24*sin(t*1.86),low,bib:pet?scarlet:index%2?jade:berry,squint:bounce*.94})
  if(pet){
    const home=at(-.139,-.143,.743+bounce*.13)
    coin(g,home,.089,-s.yaw*rad+.21+.29*wave,scarlet)
    if(index===2||index===5){
      for(let j=0;j<5;j++){
        const u=j*tau/5
        tiny(g,at(.17+.039*cos(u),-.053,.941+.039*sin(u)+.135*bounce),.032,dy,6)
      }
    }
  }else{
    // Lacquer tray, steaming green cup and tri-colour dumplings.
    vase(g,at(-.22,-.153,.437),[[0,.035],[.021,.058,night],[.112,.074,jade],[.119,.072,gold],[.116,0,forest]],10)
    const start=at(.115,-.176,.456),end=at(.314,-.142,.841)
    g.line(start,end,.008,cream)
    for(let j=0;j<3;j++)tiny(g,blend(start,end,.34+j*.239),.054,[jade,cream,sakura][j],9)
  }
  const halos=[]
  if(active>0){
    const n=encore?11:7
    for(let i=0;i<n;i++){
      const age=a-i*(encore?.117:.2),u=age/3.42
      if(u<0||u>1)continue
      const f=gate(u,0,.19,.76,1)*active
      const ang=(1.03*u+.11*i)*tau
      const r=.307+.79*sin(PI*u),o=at(cos(ang)*r,sin(ang)*r*.45,1.031+u*1.042*skip+.296*sin(ang*2))
      if(pet){
        if(encore&&i%2===1)fish(g,o,at.dir(cos(ang),sin(ang),.127),.383*f,dy,sin(12*a))
        else coin(g,o,.113*f,-s.yaw*rad+4.32*age,scarlet)
      }else{
        const tint=[jade,cream,sakura][i%3]
        tiny(g,o,.123*f,tint,9)
        for(const d of directions){
          tiny(g,add(o,at.dir(d*.043*f,-.112*f,.016*f)),.012*f,night,5)
          if(encore)tiny(g,add(o,at.dir(d*.069*f,0,.086*f)),.052*f,cream)
        }
      }
      halos.push([o,.225,pet?gold:dy,f*.53])
    }
  }
  g.flush(0)
  for(const q of halos)g.glow(...q)
  if(!pet){
    for(let i=0;i<9;i++){
      const u=(t*.439+i/9)%1
      g.glow(at(-.22+.049*sin(10*u+t),-.158,.56+.361*u),.118,milk,(1-u)*.18)
    }
  }
  g.flush(2)
}
function koiWell(g,s,c,at){
  const a=c.age,t=c.time,k=c.active?gate(a,0,.55,4,5.92):0,low=c.light
  const p=at(0,0,.554),tint=s.variation%2?gold:sea
  base(g,s,at,c,.375,.421,forest)
  vase(g,at(0,0,.416),[[0,.199],[.012,.327,night],[.036,.37,straw],[.104,.43,cedar],
    [.131,.442,gold],[.178,.45,earth],[.18,.434,cream],[.124,.399,forest],[.124,0,[.022,.219,.381]]],low?12:24)
  const list=[]
  for(let i=0;i<4;i++){
    const u=t*.77+tau*i/4,r=.219+.066*sin(2*t+i)
    const o=at(r*cos(u),r*sin(u),.585+.015*sin(4*t+i))
    const dir=at.dir(-sin(u),cos(u),0)
    if(!i&&c.returning){
      if(!(k&&c.partner==='lady_koi'&&a<4.17))drawGoldfish(g,o,dir,.294,c.returning,t,low,{size:.294,mark:c.returnMark})
    }else if(s.id==='fish1'&&!low)drawGoldfish(g,o,dir,.206,['gold','sakura','koi','star'][i],t+i)
    else fish(g,o,dir,.177,i%2?berry:milk,sin(11*t+i))
  }
  if(k>0){
    const n=c.previousAge<2.5?13:8
    for(let i=0;i<n;i++){
      const u=(a-.121*i)/4.17
      if(u<0||u>1)continue
      const f=gate(u,0,.24,.78,1)*k
      const path=q=>{
        const angle=tau*(q*1.73+i/n),r=.19+f*(.91+.36*sin(i*21))
        return at(cos(angle)*r,sin(angle)*r*.636,.574+sin(PI*q)*(1.28+.376*sin(2*angle+i))*(c.calm?.5:1))
      }
      const o=path(u),col=(i+s.variation)%4?i%2?berry:gold:milk
      const dir=sub(path(u+.012),o)
      if(!i&&c.returning&&c.partner==='lady_koi'){
        drawGoldfish(g,o,dir,.294+.36*f,c.returning,t,low,{size:.294+.36*f,mark:c.returnMark})
        list.push({u,path,tint:coatFor(c.returning).glaze})
      }else{
        fish(g,o,dir,f*.522+.13,col,sin(a*13+i))
        list.push({u,path,tint:i%2?tint:sakura})
      }
    }
  }
  g.flush(0)
  for(const {path,u,tint:color} of list){
    let p=path(u)
    g.glow(p,.367,color,k*.64)
    for(let j=1;j<=(low?4:12);j++){
      const y=j/(low?4:12),q=path(max(0,u-y*.13))
      g.glow(q,.113,color,k*.63*(1-y))
      g.line(p,q,.012,color,(1-y)*k);p=q
    }
  }
  for(let j=0;j<3;j++){
    const f=(t*.437+j/3)%1
    wave(g,p,.38*f,.006,sea,(1-f)*.85,24)
  }
  g.glow(p,.771,sea,.42)
  g.flush(2)
}
function paperBirds(g,s,c,at){
  const a=c.age,t=c.time,dy=shades[(s.variation+1)%5]
  const op=c.active?gate(a,0,.56,4.48,5.61):0
  base(g,s,at,c,.342,.459,night)
  // A lacquer letterbox whose two leaves fold back to release the paper.
  const v=(x,y,z)=>at(x,y,z+.464)
  for(const d of directions){
    const x=d*.314,y=d*.204
    g.quad(v(x,-.201,.02),v(x,.201,.02),v(x,.2,.24),v(x,-.2,.24),earth)
    g.quad(v(-.31,y,.02),v(.31,y,.02),v(.31,y,.24),v(-.31,y,.24),scarlet)
    for(const h of [.01,.22])g.line(v(-.312,y,h),v(.312,y,h),.012,straw)
    const h=.241+.291*sin(op*2.208),p=x-d*.312*cos(op*2.208)
    g.quad(v(x,-.205,.24),v(x,.204,.24),v(p,.204,h),v(p,-.205,h),night)
    g.line(v(p,-.205,h),v(p,.204,h),.016,gold)
    g.line(v(x,-.204,.24),v(p,-.205,h),.015,straw)
    star(g,v(.184*d,-.209,.133),.071,cream,1,.2,.41,5,[at.dir(1),Z])
  }
  g.line(v(0,-.21,.198),v(0,-.214,.064),.031,gold)
  const perch=at(0,0,.892+.031*cos(t*2.5)+op*.534)
  crane(g,perch,s.yaw+127+.23*sin(t)/rad+op*74,.267+.155*op,.47*sin(t*4.76),milk)
  const rays=[]
  for(let i=0;i<(c.previousAge<2.3?15:10);i++){
    const u=(a-.365-i*.109)/3.94
    if(u<=0||u>=1)continue
    const flight=f=>{
      const x=(i%2?1:-1)*f*2.68+.6*sin(f*7+i)*sin(PI*f)
      const h=sin(PI*f*.84)*(1.41+.465*sin(i*3.12+f*6))
      return at(x,f*(.6+.63*sin(i)),.74+h+.26*f)
    }
    const q=flight(u),k=gate(u,0,.14,.69,1)*op
    crane(g,q,angle(q,flight(u+.01)),k*(.141+.055*sin(i)),sin(12*a+i),i%2?dy:cream)
    rays.push({q,flight,u,k})
  }
  g.flush(0)
  for(const {q,flight,u,k} of rays)for(let j=1;j<=9;j++){
    const f=j/9,p=flight(max(0,u-.116*f))
    g.glow(p,.089,dy,k*(1-f))
  }
  g.glow(perch,.364,gold,.31)
  g.flush(2)
}
function wishingLights(g,s,c,at){
  const a=c.age,t=c.time,op=c.active?gate(a,0,.49,4.96,5.95):0
  const indoor=s.variation===1,rail=s.rail
  const Y=rail?.189:0
  const h=rail?.166:.629
  if(!rail)base(g,s,at,c,.317,h,scarlet)
  else{
    rod(g,at(0,0,-.104),at(0,.103,.147),.04,.027,cedar)
    rod(g,at(0,.097,.122),at(0,.211,.166),.04,.027,gold)
  }
  const o=at(0,Y,h+.211)
  const tint=shades[(s.variation-1)*2]
  const row=(r,j,z)=>g.around(o,r,tau*j/6+s.yaw*rad,z)
  for(let j=0;j<6;j++){
    g.quad(row(.147,j,-.19),row(.147,j+1,-.19),row(.174,j+1,.18),row(.174,j,.18),blend(tint,milk,j%2?.47:.69))
    g.line(row(.147,j,-.21),row(.176,j,.18),.013,earth)
    g.line(row(.182,j,.18),row(.182,j+1,.18),.018,straw)
    g.tri(row(.226,j,.183),row(.226,j+1,.183),add(o,Z,.291),forest)
    g.line(row(.226,j,.183),add(o,Z,.294),.008,straw)
  }
  tiny(g,add(o,Z,.31),.041,gold)
  const spots=[]
  if(op>0)for(let i=0;i<(c.light?11:24);i++){
    const u=(a-.16-.088*i)/3.28
    if(u<0||u>1)continue
    const f=gate(u,0,.119,.75,1),w=tau*(i*.618+.25*u)
    const r=min(1,u*3.8)*(.62+.68*sin(i)**2)*(rail?.64:1)
    const z=h+.417+(indoor||rail?1.53:4.17)*u
    const p=at(r*cos(w),Y+r*sin(w),z)
    const size=(.071+.023*sin(31*i))*f
    const color=i%4===1?gold:tint
    g.lantern(p,size,color,w,true)
    spots.push([p,size,color,f])
  }
  g.flush(0)
  g.glow(o,.86,tint,.36+.121*sin(t*2.31))
  for(const [o,r,tint,f] of spots)g.glow(o,r*4.89,tint,f*.72)
  if(!c.far)for(let i=0;i<14;i++){
    const u=(t*.43+i*.179)%1,w=tau*(u+i*.368),r=.281+.153*cos(i*3.33)
    const p=at(cos(w)*r,Y+sin(w)*r,h+u*.79)
    g.glow(p,.074,gold,.97*sin(u*PI))
  }
  g.flush(2)
}
function astrolabe(g,s,c,at){
  const a=c.age,t=c.time,k=c.active?gate(a,0,.72,4.61,5.81):0
  const o=at(0,0,.915+.08*k)
  base(g,s,at,c,.349,.516,forest)
  for(let j=0;j<3;j++){
    const p=t*(.58+j*.161)+j*1.63+k*PI,A=at.dir(.296*cos(p),.296*sin(p),.027)
    g.ring(o,A,[0,0,.327],.012,j%2?gold:straw,1,26)
    const q=add(o,A,sin(t+j))
    tiny(g,add(q,Z,.32*cos(t+j)),.045,shades[j+2],6)
  }
  pearl(g,o,[.17,.17,.17],ice,c.light?8:14)
  g.flush(0)
  g.glow(o,.68,sea,.62)
  if(!k){g.flush(2);return}
  const tint=shades[s.variation]
  for(let i=0;i<21;i++){
    const u=(a*.63+i*.618)%1,h=.146+u*3.4
    const theta=i*2.17+t*.86
    const p=at(.27*cos(theta)*(1+u),.27*sin(theta),h+.85)
    g.glow(p,.194,tint,k*(1-u))
  }
  g.flush(2)
}

// The sky ribbons are local to the skyline above a telescope. A distant,
// curved strip of emissive veils and long, individually timed shooting stars.
export function nightSky(g,s,c){
  if(!c.active)return
  const a=c.age,at=space(s),lite=c.light,soft=c.calm?.46:1
  const k=gate(a,.16,1.27,4.21,5.93)*soft
  const n=lite?47:106,layers=lite?5:9
  const t=c.time*(c.calm?.26:1)
  const head=s.variation===2?1.82:1.24
  // Smooth vertex colours carry rays through an irregular curtain. Keep the
  // lowest edge perfectly soft rather than a row of rectangular billboards.
  for(let j=0;j<2;j++){
    const base=s.variation===3?lilac:j?ice:sea
    let row=null
    for(let i=0;i<=n;i++){
      const x=i/n,q=(x-.5)*2.69+j*.14
      const phase=sin(x*15-t*.93)+sin(x*23+t*.62)*.28
      const span=10.2+j*5+phase*.81
      const p=.48+.24*sin(71*x+.96*t)+.15*sin(x*138+t*.41)+.13*sin(x*253-t*.93)
      const f=k*sin(PI*x)*p*head
      const column=[]
      for(let u=0;u<=layers;u++){
        const h=u/layers,hh=h**1.48
        const point=at(sin(q)*span,cos(q)*span,3.25+j*1.34+phase*.82+hh*(4.91+1.43*cos(19*x+t)))
        const dye=blend(base,s.variation===1?lilac:sakura,hh)
        const a=f*.39*(1-hh)**2*smooth(hh*12)
        column.push([point,dye,a])
        if(row&&u){
          const a=row[u-1],b=column[u-1],c=column[u],d=row[u]
          if(g.point)for(const v of [a,b,c,c,d,a])g.point(...v)
          else g.quad(a[0],b[0],c[0],d[0],dye,c[2])
        }
      }
      row=column
    }
  }
  const rng=random(s.seed)
  for(let i=0;i<(lite?12:37);i++){
    const u=(a-.22-i*.106)/1.21
    const x=26*rng()-8,z=6.6+8*rng(),y=9+8*rng()
    if(u<=0||u>1)continue
    const brightness=k*sin(PI*u)
    const color=i%2?milk:ice
    const p=(f)=>at(x-9*f,y-2*f,z-6*f)
    const o=p(u)
    g.glow(o,.591,color,brightness)
    for(let j=0;j<12;j++)g.line(p(u-.024*j),p(u-.024*(j+1)),.019*(1-j/16),color,brightness*(1-j/12))
  }
  g.flush(2)
}
export function drawKeepsake(g,s,c){
  const at=space(s)
  if(c.far){
    const x=at(0,0,s.rail?.286:.61)
    if(!s.rail)rod(g,s.p,x,.217,.181,earth,5)
    g.lantern(x,.164,shades[s.seed%5],.1,true);g.flush(0)
    g.glow(x,.54,gold,.381);g.flush(2);return
  }
  if(s.animal)petStand(g,s,c,at)
  else if(s.kind==='fish')koiWell(g,s,c,at)
  else if(s.kind==='crane')paperBirds(g,s,c,at)
  else if(s.kind==='lantern')wishingLights(g,s,c,at)
  else if(s.kind==='starfall')astrolabe(g,s,c,at)
}
