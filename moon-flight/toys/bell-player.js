// One local Sound recording, trimmed and level-matched offline. The separate
// tails preserve the decay of the glass bells even on a quick pass.
import {routes} from './outdoors.js'
export function bellPlayer(sound){
 let buffer=null,loading=null,epoch=0
 const playing=new Set()
 function stop(){
   ++epoch
   for(const node of playing){node.onended=null;node.stop();node.disconnect()}
   playing.clear()
 }
 sound.onQuiet(stop)
 function warm(){
   const ctx=sound.context
   if(!sound.enabled||!ctx||document.hidden)return
   if(!buffer&&!loading){
     loading=fetch(new URL('./wind-bells.wav',import.meta.url))
       .then(r=>{if(!r.ok)throw Error('风铃音源加载失败');return r.arrayBuffer()})
       .then(raw=>ctx.decodeAudioData(raw))
       .then(data=>buffer=data)
       .catch(()=>null).finally(()=>{loading=null})
   }
   return loading
 }
 function play(id,index){
   const ctx=sound.context,n=routes.findIndex(q=>q.id===id)
   if(!sound.enabled||!ctx||!sound.output||document.hidden||n<0||index<1||index>8)return
   if(!buffer){
     const started=ctx.currentTime,version=epoch
     warm()?.then(data=>{
       if(data&&version===epoch&&ctx.currentTime-started<.25)play(id,index)
     })
     return
   }
   const node=ctx.createBufferSource()
   node.buffer=buffer
   node.connect(sound.output)
   playing.add(node)
   node.onended=()=>{playing.delete(node);node.disconnect()}
   if(index===8)node.start(0,7*1.65+3.6*n,3.6)
   else node.start(0,(index-1)*1.65,1.65)
 }
 return {stop,play,warm}
}
