// All motion is evaluated from the show clock, so a paused exposure can be
// redrawn from a different eye or in a reflection without advancing anything.
import {add,blend,clamp,mix,rad,smooth} from '../sim.js'
import {drawSet} from './pavilions.js'
import {fairgrounds} from './fairgrounds.js'
const {PI,sin,cos,abs,min,max,floor,sqrt,hypot,exp}=Math,TAU=2*PI
const Z=[0,0,1],gold=[3.58,1.54,.25],pearl=[3.28,2.41,1.31],fire=[3.61,.325,.036]
const pink=[2.77,.45,1.015],mint=[.165,2.215,2.51],blue=[.388,.91,2.62]
const fract=x=>x-floor(x)
const noise=i=>fract(sin(i*41.359+3.215)*16384.374)
const polar=(r,a,z=0)=>[r*cos(a),r*sin(a),z]
const rise=(x,a,b)=>smooth((x-a)/(b-a))
const bell=(x,a,b,c,d)=>rise(x,a,b)*(1-rise(x,c,d))

function context(g,stage,clock){
  const {p,id,cueScale:unit=1}=stage,{view}=g,c=cos(stage.yaw*rad),s=sin(stage.yaw*rad)
  const world=v=>[p[0]+unit*(c*v[0]+s*v[1]),p[1]+unit*(-s*v[0]+c*v[1]),p[2]+unit*v[2]]
  const vector=v=>[unit*(c*v[0]+s*v[1]),unit*(-s*v[0]+c*v[1]),unit*v[2]]
  const dx=view.eye[0]-p[0],dy=view.eye[1]-p[1]
  const eye=[c*dx-s*dy,s*dx+c*dy,view.eye[2]-p[2]]
  const range=hypot(...eye)/unit,mirror=view.mirror,far=clock.far||range>19
  const simple=clock.light||mirror||range>11,calm=clock.calm
  const beat=clock.playing?clock.beat:0
  const active=clock.playing?1-rise(beat,46,48):0
  const energy=clock.energy*active
  const strong=bell(beat,0,8,45,48)*active
  const finale=bell(beat,38,42,45.5,48)*active
  const hue=stage.hue??fairgrounds[id]?.hue??(id==='fan'?pink:id==='flute'?mint:gold)
  const cues=[]
  // At most the two freshest gestures of each kind survive a rapid tap burst.
  for(const kind of ['bloom','wave','sky']){
    const pending=[]
    for(const q of clock.cues){
      if(q.kind!==kind||q.age<0||q.age>4.5)continue
      if(!pending.length||q.age<pending[0].age)pending.unshift(q)
      else if(pending.length===1||q.age<pending[1].age)pending[1]=q
      pending.length=min(pending.length,2)
    }
    cues.push(...pending.slice(0,simple||calm?1:2))
  }
  const pulse=delay=>{
    const phase=fract((beat-delay)/4)
    let k=active*(calm?.29*energy:.65*exp(-phase*9)+.3*energy)
    for(const q of cues)if(q.kind==='wave'){
      const x=q.age-.29*delay
      k=max(k,bell(x,0,.22,.41,1.08))
    }
    return k
  }
  // Do not place opaque props between a reverse camera and the performer.
  const clear=(x,y,r)=>{
    if(mirror)return true
    const u=clamp((eye[0]*x+eye[1]*y)/(dx*dx+dy*dy||1),0,1)
    return eye[2]*u>3.7||hypot(x-eye[0]*u,y-eye[1]*u)>r
  }
  return {
    id,far,mirror,simple,calm,cues,beat,active,strong,finale,energy,pulse,hue,clear,strokes:clock.strokes,
    bpm:clock.bpm,wind:clock.time*(calm?.28:1),water:-p[2]+.039,
    lights:[],shadows:[],wakes:[],
    tri:(a,b,d,rgb,k)=>g.tri(world(a),world(b),world(d),rgb,k),
    quad:(a,b,d,e,rgb,k)=>g.quad(world(a),world(b),world(d),world(e),rgb,k),
    line:(a,b,w,rgb,k)=>g.line(world(a),world(b),unit*w,rgb,k),
    disk:(a,u,v,rgb,k)=>g.disk(world(a),vector(u),vector(v),rgb,k),
    ring:(a,u,v,w,rgb,k,n)=>g.ring(world(a),vector(u),vector(v),unit*w,rgb,k,n),
    glow:(a,r,rgb,k)=>g.glow(world(a),unit*r,rgb,k)
  }
}
function ripple(s,o,r,w,rgb,k,n=s.simple?20:42){
  if(r>.01&&k>.002)s.ring(o,[r,0,0],[0,r,0],w,rgb,k,n)
}

// A mortar shell climbs on a decelerating arc before opening into a sphere
// of sparks. Both the head and each trail sample the same ballistic path.
function shell(s,t,seed,side,high,amount=1){
  if(t<0||t>3.22)return
  const reduced=s.simple||s.calm
  // The hand-triggered shell occupies the clear space inside the scenery.
  // The scored bursts are more distant, beyond the shrine lantern racks.
  const depth=high?13+noise(seed)*3:1.056+noise(seed)*.291
  const x=side*(high?3.42+noise(seed+2)*2.8:.901+noise(seed+2)*.191)
  const apex=high?4.99+noise(seed+8)*.94:2.267+noise(seed+8)*.202
  const at=u=>[x*(.58+.42*u),depth+.59*(u-1),mix(.23,apex,u*(1.56-.56*u))]
  // The manual shell's opening shares its cue with the audio transient.
  const launch=high&&s.calm?1.18:.94,age=t-launch,color=[gold,pink,mint,fire][Math.abs(seed|0)%4]
  if(!high&&s.calm)amount*=.72
  if(age<.27){
    const u=min(1,t/launch),head=at(u)
    for(let i=0;i<(reduced?4:10);i++){
      const a=u-i*.024,b=a-.024
      if(b<0)continue
      s.line(at(a),at(b),high?.024:.013,gold,(1-i*.092)*amount*(1-rise(age,0,.27)))
    }
    s.glow(head,high?.47:.235,pearl,amount*(1-rise(age,0,.27)))
  }
  if(age<=0)return
  const size=(high?2.07:.625)*(s.calm?.78:1)
  const n=s.far?11:reduced?19:43,steps=reduced?2:5
  const o=at(1)
  if(!s.calm)s.glow(o,size*.49,pearl,.68*amount*(1-rise(age,.02,.345)))
  for(let i=0;i<n;i++){
    const a=TAU*(.381966*i+seed*.137)
    const d=(i+.5)*2/n-1,f=sqrt(1-d*d)
    const ray=[cos(a)*f,d,sin(a)*f],radius=size*(.82+.36*noise(i+seed))
    const k=amount*bell(age,0,.126,1.07,1.46+.69*noise(13*i+seed))
    if(k<.002)continue
    const star=u=>{
      const r=radius*(1-exp(-u*(s.calm?1.21:2.23)))
      return [o[0]+ray[0]*r+.038*u*u,o[1]+ray[1]*r,o[2]+ray[2]*r-size*u*u*.122]
    }
    let head=star(age)
    const tint=i%4?color:pearl
    s.glow(head,size*(high?.087:.128),tint,k)
    for(let j=1;j<=steps;j++){
      const u=age-j*.41/steps
      if(u<0)break
      const tail=star(u)
      s.line(head,tail,size*.0089,tint,k*(1-j/(steps+1)))
      head=tail
    }
  }
}
function drumLight(s){
  // Along the bridge, the downbeat travels from one pair of lanterns to the next.
  for(const side of [-1,1])for(let i=0;i<(s.far?3:s.simple?7:12);i++){
    const j=i*(s.simple?2:1),k=s.pulse(j*.27)
    const o=[side*1.835,5.71+j*1.59,.19]
    s.glow(o,.23+.38*k,gold,.13+.8*k)
    if(k>.05)s.glow(add(o,Z,.132),.115,pearl,k)
  }
  if(s.active){
    const count=s.simple?1:3
    for(let i=0;i<count;i++){
      const t=(fract(s.beat/(s.calm?2:1))+i)/count
      if(s.beat<i)continue
      ripple(s,[0,-.11,.052+.036*t],.48+t*2.11,.014+.009*(1-t),i%2?fire:gold,
             s.active*(1-t)*(.44+.39*s.strong)*(s.calm?.56:1))
    }
    const n=s.far?8:s.simple?12:24
    for(let i=0;i<n;i++){
      const a=(i+.5)*TAU/n
      if(abs(cos(a))<.49&&sin(a)<0)continue
      const u=fract(s.beat*(s.calm?.24:.5)-a/TAU)
      const h=(.16+s.strong*.39+s.finale*.38)*(s.calm?.52:1)*(.19+.81*sin(u*PI)**2)
      const t=s.active*(.36+.26*s.energy)
      const r=1.66+.26*sin(PI*u)
      const steps=s.simple?3:7
      const point=(j,edge)=>{
        const v=j/steps
        const curl=.107*v+.048*sin(6*u+a+v*6)*v
        const w=(.043+.032*sin(PI*v))*(1-v**1.35)
        return polar(r+.19*v*v,a+curl+edge*w,.041+h*v)
      }
      for(let j=0;j<steps;j++){
        const v=j/steps
        s.quad(point(j,-1),point(j,1),point(j+1,1),point(j+1,-1),fire,t*(.89-.48*v))
        if(!s.simple)s.line(point(j,0),point(j+1,0),.036*(1-v),gold,t*(1-v))
      }
      s.glow(point(0,0),.31,fire,t)
      s.glow(point(steps,0),.092,gold,t*.65)
    }
    for(const [beat,seed,side] of [[13,8,-1],[21,3,1],[30,4,-1],[32,5,1],[38,11,-1],[39,6,1],[42,4,1],[42.7,9,-1],[44,12,0]]){
      if(s.calm&&seed%2)continue
      shell(s,(s.beat-beat)*60/s.bpm,seed,side,true,s.active*.91)
    }
  }
  for(let i=0;i<(s.simple?14:43);i++){
    const t=fract(s.wind*(.19+.26*noise(i))+noise(73+i))
    const side=i%2?1:-1
    const p=[side*(1.19+1.51*noise(i+5)+.126*sin(9*t+i)),1.04+1.17*sin(i),.08+t*(1.36+s.strong*1.15)]
    s.glow(p,.041+.045*noise(i),i%2?gold:fire,(.43+.47*s.strong)*sin(t*PI))
  }
}

const flowers=[[2.32,1.036,1.455],[1.867,.31,.654],[2.41,1.56,1.686]]
// Two folded faces, a rounded tip and a shallow notch. Tumble the petal
// around its own long axis while wind carries its centre along an arc.
function petal(s,o,r,a,b,color,k){
  if(k<.017)return
  const u=[r*cos(a),r*sin(a),0],v=[-r*sin(a)*cos(b),r*cos(a)*cos(b),r*sin(b)]
  const p=(x,y)=>add(add(o,u,x),v,y)
  const start=p(-.99,0),end=p(.823,0)
  if(s.simple)s.quad(start,p(.17,.566),end,p(.17,-.566),color,k)
  else for(const side of [-1,1]){
    const mid=add(p(.116,side*.646),Z,.226*r),tip=p(.988,side*.311)
    s.quad(start,mid,tip,end,side>0?color:blend(color,pink,.27),k)
  }
}
function petals(s,seed,t,count,burst){
  const n=s.calm?Math.ceil(count*.47):count
  for(let j=0;j<n;j++){
    const i=j+seed*73,side=j%2?1:-1
    const u=burst?(t-.638*noise(i))/3.36:fract(noise(i)+t*(.139+.093*noise(i+9)))
    if(u<=0||u>=1)continue
    const k=bell(u,0,.083,.815,1)
    const turn=noise(i+38)*TAU
    const lift=burst?.704*sin(u*PI):.245*sin(4*u+turn)
    const x=side*(.648+2.24*noise(i+16))*(1-.49*u)+(.36+.59*u)*sin(4*u+turn)
    const y=.49+2.052*noise(i+8)-1.127*u+.27*cos(6*u+turn)
    const z=(2.71+.94*noise(i+14))*(1-u*u)+lift
    const p=[x,y,z]
    // A soft lower bound on depth near the centre steers each petal behind
    // the performer without a pop as it drifts across the silhouette.
    const margin=.39-y
    p[1]+=.5*(sqrt(margin*margin+.07)+margin)*(1-rise(abs(x),.45,1.14))
    const r=.035+.044*noise(i+19)
    petal(s,p,r,turn+u*9.23,turn*.35+u*12.96,flowers[j%3],k*.943)
    if(j%5===2)s.lights.push([p,.107,flowers[j%3],k*.42])
  }
}

function butterfly(s,q,r,t,c,k){
  const tilt=.36*sin(2*t),sweep=.44+.42*cos(t*8.3)
  const dir=[sin(tilt),-.478,cos(tilt)]
  for(const side of [-1,1]){
    const u=[side*cos(tilt)*cos(sweep),sin(sweep),-side*sin(tilt)*cos(sweep)]
    const p=(x,y)=>add(add(q,u,x*r),dir,y*r)
    const a=p(1.173,.678),b=p(.896,-.105),d=p(.738,-.76),v=p(.134,-.4)
    s.tri(q,p(.94,1.02),a,c,k)
    s.tri(q,a,b,pearl,k)
    s.tri(q,b,d,c,k)
    s.tri(q,d,v,gold,k)
    if(!s.simple){
      s.line(a,b,.007,gold,k)
      s.line(q,p(.94,1.02),.005,pink,k)
      s.line(p(.0,.17),p(.196,.462),.003,gold,k)
    }
  }
  s.line(add(q,dir,-.404*r),add(q,dir,.34*r),.009,gold,k)
  s.lights.push([q,.162,c,.24*k])
}
function snow(s){
  petals(s,9,s.wind,s.simple?11:29,false)
  const count=s.simple?2:5
  for(let j=0;j<count;j++){
    const t=s.wind*(.58+.029*j)+j*2.53,side=j%2?1:-1
    const x=side*(1.396+.572*cos(t+j)),y=.165+.73*sin(1.13*t+j)
    const o=[x,y,1.3+.671*sin(t*.948+j*1.47)+.11*sin(t*3)]
    butterfly(s,o,.089+.023*cos(t),t*1.47,j%2?pink:mint,j<2?.918:.71*s.strong)
  }
  if(!s.active)return
  // A fan sweep releases a wave of petals. Each wave persists beyond the
  // next downbeat, so opening and catching gestures read as one movement.
  for(let start=5;start<43;start+=4){
    const t=s.beat-start
    if(t<=0||t>=5.91)continue
    const side=start%8===5?1:-1
    for(let j=0;j<(s.simple||s.calm?12:33);j++){
      const i=j+87*start,u=(t-.94*noise(i))/4.96
      if(u<=0||u>=1)continue
      const k=bell(u,0,.087,.768,1)*s.active
      const a=TAU*noise(i+13)
      const x=side*(.728+2.074*sin(2.31*u)+.407*cos(a+7*u)*u)
      const y=.76+.591*cos(6*u+a)
      const z=1.154+1.81*sin(u*PI)-u+.42*sin(a+5*u)
      const p=[x,y,z]
      petal(s,p,.041+.04*noise(i+4),a+u*11,a-u*8,flowers[i%3],k)
      if(!s.calm&&j%5===0)s.lights.push([p,.093,pearl,k*.69])
    }
  }
  // Map the entire four-second shower onto the last eight beats, including
  // the fan closure at 47–48. Audience-triggered showers remain in seconds.
  if(s.beat>=40)petals(s,32,(s.beat-40)*.5,s.simple?31:102,true)
}

const coral=[2.048,.148,.037],porcelain=[1.791,1.677,1.442],black=[.016,.027,.061]
// The body follows the tangent to the jump. Cross-sections further down the
// spine oscillate out of phase, so the tail continues to swim through the arc.
function koi(s,o,f,t,size,red){
  const m=hypot(f[0],f[1]),u=1/hypot(...f)
  const right=[f[1]/m,-f[0]/m,0],up=[-f[0]*f[2]*u/m,-f[1]*f[2]*u/m,m*u]
  const mark=red?coral:[.079,.569,.964]
  const p=(x,y,z)=>{
    const wave=.094*max(0,.082-x)*2.6*sin(15*t+7*x)
    return add(add(add(o,f,x*size*u),right,(y+wave)*size),up,z*size)
  }
  const profile=[[.304,.024],[.239,.078],[.101,.113],[-.057,.108],[-.217,.062],[-.33,.028]]
  const at=(i,a)=>p(profile[i][0],profile[i][1]*cos(a),profile[i][1]*1.146*sin(a))
  const n=s.simple?5:8
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n
    s.tri(at(0,a),at(0,b),p(.304,0,0),black)
    for(let j=0;j<profile.length-1;j++){
      const spot=(i+j*2+2)%5
      const c=j===0||j===3&&i%3===0||j===2&&i%4<2?mark:j===1&&spot===0?black:porcelain
      const k=.788+.214*sin(a+.416)
      s.quad(at(j,a),at(j,b),at(j+1,b),at(j+1,a),[k*c[0],k*c[1],k*c[2]])
    }
  }
  s.tri(p(.079,0,.124),p(-.124,0,.194),p(-.204,0,.055),mark)
  for(const e of [-1,1]){
    const tip=p(-.564,.022*e,.166*e)
    s.tri(p(-.227,0,.024*e),tip,p(-.472,0,0),mark)
    s.tri(p(-.472,0,0),tip,p(-.561,0,.054*e),porcelain)
    s.tri(p(.074,.098*e,-.012),p(-.136,.216*e,-.083),p(-.136,.101*e,-.061),mark)
    s.line(p(.181,.102*e,.027),p(.199,.102*e,.027),size*.024,black)
    if(!s.simple)s.line(p(.188,.112*e,.035),p(.198,.112*e,.035),size*.008,pearl)
    if(!s.simple)s.line(p(.263,.053*e,-.027),p(.33,.106*e,-.079),.004,pearl)
  }
}
function school(s){
  const leap=(u,side,index)=>{
    const size=index===0?1.04:.736,arc=(s.calm?.535:1.239)*size
    // Jump obliquely across the audience's sight line, clear of the dais.
    const x=side*(2.84+.321*index),dx=-side*2.182
    const y=index===0?-1.057:2.764,dy=index===0?-.883:-.618
    const pos=t=>[x+dx*t,y+dy*t,s.water-.103+4*arc*t*(1-t)]
    if(u>-.09&&u<1.12){
      koi(s,pos(u),[dx,dy,4*arc*(1-2*u)],u,size,(index+side+3)%3!==0)
      for(let j=1;j<=(s.simple?4:11);j++){
        const v=u-j*.031
        if(v<0||v>1)continue
        const q=add(pos(v),[.057*sin(j*2.76),.045*cos(j*2.399),-.0021*j*j])
        s.lights.push([q,.079,mint,.73*(1-j/12)])
      }
    }
    for(const contact of [0,1]){
      const age=(u-contact)*2.2
      if(age<=0||age>1.243)continue
      const q=pos(contact)
      q[2]=s.water+.012
      s.wakes.push([q,.057+age*.721,.014,mint,.668*(1-age/1.243)])
      for(let j=0;j<(s.simple?5:13);j++){
        const z=age*(1.245+noise(j)-3.72*age)
        if(z>0)s.lights.push([add(q,polar(age*.74,j*2.399,z)),.087,pearl,.74])
      }
    }
  }
  if(!s.active){
    // A single pair occasionally breaks the surface between songs.
    const t=fract(s.wind*.079)
    leap(t*6.32-1.22,-1,1)
    leap(t*6.32-4.33,1,1)
    return
  }
  for(let start=3;start<=43;start+=4){
    const side=start%8===3?-1:1
    const t=(s.beat-start)/2.447
    if(t<-.2||t>2.46)continue
    leap(t,side,0)
    if(!s.calm&&!s.simple&&start>=11)leap(t-.269,side,1)
    if(start>=35||start%16===7)leap(t-.465,-side,0)
  }
}
function moonlight(s){
  for(const args of s.wakes)ripple(s,...args)
  for(let i=0;i<(s.simple?18:48);i++){
    const t=fract(s.wind*.151+noise(i))
    const p=polar(1.665+.717*noise(i+19),noise(i+4)*TAU+.246*t,.045+t*(1.27+s.strong))
    s.glow(p,.044+.058*noise(i+22),i%3?mint:pearl,.694*sin(t*PI))
  }
  if(!s.active)return
  for(let i=0;i<(s.simple?2:4);i++){
    const t=(s.beat-2*i)%8/8
    if(t<=0)continue
    const k=sin(t*PI)**.84*s.active
    ripple(s,[0,0,s.water],1.362+4.831*t,.024,i%2?mint:blue,.614*k)
    if(!s.simple)ripple(s,[0,0,s.water],1.507+4.831*t,.012,pearl,.318*k)
  }
  const enter=rise(s.beat,5,14),gather=rise(s.beat,19,39)
  const k=enter*s.active
  if(!k)return
  const y=3.75,z=2.553,r=.948
  const point=(a,offset=0)=>[(r+offset)*cos(a),y,z+(r+offset)*sin(a)]
  // Two opposite currents of starlight rise out of the water and curl into
  // the same orbit. On the last phrase the unfinished strokes join as a ring.
  const n=s.simple?16:42
  for(const side of [-1,1]){
    const speed=s.calm?.044:.156
    const t0=side===1?0:PI
    for(let i=0;i<n;i++){
      const t=fract(i/n+s.wind*speed)
      const a=t0+TAU*t
      const from=[side*(1.943+.258*cos(6*t)),.951+1.52*t,s.water+2.27*t]
      const to=point(a,.183*sin(3*a+s.wind)*(1-gather))
      const p=blend(from,to,smooth(min(1,t*1.44+gather*.973)))
      s.glow(p,.07+.071*noise(i),i%4?mint:pearl,.762*k*bell(t,0,.14,.926,1))
    }
    const end=PI*(.228+.772*gather)
    const phase=side<0?PI:0
    const angle=t=>phase+s.wind*.317+t*end
    for(let j=0;j<n;j++){
      const a=angle(j/n),b=angle((j+1)/n),h=.392+.586*j/n
      s.line(point(a),point(b),.012+.012*s.finale,mint,h*k)
      if(!s.simple){
        const w=.043+.041*sin(a+side)
        s.line(point(a,w),point(b,.043+.041*sin(b+side)),.007,pearl,h*k)
      }
    }
    s.glow(point(angle(1)),.298,pearl,.755*k)
  }
  if(s.finale){
    s.disk([0,y,z],[r,0,0],[0,0,r],mint,.101*s.finale)
    for(let i=0;i<12;i++){
      const a=i*TAU/12+s.wind*.317
      const q=point(a,.122)
      s.line(q,point(a,i%3?.168:.245),.014,pearl,.68*s.finale)
      if(i%3===0)s.glow(q,.23,pearl,.81*s.finale)
    }
  }
}

function gestureLight(s){
  for(const q of s.cues){
    if(q.kind==='sky')shell(s,q.age,q.seed,q.seed%2?1:-1,false)
    if(q.kind==='wave')for(let i=0;i<3;i++){
      const t=(q.age-i*.27)/1.89
      if(t<=0||t>=1)continue
      const k=sin(t*PI)*(s.calm?.52:.86),r=.486+t*2.4
      ripple(s,[0,0,.054],r,.018,i===1?pearl:s.hue,k)
      const n=s.simple?16:32
      for(let j=0;j<n;j++){
        const a=j*TAU/n
        const o=polar(r,a,.107+.14*sin(PI*t)*(1+sin(4*a+7*t)))
        s.glow(o,.116,i===1?pearl:s.hue,k)
      }
    }
  }
}
function finish(s,gfx,lighting){
  for(const q of s.cues)if(q.kind==='bloom')petals(s,q.seed,q.age,s.simple?25:75,true)
  gfx.flush(1)
  for(const args of s.lights)s.glow(...args)
  if(lighting)lighting(s)
  gestureLight(s)
  gfx.flush(2)
}

// Host stages using their own sets can share just the audience gestures.
export function drawAudienceCues(gfx,stage,clock){
  if(!clock.cues?.length)return
  const s=context(gfx,stage,clock)
  if(s.cues.length)finish(s,gfx)
}
export function drawScenery(gfx,stage,clock){
  const s=context(gfx,stage,clock),fair=fairgrounds[s.id]
  if(fair)fair.build(s)
  else drawSet(s)
  if(s.id==='flute')school(s)
  gfx.flush(0)
  for(const args of s.shadows)s.disk(...args)
  if(s.id==='fan')snow(s)
  if(fair?.paper)fair.paper(s)
  finish(s,gfx,fair?.light??(s.id==='drum'?drumLight:s.id==='flute'?moonlight:null))
}
