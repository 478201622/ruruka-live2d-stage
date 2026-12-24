import {star,rod,tau} from './stagecraft.js'
import {lathe,scale} from './pavilions.js'
import {sides,ink,wine,red,brass,gold,cream,paper,timber,ice,blossom} from './market-craft.js'

const {sin,cos,PI,abs}=Math
const fur=[.636,.201,.067],cocoa=[.19,.052,.032],hat=[.043,.482,.179]
const chest=[1.269,.851,.513],shell=[1.626,.496,.502],peach=[.88,.112,.154]
const soft=[.028,.017,.046],navy=[.057,.026,.063],jade=[.018,.357,.225]

function eye(s,x,y,z,r,blink,tint=ink){
 if(blink){
   s.path([[x-r,y,z],[x,y-.006,z-.39*r],[x+r,y,z]],.181*r,tint)
   return
 }
 s.ball([x,y,z],[r,r*.537,r*1.198],tint,9)
 s.ball([x-r*.242,y-r*.463,z+r*.374],[r*.311,r*.167,r*.316],cream,6)
 if(!s.low)s.oval(x+r*.29,y-.54*r,z-r*.483,.153*r,.113*r,gold,6)
}

// A radial canopy, with a wooden hub, ribs, hem and flower crest. The pole
// leans into the right stair wall rather than sitting in the pedestrian lane.
function shade(s){
 const top=[0,.396,.862],n=s.low?10:20
 const edge=(i,k=1)=>[.749*k*cos(i*tau/n),.396+.715*k*sin(i*tau/n),
    .862-k*(.29-.144*sin(i*tau/n))]
 rod(s,top,[.161,.263,-.422],.017,.022,brass,7)
 for(let i=0;i<n;i++){
   const a=edge(i),b=edge(i+1),c=edge(i,.84),d=edge(i+1,.84)
   s.tri(top,c,d,i%2?[1.174,.081,.062]:peach)
   s.quad(a,b,d,c,paper)
   s.line(a,b,.013,red)
   s.line(top,a,.005,wine)
   if(!s.low)s.line(c,d,.007,brass)
 }
 s.ball([0,.396,.874],[.036,.037,.043],gold,8)
}

function ears(s,e,x,y,z,cat){
 const p=(u,d,h)=>[x+e*u,y+d,z+h]
 if(cat){
   const a=p(.037,-.068,.173),b=p(.231,-.074,.044),c=p(.225,-.079,.326),d=p(.138,.079,.128)
   const tint=e>0?fur:navy
   s.tri(a,b,c,tint);s.tri(b,c,d,tint);s.tri(a,c,d,tint)
   s.tri(p(.086,-.087,.171),p(.204,-.091,.104),p(.198,-.092,.265),shell)
 }else{
   s.ball(p(.174,.008,.164),[.095,.061,.103],soft,9)
   s.ball(p(.174,-.045,.174),[.064,.021,.07],fur,7)
 }
}
function stripedTail(s,cat,k){
 const p=u=>cat?[.261-.565*u+.169*sin(u*PI),.078-.411*sin(u*PI*.667),-.194+.058*sin(1.326*u*PI)]:
   [.143+.153*u+.187*sin(u*PI),.087-.855*u,-.103-.136*u-.302*k*u*u+.06*sin(s.t*1.724+u)*u]
 const parts=s.low?6:14,n=s.low?5:9
 let previous
 for(let j=0;j<=parts;j++){
   const u=j/parts,o=p(u),a=p(u-.001),b=p(u+.001)
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],r=(cat?.069:.119)*(1-.286*u)
   const f=Math.hypot(x,y),d=Math.hypot(f,z)
   const tint=cat?(u<.38?fur:u<.67?navy:paper):(Math.floor(4.999*u)%2?soft:fur)
   const points=[]
   for(let i=0;i<n;i++){
     const c=r*cos(tau*i/n)/f,h=r*sin(tau*i/n)/d
     points.push([o[0]+c*y-x*z*h/f,o[1]-c*x-y*z*h/f,o[2]+h*f])
   }
   if(previous)for(let i=0;i<n;i++){
     const k=(i+1)%n
     s.quad(previous[i],points[i],points[k],previous[k],scale(tint,.78+.224*sin(tau*i/n)))
   }
   previous=points
   if(j===parts)s.ball(o,[r,r,r],tint,8)
 }
}
export function sleepy(s,q){
 const cat=q.id==='parasol_cat',k=q.k
 const nod=k*(cat?.074:.121),blink=k>.48||sin(s.t*2.49)>.992
 if(cat){
   shade(s)
   lathe(s,0,0,[[.409,-.395,wine],[.479,-.34,red],[.439,-.282]],13,peach)
   s.ring([0,0,-.334],[.481,0,0],[0,.481,0],.009,gold,1,13)
 }else{
   // Straddle the narrow rail; both hind paws stay on the timber.
   s.ball([0,.021,-.272],[.272,.216,.182],cocoa,10)
 }
 const base=cat?-.067:-.123,furTint=cat?cream:fur
 const pulse=.008*sin(s.t*2.37)
 s.ball([cat?.068:0,.066,base],[cat?.291:.274,.221,(cat?.21:.263)+pulse],furTint,14)
 if(cat)s.ball([.208,.056,-.036],[.151,.149,.147],fur,10)
 else s.ball([0,-.114,-.173],[.162,.098,.218+pulse],chest,11)
 stripedTail(s,cat,k)
 const x=(cat?-.101:0)+.016*sin(s.t*1.58),y=cat?-.085:-.087,z=(cat?.099:.185)-nod+pulse
 for(const e of sides)ears(s,e,x,y,z,cat)
 s.ball([x,y,z],[.251,.204,.219],cat?cream:fur,16)
 s.ball([x,y-.12,z-.052],[.206,.123,.126],cat?paper:chest,13)
 for(const e of sides){
   const u=x+e*.112
   if(!cat)s.ball([u,y-.168,z+.015],[.116,.057,.091],[.134,.041,.039],11)
   if(cat&&e>0)s.ball([x+.102,y-.124,z+.084],[.103,.053,.095],fur,10)
   eye(s,u,y-(cat?.221:.231),z+.014,.034,blink)
   s.oval(x+e*.147,y-.214,z-.045,.036,.016,shell,8)
   if(!s.low)for(let i=0;i<2;i++){
     s.line([x+e*.14,y-.237,z-.053-i*.018],[x+e*.284,y-.233,z-.039-i*.045],.0038,cocoa)
   }
   s.path([[x,y-.263,z-.053],[x+e*.027,y-.257,z-.076],[x+e*.053,y-.249,z-.062]],.005,ink)
   const paw=cat?[x+.069*e,-.267,-.224]:[.144*e,-.155,-.371]
   s.ball(paw,[.083,.083,.066],cat?cream:soft,9)
 }
 s.ball([x,y-.249,z-.031],[.04,.024,.027],cat?peach:soft,8)
 if(cat){
   const o=[.087,-.24,-.099]
   s.ball(o,[.04,.034,.044],gold,8)
   s.line([o[0]-.025,o[1]-.031,o[2]],[o[0]+.025,o[1]-.031,o[2]],.005,wine)
 }else{
   s.path([[-.201,-.141,-.023],[0,-.214,-.089],[.201,-.141,-.023]],.031,red)
   s.ball([0,-.228,-.113],[.045,.042,.05],gold,8)
   const root=[x-.077,y-.062,z+.197]
   s.line(root,[x+.079,y-.048,z+.274],.006,hat)
   for(const e of sides){
     s.tri(root,[x+.032,y+.064*e,z+.221],[x+.15,y-.023,z+.294],e>0?hat:jade)
   }
 }
 if(k>.031&&!s.far){
   for(let j=0;j<2;j++){
     const a=(s.t*.639+j*.5)%1,r=.041*(.491+a)*sin(PI*a)*k
     if(r<.003)continue
     const p=[x-.179-.139*a,y-.253,z+.144+.234*a]
     s.ring(p,[r,0,0],[0,0,r],.004,ice,1,9)
     star(s,p,r*.6,cream,1,.211)
     s.glow(p,.148*k,ice,.322)
   }
 }
}

function twig(s){
 const start=s.at.local([78.38,35.635,2.316])
 s.path([start,[-.118,.196,-.391],[-.077,.029,-.233],[.196,0,-.247],[.343,-.036,-.184]],.019,timber)
 s.path([[.14,.004,-.245],[.206,.012,-.118],[.259,.043,-.09]],.012,brass)
 for(const [x,y,z,r] of [[.311,-.049,-.198,.063],[.23,-.009,-.1,.053],[-.14,.114,-.291,.047]]){
   blossom(s,x,y,z,r,shell,x)
 }
}

export function littleBird(s,q){
 const bloom=q.id==='sakura_finch',k=q.k
 const feathers=bloom?[1.291,.288,.339]:fur,head=bloom?shell:fur
 const belly=bloom?cream:chest
 if(bloom)twig(s)
 const h=.025+.008*sin(s.t*3.52),flap=.023*sin(s.t*5.96)
 const tilt=(bloom?.065:.413)*k+.035*sin(s.t*2.923)
 const x=.033*sin(tilt),y=-.031,z=h+.047+.007*sin(s.t*2.3)
 const point=(u,d,v)=>[x+u*cos(tilt)-v*sin(tilt),y+d,z+u*sin(tilt)+v*cos(tilt)]
 for(const e of sides){
   const u=e*.051
   s.line([u,0,-.153],[u,-.026,-.224],.012,brass)
   s.path([[u-e*.037,-.066,-.223],[u,-.026,-.224],[u+e*.041,-.086,-.223]],.008,brass)
   s.tri([0,.047,-.117],[.151*e,.449,.036],[.036*e,.356,.09],feathers)
   s.tri([0,.047,-.117],[.151*e,.449,.036],[.106*e,.106,-.123],scale(feathers,.64))
 }
 s.ball([0,.035,-.046],[.172,.167,.149],feathers,12)
 s.ball([0,-.071,-.069],[.135,.111,.125],belly,12)
 for(const e of sides){
   const u=e*.145
   const lift=bloom?k*.109:flap
   s.ball([u,.03,-.044+lift*.43],[.057,.129,.084],bloom?peach:cocoa,9)
   s.tri([u,.101,-.117],[u,-.052,.008],[e*(.21+lift),.12,-.093+lift],bloom?shell:fur)
   s.line([u,-.063,-.031],[e*(.2+lift),.062,-.051+lift],.012,paper)
 }
 s.ball(point(0,0,0),[.165,.143,.152],head,14)
 for(const e of sides){
   s.ball(point(e*.081,-.107,-.031),[.072,.051,.066],belly,11)
   eye(s,...point(e*.076,-.156,.006),.022,sin(s.t*3.46)>.989)
   s.oval(...point(e*.099,-.161,-.035),.026,.012,bloom?peach:shell,7)
 }
 const beak=point(0,-.22,-.033)
 s.tri(point(-.034,-.142,-.019),point(.034,-.142,-.019),beak,gold)
 s.tri(point(-.034,-.142,-.019),point(.034,-.142,-.019),point(0,-.164,-.061),brass)
 if(bloom){
   const p=point(.163,-.244,-.079+.008*k)
   s.line(beak,p,.004,hat)
   blossom(s,...p,.053,shell,s.t*.164)
 }else{
   s.tri(point(-.04,-.018,.116),point(.026,.014,.116),point(-.069,.044,.191),cocoa)
 }
}

export function crane(s,q){
 const thief=q.id==='sakura_tea_thief',flying=thief||q.id==='crane_chase',k=q.k
 const bob=flying?.017*sin(s.t*2.641):0
 const p=(x,y,z)=>[x,y,z+bob]
 const head=.22+.058*k
 const tip=p(.071,-.397,head-.091)
 const crest=p(.042,-.243,head)
 const chest=p(0,-.114,-.059)
 if(!flying)lathe(s,.022,-.01,[[.123,-.414,brass],[.171,-.373,gold],[.171,-.351]],11,timber)
 for(const e of sides){
   const shoulder=p(e*.102,0,0),hip=p(e*.091,.149,-.072),neck=p(e*.058,-.15,.059)
   const tint=e>0?paper:cream
   s.tri(shoulder,hip,p(0,.051,-.166),[.824,.61,.578])
   s.tri(shoulder,chest,p(0,.051,-.166),paper)
   s.tri(shoulder,neck,chest,tint)
   s.tri(neck,chest,crest,tint)
   s.tri(neck,p(.041,-.279,head-.067),crest,tint)
   s.tri(shoulder,hip,p(0,.54,.191),tint)
   s.tri(shoulder,p(0,.21,.093),p(0,.54,.191),[1.111,.771,.649])
   const swing=flying?.402*sin(s.t*7.3):e<0?.845*k:.193*sin(s.t*3.71)*(1-k)
   const rise=.119+swing
   const wing=(w,y,z)=>p(e*(.089+cos(rise)*w),y,z+w*sin(rise))
   const leading=wing(.489,.148,.093),inner=wing(.171,.183,-.051),fold=wing(.21,-.059,.011)
   s.tri(shoulder,fold,leading,tint)
   s.tri(shoulder,leading,inner,scale(paper,.794))
   s.tri(shoulder,inner,hip,cream)
   s.tri(fold,wing(.388,.134,.077),leading,thief?peach:red)
   s.line(shoulder,leading,.006,brass)
   s.line(leading,fold,.004,gold)
   if(!flying){
     const toe=p(.058*e,-.012,-.349)
     s.line(p(.051*e,0,-.112),toe,.012,brass)
     s.line(toe,p(.084*e,-.117,-.346),.008,brass)
   }
 }
 s.tri(p(0,-.239,head-.033),crest,tip,red)
 s.tri(crest,p(.083,-.248,head-.047),tip,brass)
 s.ball(p(.043,-.269,head-.034),[.039,.034,.024],red,6)
 if(thief){
   s.line(tip,p(.165,-.428,head-.126),.004,jade)
   blossom(s,.185,-.431,head-.124,.069,shell,s.t*.316)
 }
}

export function lotusFrog(s,q){
 const k=q.k,bob=.011*sin(s.t*2.341)
 const leaf=(i,r)=>[r*cos(tau*i/19),r*sin(tau*i/19),-.178+.025*cos(i*3.71)*r]
 const root=[0,0,-.192]
 for(let j=0;j<18;j++){
   const a=leaf(j,.453),b=leaf(j+1,.453)
   s.tri(root,a,b,j%2?jade:[.023,.273,.174])
   if(!s.low&&j%3===1)s.line(root,a,.004,hat)
 }
 if(!s.low){
   const stamen=[-.305,.046,-.135]
   for(let i=0;i<9;i++){
     const petal=(u,h)=>[stamen[0]+.128*cos(u),stamen[1]+.098*sin(u),stamen[2]+h]
     const a=i*tau/9
     s.tri(stamen,petal(a-.365,.031),petal(a,.115),shell)
     s.tri(stamen,petal(a+.365,.031),petal(a,.115),cream)
   }
   s.ball(stamen,[.053,.053,.056],gold,7)
 }
 const green=[.261,.918,.151]
 for(const e of sides){
   const x=.129*e
   s.ball([x,.023,-.111],[.093,.097,.068],hat,9)
   for(let j=0;j<3;j++)s.line([x,-.097,-.157],[x+(j-1)*.037,-.186,-.168],.01,green)
 }
 s.ball([0,0,-.048],[.184,.136,.128],green,12)
 s.ball([0,-.078,-.046+bob],[.148,.091+.034*k,.101+.052*k],paper,13)
 s.ball([0,0,.054+bob],[.19,.142,.114],green,12)
 for(const e of sides){
   const x=e*.111,h=.139+bob
   s.ball([x,-.036,h],[.078,.073,.092],green,10)
   s.ball([x,-.084,h+.004],[.064,.039,.069],gold,10)
   eye(s,x,-.12,h,.044,sin(3*s.t)>.986)
   s.oval(e*.137,-.119,.037+bob,.033,.014,shell,7)
 }
 s.path([[-.077,-.164,.048+bob],[0,-.194,.034+bob],[.077,-.164,.048+bob]],.006,ink)
 if(k>.054&&!s.far){
   s.flush(0)
   for(const r of [.541,.627])s.ring([0,0,-.212],[r*k,0,0],[0,r*k,0],.007,ice,.522*k,19)
   s.flush(1)
 }
}
