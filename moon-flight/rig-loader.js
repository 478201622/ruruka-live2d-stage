import {readPilot} from './pilot.js'
self.onmessage=async({data:url})=>{
 try{
   const rig=await readPilot(url)
   // All morph attributes are views into the same GLB buffer.
   const buffers=new Set([rig.V.buffer,rig.I.buffer,...rig.fingers.map(f=>f.src.buffer)])
   self.postMessage(rig,[...buffers])
 }catch(error){
   self.postMessage({error:error.message||'模型加载失败'})
 }
}
