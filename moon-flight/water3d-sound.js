// One gesture-unlocked mixer shared by both modes and all four actors.
let ctx,master,noise,enabled=true,pan=0,volume=1
export function unlock(host=null){
 if(!enabled||!window.AudioContext)return
 if(!ctx){
  ctx=host?.context||new AudioContext()
  master=ctx.createGain();master.gain.value=.44;master.connect(ctx.destination)
  noise=ctx.createBuffer(1,Math.floor(.45*ctx.sampleRate),ctx.sampleRate)
  const data=noise.getChannelData(0)
  let seed=21877
  for(let i=0;i<data.length;i++){seed=1664525*seed+1013904223>>>0;data[i]=seed/2147483648-1}
 }
 if(!host?.context&&ctx.state==='suspended')ctx.resume().catch(()=>{})
}
export function mute(){
 enabled=!enabled
 unlock()
 if(master)master.gain.setTargetAtTime(enabled?.44:0,ctx.currentTime,.009)
 return enabled
}
function note(hz,end,seconds,gain,offset=0,water=false){
 const t=ctx.currentTime+offset,env=ctx.createGain()
 env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(gain*volume,t+.009)
 env.gain.exponentialRampToValueAtTime(.0001,t+seconds)
 if(pan&&ctx.createStereoPanner){
  const p=ctx.createStereoPanner();p.pan.value=pan;env.connect(p);p.connect(master)
 }else env.connect(master)
 const source=water?ctx.createBufferSource():ctx.createOscillator()
 let tone=source
 if(water){
  source.buffer=noise
  tone=ctx.createBiquadFilter();tone.type='bandpass';tone.Q.value=1.3;source.connect(tone)
 }
 tone.frequency.setValueAtTime(hz,t);tone.frequency.exponentialRampToValueAtTime(end,t+seconds*.79)
 tone.connect(env);source.start(t);source.stop(t+seconds+.01)
}
const hiss=(a,b,d,g,t=0)=>note(a,b,d,g,t,true)
export function sound(type,id=0,e={},p=0){
 if(!enabled||!ctx)return
 pan=p;volume=id&&type!=='hit'?.49:1
 switch(type){
 case 'fire':
  if(e.kit===0){hiss(3400,770,.184,.237);note(e.hand>0?598:466,162,.138,.076)}
  if(e.kit===1){hiss(1640,6420,.269,.236);note(1196,322,.21,.063)}
  if(e.kit===2)for(let i=0;i<3;i++)hiss(3277-i*447,850,.26,.145,.036*i)
  if(e.kit===3){hiss(1920,164,.401,.359);note(282,61,.341,.18);note(137,67,.2,.08,.052)}
  break
 case 'step':
  if(e.material==='wood'){note(237,107,.097,.081);hiss(998,300,.15,.068)}
  else if(e.material==='grass'){hiss(1220,443,.18,.078);hiss(3751,1604,.16,.069,.032)}
  else{hiss(1627,692,.133,.131);hiss(2830,2332,.06,.06,.043)}
  break
 case 'empty':note(530,434,.063,.114);note(361,253,.061,.093,.057);break
 case 'draw':hiss(563,2434,.41,.24);note(324,623,.28,.085);break
 case 'gulp':hiss(720,1352,.18,.137);note(445+e.index*62,860+e.index*79,.155,.069);break
 case 'cancel':note(461,235,.12,.05);break
 case 'alert':note(892,1100,.142,.103);note(1174,1190,.192,.091,.135);break
 case 'dash':hiss(760,3400,.27,.27);break
 case 'splash':
  if(e.material==='mist')return
  hiss(851,1760,.216,.145)
  if(e.material==='wood')note(329,168,.139,.103)
  if(e.material==='stone'){hiss(4500,2605,.116,.143);note(1920,1443,.114,.048)}
  if(e.material==='water'){hiss(1040,234,.34,.18);note(377,944,.16,.069,.085)}
  if(e.material==='bubble')note(980,1753,.23,.07)
  break
 case 'tally':note(1320,1568,.18,.076);break
 case 'hit':
  hiss(1050,3960,.3,.29)
  if(id){note(600,280,.26,.147);note(395,230,.27,.137,.093)}
  else{note(830,880,.28,.156);note(1318,1318,.39,.115,.082)}
  break
 default:{
  const tones={full:[784,988,1568],tap:[786],join:[659,880,1047],start:[523,784,1047],
   win:[523,659,784,1047,1318],lose:[622,523,392],check:[784,1047,1568],item:[590,884]}
  tones[type]?.forEach((f,j)=>note(f,f,.36,.124,j*.097))
 }
 }
}
