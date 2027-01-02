// One depth-tested instanced draw, separate from the reflection pass.
// Fins flex in fish-local space. Light comes from the material, not lamps.
import {shader} from '../pilot.js'
import {species} from './catalog.js'
import {limit} from './sky-school.js'
import {skyVertices} from './sky-forms.js'

// The same batch holds all silhouettes. Separate colour and alpha let the
// body stay legible against a bright torii while light crosses the fins.
const vertex=`
layout(location=0) in vec3 xyz;
layout(location=1) in float layer;
layout(location=2) in vec4 anchor;
layout(location=3) in vec4 heading;
layout(location=4) in vec4 pigment;
uniform mat4 vp;
uniform vec3 eye;
uniform float time;
out vec4 paint;
out vec3 local;
flat out float panel;
void main(){
 float form=floor(layer*.1),type=max(0.,-heading.w);
 if(abs(type-form)>.1){
   gl_Position=vec4(0.,0.,2.,1.);
   return;
 }
 float material=layer-form*10.;
 float yaw=heading.x,tilt=heading.y,phase=heading.z;
 float wave=time*5.+phase;
 vec3 v=xyz;
 if(type>1.5){
   float bell=sin(time*2.85+phase);
   v.xy*=1.+.11*bell;
   float sway=smoothstep(.01,.46,-v.z);
   v.xy+=sway*vec2(.084*sin(wave*.6+v.z*7.+v.y*8.),.066*cos(wave*.6+v.z*7.+v.x*9.));
   v.z+=.041*bell;
   tilt*=.24;
 }else if(type>.5){
   float bend=smoothstep(.08,.64,-v.x);
   v.z+=.116*bend*sin(wave*.58+v.x*4.)+.04*abs(v.y)*sin(wave*.69);
   v.y+=.028*bend*cos(wave*.57);
   v.z+=.05*smoothstep(.164,.26,abs(v.y))*sin(wave*.72);
 }else{
   v.yz*=vec2(.82+.18*heading.w,heading.w);
   float bend=smoothstep(.08,.74,-v.x);
   v.y+=.169*bend*sin(wave+v.x*4.);
   v.z+=.026*bend*cos(.5*wave+v.x*4.);
   if(heading.w<.55){v.x*=1.29;v.y+=.045*sin(wave+v.x*7.);}
   if(heading.w>1.12&&heading.w<1.22)v.z*=1.+.4*bend;
 }
 vec3 forward=vec3(sin(yaw),cos(yaw),0.);
 vec3 side=vec3(cos(yaw),-sin(yaw),0.);
 vec3 up=vec3(0.,0.,1.);
 vec3 axis=forward*cos(tilt)+up*sin(tilt);
 vec3 dorsal=up*cos(tilt)-forward*sin(tilt);
 vec3 pos=anchor.xyz+(axis*v.x+side*v.y+dorsal*v.z)*anchor.w;
 gl_Position=vp*vec4(pos,1.);
 local=xyz;
 panel=layer;
 vec3 c=pow(pigment.rgb,vec3(2.1));
 float alpha=.82,top=xyz.z+.12;
 vec3 rim=vec3(1.85,1.4,.75);
 vec3 color=c*(.52+1.4*top)+vec3(.07,.085,.125);
 if(material<.5){
   if(type>1.5){
     color=mix(c*.54,vec3(1.3,1.42,1.56),smoothstep(.08,.28,xyz.z));
     alpha=.61;
   }else if(type>.5){
     color=mix(vec3(.046,.165,.42),vec3(.14,.72,1.09),smoothstep(.0,.18,xyz.z));
     alpha=.91;
   }else color=mix(color,vec3(1.32,1.39,1.54),smoothstep(.018,.139,-xyz.z)*.72);
 }else if(material<1.5){
   color=.27*rim+1.32*c;alpha=.52;
 }else if(material<2.5){
   color=type>1.5?rim:.4*rim+1.75*c;alpha=.76;
 }else if(material>4.5){
   color=mix(vec3(.39,.77,.99),vec3(1.43,1.51,1.46),smoothstep(.13,.29,abs(v.y)));
   alpha=.96;
 }else if(material<3.5){
   color=vec3(.026,.015,.048);alpha=1.;
 }else{
   color=vec3(2.2,2.05,1.64);alpha=.95;
 }
 float facing=dot(eye-anchor.xyz,side)*sign(xyz.y);
 if(material>4.5)alpha*=smoothstep(-.26,.06,facing);
 else if(material>2.5&&facing<-.044)alpha=0.;
 paint=vec4(color,alpha*pigment.a);
}`
const fragment=`
in vec4 paint;
in vec3 local;
flat in float panel;
layout(location=0) out vec4 color;
float sparkle(vec2 d,float radius){
 d=abs(d/radius);
 return 1.-smoothstep(.88,1.14,sqrt(d.x*.93)+sqrt(d.y));
}
void main(){
 color=paint;
 if(panel<.5){
   color.rgb+=vec3(1.65,1.34,.7)*sparkle(local.xz+vec2(.01,-.008),.105);
   color.rgb+=vec3(.52,.48,.31)*smoothstep(.119,.162,local.z);
 }else if(panel==10.){
   // The reverse side of the glass hull must not draw a second moon.
   if(!gl_FrontFacing)discard;
   vec2 u=local.xz;
   float edge=u.y+.056+.019*cos(u.x*9.);
   color.rgb=mix(color.rgb,vec3(.99,1.23,1.37),1.-smoothstep(-.01,.008,edge));
   color.rgb+=vec3(.89,.73,.36)*(1.-smoothstep(.002,.006,abs(edge)));
   vec2 e=u-vec2(.269,-.012);
   float iris=length(e);
   color.rgb=mix(color.rgb,vec3(.018,.004,.04),1.-smoothstep(.021,.024,iris));
   color.rgb+=vec3(1.7,1.9,2.)*(1.-smoothstep(.005,.008,length(e-vec2(.006,.009))));
   vec2 moon=u-vec2(.09,.064);
   float arc=1.-smoothstep(.048,.053,length(moon));
   arc*=smoothstep(.043,.049,length(moon-vec2(.02,.016)));
   float stars=sparkle(u-vec2(.114,.065),.022)+sparkle(u-vec2(-.068,.035),.06)+
     sparkle(u-vec2(-.189,.015),.024)+sparkle(u-vec2(.211,.111),.035);
   color.rgb+=vec3(1.88,1.38,.56)*(arc+stars);
 }else if(panel==20.){
   vec2 u=local.xz;
   color.rgb+=vec3(1.68,1.23,.56)*sparkle(u-vec2(.014,.108),.086);
   color.rgb+=vec3(.6,.7,.81)*smoothstep(.93,1.,cos(atan(local.y,local.x)*8.));
 }
}`
const height={slim:.78,puff:1.38,eel:.48,jelly:-2,fan:1.17,whale:-1}
export function skyFishRenderer(g){
 const {p,u}=shader(g,vertex,fragment)
 const vertices=skyVertices(),vao=g.createVertexArray()
 const geometryBuffer=g.createBuffer(),instanceBuffer=g.createBuffer()
 const values=new Float32Array(limit*12)
 g.bindVertexArray(vao)
 g.bindBuffer(g.ARRAY_BUFFER,geometryBuffer)
 g.bufferData(g.ARRAY_BUFFER,vertices,g.STATIC_DRAW)
 function attr(id,size,stride,start,divisor=0){
   g.enableVertexAttribArray(id)
   g.vertexAttribPointer(id,size,g.FLOAT,false,stride*4,start*4)
   g.vertexAttribDivisor(id,divisor)
 }
 attr(0,3,4,0);attr(1,1,4,3)
 g.bindBuffer(g.ARRAY_BUFFER,instanceBuffer)
 g.bufferData(g.ARRAY_BUFFER,values.byteLength,g.DYNAMIC_DRAW)
 for(let i=0;i<3;i++)attr(2+i,4,12,i*4,1)
 g.bindVertexArray(null)
 return (s,shoal)=>{
   const count=Math.min(limit,shoal.fish.length)
   if(!count)return
   for(let i=0;i<count;i++){
     const q=shoal.fish[i],j=i*12
     values.set(q.p,j);values[j+3]=q.length
     values[j+4]=q.angle;values[j+5]=q.pitch;values[j+6]=q.phase
     values[j+7]=height[species[q.kind].shape]||1
     values.set(q.pigment,j+8);values[j+11]=q.alpha
   }
   g.useProgram(p);g.bindVertexArray(vao)
   g.bindBuffer(g.ARRAY_BUFFER,instanceBuffer)
   g.bufferSubData(g.ARRAY_BUFFER,0,values,0,count*12)
   g.uniformMatrix4fv(u.vp,false,s.VP);g.uniform1f(u.time,shoal.time);g.uniform3fv(u.eye,s.eye)
   g.depthMask(false);g.enable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.enable(g.BLEND)
   g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)
   g.drawArraysInstanced(g.TRIANGLES,0,vertices.length/4,count)
   g.disable(g.BLEND);g.depthMask(true);g.bindVertexArray(null)
 }
}
