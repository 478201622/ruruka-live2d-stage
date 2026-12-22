const rate=24000, tau=2*Math.PI
const frames=s=>Math.round(s*rate)
const limit=x=>Math.max(0,Math.min(1,x))
const ease=x=>{ x=limit(x); return x*x*(3-2*x) }
const hz=midi=>440*2**((midi-69)/12)
function noise(seed) {
  return () => {
    seed^=seed<<13; seed^=seed>>>17; seed^=seed<<5
    return seed/2147483648
  }
}
function stereo(seconds) {
  return {rate,channels:[new Float32Array(frames(seconds)),new Float32Array(frames(seconds))]}
}

// A damped resonator. The two previous samples give the next one without
// evaluating trig for every harmonic of every drum or string.
function mode(data,f,amp,decay,phase=0) {
  if (f>rate*.445) return
  const step=tau*f/rate, r=Math.exp(-1/(decay*rate))
  const a=2*r*Math.cos(step), b=r*r, end=Math.min(data.length,frames(decay*7))
  let x=amp*Math.sin(phase), y=amp*Math.sin(phase-step)/r
  for (let i=0;i<end;i++) {
    data[i]+=x
    const z=a*x-b*y
    y=x; x=z
  }
}

export {rate,tau,frames,ease,hz,noise,stereo,mode}
