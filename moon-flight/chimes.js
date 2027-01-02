// A single audio graph is unlocked by the player's first gesture.
import lines from './lines.js'
const tones={
 pick:[659,988], cancel:[523,392], pin:[740,1109],pair:[587,880,1174],launch:[294,440,587,880],
 boost:[440,740,1174],magnet:[659,880,1174,1568],spring:[494,831,1319],
 bell:[988,1480,1976],ready:[880,1174,1760],finish:[587,740,880,1174,1480,1760,2349],spent:[440,370,294],stop:[294,220]
}
export function chimes(enabled,speech=true){
 let speaker='',paused=false,clip='',mouth=null,startAt=0,chatEnd=null
 let ctx=null,master=null,started=false,wind=null,musicGain=null,voice=null,ticket=0,level=0
 const samples=new Map(),heard=new Set()
 function caption(key){
   const text=key?(lines[key]?.[0]||''):''
   const node=document.getElementById('caption')
   if(!node)return
   node.hidden=!text;node.textContent=text
   node.dataset.line=key||''
   if(text)node.title=lines[key][1]
   if(text)node.animate([{transform:'translateY(5px)',opacity:.2},{transform:'translateY(0)',opacity:1}],{duration:180})
   const report=document.getElementById('finishNote')
   if(report){report.textContent=text;report.hidden=!text}
 }
 let stageLevel=0,solo=false
 function ambience(){
   if(musicGain)musicGain.gain.setTargetAtTime(solo?0:(voice?.095:.26)*(1-.88*stageLevel),ctx.currentTime,.17)
 }
 function silence(){
   ticket++
   if(voice){
     voice.onended=null
     voice.stop();voice.disconnect();voice=null
   }
   caption(null);level=0;clip='';mouth=null;speaker=''
   const done=chatEnd;chatEnd=null
   ambience()
   done?.()
 }
 // Use the existing two mouth layers. Sample speech energy in short
 // windows against the audio clock so pauses stay closed at any frame rate.
 const fps=20
 function envelope(buffer){
   const level=new Uint8Array(Math.ceil(buffer.duration*fps))
   const data=buffer.getChannelData(0),step=buffer.sampleRate/fps
   for(let i=0;i<level.length;i++){
     const a=Math.floor(i*step),b=Math.min(Math.floor((i+1)*step),data.length)
     let energy=0
     for(let j=a;j<b;j+=4)energy+=data[j]*data[j]
     level[i]=energy*4>(b-a)*.038**2?1:0
   }
   return level
 }
 // Dialogue joins the same mix as the authored lines. Samples are decoded
 // by the chat controller, never exposed to the persistent voice library.
 function dialogue(buffer,done,offset=0,guest=''){
   if(paused||!enabled||!ctx||ctx.state!=='running'||document.hidden)return false
   silence()
   const id=ticket,src=ctx.createBufferSource()
   src.buffer=buffer;src.connect(master)
   voice=src;level=Infinity;clip='dialogue';chatEnd=done;speaker=guest
   mouth=envelope(buffer);startAt=ctx.currentTime-offset;ambience()
   src.onended=()=>{if(id===ticket)silence()}
   try{src.start(0,offset)}catch{silence();return false}
   return true
 }
 async function speak(key,priority=1,once=false,force=false){
   if(paused||!lines[key]||document.hidden||!enabled||!ctx||(!speech&&!force)||(once&&heard.has(key))||level>priority)return
   silence()
   const id=ticket
   level=priority;clip=key
   // Lazy bounded cache, so a long stroll never retains the whole voice library.
   const cached=samples.get(key)
   samples.delete(key)
   samples.set(key,cached||fetch('voice/'+key+'.mp3').then(r=>r.arrayBuffer()).then(d=>ctx.decodeAudioData(d)))
   if(samples.size>12)samples.delete(samples.keys().next().value)
   let sample
   try{sample=await samples.get(key)}catch{samples.delete(key);if(id===ticket)silence();return}
   if(id!==ticket||document.hidden||!enabled)return
   heard.add(key)
   const src=ctx.createBufferSource();src.buffer=sample
   src.connect(master)
   voice=src;ambience()
   src.onended=()=>{if(id===ticket){src.disconnect();voice=null;silence()}}
   if(key.startsWith('talk')||key.startsWith('night'))mouth=envelope(sample)
   else caption(key)
   startAt=ctx.currentTime
   src.start()
 }
 const music=new Audio()
 music.preload='none';music.loop=true;music.src='audio/river.m4a'
 function unlock(clockOnly=false){
   if(paused||!enabled&&clockOnly!==true||document.hidden)return
   if(!ctx){
     const Context=window.AudioContext||window.webkitAudioContext
     if(!Context)return
     ctx=new Context()
     master=ctx.createGain()
     master.gain.value=.56;master.connect(ctx.destination)
     const ambience=ctx.createMediaElementSource(music)
     const gain=musicGain=ctx.createGain();gain.gain.value=.26
     ambience.connect(gain).connect(master)
     const data=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
     const v=data.getChannelData(0)
     for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1
     const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
     src.buffer=data;src.loop=true;filter.type='lowpass';filter.frequency.value=740
     wind=ctx.createGain();wind.gain.value=0;src.connect(filter).connect(wind).connect(master);src.start()
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{})
   if(enabled&&!started){started=true;music.play().catch(()=>{started=false})}
 }
 function play(key,n=0){
   if(paused||!enabled||!ctx||document.hidden)return
   if(key==='harbor'){
     // The distant ferry answers the signal with one soft, detuned horn.
     for(const hz of [167.5,169.3,335]){
       const osc=ctx.createOscillator(),vol=ctx.createGain(),at=ctx.currentTime+.84
       osc.frequency.setValueAtTime(hz,at)
       osc.frequency.linearRampToValueAtTime(hz*.986,at+1.2)
       vol.gain.setValueAtTime(.00001,at)
       vol.gain.linearRampToValueAtTime(hz>200?.012:.033,at+.17)
       vol.gain.exponentialRampToValueAtTime(.00001,at+1.35)
       osc.connect(vol).connect(master);osc.start(at);osc.stop(at+1.36)
     }
     return
   }
   const arr=tones[key]
   if(!arr)return
   const duration=['finish','bell','spent','ready'].includes(key)?.93:.42
   const delay=key==='finish'?.134:key==='launch'?.06:.037
   arr.forEach((hz,i)=>{
     const t=ctx.currentTime+delay*i
     for(const factor of [1,2.004]){
       const a=ctx.createOscillator(),g=ctx.createGain()
       a.frequency.value=hz*factor*Math.pow(2,Math.min(5,n)/12)
       g.gain.setValueAtTime(.00001,t)
       g.gain.exponentialRampToValueAtTime((i?.092:.147)/factor**2,t+.012)
       g.gain.exponentialRampToValueAtTime(.00001,t+duration)
       a.connect(g).connect(master);a.start(t);a.stop(t+duration+.02)
     }
   })
 }
 // Use the existing audio graph and its mute/visibility lifecycle. A bell
 // has one fundamental and two shorter, slightly inharmonic partials.
 let currentTune=null
 function melody(notes,step){
   currentTune?.cancel()
   unlock()
   if(paused||!enabled||!ctx||document.hidden)return null
   const start=ctx.currentTime+.028,bus=ctx.createGain()
   const sources=[]
   bus.connect(master)
   for(const [i,midi] of notes.entries()){
     const at=start+i*step,hz=440*2**((midi-69)/12)
     for(const [factor,gain,len] of [[1,.176,1.15],[2.006,.042,.69],[3.82,.018,.27]]){
       const a=ctx.createOscillator(),g=ctx.createGain()
       a.frequency.setValueAtTime(hz*factor,at)
       g.gain.setValueAtTime(.00001,at)
       g.gain.exponentialRampToValueAtTime(gain,at+.009)
       g.gain.exponentialRampToValueAtTime(.00001,at+len)
       a.connect(g).connect(bus)
       a.start(at);a.stop(at+len+.01);sources.push(a)
     }
   }
   const tune={
     elapsed:()=>tune===currentTune?ctx.currentTime-start:-1,
     cancel(){
       if(currentTune!==tune)return
       currentTune=null
       const now=ctx.currentTime
       bus.gain.setTargetAtTime(.00001,now,.01)
       for(const a of sources)a.stop(now+.045)
     }
   }
   sources.at(-3).onended=()=>{
     bus.disconnect()
     if(tune===currentTune)currentTune=null
   }
   return currentTune=tune
 }

 const quietHooks=new Set()
 function quiet(){
   for(const fn of quietHooks)fn()
   currentTune?.cancel()
   silence();music.pause();started=false
   if(ctx?.state==='running')ctx.suspend().catch(()=>{})
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet();else if(ctx)unlock()})
 addEventListener('pagehide',quiet)
 return {unlock,play,speak,silence,dialogue,melody,onQuiet(fn){quietHooks.add(fn);return ()=>quietHooks.delete(fn)},
   get paused(){return paused},
   solo(value){solo=value;ambience()},
   clock(){
     unlock(true)
     if(ctx?.state==='suspended')return ctx.resume()
   },
   pauseGame(value){
     paused=value
     if(value)quiet()
     else if(ctx)unlock()
   },
   recordBus(){
     if(!enabled||!master||!ctx?.createMediaStreamDestination)return null
     const output=ctx.createMediaStreamDestination()
     master.connect(output)
     return {track:output.stream.getAudioTracks()[0],disconnect:()=>master.disconnect(output)}
   },
   get context(){return ctx},get output(){return master},get clip(){return clip},
   stage(n){if(n!==stageLevel){stageLevel=n;ambience()}},
   get speaking(){return !!voice},
   get talking(){return !speaker&&this.voiced},
   get voiced(){return !!(mouth&&mouth[Math.floor((ctx.currentTime-startAt)*fps)])},
   get speaker(){return speaker},
   get speech(){return speech},
   toggleSpeech(){speech=!speech;if(!speech)silence()},
   get enabled(){return enabled},toggle(){
   enabled=!enabled
   if(enabled){unlock();play('pin')}
   else quiet()
 },air(n){if(wind)wind.gain.setTargetAtTime(Math.min(1,n)*.22,ctx.currentTime,.12)}}
}
