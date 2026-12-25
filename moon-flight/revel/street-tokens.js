// A single paper keepsake joins the performer to the real prop. Sample the
// current hand each frame so neither walking nor a viewfinder seek leaves it behind.
import {add,angle,blend,smooth} from '../sim.js'
import {Z,gate,gold,ice,milk,sakura,star,tau} from './stagecraft.js'
import {crane} from './origami.js'

const {sin,cos,PI}=Math
export function tokenAt(s,c,actor,portrait=false){
 const {body3D:key,palm,carries}=actor
 if(!palm||carries||!['anna','fawn','pixie'].includes(key))return null
 if(!portrait&&(!c.active||c.ambient||key!==c.partner))return null
 const bird=key==='fawn',paper=key==='anna',t=portrait?2.26:c.age
 const gain=gate(t,.06,.33,2.45,3.1)
 if(!gain)return null
 const u=smooth((t-.12)/(bird?2.05:1.46)),swing=sin(PI*u)
 const hand=add(palm,Z,bird?.155:paper?.087:.121)
 const p=blend(add(s.p,Z,paper?2.06:bird?1.39:1.64),hand,u)
 p[0]+=swing*sin(t*4.1)*.34
 p[1]+=swing*cos(t*2.94)*.24
 p[2]+=swing*(bird?1.5:paper?.53:.86)
 const scale=gain*(bird?.146+.166*swing:paper?.09:.116)
 return {p,key,scale,turn:angle(s.p,hand)+swing*17,phase:c.calm?0:t*7.5}
}
function blossom(g,o,r,phase){
 const {R,U}=g.view
 const point=(a,k)=>add(add(o,R,cos(a)*k*r),U,sin(a)*k*r)
 for(let j=0;j<5;j++){
   const a=j*tau/5+phase*.128
   const tip=point(a,.81)
   for(const d of [-1,1]){
     const edge=point(a+.43*d,.62)
     g.tri(o,edge,tip,d===1?[2.95,.73,1.4]:sakura)
     g.tri(edge,tip,point(a+.207*d,1),[2.87,1.55,1.92])
   }
 }
 star(g,add(o,g.view.F,-.003),r*.38,milk,1,phase*.1,.46,5)
}
export function drawStreetToken(g,s,c,i,pair){
 const q=tokenAt(s,c,i,pair&&i.keepsake)
 if(!q)return
 const {p,scale:r,turn,phase,key}=q,{R,U}=g.view
 if(key==='fawn')crane(g,p,turn,r,.24+.64*sin(phase),gold)
 else if(key==='pixie')blossom(g,p,r,phase)
 else{
   // The sheet turns about its fold. A warm edge remains legible against the sky.
   const tip=add(p,U,r),base=add(p,U,-r*.86)
   g.tri(tip,base,add(p,R,r*(.71+.23*cos(phase))),gold)
   g.tri(tip,add(p,R,-r*(.58-.2*cos(phase))),base,milk)
 }
 g.flush(0)
 if(!g.view.mirror){
   const tint=key==='pixie'?ice:gold
   for(let j=0;j<3;j++){
     const a=phase*.51+j*tau/3
     star(g,add(add(p,R,r*1.4*cos(a)),U,r*1.27*sin(a)),r*.19,tint,.84,a)
   }
   g.glow(p,r*2.15,tint,.26)
   g.flush(2)
 }
}
