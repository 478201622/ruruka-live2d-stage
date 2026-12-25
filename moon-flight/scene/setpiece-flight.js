import {add,angle,blend,dist,rad,sub,unit,smooth,clamp,wrap,coords} from '../sim.js'
import {star,tau,inView} from '../revel/stagecraft.js'
import {joint} from '../revel/vignette-craft.js'
import {crane} from '../revel/sight-animals.js'
import {sides,blossom,night,brass,gold,paper,cream,ink,red,jade,pink,ice} from '../revel/market-craft.js'
import {lathe} from '../revel/pavilions.js'
import {orange,foam,ivory,rose,soda,slate,up,glitter} from './setpiece-craft.js'

const {sin,cos,PI,max,min}=Math
const radius={hat:2.3,crane:2.55,whale:2.75}
const tints={hat:gold,crane:rose,whale:foam}
const ready=new Set(['launch','takeoff','chase','escort'])

function cap(s){
 const n=s.low?9:19
 lathe(s,0,0,[[.465,-.142,slate],[.492,-.126,gold],[.491,-.092,soda],
   [.268,-.067,night],[.266,.016,ivory],[.279,.045,soda],[.213,.193,soda],[.083,.245]],n,ice)
 for(let i=0;i<n;i++){
   const at=f=>[.46*cos(tau*f/n),.46*sin(tau*f/n),-.14]
   s.tri([0,0,-.14],at(i),at(i+1),night)
 }
 if(!s.low)for(let i=0;i<6;i++){
   const a=tau*i/6
   s.path([[.282*cos(a),.282*sin(a),.046],[.217*cos(a),.217*sin(a),.195],[.081*cos(a),.081*sin(a),.244]],.004,ice)
 }
 for(const e of sides){
   const o=[0,e*.281,.018]
   star(s,o,.137,gold,1,.31,.496,5)
   star(s,[0,e*.29,.021],.076,cream,1,.31,.447,5)
   const y=(u,b)=>[e*(.074+.173*u)+b,.142+u*.956,-.091+.126*sin(5.7*u+6*s.t+e)-.17*u]
   for(let j=0;j<6;j++){
     const a=j/6,b=(j+1)/6
     s.quad(y(a,0),y(a,.084),y(b,.084),y(b,0),e>0?soda:ice)
     s.line(y(a,0),y(b,0),.007,gold)
   }
 }
 s.ball([0,0,.261],[.048,.048,.041],gold,7)
}

// The point supplied by the hand rig is the bottom of the prop, not the
// centre of its bounding sphere. One transform drives the prop, photograph
// and optical axis, including the short airborne hand-off.
export function catchPose(a){
 const q=a.site,bird=q.id==='crane',origin=a.focus||q.end
 const yaw=a.targetYaw??0
 if(a.phase!=='done'||!Array.isArray(a.grip)||a.grip.length!==3||!a.grip.every(Number.isFinite))
   return {p:origin,yaw,k:1,u:0,lens:yaw+144}
 const u=smooth((a.age??1)/.47)
 const k=1+(clamp(a.gripScale??(bird?.85:.81),.33,1.24)-1)*u
 const angle=a.gripYaw??yaw
 const p=blend(origin,add(a.grip,up,k*(bird?.166:.14)),u)
 p[2]+=.114*sin(u*PI)
 let side=-1
 if(a.hero&&dist(a.hero,a.grip)>.03){
   const right=coords(a.hero,angle,0,1)
   const left=coords(a.hero,angle,0,-1)
   if(dist(right,a.grip)<dist(left,a.grip))side=1
 }
 return {p,k,u,yaw:yaw+wrap(angle-yaw)*u,lens:angle+180-side*12}
}

function scaleProp(s,k){
 if(k===1)return s
 const v=p=>[p[0]*k,p[1]*k,p[2]*k]
 return {...s,
   tri:(a,b,c,...t)=>s.tri(v(a),v(b),v(c),...t),
   quad:(a,b,c,d,...t)=>s.quad(v(a),v(b),v(c),v(d),...t),
   line:(a,b,r,...t)=>s.line(v(a),v(b),r*k,...t),
   path:(ps,r,...t)=>s.path(ps.map(v),r*k,...t),
   ball:(p,size,...t)=>s.ball(v(p),v(size),...t),
   ring:(p,u,w,r,...t)=>s.ring(v(p),v(u),v(w),r*k,...t),
   glow:(p,r,...t)=>s.glow(v(p),r*k,...t)
 }
}

function hat(ctx,q,a){
 const running=ready.has(a.phase)||a.phase==='done'
 const hold=catchPose(a)
 const i=min(q.climb.length-1,a.step||0)
 let p=running?hold.p:add(q.climb[i].p,up,.733)
 if(!running&&i>0){
   const f=smooth((a.stepAge??a.age)/.514)
   p=blend(add(q.climb[i-1].p,up,.731),p,f)
   p[2]+=.271*sin(f*PI)
 }
 const spin=a.waiting?1.75:running?4.86:2.94
 const heading=ctx.t*spin/rad
 const yaw=heading+wrap(hold.yaw+180-heading)*hold.u
 ctx.local(p,yaw,1.64,s=>{
   const swing=1-hold.u,h=.103*sin(3.721*s.t)*swing
   cap(joint(scaleProp(s,hold.k),[0,0,h],.324*cos(2.65*s.t)*swing,.212*sin(4.163*s.t)*swing))
   glitter(s,[0,0,0],gold,10,1.01)
   s.glow([0,0,.134],.966,ice,.39)
 })
}

function taiyaki(s,k){
 const tip=[.071,-.397,.129+.058*k+.017*sin(s.t*2.641)]
 const bag=joint(s,tip,.219*sin(s.t*4.125),-.32+.045*sin(s.t*6.645),.532)
 for(const e of sides){
   bag.line([0,0,0],[e*.116,-.008,-.11],.006,brass)
   const y=e*.052
   bag.quad([-.148,y,-.104],[.147,y,-.104],[.119,y,-.307],[-.119,y,-.307],ivory)
   bag.quad([-.14,y*1.04,-.124],[.14,y*1.04,-.124],[.135,y*1.04,-.143],[-.135,y*1.04,-.143],pink)
   blossom(bag,0,y*1.06,-.216,.063,red,.336)
   bag.quad([e*.148,-.052,-.103],[e*.148,.052,-.103],[e*.119,.052,-.307],[e*.119,-.052,-.307],paper)
 }
 bag.ball([.121,0,-.097],[.091,.05,.072],orange,9)
 bag.ball([.16,-.049,-.077],[.011,.008,.01],ink,6)
 bag.tri([-.032,0,-.043],[-.139,.002,-.01],[-.127,.014,-.115],orange)
 bag.line([.123,-.048,-.071],[.111,-.048,-.092],.005,brass)
}

function thief(ctx,q,a){
 const hold=catchPose(a)
 const p=a.phase==='done'?hold.p:a.focus||q.route[1],h=a.halo,wait=a.waiting
 const dir=a.phase==='done'?hold.yaw:a.targetYaw??(h?angle(p,h):angle(q.route[0],q.route[1]))
 const dazzled=a.stun>0
 ctx.local(p,dir+180+(wait?66*sin(ctx.t*1.78):0),1.37,s=>{
   const k=dazzled?.178+.14*sin(12*s.t):.69+.21*sin(s.t*3.321)
   const prop=scaleProp(s,hold.k)
   // Compensate the in-flight bob as the folded paper comes to rest.
   const body=hold.u?joint(prop,[0,0,-.017*sin(s.t*2.641)*hold.u]):prop
   crane(body,{id:'crane_chase',k})
   taiyaki(body,k)
   glitter(s,[0,0,.098],rose,dazzled?17:6,.72)
   if(dazzled)for(let j=0;j<4;j++){
     const u=tau*j*.25+s.t*6.1
     star(s,[.356*cos(u),.21*sin(u),.444+.047*sin(u)],.078,gold,1,u,.48,5)
   }
   s.glow([0,.152,0],.67,rose,.342)
 })
 if(h&&a.phase==='chase'&&dist(h,p)>.47){
   ctx.local(h,dir,.914,s=>{
     const r=.628+.041*sin(s.t*4.123),c=dazzled?gold:cream
     s.flush(0)
     s.ring([0,0,0],[r,0,0],[0,0,r],.026,c,.68,28)
     for(let i=0;i<7;i++){
       const u=tau*i/7+s.t*1.167
       star(s,[r*cos(u),0,r*sin(u)],.08,dazzled?cream:rose,.88,u)
     }
     s.flush(1)
   })
 }
}

function lotus(s,x,z,c){
 const o=[x,0,z]
 for(let i=0;i<8;i++){
   const a=tau*i/8,at=(t,b,h)=>[x+t*cos(a)-b*sin(a),t*sin(a)+b*cos(a),z+h]
   s.quad(o,at(.237,.094,.121),at(.36,0,.269),at(.237,-.094,.121),i%2?c:ivory)
   s.tri(o,at(.33,-.327,-.029),at(.423,.056,-.012),jade)
 }
 s.ball([x,0,z+.129],[.113,.113,.177],gold,8)
 s.glow([x,0,z+.186],.58,c,.712)
}

function portal(ctx,q,a,center,i){
 const j=q.route.findIndex(p=>p===center||dist(p,center)<.01)
 const yaw=angle(q.route[j-1],q.route[j+1]),r=radius[q.id]
 const river=q.id==='whale',cherry=q.id==='crane'
 const hot=(a.nextRing??a.next??0)===i
 const passed=a.ringIds?a.ringIds.includes(i):i<(a.next||0)
 const c=tints[q.id]
 const opacity=passed?.21:hot?.913:.577
 ctx.local(center,yaw,r+.614,s=>{
   const start=river?-Math.asin(min(1,(center[2]-.086)/r)):-PI/2
   const span=PI-2*start
   const at=(u,d=0,y=0)=>[(r+d)*cos(start+span*u),y,(r+d)*sin(start+span*u)]
   if(river&&!passed)for(const e of [0,1]){
     const [x,,z]=at(e)
     lotus(s,x,z,c)
   }
   const n=s.low?28:46
   s.flush(0)
   for(let j=0;j<n;j++){
     const l=j/n,m=(j+1)/n
     const tint=j%7?c:cream
     s.line(at(l),at(m),hot?.036:.028,tint,opacity)
     if(!passed&&!s.far){
       const k=.24+.2*cos(s.t*3.561-l*tau*4)
       s.quad(at(l),at(m),at(m,.122),at(l,.122),c,k*opacity)
       s.line(at(l,.144),at(m,.144),.009,cream,opacity*.87)
     }
   }
   const count=river?7:10
   for(let j=0;j<count;j++){
     const t=(j+.5)/count
     star(s,at(t,.049,-.021),hot?.146:.088,cream,opacity,t*span+start,.363)
     if(passed||s.far)continue
     const v=(j/count+.136*s.t)%1
     const o=at(v,.089,.018)
     star(s,o,.077,c,opacity,.137*s.t,.426,5)
     s.glow(o,hot?.567:.337,c,opacity*.86)
   }
   s.flush(1)
   if(!passed&&!s.far){
     if(cherry){
       for(const j of [2,5,8]){
         const [x,,z]=at(j/10,.136)
         blossom(s,x,-.047,z,.173,rose,j*.234+s.t*.443)
       }
     }else{
       const o=at(.5,.135)
       star(s,o,.266,brass,1,PI/2,.438,5)
       star(s,add(o,[0,-.017,0]),.218,hot?cream:c,1,PI/2,.418,5)
     }
   }
 },52)
}

// The direct line between rings can run through a tree or cut a riverside
// house. Use the chase's actual arc-length table for the turn-in markers.
function starPath(ctx,q,a){
 if(ctx.mirror||ctx.frame.photo||ctx.frame.clean)return
 const {g,v,t}=ctx,hero=a.hero||v.eye
 const pts=a.path?.samples||q.route,metres=a.path?.metres
 const c=tints[q.id]
 const step=metres?7:1
 g.flush(0)
 for(let i=0;i<pts.length-step;i+=step){
   const p=pts[i],d=dist(hero,p)
   if(d>24||!inView(v,p,.77))continue
   const m=metres?metres[i]:i*3
   const pulse=.5+.5*cos(1.397*m-t*5.673)
   const k=min(1,(24-d)*.167)*(.384+.53*pulse)
   const o=add(p,up,-.276)
   const next=pts[i+step]
   star(g,o,.037+.04*pulse,c,k,m)
   if(i%(step*4)===0){
     const dir=unit(sub(next,p))
     const h=angle(p,next)*rad,right=[cos(h),-sin(h),0]
     const front=add(o,dir,.19)
     for(const e of sides){
       const back=add(add(o,dir,-.121),right,e*.201)
       g.line(front,back,.022,cream,k)
     }
   }
   if(i%(step*2)===0)g.line(o,add(blend(p,next,.465),up,-.276),.014,c,k*.64)
 }
 g.flush(1)
 if(Array.isArray(a.trail)){
   const tail=a.trail
   for(let j=max(0,tail.length-39);j<tail.length;j++){
     const p=tail[j]?.p||tail[j]
     if(!Array.isArray(p)||p.length<3||!inView(v,p,.481))continue
     const age=(tail.length-j)/40
     g.glow(p,.091+.124*age,c,(1-age)*.361)
   }
   g.flush(2)
 }
}

export function flight(ctx,a){
 const q=a.site
 if(q.id==='hat')hat(ctx,q,a)
 if(q.id==='crane')thief(ctx,q,a)
 if(!ready.has(a.phase)||!q.rings.length)return
 starPath(ctx,q,a)
 q.rings.forEach((p,i)=>portal(ctx,q,a,p,i))
}
