import {shader} from '../pilot.js'

// The visitor map encodes a ground sample every 1/14 m in 4 cm steps.
// Run-length encode treads independently, so reflections stop at stair
// noses, the quay, shop entrances and other gaps in the pavement.
const rate=14,columns=3108,rows=4970
const radius=22,rebuild=5
export function pavingStrips(city,at){
 const cx=Math.floor((at[0]+110)*rate),cy=Math.floor((at[1]+105)*rate)
 const reach=rate*radius
 const x0=Math.max(0,cx-reach),x1=Math.min(columns,cx+reach)
 const y0=Math.max(0,cy-reach),y1=Math.min(rows,cy+reach)
 const strips=[]
 if(!city?.g||x0>=x1||y0>=y1)return new Float32Array()
 for(let y=y0;y<y1;y++){
   const row=y*columns
   let left=x0,last=0
   for(let x=x0;x<=x1;x++){
     const cell=x<x1?city.g[row+x]:0
     const h=(cell>>10)>=2&&(cell&1023)>3?cell&1023:0
     if(h===last)continue
     if(last)strips.push(left/rate-110,x/rate-110,y/rate-105,last*.04)
     left=x
     last=h
   }
 }
 return new Float32Array(strips)
}

const vertex=`
layout(location=0)in vec4 strip;
uniform mat4 vp;
out vec3 pos;
void main(){
  int j=gl_VertexID;
  pos=vec3(j==0||j==2||j==4?strip.x:strip.y,
    strip.z+(j==0||j==1||j==5?0.:1./14.),strip.w+.026);
  gl_Position=vp*vec4(pos,1.);
}`

const fragment=`
precision highp int;
uniform highp usampler3D atlas,clusters;
uniform highp sampler2DArray probes,ranges;
uniform sampler2D locations,lamps;
uniform vec3 eye;
uniform float time,day;
uniform bool small;
in vec3 pos;
layout(location=0)out vec4 color;
float rand(vec2 cell){
  vec3 p=fract(cell.xyx*vec3(.1019,.1171,.1193));
  p+=dot(p,p.zxy+13.97);
  return fract((p.x+p.y)*p.z);
}
float grain(vec2 p){
  vec2 f=fract(p),a=floor(p);
  f=f*f*(3.-2.*f);
  return mix(mix(rand(a),rand(a+vec2(1,0)),f.x),mix(rand(a+vec2(0,1)),rand(a+1.),f.x),f.y);
}
vec2 polar(vec3 ray){
  return vec2(.5+atan(ray.x,ray.y)*.159154943,.5-asin(clamp(ray.z,-1.,1.))*.318309886);
}
// Use the town's original radiance probes and their baked depth. Reproject
// each lamp and facade from its local probe to the wet point on the street.
vec3 surroundings(vec3 ray,float blur){
  ivec3 cell=ivec3(clamp((pos+vec3(120.,112.,.13))*.5,vec3(0.),vec3(119.,179.,11.)));
  uvec4 list=texelFetch(atlas,cell,0);
  vec2 dir=polar(ray);
  vec3 sum=vec3(0.);
  float total=0.;
  for(int k=0;k<4;k++){
    if(small&&k==2)break;
    int index=int(list[k]);
    vec3 anchor=texelFetch(locations,ivec2(index,0),0).xyz;
    vec3 delta=pos-anchor;
    float span=length(delta);
    float depth=exp2(textureLod(ranges,vec3(dir,float(index)),0.).r*7.96875)-1.;
    float travel=max(.56+.75*span,depth-dot(delta,ray));
    vec3 local=normalize(travel*ray+delta*.746);
    float layer=float(30*(index%8)+index/8);
    vec3 tint=textureLod(probes,vec3(polar(local),layer),blur).rgb;
    float weight=(.04+smoothstep(-.63,.37,-delta.z))/(1.4+span*span);
    sum+=pow(tint,vec3(2.47))*weight*weight;
    total+=weight*weight;
  }
  return 9.1*sum/max(total,.00000001);
}
// Resolve the narrow highlights of the existing paper lanterns that are
// smaller than one texel in a blurred probe. The skyline stays untouched.
vec3 lanterns(vec3 ray,float rough){
  ivec3 cell=ivec3(clamp((pos+vec3(120.,112.,0.))*.25,vec3(0.),vec3(59.,89.,7.)));
  cell.x*=3;
  uvec4 ids=texelFetch(clusters,cell,0);
  vec3 light=vec3(0.);
  for(int i=0;i<4;i++){
    int id=int(ids[i]);
    vec4 source=texelFetch(lamps,ivec2(0,id),0);
    vec3 delta=source.xyz-pos;
    float distance2=dot(delta,delta)+.0001;
    if(delta.z<=0.||distance2>100.)continue;
    vec3 toLight=delta*inversesqrt(distance2);
    float radius=clamp(source.w*.123,.06,.43);
    float aperture=.0011+.020*rough*rough+.49*radius*radius/distance2;
    float miss=max(0.,1.-dot(ray,toLight));
    vec4 axis=texelFetch(lamps,ivec2(2,id),0);
    float cone=axis.w==1.?max(0.,dot(-axis.xyz,toLight)):.65;
    vec4 power=texelFetch(lamps,ivec2(1,id),0);
    float reflectance=clamp(power.w*.16/(distance2+1.85),0.,1.71);
    light+=power.rgb*cone*reflectance*exp(-miss/aperture)*(1.-smoothstep(36.,99.,distance2));
  }
  return light;
}
// Sparse drop crowns and two fading radial waves in the same metre space as
// the paving. The travelling normals bend the reflected light locally.
vec3 ripple(vec2 p){
  vec2 q=p*1.92,cell=floor(q);
  float seed=rand(cell+6.);
  vec2 offset=fract(q)-.5+.31*(vec2(rand(cell),rand(cell+15.))-.5);
  float progress=fract(seed*17.+time*(.96+1.07*seed));
  float r=length(offset);
  float delta=r-.016-(.211+.085*rand(cell+1.1))*progress;
  float width=.006+.64*min(.044,fwidth(delta));
  float ring=exp(-abs(delta)/width)+.41*exp(-abs(delta+.048)/width);
  ring*=.57+.41*grain(p*39.);
  ring+=1.23*exp(-r*54.-progress*24.);
  float gain=(1.-progress)*smoothstep(.32,.78,seed)*(1.-smoothstep(.25,.34,r));
  float crest=ring*gain;
  return vec3(crest*offset/max(.001,r),crest);
}
void main(){
  vec3 v=eye-pos;
  float d=length(v);
  if(v.z<=0.||d>16.97)discard;
  v/=max(d,.0001);
  vec2 p=pos.xy;
  float fade=1.-smoothstep(10.4,16.97,d);
  float wet=grain(p*1.29+1.1)*.51+.29*grain(p*3.17)+.2*grain(p*10.1);
  float pool=smoothstep(.39,.59,wet);
  vec3 ring=ripple(p);
  float rough=1.-.92*pool;
  vec2 fleck=vec2(grain(p*vec2(12.,19.)),grain(p.yx*vec2(15.,32.)+.49))-.5;
  vec2 tilt=(.022+.113*rough)*fleck+.16*ring.xy;
  vec3 ray=reflect(-v,normalize(vec3(tilt,1.)));
  vec3 reflected=surroundings(ray,.13+1.59*rough+.24*ring.z);
  if(!small)reflected+=lanterns(ray,rough)*(.99-.61*rough);
  float edge=pow(max(0.,1.-v.z),3.);
  float strength=(.153+.421*pool)*(.55+.74*edge);
  vec3 tint=mix(vec3(.089,.094,.168),vec3(.189,.105,.072),wet);
  reflected=mix(reflected,tint,day*.72);
  vec3 film=.85*reflected/(1.+.31*reflected)+.48*tint;
  float sheen=(.17+strength)*fade;
  vec3 splash=ring.z*(.18+.82*pool)*(vec3(.43,.63,.89)+.73*film);
  color=vec4((film*strength+splash)*fade,sheen*.73);
}`

export function wetStone(g,city,bay){
 const {p,u}=shader(g,vertex,fragment)
 const vao=g.createVertexArray(),buffer=g.createBuffer()
 g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,buffer)
 g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,16,0)
 g.vertexAttribDivisor(0,1)
 g.bindVertexArray(null)
 let origin,count=0
 return (s,time,light)=>{
   const [x,y,z]=s.eye
   if(z<.1||z>49)return
   if(!origin||Math.max(Math.abs(x-origin[0]),Math.abs(y-origin[1]))>rebuild){
     origin=[x,y]
     const data=pavingStrips(city,origin)
     count=data.length/4
     g.bindBuffer(g.ARRAY_BUFFER,buffer)
     g.bufferData(g.ARRAY_BUFFER,data,g.DYNAMIC_DRAW)
   }
   if(!count)return
   g.useProgram(p);g.bindVertexArray(vao)
   g.uniformMatrix4fv(u.vp,false,s.VP)
   g.uniform3fv(u.eye,s.eye);g.uniform1f(u.time,time)
   g.uniform1f(u.day,(g.skyBlend?.[0]||0)+(g.skyBlend?.[1]||0))
   g.uniform1i(u.small,Number(!!light))
   const bind=(unit,kind,slot,map)=>{
     g.activeTexture(g.TEXTURE0+unit)
     g.bindTexture(kind,map)
     g.uniform1i(slot,unit)
   }
   const {field,info,rgb,range}=bay.bounce
   bind(2,g.TEXTURE_2D,u.lamps,bay.lights)
   bind(3,g.TEXTURE_3D,u.clusters,bay.clusters)
   bind(5,g.TEXTURE_2D_ARRAY,u.probes,rgb)
   bind(6,g.TEXTURE_2D_ARRAY,u.ranges,range)
   bind(7,g.TEXTURE_2D,u.locations,info)
   bind(8,g.TEXTURE_3D,u.atlas,field)
   g.activeTexture(g.TEXTURE0)
   g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA)
   g.drawArraysInstanced(g.TRIANGLES,0,6,count)
   g.bindVertexArray(null)
   g.blendFunc(g.ONE,g.ONE)
 }
}
