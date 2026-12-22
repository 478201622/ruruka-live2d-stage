// Individual point sources, positioned by the parade mixer. Timings within a
// sample are in seconds so they also work at the end of a slowing procession.
import {rate,tau,frames,mode,noise,ease} from './pcm.js'

function variation(seed,salt){
  const n=Number.isFinite(seed)?seed:0
  const bits=Math.imul(n|0,73315739)^Math.imul(Math.trunc(n%1*65536),1261021)^salt
  return noise(bits||7183069)
}

function finish(data,volume,peak,tail){
  // Short, damped wall reflections. Longer echoes would smear the next step.
  let wall=0,dc=0,power=0
  const n=data.length
  for(let i=0;i<n;i++){
    const a=i>443?data[i-443]:0,b=i>839?data[i-839]:0,c=i>1649?data[i-1649]:0
    wall+=.43*(.35*a-.27*b+.19*c-wall)
    const x=data[i]+wall
    dc+=.0038*(x-dc)
    const v=x-dc
    data[i]=v
    power+=v*v
  }
  const gain=volume/Math.sqrt(power/n||1),end=frames(tail)
  dc=0
  for(let i=0;i<n;i++){
    const v=data[i]*gain
    const y=v/Math.sqrt(1+(v/peak)**2)
    dc+=.0031*(y-dc)
    data[i]=(y-dc)*(i<13?ease(i/13):i>=n-end?ease((n-1-i)/end):1)
  }
  return {rate,channels:[data]}
}

// Cupped palms form a small, short-lived resonator. A second noisy attack
// follows the palm as the fingers close. Each listener keeps their own pitch.
function clap(data,at,f,gain,rand){
  const start=frames(at),n=Math.min(data.length-start,frames(.054+.007*rand()))
  const a=1.884*Math.cos(tau*f/rate),b=1.808*Math.cos(tau*(f*2.07+rand()*238)/rate)
  const fingers=frames(.0073+.0043*rand()),loss=.9964+.00062*rand()
  let first=0,second=0,last=0,prev=0,skin=0,thumb=0,tail=1
  for(let i=0;i<n;i++){
    const x=rand()
    skin+=.61*(x-skin)
    thumb+=.139*(skin-thumb)
    const impulse=(skin-.73*thumb)*tail
    const cup=a*first-.887364*second+.054*impulse
    second=first
    first=cup
    const edge=b*last-.817216*prev+.226*impulse
    prev=last
    last=edge
    data[start+i]+=gain*(cup+edge+.755*impulse+.051*tail*x)*(i<30?i/30:1)
    if(i===fingers)tail+=.62
    tail*=loss
  }
}

function swish(data,at,duration,gain,rand){
  const start=frames(at),n=Math.min(data.length-start,frames(duration))
  let air=0,low=0,weave=0
  const tilt=.17+.048*rand()
  for(let i=0;i<n;i++){
    const t=i/n,arc=4*t*(1-t)
    air+=(tilt+.17*arc)*(rand()-air)
    weave+=.608*(air-weave)
    low+=.076*(weave-low)
    data[start+i]+=(weave-low)*arc*arc*gain
  }
}

function charm(data,at,f,gain){
  const dst=data.subarray(frames(at))
  mode(dst,f,gain,.092)
  mode(dst,f*1.014,gain*.45,.057)
  mode(dst,f*2.672,gain*.27,.031)
}

// The first pair of hands responds quickly. Each subsequent person arrives
// with a different stride and drops out independently after the high point.
export function applause(seed=0,size=1){
  const rand=variation(seed,8421137)
  const amount=Number.isFinite(size)?Math.min(1,Math.max(.4,size)):1
  const people=Math.round(4+16*(amount-.4))
  const seconds=1.25+amount*1.54+.075*rand()
  const out=new Float32Array(frames(seconds))
  for(let j=0;j<people;j++){
    const join=j===0?.032+.012*rand():.079+(.337+.29*amount)*Math.abs(rand())
    const end=seconds-.135-.51*Math.abs(rand())
    const pitch=853+351*rand(),level=.77+.24*rand()
    const pace=.274+.07*rand(),swing=.018*rand()
    let t=join,k=0
    while(t<end){
      const gain=level*(.84+.23*rand())*(.47+.53*ease((t+.06)/.53))*(.33+.67*ease((end-t)/.48))
      clap(out,t,pitch*(1+.056*rand()),gain,rand)
      t+=pace+.022*rand()+(k++%2?swing:-swing)+.021*ease((t-end+.58)/.57)
    }
  }
  for(let i=0;i<3;i++){
    const t=.013+i*(seconds-.44)/3+.071*Math.abs(rand())
    swish(out,t,.417+.088*rand(),.167+.032*i,rand)
  }
  charm(out,seconds*.26+.076*rand(),1396+.54*rand(),.102)
  if(people>8)charm(out,seconds*.58+.093*rand(),1046+1.1*rand(),.091)
  return finish(out,.019+.042*amount,.274,.204)
}

function sole(out,t,f,gain,tip,rand){
  const dst=out.subarray(frames(t))
  mode(dst,f,.94*gain,.033)
  mode(dst,1.63*f,.54*gain,.024)
  mode(dst,2.17*f,.29*gain,.015)
  mode(dst,f*3.31,.21*gain,.009)
  mode(dst,803+127*rand(),tip*gain,.011)
  const n=Math.min(frames(.034),dst.length)
  let air=0
  for(let i=0;i<n;i++){
    air+=.59*(rand()-air)
    dst[i]+=(.24+tip)*air*gain*(1-i/n)**2
  }
}

function wheels(out,rand){
  // Uneven paving stones excite both the near rim and the far axle. Keep
  // the quieter rolling contact between the two brighter wooden knocks.
  let grit=0,low=0,pressure=0
  const onset=frames(.016)
  for(let i=0;i<out.length;i++){
    grit+=.142*(rand()-grit)
    low+=.032*(grit-low)
    pressure+=.005*(low-pressure)
    out[i]+=(grit-low)*(.217+Math.abs(pressure)*1.79)*(i<onset?ease(i/onset):1)
  }
  const gap=.081+.012*rand()
  for(let i=0;i<4;i++){
    const t=.013+i*gap+.009*rand()
    const rim=out.subarray(frames(t))
    sole(out,t,111+9*rand(),i%2?.193:.422,.23,rand)
    mode(rim,353+21*rand(),i%2?.172:.341,.029)
    mode(rim,597+38*rand(),.14,.017)
    mode(rim,192+6*rand(),.126,.046)
  }
}

const groups=['float','lion','band','lamps']
export function footfall(kind,seed=0){
  const i=groups.indexOf(kind)
  if(i<0)return null
  const rand=variation(seed,70468457+i*12721)
  const seconds=[.372,.313,.274,.296][i]+.013*rand()
  const out=new Float32Array(frames(seconds))
  const gain=[.027,.032,.024,.018][i]*(1+.113*rand())
  if(kind==='float')wheels(out,rand)
  else if(kind==='lion'){
    sole(out,.01,97+11*rand(),.89,.13,rand)
    sole(out,.096+.029*rand(),131+13*rand(),.71,.17,rand)
    swish(out,.042,.226,.14,rand)
  }else if(kind==='band'){
    sole(out,.009,143+12*rand(),.78,.46,rand)
    sole(out,.103+.019*rand(),182+14*rand(),.57,.36,rand)
    swish(out,.064,.181,.22,rand)
  }else{
    sole(out,.012,192+17*rand(),.42,.27,rand)
    swish(out,.02+.01*rand(),.132+.013*rand(),.36,rand)
    swish(out,.086+.014*rand(),.129+.024*rand(),.28,rand)
    sole(out,.11+.019*rand(),129+26*rand(),.18,.18,rand)
    if(rand()>.52)charm(out,.073,1046+103*rand(),.064)
  }
  return finish(out,gain,.177,.071)
}
