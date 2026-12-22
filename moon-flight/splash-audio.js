// One gesture-unlocked sound context. No network, music or save access.
export function makeSound(){
 let ctx,bus,noise,last=-1,on=true
 function activate(){
  if(!on||!window.AudioContext||document.hidden)return
  if(!ctx){
   ctx=new AudioContext()
   bus=ctx.createGain()
   bus.gain.value=.32;bus.connect(ctx.destination)
   noise=ctx.createBuffer(1,ctx.sampleRate*.19,ctx.sampleRate)
   const wave=noise.getChannelData(0)
   for(let i=0;i<wave.length;i++)wave[i]=Math.random()*2-1
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }
 function note(hz,delay=.01,volume=.23,end=hz,duration=.18){
  const tone=ctx.createOscillator(),gain=ctx.createGain()
  const t=ctx.currentTime+delay
  tone.frequency.setValueAtTime(hz,t)
  tone.frequency.exponentialRampToValueAtTime(end,t+duration*.48)
  gain.gain.setValueAtTime(.0001,t)
  gain.gain.exponentialRampToValueAtTime(volume,t+.008)
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  tone.connect(gain);gain.connect(bus);tone.start(t);tone.stop(t+duration)
 }
 function play(event,team=0){
  if(!ctx||!on||ctx.state!=='running')return
  if(event==='spray'||event==='block'){
   const t=ctx.currentTime
   if(t-last<.057)return
   last=t
   const sample=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain()
   sample.buffer=noise;filter.type='bandpass'
   filter.frequency.setValueAtTime(event==='spray'?3100:1350,t)
   filter.frequency.exponentialRampToValueAtTime(600,t+.14)
   g.gain.setValueAtTime(team?.17:.34,t);g.gain.exponentialRampToValueAtTime(.0001,t+.16)
   sample.connect(filter);filter.connect(g);g.connect(bus);sample.start(t)
   if(event==='spray')note(team?510:370,0,.13,team?275:745,.12)
  }else if(event==='draw'){
   for(let i=0;i<3;i++)note(372+i*84,.12*i,.11,743+i*92,.15)
  }else if(event==='refill'){
   note(690,0,.18,880,.2);note(1080,.085,.21,1320,.29)
  }else if(event==='bounce'){
   note(845,0,.105,1290,.105)
  }else if(event==='hit'){
   note(team?440:590,0,.35,team?218:810,.18)
   note(team?275:932,.09,.22,team?165:1046,.2)
  }else{
   const tones=event==='finish'?(team?[622,415,311]:[523,659,784,1046,1318]):
    event==='join'?[523,659,988]:event==='ready'?[659,784,1046]:[880]
   tones.forEach((n,i)=>note(n,.08*i,.17,n,.37))
  }
 }
 return {activate,play,get on(){return on},toggle(){
  on=!on
  if(on){activate();play('pick')}
  else if(ctx)ctx.suspend().catch(()=>{})
 }}
}
