// Each leg uses eleven sole poses and seven independent knee poses.
// Keep them immutable on the GPU; all four characters share the same bank.
import {quaternion,relative} from './gestures.js'
const {sin,cos,max,min}=Math
export const bootSource=`
uniform highp sampler2D soleDeltas;
uniform ivec4 soleLeft,soleRight;
uniform vec2 solePhase,kneePhase;
uniform ivec4 kneeLeft,kneeRight;
vec3 readSole(int i){
 return texelFetch(soleDeltas,ivec2(i%1024,i/1024),0).xyz;
}
void bendBoot(int j,inout vec3 p,inout vec3 n){
 bool left=j==soleLeft.x||j==kneeLeft.x;
 bool knee=j==kneeLeft.x||j==kneeRight.x;
 if(!left&&!knee&&j!=soleRight.x)return;
 ivec4 info=knee?(left?kneeLeft:kneeRight):(left?soleLeft:soleRight);
 vec2 phase=knee?kneePhase:solePhase;
 float span=knee?6.:10.;
 float k=clamp(left?phase.x:phase.y,0.,span);
 int i=info.z+2*(gl_VertexID-info.y)+int(k)*info.w;
 int last=k<span?i+info.w:i;
 p+=mix(readSole(i),readSole(last),fract(k));
 n+=mix(readSole(i+1),readSole(last+1),fract(k));
}`
export function bootUniforms(g,data,u,indices){
 const set=[...data.flexes,...data.flexKnees]
 if(set.length!==4||set.some((p,i)=>p.targets.length!==(i<2?11:7)))throw Error('模型需要双脚各 11 档鞋底形变及 7 档屈膝形变')
 const size=set.reduce((v,p)=>v+p.targets.length*p.src.length/6,0)
 const h=Math.ceil(size/1024),values=new Float32Array(4096*h)
 let off=0
 const range=set.map(p=>{
  const n=p.src.length/12
  const desc=[indices.get(p.id),p.start/19,off/4,n*2]
  for(const [pos,norm] of p.targets)for(let i=0;i<n;i++){
   for(const a of [pos,norm]){
    values[off]=a[i*3];values[off+1]=a[i*3+1];values[off+2]=a[i*3+2];off+=4
   }
  }
  return desc
 })
 const texture=g.createTexture()
 g.activeTexture(g.TEXTURE15);g.bindTexture(g.TEXTURE_2D,texture)
 g.texStorage2D(g.TEXTURE_2D,1,g.RGBA32F,1024,h)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST)
 g.texSubImage2D(g.TEXTURE_2D,0,0,0,1024,h,g.RGBA,g.FLOAT,values)
 function phase(p){return p?p.reduce((value,w,i)=>value+w*i,0):5.5}
 return (soles,knees)=>{
  g.activeTexture(g.TEXTURE15);g.bindTexture(g.TEXTURE_2D,texture)
  g.uniform1i(u.soleDeltas,15)
  g.uniform4iv(u.soleLeft,range[0]);g.uniform4iv(u.soleRight,range[1])
  g.uniform2f(u.solePhase,phase(soles?.[set[0].id]),phase(soles?.[set[1].id]))
  g.uniform4iv(u.kneeLeft,range[2]);g.uniform4iv(u.kneeRight,range[3])
  g.uniform2f(u.kneePhase,phase(knees?.[set[2].id]||[]),phase(knees?.[set[3].id]||[]))
 }
}
function multiply([x,y,z,w],[u,v,t,h]){
 return [x*h+w*u+y*t-z*v,y*h+w*v+z*u-x*t,z*h+w*t+x*v-y*u,w*h-x*u-y*v-z*t]
}
// Reorient the entire planted lower body about the ground pivot. Rotating
// the thighs independently would also rotate the soles about two different
// joints and move them away from the measured point on the slope.
export function orientFeet(recital,body,stride){
 if(Math.abs(stride)<.00001)return
 const axes=[0,4,8].map(i=>[body[i],body[i+1],body[i+2]])
 const c=cos(stride),s=sin(stride)
 const turn=([x,y,z])=>[x*c-z*s,y,z*c+x*s]
 const rotation=quaternion(relative(axes,axes.map(turn)))
 for(const {side,hip} of recital.feet){
  const leg=recital.pose[side<0?'04a_leg_L':'04b_leg_R']
  const delta=turn(hip).map((v,i)=>(v-hip[i])*.00192)
  leg.t=axes.map(axis=>axis.reduce((v,k,i)=>v+k*delta[i],0))
  leg.q=multiply(rotation,leg.q)
 }
}

// Select actual contact vertices across the heel, toe and both outsole edges.
// On sharp changes of elevation the neutral sole can span an overhang. Test
// the bent mesh from this frame before accepting the final leg transform.
const samples=new Map()
const unit=.00192
export function surveyBoots(boots){
 samples.clear()
 for(const boot of boots){
  const bins=new Map()
  const a=boot.targets[5][0],b=boot.targets[6][0]
  for(let i=0,j=0;i<boot.src.length;i+=12,j+=3){
   const p=k=>boot.src[i+k]+a[j+k]*.6913+b[j+k]*.3087
   const x=p(0),y=p(1)+183*unit,z=p(2)
   // Exclude the boot upper. A riser can touch it above the contact patch.
   if(y>-34*unit)continue
   const key=Math.round(175*x)+100*Math.round(175*z)
   const old=bins.get(key)
   if(!old||old.y>y)bins.set(key,{i,y})
  }
  const selected=[...bins.values()].map(b=>b.i)
  const profiles=boot.targets.map(([delta])=>{
   const row=new Float32Array(selected.length*3)
   let off=0
   for(const i of selected)for(let k=0;k<3;k++)row[off++]=boot.src[i+k]+delta[i/4+k]
   return row
  })
  samples.set(boot.id,profiles)
 }
}
function adjust(foot,key,weights,floor){
 const bank=samples.get(key)
 if(!bank)return 0
 // Sample in the same lateral hinge frame used by the knee solver.
 const [X,Y,Z]=foot.lower
 const f=weights.reduce((n,v,i)=>n+i*v,0),k=Math.floor(f),t=f-k
 const a=bank[k],b=bank[min(k+1,10)]
 const ox=foot.knee[0]*unit,oy=foot.knee[1]*unit,oz=foot.knee[2]*unit
 let shift=-Infinity
 for(let i=0;i<a.length;i+=3){
  const x=a[i]+t*(b[i]-a[i]),y=a[i+1]+t*(b[i+1]-a[i+1]),z=a[i+2]+t*(b[i+2]-a[i+2])
  const at=ox+X[0]*x+Y[0]*y+Z[0]*z,to=oz+X[2]*x+Y[2]*y+Z[2]*z
  shift=max(shift,floor(at,to)-oy-X[1]*x-Y[1]*y-Z[1]*z)
 }
 return shift+.0016+foot.lift*unit
}

// Sole profile measured on the two original boots at neutral flex.
// Each row gives forward distance, lower surface and half-width, in rig units.
const support=[[-14,-64.82,7],[-7,-64.82,8],[20,-59.7,12],[40,-64.82,18],[46,-64.8,19],[59,-63.7,17],[72,-62.32,14],[86,-59.5,4]]
export function terrainFeet(area,p,stride,time){
 const c=cos(p.yaw+stride),s=sin(p.yaw+stride)
 const seats={},steps={}
 function floor(x,y){
  const X=p.x-c*x+s*y,Y=p.y+s*x+c*y
  const top={x:X,y:Y,z:p.z+.423}
  const hit=area.surface.cast(top,{x:X,y:Y,z:p.z-.418},time)
  const height=hit&&hit.nz>.32&&hit.material!=='water'?hit.z:p.z-.275
  return max(p.z-.377,min(p.z+.397,height))
 }
 function ground(x,y,side,u,pitch){
  if(pitch==null)return floor(x,y)-p.z
  if(seats[side]!=null)return seats[side]
  const d=pitch+.349,cv=cos(d),sv=sin(d)
  let result=-Infinity,lo=Infinity,hi=-Infinity
  for(const [z,h,r] of support){
   const reach=y+(z*cv+h*sv)*.00192
   const level=(h*cv-z*sv)*.00192
   const width=r*.00192
   const a=floor(x-width,reach),b=floor(x+width,reach),c=floor(x,reach)
   lo=min(lo,a,b,c);hi=max(hi,a,b,c)
   result=max(result,max(a,b,c)-level)
  }
  // Pass the ankle support back through the standard gait solver.
  steps[side]=hi-lo>.019||Math.abs(hi-p.z)>.004
  return seats[side]=result-p.z
 }
 // If the sole straddles the lip of a rock, look for support on the
 // same tread as the character. Check the heel as well as the toe.
 const landing={}
 function settle(x,z,side){
  let best=Infinity,result=[x,z]
  for(const dx of [0,.029*side,-.024*side,.061*side])for(const dz of [0,-.053,.054,-.103,.103,-.149,.15]){
   let high=-Infinity,low=Infinity
   // Allow for the heel and toe moving sideways as the leg bends.
   for(const d of [-.057,-.023,.024,.093,.157,.185]){
    const r=d===.093?.054:.04
    const a=floor(x+dx-r,z+dz+d),b=floor(x+dx+r,z+dz+d)
    high=max(high,a,b);low=min(low,a,b)
   }
   const cost=Math.abs(high-p.z)+.57*(high-low)+.6*Math.hypot(dx,dz)
   if(cost<best){best=cost;result=[x+dx,z+dz]}
  }
  return result
 }
 ground.plant=(x,z,side,pitch)=>{
   const [u,v]=landing[side]||[x,z]
   const grade=Math.atan2(floor(u,v+.016)-floor(u,v+.128),.112)
   pitch+=max(-.32,min(.3,grade))*.86
   return {x:u,z:v,pitch,height:ground(u,v,side,0,pitch)}
 }
 ground.refine=recital=>{
  let retry=false
  for(const foot of recital.feet){
   if(!steps[foot.side]||foot.lift>24)continue
   const name=foot.side<0?'Knee L':'Knee R'
   const correction=adjust(foot,name,recital.soles[name],(x,y)=>floor(x,y)-p.z)
   if(!landing[foot.side]&&Math.abs(correction)>.097){
    landing[foot.side]=settle(foot.ankle[0]*unit,foot.ankle[2]*unit,foot.side)
    delete seats[foot.side]
    retry=true
   }else if(Math.abs(correction)>.0023){seats[foot.side]+=correction;retry=true}
  }
  return retry
 }
 return ground
}
// Project contact shadows and the team ring onto the triangles under the
// character. Do not bridge the air between consecutive steps on a bank.
export function contact(glass,a,recital,stride,area,t,col){
 const c=cos(a.yaw+stride),s=sin(a.yaw+stride)
 function ground(x,y){
  const hit=area.surface.cast({x,y,z:a.z+.415},{x,y,z:a.z-.429},t)
  return hit&&hit.nz>.31&&hit.material!=='water'?hit.z:null
 }
 function ring(x,y,w,h,n,ink,shadow){
  const z0=ground(x,y)
  if(shadow&&z0==null)return
  const mid=[x,y,z0+.012]
  let prev
  for(let j=0;j<=n;j++){
   const r=2*Math.PI*j/n,X=w*cos(r),Y=h*sin(r)
   const u=x+c*X+s*Y,v=y-s*X+c*Y,z=ground(u,v)
   if(z==null){prev=null;continue}
   const q=[u,v,z+(shadow?.012:.024)]
   if(prev&&Math.abs(q[2]-prev[2])<.105){
    if(!shadow)glass.rod(prev,q,.0114,ink,0)
    else if(Math.abs(q[2]-mid[2])<.21){
     const axis=p=>[p[0]-x,p[1]-y,p[2]-mid[2]]
     glass.add('fan',mid,axis(prev),axis(q),[0,0,1],ink,15)
    }
   }
   prev=q
  }
 }
 for(const {ankle,lift} of recital.feet){
  const x=ankle[0]*unit,v=ankle[2]*unit+.062
  const strength=max(.06,.82-min(.8,lift*.008))
  ring(a.x-c*x+s*v,a.y+s*x+c*v,.078,.133,12,[.004,.004,.016,strength],true)
 }
 ring(a.x,a.y,.35,.326,16,[.003,.005,.021,.47],true)
 if(col)ring(a.x,a.y,.423,.423,32,[...col,.85],false)
}
