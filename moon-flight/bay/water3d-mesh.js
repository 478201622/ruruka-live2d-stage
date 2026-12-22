// Instanced props in world coordinates. Shape normals use the inverse scale
// so the same base mesh can form a round water tank or a thin gold band.
import {shader} from './pilot.js'
const vertex=`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec3 X;
layout(location=3) in vec3 Y;
layout(location=4) in vec3 Z;
layout(location=5) in vec3 origin;
layout(location=6) in vec4 color;
layout(location=7) in float style;
uniform mat4 vp;
out vec3 n,world,local;
flat out vec4 pigment;
flat out float kind;
void main(){
  mat3 axes=mat3(X,Y,Z);
  world=origin+axes*pos;
  n=normalize(axes*(norm/vec3(dot(X,X),dot(Y,Y),dot(Z,Z))));
  pigment=color;kind=style;local=pos;
  gl_Position=vp*vec4(world,1.);
}`
const fragment=`
in vec3 n,world,local;
flat in vec4 pigment;
flat in float kind;
uniform vec3 eye;

uniform float tick;uniform bool fixture;
layout(location=0) out vec4 result;
layout(location=1) out vec4 marker;
float noise(vec2 q){
 vec3 v=fract(q.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float line(float d,float width){
 float r=max(.001,fwidth(d)*.6);
 return 1.-smoothstep(width-r,width+r,abs(d));
}
void main(){
 if(fixture&&length(eye-world)<1.12)discard;
 vec3 N=normalize(n),V=normalize(eye-world),L=normalize(vec3(.6,-.35,.79));
 vec3 c=pigment.rgb;float alpha=pigment.a;
 float spec=max(0.,dot(reflect(-L,N),V));
 float rim=1.-abs(dot(N,V));
 vec2 p=world.xy;
 if(kind==1.){
   // Cool caustics, moving sky reflections and the inner meniscus.
   float r=length(local.xy);
   float rings=sin(33.*r-3.7*tick+1.3*sin(7.*p.x+tick));
   float glint=pow(.5+.5*cos(27.*p.y-3.*tick+2.4*sin(25.*p.x+tick)),6.);
   c*=.70+.19*rings+.16*sin(world.y*11.+tick);
   c+=vec3(.27,.64,.71)*glint+vec3(1.4,1.05,.64)*pow(rim,6.);
   c+=vec3(.4,.7,.85)*line(r-.91,.018);
 }else if(kind==2.){
   c*=.94+.05*sin((p.x+p.y+world.z)*80.+sin(world.z*25.)*2.);
 }else if(kind==3.){
   vec3 R=reflect(-V,N);
   float horizon=smoothstep(.03,.22,abs(R.z+.16));
   float lamp=pow(max(.0,dot(R,normalize(vec3(.44,.43,.69)))),42.);
   c*=.53+.36*horizon+.35*max(.0,R.z);
   c+=vec3(1.,.72,.35)*(.69*pow(spec,16.)+lamp+pow(rim,4.)*.51);
   c+=vec3(.68,.91,1.)*.55*line(R.z-.51,.063);
 }else if(kind==4.||kind==11.||kind==12.){
   vec3 R=reflect(-V,N);
   float windowLight=smoothstep(.4,.62,R.z)*(1.-smoothstep(.61,.81,R.z));
   if(kind==11.){
     // Printed belly and mouth on the whale shell, with no second
     // overlapping sphere cutting through the underside.
     float plane=local.y+.41-.18*local.x-.035*sin(local.x*5.);
     c=mix(vec3(.87,.97,1.08),c,smoothstep(-.021,.021,plane));
     c=mix(c,vec3(.016,.05,.103),.84*line(plane-.071,.018)*smoothstep(.11,.23,local.x));
     c+=vec3(.4,.09,.062)*.81*(1.-smoothstep(.04,.14,length(local.xy-vec2(.34,.01))));
   }else if(kind==12.){
     float scale=sin(25.*local.x+cos(19.*local.y)*1.2);
     c*=1.+.12*smoothstep(.3,.98,scale)*(1.-smoothstep(-.09,.49,local.x));
   }
   c*=.94+.06*N.z;
   c+=vec3(.22,.32,.51)*pow(rim,3.)+vec3(1.41)*pow(spec,35.);
   c+=vec3(.21,.27,.41)*windowLight*.94;
   c+=vec3(.88,.52,.27)*pow(max(0.,dot(R,normalize(vec3(-.41,.75,.5)))),38.);
 }else if(kind==5.){
   c*=.76+.24*cos(local.z*34.);
 }else if(kind==6.){
   alpha*=.07+.77*pow(rim,2.)+.11*pow(spec,18.);
   c+=vec3(1.2)*pow(spec,52.)+pow(rim,5.);
 }else if(kind==7.){
   // A watery sunburst appears on contact then erodes at the edge.
   float r=length(local.xy)*(1.+.09*sin(atan(local.y,local.x)*8.+tick*4.));
   alpha*=1.-smoothstep(.68,1.,r);
   c+=.55*line(r-.7,.058);
 }
 if(kind==15.){
  alpha*=1.-smoothstep(.1,1.,local.x+local.y);
 }else if(kind==8.){
  alpha*=1.-smoothstep(.12,1.,length(local.xy));
 }else if(kind==9.){
  alpha*=.12+.69*pow(rim,2.)+.23*pow(spec,19.);
  c+=.6*pow(spec,31.);
 }else if(kind==13.||kind==14.){
  if(kind==14.&&local.y<-.153)discard;
  float t=atan(local.y,local.x);
  c*=.75+.11*sin(length(local.xy)*139.)+.069*cos(t*92.)+.21*N.z;
 }else if(kind==10.){
  // Thin wet film with a broken outline and a cool glint.
  float r=length(local.xy);
  alpha*=1.-smoothstep(.65,1.,r+.13*sin(atan(local.x,local.y)*7.));
  c+=.84*pow(spec,13.)+.11*line(r-.72,.052);
 }
 if((kind>0.&&kind<5.)||kind>=11.)c*=vec3(.51,.58,.70)+vec3(.69,.64,.55)*max(0.,dot(N,L));
 result=vec4(c,alpha);
 marker=vec4(0.);
}`
const {sin,cos,PI,hypot,sqrt}=Math,tau=PI*2
function geometry(shape){
 const v=[]
 const put=(p,n)=>v.push(...p,...n)
 const tri=(a,b,c,n)=>{put(a,n||a);put(b,n||b);put(c,n||c)}
 const quad=(a,b,c,d,n)=>{tri(a,b,c,n);tri(a,c,d,n)}
 if(shape==='fan'){
  tri([0,0,0],[1,0,0],[0,1,0],[0,0,1])
 }else if(shape==='box'){
  for(let i=0;i<3;i++)for(const s of [-1,1]){
   const face=(x,y)=>{const p=[0,0,0];p[i]=s;p[(i+1)%3]=x;p[(i+2)%3]=y;return p}
   quad(face(-1,-1),face(1,-1),face(1,1),face(-1,1),face(0,0))
  }
 }else{
  const m=shape==='ball'?18:shape==='drop'?7:24
  for(let j=0;j<m;j++){
   const a=tau*j/m,b=tau*(j+1)/m
   if(shape==='tube'){
    const pt=(t,z)=>[cos(t),sin(t),z]
    for(const [angle,z] of [[a,-1],[b,-1],[b,1],[a,-1],[b,1],[a,1]])put(pt(angle,z),pt(angle,0))
    for(const z of [-1,1])tri([0,0,z],pt(a,z),pt(b,z),[0,0,z])
   }else{
    const n=shape==='drop'?4:12
    const p=(t,h)=>[cos(t)*cos(h),sin(t)*cos(h),sin(h)]
    for(let k=0;k<n;k++){
     const h=PI*(k/n-.5),i=PI*((k+1)/n-.5)
     quad(p(a,h),p(b,h),p(b,i),p(a,i))
    }
   }
  }
 }
 return new Float32Array(v)
}
const scaled=(p,r)=>[p[0]*r,p[1]*r,p[2]*r]
export function meshes(g){
 const {p,u}=shader(g,vertex,fragment)
 const primitives={}
 for(const shape of ['box','ball','tube','drop','fan']){
  const v=geometry(shape),vao=g.createVertexArray()
  g.bindVertexArray(vao)
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,v,g.STATIC_DRAW)
  for(let j=0;j<2;j++){
   g.enableVertexAttribArray(j);g.vertexAttribPointer(j,3,g.FLOAT,false,24,j*12)
  }
  primitives[shape]={vao,n:v.length/6}
 }
 g.bindVertexArray(null)
 g.useProgram(p)

 function batch(){
  const groups=Object.entries(primitives).map(([shape,{vao,n}])=>({shape,vao,n,buffer:g.createBuffer(),list:[]}))
  const map=Object.fromEntries(groups.map(b=>[b.shape,b.list]))
  let cached=false
  function add(shape,origin,X,Y,Z,c,k){
   map[shape].push(...X,...Y,...Z,...origin,c[0],c[1],c[2],c[3]??1,k)
  }
  function axis(shape,x,y,z,w,h,d,c,k=2,a=0){
   add(shape,[x,y,z],[cos(a)*w,-sin(a)*w,0],[sin(a)*h,cos(a)*h,0],[0,0,d],c,k)
  }
  function rod(a,b,r,c,k=2){
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],l=hypot(x,y,z),h=hypot(x,y)
   if(l<.0001)return
   const dx=h>0?x/h:1,dy=h>0?y/h:0
   add('tube',[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],
    [-dy*r,dx*r,0],[-dx*z*r/l,-dy*z*r/l,h*r/l],[x*.5,y*.5,z*.5],c,k)
  }
  return {add,rod,
   box:(x,y,z,w,h,d,c,k,a)=>axis('box',x,y,z,w/2,h/2,d/2,c,k,a),
   ball:(x,y,z,w,h,d,c,k,a)=>axis('ball',x,y,z,w,h,d,c,k,a),
   drop:(x,y,z,r,c,k=0)=>axis('drop',x,y,z,r,r,r,c,k),
   tube:(x,y,z,r,h,c,k)=>axis('tube',x,y,z,r,r,h/2,c,k),
   ring(x,y,z,r,w,c,k=0,n=32){
    const pt=j=>[x+cos(j*tau/n)*r,y+sin(j*tau/n)*r,z]
    for(let j=0;j<n;j++)rod(pt(j),pt(j+1),w,c,k)
   },
   clear(){for(const b of groups)b.list.length=0;cached=false},
   draw(s,t,blend=false,fixture=false){
    g.useProgram(p)
    g.uniformMatrix4fv(u.vp,false,s.VP);g.uniform3fv(u.eye,s.eye)
    g.uniform1f(u.tick,t);g.uniform1i(u.fixture,Number(fixture))
    g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.disable(g.CULL_FACE);g.depthMask(!blend)
    if(blend){
     g.enable(g.BLEND);g.blendEquation(g.FUNC_ADD)
     g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA)
    }else g.disable(g.BLEND)
    for(const {list,buffer,vao,n} of groups){
     if(!list.length)continue
     g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,buffer)
     if(!cached)g.bufferData(g.ARRAY_BUFFER,new Float32Array(list),g.DYNAMIC_DRAW)
     for(let j=0;j<6;j++){
      g.enableVertexAttribArray(j+2)
      g.vertexAttribPointer(j+2,j===4?4:j===5?1:3,g.FLOAT,false,68,j===5?64:12*j)
      g.vertexAttribDivisor(j+2,1)
     }
     g.drawArraysInstanced(g.TRIANGLES,0,n,list.length/17)
    }
    cached=true;g.bindVertexArray(null);g.depthMask(true);g.disable(g.BLEND)
   }
  }
 }
 return batch
}
export const paint={gold:[1.04,.5,.118],ink:[.061,.045,.092],rose:[.55,.044,.037],wood:[.21,.069,.053],
 ivory:[.94,.92,1],warm:[3.55,1.14,.29],aqua:[.066,1.74,2.72],red:[3.92,.088,.13]}
