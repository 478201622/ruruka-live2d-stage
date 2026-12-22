// A single small instrument unlocked by the first local gesture.
export function instrument(){
 let graph,bus,enabled=true
 function wake(){
  if(!enabled||document.hidden)return
  try{
   if(!graph){
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio)return
    graph=new Audio()
    bus=graph.createGain()
    bus.gain.value=.5
    bus.connect(graph.destination)
   }
   if(graph.state==='suspended')graph.resume().catch(()=>{})
  }catch{enabled=false}
 }
 function tone(hz,delay,duration,volume,bend=1){
  if(!enabled||!bus||document.hidden)return
  const at=graph.currentTime+delay
  const v=graph.createOscillator(),amp=graph.createGain()
  v.frequency.setValueAtTime(hz,at)
  v.frequency.exponentialRampToValueAtTime(hz*bend,at+duration)
  amp.gain.setValueAtTime(.0001,at)
  amp.gain.exponentialRampToValueAtTime(volume,at+.009)
  amp.gain.exponentialRampToValueAtTime(.0001,at+duration)
  v.connect(amp).connect(bus)
  v.onended=()=>{v.disconnect();amp.disconnect()}
  v.start(at);v.stop(at+duration+.01)
 }
 function play(n){
  if(typeof n==='number'){
   const base=[523,392,660,440,784,587][n]
   tone(base,0,.44,.19)
   tone(base*2.07,0,.15,.068)
   tone(220,.01,.07,.16,.46)
  }else if(n==='tray'){
   tone(220,0,.13,.14,.63);tone(390,.09,.16,.17,.54)
  }else if(n==='take'){
   tone(277,0,.19,.19,1.2);tone(989,.1,.58,.145);tone(1453,.16,.41,.083)
  }else if(n==='finish'||n==='both'){
   const notes=n==='both'?[392,523,660,784,1046]:[440,523,587,660]
   notes.forEach((f,i)=>{tone(f,i*.135,.81,.21);tone(f*2.02,i*.135,.42,.056)})
  }else tone(375,0,.11,.16,.68)
 }
 function mute(){
  if(!bus)return
  bus.gain.value=0
  graph.suspend().catch(()=>{})
 }
 function resume(){if(graph&&enabled){bus.gain.value=.5;wake()}}
 function toggle(){
  enabled=!enabled
  if(enabled){wake();resume();play(0)}
  else mute()
 }
 return {wake,play,toggle,mute,resume,get enabled(){return enabled}}
}
