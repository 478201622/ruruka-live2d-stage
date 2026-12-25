// Temporary navigation attached to the walking copy only. The original
// island, underwater map, port, ferry and flight planner keep their grids.
import {where,xy,NX,RATE,EDGE} from '../js/world.js'
import {slopeStart,slopeEnd,tideLocal,tideFloor,tideRadius,sandHeight} from './tide-sites.js'

const {abs,min,max,round,hypot,ceil}=Math
const half=.78,shoulder=1.22
export const tidePosts=[16.86,18.65,20.21,22.24,24.27,26.29]
const inBox=(x,y)=>x>=15.5&&x<=40&&y>=-76&&y<=-56
const deck=(u,v)=>u>=slopeStart&&u<=slopeEnd&&abs(v)<1.014
const shoulderAt=(u,v)=>u>=slopeStart+.043&&u<=slopeEnd&&abs(v)<=shoulder

// The outer metre of foam is shallow enough to see but closes the sand
// spit to walking. The original wading paths beyond stay connected.
function cell(u,v){
 if(deck(u,v)||shoulderAt(u,v)){
   const posted=abs(v)>half
   return [tideFloor(u,v),posted?-1:half-abs(v)]
 }
 if(u<23)return
 const r=tideRadius(u,v)
 if(r<=1.048)return [sandHeight(u,v,r),(.899-r)*6.47]
}

function surface(u,v){
 if(deck(u,v))return tideFloor(u,v)
 if(u>=23){
   const r=tideRadius(u,v)
   if(r<=1.01)return sandHeight(u,v,r)
 }
 return null
}

export function tideFootprint(p){
 if(!p||!inBox(...p))return false
 const [u,v]=tideLocal(p)
 return shoulderAt(u,v)||deck(u,v)||u>=23&&tideRadius(u,v)<=1.048
}

export function onTideBank(p){
 if(!tideFootprint(p))return false
 if(p[2]==null)return true
 const [u,v]=tideLocal(p),h=surface(u,v)??.04
 return p[2]<=h+.58&&p[2]>-.11
}

function pierSolid(u,v,z){
 if(!deck(u,v))return false
 const h=tideFloor(u,v),a=abs(v)
 if(z<h+.014)return true
 // The handlines are low enough for the normal eye, but a low, tilted
 // portrait lens must stop before passing through a post.
 if(a<.836||z>h+1.34)return false
 for(let i=0;i<tidePosts.length;i++){
   if(abs(u-tidePosts[i])<.078)return z<h+(i===0||i===2||i===5?1.226:.664)
 }
 return z<h+.552&&z>=h+.404
}

export function openTide(paths){
 const {g,solid,height}=paths
 const ownSolid=Object.hasOwn(paths,'solid'),ownHeight=Object.hasOwn(paths,'height')
 const [a,b]=where(15.5,-76),[c,d]=where(40,-56)
 const saved=[]
 for(let j=b;j<=d;j++)for(let i=a;i<=c;i++){
   const k=i+j*NX,p=xy(i,j),[u,v]=tideLocal(p)
   const tile=cell(u,v)
   if(!tile)continue
   const [h,margin]=tile
   const clearance=margin<0?0:min(48,EDGE+Math.floor(margin*RATE*3))
   const value=(clearance<<10)|max(1,round(h/.04))
   if(g[k]!==value){
     saved.push(k,g[k])
     g[k]=value
   }
 }
 // The grid stores discrete 4 cm steps. Sample the actual boards for the
 // sole solver to prevent a planted heel from hovering between levels.
 paths.height=function(x,y){
   if(inBox(x,y)){
     const [u,v]=tideLocal([x,y])
     const h=surface(u,v)
     if(h!=null)return h
   }
   return height.call(this,x,y)
 }
 paths.solid=function(x,y,z){
   if(solid.call(this,x,y,z))return true
   if(!inBox(x,y)||z<0||z>3.22)return false
   const [u,v]=tideLocal([x,y])
   return pierSolid(u,v,z)||z<.23&&u>23&&z<(surface(u,v)??0)
 }
 return ()=>{
   for(let i=0;i<saved.length;i+=2)g[saved[i]]=saved[i+1]
   if(ownSolid)paths.solid=solid
   else delete paths.solid
   if(ownHeight)paths.height=height
   else delete paths.height
 }
}

// Aim in world space. Clip the short segment against the local sea box,
// then bisect a descending ray where it intersects an actual tread.
// Keep the point on its visible surface, never on water behind the rail.
export function tideRay(paths,origin,direction,limit=80){
 const length=hypot(...direction)
 if(!Number.isFinite(length)||length<.0001||!Number.isFinite(origin[0]+origin[1]+origin[2]))return null
 const d=direction.map(x=>x/length),o=origin
 const at=t=>[o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t]
 let begin=0,end=min(limit,140)
 for(let j=0;j<3;j++){
   const lo=[15.5,-76,-.08][j],hi=[40,-56,1.92][j]
   if(abs(d[j])<.00001){
     if(o[j]<lo||o[j]>hi)return null
   }else{
     const a=(lo-o[j])/d[j],b=(hi-o[j])/d[j]
     begin=max(begin,min(a,b))
     end=min(end,max(a,b))
   }
 }
 if(end<=begin)return null
 const count=ceil((end-begin)/.053),stride=(end-begin)/count
 let last=null
 for(let i=0;i<=count;i++){
   const t=begin+i*stride,p=at(t),[u,v]=tideLocal(p)
   const h=surface(u,v)
   if(h!=null&&p[2]<=h){
     if(last==null)return null
     let a=last,b=t
     for(let j=0;j<10;j++){
       const m=(a+b)*.5,q=at(m),[u,v]=tideLocal(q)
       if(q[2]>surface(u,v))a=m
       else b=m
     }
     const q=at(a)
     if((paths.cell(...q)>>10)<EDGE)return null
     for(let r=.121;r<a-.097;r+=.071)if(paths.solid(...at(r)))return null
     q[2]=paths.height(...q)
     return q
   }
   last=h==null?null:t
 }
 return null
}
