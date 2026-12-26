// A shallow, tapered cradle under the suspended pose. Model units are
// metres in the same hip frame as the folded skirt and paper glider.
import {shader} from '../pilot.js'
import {smooth} from '../sim.js'

export function moonMesh(){
 const vertices=[]
 function triangle(a,b,c){vertices.push(...a,...b,...c)}
 function strip(a,b,c,d){triangle(a,b,c);triangle(c,d,a)}
 // Each pair is a height on the curved fascia, then the bevel depth.
 const profile=[[0,0],[.03,.76],[.095,.97],[.17,1],[.81,1],[.91,.98],[1,.77]]
 function rim(t,f,d){
   const r=Math.abs(t),lip=.765+.5*r**3.85
   const depth=.13*(1-r**3)
   return [.93*t,lip-.185*(1-r*r)*(1-f),-.026+d*depth,t,f,Math.abs(d),0]
 }
 const n=80
 for(let i=0;i<n;i++){
   const t=i*2/n-1,u=(i+1)*2/n-1
   for(const side of [-1,1]){
     let [a,b]=[rim(t,0,0),rim(u,0,0)]
     for(const [f,d] of profile.slice(1)){
       const c=rim(u,f,d*side),e=rim(t,f,d*side)
       strip(a,b,c,e)
       a=e;b=c
     }
   }
   strip(rim(t,1,-.77),rim(u,1,-.77),rim(u,1,.77),rim(t,1,.77))
 }
 // Two short drops stitched into the tips. Facet shading also reads
 // edge-on and in the water reflection.
 for(const side of [-1,1]){
   const x=side*.78,y=.867,z=-.026
   function ring(h,r,bead){
     return Array.from({length:8},(_,i)=>{
       const a=i*Math.PI/4
       return [x+r*Math.cos(a),y+h,z+r*Math.sin(a),side,h,Math.cos(a+1),bead]
     })
   }
   function thread(u,v,bead){
     const A=ring(...u,bead),B=ring(...v,bead)
     for(let i=0;i<8;i++){
       const j=(i+1)%8
       strip(A[i],B[i],B[j],A[j])
     }
   }
   const length=side>0?.23:.16
   thread([.1,.004],[-length,.004],1)
   for(const h of [-.038,-length+.01]){
     thread([h+.028,0],[h,.016],1)
     thread([h,.016],[h-.028,0],1)
   }
   thread([-length,0],[-length-.077,.038],2)
   thread([-length-.077,.038],[-length-.107,0],2)
   thread([-length-.103,.01],[-length-.145,0],1)
 }
 return new Float32Array(vertices)
}
const vs=`
layout(location=0) in vec3 p;
layout(location=1) in vec4 detail;
uniform mat4 vp,model;
uniform float sit;
out vec4 value;
void main(){
 value=detail;
 vec3 q=p;
 q.x*=sit;
 q.y-=.184*(1.-sit);
 if(detail.w>.5)q.x+=.025*(1.-sit)*detail.y;
 q.z=q.z*sit-.164*(1.-sit);
 gl_Position=vp*model*vec4(q,1.);
}`
const fs=`
in vec4 value;
uniform float dark;
layout(location=0) out vec4 pigment;
layout(location=1) out vec4 mark;
void main(){
 float r=abs(value.x),v=value.y,bevel=value.z;
 vec3 foil=vec3(1.24,.735,.234),shine=vec3(1.39,1.11,.661);
 vec3 core=mix(vec3(1.08,.85,.47),vec3(.285,.199,.48),dark);
 vec3 crystal=mix(vec3(1.15,.194,.37),vec3(.69,.326,1.05),dark);
 vec3 c;
 if(value.w>.5){
   c=mix(value.w>1.5?crystal:foil,shine,.67*pow(max(0.,bevel),5.))*(.8+.29*bevel);
 }else{
   float glint=.5+.5*sin(value.x*13.+v*1.7);
   c=mix(foil*.61,shine,smoothstep(.014,.098,v))*(.82+.18*glint);
   c=mix(c,mix(core,shine,(.17+.28*glint)*v),smoothstep(.13,.18,v)*(1.-smoothstep(.73,.81,v)));
   c=mix(c,foil*.73,smoothstep(.79,.83,v)*(1.-smoothstep(.84,.9,v)));
   c=mix(c,foil,.65*smoothstep(.91,.99,v));
   c=mix(c,shine,.83*(1.-smoothstep(.0,.033,abs(v-.27))));
   vec2 q=vec2((r-.644)*.93,(v-.486)*.108);
   float d=abs(q.x)+.79*abs(q.y);
   c=mix(c,shine,1.-smoothstep(.021,.025,d));
   c=mix(c,crystal,1.-smoothstep(.013,.017,d));
   c*=.74+.26*smoothstep(0.,.38,r);
 }
 pigment=vec4(c,1.);
 mark=vec4(0.,1.,0.,1.);
}`

export function moonSeat(g){
 const {p,u}=shader(g,vs,fs),mesh=moonMesh()
 const vao=g.createVertexArray()
 g.bindVertexArray(vao)
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
 g.bufferData(g.ARRAY_BUFFER,mesh,g.STATIC_DRAW)
 for(const i of [0,1]){
   g.enableVertexAttribArray(i)
   g.vertexAttribPointer(i,i?4:3,g.FLOAT,false,28,12*i)
 }
 g.bindVertexArray(null)
 return (view,model,weight,dark)=>{
   const amount=smooth((weight-.09)/.82)
   if(!amount)return
   g.enable(g.DEPTH_TEST);g.depthMask(true);g.disable(g.BLEND);g.disable(g.CULL_FACE)
   g.useProgram(p);g.bindVertexArray(vao)
   g.uniform1f(u.sit,amount)
   g.uniform1f(u.dark,Number(dark))
   g.uniformMatrix4fv(u.vp,false,view.VP)
   g.uniformMatrix4fv(u.model,false,model)
   g.drawArrays(g.TRIANGLES,0,mesh.length/7)
   g.bindVertexArray(null)
 }
}
