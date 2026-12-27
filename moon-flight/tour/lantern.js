// One luminous paper shell, two red silk tails. The same mesh and clock
// enter the harbour's camera and reflected view; no extra lights or canvases.
import {shader} from '../pilot.js'
import {axes} from '../js/gpu.js'
import {add,rad,clamp,mix,coords} from '../sim.js'
import {ease} from './lens.js'

function shell(){
 const v=[]
 const quad=(id,a,b,c,d,u=0,t=1)=>{
   for(const [q,x,y] of [[a,0,u],[b,1,u],[c,1,t],[a,0,u],[c,1,t],[d,0,t]])v.push(...q,x,y,id)
 }
 // A wide front for the lunar seal, narrow chamfers, and lacquered hoops.
 const oct=[[-.32,-.42],[.32,-.42],[.49,-.23],[.49,.23],[.32,.42],[-.32,.42],[-.49,.23],[-.49,-.23]]
 const ring=(a,b,k,l,id)=>{
   const p=(i,s,z)=>[s*oct[i%8][0],s*oct[i%8][1],z]
   for(let i=0;i<8;i++){
     const ink=id===0?(i%4===0?0:i%2?1:2):id
     quad(ink,p(i,k,a),p(i+1,k,a),p(i+1,l,b),p(i,l,b))
   }
 }
 ring(-.51,-.39,.72,.975,1);ring(-.39,.36,.975,1,0);ring(.36,.51,1,.75,1)
 for(const s of [-1,1]){
   ring(.49*s,.575*s,.8,.8,3);ring(.575*s,.575*s,.8,0,3)
   ring(.508*s,.523*s,.81,.81,4)
 }
 const handle=(i,w)=>[(.229+w)*Math.cos(i*Math.PI/20),0,.56+(.275+w)*Math.sin(i*Math.PI/20)]
 for(let i=0;i<20;i++)quad(4,handle(i,0),handle(i,.028),handle(i+1,.028),handle(i+1,0))
 // The lengths, wind resistance and inertia of the two streamers differ.
 for(let s of [-1,1]){
   const tail=(t,w)=>[s*.116+w*.054,.004*s,-.57-t*(s<0?.94:.694)]
   for(let i=0;i<20;i++){
     let a=i/20,b=(i+1)/20
     quad(s<0?5:6,tail(a,-1),tail(a,1),tail(b,1),tail(b,-1),a,b)
   }
 }
 for(const [a,b,k,h] of [[-.59,-.66,.12,.16],[-.66,-.75,.16,.045]])ring(a,b,k,h,4)
 // A turned-over slip lashed behind the knot.
 quad(7,[-.065,.06,-.61],[.10,.06,-.61],[.13,.06,-1.12],[-.035,.06,-1.12])
 return new Float32Array(v)
}

const vs=`
layout(location=0) in vec3 P;
layout(location=1) in vec2 uv;
layout(location=2) in float ink;
uniform mat4 vp;
uniform vec3 center;
uniform float yaw,tilt,span,clock,wind;
out vec2 st;
flat out int face;
void main(){
 vec3 q=P;
 face=int(ink);st=uv;
 if(ink>4.5){
   float t=uv.y, side=ink<5.5?-1.:1.;
   float flutter=clock*(ink<5.5?4.7:5.2)-5.1*t+side*.74;
   float swing=.22*side+wind+.17*sin(flutter);
   float a=swing*min(1.,2.7*t);
   float rlen=-q.z-.57;
   q.x+=rlen*sin(a)+t*.055*sin(flutter+2.);
   q.y+=t*.104*cos(flutter*.73);
   // A downdraft keeps both tails apart in the overhead pond view.
   float onWater=smoothstep(222.,227.,clock)*(1.-smoothstep(235.,238.,clock));
   if(ink<6.5)q.xy+=onWater*vec2(side*t*.117+side*(uv.x-.5)*.016,-t*.24);
   q.z+=rlen*(1.-cos(a))+.028*t*sin(flutter);
 }
 float c=cos(tilt),s=sin(tilt);
 q.xz=mat2(c,s,-s,c)*q.xz;
 c=cos(yaw);s=sin(yaw);
 q.xy=mat2(c,-s,s,c)*q.xy;
 gl_Position=vp*vec4(center+q*span,1.);
}`
const fs=`
in vec2 st;
flat in int face;
uniform float clock,reflected;
layout(location=0) out vec4 col;
layout(location=1) out vec4 id;
float inside(float d){
 float w=max(.001,fwidth(d))*.72;
 return 1.-smoothstep(-w,w,d);
}
void main(){
 vec2 p=st-.5;
 float spine=abs(p.x),rim=max(spine,abs(p.y));
 vec3 brass=vec3(.97,.49,.072),red=vec3(.52,.052,.022),wood=vec3(.107,.025,.021);
 vec3 c=mix(vec3(2.5,1.64,.62),vec3(1.52,.542,.102),.04+1.7*dot(p,p));
 c*=.988+.027*sin(clock*4.);
 if(face<=2){
   // Woven paper between the lacquer ribs. Attenuate the finer lines
   // with distance so the close-up detail cannot shimmer in the chase.
   float rib=abs(fract((p.y+.5)*9.)-.5);
   float show=1.-smoothstep(.006,.042,fwidth(p.y));
   c*=1.-.069*(1.-smoothstep(.016,.095,rib))*show;
   if(face==0){
     vec2 m=(p+vec2(.086,.006))*vec2(.88,1.);
     float moon=inside(max(length(m)-.299,.263-length(m-vec2(.117,.079))));
     vec2 d=abs(m-vec2(.19,.112))*vec2(1.,.8);
     float star=inside(sqrt(d.x)+sqrt(d.y)-.326);
     c=mix(c,mix(vec3(.59,.135,.023),brass,clamp(.35+p.y,0.,1.)),max(moon,star));
     c=mix(c,red,inside(abs(rim-.449)-.008)*.58);
   }else c*=vec3(.91,.73,.58);
   c=mix(c,vec3(.643,.179,.045),inside(.015-(.5-rim))*.81);
 }else if(face==3)c=mix(wood,red,.35+.18*sin(st.x*3.14));
 else if(face==4)c=brass*vec3(1.8,1.34,1.07);
 else if(face==7)c=mix(vec3(.99,.81,.53),red,inside(abs(rim-.445)-.015)*.71);
 else {
   c=mix(vec3(.38,.005,.016),vec3(.99,.036,.023),.61+.37*cos(st.y*6.2-clock*4.1-float(face)));
   c=mix(c,brass,inside(abs(st.y-.92)-.017));
 }
 // The harbour downsamples its reflection and filters it through dark
 // water. Retain the two vermilion strokes even at grazing angles.
 if(reflected>.5){
   if(face==5||face==6)c=vec3(16.,.43,.18);
   else if(face==7)c*=.36;
   else if(face<=2)c*=vec3(3.65,2.68,1.68);
 }
 col=vec4(c,1.);id=vec4(0.,1.,0.,1.);
}`
function build(g){
 const {p,u}=shader(g,vs,fs),array=g.createVertexArray(),data=shell()
 g.bindVertexArray(array)
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
 g.bufferData(g.ARRAY_BUFFER,data,g.STATIC_DRAW)
 for(const [at,size,start] of [[0,3,0],[1,2,3],[2,1,5]]){
   g.enableVertexAttribArray(at)
   g.vertexAttribPointer(at,size,g.FLOAT,false,24,start*4)
 }
 g.bindVertexArray(null)
 return (s,q)=>{
   g.useProgram(p);g.bindVertexArray(array)
   g.enable(g.DEPTH_TEST);g.depthMask(true);g.disable(g.BLEND);g.disable(g.CULL_FACE)
   g.uniformMatrix4fv(u.vp,false,s.VP)
   g.uniform3fv(u.center,q.p)
   g.uniform1f(u.reflected,s.mirror?1:0)
   for(const key of ['yaw','tilt','span','clock','wind'])g.uniform1f(u[key],q[key])
   g.drawArrays(g.TRIANGLES,0,data.length/6)
   g.bindVertexArray(null)
 }
}

// Rehearsed marks: seconds, horizontal framing, height, size in view
// heights, depth in metres, pull of the wind. Each run is one continuous
// movement. At the bridge, reflecting pond and beach use physical marks.
const tracks=[
 [[22.7,-.10,.42,.24,1.37,0],[25,.18,.40,.209,1.40,0],[32,.235,.39,.201,1.43,0],
  [34,.228,.243,.17,1.45,-.14],[35.2,.27,.138,.128,1.44,-.86],[35.96,.53,.052,.097,1.64,-1.24],[36.8,.74,.164,.114,2.1,-1.2],
  [42,.78,.29,.112,2.84,-.6],[45.65,.63,.18,.082,3.1,.42],[47,.69,-.22,.10,3.48,-1.1]],
 [[47,.87,.23,.076,5.8,-1],[51,.74,.32,.081,6.12,.24],[55,.68,.28,.071,6.8,-.72],[60,.54,.38,.063,7.25,.52]],
 [[71,.68,.26,.084,4.68,-.56],[74.2,.74,.36,.085,4.5,-.45],[76,.76,.36,.085,4.4,.16],
  [80.8,.24,.24,.104,3.9,1.12],[82,-.12,.22,.066,4,1.27]],
 [[82,.09,.28,.08,3.91,-1.15],[87,.73,.35,.09,4.1,-.72],[89,1.1,.14,.087,4.1,-.79]],
 [[89,.86,.38,.079,3.5,.34],[94,.26,.23,.081,4.1,.97],[98,.14,.23,.069,4.5,.85]],
 [[98,.22,.34,.079,5.46,-1.1],[100,.76,.23,.063,5.65,-1.2],[101.68,1.13,.18,.06,5.75,-1.13]],
 [[112.86,1.08,.38,.083,3.68,1.12],[114.66,.715,.426,.084,2.63,.08],[117.7,.72,.418,.084,2.68,.06],[119.92,1.17,.4,.055,4.23,-1.1]],
 [[141.22,1.1,.32,.062,2.83,.7],[142.51,.79,.29,.071,2.74,.1],[144,.95,-.24,.063,2.87,-.76]],
 [[171,1.12,.26,.07,4.55,.88],[174,.76,.37,.071,3.84,.36],[180,.29,-.18,.05,6.4,.85]],
 [[319,1.12,.32,.067,2.34,.31],[322.15,.79,.32,.061,2.8,.25],[324.2,.83,.33,.057,2.7,-.23],[326.6,1.14,.25,.058,2.89,-.63]],
 [[331.8,-.17,.25,.079,3.92,-.47],[335,.22,.27,.078,3.55,.07],[338.4,.22,.27,.081,3.54,-.2],
  [342.3,-.14,.31,.073,4.17,.75]],
 [[344,-.17,.31,.066,3.81,-.7],[346.7,.29,.26,.075,3.67,0],[349.9,.26,.27,.071,3.83,-.18],[353,1.17,.16,.05,4.57,-1.2]],
 [[387.7,1.14,.28,.059,3.66,.79],[391.12,.62,.32,.065,3.19,1.12],[393.66,.19,.22,.049,3.21,.91],
  [397.51,.46,.29,.063,3.53,-.92],[400.78,.74,-.18,.057,3.9,-.35]],
 [[413.1,1.1,.31,.059,5.92,.26],[415.8,.79,.55,.074,5.84,.31],[419.85,.67,.68,.075,5.54,.21]],
 [[471.2,1.09,.25,.067,3.1,.95],[474.52,.73,.43,.098,2.45,.28],[478,.65,.46,.13,1.91,.03],[480,.64,.49,.127,2,.05]],
 [[504.9,1.14,.34,.079,4.09,.44],[507,.76,.39,.089,3.17,.21],[511,.74,.35,.09,3.14,-.11],[515,.74,.35,.09,3.14,-.13]],
 [[534.6,-.12,.36,.068,2.54,-.38],[537.1,.27,.36,.11,2.61,-.12],[540,.37,.32,.15,2.2,-.3]],
 [[540,.31,.47,.103,3.32,.15],[543,.24,.39,.176,2.24,.07],[549,.22,.36,.179,2.21,-.13],[550.48,.24,-.35,.105,2.84,-.35]]
]
function follow(track,t){
 const i=track.findIndex(p=>p[0]>t),a=track[i-1],b=track[i]
 const k=ease(t,a[0],b[0])
 return b.slice(1).map((n,j)=>mix(a[j+1],n,k))
}
function place({absolute:t,f:{hero:h,cam},ratio,rack}){
 if(t>=60&&t<71){
   const up=ease(t,65.95,69.5)
   return [coords(h.p,0,3.35+.78*Math.sin(t),1+.42*Math.sin(t*1.3),.47+1.61*up),.46,.36]
 }
 if(t>=222&&t<239.8){
   const away=ease(t,235.04,239.8)
   return [[-65.54+3.8*away,66.35+.82*away,.646+.32*away],.337,-1.06*away]
 }
 if(t>=240&&t<246){
   // Loop around the end post and disappear behind the actual target rack.
   const u=ease(t,240.12,241.68),v=ease(t,241.66,244.56)
   return [rack.toWorld(2.87-.5*u-1.27*v,3.76-2.16*u+.17*v,-1.14+.9*u+.86*v),.355,.42+v]
 }
 if(t>=431.5&&t<458){
   const approach=ease(t,431.5,435.81),stretch=ease(t,445.35,449.98)
   // Travel the exact distance the player actually covered. No movement
   // relative to the shore during the pause, even on a slow graphics card.
   const offset=mix(-2.17,-1.34,approach)-.12*stretch
   return [coords(h.p,244,.06,offset,-.71+.22*approach+.31*stretch),.34*approach,.08]
 }
 const track=tracks.find(a=>a[0][0]<=t&&t<a.at(-1)[0])
 if(!track)return
 const [x,y,height,depth,pull]=follow(track,t)
 const {R,U,F}=axes(cam),scale=2*depth*Math.tan(rad*cam.fov*.5)
 const p=add(add(add(cam.p,F,depth),R,(x-.5)*ratio*scale),U,(.5-y)*scale)
 return [p,height*scale,pull]
}
// Branches in the festival model, seen from the paper plane. The wind
// stays seaward while the returning light moves against it.
const branches=[[25.13,-18.34,7.37],[28.41,-3.29,7.66],[34.61,-6.13,8.11],[30.56,-1.4,6.43]]
function gust(t,{ribbon,spark}){
 const strength=ease(t,71,72.86)*(1-ease(t,79.09,81.91))
 for(const [i,p] of branches.entries()){
   const sway=t*4.4+1.7*i
   const path=(x,k)=>[p[0]+x,p[1]-x*(.78+.18*Math.sin(sway-2.63*k)),
     p[2]+.26+k*(1.32+.53*Math.sin(sway-5*k)+.16*Math.sin(6*t-10*k))]
   const len=i%2?3.72:2.86
   ribbon(len,33,path,k=>.27-k*.17,i%2?[3.1,.67,.48]:[3.04,1.73,.61],
     k=>strength*(.56+.22*Math.sin(k*9.4-sway)))
   const end=path(len,1)
   spark(end,.266,[2,1.35,.52],strength*.51)
 }
}
function shimmer({p,span:r,clock:t},floor,{spark,ring}){
 const gold=[2.66,1.08,.24]
 // Small reflected motes, with a wider pool of light on the sand.
 if(t>=431.5&&t<458){
   const ground=[p[0],p[1],floor+.03]
   const k=clamp(r/.34,0,1)
   for(let i=0;i<4;i++)ring(ground,(.09+.092*i)*k,gold,.075*k,.23*k,true)
 }
 const strength=t>=432&&t<458?.85:t>=222&&t<239.8?.34:.46
 for(let i=0;i<6;i++){
   const y=(t*.54+i*.73)%1,phase=t*2.36+i*13.8
   const distance=r*(.79+.17*Math.sin(i*4.3))
   spark([p[0]+Math.cos(phase)*distance,p[1]+Math.sin(phase)*distance,p[2]+r*(y*1.74-.88)],
     r*(.063+.087*y),gold,Math.sin(y*Math.PI)*strength)
 }
}
export function lantern(){
 let draw
 return scene=>{
   const mark=place(scene)
   if(!mark||mark[1]<.001)return
   const [p,span,wind]=mark,t=scene.absolute
   const circ=t>=334&&t<341
   p[2]+=span*(.074*Math.sin(2.44*t)+.048*Math.sin(1.71*t)+(circ?.18*Math.sin(6.1*t):0))
   const tilt=.073*Math.sin(2.41*t)+wind*.235+(circ?.135*Math.sin(6.1*t):0)
   const yaw=rad*scene.f.cam.yaw+.134*Math.sin(1.84*t)+.139*Math.cos(t)
   const q={p,span,wind,tilt,yaw,clock:t}
   scene.f.lantern=q
   const level=scene.w.p[2]
   scene.f.propLights=fx=>{
     if(t>=71&&t<82)gust(t,fx)
     shimmer(q,level,fx)
   }
   scene.f.drawProp=(g,s)=>(draw??=build(g))(s,q)
 }
}
