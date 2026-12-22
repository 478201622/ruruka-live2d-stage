// Left and right forewings have separate hinges; the swallowtail lags by a beat.
// The veins, ocelli, scalloped edges and scales are real three-dimensional ribs.
import {add,blend} from '../sim.js'
import {pearl,tau,Z,star} from './stagecraft.js'
import {ink,copper,gold,lemon,milk} from './curio-craft.js'
const {cos,sin,abs,pow}=Math
const fore=[[.018,.04],[.083,.184],[.208,.306],[.389,.39],[.475,.382],[.456,.262],[.432,.172],[.369,.104],[.268,.057],[.135,.018],[.014,-.03]]
const aft=[[.017,.008],[.158,.057],[.302,.056],[.377,.002],[.365,-.096],[.324,-.154],[.273,-.191],[.232,-.225],[.207,-.223],[.179,-.389],[.142,-.201],[.079,-.181],[.028,-.12],[.011,-.045]]
function contour(points,t){
 const i=Math.floor(t),u=t-i,n=points.length
 const a=points[(i+n-1)%n],b=points[i%n],c=points[(i+1)%n],d=points[(i+2)%n]
 return b.map((y,j)=>y+.5*u*(c[j]-a[j]+u*(2*a[j]-5*y+4*c[j]-d[j]+u*(3*(y-c[j])+d[j]-a[j]))))
}
export function butterfly(g,at,m,colors,level,t,variation){
 const {x,y,z,roll,scale:r}=m
 if(r<.025)return
 const origin=at(x,y,z)
 const across=at.dir(cos(roll),0,sin(roll))
 const up=at.dir(-sin(roll),0,cos(roll))
 const front=at.dir(0,-1,0)
 const pt=(a,b,c)=>add(add(add(origin,across,r*a),front,r*b),up,r*c)
 const near=level===0,low=level>1
 const [body,a,b,light]=colors,vein=blend(body,ink,.55)
 const ridge=pt(0,.021,.117),tail=pt(0,.019,-.178)
 if(low)g.line(ridge,tail,r*.026,copper)
 else{
   pearl(g,origin,[.029,.029,.164].map(s=>s*r),body,near?9:6,[across,front,up])
   pearl(g,ridge,[.045,.042,.047].map(s=>s*r),gold,near?9:5)
   for(let j=0;j<5;j++){
     const o=pt(0,.03,.056-.044*j)
     g.line(add(o,across,-.023*r),add(o,across,.023*r),.005*r,j%2?gold:light)
   }
 }
 for(const side of [-1,1]){
   if(!low){
     let q=ridge
     for(let i=1;i<=6;i++){
       const f=i/6
       const p=pt(side*(.01+.083*f*f),.012+.018*f,.13+.135*f)
       g.line(q,p,.005*r,gold)
       q=p
     }
     g.glow(q,r*.051,lemon,.54)
   }
   for(const forewing of [false,true]){
     const flap=.84*m.flap+(forewing?.035:-.086+.101*sin(t+.55))
     const hinge=forewing?.029:-.035
     const wing=(u,v,h=0)=>{
       const bend=.052*sin(u*7.3)*cos(3.1*v)
       return pt(side*u*cos(flap),u*sin(flap)+bend+h+(forewing?.035:0),v+hinge)
     }
     const points=forewing?fore:aft
     const count=points.length*(near?3:1),base=wing(.023,0)
     let last,li,lm
     for(let j=0;j<=count;j++){
       const u=j/count
       const [x,z]=contour(points,u*points.length)
       const bay=1-(.085-.048*(variation%2))*pow(abs(sin(tau*u*(forewing?5:8))),3)
       const edge=wing(x*bay,z*bay),inset=wing(x*bay*.871,z*bay*.871,.002)
       const middle=wing(x*bay*.64,z*bay*.64,.007)
       if(j){
          if(low)g.tri(base,last,edge,j%3?a:b)
          else{
            const gleam=.51+.34*cos(4*u+side)+.14*sin(tau*u*8+t*.4)
            g.quad(li,inset,edge,last,vein)
            g.quad(lm,middle,inset,li,blend(blend(a,b,.65+.32*sin(u*25)),body,.22))
            g.tri(base,lm,middle,blend(b,light,.081+.34*gleam))
            if(near&&j%3===1)g.line(wing(.023,0,.026),wing(x*bay*.871,z*bay*.871,.024),.0056*r,vein,.96)
            g.line(last,edge,.0055*r,gold)
          }
       }
       last=edge;li=inset;lm=middle
     }
     if(!low){
       // A circular gilded eye seen from slightly above each wing.
       const x=forewing?.315:.22,v=forewing?.222:-.087
       const ax=at.dir(side*.044*r*cos(flap),-.044*r*sin(flap),0)
       const ax2=add([0,0,0],up,.056*r)
       g.disk(wing(x,v,.024),ax,ax2,light,1)
       g.disk(wing(x-.008,v-.002,.031),ax.map(k=>k*.72),ax2.map(k=>k*.76),ink,1)
       star(g,wing(x,v,.043),r*.033,lemon,.92,.31,.43,4,[across,up])
       if(near)for(const j of (forewing?[.15,.23,.37,.45,.55,.68]:[.21,.28,.35,.42])){
         const [u,w]=contour(points,j*points.length)
         const o=wing(u*.884,w*.884,.018)
         g.disk(o,add([0,0,0],across,.012*r),add([0,0,0],Z,.014*r),milk,.95)
       }
     }
   }
 }
}
