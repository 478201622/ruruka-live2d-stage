// Original acoustic models, rendered once at 24 kHz and resampled by Web Audio.
// No timers, samples, microphone input or network requests.
import {rate,tau,frames,ease,hz,noise,stereo,mode} from './pcm.js'
import {cityVoices} from './city-instruments.js'
import {paradeVoices} from './parade-instruments.js'
import {northVoices} from './north-instruments.js'

// Skin, shell and wood have different decay times. The large drum relaxes
// in pitch just after impact. Stick noise is shortened for a brighter rim.
export function skin(data,f,voice,rand) {
  const rim=voice==='rim', small=voice==='shime'
  const life=rim ? .037 : small ? .092 : .256
  f*=1+.013*rand()
  const modes=rim
    ? [[1,.52,1],[1.87,.48,.72],[3.48,.35,.48],[5.7,.24,.29]]
    : [[1,.9,1],[1.49,.37,.8],[1.59,.47,.76],[2.14,.31,.66],[2.32,.24,.74],
       [2.66,.15,.47],[2.92,.2,.44],[3.58,.18,.4],[4.21,.13,.33],[5.68,.14,.23],
       [7.31,.11,.21],[9.91,.09,.12],[14.1,.11,.073],[19.2,.08,.048]]
  for (const [ratio,g,d] of modes) mode(data,f*ratio,g,life*d,.22*rand())
  if (!rim) {
    mode(data,f*.81,.41,.149)
    mode(data,f*1.019,.21,life*.73,.21)
    mode(data,f*4.77,.34,.038,rand())
  }
  mode(data,518+rand()*31,.29,.017)
  mode(data,1135+rand()*64,.4,.014)
  mode(data,1910+rand()*92,.21,.009)
  let grit=0, edge=0, amp=1.17
  const fall=Math.exp(-1/(rate*(rim ? .008 : .029)))
  for (let i=0;i<Math.min(data.length,frames(.14));i++) {
    const n=rand()
    grit+=.39*(n-grit)
    edge+=.074*(n-edge)
    data[i]+=(.64*grit+.76*edge)*amp
    amp*=fall
  }
}

export function strings(data,f,voice,rand) {
  // A triangular displacement at the pick position suppresses some partials.
  // Stiff strings stretch the partials slightly, with faster losses at the top.
  const silk=voice==='silk', twang=voice==='shamisen'
  const pick=(silk ? .226 : twang ? .088 : .157)+rand()*.027
  const stiffness=silk ? .000041 : .0001
  const life=(silk ? 1.13 : twang ? .38 : .91)*(270/f)**.24
  for (let n=1;n<=24;n++) {
    const pitch=f*n*Math.sqrt(1+stiffness*n*n)
    if (pitch>rate*.445) break
    const bridge=.86+.18*Math.sin(pitch*.0048)+.11*rand()
    const amp=bridge*Math.sin(Math.PI*pick*n)/Math.sin(Math.PI*pick)/n**(silk ? 1.78 : 1.44)
    const d=life/(1+.13*n+.014*n*n)
    mode(data,pitch,amp,d,.61*n+rand()*.21)
    if (n<6) mode(data,pitch*(1.0032+.0009*rand()),amp*.26,d*.82,.68)
  }
  mode(data,329+rand()*9,.23,.071)
  mode(data,788+rand()*28,.16,.035)
  mode(data,1670+rand()*84,.12,.021)
  let pulse=.46
  const loss=Math.exp(-1/(rate*(twang ? .023 : .009)))
  for (let i=0;i<Math.min(data.length,frames(.17));i++) {
    data[i]+=pulse*rand()
    pulse*=loss
  }
}

function wind(data,f,voice,rand,joined) {
  // Air first, then the reedless jet locks to the bore. Long notes develop
  // vibrato, the pitch droops at release and the breath lingers after the tone.
  const high=voice==='matsuri'
  const speed=5.04+rand()*.69, length=data.length/rate
  const attack=joined ? .031 : (high ? .044 : .103)*(1+rand()*.23)
  const onset=joined ? Math.max(-.12,Math.min(.12,joined*.038)) : (high ? .056 : .059)+.026*rand()
  const vibrato=(high ? .008 : .0093)*(1+.33*rand())
  const swell=rand()*.34, breath=rand()*.13
  const gain=Math.min(1,(640/f)**.52)
  let phase=0, drift=0, air=0, low=0, mid=0, prev=0, slow=0
  const r=.955, a=2*r*Math.cos(tau*f/rate)
  for (let i=0;i<data.length;i++) {
    const t=i/rate, end=length-t, n=rand()
    low+=.034*(n-low)
    mid+=.53*(n-mid)
    slow+=.0032*(n-slow)
    const jet=.16*(n-low)+a*air-r*r*prev
    prev=air; air=jet
    const vib=ease((t-.083)/.31)*Math.sin(tau*speed*t+.61*Math.sin(6*t))
    const arc=Math.sin(Math.PI*(t/length+swell))
    const pressure=ease(t/attack)*ease(end/Math.min(.184,length*.33))*(.78+.189*arc+.063*vib+.56*slow)
    drift+=.009*(n-drift)
    phase+=tau*f/rate*(1-onset*(1-ease(t/(attack*1.65)))+.017*drift+vibrato*vib-.026*(1-ease(end/.112)))
    const s=Math.sin(phase), c=Math.cos(phase), h2=2*s*c, h3=s*(3-4*s*s)
    const h4=h2*(2-4*s*s), h5=2*c*h4-h3
    const edge=high ? .285 : .137
    const tone=s+pressure*(edge*h2+(.106+.042*arc)*h3+.041*h4+.023*h5)
    const hiss=(mid-low)*.25+jet*.083
    const tongue=joined ? .14 : .89
    data[i]=gain*(tone*pressure + hiss*((high ? .54 : .72)+breath)*(.21+pressure*.36+rangeAir(t,end,tongue)))
  }
}
function rangeAir(t,end,accent) {
  return accent*(1-ease(t/.127))+.2*(1-ease(end/.09))
}

function chime(data,f) {
  for (const [ratio,level,life] of [[1,.57,.637],[1.006,.36,.63],[2.008,.26,.47],
    [2.714,.42,.39],[4.12,.21,.25],[5.42,.18,.14],[6.78,.11,.065]])
    mode(data,f*ratio,level,life)
}

function sustain(data,f) {
  for (const ratio of [.9945,1,1.006]) {
    const phi=(ratio-1)*226
    mode(data,f*ratio,.29,7,phi)
    mode(data,f*ratio*2,.127,5,.4-phi)
    mode(data,f*ratio*3,.082,4,1+phi)
    mode(data,f*ratio*4,.048,4,.7)
    mode(data,f*ratio*5,.031,4,phi)
    mode(data,f*ratio*7,.02,3,1-.71*phi)
  }
}

function texture(data,f,voice,rand) {
  let phase=0, low=0, mid=0
  for (let i=0;i<data.length;i++) {
    const t=i/rate, n=rand()
    low+=.073*(n-low)
    mid+=.68*(n-mid)
    if (voice==='drop') {
      phase+=tau*f/rate*(.91+.33*ease(t/.078))
      data[i]=(.54*Math.sin(phase)+.17*Math.sin(phase*2.08)+.21*(mid-low))*Math.exp(-t/.047)
    } else {
      const u=i/data.length
      data[i]=(.36*(mid-low)+.49*low)*Math.sin(u*Math.PI)**2*(1+.27*Math.cos(39*t))
    }
  }
}

function fire(data,f,voice,rand) {
  let phase=0, low=0, air=0, level=1
  const loss=Math.exp(-1/(rate*(voice==='blast' ? .137 : .017)))
  for (let i=0;i<data.length;i++) {
    const n=rand()
    low+=.036*(n-low)
    air+=.74*(n-air)
    if (voice==='rise') {
      const u=i/data.length
      phase+=tau*f/rate*(.74+1.31*ease(u))
      data[i]=(.29*Math.sin(phase)+air*.56+low)*(1-.41*u)
    } else {
      data[i]=level*(voice==='blast' ? 4*low+.29*air : .92*(air-low)+.34*n)
      level*=loss
    }
  }
}

// Relative level, attack and damping of each instrument in seconds.
const voices={
  ...cityVoices,
  ...paradeVoices,
  ...northVoices,
  taiko:[.81,.001,.054,skin], shime:[.58,.001,.026,skin], rim:[.4,.0007,.012,skin],
  koto:[.38,.002,.066,strings], silk:[.36,.004,.115,strings], shamisen:[.32,.001,.054,strings],
  bamboo:[.51,.012,.046,wind], matsuri:[.48,.005,.035,wind],
  sho:[.75,.39,.45,sustain], bell:[.27,.002,.11,chime],
  drop:[.26,.002,.04,texture], brush:[.138,.006,.024,texture],
  rise:[.56,.012,.024,fire], blast:[.81,.001,.05,fire], spark:[.82,.0005,.013,fire],
}

function perform(mix,voice,start,duration,midi,level,pan,bend,rand,joined=0) {
  const [volume,attack,release,play]=voices[voice]
  const [left,right]=mix.channels, at=frames(start)
  const count=Math.min(left.length-at,frames(duration))
  const sweep=voice==='taiko' ? .41 : voice==='shime' ? .27 : 0
  const change=2**(bend/12)-1
  const data=new Float32Array(Math.ceil(count*(1+Math.abs(change))+sweep*rate*.03)+2)
  play(data,hz(midi),voice,rand,joined)
  const l=level*volume*Math.sqrt(1-pan), r=level*volume*Math.sqrt(1+pan)
  const fadeIn=1/(rate*attack), fadeOut=1/(rate*release)
  if (!sweep && !bend) {
    for (let i=0;i<count;i++) {
      const v=data[i]*Math.min(1,i*fadeIn,(count-1-i)*fadeOut)
      left[at+i]+=v*l
      right[at+i]+=v*r
    }
    return
  }
  let read=0, drop=sweep
  for (let i=0;i<count;i++) {
    const p=Math.floor(read)
    const v=(data[p]+(data[p+1]-data[p])*(read-p))*Math.min(1,i*fadeIn,(count-1-i)*fadeOut)
    left[at+i]+=v*l
    right[at+i]+=v*r
    read+=1+drop
    drop*=.99795
    if (bend) read+=change*(voice==='whale' ? ease(i/count) : ease((i/rate-.17)/.23)*ease(((count-i)/rate-.08)/.17))
  }
}

// Cross-coupled, damped delay lines give the instruments a shared space.
// Reverb is printed into the master, so seeking also restores the right tail.
function space(mix,wet,decay) {
  const [left,right]=mix.channels
  const a=new Float32Array(809), b=new Float32Array(1123)
  const c=new Float32Array(1367), d=new Float32Array(1553)
  let aa=0, bb=0, cc=0, dd=0
  for (let i=0;i<left.length;i++) {
    const l=left[i], r=right[i]
    aa+=.52*(a[i%809]-aa)
    bb+=.57*(b[i%1123]-bb)
    cc+=.49*(c[i%1367]-cc)
    dd+=.45*(d[i%1553]-dd)
    const half=(aa+bb+cc+dd)*.5
    a[i%809]=l+decay*(half-aa)
    b[i%1123]=r+decay*(half-bb)
    c[i%1367]=-l+decay*(half-cc)
    d[i%1553]=r+decay*(half-dd)
    left[i]+=(bb+cc)*wet
    right[i]+=(aa-dd)*wet
  }
  return mix
}

function finish(mix,peak,rms,tail) {
  let energy=0
  for (const data of mix.channels) {
    let dc=0
    for (let i=0;i<data.length;i++) {
      dc+=.0045*(data[i]-dc)
      data[i]=(data[i]-dc)*ease((data.length-1-i)/(tail*rate))
      energy+=data[i]*data[i]
    }
  }
  const gain=rms/Math.sqrt(energy/(mix.channels[0].length*2) || 1)
  for (const data of mix.channels)
    for (let i=0;i<data.length;i++) {
      const x=data[i]*gain
      data[i]=x/Math.sqrt(1+(x/peak)**2)
    }
  return mix
}

export function render(song) {
  const step=60/song.bpm, out=stereo(song.beats*step)
  const rand=noise(71418323)
  const previous=new Map()
  for (const n of song.notes) {
    let joined=0
    if (['bamboo','matsuri','erhu','suona','singer','violin'].includes(n.voice)) {
      const part=n.voice+n.pan, last=previous.get(part)
      if (last && n.beat-last.beat-last.length<.152) joined=n.midi-last.midi
      previous.set(part,n)
    }
    perform(out,n.voice,n.beat*step,n.length*step,n.midi,n.level,n.pan,n.bend,rand,joined)
  }
  const [wet,decay]=song.room ?? [.174,.813]
  return finish(space(out,wet,decay),.8,.142,.31)
}

export const gestures=Object.freeze(['bloom','wave','sky','encore'])
export function effect(kind,tonic=62) {
  const out=stereo(kind==='encore' ? 2.6 : kind==='sky' ? 2.81 : 1.55)
  const rand=noise(912713)
  const hit=(voice,t,key,length,level,pan)=>perform(out,voice,t,length,tonic+key,level,pan,0,rand)
  if (kind==='bloom') {
    hit('brush',0,0,.64,.63,.15)
    const keys=[7,12,19,24,31,24,19,31]
    keys.forEach((key,i)=>hit('bell',.046*i+.01*i*i,key,1.18,.54-.046*i,-.61+i*.17))
  } else if (kind==='wave') {
    for (let i=0;i<6;i++) hit('drop',i*.081,[0,7,12,7,12,19][i],.43,1-i*.063,-.64+i*.24)
    hit('silk',.07,-5,1.23,.34,.14)
  } else if (kind==='encore') {
    const keys=[-12,-5,0,7,12,19,24]
    keys.forEach((key,i)=>hit('silk',.068*i,key,1.59,.6,-.65+.21*i))
    hit('bell',.56,12,1.98,.79,.21)
    hit('bell',.78,19,1.7,.53,-.32)
  } else if (kind==='sky') {
    // The audience rocket bursts 0.94 seconds after the tap, also in calm mode.
    hit('rise',0,10,.917,.44,-.16)
    hit('blast',.933,-12,.94,1,.1)
    hit('spark',.938,12,.096,.89,-.11)
    hit('taiko',.94,-24,1.38,.56,.03)
    for (let i=0;i<64;i++) {
      const t=Math.abs(rand())
      hit('spark',.99+1.23*t,12,.12,(.4-.28*t)*(.85+.47*rand()),.94*rand())
    }
  }
  return finish(space(out,.177,.82),.3,.064,.23)
}

export function ambience() {
  // Two slow currents with a little spray. Fold the overhang over the start
  // for a seamless loop without a rhythmic fade-to-silence.
  const out=stereo(11), rand=noise(874399)
  for (const [ear,data] of out.channels.entries()) {
    let low=0, swell=0, spray=0, dc=0
    const blend=frames(.65)
    for (let i=0;i<data.length+blend;i++) {
      const t=i/rate, w=rand()
      low+=.049*(w-low)
      swell+=.015*(w-swell)
      spray+=.31*(w-spray)
      dc+=.0025*(w-dc)
      const tide=.61+.24*Math.sin(1.3*t+ear*.59)+.15*Math.sin(3.4*t+ear)
      const v=(.18*(swell-dc)+.056*(low-swell)+.018*(spray-low)*tide)*tide
      if (i<data.length) data[i]=v
      else {
        const j=i-data.length
        data[j]=data[j]*ease(j/blend)+v*(1-ease(j/blend))
      }
    }
  }
  return out
}
