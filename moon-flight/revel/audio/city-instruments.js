import {rate,tau,frames,ease,mode} from './pcm.js'

// Each instrument provides four mixer parameters. Relative volume, attack,
// release, and a deterministic mono generator. Stereo placement is in the score.
export const cityVoices={
  glass:[.31,.0011,.11,struck], bronze:[.41,.005,.19,struck],
  ball:[.56,.001,.035,struck], gong:[.49,.003,.086,struck],
  kick:[.67,.002,.011,electronic], sub:[.46,.009,.042,electronic],
  pulse:[.37,.005,.047,electronic], keys:[.31,.004,.077,electronic],
  hat:[.22,.0005,.008,metal], clap:[.38,.001,.031,metal], crash:[.41,.001,.041,metal],
  arco:[.42,.24,.29,sustained], erhu:[.38,.063,.107,sustained],
  singer:[.61,.035,.074,vocal], suona:[.52,.024,.062,sustained],
  whale:[.69,.72,.62,call], fuse:[.49,.011,.043,fireworks], cannon:[.88,.0007,.093,fireworks],
}

function struck(data,f,voice,rand) {
  let modes
  if (voice==='glass') {
    modes=[[1,.81,.61],[1.005,.32,.47],[2.697,.27,.34],[3.93,.11,.165],[5.424,.12,.11]]
  } else if (voice==='bronze') {
    // Hum, prime, tierce, quint, nominal and rim modes of a cast bell.
    modes=[[.5,.56,1.37],[1,.78,1.41],[1.007,.46,1.46],[1.182,.29,1.14],
      [1.504,.36,1.03],[2.015,.39,.9],[2.712,.24,.62],[3.055,.16,.58],[4.231,.13,.41]]
  } else if (voice==='gong') {
    modes=[[.78,.49,.65],[1,.56,.82],[1.036,.41,.73],[1.49,.4,.67],[1.85,.41,.53]]
    for (let i=0;i<24;i++) mode(data,330+162*i+79*rand(),.19/(1+.11*i),.54/(1+.14*i),4*rand())
  } else {
    modes=[[.46,.97,.044],[1,.7,.059],[1.27,.48,.033],[1.997,.37,.075],[3.26,.19,.034]]
    mode(data,179+rand()*14,.53,.106)
  }
  for (const [ratio,level,life] of modes) mode(data,f*ratio,level,life,.13*rand())
  const end=Math.min(frames(.042),data.length)
  for (let i=0;i<end;i++) data[i]+=.23*rand()*(1-i/end)**5
}

function electronic(data,f,voice,rand) {
  let phase=0, twin=0
  const spread=1.006+.0016*rand()
  for (let i=0;i<data.length;i++) {
    const t=i/rate
    if (voice==='kick') {
      phase+=tau/rate*(f+117*Math.exp(-t/.029))
      const core=Math.sin(phase)+.18*Math.sin(phase*2.06)
      data[i]=1.12*core*Math.exp(-t/.128)+.17*rand()*Math.exp(-t/.008)
    } else if (voice==='sub') {
      phase+=tau*f/rate
      data[i]=(.89*Math.sin(phase)+.27*Math.sin(2*phase)+.1*Math.sin(3*phase))*(.56+.44*ease(t/.057))
    } else if (voice==='keys') {
      phase+=tau*f/rate
      const fm=Math.sin(phase*3.011)*.91*Math.exp(-t/.186)
      data[i]=(Math.sin(phase+fm)+.22*Math.sin(phase*2.002-fm))*Math.exp(-t/.62)
    } else {
      phase+=tau*f/rate
      twin+=tau*f*spread/rate
      const open=Math.exp(-t/.104)
      data[i]=(.56*Math.sin(phase)+.49*Math.sin(twin)+open*(.37*Math.sin(phase*2)+
        .25*Math.sin(twin*3)+.14*Math.sin(phase*4)+.11*Math.sin(twin*5)))*(.4+.6*open)
    }
  }
}

function metal(data,f,voice,rand) {
  const cymbal=voice==='crash', hand=voice==='clap'
  if (!hand) {
    // Many closely spaced, inharmonic metal modes behind the noisy attack.
    for(let i=0;i<(cymbal ? 24 : 7);i++)
      mode(data,1986+313*i+rand()*153,cymbal ? .066 : .094,cymbal ? .24+.082*rand() : .026)
  }
  let low=0, band=0
  const flams=[0,.009,.023,.034]
  for(let i=0;i<data.length;i++) {
    const t=i/rate,n=rand()
    low+=.118*(n-low)
    band+=.65*(n-band)
    if (hand) {
      let clap=0
      for (const dt of flams)
        if (t>=dt) clap+=Math.exp(-(t-dt)/(dt>.03 ? .052 : .008))
      data[i]+=(band-low)*clap
    } else {
      data[i]+=(n-band*.91)*Math.exp(-t/(cymbal ? .179 : .028))
    }
  }
}

// Build two one-cycle spectra per note and interpolate them under a changing
// bow pressure or vowel. This keeps even a full string section cheap to render.
const period=512
function spectrum(f,voice,bright) {
  const samples=new Float32Array(period+1)
  const peak=(at,width,hz)=>1/(1+((hz-at)/width)**2)
  let power=0
  for(let k=1;k<=40 && k*f<rate*.437;k++) {
    const pitch=k*f
    let amp
    if (voice==='singer') {
      const [one,two,three]=bright ? [797,1320,3160] : [375,885,2854]
      amp=(.1+1.91*peak(one,117,pitch)+1.03*peak(two,157,pitch)+.56*peak(three,258,pitch))/k**1.15
    } else if (voice==='suona') {
      amp=(.68+1.37*peak(1480,472,pitch)+.77*peak(2690,399,pitch))/k**(bright ? .88 : 1.24)
    } else {
      const thin=voice==='erhu'
      const body=peak(thin ? 986 : 499,201,pitch)+.68*peak(thin ? 2263 : 1297,288,pitch)
      amp=(.63+.73*body)*Math.cos(k*(thin ? .16 : .19))/k**(bright ? 1.04 : 1.47)
    }
    power+=amp*amp
    const w=tau*k/period,a=2*Math.cos(w)
    let x=Math.sin(k*.41), y=Math.sin(k*.41-w)
    for(let j=0;j<period;j++) {
      samples[j]+=x*amp
      const z=a*x-y
      y=x; x=z
    }
  }
  const gain=.96/Math.sqrt(power)
  for(let j=0;j<period;j++) samples[j]*=gain
  samples[period]=samples[0]
  return samples
}

function vocal(data,f,voice,rand,joined) {
  // Wordless vowel harmony. Stagger the entries and vibrato of three
  // virtual singers, each moving from a rounded mouth to an open vowel.
  const closed=spectrum(f,voice,false), open=spectrum(f,voice,true)
  const glide=Math.min(.115,Math.max(-.115,joined*.019 || .042))
  for(const [detune,gain,delay] of [[1,.72,0],[.994,.37,.012],[1.006,.4,.019]]) {
    const speed=5.5+.67*rand(), phaseOffset=rand()*tau
    const start=frames(delay), air=.039+.014*rand()
    let phase=.5+rand()*.45, breath=0
    for(let i=start;i<data.length;i++) {
      const t=(i-start)/rate, u=i/data.length, w=rand()
      breath+=.038*(w-breath)
      const vib=Math.sin(phaseOffset+t*tau*speed)*ease((t-.056)/.196)
      const shift=.0122*vib+.019*breath-glide*(1-ease(t/.091))
      phase=(phase+f/rate*detune*(1+shift))%1
      const p=phase*period, j=p|0, frac=p-j
      const a=closed[j]+(closed[j+1]-closed[j])*frac
      const b=open[j]+(open[j+1]-open[j])*frac
      const mouth=ease(t/.154)*ease((1-u)*2.2)*(.72+.13*detune)
      const energy=.79+.19*Math.sin(Math.PI*u)+.081*vib
      const tone=(a+(b-a)*mouth)*energy
      data[i]+=gain*ease(t/.046)*(tone+air*(w+breath)*(.43+1.71*(1-ease(t/.076))))
    }
  }
}

function sustained(data,f,voice,rand,joined) {
  const arco=voice==='arco', reed=voice==='suona'
  const dark=spectrum(f,voice,false), light=spectrum(f,voice,true)
  const speed=5.27+.61*rand(), width=(arco ? .0041 : .0083)*(1+.26*rand())
  const scooped=joined ? Math.max(-.17,Math.min(.17,.04*joined)) : .024+.011*rand()
  const slide=voice==='erhu' ? .129 : arco ? .23 : .074
  const offset=tau*rand(), breath=arco ? .014 : .034
  let phase=0, twin=.37, air=0,band=0
  for (let i=0;i<data.length;i++) {
    const t=i/rate, u=i/data.length
    const n=rand()
    air+=.004*(n-air)
    band+=.64*(n-band)
    const vib=Math.sin(offset+tau*speed*t)*ease((t-.037)/.23)
    const pressure=.76+.18*Math.sin(Math.PI*u)+.058*vib+.38*air
    const motion=reed ? .76 : .19+.54*pressure
    const step=f/rate*(1+width*vib+.017*air-scooped*(1-ease(t/slide)))
    phase=(phase+step)%1
    twin=(twin+step*(1.0041-.38*width*vib))%1
    const idx=phase*period, j=idx|0, frac=idx-j
    const a=dark[j]+(dark[j+1]-dark[j])*frac
    const b=light[j]+(light[j+1]-light[j])*frac
    const unison=arco ? dark[Math.floor(twin*period)]*.46 : 0
    data[i]=pressure*(a+(b-a)*motion+unison)+breath*(band-air)*(2-ease(t/.079))
  }
}

function call(data,f) {
  let phase=0
  for(let i=0;i<data.length;i++) {
    const t=i/rate
    phase+=tau*f/rate*(1+.042*Math.sin(t*4.1)+.008*Math.sin(t*19.3))
    data[i]=.61*Math.sin(phase)+.33*Math.sin(phase*2.008)+.21*Math.sin(phase*4.031)
  }
}

function fireworks(data,f,voice,rand) {
  let phase=0, core=0, low=0, grit=0
  const fuse=voice==='fuse', pitch=.97+.04*rand()
  if (!fuse) {
    mode(data,f,.67,.31)
    mode(data,f*1.83,.45,.163)
    mode(data,288+rand()*38,.29,.057)
  }
  for (let i=0;i<data.length;i++) {
    const t=i/rate,n=rand()
    core+=.012*(n-core)
    low+=.092*(n-low)
    grit+=.69*(n-grit)
    if (fuse) {
      const u=i/data.length
      phase+=tau*f/rate*(.71+1.21*ease(u)+.018*Math.sin(t*41))
      data[i]=(.17*Math.sin(phase)*ease(u*6)+grit*.29+low)*(1.31-u)+low*1.17*Math.exp(-t/.058)
    } else {
      // Short shockwave, low airborne pressure and a much slower rumble.
      phase+=tau*f*pitch/rate*(.74+1.42*Math.exp(-t/.041))
      data[i]+=.73*Math.sin(phase)*Math.exp(-t/.156)+(.83*grit+low)*Math.exp(-t/.035)+
        2.04*low*Math.exp(-t/.179)+4.37*core*Math.exp(-t/.41)
      if (i>4231) data[i]+=.131*data[i-4231]
    }
  }
}
