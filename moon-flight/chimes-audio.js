// A single gesture-unlocked graph. Keep a true MIDI fundamental, with
// shorter glass partials and a small wooden attack under the clapper.
export function instrument(){
 let ctx,bus,enabled=true
 const active=new Set()
 function wake(){
  if(!enabled||document.hidden)return
  try{
   if(!ctx){
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio)return
    ctx=new Audio()
    bus=ctx.createGain()
    bus.gain.value=.68
    bus.connect(ctx.destination)
   }
   resume()
  }catch{enabled=false}
 }
 function resume(){
  if(ctx&&enabled&&!document.hidden&&ctx.state==='suspended')ctx.resume().catch(()=>{})
 }
 function tone(hz,volume,length,attack=.004,bend=1){
  if(!ctx||!bus||!enabled||document.hidden)return
  const at=ctx.currentTime+.005
  const wave=ctx.createOscillator(),amp=ctx.createGain()
  wave.frequency.setValueAtTime(hz,at)
  if(bend!==1)wave.frequency.exponentialRampToValueAtTime(hz*bend,at+length)
  amp.gain.setValueAtTime(.00001,at)
  amp.gain.exponentialRampToValueAtTime(volume,at+attack)
  amp.gain.exponentialRampToValueAtTime(.00001,at+length)
  wave.connect(amp).connect(bus)
  wave.onended=()=>{wave.disconnect();amp.disconnect();active.delete(wave)}
  active.add(wave);wave.start(at);wave.stop(at+length+.02)
 }
 function note(midi){
  const h=440*Math.pow(2,(midi-69)/12)
  tone(h,.21,2.22,.006)
  tone(h*1.0026,.074,1.71,.009)
  tone(h*2.011,.063,1.26)
  tone(h*2.724,.045,.52)
  tone(h*4.062,.026,.31)
  tone(h*.61,.046,.055,.002,.68)
 }
 function touch(kind,speed=600){
  const k=Math.min(1,.26+speed/1600)
  if(kind==='rail'){tone(382,.127*k,.15,.002,.76);tone(879,.031*k,.084)}
  if(kind==='cup'){tone(1283,.1*k,.35);tone(2714,.044*k,.18)}
  if(kind==='gate'){tone(197,.13*k,.19,.003,.7);tone(511,.093*k,.13)}
  if(kind==='slide'){tone(632,.06*k,.14,.003,.25);tone(194,.09*k,.16,.004,.5)}
  if(kind==='button')tone(706,.042,.1,.002,.82)
 }
 function stop(){
  if(!ctx)return
  for(const n of active){try{n.stop()}catch{}}
  active.clear()
 }
 function quiet(){stop();if(ctx?.state==='running')ctx.suspend().catch(()=>{})}
 function toggle(){
  enabled=!enabled
  if(enabled){wake();touch('cup')}else quiet()
 }
 return {wake,resume,note,touch,quiet,stop,toggle,get enabled(){return enabled}}
}
