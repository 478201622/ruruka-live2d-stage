import {shader} from '../pilot.js'
import {prizeDraw} from '../prize-mesh.js'
import {builder,metal,luminous,gold,rose,pink,ivory} from './shapes.js'
import {hairParts} from './hair.js'
import {heldParts} from './held.js'
import {treat} from './treats.js'
import {servings} from './poses.js'

const vertex=`
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 paint;
uniform mat4 vp,model;
out vec3 P,N,C;
flat out int mat;
void main(){
  P=(model*vec4(position*.00192,1.)).xyz;
  N=mat3(model)*normal;
  C=paint.rgb;
  mat=int(paint.a);
  gl_Position=vp*vec4(P,1.);
}`
const fragment=`
in vec3 P,N,C;
flat in int mat;
uniform vec3 eye,accent;
uniform float opacity;
layout(location=0) out vec4 color;
layout(location=1) out vec4 mark;
void main(){
  vec3 v=normalize(eye-P),n=normalize(N);
  if(dot(n,v)<0.)n=-n;
  vec3 l=normalize(v*.73+vec3(.51,-.29,.75));
  float facing=clamp(dot(n,v),0.,1.);
  float shade=smoothstep(.08,.22,dot(n,l));
  float rim=pow(1.-facing,3.);
  float sp=max(0.,dot(n,normalize(v+l)));
  bool polished=mat==2||mat==4;
  vec3 field=mat==1&&accent.x>0.?mix(C,accent,.88):C;
  vec3 c=field*(.73+.235*shade+.075*max(0.,dot(l,n)));
  if(mat==3)c=field*2.3;
  else{
    c+=vec3(1.,.92,.79)*pow(sp,mat==1?55.:72.)*(mat==1?.88:polished?.47:.028);
    c+=vec3(.72,.88,1.)*rim*(mat==1?.45:polished?.25:.042);
  }
  float a=mat==4?.38+.31*rim:mat==5?.49:1.;
  color=vec4(c,opacity*a);
  mark=vec4(0.,1.,0.,opacity*a);
}`
const accents={sakura:[1,.166,.344],moon:[.49,.87,1.],dusk:[1,.314,.076]}
const none=[0,0,0]
const ornaments={
 ...hairParts,...heldParts,
 footfall(m){
   m.flower([0,0,0],32,ivory,pink,.41)
   m.flower([-18,-23,.35],12,pink,rose,-.16)
   for(const [x,y,r] of [[25,-24,7],[-28,18,9],[21,26,8]]){
     m.egg([x,y,1],[r*.48,r,1.2],pink,0,8,4,x*.28)
   }
 },
 mote(m){
   m.egg([0,0,0],[2.2,3.6,2],gold,luminous)
   for(const s of [-1,1])m.egg([s*2.4,1.5,0],[1.7,3.2,.85],ivory,metal,8,4,-s*.69)
 },
 tone(m){
   m.egg([-3,-6,0],[5.2,3.6,2.4],gold,luminous,12,6,.4)
   m.rod([1,-5,0],[1,11,0],1.24,gold,metal)
   m.line([[1,11,0],[5,8,0],[7,4,0],[7,2,0]],1.45,ivory,luminous)
 }
}
export function meshFor(id){
 const m=builder()
 if(Object.hasOwn(ornaments,id))ornaments[id](m)
 else{
   const item=id.slice(0,-2)
   if(!Object.hasOwn(servings,item)||!/[012]$/.test(id))throw Error('Unknown item '+id)
   treat(m,item,+id.at(-1))
 }
 return m.build()
}
export function accessoryDraw(g){
 const meshes=new Map()
 let prizes=null,program
 function create(id){
   const {vertices,solid,alpha}=meshFor(id)
   const vao=g.createVertexArray()
   g.bindVertexArray(vao)
   g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
   g.bufferData(g.ARRAY_BUFFER,vertices,g.STATIC_DRAW)
   for(const [j,n,k] of [[0,3,0],[1,3,3],[2,4,6]]){
     g.enableVertexAttribArray(j)
     g.vertexAttribPointer(j,n,g.FLOAT,false,40,k*4)
   }
   g.bindVertexArray(null)
   const region={vao,solid,alpha}
   meshes.set(id,region)
   return region
 }
 return (s,id,model,dye,opacity=1)=>{
   if(!id||!model||opacity<=.01)return
   const tint=accents[dye]||none
   if(id.startsWith('fox_mask_')||id==='festival_fan')
     return (prizes??=prizeDraw(g))(s,id,model,tint)
   const {p,u}=program??=shader(g,vertex,fragment)
   const {vao,solid,alpha}=meshes.get(id)||create(id)
   g.useProgram(p);g.bindVertexArray(vao)
   g.uniformMatrix4fv(u.vp,false,s.VP)
   g.uniformMatrix4fv(u.model,false,model)
   g.uniform3fv(u.eye,s.eye);g.uniform3fv(u.accent,tint)
   g.uniform1f(u.opacity,opacity)
   g.enable(g.DEPTH_TEST);g.disable(g.CULL_FACE)
   if(opacity>=1&&solid){
     g.depthMask(true);g.disable(g.BLEND)
     g.drawArrays(g.TRIANGLES,0,solid)
   }
   if(alpha||opacity<1){
     g.depthMask(false);g.enable(g.BLEND);g.blendEquation(g.FUNC_ADD)
     g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)
     if(opacity<1&&solid)g.drawArrays(g.TRIANGLES,0,solid)
     if(alpha)g.drawArrays(g.TRIANGLES,solid,alpha)
     g.depthMask(true);g.disable(g.BLEND)
   }
   g.bindVertexArray(null)
 }
}
