import {add,clear,flat,clamp} from '../sim.js'
import {groundPivot} from '../gait.js'
import {probeRoof,rooftops} from '../rooftops.js'

const pivot=groundPivot+.222
const {hypot,cos,sin,ceil,PI,min,max}=Math
const above=(p,z)=>[p[0],p[1],z+pivot]

// The original map allows walking on its 4 cm water sheet. Keep that
// behaviour for walking, but check the full stance before descending.
// A centre just inside a quay can leave a shoe hanging over open water.
const sole=Array.from({length:8},(_,i)=>[.18*cos(i*PI/4),.18*sin(i*PI/4)])
export function landingCell(city,x,y){
 const c=city.cell(x,y)
 if((c>>10)<9)return false
 if(!city.g)return true
 const level=c&1023
 if(level<=1)return false
 for(const [dx,dy] of sole){
   const h=city.cell(x+dx,y+dy)&1023
   if(h<=1||Math.abs(h-level)>9)return false
 }
 return true
}

// Skip empty columns of the metre-level hull index over open water. The
// final contact still uses the live 12.5 cm shell, including roof checks.
function roofBelow(city,x,y,z){
 if(city.block&&city.bits){
   const slot=Math.floor(x+112)+224*Math.floor(y+108)
   let level=Math.floor(z)
   while(level>=0&&!city.block[slot+224*360*level])level--
   if(level<0)return null
   z=min(z,level+2.1)
 }
 return probeRoof(city,[x,y,z])
}

// Only invoked by B after the vertical probe failed. Search by distance, not
// by camera direction. Check the live street grid (including closed stalls)
// and the first supported surface under a probe; water has neither.
export function nearbyLanding(city,p){
 let best=null,limit=Infinity
 function offer(end,roof=null){
   const distance=flat(p,end),dz=end[2]-p[2]
   // Prefer the nearer bank. A high wall directly overhead should not win
   // over a slightly more distant landing at the pilot's level.
   const score=distance+.35*max(0,dz-.36)
   if(score>=limit||!clear(city,end)||!clear(city,add(end,[0,0,.002])))return
   best={end,roof};limit=score
 }
 function dock(x,y){
   if(!landingCell(city,x,y))return
   offer(above([x,y],city.height(x,y)))
 }
 function inspect(x,y,roofs){
   if(x< -108||x>108||y< -103||y>245||hypot(x-p[0],y-p[1])>limit+.001)return
   if(roofs&&p[2]>pivot){
     const roof=roofBelow(city,x,y,p[2])
     if(roof&&p[2]>=roof.z+pivot-.36){
       const end=above(roof.p,roof.z)
       if(clear(city,end)){
         offer(end,roof)
         return
       }
     }
   }
   dock(x,y)
 }
 // Include the thin measured ridges even when none of the rings hits them.
 for(const {box:[l,b,r,t],z} of rooftops){
   if(p[2]<z+pivot-.6)continue
   const x=clamp(p[0],l,r),y=clamp(p[1],b,t)
   inspect(x,y,true)
 }
 dock(p[0],p[1])
 for(let r=.32,ring=0;r<=min(limit+.03,240);ring++){
   const spacing=r<3?.34:r<9?.52:r<22?.8:r<50?1.3:2.2
   const n=ceil(2*PI*r/spacing)
   for(let i=0;i<n;i++){
     const a=(i+ring*.381966)*2*PI/n
     inspect(p[0]+r*cos(a),p[1]+r*sin(a),true)
   }
   r+=spacing
 }
 // A coarse ring can jump from water straight over a thin jetty. The
 // ordinary nearest() also accepts the walkable 4 cm lagoon. Check the dry
 // cell centres inside our best radius, using the same live grid as walking.
 // Restrict each scanline to its chord, and test capsule clearance only for
 // contenders. Only an explicit B over an invalid surface incurs this cost.
 const rate=14,cols=3108,rows=4970,grid=city.g
 if(grid?.length===cols*rows){
   const cx=(p[0]+110)*rate-.5,cy=(p[1]+105)*rate-.5
   const r=min(limit,240)*rate
   const last=min(350*rate-1,Math.floor(cy+r))
   for(let j=max(2*rate,ceil(cy-r));j<=last;j++){
     const dy=j-cy,r2=(limit*rate)**2-dy*dy
     if(r2<=0)continue
     const dx=Math.sqrt(r2),end=min(218*rate-1,Math.floor(cx+dx))
     const row=j*cols
     for(let i=max(2*rate,ceil(cx-dx));i<=end;i++){
       const cell=grid[row+i]
       if((cell>>10)<9||(cell&1023)<=1)continue
       if((i-cx)**2+dy*dy>=(limit*rate)**2)continue
       dock((i+.5)/rate-110,(j+.5)/rate-105)
     }
   }
 }else{
   const near=city.nearest?.(p[0],p[1],min(limit+.15,240),1,9)
   if(near)inspect(near[0],near[1],true)
 }
 if(!best)dock(0,-16)
 if(best){
   for(let r=min(1.4,max(.24,limit*.055));r>.035;r*=.5){
     const [x,y]=best.end
     for(let i=0;i<12;i++)inspect(x+r*cos(i*PI/6),y+r*sin(i*PI/6),!!best.roof)
   }
 }
 return best
}
