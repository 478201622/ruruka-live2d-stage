import {add,blend,clamp,coords,dist,smooth} from '../sim.js'

const {max,min,sin,cos,PI,abs,pow}=Math,tau=PI*2
const pearl=[2.4,2.8,3.8],gold=[3.3,1.83,.38],pink=[3.1,.68,1.54],sky=[.36,2.12,3.8]
const colors={
 pixie:[pearl,pink,sky],
 lady_koi:[[3.2,2.34,1.03],[3.26,.34,.16],gold],
 cat_moth:[[2.13,2.45,3.36],[.38,.62,2.96],[2.1,1.52,3.71]]
}
const tint=actor=>colors[actor?.body3D]||colors.pixie

// Record only the last second. A warp, home or change of escort terminates
// both strokes, so a card passage never draws a line through a building.
export class FlightInk{
 constructor(){this.path=[];this.time=0}
 step(f,i,dt){
   if(f.photo)return
   const path=this.path
   if(!f.free||f.walk||!i?.floating||i.obscured||!colors[i.body3D]){
     path.length=0;this.partner=null;return
   }
   this.time+=dt
   const now=this.time,p=add(f.hero.p,[0,0,-.12]),q=[i.x,i.y,i.z+i.size*.47]
   let tail=path.at(-1)
   if(i!==this.partner||tail&&(dist(tail.p,p)>4||dist(tail.q,q)>5)){
     path.length=0;tail=null;this.partner=i
   }
   if(!tail||now-tail.time>=.028&&dist(tail.p,p)>.048)path.push({p,q,time:now})
   while(path.length&&(path.length>32||now-path[0].time>.87))path.shift()
 }
 paint({ribbon,spark,star},i){
   const path=this.path,n=path.length-1
   if(n<2)return
   const [a,b,c]=tint(i),gain=smooth(n/7)*smooth(1-(this.time-path[n].time)*2.6)
   const point=(k,t)=>{
     const j=Math.min(n-1,Math.floor(n*t))
     return blend(path[j][k],path[j+1][k],n*t-j)
   }
   ribbon(1,n,t=>point('p',t),t=>.004+.052*t,a,t=>t*.58*gain)
   ribbon(1,n,t=>point('q',t),t=>.012+.066*t,t=>blend(b,c,t),t=>t*.95*gain)
   for(let j=2;j<=n;j+=2){
     const t=j/n,w=path[j].time*9.4,k=.081+.14*(1-t)
     const p=add(path[j].q,[k*sin(w),k*cos(w),.086*cos(w)])
     if(i.body3D==='lady_koi'){
       ribbon(PI,6,u=>add(p,[.079*cos(u),.067*sin(u),.055*sin(u)]),.018,j%4?b:c,t*gain)
     }else if(i.body3D==='cat_moth'){
       star(p,.08,c,t*gain,-8)
       if(j%8===0)ribbon(1,2,u=>add(p,[0,.055*u,.15*u]),.015,b,t*gain)
     }else{
       spark(p,.102,b,t*gain)
       spark(add(path[j].q,[-k*sin(w),-k*cos(w),-.086*cos(w)]),.087,c,t*gain)
     }
   }
 }
}

export function duoBloom(q,i){
 if(!i?.floating||!colors[i.body3D]||i.obscured)return null
 const points=q.points.map(p=>add(p,q.right,.65))
 const closed=dist(points[0],points.at(-1))<=max(.09,(q.width||1)*.108)
 return {points,closed,palette:tint(i)}
}
export function paintDuoBloom({age,center,duo,right},draw){
 if(!duo)return
 const {points,closed,palette:[a,b,c]}=duo
 const life=smooth((age-.32)/.33)*smooth((3.62-age)/1.6)
 if(!life)return
 const n=points.length-1
 draw.ribbon(1,n,u=>points[Math.round(u*n)],.096,u=>blend(b,c,u),life)
 for(let j=0;j<=n;j+=2)draw.spark(points[j],.27,j%4?b:c,.86*life)
 if(closed){
   const t=life*smooth((age-.56)/.29)
   draw.ring(center,1.33,a,.65*t,.056)
   for(const side of [-1,1])draw.star(add(center,right,.56*side),side>0?.73:.95,side>0?c:b,t,-8)
 }
}

// Small, depth-tested effects use the bay's existing effect buffer. Their
// clocks belong to a single outing, not to the browser or the saved world.
export function duoLights(draw,view,e,actor){
 const {ribbon,spark,ring,star}=draw,{p,t,life,action,yaw}=e
 const fade=smooth(t/.52)*smooth((life-t)/1.12)
 if(!fade)return
 const at=(o,x,y)=>add(add(o,view.R,x),view.U,y)
 const line=(a,b,w,c,k=1)=>ribbon(1,2,u=>blend(a,b,u),w,c,k*fade)
 const glint=(p,r,c,a=1)=>star(p,r,c,a*fade,-8)
 if(action==='chime'){
   const hand=actor.palm||add(p,[0,0,1.3]),hub=at(hand,.08,.41)
   const spin=1.7*t+6.1*smooth(t/2.3)+.23*sin(4.1*t)
   line(hand,hub,.021,gold)
   for(let j=0;j<4;j++){
     const a=spin+j*PI*.5,c=j%2?pink:gold
     ribbon(1,12,u=>at(hub,.249*u*cos(a+.79*u),.249*u*sin(a+.79*u)),u=>.092*sin(PI*u*.84),c,1.1*fade)
     line(hub,at(hub,.236*cos(a+.85),.236*sin(a+.85)),.013,pearl)
   }
   glint(hub,.082,pearl)
   for(let i=0;i<3;i++){
     const v=clamp((t-[.2,.69,1.44][i])/1.64,0,1)
     if(v>0&&v<1)ring(hub,.26+.51*v,gold,(1-v)*.63*fade,.015)
   }
 }else if(action==='river'){
   // Head, belly, split fluke and water spout move with the same swimmer.
   const a=.61*t,u=smooth(t/.74)
   // The river stop sits on a footbridge. Rise beyond the southern rail
   // and follow the lanterns instead of disappearing beneath the deck.
   const whale=[p[0]+2.52+.82*cos(a),p[1]-2.88-.51*sin(a),.05+u*(1.46+.22*sin(2.1*t))]
   const dir=.98+.08*cos(a)
   const point=(x,y)=>at(whale,dir*x,y+.11*x*sin(3*t))
   const body=r=>point(.48*cos(r),.239*sin(r)*(.93+.32*cos(r)))
   ribbon(tau,42,body,.042,sky,1.29*fade)
   ribbon(1,18,k=>point(.36-.66*k,-.09-.116*sin(PI*k)),.05,pearl,.76*fade)
   for(const s of [-1,1]){
     ribbon(1,14,k=>point(-.4-.35*k,s*.161*k+.13*k*sin(4*t)),k=>.078*sin(PI*k),sky,1.65*fade)
     ribbon(1,16,k=>point(.11+s*.16*k*k,.23+.16*k+.17*sin(2.7*k)),.013,pearl,.92*fade)
   }
   star(point(.251,.049),.055,gold,fade,-4)
   spark(whale,.54,sky,.41*fade)
   for(let j=0;j<9;j++){
     const v=(.58*t+j/9)%1
     spark(point(-.5-.74*v,.12*sin(19*v)+v*.36),.068,sky,(1-v)*fade)
   }
   ring([whale[0],whale[1],.062],.61+.05*cos(3*t),sky,fade*.46,.052,true)
 }else if(action==='lift'){
   for(let i=0;i<36;i++){
     const u=(i/36+.38*t)%1,r=.89+u*.76,a=t*2.75+i*2.4
     const leaf=add(p,[r*sin(a),r*cos(a),.32+4.64*u])
     const alpha=fade*sin(u*PI),c=i%2?pink:sky
     ribbon(1,5,x=>at(leaf,(x-.5)*.122*cos(a),x*.093),x=>.035*sin(x*PI),c,alpha)
     spark(leaf,.123,c,alpha)
   }
 }else if(action==='gate'){
   const stars=[[-4,.4],[-2.7,1.23],[-1.4,.9],[-.48,1.6],[1.03,1.06],[2.06,1.49],[3.8,.6]]
   // The moon arc first threads the stars at eye level, then carries
   // the completed constellation up to the lintel.
   const k=smooth((t-3.9)/2.48)
   const points=stars.map(([x,z])=>blend([x*.64,p[1]-3.9,p[2]+1.36+z*.55],[x,-72.84,14.92+z],k))
   for(const [j,q] of points.entries()){
     const v=smooth((t-.31*j)/.35)
     if(j)line(points[j-1],blend(points[j-1],q,v),.022+.014*k,gold,v)
     glint(q,.18+.16*k,gold,v)
     spark(q,.36+.25*k,gold,.68*fade*v)
   }
 }else if(action==='fireworks'){
   for(const side of [-1,1]){
     const a=t-(side===1?1.18:.45),r=smooth(a/.96)
     if(!r)continue
     // Bloom inside the open bay of the drum pavilion before rising.
     const k=smooth((t-3.9)/2.2)
     const hub=add(p,[side*(1.65+k),1.69+5.2*k,1.42+.51*r+3.8*k])
     const scale=r*(.712+.92*k)
     const heart=v=>at(hub,scale*pow(sin(v),3),scale*.063*(13*cos(v)-5*cos(2*v)-2*cos(3*v)-cos(4*v)))
     ribbon(tau,64,heart,.029+.012*k,gold,.85*r*fade)
     for(let j=0;j<24;j++)spark(heart(tau*j/24),.119+.095*k,j%3?gold:pink,r*fade)
   }
 }else if(action==='cup'){
   const cup=coords(p,yaw,.31,-.68,1.12)
   ribbon(tau,24,k=>at(cup,.12*cos(k),.027*sin(k)),.014,gold,fade)
   ribbon(PI,24,k=>at(cup,.12*cos(k),-.125*sin(k)),.017,pearl,fade)
   line(at(cup,-.065,-.123),at(cup,.065,-.123),.018,gold)
   ribbon(1,28,k=>at(cup,.079*sin(10*k+t*3),k*.51),.016,pearl,.66*fade)
   const moon=at(cup,0,.74+.02*sin(3*t))
   ribbon(PI*1.56,28,k=>at(moon,.17*cos(k+.91),.17*sin(k+.91)),k=>.051*sin(k*PI),pearl,1.25*fade)
   glint(at(moon,.114,.088),.084,gold)
 }else if(action==='wish'){
   const q=coords(p,0,-1.92,-.85,.064)
   for(const k of [-1,1]){
     const ear=(u,z)=>coords(q,yaw,z,k*(u+.025*sin(t*5)),.024)
     const top=ear(.28,.69),c=k===1?pink:gold
     line(ear(.04,.23),top,.035,c);line(top,ear(.34,.12),.035,c)
     glint(ear(.14,.06),.069,pearl)
   }
   ribbon(PI,20,a=>coords(q,yaw,.2-.5*sin(a),.36*cos(a),.025),.036,pink,fade)
 }else if(action==='salute'){
   const flash=max(0,1-abs(t-1.05)*1.88,1-abs(t-2.21)*1.88)
   const light=coords(p,-90,6.3,1.96,2.13)
   glint(light,.26+flash*.64,gold,.26+.68*flash)
   for(let j=0;j<12;j++){
     const v=t*2.25+j*1.68
     spark(coords(p,-90,1.3+j*.19,1.64*sin(v),.17+.11*sin(v)),.144,sky,fade*(.51+flash))
   }
 }else{
   for(let j=0;j<10;j++){
     const a=j*2.39,drop=(t*.38+j*.63)%1
     glint(add(p,[sin(a),cos(a),2.94-drop*1.92]),.101,j%2?gold:pearl,sin(PI*drop))
   }
 }
}
