// This transcript belongs to the browser and the approved chat host.
// Never include it in the world save, the journal, or a login credential.
import {validLanguages} from './client.js'

const prefix='moon.flight.chat.topic.v1.'
const last=prefix+'last'
const limit=20
function storage(){
 try{return globalThis.localStorage}catch{return null}
}
function words(value,n){
 if(typeof value!=='string')return ''
 const text=value.replace(/data:(?:image|audio|video)\/\S*/gi,'[附件]').trim()
 return [...text].slice(0,n).join('')
}
function pair(message,reply){
 if(!validLanguages(reply?.languages))return null
 const row={message:words(message,1200),languages:reply.languages.slice()}
 for(const lang of row.languages)row[lang]=words(reply[lang],lang==='ja'?400:600)
 return row.message&&row[row.languages[0]]?row:null
}
function read(store,key){
 try{
   const rows=JSON.parse(store.getItem(key))
   return Array.isArray(rows)?rows.slice(-limit).map(r=>pair(r?.message,r)).filter(Boolean):[]
 }catch{return []}
}
function excerpt(text,n){
 const a=[...text]
 if(a.length<=n)return text
 const tail=Math.floor(n*.28)
 return a.slice(0,n-tail-1).join('')+'…'+a.slice(-tail).join('')
}

// The host accepts up to 5000 characters of game state. Forward the
// original primary line, preserving all turns and weighting recent ones
// more heavily if they are long. Never truncate the local display copy.
function handoff(state,rows){
 if(!rows.length)return state
 for(let size=1200;size>=8;size=Math.floor(size*.75)){
   const previousConversation=rows.map((row,i)=>{
     const n=rows.length-i<=2?size*3:size
     return {player:excerpt(row.message,n),reply:excerpt(row[row.languages[0]],n)}
   })
   const context={...state,previousConversation}
   if(JSON.stringify(context).length<=4900)return context
 }
 return state
}

export async function openTopic(home,store=storage()){
 // A forgotten address must not remain in plain text in the storage key.
 let key=''
 try{
   const id=new TextEncoder().encode(new URL(home).origin)
   const hash=await crypto.subtle.digest('SHA-256',id)
   key=prefix+Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
 }catch{}
 const rounds=key?read(store,key):[]
 if(rounds.length)try{store.setItem(last,key)}catch{}
 const topic={
   key,rounds,persisted:!!(key&&store),
   // The bridge already replays completed turns from this transport
   // after an image, cancellation or idle period.
   context:(state,known=0)=>handoff(state,rounds.slice(0,Math.max(0,rounds.length-known))),
   append(message,reply){
     const row=pair(message,reply)
     if(!row)return
     rounds.push(row)
     if(rounds.length>limit)rounds.shift()
     if(!key||!store)return
     try{
       store.setItem(last,key)
       store.setItem(key,JSON.stringify(rounds))
       topic.persisted=true
     }catch{topic.persisted=false}
   }
 }
 return topic
}

// With no active connection, the explicit new-topic button can still
// forget the last host. The marker can never name an unrelated key.
export function forgetTopic(topic,store=storage()){
 if(topic)topic.rounds.length=0
 try{
   const key=topic?.key??store?.getItem(last)
   if(!key?.startsWith(prefix)||!/^[a-f0-9]{64}$/.test(key.slice(prefix.length)))return true
   store.removeItem(key)
   if(store.getItem(last)===key)store.removeItem(last)
   return true
 }catch{return false}
}
