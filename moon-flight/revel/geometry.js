// Linear colour, Z-up, world-space primitives. Based on this project's
// festival.js. Keep HDR and depth in the same pass as the harbour and water.
import {shader} from '../pilot.js'
import {add,sub,unit,blend} from '../sim.js'
import {cross,times} from '../ornaments.js'
const {cos,sin}=Math,TAU=Math.PI*2
const Z=[0,0,1],X=[1,0,0],Y=[0,1,0]
const gold=[2.5,1.11,.19],light=[3.1,2.2,1.15],red=[1.48,.083,.102],cream=[1.49,1.04,.81],ink=[.082,.024,.036]
const vert=`
layout(location=0) in vec3 p;
layout(location=1) in vec3 tint;
layout(location=2) in vec4 style;
uniform mat4 vp;
out vec4 col;
out vec3 uv;
void main(){
 gl_Position=vp*vec4(p,1.);
 col=vec4(tint,style.x);uv=style.yzw;
}`
const frag=`
in vec4 col;
in vec3 uv;
layout(location=0) out vec4 color;
layout(location=1) out vec4 stageMark;
void main(){
 float k=1.;
 if(uv.z>.5){
   vec2 p=abs(uv.xy);
   float r=dot(p,p);
   k=smoothstep(0.,1.,1.-r);
   if(uv.z>1.5)k=exp(-r*7.)*.29+exp(-r*98.)+pow(max(0.,1.-length(p)-5.*sqrt(p.x*p.y)),1.65);
 }
 color=vec4(col.rgb,k*col.a);
 // Opaque costumes cover the lacquer and its reflection metadata. Blended
 // sparks have zero marker alpha, preserving the material underneath.
 stageMark=vec4(0.);
}`

export function geometry(g,city){
 const {p,u}=shader(g,vert,frag),v=g.createBuffer(),vao=g.createVertexArray()
 let buf=new Float32Array(110000*10)
 g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,v)
 g.bufferData(g.ARRAY_BUFFER,buf.byteLength,g.DYNAMIC_DRAW)
 for(let i=0;i<3;i++){
   g.enableVertexAttribArray(i);g.vertexAttribPointer(i,i===2?4:3,g.FLOAT,false,40,12*i)
 }
 g.bindVertexArray(null)
 let n=0,start=0,view,capacity=buf.byteLength
 const ordered=[[],[],[]]
 function point(a,c,k=1,x=0,y=0,j=0){
   if(n>=buf.length){
     if(buf.length>=10000000)throw Error('舞台绘制超出预算')
     const more=new Float32Array(buf.length*2);more.set(buf);buf=more
   }
   buf[n++]=a[0];buf[n++]=a[1];buf[n++]=a[2]
   buf[n++]=c[0];buf[n++]=c[1];buf[n++]=c[2]
   buf[n++]=k;buf[n++]=x;buf[n++]=y;buf[n++]=j
 }
 // Defer transparency until all solids, including performers and the visitor,
 // have written their depth. Merge adjacent ranges and upload once per view.
 function flush(mode=0){
   if(n===start)return
   const list=ordered[mode],last=list.length-1
   if(last>=0&&list[last]===start)list[last]=n
   else list.push(start,n)
   start=n
 }
 function begin(s){
   view=s;n=start=0
   for(const ranges of ordered)ranges.length=0
 }
 function submit(){
   flush(0)
   if(!n)return 0
   g.useProgram(p);g.uniformMatrix4fv(u.vp,false,view.VP)
   g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,v)
   if(buf.byteLength>capacity){capacity=buf.byteLength;g.bufferData(g.ARRAY_BUFFER,capacity,g.DYNAMIC_DRAW)}
   g.bufferSubData(g.ARRAY_BUFFER,0,buf,0,n)
   g.disable(g.CULL_FACE);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL)
   for(let mode=0;mode<=2;mode++){
     const list=ordered[mode]
     if(!list.length)continue
     g.depthMask(mode===0)
     if(mode){
       g.enable(g.BLEND);g.blendEquation(g.FUNC_ADD)
       g.blendFunc(g.SRC_ALPHA,mode===2?g.ONE:g.ONE_MINUS_SRC_ALPHA)
     }else g.disable(g.BLEND)
     for(let j=0;j<list.length;j+=2)g.drawArrays(g.TRIANGLES,list[j]/10,(list[j+1]-list[j])/10)
   }
   g.bindVertexArray(null);g.disable(g.BLEND);g.depthMask(true)
   return n/10
 }
 function tri(a,b,d,c,k=1,kb=k,kd=k){point(a,c,k);point(b,c,kb);point(d,c,kd)}
 function quad(a,b,d,e,c,k=1){tri(a,b,d,c,k);tri(d,e,a,c,k)}
 function line(a,b,w,c,k=1){
   const l=times(unit(cross(sub(a,b),view.F)),w)
   quad(add(a,l),sub(a,l),sub(b,l),add(b,l),c,k)
 }
 function disk(o,x,y,c,k,j=1){
   const a=add(o,x),b=sub(o,x),l=add(b,y),r=sub(a,y)
   point(add(a,y),c,k,1,1,j);point(l,c,k,-1,1,j);point(r,c,k,1,-1,j)
   point(r,c,k,1,-1,j);point(l,c,k,-1,1,j);point(sub(b,y),c,k,-1,-1,j)
 }
 const glow=(o,r,c,k=1)=>disk(o,times(view.R,r),times(view.U,r),c,k,2)
 const ring=(o,i,h,w,c,k=1,steps=44)=>{
   let last=add(o,i)
   for(let j=1;j<=steps;j++){
     const a=j*TAU/steps,next=add(add(o,i,cos(a)),h,sin(a))
     line(last,next,w,c,k);last=next
   }
 }
 const around=(o,r,a,z=0)=>[o[0]+cos(a)*r,o[1]+sin(a)*r,o[2]+z]
 function lantern(o,r,shade,spin,low=false){
   const row=low?[[-.58,.92],[-.42,1],[-.37,.82],[.47,.82],[.57,.95]]:
     [[-1.09,.56],[-.85,.77],[-.48,.96],[.42,1],[.95,.76],[1.08,.69]]
   const m=low?6:10
   for(let i=0;i<m;i++){
     const a=spin+TAU*i/m,b=spin+TAU*(i+1)/m
     const at=(j,t)=>around(o,r*row[j][1],t,r*row[j][0])
     for(let j=0;j<row.length-1;j++){
       const c=j===0||j===row.length-2?ink:times(blend(shade,light,j===2?.42:.11),.86+.13*sin(a*2))
       quad(at(j,a),at(j,b),at(j+1,b),at(j+1,a),c)
       line(at(j,a),at(j+1,a),r*.014,ink)
     }
     tri(at(row.length-1,a),at(row.length-1,b),add(o,Z,r*(low?.55:1.09)),shade)
   }
   if(!low)line(add(o,Z,-r),add(o,Z,-1.76*r),r*.052,red)
 }
 function shade(o,r,a){
   const tip=add(o,Z,r*.34)
   for(let i=0;i<28;i++){
     const q=TAU*i/28+a,l=around(o,r,q),h=around(o,r,q+TAU/28)
     tri(l,h,tip,i%2?red:[1.11,.054,.13])
     line(l,tip,.006*r,cream);line(l,h,.008*r,gold)
     line(blend(l,tip,.187),blend(h,tip,.187),.022*r,cream)
   }
   line(add(o,Z,-r*1.22),add(o,Z,r*.455),.016,ink)
 }
 function ribbon(o,w,d,c,wind){
   const down=add(o,[sin(wind)*d,.05,-cos(wind)*d])
   const width=[w*cos(wind),w*.61,w*sin(wind)]
   quad(add(o,width),sub(o,width),sub(down,width),add(down,width),c)
   line(add(down,width),sub(down,width),.009,gold)
   for(let i=2;i<6;i++)line(blend(o,down,i/8),blend(o,down,(i+.65)/8),.008,ink)
 }
 function chime(o,a,c){
   const base=add(o,Z,-.32)
   line(o,base,.0053,ink)
   for(let k=0;k<6;k++){
     const h=(k-1)*.257,z=k*.257
     for(let i=0;i<16;i++){
       const at=(u,j)=>around(base,.214*sin(u),TAU*j/16,.207*cos(u))
       quad(at(h,i),at(h,i+1),at(z,i+1),at(z,i),i===4||k===5?light:c,i===4?.64:.37)
     }
   }
   const lip=add(base,Z,.055)
   ring(lip,times(X,.206),times(Y,.206),.009,gold,.95,30)
   line(add(base,Z,.19),add(base,Z,-.174),.009,gold)
   ribbon(add(base,Z,-.17),.064,.369,c,a)
 }

 return {get view(){return view},city,point,tri,quad,line,disk,ring,glow,lantern,around,flush,begin,submit,ribbon,chime,shade}
}
