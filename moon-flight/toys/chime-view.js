import {add,blend,coords,dist,forward,rad,smooth} from '../sim.js'
import {matrix,rigid,transform} from '../pilot.js'
import {times,TAU} from '../ornaments.js'
import {chimePainter} from './chime-model.js'

const {sin,cos}=Math
const amber=[3.42,1.74,.38],ivory=[2.6,2.36,1.51],aqua=[.18,1.91,2.64],pink=[2.66,.4,.6]
const palette=[[.064,.73,.85],[1,.16,.34],[.14,.41,1],[1,.48,.07],
 [.48,.18,1],[.07,.74,.45],[1,.19,.20],[.98,.54,.13]]
const tints={harbour:palette,
 blossom:[[1,.32,.46],[1,.64,.32],[1,.23,.49],[1,.72,.6]],
 lantern:[[.17,.48,1],[.66,.37,1],[.12,.75,.84],[1,.6,.18]]}

const adjust=(m,p,x,y,z)=>transform(m,rigid(p,x,y,z))
function gate(p,yaw,r=1){
 const f=yaw*rad
 return matrix([r*cos(f),-r*sin(f),0],[0,0,r],times(forward(yaw),-r),p)
}
// Only the active ring and the next two need full detail. On a nearly
// straight route a stack of eight equally bright circles hides the landing.
export function trailParts(track,eye,hero,notes){
 const {bells,index,time:t,radius:r,yaw,hits}=track
 const parts=[]
 for(let i=Math.max(0,index-2);i<Math.min(index+3,bells.length);i++){
   const b=bells[i],near=dist(eye,b),age=i<index?t-hits[i]:-1
   if(near>67||age>1.23)continue
   const inks=tints[track.route?.id]||palette,ink=inks[i%inks.length],front=i===index
   const level=front?1.12:i<index?.82-.43*smooth(age):.43-.18*(i-index-1)
   if(i>=index)parts.push(['hoop',gate(b,yaw,r/1.5),ink,level])
   const pivot=gate(b,yaw)
   const pulse=age<0?0:sin(age*12.6)*Math.exp(-age*2.4)
   const roll=.093*sin(2.8*t+i*2.94)+.44*pulse
   const shell=adjust(pivot,[0,r+1.83,0],.06*sin(t*3.3),.27*sin(t*1.18+i),roll)
   const body=adjust(shell,[0,-.785,0])
   const sway=.31*sin(t*3.61+i)-.38*pulse
   parts.push(['shell',body,ink,level],['tag',adjust(body,[0,-.4,0],.16*sin(t*3),-.22*roll,sway),ink,level])
   if(notes&&age>=0&&age<1.15){
     for(const side of [-1,1]){
       const p=coords(hero.p,yaw,.43,.48*side+.17*side*sin(age*4.24),.21+age*.82)
       const m=gate(p,yaw,.3+1.16*sin(Math.PI*age/1.15))
       parts.push(['note',adjust(m,[0,0,0],0,0,side*.25*sin(t*4)),ink,1])
     }
   }
 }
 return parts
}

export function trailLights(track,eye,hero,{ribbon,spark,star}){
 const {bells,index,time:t,target,radius:r,medium,yaw,hits}=track
 if(target){
   const distance=dist(hero.p,target)
   const tint=medium?aqua:track.route?.id==='blossom'?pink:track.route?.id==='lantern'?[.38,1.32,3.13]:amber
   const rim=(a,u=r,z=0)=>coords(target,yaw,z,u*cos(a),u*sin(a))
   ribbon(TAU,80,a=>rim(a),.089,tint,.52+.08*sin(4*t))
   ribbon(TAU,80,a=>rim(a,r+.071),.035,ivory,.87)
   const phase=(t*.94)%1,wave=r+.052+.28*phase
   ribbon(TAU,80,a=>rim(a,wave),.021,tint,.67*(1-phase))
   for(let i=0;i<15;i++){
     const a=TAU*i/15+.65*t
     const p=rim(a,r+.047+.022*sin(a*3.5+t*2))
     star(p,i%3?.052:.123,ivory,.84,-8)
     spark(p,.182,tint,.45)
   }
   // Both paths start outside the avatar's hair and meet the target rim.
   // This keeps the cues readable from behind, including after an overshoot.
   if(distance>1.8)for(const side of [-1,1]){
     const a=coords(hero.p,yaw,0,side*.93,-.64)
     const b=coords(target,yaw,0,side*.905*r,-.405*r)
     const at=u=>coords(blend(a,b,u),yaw,0,side*.22*sin(Math.PI*u),-.23*sin(Math.PI*u))
     const count=Math.max(3,Math.min(12,Math.floor(distance*.64)))
     for(let i=0;i<count;i++){
       const u=(i+(t*1.92)%1)/count
       const k=smooth(u*8)*smooth((1-u)*6)*smooth((distance-1.8)/2)
       if(k<.025)continue
       const here=at(u)
       spark(here,.176,tint,k*.66)
       for(const wing of [-1,1]){
         const end=coords(at(Math.max(0,u-.2/distance)),yaw,0,wing*.084,-.049)
         ribbon(.18,1,(_,v)=>blend(end,here,v),.035,ivory,k*.86)
       }
     }
   }
 }
 for(let i=Math.max(0,index-3);i<index;i++){
   const end=i===bells.length-1
   const p=bells[i],age=t-hits[i]
   if(age<0||age>(end?1.65:1.04))continue
   const u=age/(end?1.65:1.04),c=end?amber:aqua
   // Two successive ripples, one left in the world and one travelling
   // forward. They remain outside the centre of the next approach.
   for(const delay of [0,.18]){
     const q=u-delay
     if(q<0||dist(p,eye)>19)continue
     const ring=(a)=>coords(p,yaw,q*3.42,(r+q*1.16)*cos(a),(r+q*1.16)*sin(a))
     ribbon(TAU,64,ring,.059*(1-.55*u),c,.79*(1-u))
   }
   const count=end?34:14
   for(let j=0;j<count;j++){
     const a=j*2.403+.51*i,depth=(1-u)*.27
     const radius=(.47+u*.415)*(.75+.35*sin(j*1.274))*(end?1.44:1)
     const pos=coords(hero.p,yaw,depth+.42*cos(a*2),radius*cos(a),radius*sin(a)+u*.51-.18)
     const tint=j%4===0?pink:c
     spark(pos,.115*(1-u),tint,.38)
     star(pos,(.018+.07*(1-u))*(j%4===0?1.4:.83),tint,1-u,-8)
   }
 }
}

export function trailView(g,effects){
 const paint=chimePainter(g)
 return (s,hero,trail,notes)=>{
   if(trail.done&&trail.time-trail.hits.at(-1)>1.65)return
   paint(s,trailParts(trail,s.eye,hero,notes))
   effects.cast(s,draw=>trailLights(trail,s.eye,hero,draw))
 }
}
