import {smooth} from '../sim.js'
import {star,tau} from './stagecraft.js'
import {scale,lathe} from './pavilions.js'
import {sides,ink,wine,red,gold,brass,paper,cream,ice,pink,night,blossom} from './market-craft.js'

const {sin,cos,PI}=Math
const plum=[.269,.044,.054],ochre=[.964,.336,.072],copper=[.414,.094,.029]
const rose=[2.079,.212,.376],lilac=[.716,.364,2.081],leaf=[.036,.486,.246]

function wing(s,e,k){
 const at=(u,d,h)=>[e*(.196+u*(.227+.773*k)),d+.16*u,.038+h-.349*(1-k)*u]
 for(let j=0;j<7;j++){
   const u=j/6,v=(j+1)/7
   const a=at(.071*u,.032,.173-.336*u)
   const b=at(.711-.27*u,.014,.283-.611*u)
   const c=at(.754-.331*v,.006,.299-.633*v)
   const d=at(.827-.32*u,.005,.287-.681*(u+.061))
   const tone=j%2?plum:copper
   s.tri(a,b,d,tone);s.tri(a,d,c,tone)
   s.tri(a,c,at(.164,.049,.094-.211*u),tone)
   s.line(b,d,.008,gold)
 }
 s.tri(at(0,0,.161),at(.723,.016,.291),at(.481,.01,-.231),ochre)
 s.quad(at(0,0,.161),at(.481,.011,-.231),at(.326,.016,-.329),at(0,0,-.235),copper)
 s.path([at(0,-.012,.161),at(.422,-.016,.204),at(.717,-.013,.291)],.017,brass)
 for(let j=0;j<5;j++){
   const o=at(.178+j*.069,-.023,.024+.047*sin(j*.69))
   star(s,o,.026,cream,1,.377,.389,4)
 }
}

export function gateOwl(s,q){
 const k=q.k
 const head=.138-.071*k*(.5+.5*cos(q.elapsed*3.429))
 const tilt=.107*sin(s.t*1.342)
 const face=(u,d,h)=>[cos(tilt)*u-sin(tilt)*h,d-.059,head+sin(tilt)*u+cos(tilt)*h]
 for(const e of sides)wing(s,e,k)
 s.ball([0,0,-.107],[.271,.198,.307],plum,14)
 s.ball([0,-.103,-.133],[.21,.14,.231],paper,12)
 if(!s.low)for(let i=0;i<3;i++)for(let j=0;j<4-i;j++){
   const x=(j-1.5+.5*i)*.066,z=-.13-.056*i
   s.path([[x-.022,-.254,z],[x,-.258,z-.024],[x+.022,-.254,z]],.008,copper)
 }
 s.ball(face(0,0,0),[.302,.222,.241],copper,16)
 for(const e of sides){
   const p=(u,d,h)=>face(u*e,d,h)
   s.tri(p(.091,-.012,.143),p(.303,.009,.33),p(.261,.018,.041),plum)
   s.tri(p(.117,-.031,.163),p(.264,-.03,.267),p(.232,-.038,.122),ochre)
   s.ball(p(.132,-.127,.006),[.157,.111,.168],paper,12)
   const eye=p(.122,-.236,.013)
   if(k>.157){
     s.ball(eye,[.097,.043,.106*k],gold,12)
     s.ball(p(.122,-.268,.013),[.064,.031,.076*k],ink,11)
     s.ball(p(.104,-.296,.036),[.019,.012,.021],cream,7)
     s.glow(eye,.107*k,gold,.291)
   }else s.path([p(.063,-.24,.003),p(.121,-.248,-.029),p(.184,-.237,.003)],.011,ink)
   s.path([p(.008,-.224,.088),p(.093,-.199,.143),p(.286,-.081,.211)],.021,plum)
   s.line(p(.167,-.226,-.092),p(.208,-.21,-.074),.008,red)
   const x=e*.114
   s.ball([x,-.065,-.385],[.086,.091,.049],ochre,8)
   for(let j=0;j<3;j++)s.line([x-.032+j*.032,-.107,-.369],[x-.036+j*.036,-.162,-.408],.012,gold)
 }
 s.tri(face(-.046,-.253,-.014),face(.046,-.253,-.014),face(0,-.306,-.112),brass)
 star(s,face(0,-.208,.15),.053,gold,1,tilt)
 if(!s.low)for(let i=0;i<12;i++){
   const a=i*tau/12+.247*s.t
   const p=[.912*cos(a),.139,.464*sin(a)+.053]
   star(s,p,.026*k,cream,1,a)
 }
}

const spectrum=[[2.1,.11,.226],[2.22,.516,.124],[2.46,1.291,.132],
 [.073,1.814,.866],[.083,1.047,2.581],[.311,.337,2.317],[1.432,.343,2.072]]
export function prism(s,q){
 const n=s.low?18:35
 const ripple=.018*sin(2*s.t),m=q.k
 const at=(u,k)=>{
   const a=.058+u*(PI-.116),r=1.319-.041*k+ripple
   return [r*cos(a),.161*sin(a)+.043*cos(a*4),-.567+r*sin(a)]
 }
 s.flush(0)
 for(const [i,c] of spectrum.entries()){
   for(let j=0;j<n;j++){
     const u=j/n,v=(j+1)/n
     s.quad(at(u,i),at(v,i),at(v,i+1),at(u,i+1),c,(.34+.275*m)*(.124+.876*sin(PI*(u+v)/2)))
   }
 }
 for(const e of sides){
   s.disk([e*1.197,0,-.419],[.389,0,0],[0,0,.38],ice,.316)
   for(let j=0;j<9;j++){
     const u=(s.t*.741+j/9)%1
     s.disk([e*(1.211+.126*cos(9*j)),.193,-.53+.982*u],[.147,0,0],[0,0,.173],paper,.166*sin(u*PI))
   }
 }
 s.flush(1)
 const count=s.low?36:92
 for(let i=0;i<count;i++){
   const e=i%2?1:-1,u=(s.t*.864+i*.649)%1
   const x=e*(1.179-.527*u+.279*cos(i*2.711)*u)
   const h=-.581+(.992+.216*sin(i))*(4*u*(1-u))
   const p=[x,.44*sin(11.116*i),h]
   const r=.018+.018*(.5+.5*sin(i*3.47))
   if(i%5)s.ball(p,[r*.686,r*.686,r],ice,5)
   else{
     star(s,p,r*1.621,cream,1,i)
     s.glow(p,.078,ice,.619)
   }
 }
 for(let i=0;i<12;i++){
   const u=(s.t*.184+i/12)%1
   const p=at(u,3)
   p[1]-=.016
   star(s,p,.041*(.776+.224*sin(s.t+i))*m,cream,1,i)
 }
}

export function peaceImp(s,q){
 const t=s.t,w=q.k
 const blush=w*(.84+.16*sin(t*3.2))
 const turn=(1-smooth(q.elapsed/.618))*.731+.116*sin(t)
 const p=(x,y,z)=>[x*cos(turn)-y*sin(turn),y*cos(turn)+x*sin(turn),z]
 const rows=[[-.209,.076,wine],[-.184,.139,red],[-.102,.216,rose],
   [.128,.223,pink],[.207,.134,gold],[.238,.094]]
 lathe(s,0,0,rows.map(([h,r,c])=>[r,h,c]),s.low?8:16,brass)
 for(const e of sides){
   const eye=p(.081*e,-.214,.046)
   s.ball(eye,[.024,.021,.039],ink,8)
   s.ball(p(.074*e,-.227,.063),[.011,.008,.013],cream,6)
   s.ball(p(.126*e,-.181,-.006),[.035,.02,.021*blush+.01],cream,7)
   s.ball(p(.066*e,.014,-.197),[.051,.061,.034],night,7)
   const root=p(e*.073,-.029,.221)
   const tip=p(e*.235,-.021,.367+.029*sin(t*4))
   s.tri(root,tip,p(.079*e,-.031,.342),leaf)
   s.tri(root,tip,p(.201*e,-.034,.237),scale(leaf,.71))
   s.line(root,tip,.007,gold)
 }
 s.path([p(-.042,-.22,.004),p(0,-.231,-.022),p(.043,-.218,.007)],.008,wine)
 s.path([p(-.186,-.068,-.056),p(-.268,-.089,-.014),p(-.291,-.067,.026)],.016,wine)
 s.ball(p(-.289,-.068,.034),[.044,.037,.047],paper,7)
 const x=.254+.039*sin(4.76*t),z=-.101+.172*w
 s.line(p(.166,-.063,-.072),p(x,-.174,z),.023,wine)
 s.ball(p(x,-.174,z),[.074,.057,.061],cream,8)
 for(const e of sides){
   const a=p(x+.025*e,-.183,z+.033),b=p(x+.064*e,-.207,z+.027+.144*w)
   s.line(a,b,.018,cream)
   s.ball(b,[.019,.02,.022],cream,6)
 }
 const r=.028*sin(2.4*t)
 s.line(p(0,0,-.198),p(r,0,-.388),.019,red)
 star(s,p(r,0,-.413),.049,gold,1,t,.388,5)
 blossom(s,...p(-.129,-.141,.159),.088,cream,.267)
 s.glow(p(0,-.16,.071),.468,rose,.188)
 for(let i=0;i<6;i++){
   const u=(t*.68+i*.1667)%1
   const o=[.317*cos(i*2.449),-.167,.61*u-.213]
   star(s,o,.039*w*sin(u*PI),i%2?gold:lilac,1,t+i)
 }
}
