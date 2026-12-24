import {TAU} from '../ornaments.js'
import {metal,gloss,luminous,glass,voile,gold,rose,pink,ivory,navy,sky,purple} from './shapes.js'
const {cos,sin}=Math

function pin(m){
 const {egg,flower,rod,line}=m
 for(const k of [-1,1]){
   rod([k*13,-9,-3],[k*6,12,-6],2.3,gold,metal)
   egg([k*5,0,-7],[5,5,7],navy)
 }
 line([[-20,-16,1],[-4,1,4],[14,14,1],[18,17,1]],1.15,gold,metal)
 egg([13,-4,5],[5.6,12,2],0x84c9b9,gloss,14,8,-1.22)
 egg([-14,10,5],[6.1,9.5,2],0xa1d7c6,gloss,14,8,.85)
 flower([-2,0,8],16.8,ivory,0xffc3d4,.13)
 flower([11,12,6],10.2,pink,rose,.80)
 flower([-14,-12,6],8.3,rose,pink,-.43)
 for(const [x,y] of [[-15,2],[6,-14],[19,4]])egg([x,y,8],2.33,gold,metal,10,6)
}
function goldenFish(m){
 const {egg,rod,line,ring,quad}=m
 ring([0,1,-3],[15,0,0],[0,15,0],1.2,gold,metal)
 rod([0,0,1],[0,0,-15],4.2,navy)
 egg([-3,0,6],[13,9.4,7.4],ivory,gloss,20,14)
 egg([-8,2,7],[9.2,8.5,7.45],rose,gloss,20,12)
 egg([-8,3,7.5],[10.8,9.72,8.64],0xffd5a3,glass,20,12)
 egg([-11,3,15.1],2.6,gold,metal);egg([-11,3,16.2],1.82,navy,gloss)
 egg([-11.4,3.8,17.6],.59,ivory,luminous,8,4)
 for(let i=0;i<4;i++){
   const x=i*3-3,z=14-.072*x*x
   ring([x,0,z],[1.69,0,0],[0,2.25,0],.38,gold,metal,6,Math.PI,-Math.PI/2)
 }
 for(const sign of [-1,1]){
   let prev
   for(let i=0;i<=14;i++){
     const t=i/14,u=sin(t*Math.PI)
     const a=[-3+t*11,sign*(5+6.2*u),6+1.7*u],b=[-3+t*11,sign*4,6]
     if(prev)quad(a,b,prev[1],prev[0],pink,glass)
     prev=[a,b]
   }
   egg([17+4*sign,13*sign,3],1.9,sky,gloss)
 }
 for(const [x,y,r] of [[-11,16,2.1],[7,16,1.4],[-17,9,1.5],[11,-13,2.2]]){
   egg([x,y,4],r,sky,glass)
   line([[x,y,4],[x*.58,y*.54,3]],.26,gold,metal)
 }
}
function fishTail(m){
 for(const side of [-1,1]){
   let prev
   const root=[0,0,0]
   for(let i=0;i<=12;i++){
     const t=i/12,u=sin(t*Math.PI)
     const edge=[15*t+9*u,side*(16*u*t+8*t),6*u-5*t]
     if(prev){
       m.tri(root,edge,prev,side<0?0xffab8a:rose,glass)
       m.rod(edge,prev,.45,gold,metal,.42,5)
     }
     if(i%3===1)m.rod(root,edge,.49,rose,gloss,.18,5)
     prev=edge
   }
 }
}
function beret(m){
 const {egg,rod,ring,star,line,quad}=m
 const cloth=0x31416a
 // The crown rolls toward the temple. A narrow, separately fitted hatband
 // and a pin under its left side keep the existing tiara in view.
 rod([0,-9,0],[0,2,0],44,navy,0,46,42)
 ring([0,-8,0],[44,0,0],[0,0,44],1.2,gold,metal,44)
 rod([0,-3,0],[0,3,0],45.7,rose,0,46.4,42)
 egg([6,9,0],[57,22,52],cloth,0,40,20,-.083)
 egg([18,29,0],[4,4,4],navy)
 for(let j=0;j<8;j++){
   const a=j*TAU/8
   const pts=[]
   for(let i=0;i<=12;i++){
     const w=i*Math.PI/24,x=57*cos(a)*sin(w),y=22.3*cos(w)+.56
     pts.push([6+x+.083*y,9+y-.083*x,52*sin(a)*sin(w)])
   }
   line(pts,.47,0x4b5c8d)
 }
 let prev
 for(let i=0;i<=32;i++){
   const t=i/32,a=.87+(TAU-1.74)*t
   const edge=[2+13*cos(a),9+13*sin(a),53.3]
   const inner=[edge[0]+7.9*sin(t*Math.PI),edge[1],53.8]
   if(prev)quad(prev[0],edge,inner,prev[1],gold,metal)
   prev=[edge,inner]
 }
 star([8,8,54],8.8,gold,metal,5,-.24)
 star([8,8,56],5.7,0xffefb1,gloss,5,-.24)
 star([-16,10,49],4.5,ivory,metal,4)
 star([23,13,49],4.2,ivory,metal,4)
 egg([8,8,57.3],2.3,rose,gloss)
 egg([27,2.1,47.2],2.2,gold,metal)
}
function charm({rod,egg,star}){
 rod([0,0,0],[0,-15,0],.55,gold,metal)
 for(const y of [3,6,9,13])egg([0,-y,0],1.1,ivory,gloss,8,4)
 star([0,-17,0],5.7,gold,metal,5,.14)
 egg([0,-17,1.3],1.41,ivory,luminous)
}
function eyeLace(m){
 const {rod,line,quad,egg,star}=m
 // The fabric is a narrow curved frame with an actual opening for each
 // iris. No overlay passes in front of the animated pupils or eyelashes.
 const fabric=0x61438f,thread=0xdebeff
 const panel=(x,y,d=0)=>[x,y,64.65-x*x*.0124-(y-57)**2*.005+d]
 for(const s of [-1,1]){
   const hem=(i,t,d=0)=>{
     const a=i*TAU/48,u=cos(a),v=sin(a)
     const x=24.4+u*(17.7+t*6.38)
     const y=57.4+v*(11.65+6*t)+u*3.1+t*(3.3*u**7+1.1*sin(12*a))
     return panel(s*x,y,d)
   }
   for(let i=0;i<48;i++){
     const a=hem(i,0),b=hem(i+1,0),c=hem(i+1,1),d=hem(i,1)
     quad(a,b,c,d,fabric,voile)
     rod(a,b,.51,purple,gloss,.48,5)
     rod(d,c,.58,i%4===0?gold:thread,metal,.56,5)
     if(i%2===1)rod(hem(i-1,0),hem(i+1,1),.27,fabric,0,.27,4)
     if(i%4===2)egg(hem(i,.84,.39),1.14,thread,gloss,8,4)
   }
   line([panel(s*38,60),panel(s*45,63),[s*53,69,34],[s*60,72,17]],.84,thread,metal)
   star(panel(s*42,62,2),6,gold,metal,4,.08)
   egg(panel(s*42,62,3),1.9,0xcda6fb,gloss)
   line([panel(s*40,51,1),panel(s*45,47,1),panel(s*47,37,1)],.46,gold,metal)
   egg(panel(s*47,35,1),[1.9,3.9,2.1],0xdfb8fa,gloss)
 }
 star(panel(0,53,1),5.1,gold,metal,4)
 egg(panel(0,53,2),1.5,0xb393fa,gloss)
}

export const hairParts={sakura_pin:pin,goldfish_clip:goldenFish,star_beret:beret,beret_charm:charm,
 shadow_veil_eye:eyeLace,goldfish_tail:fishTail,petal:m=>m.egg([0,-4,0],[2.6,5.4,1],pink,0,10,6,.32)}
