// The stars sit in the bay, on a plane normal to the actor's heading.
// Projected ribbons still use real world depth and clip at the first solid.
import {starArray,beamLimit} from './arcana.js'
import {add,blend,dist,forward,rad,smooth} from './sim.js'
const {sin,cos,PI}=Math,tau=2*PI
const gold=[3.14,1.69,.265],cream=[2.68,2.5,1.63],rose=[2.638,.38,.89]
const lilac=[1.55,.51,3.76],amethyst=[.857,.208,2.9],ice=[.79,1.67,3.21]
const vertical=[0,0,1]
const circle=(center,x,y,angle,r)=>add(add(center,x,r*sin(angle)),y,r*cos(angle))

export function castLights(city,h,q,key,{spark,ring,star,ribbon,orb}){
 if(!key?.tip)return
 const {time:t,rain,light,fire,focus}=q
 const yaw=q.yaw??h.yaw,pitch=(q.elevation||0)*q.weight
 const along=forward(yaw),side=[-cos(yaw*rad),sin(yaw*rad),0]
 const front=add(vertical.map(v=>v*sin(pitch)),along,cos(pitch))
 const up=add(vertical.map(v=>v*cos(pitch)),along,-sin(pitch))
 const at=add(add(h.p,vertical,.117),front,.144)
 const primary=rain?lilac:gold,second=rain?amethyst:rose
 const tip=key.tip,jewel=key.jewel
 if(q.gallery){
   const end=beamLimit(city,tip,q.target)
   spark(jewel,.139,gold,.76)
   spark(tip,.122+.078*fire,cream,.8)
   if(fire>.001){
     const path=u=>blend(tip,end,u)
     ribbon(1,2,path,.048,rose,fire)
     ribbon(1,2,path,.022,cream,fire)
     spark(end,.25,cream,fire)
     ring(end,.085+(1-fire)*.15,gold,fire,.022)
   }
   return
 }
 const lit=light*(.72+.24*sin(t*8.27))*(1-.72*q.petals)
 if(lit>.01){
   spark(jewel,.196+.081*sin(t*12.75),primary,lit)
   spark(tip,.245+.19*fire,primary,lit)
   ring(jewel,.121+.032*sin(t*8),second,lit*.92,.011)
   for(let i=0;i<10;i++){
     const u=(t*1.06+i/10)%1,a=2.4*i+3.1*t
     const p=circle(jewel,side,up,a,.106+.162*u)
     spark(p,.044+.035*u,i%2?primary:second,.86*light*sin(u*PI))
   }
 }
 const launch=rain?2.01:2.266
 const emerge=smooth((t-launch)/.181)
 const strike=smooth((t-launch-.116)/.127)*(1-smooth((t-2.8)/.295))
 const origin=add(tip,front,.065)
 const end=q.target||add(add(at,front,rain?14.7:18.4),up,-.32)
 // Let the two orbits settle into one star before the shot. A pearl
 // builds just ahead of the staff and disperses into the trailing rings.
 if(q.orb>.012){
   const charge=q.orb
   const core=add(origin,front,.15+.246*charge)
   const radius=.116+.315*charge
   orb(core,radius,gold,charge)
   for(let j=0;j<10;j++){
     const progress=(j/10+3.9*t)%1
     const r=(1-progress)*.574+.27*radius
     const p=circle(core,side,up,j*2.4-t*6.13,r)
     spark(add(p,front,.12*cos(j)),.074+.066*progress,j%2?cream:rose,charge*sin(PI*progress))
   }
 }
 const halo=smooth((t-.986)/.512)*(1-smooth((t-2.39)/.49))
 for(const [r,count,sign] of [[.777,7,1],[1.175,12,-1]]){
   const grow=smooth((t-(count===7?.996:1.541))/(count===7?.502:.425))
   const alpha=halo*(1-focus)
   if(alpha<.012||grow<=0)continue
   const start=t*sign*.78+(rain?PI:1.333*PI)
   const around=(radius,k)=>circle(at,side,up,k+start,radius)
   ribbon(tau*grow,80,a=>around(r,a),.0125,primary,.64*alpha)
   for(let i=0;i<count*grow;i++){
     const a=i*tau/count
     ribbon(tau/count*.72,9,b=>around(r+.028,a+b),.0075,second,.72*alpha)
     spark(around(r+.028,a),.051,primary,.72*alpha)
   }
 }
 function ray(src,dst,width,color,power){
   if(fire<.002||dist(src,dst)<.045)return
   const path=(u)=>blend(src,dst,u*emerge)
   ribbon(1,2,path,width,color,power*fire)
   ribbon(1,2,path,width*.27,cream,power*fire*.87)
   spark(path(1),width*1.17,primary,power*fire)
 }
 for(const a of starArray(q)){
   const from=circle(at,side,up,a.a,a.r)
   const pos=blend(from,origin,focus)
   const core=a.ring===0
   const color=a.i%3===0?(rain?ice:rose):primary
   const size=(core?.369+.146*q.orb:a.ring===7?.153:.124)*(.918+.082*sin(t*9.1+a.i))
   const area=size*a.size
   if(area<.004)continue
   star(pos,area,color,a.size,rain?-4:-8)
   spark(pos,area*1.63,color,a.size*(rain?.38:.83)*(core?1:1-.91*focus))
   if(!core){
     const orbit=rain?1:-1
     for(let i=1;i<4;i++){
       const p=blend(circle(at,side,up,a.a-(a.ring===7?1:-1)*.048*i,a.r),origin,focus)
       spark(add(p,front,orbit*.008*i),.053/i,color,.37*a.size*(1-focus))
     }
   }
   if(rain&&fire>.001){
     const goal=q.target||circle(end,side,up,a.a*1.06,a.r*.56)
     ray(pos,beamLimit(city,pos,goal),a.ring===7?.065:.042,a.i%2?second:primary,.82)
   }
 }
 if(!rain&&fire>.001){
   const target=beamLimit(city,origin,end)
   ray(origin,target,.423,gold,1.24)
   ray(origin,target,.211,rose,1.53)
   for(let i=0;i<2;i++){
     const around=(u)=>circle(blend(origin,target,u*emerge),side,up,i*PI+t*9+u*13,.11+.13*sin(u*PI))
     ribbon(1,48,around,.033,i?gold:rose,fire)
   }
   for(let i=0;i<3;i++){
     const r=.26+i*.113
     ribbon(tau,38,a=>circle(add(origin,front,i*.179),side,up,a,r),.025,i===1?rose:gold,fire*.83)
   }
 }
 if(strike>.001){
   const hit=beamLimit(city,rain?at:origin,end),life=smooth((t-launch-.124)/.611)
   spark(hit,1.43*strike,primary,.92*strike)
   ring(hit,.12+life*1.52,primary,strike,.054)
   for(let i=0;i<21;i++){
     const p=circle(hit,side,up,i*2.395+t*.16,(.32+i%6*.25)*life)
     spark(add(p,front,-life*(i%3)*.26),.27*strike,i%2?primary:second,strike)
   }
 }
}
