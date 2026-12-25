import {tideLocal,tideWorld,tideRadius,tidePoint} from './tide-sites.js'
import {smooth} from '../sim.js'

// The original lights are instanced from a read-only, four-float mooring
// list. Send the few that would sit on newly dry ground out with the water.
// Keep the exact IDs, phase, order, and all player-launched lanterns intact.
export function tidalMoorings(current){
 const dots=current?.dots
 if(!dots?.length)return
 const moves=[],other=[]
 for(let i=0;i<dots.length;i+=4){
   const x=dots[i],y=dots[i+1]
   if(x<14||y< -86||x>51||y> -47)continue
   const [u,v]=tideLocal([x,y]),r=tideRadius(u,v)
   if(r<1.137||u>=19.4&&u<27.9&&Math.abs(v)<1.918)
     moves.push({i,x,y,r,a:Math.atan2((v-.85)/7.37,(u-31.44)/6.47)})
   else other.push([x,y])
 }
 if(!moves.length)return
 // Allocate the nearest gap outside the surf, avoiding the southern wheel.
 const free=[]
 for(const r of [1.191,1.367,1.541,1.711])for(let i=0;i<124;i++){
   const a=i*.050670849+r
   const [u,v]=tidePoint(a,r)
   if(u<21.02||u<28&&Math.abs(v)<2.631)continue
   const [x,y]=tideWorld(u,v)
   if((x-25.5)**2+(y+77)**2<3.3)continue
   free.push([x,y])
 }
 for(const m of moves.sort((a,b)=>b.r-a.r)){
   let cost=Infinity,to=null
   for(const q of free){
     const d=(q[0]-m.x)**2+(q[1]-m.y)**2
     if(d>=cost||other.some(p=>(q[0]-p[0])**2+(q[1]-p[1])**2<2.241))continue
     cost=d;to=q
   }
   if(!to)to=tideWorld(...tidePoint(m.a,1.963))
   m.x1=to[0];m.y1=to[1]
   other.push(to)
 }
 const moving=dots.slice()
 current.dots=moving
 let previous=-1
 return {
   draw(open){
     // Lights leave before the first ridges appear at half tide.
     const f=smooth(open/.58)
     if(f===previous)return
     previous=f
     for(const m of moves){
       moving[m.i]=m.x+(m.x1-m.x)*f
       moving[m.i+1]=m.y+(m.y1-m.y)*f
     }
   },
   close(){if(current.dots===moving)current.dots=dots}
 }
}
