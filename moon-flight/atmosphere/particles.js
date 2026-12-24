import {shader} from '../pilot.js'

const field=`
uniform mat4 vp;
uniform vec3 eye,hero,R,U;
uniform float time;
float dice(float i){
  vec3 p=fract(i*vec3(.1031,.1013,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
vec2 corner(){
  int j=gl_VertexID;
  return vec2(j==0||j==2||j==4?-1.:1.,j==0||j==1||j==5?-1.:1.);
}
`
function camera(g,program,s,time,hero){
 const {p,u}=program
 g.useProgram(p)
 g.uniformMatrix4fv(u.vp,false,s.VP)
 g.uniform3fv(u.eye,s.eye);g.uniform3fv(u.hero,hero)
 if(u.R)g.uniform3fv(u.R,s.R)
 if(u.U)g.uniform3fv(u.U,s.U)
 g.uniform1f(u.time,time)
}

const rainVertex=field+`
out vec2 local;
out float exposure,glint;
void main(){
  float id=float(gl_InstanceID)+1.;
  float variation=dice(id+18.);
  vec3 cloud=vec3(dice(id),dice(id+79.),dice(id+189.));
  vec3 speed=vec3(1.47,-.53,-5.-3.1*variation);
  vec3 fieldSize=vec3(17.,17.,9.8);
  vec3 origin=hero+vec3(0.,0.,1.6);
  vec3 delta=(fract(cloud+(time*speed-origin)/fieldSize)-.5)*fieldSize;
  vec3 centre=origin+delta;
  float d=distance(centre,eye);
  float fade=smoothstep(.87,2.14,d)*(1.-smoothstep(7.,12.,d));
  fade*=1.-smoothstep(.417,.497,max(abs(delta.x),abs(delta.y))/fieldSize.x);
  fade*=smoothstep(.38,.98,length(centre.xy-hero.xy));
  fade*=smoothstep(.012,.18,centre.z);
  local=corner();
  float bright=dice(id+55.);
  float width=(.0032+.00033*d)*(.72+.6*bright);
  vec3 tangent=normalize(speed);
  vec3 across=cross(tangent,centre-eye);
  across=length(across)>.001?normalize(across):R;
  vec3 pos=centre+across*local.x*width+tangent*local.y*(.077+.125*variation);
  gl_Position=vp*vec4(pos,1.);
  glint=bright;
  exposure=fade*(.19+.61*bright);
}`
const rainFragment=`
in vec2 local;
in float exposure,glint;
layout(location=0)out vec4 color;
void main(){
  float k=(1.-abs(local.x))*(1.-pow(local.y*local.y,1.6))*(.67+.33*local.y);
  vec3 tint=mix(vec3(.43,.56,.94),vec3(1.5,1.05,.54),smoothstep(.54,.92,glint));
  color=vec4(tint*(k*exposure),0.);
}`
export function sunShower(g){
 const program=shader(g,rainVertex,rainFragment)
 return (s,time,hero,light)=>{
   camera(g,program,s,time,hero)
   g.drawArraysInstanced(g.TRIANGLES,0,6,light?416:842)
 }
}

export const lanternCount=90
// One camera-facing sheet per lantern. A paper silhouette, ribs and the wick
// are shaded on that same quad; the soft halo consumes no second pass.
const lanternVertex=field+`
out vec2 sheet;
out float fade,warmth,facet;
void main(){
  float id=float(gl_InstanceID)+1.;
  // Low-discrepancy ground positions leave some lanterns just above the
  // roof line for street cameras; a quarter climb into the high sky.
  vec2 cell=fract(vec2(.75487766,.56984029)*id);
  vec2 wind=vec2(.21,-.13)*time+vec2(sin(time*.44+id),cos(time*.31+id))*.32;
  vec2 offset=(fract(cell+(wind-hero.xy)/95.)-.5)*95.;
  float lift=.32+.43*dice(id+28.);
  float low=max(3.8,hero.z-5.);
  float span=mod(id,4.)<1.?39.:17.;
  float phase=fract(dice(id+36.)+(lift*time-low)/span);
  vec3 pos=vec3(hero.xy+offset,low+span*phase);
  float d=distance(eye,pos);
  fade=smoothstep(3.6,7.1,d)*(1.-smoothstep(38.,47.,max(abs(offset.x),abs(offset.y))));
  fade*=smoothstep(.004,.07,phase)*(1.-smoothstep(.87,1.,phase));
  warmth=.88+.19*sin(id+time*2.7)+.074*sin(6.7*id+time*4.9);
  float spin=.084*sin(id+time*.63);
  facet=.52+.17*sin(time*.23+id);
  float scale=.83+.54*dice(id+135.);
  sheet=corner();
  vec2 k=vec2(sheet.x-spin*sheet.y,sheet.y+spin*sheet.x);
  gl_Position=vp*vec4(pos+(k.x*R+k.y*U)*scale,1.);
}`
const lanternFragment=`
in vec2 sheet;
in float fade,warmth,facet;
layout(location=0)out vec4 color;
void main(){
  vec2 p=sheet*vec2(4.28,2.76);
  float y=p.y+.071*p.x*p.x;
  float x=abs(p.x);
  float rim=.987-.098*y-.287*y*y;
  float edge=max(abs(y)-1.,x-rim);
  float aa=max(.012,.57*fwidth(edge));
  float paper=1.-smoothstep(-aa,aa,edge);
  float crease=1.-smoothstep(.0,.078+aa,abs(x-rim*facet));
  float top=1.-smoothstep(.85-aa,.91+aa,abs(y));
  float hot=exp(-(p.x*p.x*1.87+(y+.59)*(y+.59)*1.73));
  vec3 silk=mix(vec3(1.31,.165,.043),vec3(4.76,1.84,.34),hot);
  silk*=mix(.35,1.,top)*(1.-.21*crease)*(.82+.18*smoothstep(-.45,.76,p.x));
  float ember=exp(-34.*dot(p+vec2(0.,.85),p+vec2(0.,.85)));
  vec3 light=vec3(.52,.13,.026)*exp(-6.4*dot(sheet,sheet));
  vec3 c=silk*paper+light+ember*vec3(4.6,2.3,.82);
  color=vec4(c*warmth*fade,paper*fade);
}`

export function risingLanterns(g){
 const program=shader(g,lanternVertex,lanternFragment)
 return (s,time,hero)=>{
   camera(g,program,s,time,hero)
   g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA)
   g.drawArraysInstanced(g.TRIANGLES,0,6,lanternCount)
 }
}
