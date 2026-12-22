// Collision triangles from the very same decoded pages drawn by Harbor.
// Native axes throughout: +Y north, Z up, metres. No proxy cover boxes.
const {min,max,abs,sin,cos,floor,hypot}=Math
// A quarter metre keeps the stone slopes and lanterns in separate bins.
const pitch=4
const key=(x,y,z)=>x+1024*y+1048576*z
const size=10
export const wetTag=766
export function material(id){
 if(id===wetTag)return 'water'
 if(id===280||id>=575&&id<=581||id>=650&&id<=655||id>=757||id===678||id===900)return 'wood'
 return 'stone'
}
function index(){
 const bins=new Map()
 let points=[],packed
 function add(a,b,c,id){
  const i=points.length
  points.push(...a,b[0]-a[0],b[1]-a[1],b[2]-a[2],c[0]-a[0],c[1]-a[1],c[2]-a[2],id)
  const lo=j=>floor(pitch*min(a[j],b[j],c[j])),hi=j=>floor(pitch*max(a[j],b[j],c[j]))
  const x1=hi(0),y1=hi(1),z1=hi(2),x0=lo(0),y0=lo(1)
  for(let z=lo(2);z<=z1;z++)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const h=key(x,y,z)
   let list=bins.get(h)
   if(!list)bins.set(h,list=[])
   list.push(i)
  }
 }
 // Grid DDA, then two-sided segment/triangle intersection in the current bin.
 function cast(a,b){
  const p=points,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
  let x=floor(a.x*pitch),y=floor(a.y*pitch),z=floor(a.z*pitch)
  const sx=Math.sign(dx),sy=Math.sign(dy),sz=Math.sign(dz)
  const tx=1/abs(dx*pitch),ty=1/abs(dy*pitch),tz=1/abs(dz*pitch)
  let u=dx?((x+(sx>0))/pitch-a.x)/dx:Infinity
  let v=dy?((y+(sy>0))/pitch-a.y)/dy:Infinity
  let w=dz?((z+(sz>0))/pitch-a.z)/dz:Infinity
  let best=1.00000001,at=-1,sign=0
  while(true){
   // The wells probe the unfinished surface before placing their own walls.
   // In a sealed area a cell is an offset, with zero reserved for empty space.
   const cell=bins.get(key(x,y,z)),list=packed||cell
   const start=packed?(cell||0)+1:0,end=packed?start+packed[start-1]:(list?.length||0)
   for(let j=start;j<end;j++){
    const i=list[j]
    const ex=p[i+3],ey=p[i+4],ez=p[i+5],fx=p[i+6],fy=p[i+7],fz=p[i+8]
    const rx=dy*fz-dz*fy,ry=dz*fx-dx*fz,rz=dx*fy-dy*fx
    const det=ex*rx+ey*ry+ez*rz
    if(abs(det)<1e-11)continue
    const ax=a.x-p[i],ay=a.y-p[i+1],az=a.z-p[i+2]
    const k=(ax*rx+ay*ry+az*rz)/det
    if(k< -1e-7||k>1.0000001)continue
    const qx=ay*ez-az*ey,qy=az*ex-ax*ez,qz=ax*ey-ay*ex
    const l=(dx*qx+dy*qy+dz*qz)/det
    if(l< -1e-7||l+k>1.0000001)continue
    const t=(fx*qx+fy*qy+fz*qz)/det
    if(t>1e-6&&t<best){best=t;at=i;sign=Math.sign(det)}
   }
   if(min(u,v,w)>=best)break
   if(u<=v&&u<=w){x+=sx;u+=tx}
   else if(v<=w){y+=sy;v+=ty}
   else{z+=sz;w+=tz}
  }
  if(at<0)return null
  const i=at,ex=p[i+3],ey=p[i+4],ez=p[i+5],fx=p[i+6],fy=p[i+7],fz=p[i+8]
  const nx=ey*fz-ez*fy,ny=ez*fx-ex*fz,nz=ex*fy-ey*fx,q=sign/hypot(nx,ny,nz)
  return {t:best,x:a.x+dx*best,y:a.y+dy*best,z:a.z+dz*best,
   nx:nx*q,ny:ny*q,nz:nz*q,tag:p[i+9],material:material(p[i+9])}
 }
 // Discard a growable JS array per cell. Keep insertion order for ties on
 // shared triangle edges, so refinement cannot change which material is hit.
 function seal(){
  points=new Float32Array(points)
  let length=1
  for(const list of bins.values())length+=list.length+1
  packed=new Uint32Array(length)
  let offset=1
  for(const [h,list] of bins){
   bins.set(h,offset)
   packed[offset++]=list.length
   packed.set(list,offset)
   offset+=list.length
  }
  return points.length/size
 }
 return {add,cast,seal}
}
function smooth(a,b,t){
 const p=max(0,min(1,(t-a)/(b-a)));return p*p*(3-2*p)
}
// Inverse-transform the segment into the tipping bamboo's own coordinates.
// Matches the 10.6 s keyframes of the original harbor vertex shader.
function bamboo(t){
 t%=10.6
 const pouring=smooth(7.73,8.44,t)*(1-smooth(8.874,9.52,t)),bounce=max(0,t-9.52)
 const a=.492-.748*pouring-.116*Math.exp(-9.55*bounce)*abs(sin(32.2*bounce))
 const c=cos(a),s=sin(a)
 return {
  local:p=>({x:80.384+c*(p.x-80.384)-s*(p.z-1.579),y:p.y,z:1.579+s*(p.x-80.384)+c*(p.z-1.579)}),
  world:p=>({...p,x:80.384+c*(p.x-80.384)+s*(p.z-1.579),z:1.579-s*(p.x-80.384)+c*(p.z-1.579),
   nx:c*p.nx+s*p.nz,nz:-s*p.nx+c*p.nz})
 }
}
export function surfaces(spec){
 const main=index(),spout=index(),seen=new Set()
 const [x0,y0,x1,y1]=spec.bounds
 function collect({name,chunks,indices,verts}){
  if(!spec.pages.includes(name)||seen.has(name))return
  seen.add(name)
  for(const {ori,step,start,count,min:lo,max:hi} of chunks){
   if(hi[0]<x0||lo[0]>x1||hi[1]<y0||lo[1]>y1||lo[2]>5)continue
   const point=i=>{
    const v=indices[i]*6
    return [ori[0]+verts[v]*step[0],ori[1]+verts[v+1]*step[1],ori[2]+verts[v+2]*step[2]]
   }
   for(let i=start/4;i<start/4+count;i+=3){
    const id=verts[indices[i]*6+3]&1023
    // Petals, blades of grass and falling water are permeable.
    if(id>=281&&id<=284||id>=679&&id<=682||id===767||id===768)continue
    const a=point(i),b=point(i+1),c=point(i+2)
    if(max(a[0],b[0],c[0])<x0||min(a[0],b[0],c[0])>x1||
       max(a[1],b[1],c[1])<y0||min(a[1],b[1],c[1])>y1||
       min(a[2],b[2],c[2])>5||max(a[2],b[2],c[2])<0)continue
    const bin=id>=763&&id<=765?spout:main
    bin.add(a,b,c,id)
   }
  }
 }
 function seal(){
  for(const name of spec.pages)if(!seen.has(name))throw Error('未读到原世界地形 '+name)
  return main.seal()+spout.seal()
 }
 function cast(a,b,t=0){
  let hit=main.cast(a,b)
  if(spec.bamboo&&min(a.x,b.x)<81.2&&max(a.x,b.x)>79.4&&min(a.y,b.y)<37.86&&
     max(a.y,b.y)>37.57&&min(a.z,b.z)<2.2&&max(a.z,b.z)>1.1){
   const rot=bamboo(t),wood=spout.cast(rot.local(a),rot.local(b))
   if(wood&&(!hit||wood.t<hit.t))hit=rot.world(wood)
  }
  if(b.z<=0&&a.z>0&&(!hit||a.z/(a.z-b.z)<hit.t)){
   const k=a.z/(a.z-b.z)
   hit={t:k,x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:0,nx:0,ny:0,nz:1,tag:wetTag,material:'water'}
  }
  return hit
 }
 return {collect,cast,seal,add:main.add}
}
