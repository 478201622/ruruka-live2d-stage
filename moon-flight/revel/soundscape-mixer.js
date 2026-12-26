// All six tracks are ambient sounds. Only the game's existing master mix is used.
const key='moon.soundscape.v1'
export const tracks=[
 {id:'rain_umbrella',name:'雨打和伞',sites:['parasol'],hint:'和伞参道或雨天'},
 {id:'bridge_chime',name:'太鼓桥风铃',sites:['chime'],hint:'太鼓桥'},
 {id:'river_flow',name:'月读川流',sites:['river'],hint:'月读川床'},
 {id:'sea_tide',name:'海上潮声',sites:['gate','fireworks'],hint:'海上鸟居或舞殿'},
 {id:'lantern_hum',name:'花灯街暖喧',sites:['wish','market'],hint:'花灯街或锦灯市'},
 {id:'sakura_breeze',name:'霞樱微风',sites:['sakura'],hint:'霞樱汀'}
]
export const presets={rain_tea:[.68,.18,.34,0,.21,0],breeze:[0,.32,.15,.32,0,.62],mute:[0,0,0,0,0,0]}
const volume=v=>Number.isFinite(v)?Math.min(1,Math.max(0,v)):0
export function readMix(store){
 let prev
 try{prev=JSON.parse((store===undefined?globalThis.localStorage:store)?.getItem(key))}catch{}
 return cleanMix(prev)
}
export function cleanMix(prev,strict=false){
 const state={version:1,unlocked:[],volumes:{},preset:Object.hasOwn(presets,prev?.preset)?prev.preset:''}
 for(const {id} of tracks){
   const found=prev?.version===1&&Array.isArray(prev.unlocked)&&prev.unlocked.includes(id)
   if(found)state.unlocked.push(id)
   state.volumes[id]=found?volume(prev.volumes?.[id]):0
 }
 if(strict&&(prev?.version!==1||!Array.isArray(prev.unlocked)||state.unlocked.length!==prev.unlocked.length||
     prev.preset!==undefined&&prev.preset!==state.preset||!prev.volumes||Array.isArray(prev.volumes)||
     Object.entries(prev.volumes).some(([id,v])=>!Object.hasOwn(state.volumes,id)||v!==state.volumes[id])))
   throw Error('声景收藏格式错误，已保留当前设置。')
 return state
}
export function storeMix(state,store){
 try{(store===undefined?globalThis.localStorage:store)?.setItem(key,JSON.stringify(state));return true}
 catch{return false}
}
export function unlockSounds(state,site,weather){
 let changed=false
 for(const {id,sites} of tracks){
   if(state.unlocked.includes(id))continue
   if(sites.includes(site)||id==='rain_umbrella'&&weather==='fox_rain'){
     state.unlocked.push(id);changed=true
   }
 }
 if(changed)state.unlocked.sort((a,b)=>tracks.findIndex(t=>t.id===a)-tracks.findIndex(t=>t.id===b))
 return changed
}

// Layer low- and band-pass noise with irregular, inharmonic transients.
// Different loop lengths keep combinations from resetting on the same beat.
export function waveform(id,hz=22050){
 const i=tracks.findIndex(t=>t.id===id),n=Math.floor(hz*[11.8,22.1,13.4,17.7,12.6,15.9][i])
 const b=new Float32Array(n),tau=Math.PI*2
 let fast=0,slow=0,bass=0,air=0
 for(let k=0;k<n;k++){
   const noise=Math.random()*2-1,t=k/hz
   fast+=.46*(noise-fast);slow+=.115*(noise-slow);bass+=.036*(noise-bass);air+=.005*(noise-air)
   switch(i){
   case 0:b[k]=.17*slow+.029*noise;break
   case 1:b[k]=.042*slow;break
   case 2:b[k]=(.19*slow+.027*fast)*(.91+.08*Math.sin(3.7*t));break
   case 3:b[k]=(.39*bass+.044*fast)*(.59-.35*Math.cos(tau*k*2/n)+.09*Math.sin(1.67*t));break
   case 4:b[k]=(.31*(bass-air)+.062*(slow-bass))*(.82+.14*Math.sin(2.7*t));break
   case 5:b[k]=(.34*(bass-air)+.05*slow+.012*noise)*(.8+.1*Math.sin(1.6*t)+.09*Math.cos(3*t))
   }
 }
 if(i===0||i===1||i===2){
   const glass=i===1,count=glass?4:i===0?155:78
   for(let j=0;j<count;j++){
     const off=Math.floor((j+Math.random()*.72+.09)*(n-hz*(glass?2:.08))/count)
     const f=(glass?1430:i===0?970:420)*(1+Math.random()*.8),gain=(.34+Math.random()*.66)*(glass?.15:i?.042:.078)
     for(let k=0;k<hz*(glass?2:.08);k++){
       const t=k/hz,r=tau*t*f*(glass?1:1+3.1*t)
       b[off+k]+=gain*Math.min(1,t*260)*Math.exp(-(glass?3.4:89)*t)*(Math.sin(r)+.25*Math.sin(2.732*r))
     }
   }
 }
 // Equal power crossfade the tail into the beginning over 130 ms.
 const len=Math.floor(hz*.13),end=n-len
 for(let j=0;j<len;j++){
   const a=j/len*Math.PI/2
   b[j]=b[end+j]*Math.cos(a)+b[j]*Math.sin(a)
 }
 const v=(b[0]+b[end-1])*.5
 b[0]=b[end-1]=v
 return b.subarray(0,end)
}

export class Mixer{
 constructor(bus,state=readMix()){
   this.bus=bus;this.state=state
   this.playing=new Map();this.buffers=new Map()
   bus.onQuiet(()=>this.stop())
 }
 set(id,value){
   if(this.state.unlocked.includes(id)){this.state.volumes[id]=volume(value);this.state.preset=''}
 }
 preset(name){
   const gains=presets[name]
   if(!Array.isArray(gains))return
   tracks.forEach(({id},i)=>this.set(id,gains[i]))
   this.state.preset=name
 }
 stop(){
   for(const {src,gain} of this.playing.values()){
     src.stop();src.disconnect();gain.disconnect()
   }
   this.playing.clear()
 }
 sync(){
   const {enabled,paused,context:ctx,output}=this.bus
   if(!enabled||paused||!ctx||!output||globalThis.document?.hidden){this.stop();return}
   for(const id of this.state.unlocked){
     const v=this.state.volumes[id]
     let ch=this.playing.get(id)
     if(!v){
       if(ch){
         ch.gain.gain.setTargetAtTime(0,ctx.currentTime,.025)
         ch.src.stop(ctx.currentTime+.16);this.playing.delete(id)
       }
       continue
     }
     if(!ch){
       if(!this.buffers.has(id)){
         const data=waveform(id),buf=ctx.createBuffer(1,data.length,22050)
         buf.getChannelData(0).set(data);this.buffers.set(id,buf)
       }
       const src=ctx.createBufferSource(),gain=ctx.createGain()
       src.buffer=this.buffers.get(id);src.loop=true;gain.gain.value=0
       src.connect(gain);gain.connect(output)
       src.onended=()=>{src.disconnect();gain.disconnect()}
       src.start(0,Math.random()*src.buffer.duration)
       ch={src,gain};this.playing.set(id,ch)
     }
     if(v!==ch.v){ch.gain.gain.setTargetAtTime(v,ctx.currentTime,.09);ch.v=v}
   }
 }
}
