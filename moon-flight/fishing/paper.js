import {blend,smooth} from '../sim.js'
import {rod,tau} from '../revel/stagecraft.js'
import {coatFor} from '../revel/pond-fish.js'
import {catalog} from './catalog.js'

const {sin,cos}=Math
const wood=[.169,.045,.021],edge=[1.14,.536,.145],vein=[.767,.29,.088]
// Retain the two original pigments. Tint every other silhouette with the
// fish's lacquer, keeping the contrast against the backlit paper.
const shades=new Map(catalog.map(({kind})=>[kind,blend(wood,coatFor(kind).dye,.16)]))
shades.set('petal',[.508,.054,.103])
shades.set('lantern',[.325,.043,.016])

// A paper lamp sits on the rear crossbar. The shadow takes its position,
// turn and tail from the corresponding fish, even outside the close-up.
export function windowPaper(g,at,fish,pose,t,knock,low){
 const selected=fish.id===knock?.id
 const signal=selected?1-smooth(knock.ring/.96):0
 const value=(selected?knock.follow*.138:0)+signal*.38+.055*sin(1.184*t)
 const paper=fish.kind==='petal'?[1.48,.883,.616]:[1.675,.882,.299]
 const left=-.947,right=-.355,base=.42,top=.778
 const p=(x,z,offset=0)=>at(x,.323-offset,z)
 const pane=(x,z,r,h,c,offset=0)=>g.quad(p(x,z,offset),p(x+r,z,offset),p(x+r,z+h,offset),p(x,z+h,offset),c)
 pane(left,base,right-left,top-base,blend(paper,[2.59,1.83,.92],value))
 for(const x of [left,right]){
   rod(g,p(x,base-.02),p(x,top+.04),.012,.012,wood,5)
   for(const y of [base,top])rod(g,p(x,y),p(x,y+.017),.014,.014,edge,5)
 }
 for(const z of [base,top]){
   rod(g,p(left-.028,z),p(right+.028,z),.015,.015,wood,6)
   rod(g,p(left-.031,z+.009),p(right+.031,z+.009),.005,.005,edge,6)
 }
 for(const x of [left+.028,right-.03])pane(x,base,.003,top-base,vein,.002)
 for(const z of [base+.026,top-.028])pane(left,z,right-left,.003,vein,.002)
 if(!low){
   const tint=blend(paper,vein,.344)
   for(const side of [1,-1]){
     const mid=side>0?left+.029:right-.029
     for(let j=0;j<5;j++){
       const x=mid+side*j*.015,y=(side>0?base+.027:top-.027)
       g.line(p(x,y,.004),p(x,y+side*(5-j)*.012,.004),.0015,tint)
     }
   }
 }
 const [x,,z]=pose.p
 const a=pose.dir[0],d=pose.dir[2],swish=.011*sin(t*5+pose.tail)
 const shadow=shades.get(fish.kind)??wood,cx=-.649+x*.206,cz=.593+z*.411
 // Seen head-on, the body still has thickness. The tail foreshortens
 // naturally as it crosses behind the nose.
 const ink=(u,v,r=.009)=>p(cx+u*a-v*d,cz+u*d+v,r)
 const dot=(u,v,r,h,color,lift=.009)=>{
   const end=i=>ink(u+r*cos(tau*i/14),v+h*sin(tau*i/14),lift)
   for(let j=0;j<14;j++)g.tri(ink(u,v,lift),end(j),end(j+1),color)
 }
 if(Math.abs(a)<.62){
   const side=.037*(1-a*a)
   for(let i=0;i<14;i++){
     const edge=j=>p(cx+side*cos(tau*j/14),cz+.037*sin(tau*j/14),.008)
     g.tri(p(cx,cz,.008),edge(i),edge(i+1),shadow)
   }
 }
 dot(.012,0,.072,.038,shadow)
 g.tri(ink(-.045,.006),ink(-.114,.044+swish),ink(-.092,swish),shadow)
 g.tri(ink(-.045,.006),ink(-.117,-.044+swish),ink(-.092,swish),shadow)
 g.tri(ink(.032,.021),ink(-.026,.062),ink(-.037,.012),shadow)
 g.tri(ink(.021,-.011),ink(-.009,-.055),ink(-.025,-.013),shadow)
 dot(.055,.012,.005,.005,paper,.013)
 for(let j=0;j<fish.mark;j++)dot((j-(fish.mark-1)*.5)*.022,0,.007,.008,paper,.013)
 if(!low){
   const c=blend(shadow,paper,.58)
   for(let j=0;j<3;j++){
     const v=(j/3+t*.37)%1
     const o=p(cx+.092*a+.007*cos(9*v),cz+.02+.055*v,.012)
     g.ring(o,at.dir(.005+.006*v),[0,0,.005+.006*v],.0014,c,1,10)
   }
 }
}
