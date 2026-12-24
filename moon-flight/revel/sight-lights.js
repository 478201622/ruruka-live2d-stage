import {star,tau} from './stagecraft.js'
import {lathe,scale} from './pavilions.js'
import {sides,gold,paper,cream,brass,ink,red,wine,ice,blossom} from './market-craft.js'

const {sin,cos,PI,abs}=Math
const azure=[.146,.756,1.756],violet=[.626,.336,1.94],mist=[1.119,1.621,2.184],navy=[.041,.025,.119]
const teal=[.063,.789,.674],amber=[2.188,.506,.059],saffron=[1.391,.147,.043]

// Creased wings use real rotating surfaces. Their veins converge at the
// thorax so they stay aligned when photographed from above.
const wing=[[.042,.048],[.34,.578],[.817,.99],[.994,.973],[.923,.517],[.782,.196],[.524,.052],
  [.735,-.162],[.841,-.518],[.713,-.741],[.352,-.89],[.112,-.645],[.024,-.117]]
function butterfly(s,o,r,a,t,moon){
 const tint=moon?teal:violet,edge=moon?gold:ice
 const c=cos(a),v=sin(a)
 const p=(x,y,z)=>[o[0]+r*(x*c-z*v),o[1]+r*y,o[2]+r*(z*c+x*v)]
 const spread=.189+.803*(.5+.5*sin(t))* (moon?.886:1)
 for(const e of sides){
   const m=(x,z,d=0)=>p(e*x*cos(spread),x*sin(spread)+d,z)
   const n=wing.length
   for(let i=0;i<n;i++){
     const [x,z]=wing[i],[u,h]=wing[(i+1)%n]
     const A=m(x,z),B=m(u,h),C=m(x*.83,z*.83),D=m(u*.83,h*.83)
     s.tri(o,C,D,scale(i<6?tint:azure,.686+.237*sin(i*2.43)))
     s.quad(A,B,D,C,navy)
     if(i%2===0&&!s.low)s.line(o,C,.013*r,edge)
     s.line(A,B,.016*r,edge)
   }
   const eye=m(.596,.468,-.023)
   star(s,eye,.179*r,cream,1,.236,.277,4)
   if(!s.low){
     star(s,m(.442,-.39,-.017),.156*r,edge,1,.176,.498,5)
     s.path([p(0,0,.28),p(.06*e,-.023,.431),p(.209*e,0,.586)],.024*r,brass)
   }
   if(moon)s.path([m(.43,-.64),m(.42,-1.074),m(.626,-1.364)],.031*r,teal)
 }
 s.line(p(0,0,-.521),p(0,0,.343),r*.07,navy)
 s.ball(p(0,0,.207),[.116*r,.092*r,.13*r],edge,7)
 s.glow(o,r*1.481,moon?teal:violet,.234)
}

function bell(s,x,y,z,r,tone,t){
 const d=sin(t)*r*.126,b=x+d
 const h=u=>z+u*r
 s.line([x,y,h(1.828)],[b,y,h(1.084)],.039*r,brass)
 lathe(s,b,y,[[.891*r,h(-.617),gold],[.891*r,h(-.502),brass],[.681*r,h(-.341),tone],
   [.601*r,h(.492),brass],[.424*r,h(.781),gold],[.21*r,h(.894)]],s.low?7:14,brass)
 s.ring([b,y,h(-.214)],[r*.671,0,0],[0,r*.671,0],r*.036,gold,1,12)
 s.ball([b,y,h(.968)],[.19*r,.19*r,.216*r],gold,7)
 s.ball([b,y,h(-.688)],[.28*r,.279*r,.281*r],gold,8)
 s.line([b,y,h(-.742)],[b+d,y,h(-1.332)],.073*r,red)
 for(const e of sides)s.line([b+d,y,h(-1.303)],[b+2*d+.08*e*r,y,h(-1.72)],r*.058,red)
 star(s,[b,y-.679*r,z+.108*r],.357*r,cream,1,0,.361,4)
 s.glow([b,y,z-.441*r],r*1.802,gold,.263)
}

export function moth(s,q){
 // Bell ornaments stay fixed to the surveyed bridge finial even in a gust.
 const [x,y,z]=s.at.local([44.486,31.68,9.373])
 s.path([[x,y,z],[x,y,z+.718],[x+.349,y,z+.695]],.021,brass)
 bell(s,x+.331,y,z+.436,.143,teal,q.k*3.271)
 butterfly(s,[0,0,0],.291,.269*sin(s.t*1.676),s.t*3.997+q.k*4,true)
 if(!s.low)for(let j=0;j<14;j++){
   const u=(s.t*.32+j*.27)%1
   const p=[.318*sin(j*2.49)+.096*u,.056,-.127-.38*u]
   star(s,p,.021*sin(PI*u)*(.5+q.k),j%2?cream:ice,1,j)
 }
}

export function butterflies(s,q){
 const n=s.far?4:7
 for(let j=0;j<n;j++){
   const a=j*tau/n+s.t*(.841+.026*j)
   const r=.694+.133*sin(3*a+q.k)
   const p=[r*cos(a),r*sin(a),.284*sin(a*3+.227*s.t)+.171*cos(a)+.061*q.k]
   butterfly(s,p,.137-.019*(j%3),.424*sin(a*.95),s.t*8.57+j*5.433,false)
   if(!s.low)for(let i=0;i<4;i++){
     const b=a-.082*(i+1),h=p[2]-.029*i
     star(s,[r*cos(b),r*sin(b),h],.021-.003*i,(i+j)%2?ice:violet,1,b)
   }
 }
}

export function skyChimes(s,q){
 const base=.611+q.k*.421
 for(let j=-1;j<=1;j++){
   const x=.818*j,y=.336*abs(j),z=-.226*abs(j)
   const tint=[azure,gold,violet][j+1]
   bell(s,x,y,z,.316,tint,s.t*2.471+j)
   const top=[x,y,z+.577]
   star(s,top,.095,cream,1,.21,.366,5)
   s.glow(top,.438,tint,.529)
   s.flush(0)
   for(let i=0;i<3;i++){
     const f=(s.t*.599+i/3+j*.096+1)%1
     const r=.298+f*1.236,u=[r,0,0],v=[0,r*.927,r*.19]
     s.ring([x,y,z-.128-f*.246],u,v,.017,tint,sin(PI*f)*.837*base,s.low?12:36)
   }
   s.flush(1)
 }
}

// Two red and honey lanterns play scissors and paper. Each arm pivots at its
// paper seam, with the fingers unfolding only during the decisive beat.
export function lanternGame(s,q){
 const {k}=q
 for(const e of sides){
   const x=e*.359,y=.031*e,t=s.t*2.814+e*.513,z=.034*sin(t)+.047*k
   const tint=e<0?saffron:amber
   s.line([x,y,z+.303],s.at.local([-5.876,35.897+e*.401,8.952]),.014,brass)
   const rows=[[-.342,.109,ink],[-.303,.124,red],[-.269,.195,tint],[-.158,.227,tint],
     [.132,.227,tint],[.236,.201,tint],[.289,.113,wine],[.334,.113]]
   lathe(s,x,y,rows.map(([h,r,c])=>[r,z+h,c]),s.low?8:16,brass)
   if(!s.low)for(const h of [-.247,-.183,-.122,.096,.161,.206,.245]){
     const r=abs(h)>.22?.206:.227
     s.ring([x,y,z+h],[r,0,0],[0,r,0],.004,brass,1,14)
   }
   for(const h of [-.291,.302])s.line([x-.117,y-.147,z+h],[x+.117,y-.147,z+h],.009,gold)
   for(const i of sides){
     const u=x+i*.082
     const wink=k>.7&&i===1&&e===1
     if(wink)s.path([[u-.024,y-.249,z+.017],[u,y-.251,z+.027],[u+.028,y-.249,z+.018]],.008,wine)
     else{
       s.oval(u,y-.221,z+.025,.022,.043,ink,10)
       s.oval(u-.006,y-.223,z+.048,.008,.011,cream,7)
     }
     s.oval(x+i*.144,y-.192,z-.019,.034,.021,red,8)
     if(!s.low)s.ball([x+i*.064,y,z-.338],[.054,.047,.048],wine,7)
   }
   s.path([[x-.04,y-.238,z-.018],[x,y-.243,z-.044],[x+.04,y-.238,z-.018]],.008,wine)
   blossom(s,x,y-.21,z+.181,.067,cream,e*.7)
   const tassel=x+.049*sin(t*.781)
   s.line([x,y,z-.31],[tassel,y,z-.487],.024,red)
   s.line([x+.171*e,y,z-.127],[x+.239*e,y,z-.021+.036*sin(t)],.026,wine)
   const ox=x-e*.214,oz=z-.105+.108*k+.061*sin(t*2.071)*(1-k)
   s.line([x-e*.13,y-.15,z-.106],[ox,y-.247,oz],.024,brass)
   s.ball([ox,y-.271,oz],[.071,.053,.079],paper,8)
   if(k>.069){
     const n=e<0?2:4
     for(let j=0;j<n;j++){
       const a=(j-(n-1)*.5)*(e<0?.753:.393)
       const tip=[ox+.144*k*sin(a),y-.288,oz+.166*k*cos(a)]
       s.line([ox,y-.286,oz],tip,.018,cream)
       if(!s.low)s.ball(tip,[.018,.018,.018],cream,6)
     }
   }
   s.glow([x,y-.119,z],.493,tint,.314)
 }
 if(k>.04){
   star(s,[0,-.316,.224],.091*k,gold,1,.278)
   s.glow([0,-.316,.224],.237*k,gold,.399)
 }
}

export function jellyfish(s,q){
 const t=s.t*.976,k=q.k,pulse=sin(t*2.301)
 const r=.392+.044*pulse
 const point=(a,v)=>[r*cos(a)*cos(v),r*sin(a)*cos(v),.047+.368*sin(v)-.041*pulse+.019*cos(a*8)*cos(v)]
 const n=s.low?12:30
 // Light from the internal star comes through the two transparent layers.
 s.ball([0,0,.159],[.164,.164,.113],azure,11)
 star(s,[0,-.168,.186],.126,cream,1,t*.439,.414,5)
 s.glow([0,-.176,.182],.372,ice,.487)
 for(let j=0;j<9;j++){
   const u=j*tau/9,rr=r*(j%2?.515:.886)
   const strand=f=>[rr*cos(u)+.086*f*sin(f*5.38-t*3.257+j),rr*sin(u)+.057*f*sin(t*3.011+j),
     .036-f*(.444+.146*cos(j*3.42)+.064*k)-.039*pulse]
   const count=s.low?5:12
   for(let i=0;i<count;i++)s.line(strand(i/count),strand((i+1)/count),.018*(1-.56*i/count),j%2?ice:violet)
   const tip=strand(1)
   s.ball(tip,[.026,.026,.031],ice,6)
   if(!s.low)s.glow(tip,.081,ice,.463)
 }
 for(let j=0;j<n;j++){
   const a=j*tau/n,b=(j+1)*tau/n
   s.line(point(a,0),point(b,0),.011,ice)
   if(!s.low&&j%3===0){
     const p=point(a,.436+.21*cos(t+j))
     star(s,p,.024,cream,1,t)
     s.glow(p,.096,ice,.361)
   }
 }
 s.flush(0)
 for(const back of [true,false]){
   for(let j=0;j<n/2;j++){
     const a=j*tau/n+(back?0:PI),b=a+tau/n
     const rows=s.low?3:7
     for(let i=0;i<rows;i++){
       const h=i*PI/(2*rows),v=(i+1)*PI/(2*rows)
       const tint=back?navy:i>rows*.7?mist:i<2?azure:ice
       s.quad(point(a,h),point(b,h),point(b,v),point(a,v),tint,back?.349:.272+.178*abs(cos(a)))
     }
   }
 }
 // The torii forecourt has a mirrored stone floor. A thin blue tide reaches
 // the gate, ripples and recedes without altering the harbour water level.
 const z=1.152-q.p[2]
 s.disk([0,0,z],[1.81,0,0],[0,1.241,0],azure,.484)
 for(let j=0;j<3;j++){
   const u=(t*.446+j/3)%1,r=.294+u*.859
   s.ring([0,0,z+.009],[r,0,0],[0,r*.826,0],.011,ice,.616*sin(PI*u),s.low?12:34)
 }
 s.flush(1)
 s.glow([0,0,.139],.999,azure,.334)
 if(!s.low)for(let i=0;i<26;i++){
   const u=(t*.424+i*.354)%1,a=i*2.392
   const p=[.938*cos(a),.721*sin(a),z+u*.845]
   star(s,p,.027*sin(PI*u),i%3?ice:mist,1,a)
 }
}
