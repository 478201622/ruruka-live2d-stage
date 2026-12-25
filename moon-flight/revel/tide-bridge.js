// Timber gangway over the low parapet between two existing harbour lights.
// Only the inner two lantern pairs touch the old quay. The outer piles
// continue below the water surface, in both main and reflected views.
import {star,rod} from './stagecraft.js'
import {lathe,box,scale} from './pavilions.js'
import {sides,ink,timber,brass,gold,paper,ice,cream,wine} from './market-craft.js'
import {slopeStart,slopeEnd,tideFloor} from './tide-sites.js'
import {tidePosts} from './tide-paths.js'

const {cos,sin,PI}=Math
const beam=[.082,.024,.026],plank=[.318,.135,.072],rope=[.563,.331,.147]
const blue=[.041,.851,1.662],amber=[2.213,.588,.093],lacquer=[.458,.043,.026]
function lamp(s,u,v,z,key){
 const chilled=key===2,c=chilled?ice:amber
 const angle=PI*.25,w=.13
 box(s,u,v,z-.026,w,w,.043,beam)
 const along=(a,h,r)=>[u+cos(a)*r,v+sin(a)*r,z+h]
 for(let j=0;j<4;j++){
   const a=angle+j*PI*.5,b=a+PI*.5
   const tint=scale(c,.78+.117*sin(s.t*2.31+j+u))
   s.quad(along(a,.017,.136),along(b,.017,.136),along(b,.232,.156),along(a,.232,.156),tint)
   s.line(along(a,0,.139),along(a,.233,.161),.008,beam)
   if(!s.low)for(const h of [.047,.194]){
     const r=.141+h*.081
     s.line(along(a,h,r),along(b,h,r),.004,brass)
   }
   const A=[-sin(a+.785),cos(a+.785),0]
   star(s,along(a+.785,.12,.108),.051,cream,1,0,.389,4,[A,[0,0,1]])
   s.tri(along(a,.236,.209),along(b,.236,.209),[u,v,z+.339],j%2?wine:beam)
   s.line(along(a,.236,.209),along(b,.236,.209),.008,brass)
 }
 box(s,u,v,z+.218,.146,.146,.02,beam)
 s.ball([u,v,z+.344],[.031,.031,.041],gold,7)
 s.glow([u,v,z+.14],.642,c,.427)
}

function boards(s){
 const n=s.low?25:39
 const span=(slopeEnd-slopeStart)/n
 const foot=(i,v,z=0)=>{
   const u=slopeStart+span*i
   return [u,v,tideFloor(u,v)+z]
 }
 for(let i=0;i<n;i++){
   const a=i,b=i+1
   const tint=scale(plank,.719+.059*sin(i*52.117)+.116*cos(i*3.077)+.12*cos(i*.45))
   s.quad(foot(a,-.993,.008),foot(a,.993,.008),foot(b,.993,.008),foot(b,-.993,.008),tint)
   s.line(foot(a,-.987,.01),foot(a,.987,.01),s.low?.008:.005,beam)
   if(!s.low){
     s.line(foot(a+.039,-.83,.012),foot(a+.039,.83,.012),.003,scale(tint,1.55))
     for(let j=0;j<2;j++){
       const d=.18+.257*j+.095*cos(i*2.16+j)
       s.line(foot(a+d,-.713+.137*sin(i),.011),foot(a+d+.048,.568+.259*cos(3*i),.012),.002,scale(tint,.646))
     }
   }
   for(const e of sides){
     const x=.993*e,y=.891*e
     s.quad(foot(a,x,-.169),foot(b,x,-.169),foot(b,x,.056),foot(a,x,.056),beam)
     s.quad(foot(a,y,.049),foot(b,y,.049),foot(b,x,.057),foot(a,x,.057),lacquer)
     s.quad(foot(a,y,.049),foot(b,y,.049),foot(b,y,.003),foot(a,y,.003),beam)
     s.line(foot(a,x,.055),foot(b,x,.055),.008,brass)
     if(!s.low)s.line(foot(a,.838*e,.013),foot(b,.838*e,.013),.006,rope)
   }
   if(!s.far&&i%4===2){
     const u=slopeStart+(i+.5)*span,h=tideFloor(u,0)
     for(const e of sides){
       const x=.756*e
       const pt=[u,x,h+.018]
       star(s,pt,.054,ice,1,0,.32,4,[[1,0,(tideFloor(u+.02,x)-tideFloor(u-.02,x))/.04],[0,1,0]])
       s.glow(pt,.167,blue,.42)
     }
   }
 }
}

export function drawGangway(s){
 boards(s)
 for(let i=0;i<tidePosts.length;i++){
   const u=tidePosts[i]
   const lit=i===0||i===2||i===5
   const ends=i===0||i===5
   for(const e of sides){
     const v=.925*e,h=tideFloor(u,v),cap=h+(lit?.875:.581)
     const root=u<20?1.094:-.13
     box(s,u,v,root,.068,.068,cap-root,beam)
     box(s,u,v,h+.027,.091,.091,.184,lacquer)
     box(s,u,v,h+.204,.094,.094,.027,brass)
     box(s,u,v,cap-.048,.087,.087,.061,brass)
     if(lit)lamp(s,u,v,cap+.013,i)
     else s.ball([u,v,cap+.016],[.079,.079,.052],brass,7)
     if(i>0){
       const a=tidePosts[i-1]
       for(const top of [true,false]){
         const points=[],n=s.low?4:9
         for(let j=0;j<=n;j++){
           const f=j/n,x=a+(u-a)*f
           points.push([x,v,tideFloor(x,v)+(top?.549:.403)-.093*sin(f*PI)])
         }
         s.path(points,top?.021:.012,top?rope:timber)
         if(top&&!s.low)for(let j=1;j<n;j+=2){
           const p=points[j],r=.031
           s.ball(p,[r,r,r],gold,6)
           if(j===5){
             const q=[p[0],p[1],p[2]-.093]
             s.line(p,q,.006,gold)
             star(s,q,.054,paper,1,.14*sin(2*s.t+i),.557,5)
           }
         }
       }
     }
     if(u>20&&!ends){
       const a=[u,v,h-.11],b=[u+.623,v,-.012]
       rod(s,a,b,.044,.051,timber,6)
       lathe(s,u,v,[[.094,-.05,ink],[.095,.094,brass],[.095,.117]],8,timber)
     }
   }
 }
}
