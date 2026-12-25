// The two permanent overlooks. Bench and cushion surfaces coincide with
// the seated rig's contact points. Their outer edges are open for the legs.
import {blend} from '../sim.js'
import {star,X,Y} from '../revel/stagecraft.js'
import {box,lathe,scale} from '../revel/pavilions.js'
import {sides,brass,gold,cream,red,wine,ice,jade,pink,blossom,night} from '../revel/market-craft.js'
import {ivory,orange,slate,rose,cedar,beam,deck,lanternPost,hanging} from './setpiece-craft.js'

const {sin,cos}=Math
function lookout(ctx,q){
 ctx.local(q.seat.p,0,4.3,s=>{
   deck(s,1.143,.949,-.05,2.387,1.096,wine)
   // A vermilion lintel with gilt ends rests on the terminal tile ridge.
   box(s,1.148,.063,-.336,2.454,.145,.219,wine)
   box(s,0,.105,-.08,.852,.248,.08,cedar)
   for(const e of sides){
     box(s,.78*e,.105,-.079,.051,.25,.08,brass)
     const x=1.148+2.331*e
     box(s,x,.063,-.348,.113,.151,.231,brass)
     lanternPost(s,x,.093,-.044,.852,ice)
     beam(s,[x,.105,-.286],[x,1.058,-.671],.089,wine)
     box(s,x,.693,-.718,.086,.086,.632,wine)
     if(!s.low)star(s,[x,-.099,-.231],.082,cream,1,.31,.47,5)
   }
   // Loose shide ribbons lie below the observer's sight line.
   if(!s.far){
     for(let i=0;i<5;i++){
       const u=i*.881-.622,t=.044*sin(s.t*1.7+i)
       const turn=[u+t,-.121,-.451]
       s.line([u,-.121,-.264],turn,.015,gold)
       s.quad(turn,[u+t+.093,-.121,-.439],[u+t+.121,-.135,-.552],[u+t,-.137,-.602],ivory)
       s.quad([u+t,-.137,-.602],[u+t+.121,-.135,-.552],[u+t*2+.139,-.129,-.716],[u+t*2+.063,-.133,-.738],cream)
     }
   }
 },56)
}

function plate(s,x,y,z){
 const n=s.low?7:16
 lathe(s,x,y,[[.097,z,jade],[.146,z+.021,brass],[.15,z+.035]],n,ivory)
 lathe(s,x,y,[[.109,z+.038,brass],[.109,z+.056]],n,night)
 const amber=[2.104,.782,.064]
 // A moulded, luminous amber jelly, garnished with an osmanthus blossom.
 lathe(s,x,y,[[.097,z+.058,[1.181,.354,.037]],[.086,z+.113,amber],[.067,z+.138]],n,gold)
 star(s,[x-.017,y,z+.141],.044,cream,1,.48,.483,5,[X,Y])
 for(const e of sides){
   const u=x+.057*e
   s.tri([u,y,z+.141],[u+.038*e,y+.026,z+.164],[u,y+.043,z+.131],jade)
 }
 s.glow([x,y+.076,z+.103],.139,gold,.31)
}

function cup(s,x,y,z,side){
 const n=s.low?7:15
 lathe(s,x,y,[[.056,z,brass],[.062,z+.02,jade],[.091,z+.083,ivory],[.094,z+.136]],n,cream)
 lathe(s,x,y,[[.079,z+.137,brass],[.074,z+.139]],n,[.694,.211,.041])
 if(s.low)return
 s.ring([x,y,z+.136],[.092,0,0],[0,.092,0],.007,gold,1,13)
 blossom(s,x,y-.092,z+.095,.033,red,side)
 for(let i=0;i<4;i++){
   const f=(.481*s.t+.25*i)%1
   const p=[x+.062*sin(s.t*1.969+f*4.7+side)*f,y+.024*cos(f*6.2+side),z+.174+f*.287]
   s.glow(p,.087+f*.051,ivory,.217*sin(f*Math.PI))
 }
}

function cushion(s,p,c){
 const [x,y,z]=s.at.local(p)
 box(s,x,y-.1,z-.101,.474,.308,.085,scale(c,.77))
 box(s,x,y-.098,z-.033,.438,.285,.033,c)
 for(const e of sides){
   const u=x+e*.417
   s.line([u,y-.381,z+.004],[u,y+.192,z+.004],.009,gold)
   s.line([x-.412,y-.099+e*.28,z+.004],[x+.412,y-.099+e*.28,z+.004],.008,gold)
   star(s,[u-e*.056,y+.103,z+.007],.062,ivory,1,e*.23,.463,5,[X,Y])
   s.line([u,y+.188,z],[u+e*.058,y+.21,z-.124],.013,gold)
   s.ball([u+e*.058,y+.21,z-.125],[.023,.027,.034],rose,6)
 }
}

function tearoom(ctx,q){
 const middle=blend(q.seat.p,q.friendSeat.p,.5)
 ctx.local(middle,0,3.36,s=>{
   deck(s,0,-.844,-.1,2.129,1.061,cedar)
   for(const e of sides){
     const x=e*1.991
     box(s,x,-1.798,-.1,.07,.07,.472,wine)
     box(s,x,-1.798,.371,.081,.081,.059,brass)
     beam(s,[x,.159,-.257],[x,-.925,-1.216],.084,wine)
     box(s,x,-.117,-1.253,.069,.069,1.01,wine)
     box(s,x,-.117,-.42,.091,.096,.078,brass)
     lanternPost(s,x,.033,-.096,.798,orange)
   }
   box(s,0,-1.793,.241,1.95,.051,.065,wine)
   box(s,0,-1.793,.301,1.95,.055,.019,brass)
   cushion(s,q.seat.p,jade)
   cushion(s,q.friendSeat.p,[.628,.071,.14])
   // Tray and two places, facing the curtain of lanterns over the river.
   for(const e of sides)box(s,.283*e,-.13,-.095,.042,.196,.334,wine)
   box(s,0,-.128,.18,.395,.292,.064,night)
   box(s,0,-.128,.24,.394,.291,.013,brass)
   box(s,0,-.128,.251,.38,.28,.016,wine)
   if(!s.far)for(const e of sides){
     plate(s,.19*e,-.017,.268)
     cup(s,.211*e,-.281,.268,e)
   }
   if(!s.low){
     for(let i=0;i<9;i++){
       const a=i*2.696,r=1.67+.21*sin(a*4)
       const f=(i*.716+s.t*.237)%1
       const p=[r*cos(a+.79*f),-.74+r*.557*sin(a),1.319-f*1.398]
       const edge=.026*sin(Math.PI*f)
       s.tri(p,[p[0]+edge,p[1]+.008,p[2]+edge],[p[0]-edge,p[1],p[2]+edge*.55],i%2?ivory:pink)
     }
   }
 },51)
 // An eave light can be seen from the full length of the return flight.
 ctx.local([79.16,10.813,6.65],180,2.43,s=>{
   beam(s,[0,0,-.412],[0,0,2.011],.061,slate)
   beam(s,[.071,0,1.937],[-.57,0,1.937],.051,brass)
   beam(s,[0,0,1.573],[-.368,0,1.932],.024,brass)
   s.line([-.446,0,1.932],[-.446,0,1.518],.015,wine)
   hanging(s,-.446,0,1.301,.219,orange)
 },84)
}

export function rest(ctx,site){
 if(site.id==='tea')tearoom(ctx,site)
 if(site.id==='owl')lookout(ctx,site)
}
