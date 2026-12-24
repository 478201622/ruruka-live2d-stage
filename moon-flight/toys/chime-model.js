// Metres. Local X is across the lane, Y up and Z back toward the pilot.
// The three parts pivot independently, so the bell swings from its knot and
// the paper strip catches up after the glass. There is no separate canvas.
import {shader} from '../pilot.js'
import {builder,glass,metal,gloss,luminous,ivory,rose,gold,navy} from '../trinkets/shapes.js'
import {add,sub,unit} from '../sim.js'
import {TAU} from '../ornaments.js'

const {sin,cos}=Math
const cord=0xb84549,blue=0x6bc7d5
// One continuous band avoids gaps in the tight turns at the bow.
function knot(m,points,r){
 const n=points.length
 let prev
 for(let j=0;j<=n;j++){
   const p=points[j%n],d=unit(sub(points[(j+1)%n],points[(j+n-1)%n]))
   const row=[]
   for(let i=0;i<=8;i++){
     const a=TAU*i/8
     const N=[d[1]*cos(a),-d[0]*cos(a),sin(a)]
     const v=add(p,N,r)
     row.push([v,N])
     if(i&&j){
       const [a,A]=prev[i-1],[b,B]=prev[i],[c,C]=row[i-1]
       m.tri(a,b,v,cord,0,A,B,N);m.tri(v,c,a,cord,0,N,C,A)
     }
   }
   prev=row
 }
}
function hoop(m){
 const {ring,rod,egg,star}=m
 for(const [r,w,c] of [[1.575,.012,gold],[1.51,.019,ivory]]){
   ring([0,0,0],[r,0,0],[0,r,0],w,c,metal,80)
 }
 // The tassels and knots sit outside the scoring aperture.
 for(const side of [-1,1]){
   const x=1.545*side
   for(let i=0;i<3;i++){
     const k=(i-1)*.092
     egg([x,k,0],[.064,.039,.069],i===1?cord:gold,metal,10,5)
   }
   star([x,0,.071],.131,ivory,luminous,4)
   star([x,0,-.071],.131,ivory,luminous,4)
   const end=1.689*side
   rod([x,0,0],[end,-.21,0],.016,gold,metal)
   rod([end,-.21,0],[end,-.33,0],.014,gold,metal)
   egg([end,-.33,0],.047,rose,gloss,8,5)
   rod([end,-.39,0],[end,-.60,0],.021,cord,0,.047,8)
   for(let i=1;i<=7;i++){
     const a=i*TAU/16
     const p=[side*1.539*sin(a),1.539*cos(a),0]
     if(i!==4)egg(p,.042,i%2?gold:ivory,metal,8,4)
   }
 }
}
function shell(m){
 const {quad,line,rod,ring,star,egg}=m
 // Open, rolled glass lip and a gilded sounder visible through the dome.
 const profile=[[.043,.44],[.178,.422],[.286,.365],[.386,.254],[.449,.14],
   [.478,.02],[.469,-.116],[.44,-.224],[.39,-.334],[.405,-.355]]
 const lathe=(a,[r,y])=>[r*cos(a),y,r*sin(a)]
 for(let i=0;i<32;i++){
   const a=i*TAU/32,b=(i+1)*TAU/32
   for(let j=1;j<profile.length;j++){
     const p=profile[j-1],q=profile[j]
     quad(lathe(a,p),lathe(b,p),lathe(b,q),lathe(a,q),blue,glass)
   }
 }
 for(const [r,y,w,col] of [[.400,-.35,.021,gold],[.42,-.282,.017,ivory],
     [.23,.4,.018,gold],[.173,.43,.031,navy]]){
   ring([0,y,0],[r,0,0],[0,0,r],w,col,metal,32)
 }
 // Enamel waves curl around the glass, visible even on an edge-on approach.
 for(let i=0;i<12;i++){
   const row=[]
   for(let k=0;k<=8;k++){
     const a=(i+k/8)*TAU/12,h=-.252+.075*sin(k*Math.PI/8)
     const r=.443+.035*sin(k*Math.PI/8)
     row.push([cos(a)*r,h,sin(a)*r])
   }
   line(row,.012,ivory,luminous,5)
 }
 for(const side of [-1,1]){
   const z=side*.473
   star([0,.087,z],.142,gold,metal,4,-.09)
   star([0,.087,z+side*.014],.089,ivory,luminous,4,-.09)
   for(const k of [-1,1]){
     egg([.212*k,.088,side*.431],.027,ivory,luminous,8,4)
     star([.304*k,.161,side*.331],.056,ivory,metal,4)
     const stroke=[]
     for(let j=0;j<8;j++){
       const a=(j-2)*.085
       stroke.push([k*(.354-.2*sin(a)),.038+.367*sin(a),side*(.342+.053*sin(a))])
     }
     line(stroke,.016,ivory,luminous,4)
   }
 }
 // Bowed vermilion cord above the cap.
 rod([0,.39,0],[0,.485,0],.162,gold,metal,.093,18)
 knot(m,Array.from({length:32},(_,i)=>[.127*cos(i*TAU/32),.647+.163*sin(i*TAU/32),0]),.025)
 egg([0,.49,0],.081,gold,metal)
 for(const sign of [-1,1]){
   const bow=[]
   for(let i=0;i<26;i++){
     const a=TAU*i/26
     bow.push([sign*.157*(1-cos(a)),.481+.066*sin(a)+.028*(1-cos(a)),0])
   }
   knot(m,bow,.028)
 }
 rod([0,.41,0],[0,-.39,0],.021,cord)
 egg([0,-.235,0],[.145,.14,.145],gold,metal,14,8)
 egg([0,-.396,0],[.057,.068,.057],cord,gloss)
}
function tag(m){
 const {quad,rod,star,line,egg}=m
 rod([0,0,0],[0,-.14,.022],.014,gold,metal)
 let left,right
 for(let i=0;i<=9;i++){
   const t=i/9,y=-.102-.591*t,z=.069*sin(4*t)+.032*t
   const a=[-.126,y,z],b=[.126,y,z]
   if(i){
     quad(left,a,b,right,i===1||i===9?navy:ivory)
     rod(left,a,.009,gold,metal);rod(right,b,.009,gold,metal)
   }
   left=a;right=b
 }
 for(const s of [-1,1]){
   star([0,-.317,.078+.019*s],.105,rose,gloss,5,.15)
   line([[-.103,-.512,.046+.019*s],[0,-.559,.027+.019*s],[.103,-.512,.046+.019*s]],.012,navy)
   egg([0,-.14,.015+.018*s],.026,gold,metal,9,4)
 }
}
function note(m){
 m.egg([-.047,-.052,0],[.06,.041,.034],gold,luminous,10,5,.31)
 m.rod([.004,-.043,0],[.004,.134,0],.012,ivory,luminous)
 m.line([[0,.134,0],[.046,.107,0],[.075,.077,0],[.077,.046,0]],.017,gold,luminous)
}

export function chimeMeshes(){
 const result={}
 for(const [id,make] of Object.entries({hoop,shell,tag,note})){
   const m=builder()
   make(m)
   result[id]=m.build()
 }
 return result
}
const vertex=`
layout(location=0) in vec3 p;
layout(location=1) in vec3 n;
layout(location=2) in vec4 paint;
uniform mat4 vp,model;
out vec3 pos,N,base;
flat out int kind;
void main(){
  pos=(model*vec4(p,1.)).xyz;
  N=mat3(model)*n;
  base=paint.rgb;
  kind=int(paint.a);
  gl_Position=vp*vec4(pos,1.);
}`
const fragment=`
in vec3 pos,N,base;
flat in int kind;
uniform vec3 eye,ink;
uniform float gain;
layout(location=0) out vec4 color;
void main(){
  vec3 v=normalize(eye-pos),n=normalize(N);
  if(dot(n,v)<0.)n=-n;
  float rim=pow(1.-clamp(dot(v,n),0.,1.),2.);
  vec3 l=normalize(.65*v+vec3(.42,.26,.87));
  float shine=max(0.,dot(n,normalize(l+v)));
  vec3 c=base*(.67+.56*max(0.,dot(n,l)));
  float a=1.;
  if(kind==1)c+=vec3(1.,.91,.68)*(rim*.38+1.42*pow(shine,41.));
  if(kind==2)c=ink*(.74+.45*max(0.,dot(l,n)))+.68*vec3(pow(shine,38.));
  if(kind==3)c=base*1.82;
  if(kind==4){
    float highlight=pow(shine,92.);
    c=ink*(.82+.48*rim)+vec3(.77,.92,1.)*(.51*rim+highlight);
    a=.38+.42*rim+.19*highlight;
  }
  color=vec4(c*gain,a);
}`
export function chimePainter(g){
 const {p,u}=shader(g,vertex,fragment),meshes=chimeMeshes()
 const chunks=Object.values(meshes)
 const data=new Float32Array(chunks.reduce((n,q)=>n+q.vertices.length,0))
 let cursor=0
 for(const q of chunks){
   q.start=cursor/10
   data.set(q.vertices,cursor)
   cursor+=q.vertices.length
   delete q.vertices
 }
 const vao=g.createVertexArray()
 g.bindVertexArray(vao)
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
 g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW)
 for(const [j,n,k] of [[0,3,0],[1,3,3],[2,4,6]]){
   g.enableVertexAttribArray(j)
   g.vertexAttribPointer(j,n,g.FLOAT,false,40,k*4)
 }
 g.bindVertexArray(null)
 return (s,parts)=>{
   if(!parts.length)return
   g.useProgram(p);g.bindVertexArray(vao)
   g.uniformMatrix4fv(u.vp,false,s.VP);g.uniform3fv(u.eye,s.eye)
   g.enable(g.DEPTH_TEST);g.disable(g.CULL_FACE)
   for(const glass of [false,true]){
     if(glass){
       g.enable(g.BLEND);g.blendEquation(g.FUNC_ADD)
       g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)
     }else g.disable(g.BLEND)
     g.depthMask(!glass)
     for(const [id,model,tint,level] of parts){
       const {start,solid,alpha}=meshes[id]
       if(glass&&!alpha)continue
       g.uniform3fv(u.ink,tint);g.uniform1f(u.gain,level)
       g.uniformMatrix4fv(u.model,false,model)
       g.drawArrays(g.TRIANGLES,glass?start+solid:start,glass?alpha:solid)
     }
   }
   g.bindVertexArray(null);g.depthMask(true);g.disable(g.BLEND)
 }
}
