import {shader} from '../pilot.js'

const noise=`
float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.113,.103,.0973));
  q+=dot(q,q.yzx+31.73);
  return fract((q.x+q.y)*q.z);
}
float field(vec2 p){
  vec2 cell=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash(cell),hash(cell+vec2(1,0)),u.x),
    mix(hash(cell+vec2(0,1)),hash(cell+1.),u.x),u.y);
}
`
const skyVertex=`
uniform vec3 F,R,U;
uniform vec2 invLens,jitter;
out vec3 ray;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
  vec2 xy=(p-jitter)*invLens;
  ray=F+R*xy.x+U*xy.y;
  gl_Position=vec4(p,1.,1.);
}`
const curtain=`
vec3 aurora(float a,float z,float layer){
  float t=time*.17+layer*3.1;
  float drift=a+.032*t;
  float fringe=.065*sin(3.*drift+t)+.037*sin(7.*drift-.57*t)+.019*sin(11.*drift-1.71*t);
  float edge=.212+.194*layer+fringe+.055*sin(4.*a-t);
  float h=z-edge;
  float centre=smoothstep(-.012,.042,h)*exp(-max(h,0.)*9.);
  float fog=exp(-abs(h-.057)*6.2);
  float warp=a+.09*z+.021*sin(14.*a+1.4*t)+.03*sin(8.*a-t);
  vec2 path=vec2(cos(warp),sin(warp));
  float lobe=field(7.*path+vec2(.15*t,layer*2.1));
  float fold=field(26.*path+vec2(.46*t,-.19*t));
  float thread=field(133.*path+vec2(-.23*t,.27*t));
  float haze=.19+.76*lobe+.39*fold;
  float striation=.66+.52*thread+.18*sin(189.*warp+t);
  vec3 green=vec3(.063,.76,.57);
  vec3 blue=vec3(.064,.37,.94);
  vec3 purple=vec3(.53,.152,.97);
  vec3 tone=mix(green,blue,smoothstep(.01,.14,h));
  tone=mix(tone,purple,clamp(smoothstep(.09,.24,h)+.55*layer,0.,1.));
  float intensity=(.51*centre+.12*fog)*striation*haze;
  intensity*=.55+.45*sin(a*2.+.36*t+layer*1.3);
  return tone*intensity;
}`
const skyFragment=`
in vec3 ray;
uniform float time;
uniform int mode;
layout(location=0)out vec4 color;
${noise}
${curtain}
void main(){
  vec3 d=normalize(ray);
  float z=clamp(d.z,0.,1.);
  float mist=exp(-z*5.1);
  vec3 c;
  if(mode==1){
    float a=atan(d.y,d.x);
    c=aurora(a,z,0.)+aurora(a,z,1.)*.68;
    c*=smoothstep(.032,.103,z)*(1.-smoothstep(.76,.99,z));
    c+=vec3(.004,.016,.041)*mist;
  }else if(mode==2){
    c=vec3(.003,.062,.096)*mist;
  }else if(mode==3){
    vec2 p=d.xy/(.38+z);
    float sun=field(p*2.+time*.018);
    c=mix(vec3(.067,.028,.074),vec3(.176,.09,.028),sun)*(.25+mist);
  }else{
    c=vec3(.114,.045,.012)*mist;
  }
  color=vec4(c,0.);
}`

const modes={aurora:1,tears:2,fox_rain:3,lantern_rain:4}
export function skyCurtain(g){
 const {p,u}=shader(g,skyVertex,skyFragment)
 return (s,time,id)=>{
   g.useProgram(p)
   g.uniform3fv(u.F,s.F);g.uniform3fv(u.R,s.R);g.uniform3fv(u.U,s.U)
   g.uniform2fv(u.invLens,s.invl);g.uniform2fv(u.jitter,s.jitter)
   g.uniform1i(u.mode,modes[id]);g.uniform1f(u.time,time)
   g.drawArrays(g.TRIANGLES,0,3)
 }
}

const waterFragment=`
in vec3 pos;
uniform float time;
uniform sampler2D shore;
uniform vec3 eye,hero;
layout(location=0)out vec4 color;
${noise}
void main(){
  vec2 p=pos.xy;
  float distanceToEye=distance(pos,eye);
  if(distanceToEye>86.)discard;
  vec3 bank=texture(shore,(p+vec2(192.,152.))/vec2(384.,432.)).rgb;
  if(bank.r>.7)discard;
  float shoreward=1.-smoothstep(.0,1.,bank.b);
  float t=time*.48;
  vec2 drift=vec2(t*.162,-t*.22);
  vec2 swell=vec2(field(.21*p+drift),field(.25*p.yx-drift*.87))-.5;
  vec2 q=p+swell*.75;
  float patches=field(q*.157-drift*.57);
  float swellLight=field(q*1.72+drift*.85);
  float detail=field(q*5.7+drift);
  float streaks=sin(q.y*3.77+q.x*1.9+5.*patches-t*1.84);
  float foam=pow(.5+.5*streaks,6.)*(.21+.89*swellLight);
  float flicker=pow(smoothstep(.52,.975,detail),3.);
  float atom=hash(floor(q*9.4+drift));
  float point=exp(-dot(fract(q*9.4+drift)-.5,fract(q*9.4+drift)-.5)*19.);
  float dust=point*smoothstep(.81,.975,atom)*(.32+.68*pow(.5+.5*sin(time*2.+atom*42.),2.));
  float nearGate=1.-smoothstep(4.,28.,distanceToEye);
  float weight=(.17+.52*shoreward)*(.19+.86*patches);
  float life=(.14+.78*foam+.75*flicker+2.36*dust*nearGate)*weight;
  // Local, irregular blooms broaden and dissolve amongst the strands.
  vec2 cell=floor(p*.33),v=fract(p*.33)-.5;
  float seed=hash(cell+78.);
  float phase=fract(.196*time+seed*5.);
  float d=length(v)-.034-.367*phase+.012*(swellLight-.5);
  float crest=exp(-abs(d)*104.)+.45*exp(-abs(d+.031)*162.);
  life+=crest*.76*sin(phase*3.14159)*smoothstep(.51,.84,seed)*nearGate;
  float separation=length(p-hero.xy);
  float wave=fract(.73*time);
  float ring=exp(-abs(separation-wave*1.23)*38.);
  life+=ring*.69*(1.-wave)*(1.-smoothstep(1.21,1.8,hero.z));
  vec3 tint=mix(vec3(.012,.146,.85),vec3(.032,.86,1.33),swellLight);
  tint+=vec3(.25,.74,.74)*dust;
  float fade=(1.-smoothstep(49.,86.,distanceToEye))*(1.-smoothstep(.21,.72,bank.r));
  color=vec4((tint*life+vec3(.0,.023,.081))*fade,0.);
}`
// Use the same two folds as the dome, sampled along reflected view rays.
// A long swell and shorter capillary waves break the colours into strands.
// The existing mirrored sky supplies the smooth, low-frequency reflection.
const auroraFragment=`
in vec3 pos;
uniform float time;
uniform sampler2D shore;
uniform vec3 eye;
layout(location=0)out vec4 color;
${noise}
${curtain}
void main(){
  vec2 p=pos.xy;
  vec3 ray=pos-eye;
  float d=length(ray);
  if(d>124.)discard;
  vec3 bank=texture(shore,(p+vec2(192.,152.))/vec2(384.,432.)).rgb;
  if(bank.r>.7)discard;
  float t=.39*time;
  float n=field(.43*p+vec2(t,-.48*t));
  float grain=field(p*vec2(2.15,6.6)-vec2(t*1.47,t*.81));
  float swell=sin(p.x*1.32+p.y*3.52+3.1*n-1.51*t);
  float micro=sin(p.y*13.27-p.x*6.61+6.3*grain+3.1*t);
  float crest=.53*swell+.47*micro;
  vec3 r=ray/max(d,.0001);
  float z=clamp(-r.z+.051*crest+.136*(n-.5),.016,.98);
  float a=atan(r.y,r.x)+.029*(grain-.5);
  vec3 tint=aurora(a,z,0.)+.96*aurora(a,z,1.);
  float lateral=sin(a*4.+z*13.+1.9*n-.46*t);
  vec3 haze=mix(vec3(.022,.48,.39),vec3(.35,.119,.68),.5+.5*lateral);
  float broad=smoothstep(-.47,.89,sin(z*24.+sin(a*8.)*1.94+1.4*n+.68*t));
  float broken=.22+.74*pow(max(.0,.5+.5*crest),2.1)+.61*grain;
  float edge=(1.-smoothstep(.17,.69,bank.r))*(1.-smoothstep(73.,124.,d));
  float fade=edge*smoothstep(.008,.06,-r.z)*(1.-smoothstep(.74,.98,z));
  color=vec4((tint*.67+haze*(.031+.096*broad))*broken*fade,0.);
}`

// Reuse the ocean's actual triangle and invariant clip-space transform.
// A separately clipped, slightly raised plane can lose whole scanlines
// to depth rounding when the camera turns. LEQUAL now passes on the same
// samples as the sea and still respects decks, lamps and people in front.
function harbourFilm(g,shore,oceanVert,fragment){
 const {p,u}=shader(g,'precision highp int;\nuniform mat4 VP;\n'+oceanVert,fragment)
 return (s,time,hero)=>{
   g.useProgram(p)
   g.uniformMatrix4fv(u.VP,false,s.VP)
   g.uniform1f(u.time,time)
   g.uniform3fv(u.eye,s.eye)
   if(u.hero)g.uniform3fv(u.hero,hero)
   g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,shore)
   g.uniform1i(u.shore,3)
   g.drawArrays(g.TRIANGLES,0,3)
   g.activeTexture(g.TEXTURE0)
 }
}
export const blueTears=(g,shore,vert)=>harbourFilm(g,shore,vert,waterFragment)
export const auroraWater=(g,shore,vert)=>harbourFilm(g,shore,vert,auroraFragment)
