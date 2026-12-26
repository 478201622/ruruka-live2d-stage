// The page talks only to its own loopback launcher. No endpoint, credentials,
// transcript, or model driver is read from a save, URL parameter or reply.
const emotions=new Set(['happy','shy','think','surprise','calm'])
const poses=new Set(['keep','wave','peace','sit_ledge','crouch','lean_sky'])
const unavailable='本机版支持反重力 CLI。请运行「启动月读星轨」进入，也可在本机配置兼容接口。'
const trouble='本机聊天服务暂时没有回应。'
const clean=(text,n)=>typeof text==='string'?[...text.replace(/[\u0000-\u001f\u007f]/g,' ').trim()].slice(0,n).join(''):''
const problem=(message,code='service')=>Object.assign(new Error(message),{code})

export function sessionId(){
 const bytes=globalThis.crypto.getRandomValues(new Uint8Array(16))
 return Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
}
export function endpoint(origin){
 try{
   const u=new URL(origin)
   if(u.origin===origin&&u.protocol==='http:'&&u.hostname==='127.0.0.1')return u.origin+'/api/chat'
 }catch{}
 return ''
}

// A CLI may surround its JSON with prose or a code fence. Never turn model
// output into markup, links or commands. Only these reaction names can pass.
function readObject(raw){
 if(typeof raw!=='string')return raw
 const text=raw.trim()
 try{return JSON.parse(text)}catch{}
 try{return JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1))}catch{return null}
}
export const replyNames=Object.freeze({zh:'中文',ja:'日语',en:'英语'})
export function validLanguages(keys){
 return Array.isArray(keys)&&keys.length>=1&&keys.length<=2&&new Set(keys).size===keys.length&&
   keys.every(k=>typeof k==='string'&&Object.hasOwn(replyNames,k))
}

export function parseReply(raw,languages){
 const data=readObject(raw)
 const lines={}
 for(const k of languages||['zh','ja'])lines[k]=clean(data?.[k],k==='ja'?400:600)
 if(!lines[languages?.[0]||'zh'])throw problem(clean(data?.error,140)||'没能读懂这次回复，可以再试一次。','invalid')
 return {...lines,
   emotion:emotions.has(data.emotion)?data.emotion:'calm',
   pose:poses.has(data.pose)?data.pose:'keep',
   memory_note:clean(data.memory_note,60),rolled:data.rolled===true,
   ...(lines.ja&&typeof data.voiceId==='string'&&/^[0-9a-f]{32}$/.test(data.voiceId)?{voiceId:data.voiceId}:{})}
}

export class ChatAdapter{
 constructor({origin=globalThis.location?.origin,request=globalThis.fetch?.bind(globalThis),timeout=45000}={}){
   this.url=endpoint(origin)
   this.fetch=request
   this.timeout=timeout
   this.turn=0
   this.id=''
 }
 cancel(){this.controller?.abort();this.controller=null}
 async audio(voiceId,signal){
   if(!this.url||!this.id||!this.fetch||!/^([a-f0-9]{32})$/.test(voiceId))throw problem('这句语音已过期。')
   const id=this.id
   const r=await this.fetch(this.url+'/voice',{method:'POST',mode:'same-origin',cache:'no-store',redirect:'error',
     credentials:'omit',referrerPolicy:'no-referrer',signal,headers:{'Content-Type':'application/json'},
     body:JSON.stringify({sessionId:id,voiceId})})
   if(!r.ok)throw problem(clean(readObject(await r.text())?.error,100)||'语音暂时不可用。','tts')
   const data=await r.arrayBuffer()
   if(this.id!==id||signal.aborted||!(data instanceof ArrayBuffer)||data.byteLength<256||data.byteLength>524288)throw problem('没有收到完整语音。')
   return data
 }
 finish(){
   this.cancel()
   if(this.sent&&this.url&&this.fetch){
     // No health probes or other network traffic for a silent visit.
     const body=JSON.stringify({sessionId:this.id,end:true})
     this.fetch(this.url,{method:'POST',body,headers:{'Content-Type':'application/json'},keepalive:true,
       mode:'same-origin',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'}).catch(()=>{})
   }
   this.sent=false
   this.turn=0
   this.id=''
 }
 newTopic(){
   this.cancel()
   this.id=sessionId()
   this.sent=false
   this.turn=0
   return this.id
 }
 async health(){
   if(!this.url||!this.fetch)return {available:false,reason:unavailable,static:true}
   try{
     const value=await this.exchange(null,4000)
     if(value?.available!==true)return {available:false,reason:clean(value?.reason,140)||trouble}
     return {available:true,driver:clean(value.driver,36),vision:value.vision===true,voice:value.voice===true}
   }catch(e){return {available:false,reason:e.message}}
 }
 async send({message,context,memory,image,languages}){
   if(!this.id)this.newTopic()
   if(typeof message!=='string'||!message.trim()||[...message.trim()].length>1200)throw problem('请写下 1 到 1200 个字。','length')
   const body={sessionId:this.id,message:message.trim(),context}
   if(languages!==undefined){
     if(!validLanguages(languages))throw problem('请选择一种或两种不同的回复语言。','invalid')
     body.languages=[...languages]
   }
   if(!this.turn&&memory)body.memory=memory
   if(image)body.image=image
   this.sent=true
   const reply=parseReply(await this.exchange(body,this.timeout),body.languages)
   if(this.id!==body.sessionId)throw problem('已停止等待。','cancel')
   this.turn++
   return reply
 }
 async exchange(body,timeout){
   if(!this.url||!this.fetch)throw problem(unavailable,'static')
   if(this.controller)throw problem('请等上一条回复。','busy')
   const controller=this.controller=new AbortController()
   const {signal}=controller
   let expired=false
   const abort=new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(expired?
     problem('等得有点久，已停止等待。','timeout'):problem('已停止等待。','cancel')),{once:true}))
   const timer=setTimeout(()=>{expired=true;controller.abort()},timeout)
   try{
     const init={mode:'same-origin',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal}
     if(body)Object.assign(init,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
     const response=await Promise.race([this.fetch(this.url+(body?'':'/health'),init),abort])
     const value=readObject(await Promise.race([response.text(),abort]))
     if(!response.ok||value?.error)throw problem(clean(value?.error,140)||trouble)
     return value
   }catch(e){
     if(signal.aborted)await abort
     if(e.code==='service')throw e
     throw problem(trouble)
   }finally{
     clearTimeout(timer)
     if(this.controller===controller)this.controller=null
   }
 }
}
