// Moonlit sand and breaking water share one polar patch of the original
// harbour. The water level drops here only, from 26 cm to an ankle-deep
// film. It flattens to sea level beyond the last line of foam.
import {shader} from '../pilot.js'
import {tidePoint,tideWorld,sandHeight} from './tide-sites.js'

const vertex=`
layout(location=0) in vec4 vertex;
layout(location=1) in vec2 local;
uniform mat4 vp;
uniform float t,ebb;
out vec2 sea;
out vec3 world;
out float level,radius;
void main(){
 vec2 x=local;
 float r=vertex.w;
 float pulse=sin(1.61*t-.88*x.x+.65*x.y)+.51*sin(.717*t+2.45*x.y+1.42*x.x);
 float wave=sin(t*2.063+33.*r+sin(t*.81+x.x-x.y)*.84);
 float crest=.041+.0081*pulse+.0078*wave;
 float incoming=(1.-ebb)*(.224+.012*wave);
 float rim=1.-smoothstep(.845,1.024,r);
 float surface=.0017+rim*(crest+incoming+.018*smoothstep(.51,.811,r));
 float h=vertex.z;
 sea=x;
 world=vec3(vertex.xy,mix(max(h,surface),.0021,smoothstep(.903,.996,r)));
 level=surface-h;
 radius=r;
 gl_Position=vp*vec4(world,1.);
}`

const fragment=`
uniform sampler2D reflection;
uniform vec2 resolution,gate;
uniform vec3 eye;
uniform float t,ebb,sun;
uniform vec4 footprint[16];
uniform int stepCount;
in vec2 sea;
in vec3 world;
in float level,radius;
layout(location=0)out vec4 color;
layout(location=1)out vec4 mark;
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
 p3+=dot(p3,p3.yzx+19.19);return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);
 u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
            mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float bell(float a){return exp(-a*a);}
void main(){
 vec2 q=sea;
 float distanceToEye=length(eye-world);
 vec3 v=(eye-world)/max(.01,distanceToEye);
 // The atmospheric film is 13 mm above the original ocean and drawn
 // after the town. Stipple the depth at the drifting edge, so the final
 // transparent grains let its blue foam through, not a dark alpha seam.
 float edge=1.-smoothstep(.823,.985,radius);
 if(edge<.002||hash(floor(q*281.71))>edge)discard;
 float a=noise(q*1.14+vec2(.184*t,.21*t));
 float b=noise(q*3.23+vec2(-.211*t,.047*t));
 vec2 wave=vec2(sin(9.*q.y+7.*a+t),cos(6.1*q.x+4.*b-1.33*t));
 float swell=.0023*wave.x+.0031*wave.y;
 float d=level+swell;
 float near=1.-smoothstep(13.,36.,distanceToEye);
 float light=0.;
 // Touchdowns share a fixed uniform budget. No per-step draw calls or lamps.
 for(int i=0;i<16;i++){
   if(i>=stepCount)break;
   vec4 stamp=footprint[i];
   float r=length(q-stamp.xy),age=stamp.z;
   if(r>1.97)continue;
   float front=r-age*(1.492-.331*age);
   float size=front*(22.-age*4.14);
   float k=stamp.w*exp(-age*1.981)*smoothstep(0.,.042,age);
   light+=k*(1.32*bell(size)+.433*bell(size+3.)+.234*bell(size+6.1));
   d+=k*.0116*sin(size*2.)*bell(size*.24);
   wave+=k*(q-stamp.xy)*bell(size*.931)*1.143;
 }
 // A thin silver lip, darker falling water and broken cyan wash. Vary
 // run-up around the coves instead of drawing concentric rings on land.
 float seaMix=smoothstep(-.009,.029,d);
 float moist=smoothstep(-.098,-.008,d);
 float foam=bell((d-.001)*234.)*(.051+.241*a+.121*b);
 float run=radius+sin(q.x*.961-q.y*.293+t*.77)*.013+.019*(b-.5);
 float lip=.844+.052*sin(t*1.819+q.y*.82)+.019*wave.y;
 float pearl=bell((run-lip)*114.)+.41*bell((run-lip-.059)*95.);
 foam+=pearl*(.134+.716*b)*(.31+.69*ebb);
 float fine=noise(q*24.148+wave*.203+t*.225);
 float stardust=hash(floor(q*103.));
 float sandNoise=noise(q*3.144);
 float stripes=sin(31.74*q.x+7.549*q.y+21.*sandNoise+13.368*a);
 float streak=.66+.16*stripes+.12*sin(19.*q.x-6.6*q.y+11.*sandNoise);
 vec3 sand=mix(vec3(.243,.218,.262),vec3(.517,.354,.226),noise(q*.783));
 sand*=.851+.219*streak+.129*(stardust-.5)*near+.148*(sandNoise-.5);
 sand*=vec3(.917,1.011,1.292)+sun*vec3(.66,.523,.201);
 sand=mix(sand,vec3(.021,.073,.167)+.291*sand,moist);
 // Small warm glints and caustic threads remain local to the sand.
 float spark=smoothstep(.978,.999,stardust)*pow(max(.0,fine),2.76)*near;
 sand+=spark*vec3(1.023,.84,.53);
 vec2 uv=gl_FragCoord.xy/resolution;
 float grazing=pow(1.-clamp(v.z,0.,1.),3.);
 vec2 offset=(wave*.0059+vec2(a-.5,b-.5)*.015)/gate;
 vec2 h=clamp(uv+offset,.002,.998);
 vec3 reflected=texture(reflection,h).rgb;
 vec2 blur=vec2(.0005,.009)/gate;
 reflected=.5*reflected+.25*(texture(reflection,h+blur).rgb+texture(reflection,h-blur).rgb);
 float shade=clamp(.724+grazing,.42,1.);
 vec3 water=vec3(.009,.098,.217)+vec3(.006,.151,.26)*a;
 water=mix(water,reflected,.246+.59*grazing);
 float lines=bell((sin(q.x*2.918+wave.y+a+t)+cos(4.*q.y-2.*a-.711*t))*(5.28+4.*b));
 water+=lines*vec3(.015,.071,.101)*near;
 sand+=.31*reflected*moist*grazing;
 vec3 outcolor=mix(sand,water,seaMix);
 vec3 cyan=vec3(.011,.704,1.873);
 outcolor+=cyan*(.547*foam+1.74*light)*(.639+.77*fine);
 outcolor+=vec3(.31,1.409,2.417)*(.37*light+foam*smoothstep(.419,.79,fine));
 outcolor+=cyan*(.106+1.18*smoothstep(.801,.924,fine))*
              (smoothstep(.688,.951,radius)+.547*moist)*(.546+.49*a);
 outcolor*=.88+.12*shade;
 // A very soft contact shadow under the gangway and the two bow supports.
 float shadow=(1.-smoothstep(26.34,27.64,q.x))*(1.-smoothstep(.617,1.517,abs(q.y)));
 outcolor*=1.-.617*shadow;
 float opacity=(.571+.429*edge)*smoothstep(.0,.42,ebb)*(1.-smoothstep(43.,66.,distanceToEye));
 if(opacity<.014)discard;
 color=vec4(outcolor,opacity);
 mark=vec4(0.);
}`

// Fixed local topology. Resolve all metric heights with the same function
// as the walk mesh and keep the resulting vertices on the GPU between frames.
function makeBank(g){
 const {p,u}=shader(g,vertex,fragment)
 const n=134,bands=44
 const points=new Float32Array((1+n*bands)*6)
 const elements=new Uint16Array(3*n*(2*bands-1))
 let count=0,m=0
 const index=(ring,i)=>ring?(ring-1)*n+i%n+1:0
 for(let j=0;j<=bands;j++){
   const r=j/bands*1.133
   for(let i=0;i<(j?n:1);i++){
     const [x,y]=tidePoint(2*Math.PI*i/n,r)
     points.set(tideWorld(x,y,sandHeight(x,y,r)),m)
     points[m+3]=r;points[m+4]=x;points[m+5]=y;m+=6
     if(!j)continue
     const a=index(j-1,i),b=index(j,i),c=index(j,i+1),d=index(j-1,i+1)
     elements.set([a,b,c],count);count+=3
     if(j>1){elements.set([a,c,d],count);count+=3}
   }
 }
 const vao=g.createVertexArray(),vertices=g.createBuffer(),indices=g.createBuffer()
 g.bindVertexArray(vao)
 g.bindBuffer(g.ARRAY_BUFFER,vertices)
 g.bufferData(g.ARRAY_BUFFER,points,g.STATIC_DRAW)
 g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,indices)
 g.bufferData(g.ELEMENT_ARRAY_BUFFER,elements,g.STATIC_DRAW)
 g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,24,0)
 g.enableVertexAttribArray(1);g.vertexAttribPointer(1,2,g.FLOAT,false,24,16)
 g.bindVertexArray(null)
 const stamps=new Float32Array(4*16)
 return (view,frame)=>{
   const {bay,open,steps,time}=frame.tide
   g.bindVertexArray(vao)
   g.useProgram(p)
   g.uniformMatrix4fv(u.vp,false,view.VP)
   g.uniform1f(u.ebb,open);g.uniform1f(u.t,time*(frame.calm?.241:1))
   g.uniform1f(u.sun,g.skyBlend?.[0]||0)
   g.uniform3fv(u.eye,view.eye)
   g.uniform2f(u.resolution,view.w,view.h)
   g.uniform2f(u.gate,bay.crop?.[0]||1,bay.crop?.[1]||1)
   let total=0
   for(const step of steps){
     if(step.age<0||step.age>=1.429||total>=16)continue
     stamps[total*4]=step.u;stamps[total*4+1]=step.v
     stamps[total*4+2]=step.age;stamps[total*4+3]=.62+.238*step.run
     total++
   }
   if(total)g.uniform4fv(u.footprint,stamps)
   g.uniform1i(u.stepCount,total)
   g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,bay.reflection.rgb)
   g.uniform1i(u.reflection,0)
   g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.depthMask(true)
   g.disable(g.CULL_FACE);g.enable(g.BLEND)
   g.blendEquation(g.FUNC_ADD);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)
   g.drawElements(g.TRIANGLES,count,g.UNSIGNED_SHORT,0)
   g.bindVertexArray(null);g.disable(g.BLEND)
   bay.stats.tris+=count/3
 }
}
const surfaces=new WeakMap()
export function drawSand(view,frame){
 const g=frame.tide.bay?.g
 // Do not bind an attachment while rendering into that same reflection.
 if(!g||view.mirror||view.eye[2]<=.015)return
 if(!surfaces.has(g))surfaces.set(g,makeBank(g))
 surfaces.get(g)(view,frame)
}
