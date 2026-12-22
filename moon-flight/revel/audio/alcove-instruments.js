import {ease,frames,hz,mode,rate,tau} from './pcm.js'
import {cityVoices} from './city-instruments.js'
import {paradeVoices} from './parade-instruments.js'
import {fireflyKeys,pipeKeys,rocketFlight} from './alcove.js'

// Each sample is a single mono point source. Even the side rockets share
// the short-note cache with the other instruments, never a performance page.
export const alcoveInstruments={
  firefly:[.392,.037,firefly],
  bellows:[.414,.064,bellows],
  ratchet:[[.469,.403],[.048,.044],ratchet],
  pocketRocket:[[1.71,1.84,2.09,1.57],[.054,.057,.062,.041],rocket]
}
export const alcoveVariants={
  firefly:fireflyKeys.length,bellows:pipeKeys.length,
  ratchet:alcoveInstruments.ratchet[0].length,pocketRocket:alcoveInstruments.pocketRocket[0].length
}

function firefly(data,index,rand,rustle) {
  // A short pulse with two little wing beats above a soft, stable pitch.
  const f=hz(fireflyKeys[index])
  mode(data,f,.72,.118)
  mode(data,f*.5,.18,.087)
  mode(data,f*1.004,.24,.097)
  mode(data,f*3.018,.07,.043)
  for(const [at,gain] of [[0,.24],[.071,.28]]){
    const wing=data.subarray(frames(at))
    mode(wing,f*2.002,gain,.054)
    mode(wing,f*2.68,gain*.35,.031)
    rustle(data,at,.047,.11,.53,rand)
  }
  const start=frames(.034),flutter=frames(.138)
  let phase=0
  for(let i=0;i<flutter;i++){
    const u=i/flutter
    phase+=tau*f/rate*(1.84+.175*ease(u*2))
    data[start+i]+=.17*Math.sin(phase)*ease(u*3)*ease((1-u)*2.4)
  }
  const rise=frames(.008)
  for(let i=0;i<rise;i++)data[i]*=ease(i/rise)
}

function bellows(data,index,rand,rustle) {
  // Short valve travel and a small beating reed over the fountain flue.
  const f=hz(pipeKeys[index])
  paradeVoices.organ[3](data,f,'organ',rand)
  mode(data,f*.501,.29,.62)
  mode(data,f*1.007,.21,.37)
  mode(data,f*3.006,.16,.19)
  for(let i=0;i<data.length;i++){
    const t=i/rate
    data[i]*=ease(t/.023)*ease((.39-t)/.105)*(.91+.09*Math.cos(tau*6.1*t))
  }
  mode(data,356+21*rand(),.18,.031)
  rustle(data,.002,.056,.19,.39,rand)
  rustle(data,.319,.043,.091,.43,rand)
}

function ratchet(data,index,rand,rustle) {
  const lock=index===1
  const clicks=lock ? [0,.052,.144] : [0,.072,.133,.186,.232,.273,.311,.347]
  for(const [j,t] of clicks.entries()){
    const hit=data.subarray(frames(t))
    const level=j===0||(lock&&j===2) ? 1 : .51+.18*rand()
    const pitch=(lock ? 496-89*j : 514+32*j)*(1+.028*rand())
    mode(hit,pitch,level*.36,.013)
    mode(hit,pitch*1.93,.39*level,.012)
    mode(hit,pitch*4.86,.21*level,.008)
    mode(hit,223,.44*level,.03)
    rustle(data,t,.038,.84*level,.75,rand)
  }
  if(lock){
    const stop=data.subarray(frames(.144))
    mode(stop,hz(76),.36,.083)
    mode(stop,hz(88),.21,.057)
  }
}

function rocket(data,index,rand,rustle) {
  const launch=frames(rocketFlight),rise=data.subarray(0,launch),burst=data.subarray(launch)
  const side=index===3
  // The street tubes are smaller and pitched above the main firework show.
  const step=tau*hz([71,76,80,85][index])/rate
  let air=0,wind=0,phase=0
  for(let i=0;i<launch;i++){
    const u=i/launch
    air+=.29*(rand()-air)
    wind+=.061*(air-wind)
    phase+=step*(.71+1.24*ease(u)+.024*wind)
    const whistle=.129*Math.sin(phase)*ease(u*7)*ease((1-u)*2.5)
    rise[i]=(.096*air+.214*wind)*(1.35-u)*ease((launch-i)/392)+whistle
  }
  mode(rise,173+index*18,.36,.039)
  rustle(data,0,.071,.62,.57,rand)
  // The pressure wave dies well before the last falling sparks.
  const shell=burst.subarray(0,frames(index===2 ? .72 : .54))
  cityVoices.cannon[3](shell,hz([44,40,36,51][index]),'cannon',rand)
  for(let i=0;i<shell.length;i++){
    const t=i/rate
    shell[i]*=ease(i/15)*(.36+.64*(1-ease(t/.116)))*ease((shell.length-i)/5310)
  }
  mode(burst,side ? 684 : 374,.68,.029)
  mode(burst,hz([76,80,83,88][index]),.26,.127)
  rustle(data,rocketFlight,.073,1.22,.78,rand)
  const span=burst.length/rate-.145
  const count=[13,20,32,16][index]
  for(let j=0;j<count;j++){
    const p=(j+.47+.33*rand())/count
    const t=rocketFlight+.063+span*p**1.28,weight=(1-.7*p)*(.76+.23*rand())
    const spark=data.subarray(frames(t))
    mode(spark,1267+476*rand(),.26*weight,.012)
    mode(spark,422+174*rand(),.18*weight,.019)
    if(j%4===2)mode(spark,hz(fireflyKeys[(j+index)%5]+12),.13*weight,.066)
    rustle(data,t,.039,.68*weight,.81,rand)
  }
}
