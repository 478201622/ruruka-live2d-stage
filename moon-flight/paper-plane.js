// A letter folded down the middle. The top facets meet at the same
// crease as the keel. The reverse and the fine ink border show in flight.
import {shader} from './pilot.js'

export function paperMesh(){
 const stream=[],nose=[0,0,1.67,0]
 for(const s of [-1,1]){
   const seam=[s*.015,0,-.704,0],under=[0,-.279,-.806,0]
   const root=[s*.4,0,-.724,0],wing=[s*1.292,.092,-1.085,.835]
   const tip=[s*1.438,.232,-1.142,.971]
   function facet(a,b,ink){
     const v=s===1?[nose,b,a]:[nose,a,b]
     for(let i=0;i<3;i++)stream.push(...v[i],+(i===0),+(i===1),+(i===2),ink)
   }
   facet(under,seam,0)
   facet(seam,root,1)
   facet(root,wing,2)
   facet(wing,tip,3)
 }
 return new Float32Array(stream)
}

// Only the paper beyond the crease rotates. The flat area under the
// soles retains its width as the two wings tuck in at the end of a flight.
export function paperPoint([x,y,z,d],open,flutter,sitting=0){
 const a=(1-open)*1.31+flutter
 const u=Math.cos(a),v=Math.sin(a),s=Math.sign(x)
 const r=d?d*u-y*v:0
 if(Math.abs(z)>.38)z=Math.sign(z)*(.38+(Math.abs(z)-.38)*(.12+.88*open))
 return [x+s*(r-d),d?(y*u+d*v)*(.46+.54*open)*(1-.82*sitting):y*(.23+.77*open),z]
}

const vs=`
layout(location=0) in vec3 p;
layout(location=1) in vec3 bary;
layout(location=2) in float sheet;
layout(location=3) in vec2 printAt;
uniform mat4 vp,model;
out vec3 edge;
out vec2 at;
flat out int panel;
void main(){
 edge=bary;panel=int(sheet);at=printAt;
 gl_Position=vp*model*vec4(p,1.);
}`
const fs=`
in vec3 edge;
in vec2 at;
flat in int panel;
uniform float sitting;
layout(location=0) out vec4 pigment;
layout(location=1) out vec4 mark;
float stroke(float d,float w){
 float a=max(fwidth(d)*.63,.0001);
 return 1.-smoothstep(w-a,w+a,abs(d));
}
float shape(float d){
 float a=max(fwidth(d)*.6,.0001);
 return 1.-smoothstep(-a,a,d);
}
float star(vec2 v,float r){
 vec2 d=sqrt(abs(v));
 return shape(d.x+d.y-sqrt(r));
}
float contact(vec2 p){
 vec2 q=p*vec2(12.4,6.);
 return 1.-smoothstep(.18,1.16,dot(q,q));
}
void main(){
 vec2 p=vec2(abs(at.x),at.y);
 float k=max(.001,1.67-p.y);
 vec3 ink=vec3(.153,.082,.19),plum=vec3(.183,.123,.267);
 vec3 foil=vec3(1.12,.676,.326),rose=vec3(.876,.38,.518);
 vec3 back=vec3(.54,.48,.755);
 vec3 sheet=mix(vec3(.914,.859,.935),vec3(1.,.945,.762),smoothstep(-1.,.8,p.y));
 vec3 c=gl_FrontFacing?sheet:back;
 if(panel==0)c=mix(ink,back,.17+.58*edge.x);
 if(panel==1){
   c*=.953;
   c=mix(c,foil,stroke(p.x-.023*k,.005*k));
   c=mix(c,plum,stroke(p.x-.011*k,.007*k));
   float shadow=contact(at-vec2(-.122,.14))+contact(at-vec2(.122,-.082));
   c*=1.-.38*(1.-sitting)*shadow;
 }
 if(panel==2){
   c*=vec3(.984,.978,1.)*(.87+.13*edge.x);
   float crease=edge.z-.666*edge.y;
   c*=.962+.038*smoothstep(-.004,.004,crease);
   c=mix(c,vec3(.666,.602,.76),stroke(crease,.004)*.63);
   // Fold marks, the inner pinstripe and the double border on the tail.
   c=mix(c,vec3(.655,.59,.798),stroke(p.x-.185*k,.007*k)*.75);
   c=mix(c,plum,shape(edge.x-.059)*.81);
   c=mix(c,foil,stroke(edge.x-.067,.0045));
   c=mix(c,rose,stroke(edge.x-.028,.004));
   c=mix(c,foil,stroke(p.x-.436*k,.004*k));
   c=mix(c,plum,shape(.448*k-p.x));
   c=mix(c,rose,stroke(p.x-.454*k,.004*k));
   // A tiny lunar postmark and three registration stars on each wing.
   vec2 q=p-vec2(.717,-.473);
   float ring=length(q);
   c=mix(c,foil,stroke(ring-.178,.005));
   c=mix(c,plum,stroke(ring-.161,.004));
   float moon=shape(ring-.139)*(1.-shape(length(q-vec2(.052,.032))-.121));
   c=mix(c,plum,moon);
   c=mix(c,rose,star(q-vec2(.043,.023),.090));
   c=mix(c,foil,star(q-vec2(-.142,.145),.047)+star(q-vec2(.165,-.14),.052));
   c=mix(c,plum,star(q-vec2(-.201,.225),.071));
 }
 if(panel==3){
   c=mix(rose,foil,.19+.5*edge.x);
   c=mix(c,plum,shape(.53-edge.x-edge.y));
   c=mix(c,foil,stroke(edge.x+edge.y-.56,.035));
 }
 // In the sideways pose the hips are over the starboard wing. Keep
 // the broad shadow on that fold and fade out both standing marks.
 vec2 seat=(at-vec2(.55,.30))*vec2(2.6,3.4);
 c*=1.-.24*sitting*(1.-smoothstep(.08,1.36,dot(seat,seat)));
 vec3 pixel=edge/max(fwidth(edge),vec3(.000001));
 float d=min(pixel.x,min(pixel.y,pixel.z));
 c=mix(c,ink,(1.-smoothstep(.06,.96,d))*.81);
 pigment=vec4(c,1.);
 mark=vec4(0.,1.,0.,1.);
}`

export function paperPlane(g){
 const {p,u}=shader(g,vs,fs),array=g.createVertexArray(),buffer=g.createBuffer()
 const raw=paperMesh(),data=new Float32Array(raw.length/8*9)
 const points=[]
 for(let i=0,j=0;i<raw.length;i+=8,j+=9){
   points.push(raw.subarray(i,i+4))
   data.set(raw.subarray(i+4,i+8),j+3)
   data[j+7]=raw[i];data[j+8]=raw[i+2]
 }
 g.bindVertexArray(array)
 g.bindBuffer(g.ARRAY_BUFFER,buffer)
 g.bufferData(g.ARRAY_BUFFER,data.byteLength,g.DYNAMIC_DRAW)
 for(const [i,n,k] of [[0,3,0],[1,3,3],[2,1,6],[3,2,7]]){
   g.enableVertexAttribArray(i)
   g.vertexAttribPointer(i,n,g.FLOAT,false,36,k*4)
 }
 g.bindVertexArray(null)
 let loaded=null,lastSit=0
 return (s,ride,model,sitting=0)=>{
   g.useProgram(p);g.bindVertexArray(array)
   if(loaded!==ride||lastSit!==sitting){
     const {t,speed,open}=ride
     const air=(.009+.018*speed)*Math.sin(4.7*t)-.022*speed
     points.forEach((point,i)=>data.set(paperPoint(point,open,air,sitting),i*9))
     lastSit=sitting
     g.bindBuffer(g.ARRAY_BUFFER,buffer)
     g.bufferSubData(g.ARRAY_BUFFER,0,data)
     loaded=ride
   }
   g.enable(g.DEPTH_TEST);g.depthMask(true);g.disable(g.BLEND);g.disable(g.CULL_FACE)
   g.uniform1f(u.sitting,sitting)
   g.uniformMatrix4fv(u.vp,false,s.VP)
   g.uniformMatrix4fv(u.model,false,model)
   g.drawArrays(g.TRIANGLES,0,points.length)
   g.bindVertexArray(null)
 }
}
