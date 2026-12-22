// Keep the earlier 720p film gates and 1080p photo sizes selectable.
// Each larger gate is even on both axes and exactly matches the framing.
const gates={
 '16:9':[[1280,720],[1920,1080],[2560,1440],[3840,2160]],
 '3:2':[[1296,864],[1920,1280],[2556,1704],[3840,2560]],
 '1:1':[[1080,1080],[1728,1728],[2304,2304],[3456,3456]],
 '4:5':[[864,1080],[1536,1920],[2048,2560],[3072,3840]],
 '9:16':[[720,1280],[1080,1920],[1440,2560],[2160,3840]]
}
export const formats=Object.fromEntries(Object.entries(gates).map(([k,v])=>[k,v[1]]))
export const levels={photo:[1080,1440,2160],video:[720,1080,1440,2160],fps:[24,30,60]}
export const qualityName=n=>n===2160?'4K':n===1440?'2K':n+'p'
const defaults={photo:1440,video:1080,fps:30}
const key='moon.capture.v1'
export function settings(value){
 const prefs={...defaults}
 for(const k of Object.keys(levels))if(levels[k].includes(value?.[k]))prefs[k]=value[k]
 return prefs
}
export function readSettings(storage){
 try{return settings(JSON.parse((storage||localStorage).getItem(key)))}
 catch{return settings()}
}
export function storeSettings(prefs,storage){
 try{(storage||localStorage).setItem(key,JSON.stringify(settings(prefs)))}catch{}
}
export function outputSize(format,res){
 return [...gates[format][levels.video.indexOf(res)]]
}
// Keep the non-widescreen UHD movie gates near 8.3 MP. Using the full photo
// dimensions here would exceed common AVC frame limits and force WebM.
const uhdVideo={'3:2':[3528,2352],'1:1':[2880,2880],'4:5':[2560,3200]}
export function movieSize(format,res,w,h){
 if(format){
   if(res===2160&&uhdVideo[format])return [...uhdVideo[format]]
   return outputSize(format,res)
 }
 // Use the window aspect at the start of the recording. Fit odd sizes to even pixels.
 const long=outputSize('16:9',res)[0]
 let scale=long/Math.max(w,h)
 if(res===2160)scale=Math.min(scale,Math.sqrt(3840*2160/(w*h)))
 return [w,h].map(n=>Math.max(2,Math.round(n*scale/2)*2))
}
export function bitrate([w,h],fps){
 // Leave extra headroom for the particle field and fast camera moves.
 return Math.round(Math.min(96000000,Math.max(6000000,w*h*30*.21*(fps/30)**.72)))
}
