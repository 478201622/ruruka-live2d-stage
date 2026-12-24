// The rain procession uses the existing mirrored paving. The other two
// silhouettes are suspended far enough above the bridge and dance pavilion
// to leave the lanterns and performers below them visible.
import {smooth,blend} from '../sim.js'
import {rod,star,tau} from './stagecraft.js'
import {lathe,scale} from './pavilions.js'
import {sides,ink,wine,red,gold,brass,paper,cream,ice,night,pink,blossom} from './market-craft.js'

const {sin,cos,abs,PI}=Math
const violet=[.536,.22,1.892],azure=[.017,.385,1.38],aqua=[.039,1.872,2.439]
const lavender=[1.54,.914,2.629],canopy=[.814,.017,.083],saffron=[2.358,.304,.054],silk=[1.687,.761,.391]

function paperLight(s,x,y,z,r,tint,n=9){
 const rows=[[.536,-1.36,ink],[.536,-1.159,brass],[.798,-1.034,tint],[1,-.636,tint],
   [1,.62,tint],[.812,1.084,brass],[.531,1.172,ink],[.531,1.34]]
 lathe(s,x,y,rows.map(([a,h,c])=>[r*a,z+r*h,c]),n,brass)
 if(!s.low)for(const u of [-.502,.503])
   s.ring([x,y,z+r*u],[r,0,0],[0,r,0],.018*r,brass,1,n)
 s.line([x,y,z-r*1.237],[x+.12*r*sin(s.t+x),y,z-r*1.913],r*.082,red)
 s.glow([x,y-r*.88,z],r*2.854,tint,.343)
}

function foxMask(s,x,y,z,tilt,bride){
 const p=(u,d,h)=>[x+u*cos(tilt)-h*sin(tilt),y+d,z+h*cos(tilt)+u*sin(tilt)]
 s.ball([x,y,z],[.208,.162,.219],cream,11)
 s.ball(p(0,-.122,-.086),[.119,.089,.112],paper,8)
 for(const e of sides){
   const a=p(.043*e,-.086,.139),b=p(.206*e,-.049,.021)
   const tip=p(.216*e,-.082,.291)
   s.tri(a,b,tip,paper)
   s.tri(b,p(.211*e,.041,.078),tip,silk)
   s.tri(p(.084*e,-.104,.141),p(.184*e,-.094,.087),p(.191*e,-.099,.242),canopy)
   s.path([p(.04*e,-.179,.018),p(.089*e,-.17,.003),p(.139*e,-.134,.034)],.01,wine)
   for(let j=0;j<2;j++)s.line(p(.115*e,-.164,-.045-.028*j),p(.176*e,-.121,-.016-.028*j),.008,red)
   s.line(p(.071*e,-.144,.092),p(.126*e,-.134,.13),.011,bride?gold:red)
 }
 s.ball(p(0,-.218,-.063),[.026,.017,.018],wine,6)
 star(s,p(0,-.166,.087),.046,bride?gold:red,1,.02,.369)
 if(bride)blossom(s,x+.173,y-.153,z+.099,.08,pink)
}
function bridalParasol(s,x,y,z){
 const n=s.low?10:20
 const o=[x,y+.21,z+.891]
 const tip=(j,k=1)=>[x+.664*k*cos(tau*j/n),y+.21+.646*k*sin(tau*j/n),o[2]-.206*k+.09*k*sin(tau*j/n)]
 rod(s,[x+.14,y+.107,z-.277],o,.018,.014,brass,6)
 for(let i=0;i<n;i++){
   const a=tip(i),b=tip(i+1),c=tip(i,.831),d=tip(i+1,.831)
   s.tri(o,c,d,i%2?canopy:red)
   s.quad(a,b,d,c,brass)
   s.line(o,a,.006,wine)
   s.line(a,b,.006,gold)
   if(!(i%4))s.line(a,[a[0],a[1],a[2]-.113],.008,paper)
 }
 s.ball(o,[.061,.059,.048],gold,7)
}

export function weddingLine(s,q){
 const dresses=[]
 for(let j=-2;j<=2;j++){
   const bride=!j,t=s.t*3.916+j*1.672,step=sin(t)
   const x=j*.589+.026*step,y=.184*abs(j)+.093*sin(s.t*1.347+j*.588)
   const z=(bride?.396:.311)+.038*abs(step)
   const tint=bride?paper:j%2?canopy:night
   const side=j>0?1:-1
   foxMask(s,x,y,z,step*.116,bride)
   if(bride)bridalParasol(s,x,y,z)
   for(const e of sides){
     const h=-.736+.071*Math.max(0,e*step)
     s.ball([x+.091*e,y-.092+.108*e*step,h],[.086,.121,.058],ink,7)
     const shoulder=[x+.092*e,y,z-.239]
     const hand=[x+e*.24,y-.178,z-.336+(e===side?.151*q.k:.018)*sin(t*.524)]
     rod(s,shoulder,hand,.103,.084,tint,6)
     s.ball(hand,[.046,.041,.043],bride?cream:paper,6)
     if(e===side){
       const [u,d,w]=hand
       s.line(hand,[u+.038*e,d-.014,w-.191],.009,gold)
       paperLight(s,u+.038*e,d-.014,w-.303,.09,bride?red:gold)
     }
   }
   const belt=z-.502
   lathe(s,x,y,[[.164,belt-.056,brass],[.162,belt+.052]],9,gold)
   blossom(s,x,y-.165,belt,.053,bride?red:cream)
   dresses.push([x,y,z,tint])
 }
 s.flush(0)
 const cloth={quad:(a,b,c,d,col)=>s.quad(a,b,c,d,col,.746)}
 for(const [x,y,z,c] of dresses){
   lathe(cloth,x,y,[[.242,-.691,gold],[.244,-.649,c],[.158,z-.546,c],[.151,z-.417,c],[.19,z-.287,c],[.102,z-.176]],11)
   s.disk([x,y,-.794],[.357,0,0],[0,.264,0],gold,.473)
 }
 s.flush(1)
 if(!s.low)for(let i=0;i<19;i++){
   const u=(s.t*.617+i*.719)%1
   const p=[2.011*cos(2.415*i),.593*sin(1.294*i),u*1.946-.782]
   star(s,p,.026*sin(PI*u),i%2?gold:paper,1,i+u)
 }
}

// Height, fullness and displacement flow continuously down the spine.
function cloudBody(t,k){
 const lift=u=>.541*sin(1.472*t-5.729*u)*u+.873*k*u*u
 const side=u=>.233*cos(.677*t+3.537*u)+.454*sin(1.187*t-5.164*u)*u
 const at=(u,y,z)=>[10.126*(u-.5),y+side(u),z+lift(u)-.218]
 const skin=(u,a,gap=0)=>{
   const h=1.826*Math.sqrt(Math.max(0,sin(PI*u)))*(1.522-1.421*u)*(.98-.451*smooth((u-.5)/.32))
   return at(u,(h*.824+gap)*cos(a),(h*.896+gap)*sin(a))
 }
 return {at,skin}
}

export function skyWhale(s,q){
 const {at,skin}=cloudBody(s.t,q.k)
 const count=s.low?16:30,n=s.low?10:18
 for(let i=0;i<count;i++){
   const u=i/count,v=(i+1)/count
   for(let j=0;j<n;j++){
     const a=tau*j/n,b=tau*(j+1)/n
     const l=sin(.5*(a+b))
     const c=l<-.42?blend(lavender,paper,-l*.406):blend(night,violet,.37+.209*l+.118*sin(u*12.17+s.t))
     s.quad(skin(u,a),skin(v,a),skin(v,b),skin(u,b),c)
   }
 }
 for(const e of sides){
   // Tapered pectoral fins, an undulating forked tail and a small dorsal fin.
   const face=e>0?0:PI
   const eye=skin(.227,face+.252*-e,.032)
   s.ball(eye,[.137,.112,.136],ink,9)
   s.ball([eye[0]-.034,eye[1]+e*.079,eye[2]+.018],[.069,.057,.062],gold,7)
   const fin=(u,d,h)=>at(u,e*d,h)
   const w=sin(s.t*1.392)*.396
   const base=skin(.338,face-.337*e)
   const bend=fin(.513,2.347,-1.371+w)
   const root=skin(.462,face-.674*e),tip=fin(.699,3.259,-1.684+w)
   s.tri(base,bend,root,azure)
   s.tri(bend,root,tip,violet)
   s.line(base,bend,.041,aqua)
   s.line(bend,tip,.033,lavender)
   const a=fin(.796,.092,.063),b=fin(.963,1.51,.262),c=fin(1.133,2.007,.914+e*.396)
   const d=fin(1.019,.03,.043)
   s.tri(a,b,d,azure);s.tri(d,b,c,violet)
   s.path([a,b,c,d],.031,ice)
   for(let j=0;j<4;j++){
     const path=[]
     for(let i=0;i<17;i++){
       const u=.017+i*.038
       path.push(skin(u,face-e*(.583+.139*j+.064*sin(u*8+j)),.028))
     }
     s.path(path,.014,j%2?azure:lavender)
   }
 }
 s.tri(skin(.473,PI/2,-.103),at(.662,0,1.804),skin(.618,PI/2,-.077),violet)
 for(let i=0;i<44;i++){
   const u=.103+.746*((i*.671)%1),a=PI-.733*((i*.316)%1)
   const p=skin(u,a,.017)
   star(s,p,.032+.061*abs(sin(s.t*.823+i*2.441)),i%2?cream:aqua,1,i)
   if(!(i%3))s.glow(p,.246,lavender,.649)
 }
 // Two iridescent ribbons stream off the trailing edge of the flukes.
 s.flush(0)
 for(const e of sides){
   const p=at(1.133,e*2.007,.914+e*.396)
   const tail=(u,h)=>[p[0]+u*4.118,p[1]+e*u,p[2]+.666*sin(s.t*2.032-u*4.69)*u+u*.646+h*.451*u]
   for(let j=0;j<15;j++){
     const a=j/15,b=(j+1)/15
     s.quad(tail(a,0),tail(b,0),tail(b,1),tail(a,1),e<0?ice:lavender,.654*(1-a))
     s.line(tail(a,0),tail(b,0),.029,cream,1-b)
   }
 }
 s.flush(1)
}

function lanternHead(s,[x,y,z],k){
 const p=(a,d,h)=>[x+a,y+d,z+h]
 s.ball(p(0,0,0),[.581,.437,.51],saffron,11)
 s.ball(p(-.424,-.074,-.115),[.431,.391,.273],gold,10)
 s.ball(p(-.433,-.057,-.321-.083*k),[.343,.287,.114],canopy,8)
 for(const e of sides){
   s.ball(p(-.167,.367*e,.083),[.193,.095,.19],cream,9)
   s.ball(p(-.206,.437*e,.062),[.11,.066,.107],ink,8)
   s.ball(p(-.237,.49*e,.101),[.04,.029,.041],paper,6)
   s.ball(p(-.742,.181*e,-.041),[.07,.061,.043],red,7)
   s.path([p(-.449,.36*e,.233),p(-.116,.419*e,.356),p(.233,.293*e,.286)],.054,canopy)
   s.path([p(.061,.193*e,.362),p(.417,.414*e,.742),p(.712,.644*e,.818)],.053,gold)
   s.line(p(.421,.414*e,.742),p(.381,.436*e,1.024),.046,brass)
   const path=[]
   for(let j=0;j<12;j++){
     const t=j/11
     path.push(p(-.716-.891*t,.307*e+.369*t*e,
       -.091+(.467+.116*sin(s.t+e))*sin(t*5+e)*t))
   }
   s.path(path,.022,gold)
   s.glow(path.at(-1),.149,saffron,.483)
 }
 for(let i=0;i<6;i++){
   const u=i*.216-.46
   s.tri(p(.113,-.393,u),p(.276,-.334,u+.247),p(.841,-.413,u+.138),i%2?red:gold)
 }
}
export function lanternDragon(s,q){
 const path=u=>[-5.711+u*11.921,1.642*cos(u*7.873+s.t*.726),
   .263+1.317*sin(u*9.524+s.t*.812)+.277*cos(u*4.239+s.t*.391)*q.k]
 const count=26
 for(let j=1;j<=count;j++){
   const u=j/count,a=path((j-1)/count),b=path(u)
   const r=.247-.117*u
   s.line(a,b,.069*(1.2-u*.516),brass)
   paperLight(s,...b,r,j%3?saffron:gold,s.low?5:9)
   if(!s.far){
     const path=[a,b].map(([x,y,z])=>[x,y,z+.694*r])
     s.tri(path[0],path[1],[b[0],b[1],b[2]+r*2.362],j%2?red:gold)
   }
 }
 lanternHead(s,path(0),q.k)
 const tip=path(1)
 for(let j=-1;j<=1;j++){
   const a=[tip[0]+1.142,tip[1]+j*.363,tip[2]+.548*j+.38*sin(s.t+j)]
   s.tri(tip,[tip[0]+.57,tip[1],tip[2]+.378*j+.132],a,j?red:gold)
   s.line(tip,a,.016,gold)
 }
}
