// Moon-glass ornaments. Mesh coordinates: x to the right, y through a gate, z up.
// A single material pass is shared by collectible bells and deployable devices.
import {shader,matrix} from './pilot.js'
import {PI,rad,clamp,blend,sub,norm,unit,add,forward,mix} from './sim.js'
const {sin,cos,abs,pow}=Math
export const TAU=PI*2
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const times=(a,t)=>[a[0]*t,a[1]*t,a[2]*t]
const gold=[2.7,1.24,.2],honey=[1.25,.33,.066],moon=[3.3,2.36,1.02],pearl=[1.55,1.61,1.62],
    blue=[.13,1.48,2.65],ice=[.62,2.35,2.95],pink=[2.6,.32,.86],rose=[1.6,.13,.33],ink=[.098,.042,.13]
const shaderVert=[
 'layout(location=0) in vec3 coord;',
 'layout(location=1) in vec3 normal;',
 'layout(location=2) in vec3 color;',
 'uniform mat4 vp,model;',
 'out vec3 n,col,P;',
 'void main(){vec4 w=model*vec4(coord,1.);P=w.xyz;n=mat3(model)*normal;col=color;gl_Position=vp*w;}'
].join('\n')
const shaderFrag=[
 'in vec3 n,col,P;uniform vec3 eye,grade;',
 'layout(location=0) out vec4 frag;',
 'void main(){vec3 N=normalize(n);vec3 V=normalize(eye-P);if(dot(N,V)<0.)N=-N;',
 'vec3 L=normalize(vec3(-.7,-.36,1.));float k=dot(N,L);',
 'float r=1.-max(0.,dot(N,V));float shine=pow(max(0.,dot(normalize(L+V),N)),32.);',
 'vec3 rgb=col*(.46+.26*k+.34*max(k,0.)+.64*r*r)+sqrt(col)*.12+vec3(1.,.86,.68)*shine*1.83;',
 'frag=vec4(rgb*grade,1.);}'
].join('\n')
function makeShape(){
 const verts=[]
 function tri(a,b,c,color){
   const n=unit(cross(sub(b,a),sub(c,a)))
   for(const p of [a,b,c])verts.push(...p,...n,...color)
 }
 function quad(a,b,c,d,color){tri(a,b,c,color);tri(c,d,a,color)}
 function facet(p,r,h,color,n=6){
   const ring=(k,m=1)=>[p[0]+r*m*cos(k*TAU/n),p[1]+r*m*sin(k*TAU/n),p[2]]
   for(let k=0;k<n;k++){
     const a=ring(k),b=ring(k+1)
     tri(a,b,add(p,[0,0,h]),color)
     tri(b,a,add(p,[0,0,-h]),times(color,.77))
   }
 }
 function tube(f,r,c,up=[0,1,0],n=48,seg=6){
   let prev
   for(let j=0;j<=n;j++){
     const t=j/n,p=f(t),a=unit(sub(f(Math.min(1,t+.001)),f(Math.max(0,t-.001))))
     const x=unit(cross(a,up)),z=cross(a,x),v=[],k=typeof r==='function'?r(t):r
     for(let m=0;m<seg;m++){
       const h=m*TAU/seg
       v.push(add(add(p,x,k*cos(h)),z,k*sin(h)))
     }
     if(prev)for(let m=0;m<seg;m++)quad(prev[m],v[m],v[(m+1)%seg],prev[(m+1)%seg],c)
     prev=v
   }
 }
 function arc(r,w,c,start=0,end=TAU,y=0,n=52){
   tube(t=>{const a=mix(start,end,t);return [cos(a)*r,y,sin(a)*r]},w,c,[0,1,0],n)
 }
 function star(r,w,c,y=0,k=4){
   const p=i=>{const a=i*PI/k,b=i%2?w:r;return [sin(a)*b,y,cos(a)*b]}
   for(let i=0;i<k*2;i++){
     tri(p(i),p(i+1),[0,y-w,0],i%2?c:times(c,.71))
     tri(p(i+1),p(i),[0,y+w,0],i%2?c:times(c,.71))
   }
 }
 const cord=(p,q,r,c,axis)=>tube(t=>blend(p,q,t),r,c,axis,1)
 function wing(dir,o,r,c){
   for(let j=0;j<3;j++){
     const q=add(o,[dir*(.84-.138*j)*r,.22*r,(.56-.25*j)*r])
     tube(t=>add(blend(o,q,t),[0,0,-r*.095*sin(PI*t)]),t=>r*(.006+.105*sin(PI*t)**.68),c,[0,1,0],12,7)
     cord(o,q,.012*r,gold)
   }
 }
 return {verts,tri,quad,facet,tube,arc,star,cord,wing}
}
function shape(type){
 const {verts,tri,quad,facet,tube,arc,star,cord,wing}=makeShape()
 if(type==='bell'){
   // The bell body is hollow. Two staggered bands and a tassel are suspended
   // between a four-point star and a small faceted rose glass clapper.
   arc(.74,.027,gold)
   arc(.81,.013,moon,.45,2.69)
   arc(.81,.013,moon,3.59,5.83)
   for(const i of [-1,1]){
     wing(i,[.65*i,0,.085],.39,moon)
     facet([.72*i,0,0],.091,.132,moon)
   }
   for(const j of [0,1,2,3]){
     let a=j*PI/2+PI/4
     facet([.74*cos(a),0,.74*sin(a)],.041,.072,pearl)
   }
   star(.476,.206,moon)
   facet([0,-.22,0],.132,.17,pink)
   facet([0,.22,0],.132,.17,pink)
   facet([0,0,.76],.07,.13,pearl)
   cord([0,0,-.72],[0,0,-1],.009,honey)
   facet([0,0,-.89],.092,.174,pink)
   facet([0,0,-1.08],.028,.064,moon)
 }else if(type==='gate'){
   for(const [r,w,c] of [[3.13,.067,moon],[3.22,.09,gold],[3.36,.035,ice],[3.67,.028,gold]])arc(r,w,c,0,TAU,0,84)
   for(let j=0;j<36;j++){
     const a=j*TAU/36,o=[3.53*sin(a),0,3.53*cos(a)]
     const n=j%3===0
     if(n)facet(o,.18,.26,j%9===0?pink:moon)
     else cord(o,[3.38*sin(a),0,3.38*cos(a)],.025,moon)
     arc(3.81,.027,pearl,a+.024,a+.13,0,5)
   }
   for(const i of [-1,1]){
     wing(i,[3.5*i,0,.05],2.3,pearl)
     wing(i,[.05*i,0,3.6],1.65,gold)
     for(let j=0;j<3;j++){
       const x=i*(3.9+j*.33),z=1.14-j*.25
       cord([x,0,.15],[x,0,-z],.017,moon)
       facet([x,0,-z],.08,.21,ice)
     }
   }
   facet([0,0,3.91],.31,.54,pink)
 }else if(type==='boost'){
   arc(1.5,.062,blue);arc(1.67,.024,moon)
   for(let j=0;j<8;j++){
     const a=j*TAU/8
     arc(1.61,.043,ice,a,a+.41,.016,10)
     const end=[sin(a)*1.44,.45,cos(a)*1.44]
     for(const sign of [-1,1])cord(end,[1.57*sin(a+sign*.14),-.1,1.57*cos(a+sign*.14)],.05,moon)
   }
 }else if(type==='spring'){
   for(let j=0;j<14;j++){
     const a=j*TAU/14
     const even=j%2===0
     const petal=(u,t)=>{
       const d=(even?1.65:1.33)*t,k=.33*sin(t*PI)**.76*u
       return [d*sin(a)+k*cos(a),d*cos(a)-k*sin(a),-1.32+.46*t**2+.13*u*u*sin(t*PI)+(even?0:.31*t)+.13*sin(t*PI)]
     }
     for(let i=0;i<8;i++)for(let m=-1;m<1;m++)quad(petal(m,i/8),petal(m+1,i/8),petal(m+1,(i+1)/8),petal(m,(i+1)/8),even?pink:pearl)
     for(const m of [-1,1])tube(t=>petal(m,t),.022,moon,[0,0,1],9)
   }
   for(let j=0;j<3;j++)tube(t=>[(.65+j*.43)*sin(t*TAU),(.65+j*.43)*cos(t*TAU),-1.1+j*.19],.027,gold,[0,0,1])
   facet([0,0,-.92],.31,.45,moon)
 }else if(type==='magnet'){
   facet([0,0,0],.39,.76,pink)
   for(let j=0;j<3;j++){
     const a=TAU*j/3
     tube(t=>[1.38*cos(t*TAU)*cos(a)-.6*sin(t*TAU)*sin(a),1.38*cos(t*TAU)*sin(a)+.6*sin(t*TAU)*cos(a),.96*sin(t*TAU)],.034,j?gold:pearl,[0,0,1])
     facet([cos(a)*1.38,sin(a)*1.38,0],.16,.27,moon)
   }
 }else if(type==='danger'){
   arc(.43,.036,rose)
   cord([-.22,0,-.22],[.22,0,.22],.044,pink)
   cord([-.22,0,.22],[.22,0,-.22],.044,pink)
 }else if(type==='target'){
   for(let j=0;j<4;j++){
     const a=PI*.5*j;arc(.43,.023,pearl,a+.12,a+1.43,0,11)
     facet([.45*cos(a),0,.45*sin(a)],.042,.067,moon)
   }
   star(.26,.084,pearl)
 }
 return new Float32Array(verts)
}
export function ornaments(g){
 const {p,u}=shader(g,shaderVert,shaderFrag)
 const models=new Map()
 for(const id of ['bell','gate','boost','spring','magnet','danger','target']){
   const arr=shape(id),vao=g.createVertexArray()
   g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,arr,g.STATIC_DRAW)
   for(let k=0;k<3;k++){g.enableVertexAttribArray(k);g.vertexAttribPointer(k,3,g.FLOAT,false,36,k*12)}
   models.set(id,{vao,n:arr.length/9})
 }
 g.bindVertexArray(null)
 return {
   begin(s){g.useProgram(p);g.uniformMatrix4fv(u.vp,false,s.VP);g.uniform3fv(u.eye,s.eye)},
   draw(id,pos,yaw,scale=1,roll=0,color=[1,1,1]){
     const a=yaw*rad,x=[cos(a),-sin(a),0],y=[sin(a),cos(a),0],z=[0,0,1]
     const c=scale*cos(roll),d=scale*sin(roll)
     const m=matrix(add(times(x,c),z,d),times(y,scale),add(times(z,c),x,-d),pos)
     const r=models.get(id)
     g.bindVertexArray(r.vao);g.uniformMatrix4fv(u.model,false,m);g.uniform3fv(u.grade,color)
     g.drawArrays(g.TRIANGLES,0,r.n)
   }
 }
}
