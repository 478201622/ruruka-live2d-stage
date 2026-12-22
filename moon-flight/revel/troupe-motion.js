// Physical props and hand targets are solved first. The sleeves and the
// stage effects then use exactly those anchors in the same local metre frame.
import {PI,add,sub,blend,unit,mix,smooth,clamp} from '../sim.js'
import {Y,Z,axis,at,frame,cross,joint,response} from './choreo.js'
const {cos,sin,floor,max,min,abs,exp}=Math, TAU=PI*2
const ramp=(v,a,b)=>smooth((v-a)/(b-a))
const phrase=(v,a,b,c,d)=>ramp(v,a,b)*(1-ramp(v,c,d))
const sides=[-1,1]

function body(p,root,yaw,pitch,lean,look,nod){
  const {amp,cue}=p
  p.root=root
  p.waist=frame(root,yaw,pitch,lean)
  p.head=frame(at(p.waist,0,-.026,.65),yaw+look+amp*.216*cue.wave,
    nod-amp*(.153*cue.sky+.064*cue.bloom),-.44*lean+.04*cue.bloom)
}
function legs(p,feet){
  const {waist:w}=p
  p.feet=feet
  for(const f of feet){
    const s=f.side
    f.hip=at(w,s*.097,0,0)
    f.knee=joint(f.hip,f.ankle,axis(w.x,w.y,.3*s,-1),.417,.424)
  }
}
function arm(p,s,grip,prop,pole){
  const w=p.waist
  const shoulder=at(w,s*(p.id==='poi'?.188:.172),0,.451)
  const bend=add(axis(w.x,w.y,pole[0]*s,pole[1]),Z,pole[2])
  const elbow=joint(shoulder,grip,bend,.3,.333)
  const wrist=add(grip,unit(sub(elbow,grip)),.078)
  return {side:s,shoulder,elbow,wrist,grip,prop}
}

// Temari performance. The ball rolls around the cone between airborne
// passages. Contact is offset from the paper along its normal, not vertically.
export const catches=[4,8,12,16,20,24,28,32,36,40,42,44,46]
function parasol(b,p){
  const {t,amp,idle,calm}=p
  const rest=idle?1:p.loop?0:ramp(b,46.12,48)
  const phase=PI*b/4, rise=phrase(b,5,11,42,47), late=phrase(b,35,40,46,48)
  const lean=amp*mix(.169*sin(phase)+.087*cos(phase*2),.081*cos(.94*t),rest)
  const tilt=mix(-.218-.092*amp*cos(phase*.5),-.211+.041*sin(.8*t),rest)
  const up=unit([lean,tilt,1]),x=unit(cross(Y,up)),y=cross(up,x)
  const handle=[.242+amp*mix(.062*sin(phase*2),.051*cos(t),rest),-.238-.034*amp*cos(phase),
    1.396+.041*amp*mix(sin(phase*2+.3),sin(1.56*t),rest)]
  const hub=add(handle,up,.653)
  const spin=TAU*b*(calm?.125:.375)+amp*.34*sin(phase*2)+.41*t
  const canopy={up,x,y,hub,handle,radius:.637,slope:.303,spin}
  const angle=-PI/2+amp*mix(.975*cos(phase)+.24*sin(phase*2)+late*.31*sin(phase*3),
    .88*sin(1.36*t),rest)
  const r=.367+amp*mix(.067*sin(phase)+.024*rise,.037*sin(t*2),rest)
  const radial=axis(x,y,cos(angle),sin(angle))
  const contact=add(add(hub,radial,r),up,-r*canopy.slope)
  const radius=.096
  const center=add(contact,unit(add(up,radial,canopy.slope)),radius)
  return {canopy,ball:{contact,center,radius,airborne:false}}
}
function umbrella(p){
  const {b,t,amp,idle,calm,cue}=p
  const {canopy,ball}=parasol(b,p)
  if(!idle){
    const end=catches.find(v=>v>b)
    const span=calm?.853:end>40?1.163:end<12?1.217:1.449
    if(end && b>end-span){
      const a=parasol(end-span,p).ball.center,z=parasol(end,p).ball.center
      const u=(b-end+span)/span,dt=span*60/p.bpm
      ball.center=add(blend(a,z,u),Z,.5*9.81*dt*dt*u*(1-u))
      ball.airborne=true
    }
  }
  p.canopy=canopy;p.ball=ball
  p.anchors=[ball.center,add(canopy.hub,canopy.up,.052)]
  const rest=idle?1:p.loop?0:ramp(b,46.12,48)
  const phraseTime=PI*b/4
  const counter=amp*mix(.059*sin(phraseTime),.02*sin(1.27*t),rest)
  const pop=(ball.center[2]-1.9)*amp
  body(p,[-counter,.065,.845+.034*pop],-.105+counter,.027,-counter*1.4,
    .162+.295*ball.center[0],-.119-.157*pop)
  legs(p,sides.map(s=>({side:s,ankle:[s*.212,.081+s*.054,.079],lift:0,yaw:s*.27})))
  const free=mix(.37+.29*sin(phraseTime)+.27*phrase(b,10,16,36,43),.48+.31*sin(1.56*t),rest)
  const open=ramp(free+.24*cue.wave,.19,.91)
  const pivot=add(canopy.handle,canopy.up,-.262)
  const wave=at(p.waist,-.612,-.213,.267+.206*amp*sin(1.88*t)+.082*cue.sky)
  p.arms=[arm(p,-1,blend(pivot,wave,open),{open,dir:canopy.up},[1,-.21,-1]),
    arm(p,1,canopy.handle,{dir:canopy.up},[.87,.12,-1])]
}

// The horizontal string spans between two end pins and an individual movable
// bridge. The right index plucks the audience's left span, the other hand bends
// the opposite span. The on-stage score is supplied once by the music player.
const rehearsal=[0,1,4,6,8,10,9,7,4,5,7,9,11,12,9,5].map((string,i)=>({beat:i*3,string,level:.65}))
export function stringPoint(string,x){
  const left=x<string.bridge[0]
  const a=left?string.start:string.bridge,b=left?string.bridge:string.end
  return blend(a,b,(x-a[0])/(b[0]-a[0]))
}
function koto(p,strokes){
  const {b,t,amp,loop,idle,cue}=p
  const rest=idle?1:loop?0:ramp(b,46,48)
  const notes=strokes?.length?strokes:rehearsal
  const first=notes[0]
  let prev={beat:0,string:first.string},next={beat:48,string:first.string}
  const strings=Array.from({length:13},(_,i)=>{
    const u=i/12,y=-.254+.278*u
    const z=.785+.016*sin(PI*u)
    return {start:[-.854,y,z],bridge:[-.123+.296*u+.021*sin(i*2.31),y,z+.06],
      end:[.854,y,z],age:6,energy:0}
  })
  for(const note of notes){
    if(note.beat>b){next=note;break}
    prev=note
    if(!idle){
      const s=strings[note.string], age=(b-note.beat)*60/p.bpm
      s.age=age
      s.energy=(note.level??.69)*exp(-age*4.4)*ramp(age,0,.024)*(1-ramp(b,47,48))
    }
  }
  const gap=max(.001,next.beat-prev.beat),u=clamp((b-prev.beat)/gap,0,1)
  const f=smooth(u), travel=mix(prev.string,next.string,f)
  const sweep=sin(PI*u)**2
  const raise=sweep*min(.094,gap*.067)*(p.calm?.67:1)+.008*cue.bloom*sweep
  const bend=(prev.bend||0)*phrase(u,0,.19,.46,.592)
  const blendString=(x,k=f)=>blend(stringPoint(strings[prev.string],x),stringPoint(strings[next.string],x),k)
  const leftX=-.366+.041*amp*sin(PI*b/4)
  const rightX=.353+.066*amp*sin(PI*b/6)
  const left=add(blendString(leftX),Z,mix(raise,.048+.018*sin(t*1.68),rest))
  const pressure=prev.bend?ramp(u,.592,1):f
  const right=add(blendString(rightX,pressure),Z,
    mix((.009+.28*raise)*(1-bend)-.009*bend,.059+.022*cos(t*1.68),rest))
  p.koto={strings,travel,bend,raise}
  p.anchors=[left,right]
  const sway=amp*mix(.043*sin(PI*b/4),.02*sin(t*1.26),rest)
  const lean=.11+.05*amp*(travel/12)+.027*sin(PI*b/2)
  const bow=.175*phrase(b,45.76,46.68,47.1,48)
  body(p,[sway,.337,.523],sway*.69,lean+bow,.033*sin(t),-.14+.038*travel,
    .098+.31*lean+bow-.089*cue.wave)
  p.feet=sides.map(s=>({side:s,lift:0,yaw:s*.14,hip:at(p.waist,s*.105,0,0),
    knee:[s*.124,-.058,.469],ankle:[s*.126,-.067,.079]}))
  p.arms=p.anchors.map((tip,i)=>{
    const s=sides[i], grip=add(tip,[s*.023,.047,.055])
    return arm(p,s,grip,{tip},[.84,-.05,-.88])
  })
}


// A two-plane weave. The planes remain separated in the rotating body
// frame, so the projected figure-eight can cross without the heads colliding.
const turns=[[0,0],[8,4],[24,18],[28,20],[32,25],[40,31],[47,38],[48,38]]
function revolutions(b){
  let k=1
  while(k<turns.length-1 && turns[k][0]<b)k++
  const [a,r]=turns[k-1],[z,v]=turns[k]
  return mix(r,v,(b-a)/(z-a))
}
function poi(p){
  const {b,t,amp,calm,cue}=p
  const act=phrase(b,0,2.71,46.8,48)
  const heading=v=>calm?.18*sin(PI*v/8):TAU*(ramp(v,13.8,19.43)-ramp(v,25,30.5)+ramp(v,38.84,44.5))
  const yaw=heading(b),i=floor(b),u=b-i
  const mark=(v,s)=>{
    const a=heading(v+.5)
    return [amp*.159*sin(PI*v/8)+s*.208*cos(a),.04+amp*.06*sin(PI*v/6)+s*.208*sin(a),.079]
  }
  const feet=sides.map((s,k)=>{
    const move=i%2===k,f=move?sin(PI*u)**2:0
    const step=move?blend(mark(i-1,s),mark(i+1,s),smooth(u)):mark(i,s)
    const lift=.055*f*amp
    const ankle=add(step,[s*.08*f*cos(yaw),s*.08*f*sin(yaw),lift])
    return {side:s,yaw:yaw+s*.31,lift,ankle}
  })
  const [x,y]=blend(feet[0].ankle,feet[1].ankle,.5)
  const weight=amp*mix(.018*sin(1.7*t),.047*sin(PI*b/2),act)
  const lift=phrase(b,5,8,13,15)+phrase(b,30,33,39,41)+phrase(b,42,43,45,46)
  const close=phrase(b,8,10,13,15)+phrase(b,22,24,29,31)+phrase(b,35,36,38,40)
  body(p,[x+weight*cos(yaw),y+weight*sin(yaw),.835+.018*amp*cos(PI*b)],
    yaw+.18*amp*sin(PI*b/4),.052+.073*amp*sin(PI*b/2),weight*1.3,.2*sin(t),-.071*lift)
  legs(p,feet)
  const w=p.waist
  p.arms=sides.map(s=>{
    const r=PI*b/2+s
    const x=.401+amp*act*(.169-.269*close+.057*sin(r))
    const y=-.381-s*.113
    const z=.324+amp*(.085*sin(r)+.241*lift+.082*cue.sky+.084*act*cos(PI*b+s))
    // Constrain the radial reach in each plane. A high flourish must
    // leave the elbow slightly bent even on the more distant side.
    const reach=Math.sqrt((.624**2-y*y)/((x-.188)**2+(z-.451)**2))
    const f=min(1,reach)
    const grip=at(w,s*mix(.188,x,f),y,mix(.451,z,f))
    const phase=calm?.84*sin(PI*b/2+s)*act:TAU*revolutions(b)+(s===1?PI*(.95-.8*close)*act:0)
    const angle=phase+.3*sin(t*1.86+s)*(1-act)
    const length=.573
    const dir=axis(w.x,w.z,s*sin(angle),-cos(angle))
    const tip=add(grip,dir,length)
    return arm(p,s,grip,{dir,tip,length},[.74,.3,-1])
  })
  p.anchors=p.arms.map(a=>a.prop.tip)
}

export function troupePose(id,clock){
  const b=clamp(clock.beat||0,0,48), calm=!!clock.calm
  const p={id,b,t:clock.time,calm,amp:calm?.48:1,spin:0,loop:!!clock.loop,bpm:clock.bpm,
    idle:!clock.playing && !clock.age && !b,cue:response(clock)}
  if(id==='umbrella')umbrella(p)
  else if(id==='koto')koto(p,clock.strokes)
  else poi(p)
  return p
}
