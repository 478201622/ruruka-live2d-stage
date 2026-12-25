// Six individual counter displays share their physical positions with the
// order picker. A sample moves when served, then returns for the next guest.
import {smooth} from '../sim.js'
import {counterLayout} from '../stalls/registry.js'
import {drawGuest} from './crowd-people.js'
import {box,lathe,scale} from './pavilions.js'
import {star,tau,rod} from './stagecraft.js'
import {sides,ink,wine,red,brass,gold,paper,cream,pink,timber,night,jade,ice,lantern,letter,blossom} from './market-craft.js'

const {cos,sin,PI}=Math
const tea=[.018,.211,.218],leaf=[.052,.504,.176],mint=[.22,1.44,.864],rose=[1.871,.442,.627]
const caramel=[1.156,.278,.043],honey=[1.797,.71,.141],lilac=[.628,.487,1.767]
const glaze=[.967,.016,.029],syrup=[2.391,.152,.513],cedar=[.564,.144,.051]

function awning(s){
 box(s,0,.594,.17,1.428,.044,2.192,ink)
 box(s,0,.52,1.129,1.393,.046,1.249,night)
 for(const e of sides){
   const x=e*1.407
   box(s,x,.021,.012,.038,.551,.094,timber)
   for(const y of [.49,-.234]){
     box(s,x,y,.023,.043,.047,2.41,cedar)
     box(s,x,y-.056,.082,.023,.008,2.273,brass)
   }
   for(const z of [.356,.846,2.222])box(s,x,.115,z,.071,.488,.049,brass)
   lantern(s,e*1.251,-.442,1.985,.149,[2.008,.207,.114],e+.21)
 }
 const count=s.low?10:18
 for(let j=0;j<count;j++){
   const x=(u,y,h)=>[(j+u)*3/count-1.5,y,h]
   const shade=j%2?tea:jade
   s.quad(x(0,.193,2.788),x(1,.193,2.788),x(1,-.621,2.51),x(0,-.621,2.51),shade)
   s.quad(x(0,.193,2.788),x(1,.193,2.788),x(1,.618,2.43),x(0,.618,2.43),scale(shade,.664))
   s.quad(x(0,-.621,2.51),x(1,-.621,2.51),x(1,-.637,2.401),x(0,-.637,2.401),shade)
   s.tri(x(0,-.637,2.401),x(1,-.637,2.401),x(.5,-.646,2.329),shade)
   s.path([x(0,-.64,2.401),x(.5,-.647,2.329),x(1,-.64,2.401)],.006,gold)
   s.line(x(0,.193,2.792),x(0,-.628,2.514),.007,brass)
 }
 box(s,0,-.541,2.447,1.492,.086,.044,brass)
 for(const [i,ch] of [...'甘味屋台'].entries()){
   const x=(i-1.5)*.473,h=2.089+.011*sin(s.t*1.732+i)
   const q=(u,v,d=0)=>[x+u,-.669+.006*v-d,h+v*.408]
   s.quad(q(-.229,0),q(.229,0),q(.229,1),q(-.229,1),i%2?wine:[.404,.024,.072])
   for(const a of [.054,.889])s.line(q(-.218,a,.003),q(.218,a,.003),.006,gold)
   letter(s,ch,(u,v)=>q((u-5)*.026,.491+(5-v)*.059,.012),.009,cream)
   if(!s.low)for(const e of sides)blossom(s,x+e*.174,-.687,h+.059,.033,rose)
 }
 box(s,0,-.667,2.475,.978,.022,.039,brass)
}

function counter(s){
 box(s,0,-.368,.014,1.432,.223,.806,timber)
 box(s,0,-.591,.124,1.374,.011,.574,tea)
 for(let i=0;i<6;i++){
   const x=(i-2.5)*.444
   box(s,x,-.614,.189,.201,.014,.449,i%2?jade:tea)
   if(!s.far){
     const c=[mint,honey,rose,cream,gold,ice][i]
     s.ring([x,-.642,.419],[.135,0,0],[0,0,.135],.006,c,1,16)
     blossom(s,x,-.656,.419,.11,c,i)
   }
 }
 box(s,0,-.369,.697,1.445,.271,.062,brass)
 box(s,0,-.347,.759,1.459,.317,.094,cedar)
 s.line([-1.429,-.675,.794],[1.429,-.675,.794],.008,gold)
 for(const e of sides){
   box(s,e*.924,.359,.653,.455,.181,.224,timber)
   box(s,e*.924,.331,.857,.462,.221,.065,cedar)
 }
 for(let j=0;j<4;j++){
   const x=-1.22+.193*j
   for(let i=0;i<(5-j%2);i++){
     const z=.919+i*.046
     box(s,x,.234,z,.085,.129,.036,i%2?wine:brass)
     box(s,x,.222,z+.036,.086,.129,.009,paper)
   }
   if(!s.low)box(s,x,.097,.922,.016,.007,j%2?.177:.223,rose)
 }
 const x=.942,y=.175
 lathe(s,x,y,[[.191,.922,ink],[.224,1.008,tea],[.19,1.176,brass],[.183,1.203,night],
   [.105,1.259,brass],[.041,1.272,cedar],[.036,1.297]],s.low?7:17,brass)
 const n=s.low?6:12
 const q=u=>[x+.204*cos(u*PI/n),.207,1.072+.369*sin(u*PI/n)]
 for(let i=0;i<n;i++)s.line(q(i),q(i+1),.016,brass)
 s.path([[x-.164,y,1.048],[x-.28,y,1.087],[x-.341,y,1.223]],.035,tea)
}

function steam(s){
 if(s.far)return
 s.flush(0)
 for(let j=0;j<7;j++){
   const phase=(s.t*.631+j/7)%1
   const x=.601+.124*sin(phase*4.17+j*29.17)*phase
   const r=.076+.093*phase
   s.disk([x,.175-.029*phase,1.246+.528*phase],[r,0,0],[0,0,r*1.4],paper,.159*sin(PI*phase))
 }
 s.flush(1)
}

// Mint scoops, taiyaki, glassy candied apple, dango, tea jelly and shaved ice.
function cone(s,x,y,z){
 lathe(s,x,y,[[.05,z,brass],[.022,z+.036,caramel],[.101,z+.219,honey],[.105,z+.24]],9,honey)
 if(!s.low)for(let i=0;i<4;i++)for(const e of sides){
   const a=PI+(i+.5)*PI/4
   s.line([x+.101*cos(a),y+.103*sin(a),z+.212],[x+.046*cos(a+e*.811),y+.046*sin(a+e*.811),z+.082],.004,brass)
 }
 s.ball([x,y,z+.264],[.119,.11,.094],mint,11)
 s.ball([x+.018,y,z+.374],[.089,.098,.093],cream,11)
 for(let i=0;i<5;i++){
   const h=z+.352+sin(i*2.968)*.046
   s.line([x-.054+.03*i,y-.079,h],[x-.045+.03*i,y-.094,h+.023],.007,i%2?jade:pink)
 }
 s.tri([x+.011,y,z+.457],[x-.078,y-.011,z+.492],[x-.048,y-.032,z+.446],leaf)
}
function fish(s,x,y,z){
 z+=.158
 s.line([x,y,z-.161],[x,y,z],.022,brass)
 s.ball([x-.027,y,z],[.141,.072,.115],honey,11)
 for(const e of sides){
   s.tri([x+.071,y-.007,z+.02*e],[x+.174,y,z+.107*e],[x+.153,y-.026,z-.013*e],caramel)
   s.tri([x-.087,y,z+.082*e],[x-.041,y,z+.142*e],[x+.068,y,z+.067*e],caramel)
 }
 s.oval(x-.103,y-.069,z+.024,.017,.017,ink,7)
 s.oval(x-.107,y-.072,z+.028,.006,.006,cream,5)
 s.path([[x-.07,y-.071,z+.062],[x-.045,y-.078,z],[x-.062,y-.07,z-.058]],.006,brass)
 if(!s.low)for(let i=0;i<3;i++)for(let j=0;j<2;j++){
   const u=x-.017+i*.036,h=z+(j-.5)*.054
   s.path([[u,y-.074,h-.025],[u+.018,y-.078,h],[u,y-.075,h+.025]],.005,brass)
 }
 blossom(s,x+.102,y-.074,z+.084,.039,rose)
}
function apple(s,x,y,z){
 rod(s,[x,y,z],[x,y,z+.332],.012,.012,paper,5)
 s.ball([x,y,z+.279],[.12,.113,.132],glaze,13)
 s.ball([x+.034,y,z+.332],[.088,.094,.079],red,9)
 s.line([x,y,z+.391],[x+.023,y,z+.449],.009,timber)
 s.tri([x+.009,y,z+.418],[x+.076,y-.013,z+.403],[x+.125,y-.014,z+.45],leaf)
 s.path([[x-.083,y-.084,z+.309],[x-.071,y-.086,z+.343],[x-.049,y-.086,z+.358]],.009,cream)
 s.oval(x-.014,y-.118,z+.293,.009,.012,paper,6)
}
function dango(s,x,y,z){
 rod(s,[x-.058,y,z],[x+.069,y,z+.462],.009,.009,gold,5)
 for(let i=0;i<3;i++){
   const u=x+(i-.941)*.031,h=z+.124+.121*i
   s.ball([u,y,h],[.076,.076,.072],[mint,cream,rose][i],10)
   s.oval(u-.034,y-.057,h+.03,.013,.01,cream,6)
 }
}
function jelly(s,x,y,z){
 lathe(s,x,y,[[.077,z,jade],[.029,z+.038,jade],[.026,z+.079,brass],[.117,z+.154,tea],
   [.118,z+.167,caramel],[.091,z+.267,honey],[.072,z+.287]],12,gold)
 s.ring([x,y,z+.174],[.12,0,0],[0,.117,0],.007,cream,1,12)
 for(let j=0;j<4;j++)blossom(s,x+.053*sin(2.35*j),y-.087,z+.252+.037*cos(j*2.36),.027,cream,j)
 s.line([x-.076,y-.066,z+.211],[x-.066,y-.065,z+.259],.007,paper)
 s.tri([x,y,z+.287],[x-.077,y-.004,z+.312],[x-.089,y-.008,z+.352],leaf)
}
function shaved(s,x,y,z){
 lathe(s,x,y,[[.08,z,brass],[.054,z+.05,night],[.137,z+.168,jade],[.143,z+.187]],12,ice)
 s.ball([x,y,z+.206],[.133,.111,.124],cream,11)
 for(let j=0;j<7;j++){
   const a=j*tau/7
   s.ball([x+.093*cos(a),y+.088*sin(a),z+.242+.029*sin(3*a)],[.046,.042,.049],[ice,rose,lilac][j%3],6)
 }
 s.ball([x-.014,y,z+.319],[.077,.07,.047],syrup,9)
 s.line([x+.038,y,z+.289],[x+.069,y,z+.452],.006,paper)
 star(s,[x+.069,y-.012,z+.435],.078,gold,1,.23,.42,5)
 star(s,[x+.069,y-.015,z+.435],.049,cream,1,.23,.43,5)
}

const food={mint_cone:cone,sakura_taiyaki:fish,candied_apple:apple,seasalt_dango:dango,osmanthus_jelly:jelly,star_shaved_ice:shaved}
export function serveDish(s,id){
 if(!Object.hasOwn(food,id))return
 lathe(s,0,0,[[.112,0,night],[.158,.018,brass],[.168,.031]],16,cream)
 food[id](s,0,0,.032)
}
export function serveMotion(age=4){
 return smooth(age/.501)*(1-smooth((age-1.271)/.47))
}
export function snackBooth(s,pulse,state){
 awning(s)
 counter(s)
 const lift=serveMotion(pulse?.age)
 const floor=.052
 drawGuest({...s,city:{height:()=>floor}},{seed:2,tier:s.low?1:3,p:[0,.364,floor],amount:0,
   yaw:180,scale:1.124,prop:'sleeve',cheer:0,distance:0,look:2*sin(.961*s.t),gaze:0,hello:lift,
   greeting:pulse?{age:pulse.age}:null},s.t,s.calm,[])
 for(const q of counterLayout('snack')){
   const k=q.id===pulse?.item?lift:0,chosen=q.id===state.item||k>.01
   const x=q.x,y=q.y-.234*k,z=.856+.152*k
   lathe(s,x,y,[[.126,z,tea],[.181,z+.035,chosen?gold:brass],[.185,z+.064]],s.low?8:16,chosen?rose:night)
   food[q.id](s,x,y,z+.064)
   if(chosen){
     s.ring([x,y,z+.069],[.196,0,0],[0,.196,0],.011,gold,1,19)
     s.glow([x,y-.161,z+.066],.271,gold,.234)
     if(k>.01)for(let j=0;j<7;j++){
       const a=s.t*.861+j*tau/7
       star(s,[x+.164*cos(a),y-.081,z+.361+.232*sin(a)],.029*k,j%2?gold:cream,1,a,.29)
     }
   }
 }
 steam(s)
}
