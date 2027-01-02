// A single star rests just above the aquarium, on its own bridge across
// the rim. This small cup belongs to the first night, before shop upgrades.
import {add,smooth} from '../sim.js'
import {times} from '../ornaments.js'
import {gold,ice,milk,pearl,star,tau,sea,vase,Z} from '../revel/stagecraft.js'
import {drawGoldfish} from '../revel/pond-fish.js'
import {withinGlobe} from '../sim/swim-space.js'
const {sin,cos,sqrt}=Math
const brass=[.71,.29,.056],lacquer=[.018,.048,.122],light=[.72,1.68,2.26]
const sphere=r=>sqrt(Math.max(0,.334**2-r**2))

export function starCup(g,at,state,t,low,pose){
 const {cup:f,tackle}=state.pond,n=low?12:32
 if(tackle?.marble){
   const o=at(-.17,-.36,.469)
   vase(g,at(-.17,-.36,.414),[[0,.06,brass],[.024,.047,gold],[.027,0,brass]],10)
   pearl(g,o,[.043,.043,.043],sea,10)
   g.flush(0)
   g.glow(o,.18,ice,.49)
   star(g,add(o,Z,.046),.027,milk,.92,t*.86)
   g.flush(2)
 }
 if(!f)return
 const p=(x=0,y=0,z=0)=>at(.47+x,y-.04,.85+z)
 const hoop=(z,r,thick,color,opacity=1)=>g.ring(p(0,0,z),at.dir(r),at.dir(0,r),thick,color,opacity,n)
 const ring=(r,z=0)=>at.dir(r,0,z)
 // The wood rail is supported at both ends by the old tank.
 for(const s of [-1,1]){
   g.line(at(.47+s*.118,-.385,.426),at(.47+s*.118,.385,.426),.051,lacquer)
   g.line(at(.47+s*.118,-.385,.447),at(.47+s*.118,.385,.447),.008,brass)
 }
 vase(g,p(),[[-.405,.23,brass],[-.391,.236,gold],[-.358,.192,lacquer],[-.337,.177,brass],[-.288,.176,lacquer],[-.28,.184,gold],[-.28,0,lacquer]],n)
 hoop(-.36,.2,.006,gold)
 hoop(.272,sphere(.272),.011,gold)
 hoop(.265,sphere(.265),.005,brass)
 for(let i=0;i<8;i++){
   const a=tau*i/8
   pearl(g,p(.192*cos(a),.192*sin(a),-.307),[.011,.011,.018],i%2?gold:ice,5,null,3)
 }
 // Carved crescent behind the cup. Its opening frames the visitor.
 const cres=(u,inner)=>p(-.026+(.389-(inner?.075*sin(u*Math.PI):0))*cos(1.41+u*3.69),.139,
     (.394-(inner?.061*sin(u*Math.PI):0))*sin(1.41+u*3.69))
 for(let i=0;i<n;i++){
   const l=i/n,r=(i+1)/n
   g.quad(cres(l,false),cres(r,false),cres(r,true),cres(l,true),i%2?brass:[.92,.46,.097])
   g.line(cres(l,false),cres(r,false),.006,gold)
 }
 const charm=p(.276,.082,.281+.012*sin(2*t))
 g.line(cres(0),charm,.003,brass)
 star(g,charm,.066,gold,1,.22*sin(t),.4,5,[ring(1),Z])
 const [x,y,z]=pose.p
 const size=(f.kind==='s_ribbon_eel'?.181:.218)*(f.size==='巨型'?1.16:f.size==='袖珍'?.86:1)
 const here=p(...withinGlobe([x*.21,y*.72,z*.714],f.species,size,.334,.21))
 drawGoldfish(g,here,at.dir(...pose.dir),size,f.species,t,low,{...pose,size,mark:f.mark,shiny:f.shiny,wash:.02})
 g.flush(0)

 const facet=(a,z)=>p(sphere(z)*cos(a),sphere(z)*sin(a),z)
 const rings=low?5:10
 for(let i=0;i<n;i++){
   const a=tau*i/n,b=tau*(i+1)/n,edge=Math.pow(Math.abs(cos(a)),8)
   for(let k=0;k<rings;k++){
     const z1=-.28+.547*k/rings,z2=-.28+.547*(k+1)/rings
     g.quad(facet(a,z1),facet(b,z1),facet(b,z2),facet(a,z2),
       k<2?ice:k===rings-1?light:sea,.052+.18*edge+(k<2?.109:0))
   }
 }
 const level=.215+.005*sin(2.77*t)
 g.disk(p(0,0,level),ring(sphere(level)),at.dir(0,sphere(level)),sea,.17)
 g.flush(1)
 hoop(level,sphere(level),.0037,light,.75)
 g.ring(p(),times(g.view.R,.333),times(g.view.U,.333),.004,light,.64,n)
 for(const s of [-1,1]){
   for(let i=0;i<8;i++){
     const a=s===1?5.865:3.64,z=i*.021+(s===1?-.153:.011)
     g.line(facet(a,z),facet(a,z+.021),.017*sin(Math.PI*(i+.5)/8),light,.57)
   }
 }
 const {knock:k,feed}=state,reply=k?.id===f.id
 if(reply&&k.ring<.86){
   const r=.02+k.ring*.28
   g.ring(p(0,-.342),ring(r),[0,0,r],.0045,gold,1-smooth(k.ring/.86),24)
 }
 g.glow(here,.152,reply&&k.taps?gold:ice,.27)
 g.glow(charm,.14,gold,.64)
 for(let j=0;j<(low?6:23);j++){
   const a=2.4*j+t*.525,u=(j*.712+t*.189)%1
   const z=feed&&j%2?.28-.326*((u+feed.age*.37)%1):-.224+.43*u
   const r=feed&&j%2?.066:.78*sphere(z),o=p(r*cos(a),r*sin(a),z)
   star(g,o,(feed?.017:.011)*sin(Math.PI*u),j%4?gold:light,.92,t+j)
 }
 g.flush(2)
}
