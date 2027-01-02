// Luminous glass, two polar rings and an orbit of hand-cut stars. All light
// is drawn in the shared festival batch, including the moving caustics below.
import {add,blend,smooth} from '../sim.js'
import {times} from '../ornaments.js'
import {ice,sea,milk,gold,pearl,star,tau,Z,gate} from '../revel/stagecraft.js'
import {drawGoldfish} from '../revel/pond-fish.js'
import {withinGlobe} from './swim-space.js'
const {cos,sin,sqrt}=Math
const mist=[.62,1.91,2.21],rose=[2.02,.78,1.29],brass=[.95,.48,.103]
export function starBowl(g,at,state,t,low,tempo,pose){
 const {pond:{stars=[]},feed,home,knock}=state
 const bob=sin(t*.98)*.035,R=.605,n=low?18:44
 const p=(x=0,y=0,z=0)=>at(x,y-.085,1.285+z+bob)
 const o=p(),radius=z=>sqrt(Math.max(0,R*R-z*z))
 const ring=(z,r,w,c,a)=>g.ring(p(0,0,z),at.dir(r),at.dir(0,r),w,c,a,n)
 // The meridian rotates very slowly behind the fish.
 const arc=a=>p(.65*cos(a),.114+.055*sin(t*.45),.65*sin(a))
 for(let i=0;i<n;i++)g.line(arc(tau*i/n),arc(tau*(i+1)/n),.009,brass)
 for(const side of [-1,1]){
   ring(side*.57,radius(.57),.013,gold)
   ring(side*.585,radius(.585),.007,brass)
   const q=arc(side===1?0:Math.PI)
   pearl(g,q,[.052,.04,.068],gold,9)
   pearl(g,add(q,at.dir(0,-.034)),[.032,.02,.043],sea,8)
   const end=add(q,Z,-.26-.045*cos(t+side))
   g.line(q,end,.004,gold)
   star(g,end,.082,gold,1,.1*sin(t*2),.4,4,[at.dir(1),Z])
 }
 const fish=stars.map((f,i)=>{
   const listen=f.id===knock?.id?knock:null
   const q=pose(0,1,t+i*3.24,feed,home?.fish.id===f.id?home:null,tempo,listen)
   const [x,y,z]=q.p
   const beat=i*tau/Math.max(1,stars.length)+t*.57
   const land=feed?gate(feed.age,.2,1.28,3.14,4.94):0
   const aim=listen?Math.max(listen.follow,gate(listen.age,0,.45,.55+listen.taps*1.35,1.35+listen.taps*1.35)):0
   const height=(i-(stars.length-1)/2)*.177
   const cruise=[x*.515,.16*cos(beat),height+z*(stars.length>2?.45:1.03)]
   const fed=blend(cruise,[(i-(stars.length-1)/2)*.18,.18*cos(i*2.24),.322+.017*sin(t*5+i)],land)
   const pos=blend(fed,[x*.63,-.265+y,z*1.72],aim)
   const size=(stars.length>2?.207:.254)*(f.size==='巨型'?1.12:f.size==='袖珍'?.84:1)*(f.species==='s_ribbon_eel'?.8:1)
   const center=p(...withinGlobe(pos,f.species,size,R,.454))
   drawGoldfish(g,center,at.dir(...q.dir),size,f.species,t+i*3.24,low,{...q,size,mark:f.mark,shiny:f.shiny,wash:.03})
   return {center,listen}
 })
 g.flush(0)
 const xyz=(a,z)=>p(radius(z)*cos(a),radius(z)*sin(a),z)
 const bands=low?6:14
 for(let i=0;i<n;i++){
   const a=tau*i/n,b=tau*(i+1)/n
   for(let j=0;j<bands;j++){
     const h=Math.PI*j/bands-Math.PI/2
     const z=R*sin(h),end=R*sin(h+Math.PI/bands)
     const edge=1-Math.abs(sin(a)*cos(h))
     g.quad(xyz(a,z),xyz(b,z),xyz(b,end),xyz(a,end),z<-.24?ice:z>.31?mist:sea,.026+edge**4*.16)
   }
 }
 const water=.464+sin(t*2.6)*.01
 g.disk(p(0,0,water),at.dir(radius(water)),at.dir(0,radius(water)),sea,.2)
 g.flush(1)
 ring(water,radius(water),.004,mist,.66)
 g.ring(o,times(g.view.R,R),times(g.view.U,R),.006,mist,.64,n)
 for(const [i,a] of [3.61,3.87,5.92].entries()){
   for(let k=0;k<10;k++){
     const z=(i===2?-.375:.1)+k*.029
     g.line(xyz(a,z),xyz(a,z+.03),(i===1?.009:.022)*sin((k+.5)*Math.PI/10),milk,.53)
   }
 }
 for(let i=0;i<(low?13:40);i++){
   const k=(t*.136+i*.613)%1,a=.318*t+i*2.41
   const z=feed&&i%2?.46-.43*((k+feed.age*.35)%1):-.51+1.01*k
   const r=radius(z)*(feed&&i%2?.39:.82)
   const q=p(r*cos(a),r*sin(a),z)
   star(g,q,(i%3?.011:.023)*sin(Math.PI*k),i%3?mist:gold,.74,a)
   if(i%5===0)g.glow(q,.074,ice,.2)
 }
 for(const {center,listen} of fish){
   g.glow(center,.18,listen?.taps?gold:sea,.25)
   if(listen?.ring<.84)g.ring(p(0,-.61),at.dir(.055+listen.ring*.48),times(Z,.055+listen.ring*.48),.006,gold,1-smooth(listen.ring/.84),28)
 }
 for(let j=0;j<6;j++){
   const a=t*.35+j*tau/6
   const q=p(.753*cos(a),.62*sin(a),.183*cos(a)-.076)
   star(g,q,j%2?.046:.031,j%2?rose:gold,.94,.48*t)
   g.glow(q,.113,j%2?rose:gold,.31)
 }
 g.flush(2)
}

// Twelve settings on the brass rail echo the actual residents, including
// fish from the paper-net stall. Leave the chime and star cup in place.
export function caustics(g,at,t,low,count){
 for(const s of [-1,1]){
   const spire=at(s*.978,-.38,.456)
   const side=(dx,dz)=>at(s*(.978+dx),-.38,.456+dz)
   pearl(g,spire,[.048,.042,.053],gold,7)
   // Outward-turned gold fins catch the rising bubbles at either corner.
   const tip=side(.118,.139)
   for(const j of [0,1]){
     const path=q=>side(.118*q+(j?.044:-.052)*sin(q*Math.PI),.139*q)
     for(let i=0;i<6;i++){
       const a=path(i/6),b=path((i+1)/6)
       g.line(a,b,.006,brass)
       g.tri(a,b,side(.059,.0695),j?sea:ice)
     }
   }
   star(g,tip,.041,gold)
   g.glow(spire,.14,sea,.31)
 }
 for(let i=0;i<12;i++){
   const p=at((i-5.5)*.154,-.435,-.446)
   const lit=i<count
   g.ring(p,at.dir(.028),times(Z,.022),.004,brass,.88,8)
   if(lit){
     star(g,p,.026,mist,1,.03,.37,4,[at.dir(1),Z])
     g.glow(p,.068,ice,.42+.18*cos(t*2+i))
   }
 }
 for(let i=0;i<(low?6:19);i++){
   const a=i*3.95+t*.67,x=.73*cos(a+i),y=.241*sin(a*.46+i)
   const u=.076+.036*sin(i+2*t),v=.035+.018*cos(i+t)
   const o=at(x,y,-.319+.017*sin(i))
   g.ring(o,at.dir(u*1.47,0,.016),at.dir(0,v),.005,sea,.11+.063*cos(2*a),10)
   g.glow(o,.121,ice,.091)
 }
 g.flush(2)
}
