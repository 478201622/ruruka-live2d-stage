// The bell is one metal object struck twice. The second impact is damped
// against the paper. Keep effects on the one AudioContext, outside the
// town fader so a wave can outlive the last drum hit.
import {ease} from './lens.js'

const cues=[
 [17.84,'pen'],[22.15,'paper'],[31.17,'charm'],[34.23,'gust'],[44.37,'charm'],
 [62.06,'gust'],[78.43,'gust'],[115.35,'charm'],[120.24,'charm'],[141.73,'charm'],
 [207.32,'water'],[224.21,'water'],[232,'seal'],[267.1,'paper'],[284,'turn'],
 [290.2,'paper'],[352.12,'cup'],[353.09,'seal'],[417.69,'water'],
 [448.05,'charm'],[456.15,'seal'],[465.05,'paper'],[513.06,'shutter'],[515.26,'door'],
 [542.33,'paper'],[552.1,'charm'],[571.34,'seal'],[572.54,'seal'],[573.74,'seal'],
 [574.94,'seal'],[580.06,'paper'],[593.97,'paper']
]
export function foley(sound){
 let ctx,output,source,bed,sea,level,prev=-1
 const playing=new Set()
 const hush=()=>{
   for(const node of playing){node.stop();node.disconnect()}
   playing.clear()
   if(sea)sea.gain.value=0
 }
 sound.onQuiet(hush)
 function play(node,at,vol,len,onset=.004){
   const gain=ctx.createGain()
   gain.gain.setValueAtTime(0,at)
   gain.gain.linearRampToValueAtTime(vol,at+onset)
   gain.gain.exponentialRampToValueAtTime(.00001,at+len)
   node.connect(gain).connect(output)
   node.onended=()=>{playing.delete(node);node.disconnect();gain.disconnect()}
   playing.add(node)
   node.start(at);node.stop(at+len+.02)
 }
 function impact(hz,gain,decay,lag=0){
   const node=ctx.createOscillator()
   node.frequency.value=hz
   play(node,ctx.currentTime+lag,gain,decay)
 }
 function hiss(hz,vol,len,lag=0){
   const node=ctx.createBufferSource()
   node.buffer=source;node.playbackRate.value=hz/1900
   play(node,ctx.currentTime+lag,vol,len,.19*len)
 }
 function hit(type){
   switch(type){
     case 'charm':
       for(const [hz,gain] of [[1338,.066],[2847,.025],[3162,.016],[4391,.009]]){
         impact(hz,gain,2.17)
         impact(hz*1.012,gain*.81,.63,.64)
       }
       break
     case 'turn':for(let i=0;i<6;i++)impact(384-i*23,.065,.18,i*.128);impact(113,.09,.42,.94);break
     case 'water':hiss(582,.105,1.24);impact(548,.02,.23,.12);impact(847,.025,.18,.21);break
     case 'cup':impact(2245,.039,.86);impact(3750,.011,.56,.025);break
     case 'seal':impact(146,.094,.16);hiss(890,.075,.083);break
     case 'pen':hiss(2800,.026,.17);hiss(2500,.022,.24,.15);break
     case 'paper':hiss(2930,.029,.54);hiss(1540,.035,.46,.23);break
     case 'shutter':hiss(2850,.115,.078);hiss(1850,.132,.13,.13);impact(218,.081,.21,.12);break
     case 'gust':hiss(328,.095,2.14);hiss(437,.05,1.1,.58);break
     case 'door':hiss(439,.11,1.46);impact(134,.066,.19,.76)
   }
 }
 function connect(){
   ctx=sound.context
   output=ctx.createGain()
   output.gain.value=sound.output.gain.value
   output.connect(ctx.destination)
   const len=Math.ceil(ctx.sampleRate*4.35)
   source=ctx.createBuffer(1,len,ctx.sampleRate)
   const samples=source.getChannelData(0)
   let x=8271,lo=0
   for(let i=0;i<len;i++){
     x=x*16807%2147483647
     lo+=.38*(x/1073741824-1-lo)
     samples[i]=lo
   }
   bed=ctx.createBufferSource();bed.buffer=source;bed.loop=true
   const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=1130
   bed.playbackRate.value=.53
   sea=ctx.createGain();sea.gain.value=0
   bed.connect(filter).connect(sea).connect(output);bed.start()
 }
 return (t,jump)=>{
   const last=prev;prev=t
   if(!sound.context||sound.paused||sound.context.state!=='running')return
   if(!ctx)connect()
   if(jump||t<last)hush()
   const now=ctx.currentTime
   const retreat=1-ease(t,417,419.98)+ease(t,423.34,423.97)
   if(retreat!==level||jump){
     level=retreat
     sound.output.gain.setTargetAtTime(output.gain.value*level,now,jump?.006:.061)
   }
   const beach=ease(t,417,419.94)*(1-ease(t,455,458))
   const volume=beach*(.069+.024*Math.cos((t-421.14)*1.47))*(1-.48*ease(t,423,424))
   sea.gain.setTargetAtTime(volume,now,.082)
   if(jump||last<0)return
   for(const [at,type] of cues)if(last<at&&t>=at&&t-at<.59)hit(type)
 }
}
