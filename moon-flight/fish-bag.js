// One fitted right fist on all three outfits. Solve in shoulder units, then
// hang the bag in the upright frame of the walker, independent of torso lean.
import {add,sub,unit,blend} from './sim.js'
import {cross,times,TAU} from './ornaments.js'
import {bodyMatrix,rigid,transform,matrix,shader} from './pilot.js'
import {attachHands,solveArm} from './gestures.js'
import {visitorPose} from './stance.js'

const {sin,cos,sqrt}=Math,scale=.00192
const hidden=new Set(['06c_staff'])
const palettes={
 gold:[[1,.16,.013],[1,.61,.05],[1,.77,.21]],
 sakura:[[1,.81,.7],[1,.32,.48],[.98,.056,.22]],
 ink:[[.035,.018,.073],[.14,.065,.23],[.54,.28,.108],4],
 koi:[[1,.90,.74],[1,.33,.13],[.96,.056,.018],1],
 moon:[[.74,.94,1],[.35,.53,1],[1,.80,.31]],
 star:[[.091,.097,.53],[.27,.45,.99],[1,.81,.15],2],
 mirror:[[.145,.89,.86],[.63,.31,.93],[.99,.94,.91],3]
}
const axis=(m,p)=>[0,1,2].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2])
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]

// Called once per exposed frame. Mirrors and all samples of an accumulated
// photograph share the same grasp, waterline and tail beat.
export function carryFish(frame,closet,fish,busy=false){
 const {hero:h,walk,photo}=frame
 if(!fish||!walk||busy||closet.grip!=='free'||walk.audition||frame.trial||
    photo?.landscape||!h.gait||h.flight||h.gait.action?.weight||h.gait.landing)return null
 const {armMotion,phase=0,time=0,turn=0}=h.gait
 const {amount:w=0,run=0}=armMotion||h.gait
 const a=TAU*phase-.08+.52*run,step=-w*cos(a)
 const key=visitorPose(h,closet.id,'free')
 // A little bend and a short swing keep the full bag clear of the skirt.
 // The walking solver already filters arm motion through starts and stops.
 const daily=closet.id==='daily',inside=Math.max(0,turn)
 const x=-(daily?153+23*w:175+14*w)-9*w*run
 const z=16+sin(time*1.76)*2+(31+3*run)*w+16*inside+(13+6*run)*step
 const reach=208+(1-w)*sin(time*1.96)-(5+6*run)*w
 const wrist=[x,-sqrt(reach*reach-(x+63)**2-(z+18)**2),z]
 const arm=solveArm(-1,wrist,fore=>blend(fore,[-.24,-1,.073],.57-.055*w*run),[1,-.12,-.38],false,[-.75,-.11,-1])
 arm.val=[0,0,0,0,0];arm.socket=true
 const arms=attachHands({...key.pose},{'-1':arm,1:key.joints.Left},0,key.blink,key.mouth)
 const recital={...key,...arms,cape:[arms.cape[0],key.cape[1]]}

 // The glTF's Right grip runs along local X, 97 units above the Body
 // pivot plus the arm chain. Its bore centre is common to the three rigs.
 const b=key.pose.Body,[dx,dy,dz]=b.t
 const body=rigid([dx,566*scale+dy,dz],b.x,b.y,b.z)
 const [X,Y,Z]=arm.palm
 const anchor=add(add(add(add(wrist,[0,97,0]),X,9.72),Y,22.89488),Z,11.89903)
 const grip=add(body.subarray(12,15),axis(body,times(anchor,scale)))
 const t=time+(photo?.drift||0)
 // Lag behind the hand by a fifth of a stride. On the inside of a
 // turn, let the load swing forward clear of the long curls.
 const pitch=.017*sin(t*2.26)-.119*inside+w*(-.056+.087*run+(.082+.085*run)*cos(a-1.31))
 const roll=(daily?-.036:-.056)+.012*cos(t*1.89)+w*(.032*sin(a-.64)-.038*(1-run))-.03*turn
 const local=rigid(grip,pitch,.19+.13*sin(t*1.46)+.045*step,roll)
 const model=transform(bodyMatrix(h.p,h.yaw,h.size||1.07),local)
 const bore=axis(body,X)
 const handle=[0,4,8].map(i=>dot(bore,local.subarray(i,i+3)))
 // Counter the bag's lean. Only a small delayed ripple reaches the surface.
 const water=[-local[1]+.014*sin(2.7*t),-local[9]+w*.069*sin(a-2.05)]
 // Lengthen the loop past the train and long hair of the formal outfits.
 return {recital,hidden,model,handle,water,t,drop:daily?159:295,species:fish.species,swim:fishSwim(t,water)}
}

// Interpolate between the level of the bag floor and the sloping water
// surface. Near each end of the stroke the head levels before the tail.
export function fishSwim(t,water){
 const phase=t*1.08+.34*sin(.62*t)
 const lift=sin(phase),rise=lift*(1.23-.23*lift*lift),stroke=cos(phase)
 // Reserve room for fins and bubbles as the water tilts on a turn.
 const gain=1-water[0]**2-water[1]**2
 const pitch=.16*gain*stroke*(1-.33*lift*lift)
 const a=.18+.46*sin(t*1.73),s=sin(pitch),c=cos(pitch)
 const k=.5+.5*rise,up=unit([-water[0]*k,1,-water[1]*k])
 const side=unit(cross([cos(a),0,sin(a)],up)),axis=cross(up,side)
 const nose=add(times(axis,c),up,s),back=add(times(up,c),axis,-s)
 const x=5*sin(t*1.13),z=3*cos(t*1.46)
 const centre=[x,-248+14*rise*gain+k*(water[0]*x+water[1]*z),z]
 const tail=[3.2*cos(phase-.52),9+4*stroke*stroke]
 return {model:matrix(nose,back,side,centre),tail}
}

// One static mesh in millimetres. Material IDs distinguish the cord, glass,
// fish and its ornaments without a separate draw for each small detail.
const grip=0,cord=1,brass=2,silk=3,body=4,fin=5,eye=6,spot=7,pearl=8,film=9,surface=10,bubble=11
export function bagMesh(){
 const data=[]
 function tile(a,b,c,d,kind){
   for(const v of [a,b,c,c,d,a])data.push(...v,kind)
 }
 function tube(path,r,kind,n=10,up=[1,0,0]){
   let last
   for(let i=0;i<=n;i++){
     const t=i/n,p=path(t),along=unit(sub(path(Math.min(t+.001,1)),path(Math.max(t-.001,0))))
     const x=unit(cross(along,up)),y=cross(along,x)
     const row=[]
     for(let j=0;j<6;j++){
       const a=TAU*j/6,N=add(times(x,cos(a)),y,sin(a))
       row.push([...add(p,N,r),...N])
     }
     if(last)for(let j=0;j<6;j++){
       const k=(j+1)%6
       tile(last[j],last[k],row[k],row[j],kind)
     }
     last=row
   }
 }
 function oval([x,y,z],[w,h,d],kind,n=12){
   let last
   for(let i=0;i<=n/2;i++){
     const a=TAU*i/n,k=sin(a),row=[]
     for(let j=0;j<n;j++){
       const b=TAU*j/n,u=k*cos(b),v=cos(a),r=k*sin(b)
       row.push([x+w*u,y+h*v,z+d*r,...unit([u/w,v/h,r/d])])
     }
     if(last)for(let j=0;j<n;j++){
       const k=(j+1)%n
       tile(last[j],last[k],row[k],row[j],kind)
     }
     last=row
   }
 }

 // A doubled vermilion cord through the palm, a gold binding over
 // gathered film, two loops and short trailing ends of the bow.
 tube(t=>[0,0,96*t-48],4.1,grip,1)
 for(const s of [-1,1]){
   tube(t=>[0,-104*t,s*(48*(1-t)+4*sin(t*Math.PI))],2.95,cord,6)
   tube(t=>[s*41*sin(Math.PI*t),-101+12*sin(TAU*t)+11*sin(Math.PI*t),18-6*sin(TAU*t)],3.5,silk,16,[0,0,1])
   tube(t=>[s*(8+24*t+3*sin(t*TAU)),-101-34*t,18+18*t],3.4,silk,9)
 }
 for(const [height,r,kind] of [[-98,15,brass],[-104,17,silk],[-109,19,brass]])
   tube(t=>[r*cos(t*TAU),height,r*sin(t*TAU)],3.6,kind,18,[0,1,0])
 oval([0,-102,20],[10,10,7],brass)
 oval([0,-102,26],[6,6,3],silk)

 // The head, gills and eyes turn together. Only the paired caudal lobes
 // and fins flex beyond the waist. Both sides carry the same markings.
 oval([17,0,0],[42,26,21],body,24)
 for(const s of [-1,1]){
   const bulge=[41,5,s*15]
   oval(bulge,[9,10,6],spot)
   oval([42,5,s*18],[7,8,5],eye)
   oval([44,8,s*22],[2.6,2.7,1.9],pearl,8)
   oval([8,-6,s*19],[13,7,4],fin)
   let last
   for(let k=0;k<=15;k++){
     const t=k/15,q=sin(t*Math.PI)
     const r=1+12*sqrt(q),x=-14-54*t,y=s*(2+23*t+2*q),z=s*11*t
     const top=[x-r*.25,y+r,z,0,.45,1],low=[x+r*.25,y-r,z,0,-.45,1]
     if(last)tile(...last,low,top,fin)
     last=[top,low]
   }
 }
 oval([6,21,0],[15,10,3.6],fin)
 oval([61,15,0],[3.4,3.4,3.4],bubble,8)
 oval([56,28,1],[2.1,2.1,2.1],bubble,8)
 const solid=data.length/7

 // Radial profile and narrow pleats under the knot. The waterline lies
 // on a straight section so the top surface can tilt without poking out.
 const profile=[
   [-67,35,6],[-81,22,4],[-99,13,2],[-111,19,3],[-128,39,4.6],
   [-156,65,3.2],[-171,76,1.4],[-204,91,1],[-241,98,1.6],
   [-275,98,2],[-295,95,3],[-304,79,3],[-308,48,2],[-309,0,0]
 ]
 const count=48
 let last
 for(const [i,[h,r,w]] of profile.entries()){
   const [y0,r0]=profile[i-1]||profile[i],[y1,r1]=profile[i+1]||profile[i]
   const row=[]
   for(let k=0;k<count;k++){
     const a=TAU*k/count,b=8*a+.018*h
     const pinch=cos(b)+.37*sin(5*a)
     const radius=r+w*pinch,edge=h===-67?4*pinch:0
     const fold=a+w*.058*sin(b)
     row.push([radius*cos(a),h+edge,radius*sin(a)*.88,...unit([cos(fold),(r1-r0)/(y0-y1),sin(fold)/.88])])
   }
   if(last)for(let k=0;k<count;k++){
     const j=(k+1)%count
     tile(last[k],last[j],row[j],row[k],film)
   }
   last=row
 }
 const lid=data.length/7
 const centre=[0,-188,0,0,1,0],rim=a=>[83*cos(a),-188,73*sin(a),0,1,0]
 for(let k=0;k<count;k++)for(const v of [centre,rim(k*TAU/count),rim((k+1)*TAU/count)])data.push(...v,surface)
 return {vertices:new Float32Array(data),solid,lid}
}

const vertex=`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in float material;
uniform mat4 model,vp,swim;
uniform vec3 handle;
uniform vec2 water,tail;
uniform float t,drop;
uniform highp int pattern;
out vec3 N,P,local;
out float level;
flat out int kind;
void main(){
  vec3 q=pos,n=normal;
  kind=int(material);
  if(kind<=1)q+=(handle-vec3(0.,0.,1.))*q.z;
  if((kind>=4&&kind<=8)||kind==11){
    if(pattern==4&&kind>=6&&kind<=8){
      vec3 pivot=vec3(41.,5.,15.*sign(q.z));
      q=pivot+(q-pivot)*1.35;
    }
    if(kind==11)q.xy+=vec2(2.4*sin(t*3.),3.2*sin(t*2.4));
    q.yz+=smoothstep(9.,65.,-q.x)*tail*vec2(1.,sin(t*7.32+.029*q.x));
    q=(swim*vec4(q,1.)).xyz;n=mat3(swim)*n;
  }
  if(kind==10){
    q.xz/=1.+.00547*dot(q.xz,water);
    q.y+=dot(q.xz,water);
  }
  level=q.y+188.-dot(q.xz,water);
  local=pos;
  if(kind>0)q.y-=drop*(kind==1?-q.y/104.:1.);
  P=(model*vec4(q*.001,1.)).xyz;
  N=mat3(model)*n;
  gl_Position=vp*vec4(P,1.);
}`
const fragment=`
in vec3 N,P,local;
in float level;
flat in int kind;
uniform vec3 eye,base,fin,spot;
uniform highp int pattern;
layout(location=0) out vec4 color;
layout(location=1) out vec4 mark;
float oval(vec2 p,vec2 r){
  float d=length(p/r),w=clamp(.56*fwidth(d),.01,.55);
  return 1.-smoothstep(1.-w,1.+w,d);
}
void main(){
  vec3 n=normalize(N),v=normalize(eye-P);
  float angle=dot(n,v),rim=1.-abs(angle);
  if(angle<0.)n=-n;
  vec3 sun=normalize(vec3(.62,-.4,.78));
  float key=dot(n,sun),shine=max(0.,dot(n,normalize(v+sun)));
  vec3 ice=vec3(.65,1.35,1.56);
  if(kind==9||kind==10){
    mark=vec4(0.);
    if(kind==10){
      color=vec4(vec3(.16,.94,1.16),.17+.14*rim);
      return;
    }
    float d=clamp(fwidth(level)*.65,.5,8.);
    float line=1.-smoothstep(1.-d,2.+d,abs(level));
    float wet=1.-smoothstep(-d,d,level);
    float edge=smoothstep(.55,.96,rim);
    float glint=smoothstep(.976,.998,shine);
    float seam=1.-smoothstep(1.,4.+d,abs(local.y+301.));
    float lip=smoothstep(-76.,-70.,local.y);
    float moon=edge*.78+glint*.56+.91*line+seam*.34+lip*.4;
    vec3 c=mix(vec3(.48,.59,.85),vec3(.025,.47,.75),wet)+ice*moon;
    float a=.075+wet*.107+moon*.72;
    color=vec4(c,min(.92,a)*(angle<0.?.62:1.));
    return;
  }
  vec3 c=vec3(.82,.031,.069);
  if(kind==2)c=vec3(1.,.54,.059);
  if(kind==3)c=vec3(.969,.063,.18);
  if(kind==4){
    vec2 p=local.xy;
    c=mix(base,fin,.44*smoothstep(4.,27.,p.y));
    c=mix(c,vec3(1.,.89,.71),.48*smoothstep(8.,27.,-p.y));
    float spots=oval(p-vec2(19.,10.),vec2(8.,10.))+oval(p-vec2(-3.,-4.),vec2(6.,8.));
    if(pattern==1){
      spots+=oval(p-vec2(34.,22.),vec2(14.,12.));
      c=mix(c,vec3(.046,.024,.066),oval(p-vec2(9.,1.),vec2(7.,8.)));
    }else if(pattern==2){
      vec2 a=abs(p-vec2(15.,2.));
      float r=a.x+a.y*.69+2.1*sqrt(a.x*a.y);
      float w=clamp(fwidth(r)*.56,.5,6.);
      spots=1.-smoothstep(11.-w,11.+w,r)+oval(p-vec2(-5.,10.),vec2(3.));
    }else if(pattern==3){
      spots=oval(p-vec2(13.,4.),vec2(12.))*(1.-oval(p-vec2(18.,8.),vec2(11.)));
    }
    c=mix(c,spot,clamp(spots,0.,1.));
    vec2 lip=vec2(local.z,local.y+4.-.045*local.z*local.z);
    c=mix(c,vec3(.22,.018,.025),step(48.,p.x)*oval(lip,vec2(6.,1.2)));
  }
  if(kind==5){
    float stripes=.5+.5*sin(local.y*.79+.11*local.x);
    c=mix(base,fin,.78+.18*stripes);
  }
  if(kind==6)c=vec3(.012,.004,.028);
  if(kind==7)c=spot;
  if(kind==8||kind==11)c=vec3(1.);
  c*=.67+.22*key+.19*smoothstep(.03,.07,key);
  c+=vec3(.89,.72,.54)*(.088*rim*rim+(kind<=3?.68:.12)*pow(shine,40.));
  color=vec4(c,1.);
  mark=vec4(0.,1.,0.,1.);
}`

export function fishBag(g){
 const {p,u}=shader(g,vertex,fragment)
 const {vertices,solid,lid}=bagMesh(),vao=g.createVertexArray()
 g.bindVertexArray(vao)
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer())
 g.bufferData(g.ARRAY_BUFFER,vertices,g.STATIC_DRAW)
 for(const [k,size,offset] of [[0,3,0],[1,3,12],[2,1,24]]){
   g.enableVertexAttribArray(k)
   g.vertexAttribPointer(k,size,g.FLOAT,false,28,offset)
 }
 g.bindVertexArray(null)
 return (s,bag)=>{
   const {species}=bag
   const [base,fin,spot,pattern=0]=Object.hasOwn(palettes,species)?palettes[species]:palettes.gold
   g.useProgram(p);g.bindVertexArray(vao)
   g.uniformMatrix4fv(u.vp,false,s.VP);g.uniformMatrix4fv(u.model,false,bag.model)
   g.uniformMatrix4fv(u.swim,false,bag.swim.model);g.uniform2fv(u.tail,bag.swim.tail)
   g.uniform3fv(u.eye,s.eye);g.uniform3fv(u.handle,bag.handle)
   g.uniform2fv(u.water,bag.water);g.uniform1f(u.t,bag.t);g.uniform1f(u.drop,bag.drop)
   g.uniform3fv(u.base,base);g.uniform3fv(u.fin,fin);g.uniform3fv(u.spot,spot)
   g.uniform1i(u.pattern,pattern)
   g.enable(g.DEPTH_TEST);g.depthMask(true);g.disable(g.BLEND);g.disable(g.CULL_FACE)
   g.drawArrays(g.TRIANGLES,0,solid)
   // Lay the water surface between the far and near sides of the film.
   g.enable(g.BLEND);g.blendEquation(g.FUNC_ADD)
   g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA)
   g.depthMask(false);g.enable(g.CULL_FACE);g.cullFace(s.mirror?g.BACK:g.FRONT)
   g.drawArrays(g.TRIANGLES,solid,lid-solid)
   g.disable(g.CULL_FACE);g.drawArrays(g.TRIANGLES,lid,vertices.length/7-lid)
   g.enable(g.CULL_FACE);g.cullFace(s.mirror?g.FRONT:g.BACK)
   g.drawArrays(g.TRIANGLES,solid,lid-solid)
   g.cullFace(g.BACK);g.disable(g.CULL_FACE);g.disable(g.BLEND);g.depthMask(true)
   g.bindVertexArray(null)
 }
}
