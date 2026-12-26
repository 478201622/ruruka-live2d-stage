// Separate from the world and album. One id per *visit*, retained across
// manual topic changes. Neither raw chat nor player images are stored here.
export const MEMORY_DB='moon.memory.v1'
export const emptyMemory=()=>({v:1,enabled:true,facts:[],trips:[]})
const short=(text,n)=>typeof text==='string'&&text.length<=n*2&&text.trim()&&
  !/[\u0000-\u001f\u007f]/u.test(text)&&[...text].length<=n
function validDate(s){
 if(typeof s!=='string'||!/^\d{4}-\d\d-\d\d$/.test(s))return false
 const d=new Date(s+'T00:00:00Z')
 return Number.isFinite(d.getTime())&&d.toISOString().startsWith(s)
}
const validTrip=t=>t&&typeof t.id==='string'&&/^[0-9a-f]{32}$/.test(t.id)&&
  validDate(t.date)&&short(t.text,240)
export function checkMemory(raw){
 if(raw?.v!==1||typeof raw.enabled!=='boolean'||!Array.isArray(raw.facts)||raw.facts.length>20||
    !raw.facts.every(x=>short(x,60))||new Set(raw.facts).size!==raw.facts.length||
    !Array.isArray(raw.trips)||!raw.trips.every(validTrip)||
    new Set(raw.trips.map(t=>t.id)).size!==raw.trips.length)return null
 return {v:1,enabled:raw.enabled,facts:raw.facts.slice(),trips:raw.trips.map(({id,date,text})=>({id,date,text}))}
}
export function remember(data,{trip,note}){
 if(!data.enabled)return data
 let {facts,trips}=data
 if(validTrip(trip)){
   const i=trips.findIndex(t=>t.id===trip.id)
   trips=i<0?[...trips,trip]:trips.map((t,j)=>j===i?trip:t)
 }
 if(short(note,60)){
   const key=note.match(/^(?:玩家)?(?:称呼|昵称|最爱的小吃|最喜欢的季节|最爱的屋顶)[:：]/)?.[0]
   facts=facts.filter(x=>x!==note&&!(key&&x.startsWith(key))).slice(-19).concat(note)
 }
 return {v:1,enabled:true,facts,trips}
}

// UTF-8 bytes bound even byte-wise tokenization, without a tokenizer or a
// network call. Keep facts whole. Give each of the five visits its own share.
const encoder=new TextEncoder()
const size=entry=>encoder.encode(JSON.stringify(entry)).length
function shorten(text,bytes){
 if(size(text)<=bytes)return text
 let prefix=''
 for(const char of text){
   if(size(prefix+char+'…')>bytes)break
   prefix+=char
 }
 return prefix.trimEnd()+'…'
}
export function compactMemory(data,omitVisit=''){
 if(!data?.enabled)return undefined
 const rows=data.trips.filter(t=>t.id!==omitVisit).slice(-5).reverse()
 const facts=data.facts.slice().reverse()
 const trips=rows.map(t=>t.date+' '+t.text)
 if(size({facts,trips})<450)return {facts,trips}
 const result={facts:[],trips:[]}
 // Reserve space for a full recent event (date, action, site and weather)
 // before distributing the remaining text among up to four older visits.
 const recent=trips.length?Math.min(112,size(trips[0])+1):0
 const budget=449-recent-Math.max(0,rows.length-1)*43
 for(const fact of facts){
   if(size(result)+size(fact)+1<=budget)result.facts.push(fact)
 }
 for(const [i,text] of trips.entries()){
   const share=Math.floor((449-size(result))/(trips.length-i))
   const allowance=(i===0?Math.max(share,recent):share)-1
   result.trips.push(shorten(text,allowance))
 }
 return result
}

let connection
function open(){
 if(connection)return connection
 connection=new Promise((resolve,reject)=>{
   const request=indexedDB.open(MEMORY_DB,1)
   request.onupgradeneeded=()=>request.result.createObjectStore('journal')
   request.onblocked=request.onerror=()=>reject()
   request.onsuccess=()=>{
     const db=request.result
     db.onversionchange=()=>{db.close();connection=null}
     db.onclose=()=>{connection=null}
     resolve(db)
   }
 })
 return connection
}

// Merge in the same transaction. Concurrent tabs can finish different visits
// without replacing each other's cards. Unavailable storage never blocks play.
async function transact(update,replace=false){
 try{
   const db=await open()
   return await new Promise((resolve,reject)=>{
     const tx=db.transaction('journal',update?'readwrite':'readonly')
     const store=tx.objectStore('journal'),request=store.get('memory')
     let result=null
     request.onsuccess=()=>{
       const data=replace||request.result===undefined?emptyMemory():checkMemory(request.result)
       if(!data)return
       result=update?update(data):data
       if(update&&result!==data)store.put(result,'memory')
     }
     tx.oncomplete=()=>resolve(result)
     tx.onabort=tx.onerror=()=>reject()
   })
 }catch{return null}
}

export const exportMemory=()=>transact()
export const changeMemory=enabled=>transact(data=>({...data,enabled:!!enabled}))
export const clearMemory=()=>transact(()=>({...emptyMemory(),enabled:false}),true)
export const saveMemory=change=>transact(data=>remember(data,change))
export function importMemory(raw){
 const data=checkMemory(raw)
 return data?transact(()=>data,true):Promise.resolve(null)
}
