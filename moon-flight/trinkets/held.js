import {TAU} from '../ornaments.js'
import {metal,gloss,luminous,gold,rose,pink,ivory,navy,sky,mint} from './shapes.js'

const {sin,cos}=Math
function handle(m,height,color,radius){
 const {rod,egg}=m
 rod([0,-25,0],[0,height,0],4.45,color,gloss,radius,14)
 egg([0,-25,0],4.56,color,gloss)
 for(const y of [-23,16])rod([0,y-1,0],[0,y+1.7,0],4.99,gold,metal,4.97,14)
}
function spinner(m){
 const {quad,tri,egg,line,star}=m
 for(let i=0;i<5;i++){
   const a=TAU*i/5
   const at=(x,y,z)=>[x*cos(a)+y*sin(a),y*cos(a)-x*sin(a),z]
   const edge=at(-21,39,1)
   const paint=[rose,ivory,sky,0xffb058,mint][i],accent=i%2?rose:ivory
   tri(at(0,0,0),edge,at(18,23,0),paint)
   line([edge,at(18,23,0)],1.12,gold,metal)
   let prev
   for(let j=0;j<=12;j++){
     const u=j/12,v=sin(u*Math.PI)
     const left=at(-21*(1-u),39*(1-u),1+3*u+10*v)
     const right=at(18*(1-u),23*(1-u),12*v+4*u)
     if(prev){
       quad(left,prev[0],prev[1],right,j<=6?paint:accent)
       line([left,prev[0]],.64,ivory)
     }
     prev=[left,right]
   }
 }
 egg([0,0,6.4],6.45,gold,metal)
 star([0,0,13],5.6,ivory,luminous)
}
function sparkler(m){
 handle(m,117,0x734569,1.46)
 m.rod([0,71,0],[0,117,0],1.89,0xffbc55,metal,2.74)
 m.egg([0,117,0],3.3,0xffdd89,luminous)
}
function camera(m){
 const {rod,block,ring,egg,star}=m
 handle(m,9,navy,4.7)
 block([47,6,2],[39,25,12],navy)
 block([47,11,2],[38.8,15.5,13.8],ivory)
 block([47,-5,2],[39.5,1.6,14],gold,metal)
 block([47,-14,15.25],[22,1.43,2.2],0x182335)
 block([47,-11.7,15.25],[22,.4,2.2],ivory)
 block([31,32,5],[5,2.1,5],rose,gloss)
 block([64,31,2],[10,4.8,9],navy)
 block([64,31,12],[8,3.6,1.3],sky,luminous)
 star([78,12,17],5,gold)
 rod([46,9,11],[46,9,23],15.5,navy,0,15.5,22)
 egg([46,9,23],[13.6,13.6,3],0x204472,gloss,22,12)
 for(const r of [14.1,10.8])ring([46,9,24.2],[r,0,0],[0,r,0],1,gold,metal)
 egg([46,9,25],[8.2,8.2,3.5],0x142b4a,gloss)
 egg([42,12,28.2],2.1,sky,luminous)
 egg([49,5,28.1],1.43,0xc1adfb,gloss)
 ring([45.81,9,28],[6,0,0],[0,6,0],.61,sky,luminous,12,1.21,-.72)
 block([23,22,16.5],[7,3.8,1],navy)
 block([23,22,17.7],[5,2.7,.47],0x687eb8,gloss)
 egg([74,21,16.2],2.1,rose,luminous)
 for(const x of [17,21,25])block([x,13,16.5],[1.48,6,1],x===17?rose:x===21?gold:sky,gloss)
}
function umbrella(m){
 const {rod,egg,tri,quad,line,ring}=m
 handle(m,403,0x5f2d44,3.5)
 rod([0,279,0],[0,349,0],4.1,0xa35f35,0,4)
 rod([0,326,0],[0,342,0],8.4,gold,metal,8.8,16)
 rod([0,388,0],[0,415,0],8.8,navy,0,6.5,16)
 egg([0,416,0],6.9,gold,metal)
 const cnt=36
 const pt=(a,d,h=0)=>[sin(a)*d*266,403-66*d**1.43+h,cos(a)*d*266]
 const band=[0,.14,.18,.66,.69,.86,.883,.956,1]
 for(let i=0;i<cnt;i++){
   const a=TAU*i/cnt,b=TAU*(i+1)/cnt
   const strip=[navy,gold,i%2?0x495481:0x535e87,ivory,i%2?0x935b82:0x925979,gold,0xfad3d2,0xac3d64]
   const rib=[]
   for(let j=1;j<band.length;j++){
     const r=band[j-1],d=band[j]
     quad(pt(a,r),pt(a,d),pt(b,d),pt(b,r),strip[j-1],j===2||j===6?metal:0)
     if(!r)rib.push(pt(a,r,-2))
     rib.push(pt(a,d,-2.6))
   }
   line(rib,1.35,0xa66345,0)
   line([pt(a,1),pt(b,1)],1.9,gold,metal)
   rod([0,335,0],pt(a,.42,-4),1.05,0xc47f4e,0,.92,5)
   egg(pt(a,1,-1),2.85,gold,metal,7,4)
   const mid=(a+b)/2
   // Cut foil stars follow the slope of the paper rather than facing the camera.
   for(const side of [-1,1]){
     for(let j=0;j<8;j++){
       const tip=k=>pt(mid+.069*cos(k*TAU/8)*(k%2?.26:1),.77+.071*sin(k*TAU/8)*(k%2?.28:1),side*1.25)
       tri(pt(mid,.77,side*1.25),tip(j),tip(j+1),i%3?ivory:gold,metal)
     }
   }
   if(i%6===3){
     const [x,y,z]=pt(a,1)
     rod([x,y,z],[x,y-28,z],.71,gold,metal)
     egg([x,y-30,z],4.5,pink,gloss)
     rod([x,y-35,z],[x,y-49,z],1.9,rose,0,3.4)
   }
 }
 ring([0,394,0],[21,0,0],[0,0,21],2.8,gold,metal)
}
export const heldParts={paper_umbrella:umbrella,instant_cam:camera,sparkler_stick:sparkler,
 glow_pinwheel(m){
   handle(m,105,0x4c7492,2.2)
   m.rod([0,105,-6],[0,105,18],2,gold,metal)
   m.egg([0,105,-5],4.2,ivory,gloss)
 },spinner}
