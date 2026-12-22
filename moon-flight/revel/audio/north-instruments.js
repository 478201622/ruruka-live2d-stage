import {ease,frames,hz,mode,rate,tau} from './pcm.js'
import {floorKeys,starlitKeys,warblerKeys} from './north-score.js'

// The same felt hammer, glass tip and little whistle play the score and
// respond to the player. Their street versions have shorter, measured tails.
export const northVoices={
  felt:[.42,.003,.121,felt],
  violin:[.431,.046,.093,violin],
  starlit:[.34,.0016,.052,starlit],
  warbler:[.24,.004,.026,warbler]
}
export const northStreet={
  floorKey:[1.46,.064,(out,i,rand)=>felt(out,hz(floorKeys[i]),'felt',rand)],
  starlit:[.463,.043,(out,i,rand)=>starlit(out,hz(starlitKeys[i]),'starlit',rand)],
  warbler:[.322,.042,(out,i,rand)=>warbler(out,hz(warblerKeys[i]),'warbler',rand)]
}

function felt(data,f,voice,rand) {
  // The high strings have a second unison string. Stretch the short partials
  // with stiffness and damp them sooner than the harmonic heard at the key.
  const body=Math.min(1.39,(377/f)**.29)
  const tuning=1.00134+.00037*rand(),stiffness=.000064+f*.00000009
  const hammer=[.91,.39,.235,.115,.071,.039,.017,.009,.019,.015,.009,.006]
  for(let i=0;i<hammer.length;i++){
    const h=i+1,pitch=f*h*Math.sqrt(1+stiffness*(h*h-1))
    const strength=hammer[i]*(1+.099*Math.cos(.0073*pitch))
    const life=.81*body/(1+.12*h+.029*h*h)
    mode(data,pitch,strength,life,.18*h)
    if(h<=5){
      if(f>151)mode(data,pitch*tuning,strength*.34,life*.72,.38*h)
      mode(data,pitch*1.0052,strength*.29,life*.14,.26*h)
    }
  }
  // Felt contact, soundboard and the faint sympathetic fifth.
  mode(data,204+9*rand(),.104,.043)
  mode(data,427+13*rand(),.087,.032)
  mode(data,984+44*rand(),.046,.013)
  mode(data.subarray(frames(.022)),1.5*f,.031,.42,.63)
  let thump=0
  const end=Math.min(frames(.041),data.length)
  for(let i=0;i<end;i++){
    thump+=.226*(rand()-thump)
    data[i]+=.25*thump*(1-i/end)**3
    data[i]*=ease(i/frames(.0039))
  }
}

function starlit(data,f,voice,rand) {
  // A struck glass tip and a reflection just below its octave. The short
  // inharmonic partials drop away before the next mark at seven marks/s.
  mode(data,f,.96,.114)
  mode(data,2.004*f,.279,.076,.44)
  mode(data,3.337*f,.177,.041,.13*rand())
  mode(data,5.412*f,.086,.026,.26)
  mode(data,8.678*f,.046,.013)
  const answer=data.subarray(frames(.033))
  mode(answer,1.994*f,.185,.082)
  mode(answer,3.012*f,.072,.043)
}

// Two neighbouring desks with independent vibrato. Build a short wave
// table for each pitch so the bridge resonances stay fixed as the bow climbs.
function violin(data,f,voice,rand,joined) {
  const cycle=256,table=new Float32Array(cycle+1)
  for(let h=1;h<=18&&h*f<rate*.433;h++){
    const body=(center,width)=>1/(1+((h*f-center)/width)**2)
    const tone=.63+.37*body(565,149)+.59*body(1210,321)+.37*body(2590,425)
    mode(table,rate*h/cycle,tone*Math.cos(h*.127)/h**1.19,60,.31*h+.11*rand())
  }
  table[cycle]=table[0]
  const read=phase=>{
    const i=phase|0
    return table[i]+(table[i+1]-table[i])*(phase-i)
  }
  const glide=joined?Math.sign(joined)*Math.min(.045,.013*Math.abs(joined)):.021
  const speed=5.47+.37*rand(),offset=rand()*tau
  let a=0,b=92+rand()*74,air=0,drift=0
  for(let i=0;i<data.length;i++){
    const t=i/rate,u=i/data.length,n=rand()
    air+=.34*(n-air)
    drift+=.002*(n-drift)
    const vib=ease((t-.034)/.151)*Math.sin(offset+t*tau*speed)
    const step=cycle*f/rate*(1-glide*(1-ease(t/.071))+.008*drift)
    a=(a+step*(1+.0059*vib))%cycle
    b=(b+step*(.9973+.0049*Math.sin(t*tau*(speed-.38))))%cycle
    const swell=.71+.263*Math.sin(Math.PI*u)+.049*vib
    data[i]=swell*(read(a)+.39*read(b))+.032*air*(2-ease(t/.088))
  }
}

function warbler(data,f,voice,rand) {
  // A valve opens the bellows. Its short chirp settles at the pipe's pitch
  // before falling back into a quiet mechanical tap.
  const span=Math.min(data.length/rate,.279)
  const speed=27+rand()*2
  let phase=0,air=0
  mode(data,438+13*rand(),.083,.019)
  mode(data,1731+23*rand(),.052,.007)
  for(let i=0;i<frames(span);i++){
    const t=i/rate,close=ease((t-span*.65)/(span*.35))
    const jet=1-.19*(1-ease(t/.036))-.126*close+.008*Math.sin(tau*t*speed)
    phase+=tau*f*jet/rate
    air+=.35*(rand()-air)
    const pressure=ease(t/.016)*(1-close)*(.81+.19*Math.cos(t*28))
    data[i]+=pressure*(Math.sin(phase)+.103*Math.sin(phase*2)+.037*Math.sin(phase*3)+.083*air)
  }
  mode(data.subarray(frames(span*.89)),816+38*rand(),.069,.014)
}
