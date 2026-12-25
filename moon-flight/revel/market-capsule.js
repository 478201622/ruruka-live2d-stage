// A clockwork dispenser. The bank of two-tone shells, the clear curved
// housing and the brass meridians share a centre. The handle drives a
// physical delivery chute; only the world transaction decides the prize.
import {smooth,mix} from '../sim.js'
import {counterLayout} from '../stalls/registry.js'
import {box,lathe,scale} from './pavilions.js'
import {star,tau,rod} from './stagecraft.js'
import {ink,brass,gold,paper,cream,night,ice,pink,sides,crest} from './market-craft.js'

const {sin,cos,PI,abs}=Math
const navy=[.013,.018,.094],blue=[.03,.094,.319],azure=[.013,.328,.756]
const silver=[.717,1.512,1.883],peach=[2.481,.689,.259],ruby=[.644,.021,.084]
const paint=[pink,[.015,1.079,.927],peach,[.477,.158,1.549],azure,[1.904,.203,.201]]
const phase=(t,a,b)=>smooth((t-a)/(b-a))
const globe=1.741
const shells=[
 [-.195,-.02,-.467],[.06,-.07,-.454],[.302,.012,-.419],
 [-.3,.116,-.267],[-.046,.133,-.242],[.216,.142,-.262],
 [-.403,-.136,-.254],[-.153,-.19,-.237],[.102,-.22,-.24],[.364,-.148,-.225],
 [-.446,.092,-.044],[-.19,.147,-.018],[.066,.171,-.019],[.338,.141,-.034],
 [-.5,-.104,-.026],[-.266,-.239,-.021],[-.014,-.259,-.04],[.24,-.247,.004],[.468,-.116,-.025],
 [-.324,.124,.197],[-.065,.185,.198],[.195,.136,.202],
 [-.37,-.133,.179],[-.109,-.131,.174],[.131,-.163,.194],[.353,-.095,.208],
 [-.209,.017,.391],[.04,.06,.401],[.241,-.01,.389]
]

export function capsuleMotion(age=4,calm=false){
 const stroke=phase(age,0,.71),feed=phase(age,.525,.815),roll=phase(age,.799,1.064)
 const split=phase(age,1.04,1.36)*(1-phase(age,2.81,3.24))
 const drop=phase(age,3.24,3.54)
 const hop=(calm?.014:.054)*abs(sin(roll*PI*1.541))*(1-roll)
 return {
   crank:stroke*tau,agitate:sin(stroke*PI)*(calm?.22:1),
   x:mix(-.312,0,roll),y:-.563-.195*roll,
   z:1.012-.395*feed-.188*roll+hop-.316*drop,
   radius:.137*phase(age,.47,.576)*(1-drop),
   turn:-roll*5.4-.861*feed+.112,
   split
 }
}

function egg(s,x,y,z,r,tint,turn,split=0,detail=false){
 const n=detail?17:s.low?5:8
 const C=cos(turn),S=sin(turn)
 for(const e of sides){
   // Open the capsule about two opposite lips. A rolled-open egg has a
   // visible dark interior as the two hemispheres separate on the tray.
   const a=e*split*1.284,c=cos(a),b=sin(a)
   const map=(u,d,h)=>{
     const v=c*u+b*h+.91*e*split*r,w=c*h-b*u+.38*split*r
     return [x+C*v-S*w,y+d,z+S*v+C*w]
   }
   const shade=e<0?[1.136,1.048,.904]:tint
   const profile=s.low&&!detail?[[.99,.025],[.839,.572],[0,1]]:
     [[.99,.025],[.914,.376],[.598,.796],[0,1]]
   const pt=(j,p)=>map(p[0]*r*cos(j*tau/n),p[0]*r*sin(j*tau/n),p[1]*r*e)
   for(let i=0;i<n;i++){
     for(let j=1;j<profile.length;j++){
       const a=profile[j-1],b=profile[j]
       const k=.624+.19*cos((i+.5)*tau/n+2.214)+.144*j*e
       if(!b[0])s.tri(pt(i,a),pt(i+1,a),pt(i,b),scale(shade,k))
       else s.quad(pt(i,a),pt(i+1,a),pt(i+1,b),pt(i,b),scale(shade,k))
     }
     if(detail||e>0)s.line(pt(i,profile[0]),pt(i+1,profile[0]),r*.044,detail?gold:navy)
     if(split>.002)s.tri(pt(i,profile[0]),pt(i+1,profile[0]),map(0,0,0),scale(shade,.32))
   }
   if(!s.low&&e===1){
     s.line(map(-r*.43,-r*.769,r*.457),map(-r*.239,-r*.742,r*.649),r*.082,cream)
     if(detail)star(s,map(0,-r*.922,r*.28),r*.264,gold,1,.113,.423,5)
   }
 }
}

function flywheel(s,x,y,z,r,a){
 const ring=(ratio,w,c,depth=0)=>s.ring([x,y-depth,z],[r*ratio,0,0],[0,0,r*ratio],w,c,1,s.low?12:28)
 const p=(u,d,h)=>[x+r*(u*cos(a)-h*sin(a)),y-r*d,z+r*(h*cos(a)+u*sin(a))]
 s.oval(x,y+.011,z,r,r,navy,s.low?12:25)
 ring(.98,.018,brass);ring(.877,.008,gold)
 for(let i=0;i<18;i++){
   const t=i*tau/18+a
   const q=k=>[x+r*cos(t)*k,y-.011,z+r*sin(t)*k]
   s.line(q(i%3?.718:.613),q(.824),.009,i%3?brass:cream)
 }
 const left=p(-.598,.144,0),right=p(.598,.144,0)
 rod(s,left,right,r*.132,r*.132,gold,7)
 for(const u of [-.593,.593]){
   const o=p(u,.214,0)
   s.ball(o,[.049,.043,.049],brass,8)
   if(u>0){
     rod(s,o,p(u,.426,0),.025,.032,gold)
     s.ball(p(u,.479,0),[.048,.047,.048],ruby,9)
     s.ball(p(u-.04,.647,.065),[.014,.008,.012],cream,6)
   }
 }
 s.oval(x,y-.059,z,.092,.092,brass)
 s.oval(x,y-.064,z,.079,.079,azure)
 star(s,[x,y-.071,z],.069,cream,1,a+PI*.5,.447,5)
}

function pedestal(s,m){
 const low=s.low
 box(s,0,0,.008,.778,.595,.115,navy)
 box(s,0,0,.106,.789,.579,.055,brass)
 box(s,0,.019,.16,.711,.542,.954,blue)
 box(s,0,-.524,.165,.654,.018,.913,night)
 box(s,0,-.538,.267,.531,.008,.254,navy)
 box(s,0,-.551,.481,.541,.02,.064,brass)
 for(const e of sides){
   box(s,e*.667,-.413,.133,.046,.146,.976,brass)
   box(s,e*.668,-.566,.22,.024,.016,.731,azure)
   if(!low)for(let i=0;i<4;i++){
     const h=.302+i*.178
     star(s,[e*.668,-.587,h],.033,i%2?cream:gold)
   }
   box(s,e*.559,-.593,.206,.045,.098,.308,blue)
   box(s,e*.559,-.607,.487,.047,.109,.033,gold)
 }
 // The chute is a recessed, dark channel with polished rims.
 box(s,-.301,-.543,.561,.221,.012,.518,ink)
 for(const e of sides){
   const x=-.312+e*.168
   s.line([x,-.581,1.059],[x,-.582,.582],.017,brass)
   if(!low)for(let j=0;j<4;j++)s.line([x,-.597,.646+j*.086],[x+.023*e,-.598,.685+j*.086],.008,paper)
 }
 box(s,-.312,-.58,1.012,.211,.079,.086,brass)
 box(s,-.312,-.658,1.028,.176,.011,.043,navy)
 box(s,-.312,-.674,1.046,.12,.009,.009,gold)
 for(let i=0;i<2;i++){
   const z=.753+i*.092
   s.path([[-.389,-.582,z],[-.312,-.582,z-.043],[-.235,-.582,z]],.012,azure)
 }
 // A flared receiving tray leads the viewer's eye to the prize.
 box(s,0,-.643,.173,.508,.212,.094,brass)
 box(s,0,-.654,.261,.483,.232,.034,navy)
 box(s,0,-.883,.193,.5,.025,.106,blue)
 for(const e of sides){
   box(s,e*.489,-.708,.218,.017,.185,.117,brass)
   s.line([.046*e,-.923,.247],[.453*e,-.923,.247],.006,gold)
 }
 star(s,[0,-.924,.248],.05,gold,1,0,.42,5)
 const [handle]=counterLayout('capsule')
 flywheel(s,handle.x,handle.y,handle.z,.239,.444-m.crank)
 lathe(s,0,0,[[.659,1.068,navy],[.748,1.107,brass],[.72,1.166,blue],[.634,1.219]],low?12:27,night)
 for(const e of sides){
   box(s,.802*e,.116,.055,.048,.067,2.374,navy)
   box(s,.802*e,.053,.084,.012,.011,2.25,brass)
   for(const z of [.046,.987,2.128,2.317])box(s,.802*e,.116,z,.067,.086,.047,brass)
 }
}

function tank(s,m){
 const {t,low,far}=s
 const n=low?12:30,z=globe
 const point=(u,v)=>[.761*cos(u)*cos(v),.643*sin(u)*cos(v),z+.694*sin(v)]
 // The rear hemisphere reads as indigo even through the brightly lit window.
 for(let j=0;j<(n>>1);j++){
   const a=PI*j/(n>>1),b=PI*(j+1)/(n>>1)
   for(let k=0;k<5;k++){
     const v=-.95+k*.435
     s.quad(point(a,v),point(b,v),point(b,v+.435),point(a,v+.435),navy)
   }
 }
 for(const [i,[x,y,h]] of shells.entries()){
   if(far&&y>0)continue
   const shake=m.agitate
   const rise=abs(sin(t*12+i*2.535))*(.043+((i*7)%5)*.009)*shake
   const r=.108+((i*13)%5)*.003
   const angle=sin(i*3.527)*1.214+.581*shake*cos(t*15+i)
   egg(s,x+.047*shake*sin(t*13.1+i),y+.023*shake*cos(t*16+i),z+h+rise,r,paint[(i*5+(i>>2))%paint.length],angle)
 }
 // Brass meridians and a jewelled crown turn this into a little orrery.
 const arc=(i,r,d)=>[r*cos(i*tau/n),d,z+r*.938*sin(i*tau/n)]
 for(const r of [.779,.744])for(let j=0;j<n;j++)s.line(arc(j,r,.041),arc(j+1,r,.041),r>.76?.022:.009,r>.76?brass:gold)
 const top=2.321
 lathe(s,0,0,[[.416,top-.043,brass],[.443,top-.018,blue],[.426,top+.038,brass],[.352,top+.097]],low?10:21,brass)
 for(const e of sides){
   const x=e*.803
   s.oval(x,-.029,z,.123,.123,brass)
   s.oval(x,-.039,z,.108,.108,azure)
   star(s,[x,-.05,z],.097,cream,1,.142+e*(.22*t+m.crank),.374,6)
   s.glow([x,-.057,z],.172,ice,.373)
 }
 // A tilted star track, interrupted behind the globe.
 const path=a=>[.939*cos(a),.686*sin(a),z+.159*sin(a)+.323*cos(a)]
 for(let j=0;j<n;j++){
   const a=tau*j/n,b=tau*(j+1)/n
   s.line(path(a),path(b),.009,brass)
   if(!low&&j%3===0)s.line(path(a),path(a+.076),.011,gold)
 }
 for(let j=0;j<3;j++){
   const a=j*tau/3+s.t*.476+m.crank
   const p=path(a)
   s.ball(p,[.036,.036,.036],gold,7)
   star(s,p,.081,j%2?ice:cream,1,a,.259)
   s.glow(p,.192,ice,.368)
 }
 crest(s,'星軌ガチャ',-.071,2.563,1.349,.398,night)
 for(const e of sides){
   const x=.817*e
   s.line([x,.086,2.322],[x,.093,2.62],.018,brass)
   star(s,[x,-.011,2.567],.109,gold,1,.393,.498,6)
   star(s,[x,-.027,2.567],.071,ice,1,.393,.506,6)
   star(s,[x,-.035,2.567],.042,cream)
   s.glow([x,-.051,2.565],.228,ice,.411)
 }
 s.flush(0)
 if(far)return
 // Tint the transparent front only. A Fresnel-like rim keeps the centre
 // clear so the individual toy shells remain visible from the whole street.
 for(let j=0;j<(n>>1);j++){
   const a=PI+PI*j/(n>>1),b=PI+PI*(j+1)/(n>>1)
   const rows=low?5:12
   for(let k=0;k<rows;k++){
     const v=-.95+k*1.989/rows,w=v+1.99/rows
     const strength=1+sin(.5*(a+b))*cos(.5*(w+v))
     s.quad(point(a,v),point(b,v),point(b,w),point(a,w),silver,.041+.224*strength*strength)
   }
 }
 for(const [a,v,w,weight] of [[3.901,.074,.653,.021],[3.776,.105,.567,.007],[5.532,-.631,-.068,.012]]){
   for(let j=0;j<10;j++){
     const u=mix(v,w,j*.1),k=mix(v,w,(j+1)*.1)
     s.line(point(a,u),point(a,k),weight*sin((j+.5)*PI/10),cream,.851)
   }
 }
 s.flush(1)
}

export function capsuleBooth(s,pulse){
 const m=capsuleMotion(pulse?.age,s.calm)
 pedestal(s,m)
 tank(s,m)
 if(m.radius<.002)return
 let seed=0
 for(const c of pulse.item||'')seed+=c.codePointAt(0)
 const color=paint[seed%paint.length]
 egg(s,m.x,m.y,m.z,m.radius,color,m.turn*(1-m.split),m.split,true)
 if(m.split>.012){
   const k=m.split,top=m.z+.343*k,p=[m.x,m.y-.108,top]
   const a=s.t*1.867
   star(s,p,.163*k,gold,1,a,.434,5)
   star(s,[p[0],p[1]-.014,top],.111*k,cream,1,a,.398,5)
   s.glow(p,.575*k,color,.794)
   s.glow(p,.367*k,cream,.676)
   for(let j=0;j<12;j++){
     const angle=j*2.397+.42*sin(s.t*1.036+j*4),r=(.18+.069*(j%4))*k
     const v=[m.x+r*cos(angle),m.y-.109,top+sin(angle)*r*.626]
     star(s,v,(.012+.009*(j%3))*k,j%2?ice:paper,1,angle,.341)
   }
 }
}
