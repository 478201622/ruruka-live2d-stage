// One mixer for the title. Loading a game still follows its link immediately.
// No sound is downloaded until the browser grants playback.
const preference='moon.title.sound.v1'
const normal=.52,ducked=.15
export function score(button,symbol,caption){
 let ctx,bus,music,voice,analyser,meter,loading,starting,active=false,away=false,muted=false
 let ticket=0,volume=0,allowed=null,line=null
 try{allowed=localStorage.getItem(preference)}catch{}
 function label(){
   const playing=active&&!muted
   const title=playing?'关闭首页音乐和台词':'开启首页音乐和日语台词'
   button.title=title
   button.setAttribute('aria-label',title)
   button.setAttribute('aria-pressed',String(playing))
   button.querySelector('i').innerHTML=symbol(playing?'music':'silent')
   button.querySelector('em').textContent=playing?'声音开':allowed==='off'?'已静音':'开启声音'
 }
 function remember(value){
   allowed=value
   try{localStorage.setItem(preference,value)}catch{}
 }
 function mix(){
   if(!ctx)return
   const value=muted||away?0:voice?ducked:normal
   bus.gain.setTargetAtTime(value,ctx.currentTime,value===normal?.28:.052)
 }
 function hush(){
   ticket++
   if(voice){
     voice.onended=null
     voice.stop()
     voice.disconnect()
     voice=null
   }
   volume=0
   caption.classList.remove('speaking')
   mix()
 }
 async function decode(url){
   const response=await fetch(url)
   if(!response.ok)throw Error('Audio unavailable')
   return ctx.decodeAudioData(await response.arrayBuffer())
 }
 function song(){
   if(loading||music)return
   loading=decode('fair/moon-bay.mp3').then(buffer=>{
     music=ctx.createBufferSource()
     music.buffer=buffer
     music.loop=true
     music.connect(bus)
     music.start()
     mix()
   }).catch(()=>{loading=null})
 }
 async function speak(key){
   hush()
   line=key
   if(!active||muted||away||document.querySelector('dialog[open]'))return
   const current=ticket
   try{
     const buffer=await decode('voice/'+key+'.mp3')
     if(ticket!==current||away||muted||document.querySelector('dialog[open]'))return
     voice=ctx.createBufferSource()
     voice.buffer=buffer
     voice.connect(analyser)
     voice.onended=()=>{
       if(ticket!==current)return
       voice.disconnect()
       voice=null
       caption.classList.remove('speaking')
       mix()
     }
     mix()
     caption.classList.add('speaking')
     voice.start(ctx.currentTime+.07)
   }catch{
     if(ticket===current)hush()
   }
 }
 function unlock(){
   if(away||muted||active||allowed==='off')return
   try{
     if(!ctx){
       ctx=new AudioContext()
       bus=ctx.createGain()
       bus.gain.value=0
       bus.connect(ctx.destination)
       analyser=ctx.createAnalyser()
       analyser.fftSize=1024
       meter=new Float32Array(analyser.fftSize)
       analyser.connect(ctx.destination)
     }
     // A saved opt-in can resume immediately. A blocked context stays armed
     // until a real click, without spinning up a second context.
     const run=ctx.resume()
     if(starting){run.catch(()=>{});return}
     starting=run
     run.then(()=>{
       starting=null
       if(muted||away)return
       active=true;label();song();speak(line)
     },()=>{starting=null})
   }catch{label()}
 }
 function toggle(){
   if(active&&!muted){
     remember('off')
     muted=true
     hush();label()
     ctx.suspend().catch(()=>{})
   }else{
     remember('on')
     muted=false;active=false
     unlock()
   }
 }
 function pause(on){
   if(away===on)return
   away=on
   if(!ctx||muted)return
   if(on){
     hush()
     ctx.suspend().catch(()=>{})
   }else if(active){
     ctx.resume().catch(()=>{})
     mix()
   }else if(allowed==='on')unlock()
 }
 function lip(){
   if(!voice||!active||muted||away)return 0
   analyser.getFloatTimeDomainData(meter)
   let power=0
   for(const x of meter)power+=x*x
   const level=Math.max(0,Math.min(1,(Math.sqrt(power/meter.length)-.008)*16))
   volume=Math.max(level,volume*.52)
   return volume
 }
 muted=allowed==='off'
 label()
 button.addEventListener('click',toggle)
 return {unlock,speak,hush,pause,lip,
   begin(){if(allowed==='on')unlock()},
   get active(){return active&&!muted},get muted(){return muted}}
}
