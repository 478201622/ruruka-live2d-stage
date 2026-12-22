import {rate,tau,frames,ease,hz,mode,noise} from './pcm.js'
import {cityVoices} from './city-instruments.js'
import {bellKeys,kotoKeys} from './city-score.js'
import {streetInstruments as instruments} from './street-instruments.js'
import {fountainKeys} from './parade-score.js'
import {floorKeys,starlitKeys,warblerKeys} from './north-score.js'
import {wishKeys} from './caravan-score.js'
import {alcoveInstruments,alcoveVariants} from './alcove-instruments.js'

// Mono point sources. The mixer positions them according to the current camera,
// so one cached sound covers every object of its kind throughout the city.
const lengths={bell:1.86,water:1.01,paper:.64,wood:.52,applause:1.94,cat:.8,lion:1.27,kite:1.14,drone:.84}
const streetInstruments={...instruments,wish:[1.84,.038,wish],...alcoveInstruments}
export const streetKinds=Object.freeze([...Object.keys(lengths),...Object.keys(streetInstruments)])
export const recentVoiceLimit=7
// The old cache held seven long koto strings. The same mono sample budget
// can hold both the seven floor keys and all eight short clockwork calls.
export const recentFrameLimit=streetInstruments.kotoTap[0].slice(0,recentVoiceLimit)
  .reduce((total,length)=>total+frames(length),0)
// The three long scores leave little space for permanent samples. The new
// props, occasional street calls and wish lamps share the recent cache.
export const onDemand=kind=>Object.hasOwn(alcoveInstruments,kind)||
  ['kotoTap','jet','pearl','floorKey','warbler','wish','lion','kite','drone'].includes(kind)
const variants={bell:bellKeys.length,kotoTap:kotoKeys.length,drumTap:3,box:2,jet:fountainKeys.length,pearl:3,
  starlit:starlitKeys.length,floorKey:floorKeys.length,warbler:warblerKeys.length,wish:wishKeys.length,
  ...alcoveVariants}
const indexOf=(kind,i)=>Number.isFinite(i) ? Math.min((variants[kind]||1)-1,Math.max(0,Math.round(i))) : 0
export const bellIndex=i=>indexOf('bell',i)
export const streetKey=(kind,i)=>variants[kind] ? kind+indexOf(kind,i) : kind

// A pressure pulse with filtered noise at its leading edge.
function rustle(data,at,duration,gain,cutoff,rand) {
  const from=frames(at),end=Math.min(data.length-from,frames(duration))
  let a=0,b=0
  for(let i=0;i<end;i++) {
    const n=rand()
    a+=cutoff*(n-a)
    b+=.093*(a-b)
    data[from+i]+=gain*(a-b)*ease(i/26)*(1-i/end)**3
  }
}

// A barely tapped glass petal and a softer, octave-high answer as it unfolds.
function wish(data,key,rand) {
  const f=hz(wishKeys[key])
  const bloom=data.subarray(frames(.9)),rise=frames(.011)
  mode(bloom,f*2,.32,.231)
  mode(bloom,f*2.007,.097,.185)
  mode(bloom,f*3.005,.11,.166)
  mode(bloom,f*4.038,.066,.099)
  for(let i=0;i<rise;i++)bloom[i]*=ease(i/rise)
  mode(data,f,.91,.46)
  mode(data,f*1.0034,.23,.38)
  mode(data,f*.5,.13,.18)
  mode(data,f*2.007,.25,.24)
  mode(data,f*2.684,.17,.142)
  mode(data,f*4.082,.13,.115)
  mode(data.subarray(frames(.041)),f*3.009,.18,.14)
  mode(data.subarray(frames(.086)),f*5.427,.072,.093)
  rustle(data,0,.16,.174,.52,rand)
  for(let i=0;i<rise;i++)data[i]*=ease(i/rise)
}

function splash(data,rand) {
  rustle(data,0,.46,1.14,.37,rand)
  rustle(data,.124,.83,.53,.58,rand)
  for(let j=0;j<37;j++) {
    const offset=frames(.027+.52*Math.abs(rand())**1.63)
    const size=frames(.052+.034*rand()), f=876+637*rand()
    let phase=0
    for(let i=0;i<size;i++) {
      const t=i/size
      phase+=tau*f/rate*(.81+.39*t)
      data[offset+i]+=.081*Math.sin(phase)*Math.sin(Math.PI*t)*(1-t)
    }
  }
}

function applause(data,rand) {
  for (let person=0;person<8;person++) {
    const gap=.269+.068*rand()
    let t=person===0 ? .003 : .38*Math.abs(rand())
    while(t<1.79) {
      const weight=(.74+.23*rand())*ease((1.86-t)/.76)
      rustle(data,t,.092+.025*rand(),weight,.53+.21*rand(),rand)
      rustle(data,t+.007,.068,.67*weight,.55,rand)
      const snap=data.subarray(frames(t))
      mode(snap,706+273*rand(),weight*.58,.012)
      mode(snap,1328+327*rand(),weight*.4,.008)
      mode(snap,2173+458*rand(),weight*.21,.007)
      t+=gap+.029*rand()
    }
  }
}

function animal(data,cat,rand) {
  let phase=0,air=0,jitter=0
  for(let i=0;i<data.length;i++) {
    const t=i/rate, n=rand()
    air+=.37*(n-air)
    jitter+=.013*(n-jitter)
    if (cat) {
      // A closed nasal attack opens into the descending vowel.
      const mouth=ease((t-.051)/.14)*ease((.71-t)/.23)
      phase+=tau/rate*(497+261*ease(t/.18)-319*ease((t-.23)/.4)+12*Math.sin(39*t)+99*jitter)
      const tone=Math.sin(phase)+.45*Math.sin(2*phase)+mouth*(.44*Math.sin(3*phase)+.29*Math.sin(4*phase))
      data[i]=(.27+.73*mouth)*ease(t/.057)*ease((.73-t)/.16)*(tone+.12*air)
    } else {
      const pressure=ease(t/.118)*ease((1.19-t)/.76)
      phase+=tau/rate*(53+37*pressure+112*jitter+6*Math.sin(t*41))
      const pulses=.67+.27*Math.sin(.56*phase)+.18*Math.sin(.28*phase)
      const larynx=Math.sin(phase)+.87*Math.sin(phase*2.06)+.68*Math.sin(phase*3.07)+.51*Math.sin(phase*5.09)
      data[i]=pressure*pulses*(larynx+.73*air+12.6*jitter)
    }
  }
}

function air(data,electric,rand) {
  let phase=0,low=0,mid=0
  for (let i=0;i<data.length;i++) {
    const t=i/rate, n=rand()
    low+=.069*(n-low)
    mid+=.44*(n-mid)
    if (electric) {
      phase+=tau/rate*(276+445*ease(t/.083)-181*ease((t-.083)/.42))
      const tint=Math.sin(phase+.4*Math.sin(phase*3.08))+.27*Math.sin(phase*4)
      data[i]=(tint*.59+mid*.27)*Math.exp(-t/.208)
    } else {
      const tension=ease(t/.37)*ease((1.11-t)/.58)
      phase+=tau/rate*(542+314*tension+24*Math.sin(t*30))
      data[i]=(.5*low+.17*mid+.036*Math.sin(phase))*tension*(.82+.18*Math.cos(t*65))
    }
  }
}

export function street(kind,index=0) {
  if (!streetKinds.includes(kind)) return null
  const instrument=streetInstruments[kind],key=indexOf(kind,index)
  const seconds=instrument?.[0]??lengths[kind]
  const length=typeof seconds==='number'?seconds:seconds[key]
  const data=new Float32Array(frames(length)), rand=noise(79142817+(instrument?key*523:0))
  if (instrument) instrument[2](data,key,rand,rustle)
  else if (kind==='bell') {
    cityVoices.glass[3](data,hz(bellKeys[key]),'glass',rand)
  } else if (kind==='wood') {
    for(const [t,f,level] of [[0,468,1],[.132,721,.59]]) {
      const click=data.subarray(frames(t))
      mode(click,f,level,.057)
      mode(click,f*1.79,level*.6,.027)
      mode(click,f*3.94,level*.41,.014)
      rustle(data,t,.062,level,.55,rand)
    }
  } else if (kind==='paper') {
    for (const t of [0,.054,.148,.204,.413]) rustle(data,t,.202,.38,.79,rand)
    for(let j=0;j<54;j++) rustle(data,Math.abs(rand())*.48,.012,.16,.87,rand)
  } else if (kind==='water') splash(data,rand)
  else if (kind==='applause') applause(data,rand)
  else if (kind==='cat' || kind==='lion') animal(data,kind==='cat',rand)
  else air(data,kind==='drone',rand)
  let power=0,dc=0
  for (let i=0;i<data.length;i++) {
    dc+=.007*(data[i]-dc)
    data[i]=(data[i]-dc)*ease(i/18)*ease((data.length-1-i)/2310)
    if (i>=517) data[i]+=(kind==='applause' ? .34 : .146)*data[i-517]
    power+=data[i]**2
  }
  const level=instrument?.[1]??.056
  const gain=(typeof level==='number'?level:level[key])/Math.sqrt(power/data.length)
  // The soft knee can introduce a slight bias on asymmetrical plucks.
  dc=0
  for (let i=0;i<data.length;i++) {
    const v=data[i]*gain
    const limited=v/Math.sqrt(1+(v/.267)**2)
    if(instrument)dc+=.0028*(limited-dc)
    data[i]=(limited-dc)*ease((data.length-1-i)/352)
  }
  return {rate,channels:[data]}
}

function bankOf(kinds) {
  const bank={}
  for (const kind of kinds) {
    for(let i=0;i<(variants[kind]||1);i++) bank[streetKey(kind,i)]=street(kind,i)
  }
  return bank
}

// Pen strokes must stay available even after the player switches instruments.
export const streetBank=()=>bankOf(streetKinds.filter(kind=>!onDemand(kind)))
export const northBank=()=>bankOf(['floorKey','warbler'])
