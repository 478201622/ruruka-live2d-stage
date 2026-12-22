// The parade is a movable point source. The listener supplies stereo position.
// Preserve the timbres of the seated shows when their players take to the road.
import {rate,tau,hz,frames,noise,mode,ease} from './pcm.js'
import {skin,strings} from './synthesis.js'
import {cityVoices} from './city-instruments.js'
import {paradeVoices} from './parade-instruments.js'

// Small festival flute, long vertical flute and vessel whistle. Lipping into
// a note takes less time after a short grace note than after a breath.
function flute(data,f,voice,rand,joined){
  const high=voice==='fife',closed=voice==='ocarina'
  const speed=5.2+.61*rand(),start=joined?.043:high?.065:.092
  const slide=joined?Math.max(-.088,Math.min(.088,joined*.034)):.036+.012*rand()
  const edge=closed?.104:high?.336:.211,drift=rand()*tau
  let phase=0,jet=0,low=0,breath=0,tubeAir=0,previous=0
  const resonance=1.91*Math.cos(tau*f/rate)
  for(let i=0;i<data.length;i++){
    const t=i/rate,end=(data.length-i)/rate,n=rand()
    jet+=.39*(n-jet)
    low+=.057*(jet-low)
    breath+=.006*(low-breath)
    const vibrato=Math.sin(t*tau*speed+drift)*ease((t-.063)/.241)
    const shape=ease(t/start)*ease(end/.136)
    const air=.36+.64*(1-ease(t/.066))+.32*(1-shape)
    const wind=resonance*tubeAir-.912025*previous+.143*(jet-low)
    previous=tubeAir
    tubeAir=wind
    const pressure=.79+.11*Math.sin(Math.PI*i/data.length)+.049*vibrato+.31*breath
    const tuning=1-slide*(1-ease(t/start))+.0074*vibrato+.021*breath-.017*(1-ease(end/.071))
    phase+=tau*f/rate*tuning
    const s=Math.sin(phase),c=Math.cos(phase),oct=2*s*c
    const h3=s*(3-4*s*s),h4=oct*(2-4*s*s)
    const tube=s+edge*pressure*(oct+.59*h3+.207*h4+.093*(2*c*h4-h3))
    data[i]=tube*pressure*(.48+.51*shape)+air*((closed?.296:.382)*(jet-low)+.081*wind)
  }
}

// The ears of the rabbit lamps bounce to two pitched bamboo blocks.
function block(data,f,voice,rand){
  for(const [ratio,level,life] of [[1,.99,.114],[2.92,.46,.042],[5.28,.17,.017],[6.9,.081,.012]]){
    mode(data,f*ratio,level,life,rand()*.18)
  }
  mode(data,272+rand()*12,.19,.061)
  mode(data,1342+rand()*29,.23,.022)
}

// Muted soundboard under the melody. The upper partials die quickly so the
// bass string can share the same bar with the drum's pitched sustain.
function lute(data,f,voice,rand){
  const spread=1.003+rand()*.0008
  mode(data,f,.94,.592,.37)
  mode(data,spread*f,.26,.474,.73)
  mode(data,2.0005*f,.43,.349,.71)
  mode(data,3.0024*f,.217,.227,.59)
  mode(data,4.007*f,.16,.156,.81)
  mode(data,5.014*f,.095,.091,.48)
  mode(data,712+rand()*33,.17,.024)
  mode(data,1786+rand()*41,.13,.013)
}

const instruments={
  ...cityVoices,...paradeVoices,
  lute:[.359,.004,.117,lute],
  taiko:[.71,.0014,.047,skin],shime:[.5,.0013,.028,skin],rim:[.48,.001,.019,skin],
  silk:[.364,.006,.138,strings],shamisen:[.31,.002,.058,strings],
  xiao:[.49,.052,.083,flute],fife:[.41,.028,.054,flute],ocarina:[.46,.036,.069,flute],
  block:[.51,.002,.042,block]
}

// Short reflections off the stall awnings and the opposite wall. The tail of
// each instrument, wall reflection and DC filter follows the cyclic timeline.
// Only one-shots have a fade to silence, so a listener can linger for many laps.
function master(dry,loop,rms){
  const n=dry.length,wet=new Float32Array(n),warm=loop?frames(.18):0
  const pad=warm+2383,history=new Float32Array(n+pad)
  if(loop)history.set(dry.subarray(n-pad))
  history.set(dry,pad)
  let dc=0,power=0,wall=0
  for(let i=-warm;i<n;i++){
    const j=i+pad
    const early=.18*history[j-521]+.116*history[j-839]-.084*history[j-1549]+.068*history[j-2383]
    wall+=.49*(early-wall)
    const x=history[j]+wall
    dc+=.0051*(x-dc)
    if(i<0)continue
    const y=(x-dc)*(loop?1:ease(i/18)*ease((n-1-i)/3200))
    wet[i]=y
    power+=y*y
  }
  const gain=rms/Math.sqrt(power/n||1),peak=loop?.435:.368,knee=peak*.58
  dc=0
  for(let i=-warm;i<n;i++){
    const j=i<0?i+n:i,v=wet[j]*gain,excess=Math.abs(v)-knee
    const y=excess<0?v:Math.sign(v)*(knee+excess/(1+excess/(peak-knee)))
    dc+=.0023*(y-dc)
    if(i>=0)wet[j]=(y-dc)*(loop?1:ease((n-1-i)/436))
  }
  return {rate,channels:[wet]}
}

export function session(seconds,seed,loop){
  const data=new Float32Array(frames(seconds)),rand=noise(seed)
  let scratch=new Float32Array(frames(1.5))
  function play(voice,t,midi,duration,gain=1,joined=0){
    const [level,attack,release,generate]=instruments[voice]
    const drum=voice==='taiko'||voice==='shime',start=frames(t)
    const count=frames(duration),size=count+(drum?frames(.013):0)
    if(size>scratch.length)scratch=new Float32Array(size)
    const src=scratch.subarray(0,size)
    src.fill(0)
    generate(src,hz(midi),voice,rand,joined)
    const strength=level*gain*(1+.032*rand())
    const rise=rate*attack,fall=rate*release
    let read=0,drop=voice==='taiko'?.395:.26
    for(let i=0;i<count;i++){
      let pos=start+i
      if(pos>=data.length){
        if(!loop)break
        pos-=data.length
      }
      let v=src[i]
      if(drum){
        const j=read|0
        v=src[j]+(src[j+1]-src[j])*(read-j)
        read+=1+drop
        drop*=.99795
      }
      const left=count-1-i
      const envelope=(i<rise?ease(i/rise):1)*(left<fall?ease(left/fall):1)
      data[pos]+=strength*v*envelope
    }
  }
  return {play,mix:rms=>master(data,loop,rms)}
}
