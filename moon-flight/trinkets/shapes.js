// Stationary parts are built only on first wear. Solid enamel is drawn before
// the translucent net, jelly or glass, with the same depth as the character.
import {add,sub,unit} from '../sim.js'
import {cross,times,TAU} from '../ornaments.js'

const {sin,cos}=Math
export const cloth=0,metal=1,gloss=2,luminous=3,glass=4,voile=5
export const gold=0xffcd66,rose=0xf05d79,pink=0xffb1c3,ivory=0xfff3d8,navy=0x293657
export const sky=0x7dd6e2,mint=0x72d4b7,purple=0x785790
export function builder(){
 const solid=[],alpha=[],swatches=new Map()
 function pigment(hex){
   if(!swatches.has(hex))swatches.set(hex,[16,8,0].map(n=>(((hex>>n)&255)/255)**2.2))
   return swatches.get(hex)
 }
 function tri(a,b,c,color,kind=cloth,na,nb,nc){
   if(!na){
     const n=cross(sub(b,a),sub(c,a))
     if(Math.hypot(...n)<.00001)return
     na=nb=nc=unit(n)
   }
   const v=kind>=glass?alpha:solid,fill=pigment(color)
   v.push(...a,...na,...fill,kind,...b,...nb,...fill,kind,...c,...nc,...fill,kind)
 }
 function quad(a,b,c,d,col,kind){
   tri(a,b,c,col,kind)
   tri(c,d,a,col,kind)
 }
 function rod(a,b,r,col,kind,end=r,n=8){
   const axis=unit(sub(b,a)),x=unit(cross(axis,Math.abs(axis[2])>.9?[0,1,0]:[0,0,1])),y=cross(axis,x)
   const normal=i=>add(times(x,cos(i*TAU/n)),y,sin(i*TAU/n))
   let left=normal(0)
   for(let i=1;i<=n;i++){
     const right=normal(i),u=add(a,left,r),v=add(b,left,end),w=add(b,right,end),t=add(a,right,r)
     tri(u,v,w,col,kind,left,left,right);tri(w,t,u,col,kind,right,right,left)
     left=right
   }
 }
 function line(points,r,col,kind,n=6){
   for(let i=1;i<points.length;i++)rod(points[i-1],points[i],r,col,kind,r,n)
 }
 function ring(at,x,y,r,col,kind,n=24,arc=TAU,start=0){
   const pts=[]
   for(let i=0;i<=n;i++){
     const a=start+arc*i/n
     pts.push(add(add(at,x,cos(a)),y,sin(a)))
   }
   line(pts,r,col,kind)
 }
 function egg(at,r,col,kind,n=12,m=8,angle=0){
   const [rx,ry,rz]=typeof r==='number'?[r,r,r]:r
   const s=sin(angle),c=cos(angle)
   const turn=([x,y,z])=>[x*c-y*s,x*s+y*c,z]
   let prev
   for(let j=0;j<=m;j++){
     const lat=j*Math.PI/m,l=sin(lat),h=cos(lat),row=[]
     for(let i=0;i<=n;i++){
       const u=TAU*i/n,x=l*cos(u),z=l*sin(u)
       const P=add(at,turn([rx*x,ry*h,rz*z])),N=unit(turn([x/rx,h/ry,z/rz]))
       row.push([P,N])
       if(i&&j){
         const [a,A]=prev[i-1],[b,B]=prev[i],[d,D]=row[i-1]
         if(j>1)tri(a,b,P,col,kind,A,B,N)
         if(j<m)tri(P,d,a,col,kind,N,D,A)
       }
     }
     prev=row
   }
 }
 function star([x,y,z],r,col,kind=metal,n=5,spin=0){
   const pts=[]
   for(let i=0;i<n*2;i++){
     const a=spin+i*Math.PI/n,d=i%2?r*.44:r
     pts.push([x+d*sin(a),y+d*cos(a),z])
   }
   for(let i=0;i<pts.length;i++){
     const a=pts[i],b=pts[(i+1)%pts.length]
     tri(a,b,[x,y,z+r*.25],col,kind);tri(a,b,[x,y,z-r*.18],col,kind)
   }
 }
 function flower([x,y,z],r,fill,second,angle=0){
   for(let i=0;i<5;i++){
     const a=i*TAU/5+angle
     const petal=(u,v,h)=>[x+(v*sin(a)+u*cos(a))*r,y+(v*cos(a)-u*sin(a))*r,z+h*r]
     const edge=[[-.05,.11,0],[-.28,.45,.06],[-.34,.77,.17],[-.14,1,.2],[0,.845,.19],
       [.14,1,.2],[.34,.77,.17],[.28,.45,.06],[.05,.11,0]]
     for(let j=1;j<edge.length;j++)
       tri(petal(...edge[j-1]),petal(...edge[j]),petal(0,.47,.12),j<=4?fill:second,cloth)
     rod(petal(0,.08,.11),petal(0,.54,.15),r*.018,second,cloth)
     egg(petal(0,.38,.17),r*.044,gold,metal,6,4)
   }
   egg([x,y,z+r*.15],r*.168,gold,metal,10,6)
 }
 function block([x,y,z],[w,h,d],col,kind){
   const p=i=>[x+(i&1?w:-w),y+(i&2?h:-h),z+(i&4?d:-d)]
   for(const side of [[0,1,3,2],[4,5,7,6],[0,1,5,4],[2,3,7,6],[0,2,6,4],[1,3,7,5]])
     quad(...side.map(p),col,kind)
 }
 function build(){
   return {solid:solid.length/10,alpha:alpha.length/10,vertices:new Float32Array(solid.concat(alpha))}
 }
 return {tri,quad,rod,line,ring,egg,star,flower,block,build}
}
