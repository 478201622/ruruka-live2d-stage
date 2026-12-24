import {TAU} from '../ornaments.js'
import {servings} from './poses.js'
import {cloth,metal,gloss,glass,ivory,rose,pink,gold,sky,mint} from './shapes.js'

const {sin,cos}=Math
const pastry=0xec994e,honey=0xffc579,brown=0xad572f
function paperSleeve({rod,star},fill){
 rod([0,-24,0],[0,13,0],3.6,fill,cloth,5.2,14)
 for(const [y,r] of [[-23,3.9],[10,5.1],[13,5.3]])
   rod([0,y-1,0],[0,y+1,0],r,gold,metal,r,14)
 star([0,18,7],4,ivory)
}
function cone(m,stage){
 const {rod,egg,line}=m
 paperSleeve(m,mint)
 rod([0,13,0],[0,53,0],5.35,pastry,cloth,16.9,22)
 for(const dir of [-1,1])for(let j=0;j<10;j++){
   const stripe=[]
   for(let k=0;k<=10;k++){
     const y=13+k*4,r=5.58+k*1.16,a=TAU*j/10+dir*k*.337
     stripe.push([cos(a)*r,y,r*sin(a)])
   }
   line(stripe,.48,honey,cloth,4)
 }
 rod([0,51,0],[0,55,0],17.3,honey,cloth,17.8,22)
 for(let i=2;i>=stage;i--){
   const [y,r]=servings.mint_cone[i]
   egg([0,y,0],r,[0x71e3cd,0xffb3bc,0xffead2][i],cloth,22,14)
   if(i===2)continue
   for(let j=0;j<11;j++){
     const a=TAU*j/11
     egg([r*.76*sin(a),y-r*.56,r*.76*cos(a)],[4.5,3.6,4.1],i?pink:mint,cloth,9,6)
   }
   for(let j=0;j<21;j++){
     const a=TAU*j*.381,h=.71*sin(j*4.7)-.023,l=r*Math.sqrt(1-h*h)
     egg([l*cos(a),y+h*r,l*sin(a)],[1.75,.87,1.65],i?rose:0x72404a,cloth,6,4,a)
   }
 }
}
function pastryFish(m,stage){
 const {egg,rod,tri,line,ring}=m
 paperSleeve(m,rose)
 rod([0,13,0],[0,34,0],5,ivory,cloth,15,16)
 rod([0,32,0],[0,35,0],15.5,rose,cloth,16.5,16)
 // Vertical taiyaki. The fin edges are pressed into both sides of the waffle.
 for(const s of [-1,1]){
   const tip=[-14,31,s*3]
   tri([6,45,0],tip,[2,36,s*7],honey)
   tri([6,45,0],[18,31,s*3],[2,36,s*7],pastry)
   for(const x of [-11,-4,8,15])rod([3,44,s*3],[x,33,s*5],.82,brown,cloth)
 }
 const [y,r]=servings.sakura_taiyaki[stage]
 egg([1,46,0],[12,10,8],pastry,cloth)
 if(stage<2){
   egg([0,60,0],[17,19,10.8],honey,cloth,22,14,.17)
   for(const s of [-1,1]){
     for(let i=-1;i<=1;i++)for(let j=0;j<3;j++){
       const x=i*7+(j===1?2:0),ay=53+6*j
       const z=s*(11.5-.017*x*x-.015*(ay-60)**2)
       ring([x,ay,z],[3.48,0,0],[0,3.7,0],.63,pastry,cloth,7,Math.PI)
     }
     const b=[-5,67,s*10]
     tri(b,[-17,46,s*12],[1,58,s*11],pastry)
     line([b,[-17,46,s*12],[1,58,s*11]],.67,brown)
     line([[13,49,s*2],[20,57,s*1],[21,69,s*1],[12,73,s*2]],1.2,brown)
   }
 }
 if(!stage){
   egg([0,y,0],[16,r,12],pastry,cloth,19,12,-.12)
   for(const s of [-1,1]){
     egg([-5,84,s*11.3],3,ivory,cloth)
     egg([-5,84,s*13.1],1.68,brown,gloss)
     line([[-13,74,s*5.1],[0,70,s*11.3],[13,74,s*5.1]],1.08,brown)
     egg([1,94,s*2],[5.6,2.4,3],honey)
   }
 }else{
   egg([0,y+8,0],[r*.82,3.2,7],0x954244)
   for(const s of [-1,1])egg([s*9,y+6,0],[3,4,6],honey)
 }
}
function apple(m,stage){
 const {rod,egg,line}=m,[height,r]=servings.candied_apple[stage]
 rod([0,-26,0],[0,43,0],3.4,honey,cloth,2.2,12)
 rod([0,-23,0],[0,14,0],4.4,rose,cloth,4.9,12)
 for(const z of [-1,1])egg([z*7,18,0],[7,4,2],pink,cloth,12,6,z*.36)
 egg([0,17,0],3.9,gold,metal)
 egg([0,height,0],[r*(1+.11*stage),r,r],0xcc1932,gloss,22,14)
 for(let i=0;i<3;i++){
   const t=.1+i*.117
   egg([-.62*r,height+r*t,.75*r],[1.5,2.8,1.2],0xffc7a4,gloss,8,6,-.16)
 }
 if(!stage){
   for(const s of [-1,1])egg([s*8,77,0],[11,8,13],0xdb223c,gloss)
   line([[0,80,0],[1,85,0],[4,88,0]],1.8,brown)
   egg([-5,86,0],[7,2.3,3],0x60bd7e,cloth,10,6,-.25)
 }else{
   // The exposed cream crescent shows the side of the previous bite.
   egg([-.28*r,height+.67*r,.1*r],[r*.78,r*.37,r*.81],0xffe4ae,cloth,18,8,.42)
   for(const sign of [-1,1])egg([sign*r*.44,height+r*.6,0],[r*.37,r*.3,r*.61],0xffefbb)
 }
}
function dango(m,stage){
 const {rod,egg}=m
 rod([0,-27,0],[0,43,0],3.9,brown,cloth,2.4,12)
 paperSleeve(m,sky)
 for(let i=2;i>=stage;i--){
   const [y,r]=servings.seasalt_dango[i]
   egg([0,y,0],r,[pink,ivory,0x9bd798][i],gloss,20,12)
   for(let k=0;k<3;k++){
     const a=TAU*k/3+i*.7
     egg([9*cos(a),y+4.4,9*sin(a)],2.1,0xfff9e9)
   }
 }
 const height=servings.seasalt_dango[stage][0]
 egg([0,height+9,0],[8.2,3.42,8.42],0xfff7e9,gloss)
}
function goblet(m,id,stage){
 const {rod,egg,star,ring}=m,[height,r]=servings[id][stage],snow=id==='star_shaved_ice'
 const stem=snow?0x686aa7:0x4a847d
 paperSleeve(m,stem)
 rod([0,13,0],[0,40,0],5.4,stem,gloss,20,22)
 rod([0,27,0],[0,34,0],12.7,ivory,cloth,17.3,22)
 ring([0,40,0],[20,0,0],[0,0,20],1.45,gold,metal)
 star([0,33,17.2],5.1,gold)
 if(snow){
   egg([0,44,0],[19,11,19],0xb0effa,cloth,20,10)
   if(stage!==2)egg([0,57,0],[21,17,21],sky,cloth,20,12)
   egg([0,height,0],r,stage?0xd1efff:0xb59cfa,cloth,22,14)
   for(let i=0;i<17;i++){
     const a=i*TAU/17,sr=r*.74
     egg([sr*cos(a),height+r*(.18+.24*sin(a*4)),sr*sin(a)],r*.272,i%2?0xbcdcfb:ivory,cloth,8,4)
   }
   star([5,height+r*.76,r*.7],6.2,gold)
 }else{
   egg([0,height,0],[17,r,17],0xffae31,gloss,22,14)
   egg([0,height,0],[19.3,r+1,19.3],0xffd778,glass,22,14)
   egg([0,44,0],[18,9.6,18],0xe78028,gloss,20,9)
   for(let i=0;i<7;i++){
     const a=i*TAU/7
     m.flower([18.3*sin(a),height+3,18.3*cos(a)],3.2,ivory,gold,a)
   }
   egg([-7,height+r-.2,0],[6.4,1.6,3.5],0x60a876,cloth,12,6,-.32)
 }
}
export function treat(m,id,stage){
 if(id==='mint_cone')cone(m,stage)
 else if(id==='sakura_taiyaki')pastryFish(m,stage)
 else if(id==='candied_apple')apple(m,stage)
 else if(id==='seasalt_dango')dango(m,stage)
 else goblet(m,id,stage)
}
