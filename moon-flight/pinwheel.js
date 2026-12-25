// Folded paper, a bamboo post and one brass fastener. Everything shares
// one static vertex buffer. Only the sails turn around the local spindle.
import {shader} from './pilot.js'
import {rad} from './sim.js'

const vertex=`
layout(location=0) in vec3 point;
layout(location=1) in vec3 pigment;
layout(location=2) in float moving;
uniform mat4 vp;
uniform mat3 axes;
uniform vec3 hub;
uniform float spin,gleam,scale;
out vec3 rgb;
void main(){
 vec3 p=point;
 if(moving>.5){
   float a=spin;
   if(moving>1.5){
     p.xy*=gleam;
     a*=.31;
   }
   p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;
 }
 rgb=pigment*(1.+.31*gleam*min(moving,1.));
 gl_Position=vp*vec4(hub+axes*p*scale,1.);
}`
const fragment=`
in vec3 rgb;
layout(location=0) out vec4 color;
layout(location=1) out vec4 material;
void main(){
 color=vec4(rgb,1.);
 material=vec4(0.,1.,0.,1.);
}`
const gold=[1.65,.85,.22],cream=[1.92,1.51,.83],wood=[.31,.074,.039]
const palette={
 anna:[[1.12,.079,.14],[1.48,.37,.29]],
 fawn:[[.026,.53,.49],[.27,1.25,.68]],
 pixie:[[.18,.19,1.08],[.28,.98,1.63]]
}
function paper(key){
 const [dark,light]=palette[key],out=[]
 function tri(a,b,c,tone,group=0){for(const p of [a,b,c])out.push(...p,...tone,group)}
 function strip(a,b,c,d,tone,group){tri(a,b,c,tone,group);tri(a,c,d,tone,group)}
 const ring=(step,y,r)=>[r*Math.cos(step),y,r*Math.sin(step)-.057]
 for(let j=0;j<8;j++){
   const a=j*Math.PI/4,b=a+Math.PI/4
   const band=(y,t,r,col)=>strip(ring(a,y,r),ring(b,y,r),ring(b,t,r),ring(a,t,r),col)
   band(-1.16,.028,.014,j<3?[.67,.27,.078]:wood)
   band(-1.15,-1.08,.052,wood);band(-1.08,-1.058,.049,gold)
   band(-.39,-.338,.022,dark);band(-.335,-.32,.021,gold)
   const rim=t=>[.037*Math.cos(t),.037*Math.sin(t),.047]
   tri(rim(a),rim(b),[0,0,.074],j<4?cream:gold)
   tri(rim(b),rim(a),[0,0,-.044],gold)
 }
 for(let j=0;j<4;j++){
   const a=j*Math.PI/2,c=Math.cos(a),s=Math.sin(a)
   const p=(x,y,z)=>[x*c-y*s,x*s+y*c,z]
   const o=p(0,0,.013),fold=p(.062,.135,.045),tip=p(.18,.245,-.01)
   const edge=p(-.052,.24,-.02),inner=p(-.085,.121,-.024)
   tri(o,fold,tip,light,1);tri(tip,fold,edge,j%2?gold:cream,1)
   tri(edge,fold,inner,dark,1);tri(inner,fold,o,j%2?light:dark,1)
   tri(o,p(.043,.112,.044),fold,cream,1)
   const y=.44+(j%2)*.063
   strip(p(0,y+.058,0),p(.014,y,0),p(0,y-.058,0),p(-.014,y,0),cream,2)
   strip(p(0,y+.014,0),p(.044,y,0),p(0,y-.014,0),p(-.044,y,0),gold,2)
 }
 // Two tails of the knot below the spindle.
 for(const k of [-1,1]){
   const a=[0,-.37,-.052],b=[k*.06,-.462,-.035],c=[k*.071,-.47,-.083]
   tri(a,b,c,gold)
   tri(b,c,[k*.10,-.58,-.062],light)
 }
 return new Float32Array(out)
}

export function pinwheel(g,key){
 const data=paper(key),{p,u}=shader(g,vertex,fragment)
 const vao=g.createVertexArray(),vbo=g.createBuffer()
 g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,vbo)
 g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW)
 for(const k of [0,1,2]){
   g.enableVertexAttribArray(k)
   g.vertexAttribPointer(k,k===2?1:3,g.FLOAT,false,28,k*12)
 }
 g.bindVertexArray(null);g.bindBuffer(g.ARRAY_BUFFER,null)
 let spin=0,wind=0
 return {
   boost(){wind=1},
   step(dt){
     spin=(spin+dt*(1.25+12*wind))%(2*Math.PI)
     wind=Math.max(0,wind-dt*.51)
   },
   draw(s,at){
     const a=at.yaw*rad,c=Math.cos(a),d=Math.sin(a),[x,y,z]=at.wind
     g.useProgram(p)
     g.uniformMatrix4fv(u.vp,false,s.VP)
     g.uniformMatrix3fv(u.axes,false,[c,-d,0,0,0,1,-d,-c,0])
     // The handheld pinwheel has a shorter bamboo stick centred on the palm.
     g.uniform1f(u.scale,at.held?.48:1)
     g.uniform3f(u.hub,x,y,z+(at.held?.349:1.15))
     g.uniform1f(u.spin,spin);g.uniform1f(u.gleam,wind)
     g.bindVertexArray(vao)
     g.drawArrays(g.TRIANGLES,0,data.length/7)
     g.bindVertexArray(null)
   },
   dispose(){g.deleteBuffer(vbo);g.deleteVertexArray(vao);g.deleteProgram(p)}
 }
}
