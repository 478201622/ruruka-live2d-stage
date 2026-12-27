import {lines} from './lines.js'
import {duration} from './timeline.js'

// All speech shares the town's audio graph, including ambience ducking and
// mouth movement. The movie clock also works on a muted, unactivated tab.
export function narration(sound,element){
 const bank=new Map()
 let origin=0,fromStart=false
 let phrase=null,playing=null,mode=0,enabled=false,paused=false
 const cache=row=>{
   if(!row)return
   const [,tag]=row
   if(bank.has(tag)){
     // Keep the current and upcoming lines resident even after repeated scrubbing.
     const record=bank.get(tag);bank.delete(tag);bank.set(tag,record);return
   }
   const record={duration:row[5]}
   bank.set(tag,record)
   if(bank.size>5)bank.delete(bank.keys().next().value)
   record.bytes=fetch('voice/'+tag+'.mp3?v=49a').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
 }
 function decode(row){
   if(!row||!sound.context)return
   const data=bank.get(row[1])
   if(data.decode)return
   data.loading=true
   data.decode=data.bytes.then(bytes=>bytes&&sound.context.decodeAudioData(bytes)).then(sample=>{
     if(sample){data.buffer=sample;data.duration=sample.duration}
   }).catch(()=>{}).finally(()=>{data.loading=false;data.bytes=null})
 }
 function setEnabled(value){
   enabled=value
   fromStart=false
   sound.pauseGame(!enabled||paused)
   if(enabled&&!paused)sound.unlock()
   playing=null
 }
 function pause(value){
   paused=value
   sound.pauseGame(paused||!enabled)
   if(!paused&&enabled)sound.unlock()
   playing=null
 }
 function read(t,jump=false){
   let i=lines.findIndex(([start])=>start>t)
   if(i<0)i=lines.length
   const line=lines[i-1]
   for(const row of [line,lines[i],lines[i+1]]){cache(row);decode(row)}
   if(jump||phrase!==line){
     if(sound.speaking)sound.silence()
     phrase=line;playing=null
     origin=line?.[0]??0
     fromStart=!jump&&enabled&&!paused
     if(line){
       element.querySelector('b').textContent=line[4]
       element.querySelector('p span').textContent=line[2]
       element.dataset.actor=line[4]
       element.lastElementChild.textContent=line[3]
     }
   }
   const data=line&&bank.get(line[1])
   const offset=Math.max(0,t-origin)
   if(data?.buffer&&playing!==line&&enabled&&!paused&&offset<data.duration-.1){
     // A late animation frame or a short decode delay should not eat the
     // first syllable. Keep a gap before the next cue. Seeks stay exact.
     const end=lines[i]?.[0]??duration
     const full=fromStart&&offset<=2.5&&t+data.duration+.45<end
     if(sound.dialogue(data.buffer,null,full?0:offset,line[4]==='露露卡'?'':line[4])){
       playing=line;fromStart=false
       if(full)origin=t
     }
   }
   element.hidden=mode===2||!data||t-origin>Math.min((lines[i]?.[0]??duration)-origin-.4,Math.max(5.3,data.duration+.62))
 }
 return {read,pause,setEnabled,get enabled(){return enabled},
   get audible(){return enabled&&sound.context?.state==='running'},
   pendingAt(t){
     const data=phrase&&bank.get(phrase[1])
     return enabled&&data?.loading&&t-origin<data.duration-.1
   },
   subtitles(){
     mode=(mode+1)%3
     element.lastElementChild.hidden=mode!==0
     return mode
   }}
}
