// Metres in the original Z-up city. The chase, trail and collision checks
// all use this same arc-length table. Build it once when an outing starts.
import {clamp,dist} from '../sim.js'

export const worldPoint=p=>Array.isArray(p)&&p.length===3&&
 Number.isFinite(p[0])&&Number.isFinite(p[1])&&Number.isFinite(p[2])

function slope(a,b,c,h,k){
 // Harmonic mean of adjacent secants. A local extremum has zero derivative
 // on that axis, keeping the curve inside each segment's bounding box.
 const before=(b-a)/h,after=(c-b)/k
 if(before*after<=0)return 0
 return 3*(h+k)/((2*k+h)/before+(2*h+k)/after)
}

export function makePath(points){
 if(!Array.isArray(points)||!points.every(worldPoint))throw Error('航线点需要三维坐标')
 const knots=[]
 for(const p of points)if(!knots.length||dist(p,knots.at(-1))>1e-5)knots.push(p.slice())
 if(knots.length<2)throw Error('航线至少需要两个不同的位置')
 const spans=knots.slice(1).map((q,i)=>dist(knots[i],q))
 const tangent=knots.map((q,i)=>q.map((x,j)=>
   !i?(knots[1][j]-x)/spans[0]:
   i===spans.length?(x-knots[i-1][j])/spans[i-1]:
   slope(knots[i-1][j],x,knots[i+1][j],spans[i-1],spans[i])))
 const samples=[knots[0]],metres=[0],marks=[0]
 let length=0
 for(let i=0;i<spans.length;i++){
   const h=spans[i],n=clamp(Math.ceil(h/.123),12,2048)
   const a=knots[i],b=knots[i+1],left=tangent[i],right=tangent[i+1]
   for(let j=1;j<=n;j++){
     const t=j/n,u=1-t,c=t*t*(3-2*t),l=h*u*u*t,r=-h*t*t*u
     const p=j===n?b:a.map((x,k)=>x+(b[k]-x)*c+l*left[k]+r*right[k])
     const delta=dist(samples.at(-1),p)
     if(delta<=1e-10)continue
     length+=delta;samples.push(p);metres.push(length)
   }
   marks.push(length)
 }
 return {samples,metres,marks,length}
}

// Find the segment containing a distance without scanning a whole river.
function segment(m,s){
 let lo=0,hi=m.length-1
 while(hi>lo+1){
   const j=(lo+hi)>>1
   if(m[j]>s)hi=j
   else lo=j
 }
 return lo
}

export function pointAt(path,s,out=[]){
 const {metres:m,samples:p}=path
 s=clamp(s,0,path.length)
 const i=segment(m,s),u=(s-m[i])/(m[i+1]-m[i]),a=p[i],b=p[i+1]
 for(let k=0;k<3;k++)out[k]=a[k]+(b[k]-a[k])*u
 return out
}

// Only project onto the requested reach. Distant sections of a folded route
// can pass close together in X/Y, especially on either side of a bridge.
export function nearestAlong(path,p,from=0,to=path.length){
 const {metres:m,samples:q}=path
 from=clamp(from,0,path.length);to=clamp(to,from,path.length)
 const end=segment(m,to)
 let best=Infinity,s=from
 for(let i=segment(m,from);i<=end;i++){
   const a=q[i],b=q[i+1],h=m[i+1]-m[i]
   const x=p[0]-a[0],y=p[1]-a[1],z=p[2]-a[2]
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
   const u=clamp((x*dx+y*dy+z*dz)/(h*h),Math.max(0,(from-m[i])/h),Math.min(1,(to-m[i])/h))
   const d=(x-u*dx)**2+(y-u*dy)**2+(z-u*dz)**2
   if(d<best){best=d;s=m[i]+u*h}
 }
 return {s,d:Math.sqrt(best)}
}
