// Record the game's one WebGL canvas and its own mixer. No screen capture,
// microphone, composited controls or second WebGL context are involved.
import {movieSize,settings,bitrate} from './capture.js'
export const maxSeconds=180
export const timecode=s=>[Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,'0')).join(':')
export const canRecord=canvas=>typeof MediaRecorder==='function'&&typeof canvas.captureStream==='function'

// Schedule against elapsed time, not a second timer racing the render loop.
// Never duplicate a late frame to make up for a missed interval.
export function frameClock(fps){
 const step=1000/fps
 let due
 return now=>{
   if(due===undefined)due=now
   const late=now+.5-due
   if(late<0)return false
   due+=step*(1+Math.floor(late/step))
   return true
 }
}
// Pace draws before submitting GPU work. Two or three outstanding draws
// let encoding overlap with rendering without a growing queue of stale frames.
export function filmPace(gl,fps){
 const ready=frameClock(fps),pending=[],depth=fps>30?3:2
 const sync=gl.fenceSync&&gl.clientWaitSync&&gl.deleteSync
 function release(){gl.deleteSync(pending.shift())}
 return {
   begin(now){
     while(pending.length){
       if(gl.clientWaitSync(pending[0],0,0)===gl.TIMEOUT_EXPIRED)break
       release()
     }
     return pending.length<depth&&ready(now)
   },
   end(){
     if(!sync)return
     const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
     if(fence)pending.push(fence)
   },
   clear(){while(pending.length)release()}
 }
}
function encoder(stream,size,fps){
 const [width,height]=size
 const blocks=Math.ceil(width/16)*Math.ceil(height/16)
 // Advertise an AVC level able to carry the requested frame and macroblock rate.
 const level=blocks<=8192&&blocks*fps<=245760?'28':blocks<=8704&&blocks*fps<=522240?'2A':
   blocks<=36864?(blocks*fps<=983040?'33':'34'):null
 const videoBitsPerSecond=bitrate(size,fps)
 const audio=!!stream.getAudioTracks().length
 const candidates=[
   ...(level?['6400','42E0'].map(profile=>'video/mp4;codecs=avc1.'+profile+level+(audio?',mp4a.40.2':'')):[]),
   'video/webm;codecs=vp8'+(audio?',opus':''),
   'video/webm;codecs=vp9'+(audio?',opus':''),
   'video/mp4','video/webm'
 ]
 for(const mimeType of candidates){
   if(MediaRecorder.isTypeSupported&&!MediaRecorder.isTypeSupported(mimeType))continue
   try{return new MediaRecorder(stream,{mimeType,videoBitsPerSecond,audioBitsPerSecond:128000})}catch{}
 }
 throw Error('浏览器缺少视频编码器，建议使用新版 Edge 或 Chrome。')
}
export function startClip({canvas,sky,sound},format,done,prefs){
 if(!canRecord(canvas))throw Error('此浏览器不支持录像，可用 Edge 或 Chrome 打开。')
 let stream,track,tap,recorder,timer,start,stop,error,poster
 const parts=[]
 // Gameplay follows the window. The finder uses its selected film gate.
 const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
 const {video:resolution,fps}=settings(prefs)
 const size=movieSize(format,resolution,w,h)
 const ready=frameClock(fps)
 // A resolution change reallocates the color, depth, reflection and history
 // targets. Start video AND audio together after four actual warm-up draws.
 let warming=sky.videoFrame?4:0
 function startEncoding(){
   recorder.start()
   start=performance.now()
   timer=setTimeout(finish,maxSeconds*1000)
 }
 function release(){
   clearTimeout(timer)
   tap?.disconnect()
   stream?.getTracks().forEach(track=>track.stop())
   sky.videoSize(null)
 }
 function finish(){
   if(stop!==undefined)return
   stop=performance.now()
   if(start===undefined){
     release()
     queueMicrotask(()=>done(null,error||'已取消录像。'))
   }else if(recorder.state!=='inactive')recorder.stop()
 }
 function collect(){
   const seconds=((stop??performance.now())-start)/1000
   const video=recorder.mimeType.startsWith('video/mp4')?'mp4':'webm'
   const type='video/'+video
   const file=new Blob(parts,{type})
   release()
   if(error||!file.size||!poster){
     done(null,error||'片段太短，请再录一次。')
     return
   }
   done({file,poster,video,seconds,fps,w:size[0],h:size[1]})
 }
 try{
   sky.videoSize(size,fps)
   if(typeof globalThis.CanvasCaptureMediaStreamTrack?.prototype?.requestFrame==='function'){
     try{
       stream=canvas.captureStream(0)
       track=stream.getVideoTracks()[0]
       if(!track?.requestFrame)throw Error()
     }catch{
       stream?.getTracks().forEach(t=>t.stop())
       track=null
     }
   }
   if(!track)stream=canvas.captureStream(fps)
   tap=sound.recordBus()
   if(tap)stream.addTrack(tap.track)
   recorder=encoder(stream,size,fps)
   recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
   recorder.onerror=()=>{error='录像编码中断，请调低录像分辨率或帧率。';finish()}
   recorder.onstop=collect
   if(!warming)startEncoding()
 }catch(err){release();throw err}
 return {finish,get preparing(){return start===undefined&&stop===undefined},
   get seconds(){return start===undefined?0:((stop??performance.now())-start)/1000},sample(){
   if(stop!==undefined)return
   if(warming>0){warming--;return}
   if(start===undefined){
     try{startEncoding()}catch(e){
       error=e.message||'录像启动失败，请重试。'
       finish()
       return
     }
   }
   if(track&&(sky.videoFrame||ready(performance.now())))track.requestFrame()
   // A thumbnail has to be copied before WebGL discards the drawing buffer.
   if(poster)return
   poster=document.createElement('canvas')
   const k=384/Math.max(...size)
   poster.width=Math.round(size[0]*k);poster.height=Math.round(size[1]*k)
   poster.getContext('2d',{alpha:false}).drawImage(canvas,0,0,poster.width,poster.height)
 }}
}
