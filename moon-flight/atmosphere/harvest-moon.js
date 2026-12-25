import {shader} from '../pilot.js'

// Use the same direction and HDR transfer curve as the harbour panorama.
// The narrow patch changes the disc's angular diameter in both real and
// reflected views. An additive difference preserves clouds and the aurora.
export const moonAxis=[-.33667,-.87219,.35497]
export function harvestScale(weight,light){
 return 1+.25*Math.max(0,Math.min(1,weight||0))*
   (1-Math.max(0,Math.min(1,(light?.[0]||0)+(light?.[1]||0))))
}

const vertex=`
uniform vec3 axis;
uniform mat4 vp;
out vec3 offset;
void main(){
  int i=gl_VertexID;
  vec2 p=vec2(i==0||i==2||i==4?-1.:1.,i==0||i==1||i==5?-1.:1.);
  vec3 E=normalize(vec3(axis.y,-axis.x,0.));
  vec3 N=cross(E,normalize(axis));
  offset=(p.x*E+p.y*N)*.177;
  gl_Position=vp*vec4(normalize(axis)+offset,0.);
  gl_Position.z=gl_Position.w;
}`
const fragment=`
in vec3 offset;
uniform vec3 axis;
uniform float magnification,pass;
uniform sampler2D panorama;
layout(location=0)out vec4 color;
vec3 moonAt(vec3 direction){
  vec3 d=normalize(direction);
  vec2 uv=vec2(.5+atan(d.x,d.y)*.159154943,(.5-asin(d.z)*.318309886)*(4096./2176.));
  vec3 sky=textureLod(panorama,uv,0.).rgb;
  return pow(sky*(255./174.),vec3(3.4));
}
void main(){
  float r=length(offset);
  if(r>=.176)discard;
  vec3 centre=normalize(axis);
  float radius=atan(r);
  float enlarged=tan(radius/magnification);
  float remap=mix(enlarged,r,smoothstep(.101,.174,r));
  vec3 target=moonAt(centre+offset*(remap/max(.0000001,r)));
  vec3 delta=target-moonAt(centre+offset);
  color=vec4(max(delta*pass,vec3(0.)),0.);
}`

export function harvestMoon(g){
 const {p,u}=shader(g,vertex,fragment)
 return (s,map,factor)=>{
   g.useProgram(p)
   g.uniformMatrix4fv(u.vp,false,s.VP)
   g.uniform3fv(u.axis,moonAxis)
   g.uniform1f(u.magnification,factor)
   g.activeTexture(g.TEXTURE0)
   g.bindTexture(g.TEXTURE_2D,map)
   g.uniform1i(u.panorama,0)
   // Separate the signed difference for normalized as well as HDR targets.
   g.blendFunc(g.ONE,g.ONE)
   g.blendEquation(g.FUNC_REVERSE_SUBTRACT)
   g.uniform1f(u.pass,-1)
   g.drawArrays(g.TRIANGLES,0,6)
   g.blendEquation(g.FUNC_ADD)
   g.uniform1f(u.pass,1)
   g.drawArrays(g.TRIANGLES,0,6)
 }
}
