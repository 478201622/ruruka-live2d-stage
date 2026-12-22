// The project's 26-layer rig still draws its own meshes. This small adapter
// supplies the phrases of the current song and projects it into the hall.
import {add,flat,dist,clamp,smooth,blend,random} from '../sim.js'
import {times} from '../ornaments.js'
import {shader} from '../pilot.js'
import {piece} from './score.js'
import {space,gate,star,rod,vase,pearl,tau,Z,gold,milk,sakura,lilac,sea,ice} from './stagecraft.js'
import {ambientClock,shows} from './program.js'

const {sin,cos,max,min,abs,PI,exp}=Math
const lines=piece('screen').notes.filter(n=>n.voice==='singer'&&n.pan===0)
const venue=shows.find(s=>s.id==='screen')
const ink=[.024,.023,.057],velvet=[.317,.031,.133],rose=[1.96,.219,.435]
const motif=[sakura,ice,lilac,gold]
export function theatrePose(c){
  const q=(c.touches||[]).findLast(q=>q.kind==='cheer')
  const thank=q?gate(q.age,0,.22,1.18,2.4):0
  const b=c.beat,t=c.time,playing=c.playing
  const amp=(c.calm?.45:1)*gate(b,0,3.61,45,48)
  const sing=playing?lines.findLast(a=>b>=a.beat&&b<a.beat+a.length):null
  let lips=0
  if(sing){
    const k=(b-sing.beat)/sing.length
    const vowel=.59+.087*sin(21*c.age)+.086*cos(29*c.age)+.018*(sing.midi-68)
    lips=clamp(vowel*gate(k,0,.128,.7,1),0,1)
  }
  const chord=gate(b,29,34,42,47)
  const head=sin(b*PI/4),beat=sin(b*PI)
  const turn=gate(b,7,12,16,21)-gate(b,19,23,26,32)
  const acclaim=gate(b,38,41,42,45)
  const bow=gate(b,43,45.25,46,48)
  const smile=thank>.4||(b>7&&b<23.5)||(b>31&&b<47)
  const manual={
    headX:amp*(.43*head+.23*turn-.14)+.23*thank*Math.sign(q?.x||0),
    headY:amp*(-.089+.125*beat+.49*bow)-.17*thank,
    headZ:amp*.24*cos(b*PI/3)+.18*thank,
    armL:amp*(.17+.239*sin(b*PI/2)+.351*turn+.29*acclaim)+.319*thank,
    armR:amp*(.24+.189*cos(b*PI/2)+.32*chord+.146*head)+.189*thank,
    staffTwist:amp*.51*sin(b*PI/2)+thank*.207,
    bodyX:amp*(.36*head+.14*turn),skirtFlare:amp*(.39+.27*beat)+.26*thank,
    eyeClose:max(bow*.97,gate(b,24.13,24.62,25.67,26.7)),
    mouthManual:lips,blushManual:.112+.35*thank,browOffset:.036*amp,
    crouch:.61*bow+.12*thank,legL:.124*amp*head,legR:-.115*amp*head
  }
  return {manual,lips,thank,smile,chord,bow,wind:.21+.33*chord+.27*thank+.14*c.energy,
    y:.074+.018*sin(t*2.14)+max(0,beat)*chord*.037,look:.18*turn+.16*head*amp}
}

// A song-synchronised backdrop is sent to the actual theatre screen material.
// Its light spill and the front projection both reach the existing glass.
function backdrop(canvas,c,anim){
  const ctx=canvas.getContext('2d',{alpha:false}),w=canvas.width,h=canvas.height
  const cx=w*.5,cy=h*.44
  const t=c.time*(c.calm?.34:1),b=c.beat
  const amp=c.energy,flare=anim.thank
  const gradient=ctx.createLinearGradient(0,0,w,h)
  gradient.addColorStop(0,'#391946');gradient.addColorStop(.56,'#202143');gradient.addColorStop(1,'#123b59')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h)
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  ctx.translate(cx,cy)
  const rng=random(431)
  for(let i=0;i<118;i++){
    const x=rng()*w-cx,y=rng()*h-cy,a=.58+.32*cos(t*3+i)
    ctx.globalAlpha=a
    ctx.fillStyle=i%3?'#5c8aaa':'#fc966c'
    const r=1+1.7*rng()
    ctx.fillRect(x,y,r,r)
  }
  ctx.globalAlpha=.76
  for(let j=0;j<2;j++){
    const n=48,r=98+j*27+10*anim.lips
    ctx.save()
    ctx.rotate(t*(j===0?.149:-.09))
    ctx.strokeStyle=j?'#84688a':'#df9f68'
    ctx.lineWidth=j?1:2
    ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke()
    for(let i=0;i<n;i++){
      ctx.rotate(tau/n)
      ctx.beginPath();ctx.moveTo(r+2,0);ctx.lineTo(r+(i%4===0?21:7)+5*amp,0);ctx.stroke()
    }
    ctx.restore()
  }
  for(let j=0;j<7;j++){
    ctx.strokeStyle=j%2?'#9a3c67':'#20778b'
    ctx.lineWidth=1.4
    ctx.globalAlpha=.48+.086*cos(t+j)
    ctx.beginPath()
    for(let i=-96;i<=96;i++){
      const x=i*w/192,y=41+j*9+(17+34*amp)*sin(i*.043+t+j*.21)+19*sin(i*.087-t*1.3-j*.1)
      ctx.lineTo(x,y)
    }
    ctx.stroke()
  }
  for(let d of [-1,1]){
    for(let j=0;j<19;j++){
      const pulse=.55+.36*sin(t*4+j*1.26)+.33*flare
      ctx.fillStyle=d<0?'#d75394':'#3bb8e3'
      ctx.globalAlpha=.59
      const h0=(.15+amp)*90*pulse
      ctx.fillRect(d*(cx-13-j*9),h*.491-h0,4,h0)
    }
  }
  ctx.restore()
}

const vert=`
uniform mat4 vp;
uniform vec3 base,right;
uniform float height;
out vec2 uv;
void main(){
 vec2 q=vec2(gl_VertexID%2,gl_VertexID/2);
 uv=vec2(q.x,1.-q.y);
 vec3 p=base+(q.x-.5)*right+vec3(0.,0.,height*q.y);
 gl_Position=vp*vec4(p,1.);
}`
const frag=`
uniform sampler2D sheet;
uniform vec3 stageLight;
uniform float pulse;
in vec2 uv;
layout(location=0) out vec4 color;
layout(location=1) out vec4 tag;
void main(){
 vec4 tex=texture(sheet,uv);
 if(tex.a<.026)discard;
 vec3 ink=pow(max(vec3(.0),(tex.rgb-.042)*1.048),vec3(2.45));
 float edge=smoothstep(.53,1.,uv.y);
 ink=mix(vec3(dot(ink,vec3(.22,.68,.1))),ink,1.29);
 ink*=vec3(1.24,1.15,1.26)+pulse*stageLight*.105;
 ink+=stageLight*(.009+.043*edge);
 color=vec4(ink,tex.a);
 tag=vec4(0.);
}`

// The original StageEngine normally runs its own RAF. The concert holds
// the transport, including snapshots and tab suspension. Do not let the rig
// keep rendering in the background or during a pause.
export function createTheatre(bay,sheet){
  const g=bay.g,at=space(venue)
  let rig,task,film,program,texture,anim,active=false,dead=false,ready=false,last=-1,lastBeat=-1,inc=-1
  let readyAt=-1,canvas
  async function setup(){
    const {StageEngine}=await import('../live2d_engine.js')
    if(dead)return
    class Guest extends StageEngine{
      tick(){}
      setup(){
        super.setup()
        this.program=this.gl.getParameter(this.gl.CURRENT_PROGRAM)
      }
      activate(){
        if(!sheet)return
        const g=this.gl
        g.bindFramebuffer(g.FRAMEBUFFER,null)
        g.useProgram(this.program)
        g.bindVertexArray(this.rig?.vao||null)
        g.viewport(0,0,canvas.width,canvas.height)
        g.colorMask(true,true,true,true);g.clearColor(0,0,0,0)
        g.disable(g.SCISSOR_TEST);g.disable(g.CULL_FACE);g.disable(g.DEPTH_TEST);g.disable(g.STENCIL_TEST)
        g.enable(g.BLEND);g.blendEquation(g.FUNC_ADD);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA)
        if(this.rig){
          const rig=this.rig
          g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,rig.closed)
          if(rig.v2Layers){
            g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,rig.eyeBase)
            g.activeTexture(g.TEXTURE5);g.bindTexture(g.TEXTURE_2D,rig.v2Layers.find(l=>l.group==='side_lock').texture)
          }
        }
        g.activeTexture(g.TEXTURE0)
      }
      resize(){
        if(!sheet)return super.resize()
        // Use the residents' fixed-size surface. Centre the native 768 x 960
        // artwork on the same 32 px foot baseline without resizing the canvas.
        this.activate()
        const {gl,u}=this
        this.width=canvas.width;this.height=canvas.height
        this.baseScale=this.scale=1;this.origin=[(this.width-768)/2,32]
        gl.uniform2f(u.res,this.width,this.height);gl.uniform1f(u.scale,1)
        gl.uniform2fv(u.origin,this.origin)
      }
      sample(now,pose){
        if(!this.rig)return
        this.activate()
        this.due=now
        this.last=Math.min(now-1000/60,this.last||now-20)
        this.expression=pose.smile?'happy':'neutral'
        Object.assign(this.manual,pose.manual)
        this.setGazeTarget(pose.look,.065)
        this.setWind(pose.wind)
        this.setRimLight([.41,.68,1],.19)
        super.tick(now)
      }
    }
    if(sheet)canvas=sheet()
    else{
      canvas=document.createElement('canvas')
      canvas.setAttribute('aria-hidden','true')
      canvas.style.cssText='position:fixed;left:-1200px;top:0;width:448px;height:512px;pointer-events:none;visibility:hidden'
      document.body.appendChild(canvas)
    }
    rig=new Guest(canvas,{sample:()=>0},()=>{},{draw(){}},()=>{})
    rig.nextIdleAct=rig.nextSaccade=Infinity
    await rig.setRole('ruruka')
    if(dead)return
    rig.setBillboardMode(true)
    rig.nextBlink=0
    film=document.createElement('canvas')
    film.width=704;film.height=396
    program=shader(g,vert,frag)
    texture=g.createTexture()
    g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,texture)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
    ready=true
  }
  function ensure(){
    if(!task)task=setup()
    return task
  }
  function prepare(p){
    if(flat(p,venue.p)<13&&abs(p[2]-venue.p[2])<5)return ensure()
    return Promise.resolve()
  }
  function update(frame,t){
    const close=dist(frame.cam.p,venue.p)<15
    active=false
    if(!close)return
    if(!ready){void ensure();return}
    active=true
    const c=frame.stage===venue&&(!frame.walk||frame.clock.playing)?frame.clock:ambientClock(venue,t,shows.indexOf(venue))
    const tick=frame.light?1/24:1/36
    const interrupted=abs(c.beat-lastBeat)>.26||inc!==c.serial||last<0
    if(!interrupted&&t>=last&&t-last<tick-.001)return
    last=t;lastBeat=c.beat;inc=c.serial
    anim=theatrePose({...c,calm:frame.calm})
    // Use a monotonic presentation clock, even when jumping in the score.
    // On a seek, settle the springs before uploading the new expression.
    let now=max(readyAt+16.67,1000*t+80)
    if(interrupted&&c.paused){
      for(let j=0;j<8;j++){rig.sample(now,anim);now+=33.333}
    }
    rig.sample(now,anim);readyAt=now
    backdrop(film,{...c,calm:frame.calm},anim)
    g.activeTexture(g.TEXTURE0)
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false)
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
    bay.cinema.upload(film)
    bay.cinema.framed=true
    g.bindTexture(g.TEXTURE_2D,texture)
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,canvas)
  }
  function project(view){
    if(!active||!ready)return
    const {p,u}=program
    const h=2.219,w=h*canvas.width/canvas.height
    g.useProgram(p)
    g.uniformMatrix4fv(u.vp,false,view.VP)
    g.uniform3fv(u.base,at(0,0,anim.y-.03125*h))
    g.uniform3fv(u.right,at.dir(w))
    g.uniform1f(u.height,h)
    g.uniform3fv(u.stageLight,blend([.38,.72,1],[1,.34,.7],anim.thank*.81))
    g.uniform1f(u.pulse,anim.lips)
    g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,texture);g.uniform1i(u.sheet,0)
    g.enable(g.BLEND);g.blendEquation(g.FUNC_ADD);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)
    g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.depthMask(true);g.disable(g.CULL_FACE)
    g.bindVertexArray(null);g.drawArrays(g.TRIANGLE_STRIP,0,4)
    g.disable(g.BLEND)
  }
  function dispose(){
    dead=true
    if(texture)g.deleteTexture(texture)
    if(program)g.deleteProgram(program.p)
    if(!sheet)canvas?.remove()
  }
  return {prepare,update,project,dispose}
}

// The glints are mounted to the real floor, aisle and banks of seats.
export function drawScreen(g,s,c){
  if(c.far)return
  const at=space(s),b=c.beat,t=c.time,pose=theatrePose(c),e=c.energy
  const low=c.light,beat=.5+.5*cos(tau*b),power=e*beat,calm=c.calm?.42:1
  const cheer=pose.thank
  const col=blend(ice,sakura,.5+.45*sin(b*PI/8))
  vase(g,at(),[[0,.632],[.038,.639,ink],[.058,.627,gold],[.071,.601,velvet],[.074,0,ink]],low?18:32)
  const sticks=[]
  for(const d of [-1,1]){
    for(let j=0;j<3;j++){
      const o=at(d*(1.136+j*.476),.673+.089*j,.812+.038*j)
      const body=add(o,Z,.118)
      const tip=add(body,at.dir(.158*d*sin(t*2.48+j*1.61)+.121*d,.031,.417+.043*sin(3.2*t+j)))
      const tone=motif[(j+(d<0?0:1))%4]
      rod(g,o,body,.046,.051,ink,6)
      rod(g,body,tip,.024,.032,tone,7)
      sticks.push([tip,tone])
    }
    vase(g,at(.72*d,.06,0),[[0,.09],[.072,.092,gold],[.134,.081,ink],[.18,0,col]],7)
    const v=at(d*.788,.326,.086)
    rod(g,v,add(v,Z,1.61),.016,.013,gold)
    for(let j=0;j<3;j++){
      const o=add(v,Z,1.187+.21*j)
      star(g,o,j===2?.146:.093,motif[j],1,t*.312+d,.43,5,[at.dir(1),Z])
    }
  }
  g.flush(0)
  for(const d of [-1,1]){
    const o=at(.72*d,.06,.161)
    const r=.29+.26*cheer+.14*e
    const q=at(d*(1.118+.285*sin(3*t+d)),.76,2.68)
    for(let j=1;j<=10;j++){
      const a=add(q,at.dir(r*j/8)),h=add(q,at.dir(-r*j/8))
      g.tri(o,a,h,d<0?ice:sakura,(.008+.014*power+.011*cheer)*calm*(1-j*.081))
    }
  }
  g.flush(1)
  for(const [o,tint] of sticks){
    g.glow(o,.27,tint,.46+power+cheer)
  }
  for(let i=0;i<4;i++){
    const r=.306+.11*i+.016*cos(b*PI+i)
    g.ring(at(0,0,.081+i*.003),at.dir(r),at.dir(0,r),.009,col,.54+power*.38,36)
  }
  const halo=at(0,.231,1.09)
  for(let j=0;j<=1;j++){
    const r=.857+.24*j+.127*e
    g.ring(halo,at.dir(r),[0,0,.97*r],.008,j?gold:col,(.41+.36*e)*calm,56)
    for(let i=0;i<12;i++){
      const a=tau*i/12+t*.33*(j?1:-1)
      const q=add(halo,at.dir(r*cos(a),0,r*.97*sin(a)))
      g.glow(q,.144,milk,.62)
      if(j&&i%2===0)star(g,q,.067,gold,.9,a,.36)
    }
  }
  const n=low?13:36
  for(let i=0;i<n;i++){
    const f=(.23*t+i*.618)%1
    const o=at((i%2?1:-1)*(.736+1.27*abs(sin(i*1.49))+.25*sin(8*f)),.033+sin(i*2.36)*.48,.16+2.14*f)
    const tint=motif[i%4]
    const k=(.3+.7*e+.76*cheer)*sin(PI*f)*calm
    g.glow(o,.154,tint,k)
    if(i%3===0)star(g,o,.049,tint,k,f*tau,.31)
  }
  // A call-and-response heart in light, in front of the rear projection.
  if(cheer>0)for(let i=0;i<(low?39:78);i++){
    const a=tau*i/(low?39:78),x=1.48*sin(a)**3
    const z=1.251+.064*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))
    const p=at(x,.674,z)
    g.glow(p,.156,sakura,1.23*cheer)
    if(i%7===0)star(g,p,.064,milk,cheer,a+t,.38)
  }
  g.flush(2)
}

