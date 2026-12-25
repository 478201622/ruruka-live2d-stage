import {add,blend,coords,dist,tilt} from '../sim.js'
import {star,tau,rod} from '../revel/stagecraft.js'
import {lathe} from '../revel/pavilions.js'
import {sides,ink,night,brass,gold,cream,ice,jade} from '../revel/market-craft.js'
import {catchPose} from './setpiece-flight.js'
import {gateOwl} from '../revel/sight-actions.js'
import {heartWhales} from '../revel/sight-invitations.js'
import {joint,burst} from '../revel/vignette-craft.js'
import {ivory,orange,plum,slate,stone,rose,foam,up,glitter} from './setpiece-craft.js'
const {sin,cos}=Math
const violet=[1.031,.391,2.863],cloud=[.177,.046,.296]
const owlView=-105,riverView=195

// Only the three scripted finales are collectible. Reuse the canonical names,
// real world centres and heights so the existing scoring model still applies.
export function setpieceSights(a){
 if(a?.phase!=='done'||!a.site)return []
 const q=a.site
 if(q.id==='crane'){
   const prop=catchPose(a)
   return [{id:'sakura_tea_thief',p:prop.p.slice(),h:.867*prop.k,actionState:'special'}]
 }
 if(q.id==='owl')return [{id:'gate_owl',p:q.targets[2].slice(),h:.944,actionState:'special'}]
 if(q.id==='whale')return [{id:'river_heart_whales',p:q.reunion.slice(),h:2.036,actionState:'special'}]
 return []
}

export function setpieceLens(a){
 const sight=setpieceSights(a)[0]
 if(!sight)return null
 const owl=a.site.id==='owl',bird=a.site.id==='crane'
 const yaw=owl?owlView:bird?catchPose(a).lens:riverView
 const p=coords(sight.p,yaw+180,owl?2.652:bird?2.469:5.161,0,owl?.041:bird?.254:1.391)
 const fov=2*Math.atan(sight.h/(.68*dist(sight.p,p)))*180/Math.PI
 return {p,yaw,pitch:tilt(p,sight.p),roll:0,fov}
}

function mist(s,r,active){
 const p=[0,0,0],n=s.low?7:12,t=s.t
 // Bolts and slowly counter-rotating curls outside a smoky core.
 s.ball(p,[.53*r,.447*r,.511*r],plum,10)
 for(let i=0;i<n;i++){
   const a=tau*i/n+t*.47
   const d=r*(.421+.049*sin(7*a-2*t))
   const o=[d*cos(a),.18*r*cos(5*a),d*sin(a)]
   const v=(.238+.087*sin(t*2.641+i*2.644))*r
   s.ball(o,[v,.784*v,v],i%3?cloud:night,7)
 }
 const iris=(.25+.04*sin(t*3.4))*r
 s.ring([0,-.588*r,0],[iris,0,0],[0,0,iris],.019*r,violet,1,14)
 star(s,[0,-.599*r,0],iris*.75,active?cream:violet,1,t*.737)
 s.flush(0)
 for(let j=0;j<3;j++){
   const at=i=>{
     const a=tau*j/3+.193*i+t*.647,d=(.688+i*.033)*r
     return [d*cos(a),.229*r*sin(2*a),d*sin(a)]
   }
   for(let i=0;i<9;i++)s.line(at(i),at(i+1),r*.036,violet,active?.963-i*.099:.443-i*.049)
   star(s,at(0),.091*r,cream,.826,t*.794)
   s.glow(at(0),.322*r,violet,.597)
 }
 s.flush(1)
 s.glow([0,-.589*r,0],r*.873,violet,active?.638:.314)
}

function lighthouse(s,hot,active){
 const z=-s.site.origin[2]
 const wood=hot?brass:slate
 const c=hot?foam:active?violet:jade
 // Crystalline shore rock, bronze foot and hexagonal viewing panels.
 lathe(s,0,0,[[1.011,z-.312,slate],[.747,z+.697,stone],[.496,z+.958]],7,slate)
 lathe(s,0,0,[[.623,z+.911,wood],[.417,z+1.157,slate],[.296,-.978,slate],
   [.774,-.79,brass],[.757,-.666,wood],[.578,-.565]],8,wood)
 lathe(s,0,0,[[.593,-.569,c],[.621,.468]],8,c)
 for(let j=0;j<8;j++){
   const a=tau*j/8,x=.61*cos(a),y=.61*sin(a)
   rod(s,[x,y,-.58],[x,y,.544],.047,.034,wood,4)
   if(!(j%2))star(s,[x*1.034,y*1.034,-.032],.168,cream,1,a,.29)
 }
 lathe(s,0,0,[[.614,.461,brass],[.982,.573,slate],[.611,.67,night],[.136,1.059,brass],[.074,1.256]],8,gold)
 s.ball([0,0,1.266],[.121,.121,.163],gold,7)
 if(!hot){
   for(const e of sides)s.path([[0,0,1.636],[e*1.314,0,0],[0,0,-1.544]],.027,violet)
   for(let j=0;j<4;j++){
     const t=s.t*.871+j*tau*.25
     s.ball([1.01*cos(t),.86*sin(t),.433*sin(2*t)], [.31,.247,.271],cloud,6)
   }
 }else{
   glitter(s,[0,0,.183],foam,12,1.519)
   s.flush(0)
   for(let j=0;j<3;j++){
     const h=(.395*s.t+j/3)%1,y=h*7
     const at=t=>[(t-.5)*.344,0,y+.448]
     s.line(at(0),add(at(1),up,2),.087,foam,.47*(1-h))
   }
   s.flush(2)
 }
 s.glow([0,-.647,0],hot?2.66:1.34,c,hot?.803:.44)
}

function gate(ctx,a){
 const q=a.site,done=a.phase==='done'
 for(let i=0;i<2;i++){
   const p=q.targets[i]
   ctx.local(p,i===0?-145:145,4,s=>lighthouse(s,a.hit(i),a.phase==='lamp'||a.phase==='target'))
 }
 const p=q.targets[2]
 ctx.local(p,owlView,1.86,s=>{
   lathe(s,0,0,[[.631,-1.613,night],[.537,-1.321,brass],[.331,-1.144,slate],
     [.233,-.706,brass],[.51,-.614,night],[.497,-.473,gold],[.435,-.431]],9,stone)
   const open=done||a.hit(2)
   if(!open){mist(s,.912,a.phase==='fog');return}
   const k=.973+.027*cos(s.t*4.4)
   gateOwl(s,{k,elapsed:a.age})
   s.ring([0,.23,.048],[.724,0,0],[0,0,.727],.009,gold,1,39)
   star(s,[0,.233,.792],.113,cream,1,0,.47,5)
   burst(s,[0,0,.071],a.age,1.684,[ice,cream,gold])
   s.glow([0,.387,.17],1.49,orange,.33)
 })
}

// Small, paper-ribbed whale lantern. Negative Y is the nose. The flukes
// pitch about the moving tail joint, keeping the folds together in motion.
function calf(s,milk=false){
 const c=milk?[1.441,.637,1.154]:[.152,1.267,2.191]
 const belly=milk?ivory:[.918,1.927,2.285]
 s.ball([0,-.054,.025],[.269,.343,.262],c,13)
 s.ball([0,-.096,-.073],[.246,.293,.161],belly,12)
 rod(s,[0,.067,.031],[0,.436,.112],.213,.042,c,9)
 const tail=joint(s,[0,.437,.112],0,.464*sin(4.251*s.t+(milk?1.73:0)))
 for(const e of sides){
   const fin=[e*.39,.136,-.105-.05*sin(s.t*5.37)]
   s.tri([e*.223,-.113,.003],[e*.139,.173,-.067],fin,c)
   s.tri([e*.223,-.113,.003],[e*.181,.018,-.14],fin,belly)
   s.line([e*.223,-.113,.003],fin,.008,cream)
   const a=[0,.208,.031],b=[e*.247,.104,.046],d=[e*.142,-.016,.007]
   tail.quad([0,-.045,-.019],d,b,a,c)
   tail.line([0,0,0],b,.012,cream)
   const eye=[e*.171,-.307,.042]
   s.ball(eye,[.042,.039,.051],night,9)
   s.ball(add(eye,[.007,-.027,.019]),[.013,.011,.016],cream,6)
   s.ball([e*.21,-.243,-.016],[.041,.027,.022],rose,7)
   s.line([0,-.397,-.021],[e*.063,-.384,-.006],.009,ink)
 }
 const spark=[0,.019,.346]
 s.ball([0,0,.276],[.091,.073,.028],brass,8)
 star(s,spark,.094,gold,1,1.417,.478,5)
 s.line([0,-.031,-.219],[0,-.041,-.294],.008,brass)
 s.ball([0,-.041,-.318],[.036,.033,.044],gold,6)
 s.glow([0,-.09,.04],.654,c,.49)
}

function reunion(ctx,q){
 ctx.local(q.reunion,riverView,2.71,s=>{
   heartWhales(s,{k:1})
   for(const e of sides){
     const h=.098+.066*sin(s.t*2.179+e*1.57)
     const o=[e*.37,-.169,h]
     calf(joint(s,o,.104*e,0,-e*.451),e>0)
   }
   glitter(s,[0,.071,0],ice,11,1.31)
   s.flush(0)
   const water=.043-q.reunion[2]
   for(let j=0;j<3;j++){
     const f=(j/3+.214*s.t)%1,r=.971+1.361*f
     s.ring([0,0,water],[r,0,0],[0,r*.619,0],.012,ice,.42*(1-f),37)
   }
   s.flush(1)
 })
}

function escort(ctx,a){
 const q=a.site
 if(a.phase==='done'){reunion(ctx,q);return}
 const rescue=['intro','climb','fog','target'].includes(a.phase)
 if(rescue)q.targets.forEach((p,i)=>{
   ctx.local(p,137,1.36,s=>{
     if(a.hit(i))glitter(s,[0,0,0],foam,9,.758)
     else mist(s,.938,a.phase==='fog'||a.phase==='target')
   })
 })
 const p=rescue?[46.37,29.676,1.961]:a.whale||a.focus||q.route[0]
 if(!Array.isArray(p))return
 ctx.local(p,rescue?129:(a.targetYaw??0)+180,1.627,s=>{
   const h=.077*sin(s.t*3.62)
   calf(joint(s,[0,0,h],.074*sin(s.t*3.571),.065*sin(s.t*3.067)))
   if(a.waiting){
     const f=(s.t*1.147)%1
     s.ring([0,0,h],[.521+f*.493,0,0],[0,0,.521+f*.493],.017,foam,1,17)
     s.glow([0,0,.083],1.37,foam,.21+.427*sin(Math.PI*f))
   }
   glitter(s,[0,.299,0],ice,8,.767)
 })
}

function lunarArc(ctx,from,to,i){
 if(ctx.mirror)return
 const {v,g,t}=ctx
 const n=Math.ceil(dist(from,to)*.88)
 const at=u=>add(blend(from,to,u),up,4*u*(1-u)*(7.8+1.622*i))
 g.flush(0)
 for(let j=0;j<n;j++){
   const a=at(j/n),b=at((j+1)/n)
   if(dist(v.eye,a)>145)continue
   g.line(a,b,.029,gold,.741)
   if(!(j%6))star(g,a,.164,ivory,.864,t*.273+i)
 }
 g.flush(1)
 for(let j=0;j<4;j++){
   const p=at((j*.25+.157*t)%1)
   g.glow(p,.612,gold,.74)
 }
 g.flush(2)
}

function stars(ctx,a){
 const q=a.site,home=[79.606,10.81,7.951]
 if(a.phase==='intro'||a.phase==='climb')return
 q.targets.forEach((p,i)=>{
   const hot=a.hit(i),next=!hot&&(i===0||a.hit(i-1))
   if(hot)lunarArc(ctx,i?q.targets[i-1]:home,p,i)
   if(!next&&!hot)return
   ctx.local(p,0,2.7,s=>{
     const r=hot?.637:1.029
     const w=joint(s,[0,0,0],0,0,s.t*.797)
     // A suspended gilded orbit with a four-pointed light at its centre.
     for(let j=0;j<2;j++){
       const ring=joint(w,[0,0,0],0,.367,j*1.57)
       ring.ring([0,0,0],[r,0,0],[0,0,r],.029,hot?gold:ice,1,31)
       star(ring,[0,0,0],r*.737,hot?gold:cream,1,.324,.348)
       for(const e of sides)star(ring,[e*r,0,0],.143,ivory,1,0,.461,5)
     }
     s.ball([0,0,0],[.184,.184,.184],gold,9)
     s.glow([0,0,0],2.1,hot?orange:foam,.7)
     glitter(s,[0,0,0],hot?gold:ice,9,1.586)
   },113)
 })
 if(a.hit(2))lunarArc(ctx,q.targets[2],home,1)
}

export function signals(ctx,a){
 const id=a.site.id
 if(id==='owl')gate(ctx,a)
 if(id==='whale')escort(ctx,a)
 if(id==='tea')stars(ctx,a)
}
