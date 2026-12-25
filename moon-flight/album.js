// Photos never leave this origin. Keep a working copy in memory if the
// browser disallows persistence. Failure to save must not lose the shot.
function openAlbum(){
 return new Promise((resolve,reject)=>{
   const req=indexedDB.open('moonnight.stills',1)
   req.onupgradeneeded=()=>req.result.createObjectStore('photos',{keyPath:'id'})
   req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>db.close();resolve(db)}
   req.onerror=()=>reject(req.error||Error('本地相册不可用'))
   req.onblocked=()=>{req.onsuccess=()=>req.result.close();reject(Error('相册被占用'))}
 })
}
export function album(){
 let database=null
 const temporary=new Map()
 async function store(action,value){
   if(!database)database=openAlbum().catch(e=>{database=null;throw e})
   const db=await database
   return new Promise((resolve,reject)=>{
     const tx=db.transaction('photos',action==='get'||action==='getAll'?'readonly':'readwrite')
     const target=tx.objectStore('photos')
     const req=action==='getAll'?target.getAll():target[action](value)
     tx.oncomplete=()=>resolve(req.result)
     tx.onerror=tx.onabort=()=>reject(tx.error||Error('无法写入相册'))
   })
 }
 return {
   async get(id){
     if(temporary.has(id))return temporary.get(id)
     return store('get',id)
   },
   async add(entry){
     try{await store('put',entry);return true}
     catch{temporary.set(entry.id,{...entry,temporary:true});return false}
   },
   async remove(entry){
     if(temporary.has(entry.id)){temporary.delete(entry.id);return}
     await store('delete',entry.id)
     window.dispatchEvent(new CustomEvent('moon:photo-removed',{detail:entry.id}))
   },
   async all(){
     let list=[],failed=false
     try{list=await store('getAll')}catch{failed=true}
     return {items:[...temporary.values(),...list].sort((a,b)=>b.at-a.at),failed}
   }
 }
}
const blob=(canvas,type,quality)=>new Promise((resolve,reject)=>{
 canvas.toBlob(b=>b?resolve(b):reject(Error('编码失败，请重试')),type,quality)
})
export async function develop(canvas,where,tag){
 const at=Date.now(),id=at.toString(36)+'-'+Math.random().toString(36).slice(2,8)
 const {width:w,height:h}=canvas
 const little=document.createElement('canvas'),s=384/Math.max(w,h)
 little.width=Math.round(s*w);little.height=Math.round(s*h)
 const ctx=little.getContext('2d',{alpha:false})
 ctx.imageSmoothingQuality='high';ctx.drawImage(canvas,0,0,little.width,little.height)
 const [photo,thumb]=await Promise.all([blob(canvas,'image/png'),blob(little,'image/jpeg',.86)])
 return {id,at,w,h,where,tag,photo,thumb}
}
export async function developClip({file,poster,w,h,video,seconds,fps},where,tag){
 const at=Date.now(),id=at.toString(36)+'-'+Math.random().toString(36).slice(2,8)
 const thumb=await blob(poster,'image/jpeg',.88)
 return {id,at,w,h,where,tag,video,seconds,fps,photo:file,thumb}
}
const two=n=>('0'+n).slice(-2)
export function timeLabel(entry){
 const d=new Date(entry.at)
 return [d.getFullYear(),two(d.getMonth()+1),two(d.getDate())].join('.')+'  '+two(d.getHours())+':'+two(d.getMinutes())
}
export function savePhoto(entry){
 const file=document.createElement('a'),url=URL.createObjectURL(entry.photo)
 file.download='月读星轨-'+entry.where+'-'+entry.id+'.'+(entry.video||'png')
 file.href=url;document.body.appendChild(file)
 file.click();file.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export function visits(){
 const key='moon.stroll.v1'
 let record={}
 try{
   const saved=JSON.parse(localStorage.getItem(key))
   if(saved&&typeof saved==='object'&&!Array.isArray(saved))record=saved
 }catch{}
 function stamp(s,wish){
   const old=record[s.id]||{}
   record[s.id]={count:(Number(old.count)||0)+1,at:Date.now(),wish:wish||old.wish||''}
   try{localStorage.setItem(key,JSON.stringify(record));return true}catch{return false}
 }
 return {record,stamp}
}
