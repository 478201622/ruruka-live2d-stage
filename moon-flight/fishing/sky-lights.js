import {add,blend,smooth} from '../sim.js'
import {times} from '../ornaments.js'
import {gold,ice,milk,star,tau,Z} from '../revel/stagecraft.js'

// Batched with the existing festival ornaments; there are no point lights.
export function shoalLights(g,shoal,low){
 if(!shoal||g.view.mirror)return
 const {fish,lock,pull,time:t}=shoal,{R,U}=g.view
 const circle=(p,r,w,hue,k)=>g.ring(p,times(R,r),times(U,r),w,hue,k,36)
 for(const q of fish){
   const a=q.alpha,at=q.p
   const hue=blend(ice,q.pigment,.66)
   g.glow(at,.57*q.length,hue,a*.54)
   const axis=[Math.sin(q.angle),Math.cos(q.angle),Math.sin(q.pitch)]
   for(let i=0;i<(low?2:6);i++){
     const x=(i*.34+t*.71+q.phase)%1
     const point=add(add(at,axis,-(.54+x*.67)*q.length),Z,.11*Math.sin(t*4+x*4+q.phase)+x*.14)
     star(g,point,.027+.01*Math.sin(t*3+i),i%2?hue:milk,a*(1-x),t+q.phase)
   }
   if(q.index===lock){
     const r=(q.kind==='s_glass_whale'?.616:.69)*q.length+.033*Math.sin(t*4.4)
     circle(at,r,.016,gold,.94)
     circle(at,r+.072,.005,ice,.63)
     for(let i=0;i<4;i++){
       const phase=i*tau/4+t*.75
       const o=add(add(at,R,r*Math.sin(phase)),U,r*Math.cos(phase))
       star(g,o,.097,milk,.93,phase)
       g.glow(o,.18,gold,.69)
     }
   }
 }
 if(pull){
   const {from,hand,p,rate}=pull
   const a=1-smooth((rate-.68)/.32)
   circle(p,.74*(1-rate)+.09,.024,ice,a)
   g.glow(p,.48,gold,a*.84)
   const arc=(u,s)=>{
     const o=blend(from,hand,smooth(u))
     o[2]+=.68*Math.sin(Math.PI*u)
     return add(o,R,s*(1-u)*.27*Math.sin(u*5.23))
   }
   for(let i=0;i<16;i++){
     const u=i/16,v=u+.0625
     for(const s of [-1,0,1])g.line(arc(u,s),arc(v,s),.012,s?ice:gold,a*(u<rate?.31:.79))
     star(g,arc(u,.23),.038,milk,a,rate+i)
   }
 }
 g.flush(2)
}
