// A single star lamp and two wind-driven shoals share the reel spline
// with the water rod. All light is painted into the festival's glow pass.
import {add,blend,smooth,unit} from '../sim.js'
import {times} from '../ornaments.js'
import {drawGoldfish} from '../revel/pond-fish.js'
import {sea,gold,milk,lilac,Z,tau,star} from '../revel/stagecraft.js'
import {ring} from './line.js'
const {cos,sin}=Math
const offset=(o,x,y,a,b)=>add(add(o,x,a),y,b)

export function skyFloat(g,state,t){
 const {R,U}=g.view,{float,school,s,m,tip}=state
 const draw=[],aim=s.phase==='aim'
 for(const [key,f] of Object.entries(school)){
   const lane=state.targets[key],sign=key==='petal'?1:-1,at=t*.736+(sign>0?.7:2.1)
   const drifting=offset(lane,R,U,.514*sin(at),.135*cos(at*1.5))
   const moving=s.kind===key&&!aim
   const follow=!moving?0:s.phase==='cast'?0:s.phase==='tease'?smooth(s.age/s.tease):1
   const anchor=offset(float,R,U,-sign*(.28+.035*sin(t*4)),.039*cos(t*3)-.135)
   const p=blend(drifting,anchor,follow)
   const dir=unit(blend(add(times(R,cos(at)),U,-.19*sin(at*1.5)),add(times(R,sign),Z,.149+.1*sin(t*4)),follow))
   const size=(.664+Math.min(.29,f.cm*.007))*(1+.13*m.lift*follow)
   drawGoldfish(g,p,dir,size,f.species,t+sign,false,{mark:f.mark,shiny:f.shiny,size,tail:dir[2]-.087})
   draw.push({p,dir,f,sign,moving})
 }
 g.flush(0)
 if(g.view.mirror)return
 for(const {p,dir,f,sign,moving} of draw){
   const tint=f.shiny?gold:sign>0?sea:lilac
   g.glow(p,f.shiny?.64:.467,tint,moving?.36:.26)
   for(let j=0;j<15;j++){
     const u=(j*.236+t*.49)%1
     const dot=add(add(add(p,dir,-.17-u*.81),U,sin(t*2.26+j*1.8)*(.06+u*.181)),R,.175*u*cos(j))
     if(j%4===0)star(g,dot,.027+u*.025,tint,1-u,t+sign*j)
     else g.glow(dot,.035,milk,.63*(1-u))
   }
 }
 const {gap,ready}=ring(s),active=s.phase==='bite'||s.phase==='reel'
 const tint=ready?gold:active?sea:s.finish?.gem||sea,center=add(float,Z,.127)
 const circle=(o,r,w,c,alpha)=>g.ring(o,times(R,r),times(U,r),w,c,alpha,48)
 circle(center,.105,.011,gold,.94)
 star(g,center,.163,tint,1,t*.55)
 star(g,center,.086,milk,.93,-t*.36)
 g.glow(center,active?.415:.225,tint,ready?.88:.5)
 if(active){
   circle(center,.462,.013,milk,.77)
   circle(center,.462+gap*.935,.022,tint,1)
   for(let j=0;j<12;j++){
     const a=j*tau/12+t*.48
     star(g,offset(center,R,U,.462*cos(a),.462*sin(a)),j%3?.027:.063,tint,.83,a)
   }
 }
 for(let j=0;j<16;j++){
   const u=(t*.48+j/16)%1,q=blend(tip,add(center,Z,.142),u)
   q[2]-=sin(Math.PI*u)*(.018+.089*m.flight)
   g.glow(q,.022,s.finish?.tip||tint,.56)
 }
 if(s.phase==='lift'||s.phase==='caught')for(let j=0;j<24;j++){
   const a=j*2.4+sin(t+j)*.24,u=(t*.5+j*.189)%1
   const d=.49+u*.416
   star(g,offset(float,R,U,d*cos(a),d*sin(a)),.029+u*.049,j%2?gold:sea,sin(u*Math.PI),t+a)
 }
 g.flush(2)
}
