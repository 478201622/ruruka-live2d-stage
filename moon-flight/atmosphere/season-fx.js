import {shader} from '../pilot.js'
import {sheltered} from './fx.js'
import {harvestMoon,harvestScale} from './harvest-moon.js'

const ids=['sakura','goldfish','tanabata','autumn']
const counts=[292,216,336,224]
const dissolve=1.45

// The street and the camera can be on different sides of a doorway. Reuse
// the roof probe while standing still, including the samples of a photo.
function roofProbe(city){
 let x,y,z,roof
 return p=>{
   if(!p)return false
   if(x!==p[0]||y!==p[1]||z!==p[2]){
     x=p[0];y=p[1];z=p[2]
     roof=sheltered(city,p)
   }
   return roof
 }
}

export function seasonClock(city){
 const covered=roofProbe(city),inside=roofProbe(city)
 const weights=new Float32Array(4),from=weights.slice()
 let target=-1,elapsed=0,age=dissolve,started=false
 function mix(t){
   const q=Math.min(1,t/dissolve),w=q*q*(3-2*q)
   for(let i=0;i<4;i++)weights[i]=from[i]*(1-w)+(target===i?w:0)
 }
 function select(id,cut=false){
   const next=ids.indexOf(id)
   if(cut)age=dissolve
   if(next===target)return
   // An interrupted change begins at the last visible mixture, not at
   // either endpoint. Keep total light stable through repeated changes.
   from.set(weights)
   target=next
   age=started&&!cut?0:dissolve
   started=true
 }
 return {
   weights,select,visible:false,sky:false,time:0,
   prepare(f,dt){
     const {hero,walk,free,cam,photo}=f
     this.visible=this.sky=false
     if(!started||!(walk||free)||f.trial||walk?.audition||f.watchTank)return
     if(!photo&&Number.isFinite(dt)&&dt>0){
       elapsed+=dt
       age=Math.min(dissolve,age+dt*(f.stageCast?3:1))
     }
     // Drift is an absolute offset from the frozen frame. Sampling a
     // photograph repeatedly must not move the live scene or its blend.
     const drift=photo?.drift||0
     this.time=elapsed+drift
     mix(age+drift)
     this.hero=hero.p
     this.sky=weights[3]>.001
     this.visible=(target>=0||age<dissolve)&&!covered(hero.p)&&!inside(cam?.p)
   }
 }
}

// A single instanced quad shader, without additional textures or lights.
// Petals, fireflies and maple leaves have independent world positions;
// meteor streaks are projected at sky depth behind the town silhouette.
const vertex=`
uniform mat4 vp;
uniform vec3 eye,hero,R,U;
uniform float time,weight;
uniform highp int season;
out vec2 uv;
out float fade,hue,glint;
float roll(float i){
  vec3 p=fract(i*vec3(.1211,.1013,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
const float tau=6.28318530718;
void main(){
  int j=gl_VertexID;
  uv=vec2(j==0||j==2||j==4?-1.:1.,j==0||j==1||j==5?-1.:1.);
  float i=float(gl_InstanceID)+1.;
  float phase=tau*roll(i+7.);
  float seed=roll(i+34.);
  hue=roll(i+65.);
  glint=.5+.5*sin(phase+time*(1.3+1.68*seed));
  if(season==2){
    // A new arc starts only once the previous tail has fully faded.
    float beat=time*(.25+.39*seed)+roll(i+47.);
    float age=fract(beat)*1.92;
    float next=i+floor(beat)*379.;
    float start=tau*roll(next+89.);
    float height=.076+1.05*pow(roll(next+903.),1.35);
    float reach=.042+.155*roll(next+423.);
    float along=age*1.74+(uv.x-1.)*.52;
    float across=uv.y*(.0021+.0019*seed);
    float az=start+reach*along+.55*across;
    float alt=height+across-.55*reach*along;
    vec3 d=vec3(cos(az)*cos(alt),sin(az)*cos(alt),sin(alt));
    fade=weight*smoothstep(.0,.18,age)*(1.-smoothstep(.46,1.,age))*smoothstep(.0,.075,alt);
    gl_Position=vp*vec4(eye+d*125.,1.);
    gl_Position.z=gl_Position.w;
    return;
  }
  bool summer=season==1;
  vec3 cloud=fract(vec3(.75487766,.56984029,.438579)*i+vec3(.13,.02,.074)*float(season));
  vec3 span=summer?vec3(18.,18.,5.2):vec3(20.,20.,9.4);
  vec3 origin=hero+vec3(0.,0.,summer?.4:1.48);
  float flutter=time*(.81+.9*seed)+phase;
  vec3 drift=vec3(.58+.24*seed,-.223,-.38-.45*seed)*time;
  drift+=vec3(.51*sin(flutter),.35*cos(flutter),.16*sin(1.6*flutter));
  if(summer)drift=vec3(.63*cos(flutter*.71),.37*sin(flutter),.38*cos(.65*flutter));
  vec3 offset=fract(cloud+(drift-origin)/span)-.5;
  vec3 pos=origin+offset*span;
  float d=distance(eye,pos);
  vec3 a=abs(offset);
  fade=weight*(1.-smoothstep(.402,.498,max(max(a.x,a.y),a.z)));
  fade*=smoothstep(1.27,2.75,d)*(1.-smoothstep(8.7,13.,d));
  fade*=smoothstep(.50,1.25,distance(hero,pos))*smoothstep(.02,.29,pos.z);
  float angle=phase+time*(.52+seed)+.65*sin(flutter);
  vec2 q=uv;
  q.x*=.41+.59*abs(cos(flutter*1.8));
  q=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*q;
  float radius=(.036+.042*roll(i+12.))*(season==3?1.43:1.);
  if(summer){
    q=uv;
    radius=.098+.103*seed;
    fade*=.11+.89*glint*glint;
  }
  gl_Position=vp*vec4(pos+(q.x*R+q.y*U)*radius,1.);
}`
const fragment=`
uniform highp int season;
in vec2 uv;
in float fade,hue,glint;
layout(location=0)out vec4 color;
float cut(float edge){
  float aa=clamp(.61*fwidth(edge),.016,.42);
  return 1.-smoothstep(-aa,aa,edge);
}
void main(){
  vec2 p=uv;
  float x=abs(p.x),y=p.y;
  float r2=dot(p,p);
  if(season==2){
    float tip=exp(-90.*(p.x-.79)*(p.x-.79)-6.*y*y);
    float tail=pow(.5+.5*p.x,2.)*(1.-smoothstep(.78,1.,p.x));
    float ray=tail*(.234*exp(-4.*y*y)+1.84*exp(-56.*y*y));
    vec3 tint=hue<.31?vec3(1.65,1.08,.43):vec3(.48,.85,1.68);
    color=vec4((tint*ray+vec3(2.1,2.24,2.61)*tip)*fade,0.);
  }else if(season==1){
    float bead=exp(-92.*r2)+.39*exp(-32.*r2);
    float haze=exp(-4.5*r2);
    vec3 hueIce=mix(vec3(.14,.47,1.08),vec3(.20,1.23,.87),hue);
    vec3 ice=(.12*haze+1.48*bead)*hueIce+vec3(.91,1.02,1.21)*bead;
    color=vec4(ice*fade,0.);
  }else{
    float alpha;
    vec3 tint;
    if(season==0){
      // Cleft at the broad end, narrow pink stalk and a luminous fold.
      float rim=length(vec2(p.x/(.60+.23*y),y*1.08))-.97;
      alpha=cut(max(rim,y-.62-1.28*x));
      tint=mix(vec3(1.09,.14,.32),vec3(1.45,1.08,1.22),.48+.42*y+.09*hue);
      tint+=vec3(.11,.076,.063)*exp(-17.*x);
    }else if(hue<.29){
      alpha=cut(max(x-.42,abs(y)-.68));
      tint=vec3(1.57,.87,.18)*(.53+1.15*glint*glint);
    }else{
      // Five lobes, small serrations and a fine stem in autumn foil.
      vec2 v=p+vec2(0.,.13);
      float a=atan(v.x,v.y),r=length(v);
      float scallop=pow(.5+.5*cos(6.*a),2.7);
      float rim=.37+.53*scallop+.045*cos(24.*a);
      rim*=1.-.65*smoothstep(1.35,2.98,abs(a));
      float stem=max(x-.037,abs(y+.49)-.37);
      alpha=cut(min(stem,r-rim));
      tint=mix(vec3(.92,.115,.015),vec3(1.51,.66,.065),hue+.2*y);
      tint+=vec3(.25,.19,.044)*exp(-23.*r*abs(sin(3.*a)));
    }
    alpha*=fade*.91;
    color=vec4(tint*alpha,alpha);
  }
}`

export function seasonFx(g,city,bay){
 const clock=seasonClock(city)
 let program,moon
 function draw(s,light){
   if(clock.sky&&bay?.skymap){
     const scale=harvestScale(clock.weights[3],g.skyBlend)
     if(scale>1.0001){
       moon??=harvestMoon(g)
       g.bindVertexArray(null);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL)
       g.disable(g.CULL_FACE);g.depthMask(false);g.enable(g.BLEND)
       moon(s,bay.skymap,scale)
       g.depthMask(true);g.disable(g.BLEND)
     }
   }
   if(!clock.visible||s.mirror)return
   program??=shader(g,vertex,fragment)
   const {p,u}=program
   g.useProgram(p);g.bindVertexArray(null)
   g.uniformMatrix4fv(u.vp,false,s.VP)
   g.uniform3fv(u.eye,s.eye);g.uniform3fv(u.hero,clock.hero)
   g.uniform3fv(u.R,s.R);g.uniform3fv(u.U,s.U)
   g.uniform1f(u.time,clock.time)
   g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL)
   g.disable(g.CULL_FACE);g.depthMask(false)
   g.enable(g.BLEND);g.blendEquation(g.FUNC_ADD)
   g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA)
   for(let i=0;i<4;i++){
     const w=clock.weights[i]
     if(w<.001)continue
     g.uniform1i(u.season,i)
     g.uniform1f(u.weight,w)
     g.drawArraysInstanced(g.TRIANGLES,0,6,light?counts[i]/2:counts[i])
   }
   g.depthMask(true);g.disable(g.BLEND)
 }
 return {select:clock.select,prepare:(f,dt)=>clock.prepare(f,dt),draw}
}
