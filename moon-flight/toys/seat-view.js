import {outsideSeats} from '../sim/seats.js'
import {bodyMatrix,shader,transform,rigid} from '../pilot.js'
import {dist,coords,flat} from '../sim.js'
import {accessoryDraw} from '../trinkets/draw.js'
import {builder,cloth,metal,gloss,luminous,ivory,gold} from '../trinkets/shapes.js'
import {S} from '../trinkets/poses.js'

const {PI,sin,cos}=Math,TAU=PI*2
const wood=0x602e32,edge=0x371e31,dark=0x333246,bronze=0xba7742
const textiles={plum:0xb03652,jade:0x19797d,violet:0x634370,
  cedar:0xb54a39,stone:0x3a516b}

// Four rounded corners per ring. The upper and lower bands of the cushion
// roll into a double welt and the centre is slightly compressed.
function cushion(m,w,col){
 const offset=(x,z)=>[Math.sign(x)*(w-65)+x*65,Math.sign(z)*(198-65)+z*65]
 const arc=(i,s,h)=>{
   const k=Math.floor(i/6),q=(k+(i%6+.007)/5.014)*PI/2
   const [x,z]=offset(cos(q),sin(q))
   return [x*s,h,z*s]
 }
 const levels=[[.94,456],[1,471],[1.01,492],[1.014,497],[1,507],[.95,526],[.87,535],[.849,536],[.67,540],[.44,539],[.215,536]]
 for(let i=0;i<24;i++){
   const next=(i+1)%24
   for(let k=1;k<levels.length;k++){
     const a=levels[k-1],b=levels[k],band=k===3||k===7
     m.quad(arc(i,...a),arc(next,...a),arc(next,...b),arc(i,...b),band?0xe6ba7d:col,band?metal:cloth)
   }
   m.tri(arc(i,...levels.at(-1)),arc(next,...levels.at(-1)),[0,534,0],col)
 }
 for(const side of [-1,1]){
   const x=side*(w-36)
   m.line([[x-15,498,195],[x,469,214],[x+15,498,195]],2.5,gold,metal)
   m.egg([x,465,213],7,gold,metal,8,4)
   m.rod([x,462,213],[x,412,219],4,col,cloth,10,8)
   m.rod([x,449,215],[x,444,216],6,gold,metal)
 }
}

function bench(m,finish,w){
 const stone=finish==='stone'
 const frame=stone?0x6a6874:wood,trim=stone?dark:edge
 for(const s of [-1,1]){
   const x=s*(w-91)
   if(stone){
     m.block([x,152,0],[62,272,163],frame)
     m.block([x,33,0],[82,53,184],trim)
     m.block([x,67,0],[75,18,177],frame)
   }else{
     for(const sign of [-1,1]){
       const z=sign*146
       m.block([x,171,z],[32,265,32],frame)
       m.block([x,42,z],[37,57,37],trim)
       m.block([x,105,z],[34,7,34],bronze,metal)
     }
     m.block([x,213,0],[21,27,164],frame)
   }
   m.block([x,367,0],[54,20,189],trim)
   m.block([x,394,0],[62,10,191],bronze,metal)
 }
 m.block([0,348,0],[w-42,45,161],trim)
 m.block([0,397,0],[w-25,15,193],frame)
 m.block([0,436,0],[w,24,215],stone?0xa5a0a3:0x8a4a37)
 m.block([0,418,0],[w+2,4,217],bronze,metal)
 for(const s of [-1,1]){
   m.block([s*(w*.5-4),351,0],[w*.5-76,9,165],bronze,metal)
   for(let i=0;i<3;i++)m.egg([s*(44+i*25),354,165],[6,6,3],gold,metal,8,4)
 }
 m.flower([0,351,165],37,0xf0ae69,0xdd8d51,.20)
 cushion(m,w-27,textiles[finish])
}

function cup(m){
 const sections=[[17,-23],[20,-22],[20,-19],[18,-17],[25,-14],[28,-4],[28.7,14],
   [29.3,19],[29.2,22],[26,22],[26,17],[24,4]]
 for(let i=0;i<36;i++){
   const at=(k,a)=>[sections[k][0]*cos(a),sections[k][1],sections[k][0]*sin(a)]
   const a=i*TAU/36,b=(i+1)*TAU/36
   for(let j=1;j<sections.length;j++){
     const gilded=[2,7,9].includes(j)
     const color=gilded?gold:j===6?0x247382:ivory
     m.quad(at(j,a),at(j,b),at(j-1,b),at(j-1,a),color,gilded?metal:gloss)
   }
   const lip=a=>[26.3*cos(a),16,26.3*sin(a)]
   m.tri(lip(a),lip(b),[0,15.4,0],0x975516,gloss)
   m.tri(at(0,a),at(0,b),[0,-23,0],0xcad2d4)
   if(i%3===0)m.egg([29*cos(a),-.9,29*sin(a)],.76,0xfac467,metal,6,3)
 }
 m.flower([0,6,29.1],6.6,ivory,0xffbcaf)
 m.ring([0,16.32,0],[23,0,0],[0,0,23],.67,0xffc173,metal,12,.92,.25)
}
function sparks(m){
 m.egg([0,0,0],3.7,ivory,luminous,8,5)
 for(let i=0;i<21;i++){
   const a=TAU*i/21,r=7+13*(i%4)/3,z=sin(7.9*i)
   const ray=u=>[u*cos(a),u*sin(a),.53*z*u]
   m.rod(ray(r),ray(r*1.5),.84,i%3?gold:ivory,luminous,.22,4)
   if(i%3===0)m.star(ray(r*1.83),3,ivory,luminous,4,a)
 }
}
function steam(m){
 for(let j=0;j<2;j++){
   const trail=[]
   for(let i=0;i<=14;i++){
     const u=i/14
     trail.push([j*19-9+(3+2*u)*sin(7*u+3*j),20+(33+6*j)*u,4*cos(7*u+j)])
   }
   m.line(trail,1.03,ivory,cloth,4)
 }
}

export function seatMesh(id,width){
 const m=builder()
 if(id==='cup')cup(m)
 else if(id==='sparks')sparks(m)
 else if(id==='steam')steam(m)
 else if(id==='party-screen'){
   m.block([0,222,0],[318,216,132],edge)
   for(const d of [-1,1]){
     m.block([0,233,d*134],[283,146,4],wood)
     m.block([0,422,d*137],[301,7,5],bronze,metal)
     m.block([0,59,d*137],[301,7,5],bronze,metal)
     for(let i=-4;i<=4;i++)m.block([i*61,233,d*140],[6,155,4],edge)
   }
 }
 else if(id==='party-tray'){
   m.block([0,463,0],[362,12,129],edge)
   m.block([0,482,0],[369,8,137],bronze,metal)
   m.block([0,499,0],[366,10,135],wood)
   for(const d of [-1,1]){
     m.block([d*299,223,0],[22,225,98],wood)
     m.block([d*299,55,0],[25,12,100],bronze,metal)
   }
 }
 else bench(m,id,width)
 return m.build()
}
const vertex=`
layout(location=0) in vec3 coord;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 paint;
uniform mat4 vp,model;
uniform float scale;
out vec3 pos,N;
out vec4 ink;
void main(){
  vec4 world=model*vec4(coord*scale,1.);
  pos=world.xyz;N=mat3(model)*normal;ink=paint;
  gl_Position=vp*world;
}`
const fragment=`
in vec3 pos,N;
in vec4 ink;
uniform vec3 eye;
uniform float opacity;
layout(location=0)out vec4 color;
layout(location=1)out vec4 mark;
void main(){
  vec3 v=normalize(eye-pos),n=normalize(N);
  if(dot(n,v)<0.)n=-n;
  vec3 l=normalize(vec3(.4,-.27,.79)+v*.43);
  float ndl=dot(n,l);
  float rim=pow(1.-max(0.,dot(n,v)),3.);
  float spec=max(0.,dot(n,normalize(v+l)));
  vec3 c=ink.rgb*(.45+.19*smoothstep(.08,.2,ndl)+.31*max(0.,ndl));
  if(ink.a>.5)c+=vec3(.81,.58,.36)*(.44*pow(spec,33.)+.12*rim);
  else c+=vec3(.023,.046,.078)*rim;
  if(ink.a>2.5)c=ink.rgb*4.65;
  color=vec4(c,opacity);mark=vec4(0.,1.,0.,opacity);
}`
export function seatView(g,list){
 const meshes=new Map()
 const fixed=[...list,...outsideSeats].map(seat=>[seat,bodyMatrix([seat.base[0],seat.base[1],seat.base[2]+553*S],seat.yaw)])
 let program,prizes
 function draw(s,id,model,width=0,opacity=1,scale=S){
   if(opacity<=.01)return
   const {p,u}=program??=shader(g,vertex,fragment)
   const key=id+width
   let part=meshes.get(key)
   if(!part){
     const {vertices,solid}=seatMesh(id,width)
     part={vao:g.createVertexArray(),solid}
     g.bindVertexArray(part.vao)
     g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
     g.bufferData(g.ARRAY_BUFFER,vertices,g.STATIC_DRAW)
     for(const [slot,n,k] of [[0,3,0],[1,3,3],[2,4,6]]){
       g.enableVertexAttribArray(slot)
       g.vertexAttribPointer(slot,n,g.FLOAT,false,40,k*4)
     }
     meshes.set(key,part)
   }
   g.useProgram(p);g.bindVertexArray(part.vao)
   g.uniformMatrix4fv(u.vp,false,s.VP);g.uniformMatrix4fv(u.model,false,model)
   g.uniform3fv(u.eye,s.eye);g.uniform1f(u.opacity,opacity);g.uniform1f(u.scale,scale)
   g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL)
   g.disable(g.CULL_FACE);g.depthMask(opacity===1)
   if(opacity<1){
     g.enable(g.BLEND);g.blendEquation(g.FUNC_ADD)
     g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)
   }else g.disable(g.BLEND)
   g.drawArrays(g.TRIANGLES,0,part.solid)
 }
 return (s,f,body)=>{
   for(const [seat,m] of fixed){
     if(dist(s.eye,seat.base)>29||seat.outside&&seat.level>(f.teahouse?.level||1))continue
     draw(s,seat.finish,m,seat.width*1000,1,.001)
   }
   for(const q of f.party?.guests||[]){
     const seat=q.seat
     if(flat(f.walk.p,seat.base)<.63)continue
     const at=(forward,right,height)=>bodyMatrix(coords(seat.base,seat.yaw,forward,right,height+553*S),seat.yaw)
     if(!seat.outside)draw(s,seat.finish,at(0,0,0),seat.width*1000,1,.001)
     if(f.loop?.together&&q.body){
       const i=f.travellers?.find(person=>person.body3D===q.id)
       if(i?.teaCup){
         const pos=i.teaCup,m=bodyMatrix([pos[0],pos[1],pos[2]+553*S],i.yaw)
         draw(s,'cup',m,0,1,.0018)
         draw(s,'steam',transform(m,rigid([0,0,0],0,.53*sin(f.loop.teaTime*1.7),0)),0,.24,.0018)
         continue
       }
       if(!i)continue
     }
     const depth=q.body?.66:.265
     draw(s,'party-tray',at(depth,0,0),0,1,.001)
     if(!q.body)draw(s,'party-screen',at(depth,0,0),0,1,.001)
     draw(s,'cup',at(depth,.085,.55),0,1,.0018)
   }
   const prop=f.seat?.prop
   if(body&&prop?.opacity>.01){
     const {id,t,local,opacity}=prop,h=f.hero
     const model=transform(bodyMatrix(h.p,h.yaw,h.size),local)
     if(id==='cup'){
       draw(s,id,model,0,opacity)
       const mist=transform(model,rigid([.005*sin(2*t),.003*sin(3*t),0],0,.63*sin(1.7*t),0))
       draw(s,'steam',mist,0,.29*opacity)
     }else{
       prizes??=accessoryDraw(g)
       prizes(s,id,model,'',opacity)
       const tip=transform(model,rigid([0,117*S,0],0,t*1.38,t*2.27))
       draw(s,'sparks',tip,0,opacity,S*(.81+.18*sin(t*28)+.17*sin(t*12.7)))
     }
   }
   g.bindVertexArray(null);g.depthMask(true);g.disable(g.BLEND)
 }
}
