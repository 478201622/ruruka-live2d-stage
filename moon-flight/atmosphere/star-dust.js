import {position,smooth,rad} from '../sim.js'
import {shader} from '../pilot.js'

const knots=18
export const dustCount=86
// The flight engine already keeps six metres of exact turns and climbs.
// Distance sampling keeps the dust registered with the ribbon at any FPS.
// Frozen renders and reflected views never advance a second particle system.
export function dustPath(f,track=new Float32Array(4*knots)){
 const {free,travel,route,hero,photo}=f
 if(!free||!travel||photo?.landscape||!route?.samples?.length||!route.lengths?.length)return
 const strength=smooth((hero.flight-.05)/.38)
 const length=Math.min(5.74,route.total-route.lengths[0])
 if(!(strength>.001&&length>.52))return
 let side=hero.yaw*rad,previous
 for(let i=0;i<knots;i++){
   const d=length*i/(knots-1)
   const q=position(route,route.total-d),at=4*i
   if(previous){
     const x=previous[0]-q[0],y=previous[1]-q[1]
     if(Math.abs(x)+Math.abs(y)>.002){
       const turn=Math.atan2(x,y)-side
       side+=Math.atan2(Math.sin(turn),Math.cos(turn))
     }
   }
   track[at]=q[0];track[at+1]=q[1];track[at+2]=q[2];track[at+3]=side
   previous=q
 }
 return {track,length,strength:strength*smooth((length-.52)/1.12)}
}

const vertex=`
uniform mat4 vp;
uniform vec3 R,U,eye;
uniform float time,span,power;
uniform vec4 track[${knots}];
out vec2 uv;
out float fade,hue,glow;
void main(){
  int k=gl_VertexID;
  uv=vec2(k==0||k==2||k==4?-1.:1.,k==0||k==1||k==5?-1.:1.);
  float i=float(gl_InstanceID);
  vec3 dice=fract((i+.31)*vec3(.137,.109,.153));
  dice+=dot(dice,dice.yzx+17.125);
  dice=fract((dice.xxy+dice.yzz)*dice.zyx);
  float seed=dice.x;
  hue=dice.y;
  float phase=dice.z*6.2831853;
  float age=fract(.61803399*i+time*(.83+.35*seed));
  float d=age*span;
  float node=age*${knots-1}.;
  int j=min(int(node),${knots-2});
  vec4 sampleAt=mix(track[j],track[j+1],fract(node));
  float spin=phase+age*4.18+time*.76;
  vec2 side=vec2(cos(sampleAt.w),-sin(sampleAt.w));
  float dir=mod(i,2.)*2.-1.;
  float wide=dir*(.265+.31*age+.107*seed)+(.12+.21*age)*cos(spin);
  float height=-.32+.11*sin(6.*time-age*7.)+(.106+.36*age)*sin(spin)+.19*age;
  vec3 pos=sampleAt.xyz+vec3(side*wide,height);
  float reach=distance(pos,eye);
  float blink=.5+.5*sin(phase+time*(5.76+3.8*hue));
  glow=step(.887,seed)*(.21+.57*blink);
  fade=power*smoothstep(.44,1.08,d)*(1.-smoothstep(.63,1.,age));
  fade*=smoothstep(1.62,3.28,reach)*(1.-smoothstep(12.,22.,reach))*(.24+.72*blink);
  float size=(.048+.046*seed+.023*glow)*(.94-.31*age);
  gl_Position=vp*vec4(pos+(R*uv.x+U*uv.y)*size,1.);
}`

const fragment=`
in vec2 uv;
in float fade,hue,glow;
layout(location=0)out vec4 color;
void main(){
  float r=dot(uv,uv);
  vec3 tone=mix(vec3(.18,1.1,.87),vec3(.63,.33,1.38),hue);
  float spark=exp(-14.*r)+.13*exp(-5.*r);
  float flare=glow*exp(-abs(uv.x*uv.y)*22.-2.44*r);
  vec3 dust=tone*(spark+.54*flare)+vec3(.93,1.24,1.46)*(2.7*exp(-86.*r)+1.56*flare);
  color=vec4(dust*fade,0.);
}`

export function starDust(g){
 const {p,u}=shader(g,vertex,fragment)
 return (s,time,path,light)=>{
   g.useProgram(p)
   g.uniformMatrix4fv(u.vp,false,s.VP)
   g.uniform3fv(u.R,s.R);g.uniform3fv(u.U,s.U);g.uniform3fv(u.eye,s.eye)
   g.uniform4fv(u.track,path.track)
   g.uniform1f(u.span,path.length);g.uniform1f(u.power,path.strength)
   g.uniform1f(u.time,time)
   g.drawArraysInstanced(g.TRIANGLES,0,6,light?dustCount/2:dustCount)
 }
}
