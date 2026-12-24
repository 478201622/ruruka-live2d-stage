import {add,sub,unit} from './sim.js'
import {cross,times,TAU} from './ornaments.js'
import {shader} from './pilot.js'
import {prizePaint} from './prize-paint.js'

const {sin,cos,exp,abs}=Math
const paint=0,cord=1,gold=2,azure=3,silver=4,lacquer=5,wood=6

// Front, rim, back and small fittings share one buffer and one draw per item.
export function prizeMesh(){
 const data=[],parts={}
 const count=()=>data.length/9
 const vertex=(p,n,kind,u=0,v=0)=>[...p,...n,kind,u/1024,v/1024]
 const quad=(a,b,c,d)=>data.push(...a,...b,...c,...c,...d,...a)
 function strip(n,row){
   let a=row(0)
   for(let i=1;i<=n;i++){
     const b=row(i/n)
     for(let j=1;j<a.length;j++)quad(a[j-1],a[j],b[j],b[j-1])
     a=b
   }
 }
 function rod(a,b,r,kind,end=r){
   const z=unit(sub(b,a)),x=unit(cross(z,abs(z[2])>.9?[0,1,0]:[0,0,1])),y=cross(z,x)
   strip(8,u=>{
     const n=add(times(x,cos(u*TAU)),y,sin(u*TAU))
     return [vertex(add(a,n,r),n,kind),vertex(add(b,n,end),n,kind)]
   })
 }
 function bead(p,r,kind){
   strip(12,u=>Array.from({length:7},(_,i)=>{
     const a=i*TAU/12,n=[cos(u*TAU)*sin(a),cos(a),sin(u*TAU)*sin(a)]
     return vertex(add(p,n,r),n,kind)
   }))
 }
 function mask(blue){
   const start=count(),rim=blue?silver:gold,binding=blue?azure:cord
   // A pair of raised ears and a rolled lower edge. The blue shell ends
   // at the nose bridge. The white one has a longer, rounded muzzle.
   const edge=[[0,24],[6,23.5],[11,22],[16,28],[23,39],[27,43],[29,44],[30,42],
     [30.5,36],[30.75,26],[31,18],[32,12],[33,6]]
   const profile=[]
   for(let i=1;i<edge.length;i++){
     const [x,h]=edge[i-1],[end,top]=edge[i]
     const steps=Math.ceil(Math.max(abs(end-x),abs(top-h))/2)
     for(let j=0;j<steps;j++)profile.push([x+(end-x)*j/steps,h+(top-h)*j/steps])
   }
   profile.push(edge.at(-1))
   const upper=[],lower=[]
   let prev
   for(const [x,h] of [...profile.slice(1).reverse().map(([x,y])=>[-x,y]),...profile]){
     const u=abs(x)/33
     const low=blue?-17-4*sin(u*Math.PI)+23*u**8:-31+18*u*u+19*u**8
     const row=[]
     for(let j=0;j<=20;j++){
       const y=low+(h-low)*j/20
       const tip=blue?11:16
       const nose=(blue?5:9)*exp(-((x/10)**2+((y+tip)/10)**2))
       const z=11*(1-u*u)-(y/19)**2+nose
       const n=unit([x*(22/1089+nose/50),2*y/361+(y+tip)*nose/50,1])
       const face=vertex([x,y,z],n,paint,(blue?768:256)+x*5.6,278-y*5.6)
       const back=vertex([x,y,z-3],times(n,-1),lacquer)
       row.push([face,back])
       if(!j)lower.push([x,y,z])
       if(j===20)upper.push([x,y,z])
     }
     if(prev)for(let j=1;j<row.length;j++)for(let k=0;k<2;k++)
       quad(prev[j-1][k],row[j-1][k],row[j][k],prev[j][k])
     prev=row
   }
   for(const points of [upper,lower])for(let j=1;j<points.length;j++){
     const p=points[j-1],q=points[j],n=unit(cross(sub(q,p),[0,0,1]))
     quad(vertex(p,n,binding),vertex(q,n,binding),vertex(add(q,[0,0,-3]),n,binding),vertex(add(p,[0,0,-3]),n,binding))
     rod(p,q,.78,rim)
   }
   // Padded pin on the back. The knot and its two silk tails hang clear
   // of the cheek on the outside edge of the tilted shell.
   rod([-4,0,9],[-4,0,-12],8,binding,6)
   bead([30,-1,2],4.1,rim);bead([30,-1,5],2.6,binding)
   rod([30,-3,3],[35,-13,4],1.3,binding)
   bead([35,-13,4],3.1,rim)
   for(const x of [40,45]){
     rod([35,-14,4],[x,-27,5],1.1,binding,2.1)
     rod([35,-14,4],[(x+35)*.5,-20.5,4.5],1.27,rim)
   }
   parts[blue?'fox_mask_blue':'fox_mask_red']={start,n:count()-start}
 }
 mask(false);mask(true)
 const start=count()
 // Mountain folds and valley folds alternate. A flat normal per panel
 // catches light independently, while the moon crosses the folds cleanly.
 const leaf=(i,r)=>[r*sin((i-12)*.084),14+r*cos((i-12)*.084),(i%2?-1:1)*r*.023]
 for(let i=0;i<24;i++){
   const a=leaf(i,59),b=leaf(i,130),d=leaf(i+1,59),e=leaf(i+1,130)
   const normal=unit(cross(sub(d,a),sub(b,a)))
   const paper=p=>vertex(p,normal,paint,512+p[0]*3.85,1076-p[1]*3.85)
   quad(paper(a),paper(b),paper(e),paper(d))
   if(i%2===0)rod([0,14,0],a,1.05,wood,1.2)
   if(i===0||i===23){
     const p=i===0?a:d,q=i===0?b:e
     rod([0,14,0],p,2.2,lacquer,1.7);rod(p,q,1.7,wood,1.5)
     bead(q,1.95,gold)
   }
 }
 rod([0,-26,0],[0,17,0],4.55,lacquer)
 for(const y of [-24,16])rod([0,y-2,0],[0,y+2,0],4.9,gold)
 bead([0,-25,0],4.6,gold)
 rod([0,-28,0],[-6,-41,0],1,cord)
 bead([-6,-41,0],3,gold);rod([-6,-43,0],[-10,-59,0],1.5,cord,3.6)
 parts.festival_fan={start,n:count()-start}
 return {vertices:new Float32Array(data),parts}
}

const vertex=`
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in float kind;
layout(location=3) in vec2 uv;
uniform mat4 vp,model;
out vec3 P,N;
out vec2 tc;
flat out int material;
void main(){
 P=(model*vec4(position*.00192,1.)).xyz;
 N=mat3(model)*normal;
 tc=uv;material=int(kind);
 gl_Position=vp*vec4(P,1.);
}`
const fragment=`
in vec3 P,N;
in vec2 tc;
flat in int material;
uniform sampler2D pigment;
uniform vec3 eye,accent;
uniform bool glaze;
layout(location=0) out vec4 color;
layout(location=1) out vec4 mark;
void main(){
 vec3 v=normalize(eye-P),n=normalize(N);
 if(dot(n,v)<0.)n=-n;
 vec3 light=normalize(v*.91+vec3(.53,-.21,.75));
 float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
 float shine=max(0.,dot(n,normalize(v+light)));
 vec3 base=texture(pigment,tc).rgb;
 if(material==1)base=vec3(.74,.012,.054);
 if(material==2)base=vec3(1.,.57,.108);
 if(material==3)base=vec3(.041,.12,.75);
 if(material==4)base=vec3(.76,.93,1.);
 if(material==5)base=vec3(.065,.016,.04);
 if(material==6)base=vec3(.66,.26,.076);
 bool metal=material==2||material==4;
 if(metal&&accent.r>0.)base=mix(base,accent,.86);
 vec3 rgb=base*(.62+.39*dot(light,n));
 rgb+=vec3(1.,.89,.74)*pow(shine,56.)*(metal?.70:glaze?.088:.024);
 rgb+=vec3(.7,.86,1.)*rim*(metal?.48:glaze?.22:.056);
 if(glaze&&tc.x>.5){
   float silver=pow(max(0.,dot(n,normalize(v+vec3(.36,.13,.52)))),32.);
   rgb+=vec3(.59,.82,1.)*silver*.19*smoothstep(.05,.48,base.b);
 }
 color=vec4(rgb,1.);mark=vec4(0.,1.,0.,1.);
}`

export function prizeDraw(g){
 const {p,u}=shader(g,vertex,fragment),{vertices,parts}=prizeMesh()
 const vao=g.createVertexArray(),ink=g.createTexture()
 g.bindVertexArray(vao)
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
 g.bufferData(g.ARRAY_BUFFER,vertices,g.STATIC_DRAW)
 for(const [i,n,k] of [[0,3,0],[1,3,3],[2,1,6],[3,2,7]]){
   g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,36,k*4)
 }
 g.bindVertexArray(null)
 g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,ink)
 g.texImage2D(g.TEXTURE_2D,0,g.SRGB8_ALPHA8,g.RGBA,g.UNSIGNED_BYTE,prizePaint())
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
 g.generateMipmap(g.TEXTURE_2D)
 return (s,id,model,accent=[0,0,0])=>{
   const {start,n}=parts[id]
   g.useProgram(p);g.bindVertexArray(vao)
   g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,ink)
   g.uniform1i(u.pigment,0);g.uniform1i(u.glaze,id!=='festival_fan')
   g.uniformMatrix4fv(u.vp,false,s.VP);g.uniformMatrix4fv(u.model,false,model)
   g.uniform3fv(u.eye,s.eye);g.uniform3fv(u.accent,accent)
   g.enable(g.DEPTH_TEST);g.depthMask(true);g.disable(g.BLEND);g.disable(g.CULL_FACE)
   g.drawArrays(g.TRIANGLES,start,n)
   g.bindVertexArray(null)
 }
}
