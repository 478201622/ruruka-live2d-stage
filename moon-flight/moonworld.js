import {checkAlley,walkAlley} from './loop/alley-loop.js'
import {checkMusic,performanceReward} from './loop/rewards.js'
import {checkHouse,runService} from './sim/service.js'
import {blankRamble,rememberAnswer} from './social/ramble.js'
import {teaList,reserveParty} from './social/tea-party.js'
import {restoreRamble,outing} from './social/journal.js'
import {addTicket} from './social/focus-clock.js'
import {cleanMix} from './revel/soundscape-mixer.js'
// One atomic record. Blobs are structured-cloned by IndexedDB, never read from URLs.
import {atWindow,hosts,inRoom,defaultKeeper} from './npc.js'
import {stories} from './residents.js'
import {blankInvitation,checkInvitation,updateInvitation} from './invitation.js'
import {emptyStreet,checkStreet,streetMemory} from './scene/town-npcs.js'
import {blankTrip,checkTrip,stepTrip} from './homeward.js'
import {travelName} from './passage.js'
import {strideName} from './stride.js'
import {behavior as checkedBehavior} from './routines.js'
import {blankPond,checkPond,stepPond} from './town/ledger.js'
import {rodDesign} from './fishing/finishes.js'
import {baits,price as fishPrice} from './fishing/catalog.js'
import {byId as anglingFish,quote} from './fishing/records.js'
import {blankWall,checkWall,placePhoto} from './fugetsu/photo-wall.js'
import {emptyPurse,checkPurse,stepPurse,riverThanks} from './town/purse.js'
import {cleanFairSky,fairPurse} from './atmosphere/weather.js'
import {checkMemory} from './ai/memory.js'
import {bonus,tip} from './stalls/omikuji.js'
export const worldKey='moon.world.v1'
export const lights={night:'月夜',dawn:'晨光',dusk:'晚霞'}
import {hostGuest,feedTreat} from './fugetsu/hosting.js'

export const newWorld=()=>({schema:1,world:'moon-bay',keeper:defaultKeeper,keeperChosen:false,encounters:{},journey:blankTrip(),invitation:blankInvitation(),street:emptyStreet(),ramble:blankRamble(),pond:blankPond(),purse:emptyPurse(),wallPhotos:blankWall(),tea:{branch:'none',visits:0,light:'night'},events:[],items:[]})
export const opened=w=>w.tea.branch==='delivered'
const invalid=()=>{throw Error('世界存档格式不兼容，已保留当前进度')}
const inRange=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b
// Keep the two unique milestones and a bounded log of subsequent visits and light choices.
function journal(events,tea){
 const {branch,visits,light}=tea
 if(events===undefined){
   // Early v1 backups have a snapshot only. Do not invent timestamps.
   events=[]
   if(branch!=='none')events.push({type:'take',at:0,visit:0,light:'night'})
   if(branch==='delivered'){
     events.push({type:'gift',at:0,visit:1,light:'night'})
     if(visits>1||light!=='night')events.push({type:visits>1?'visit':'light',at:0,visit:visits,light})
   }
 }
 if(!Array.isArray(events)||events.length>32)invalid()
 let last=-1
 const log=events.map((e,k)=>{
   if(!e||typeof e!=='object')invalid()
   const {type,at,visit,light}=e
   if(!(k===0?type==='take'&&visit===0:k===1?type==='gift'&&visit===1:
       type==='visit'?visit>last:type==='light'&&visit>=last)||
     !Number.isSafeInteger(visit)||visit>visits||!Number.isSafeInteger(at)||!inRange(at,0,8640000000000000)||
     typeof light!=='string'||!Object.hasOwn(lights,light)||k<2&&light!=='night')invalid()
   last=visit
   return {type,at,visit,light}
 })
 if(branch==='none'?log.length:branch==='carried'?log.length!==1:
    log.length<2||last!==visits||log.at(-1).light!==light)invalid()
 return log
}
function memories(data={}){
 if(!data||typeof data!=='object'||Array.isArray(data))invalid()
 const valid={}
 for(const [id,e] of Object.entries(data)){
   if(!Object.hasOwn(stories,id)||![0,1].includes(e?.last)||![1,2,3].includes(e?.seen)||!(e.seen&1<<e.last))invalid()
   valid[id]={last:e.last,seen:e.seen}
 }
 return valid
}
export function checkWorld(w){
 if(w?.schema!==1||w.world!=='moon-bay'||!w.tea||!Array.isArray(w.items)||w.items.length>12)invalid()
 const {branch,visits,light}=w.tea
 if(!['none','carried','delivered'].includes(branch)||!Number.isSafeInteger(visits)||!inRange(visits,0,999999)
   ||typeof light!=='string'||!Object.hasOwn(lights,light)
   ||(opened(w)?visits===0:visits!==0||light!=='night'))invalid()
 // Older files stored "arch" for both the default and an explicit selection.
 // From now on the choice survives future changes to the default.
 const key=w.keeper===undefined?defaultKeeper:w.keeper
 if(typeof key!=='string'||!Object.hasOwn(hosts,key))invalid()
 const keeperChosen=w.keeperChosen===undefined?w.keeper!==undefined&&key!=='arch':w.keeperChosen
 if(typeof keeperChosen!=='boolean')invalid()
 const keeper=keeperChosen?key:defaultKeeper
 const ids=new Set()
 let bytes=0
 const items=w.items.map(({id,name,x,y,z,size,yaw,asset,role,behavior,stride,travel,label='',line=''})=>{
   if(typeof id!=='string'||!/^[a-z0-9-]{1,50}$/.test(id)||ids.has(id)||
     typeof name!=='string'||name.length>64||!inRange(x,-110,112)||!inRange(y,-105,250)||
     !inRange(z,-2,60)||!inRange(size,.1,12)||!(yaw===null||inRange(yaw,-180,180))||
     !['image','rig','cubism'].includes(asset?.kind)||!Array.isArray(asset.files)||!asset.files.length||asset.files.length>128)invalid()
   ids.add(id)
   for(const {path,blob} of asset.files){
     if(typeof path!=='string'||!path||path.length>240||!(blob instanceof Blob))invalid()
     bytes+=blob.size
   }
   // Recognize the former Arch-chan window preset when opening an older save.
   // Keep all other old placements as ordinary scenery until the user binds them.
   if(role===undefined)role=asset.kind==='cubism'&&atWindow({x,y})&&
     /(^|\/)arch chan model0\.model3\.json$/i.test(asset.files[0].path)&&inRoom({x,y,z})?'keeper':'prop'
   if(!['prop','guest','keeper','reserve'].includes(role)||asset.kind==='image'&&role!=='prop'||
     role==='keeper'&&!inRoom({x,y,z})||typeof label!=='string'||label.length>20||
     typeof line!=='string'||line.length>100)invalid()
   return {id,name,x,y,z,size,yaw,asset,role,label,line,behavior:checkedBehavior(behavior),stride:strideName(stride),travel:travelName(travel)}
 })
 if(bytes>48*1024*1024)throw Error('素材合计超过 48 MB，请先移除部分素材')
 if(items.filter(a=>a.asset.kind!=='image').length>2)throw Error('可导入两位动态角色，请先收起一位')
 if(items.filter(a=>a.role==='keeper').length>1)invalid()
 const purse=checkPurse(w.purse)
 const streetLog=checkAlley(w.alley)
 // Only the first opening expands the old tank. Winning fans before
 // opening or placing a souvenir should never alter the slot count.
 const activeShop=w.teahouse?.nights||w.teahouse?.shift
 const pond=checkPond(w.pond,opened(w),activeShop?w.teahouse.level:0)
 const used=pond.angling?.fish.reduce((n,f)=>n+Number(f.source?.bait==='hyakki'),0)||0
 if((pond.tackle?.hyakki||0)+used!==(streetLog.alley?.clears||0)*3)throw Error('百鬼夜行饵与八番街通关记录不一致')
 const extra=checkHouse(w.teahouse,opened(w),streetLog.alley,pond,purse)
 if(pond.tackle?.rods?.owned.some(id=>!rodDesign(id).ready(w)))invalid()
 return {schema:1,world:'moon-bay',keeper,keeperChosen,encounters:memories(w.encounters),journey:checkTrip(w.journey,w.tea),invitation:checkInvitation(w.invitation),street:checkStreet(w.street,purse),ramble:restoreRamble(w.ramble),pond,...extra,...streetLog,...checkMusic(w.rhythm),purse,wallPhotos:checkWall(w.wallPhotos,opened(w)),tea:{branch,light,visits,...teaList(w.tea.party,items)},events:journal(w.events,w.tea),items}
}
function remember(w,site,choice){
 const old=w.encounters[site]
 if(old?.last===choice)return w
 const mark={last:choice,seen:(old?.seen||0)|(1<<choice)}
 return {...w,encounters:{...w.encounters,[site]:mark}}
}
export function change(w,event){
 const {type,light,item,id}=event,tea={...w.tea}
 let items=w.items,keeper=w.keeper
 const retire=i=>i.role==='keeper'?{...i,role:'reserve'}:i
 switch(type){
 case 'alley':case 'performance':case 'service':{
   const next=type==='alley'?walkAlley(w,event):type==='performance'?performanceReward(w,event):runService(w,event)
   return next===w?w:checkWorld(next)
 }
 case 'host':{
   if(!opened(w))return w
   const purse=hostGuest(w.purse,event)
   return purse===w.purse?w:checkWorld({...w,purse})
 }
 case 'wall':{
   if(!opened(w))return w
   const wallPhotos=placePhoto(w.wallPhotos,event)
   return wallPhotos===w.wallPhotos?w:checkWorld({...w,wallPhotos})
 }
 case 'pond':{
   const pond=stepPond(w.pond,event,opened(w))
   if(pond===w.pond)return w
   let purse=w.purse
   if(event.op==='buyRod'){
     const {cost,ready}=rodDesign(event.id)
     if(!ready(w)||purse.coins<cost)return w
     purse={...purse,coins:purse.coins-cost}
   }
   if(event.op==='buyBait'){
     const cost=baits[event.bait].price
     if(purse.coins<cost)return w
     purse={...purse,coins:purse.coins-cost}
   }
   if(event.op==='cashStick')purse={...purse,coins:purse.coins+25}
   if(event.op==='sell')purse={...purse,coins:purse.coins+fishPrice(anglingFish(w.pond,event.id))}
   if(event.op==='release'||event.op==='letGo'){
     const value=event.op==='release'?riverThanks[w.pond.bag.species]:quote(anglingFish(w.pond,event.id))
     purse={...purse,coins:purse.coins+value+bonus(purse,value,event.day)}
   }
   if(event.op==='feed')purse=tip(feedTreat(purse),event.day)
   return checkWorld({...w,pond,purse})
 }
 case 'window-rest':{
   if(!opened(w))return w
   const purse=tip(w.purse,event.day)
   return purse===w.purse?w:checkWorld({...w,purse})
 }
 case 'purse':{
   const purse=stepPurse(w.purse,event)
   return purse===w.purse?w:checkWorld({...w,purse})
 }
 case 'take':
   if(tea.branch!=='none')return w
   tea.branch='carried';break
 case 'gift':
   if(tea.branch!=='carried')return w
   tea.branch='delivered';tea.visits=1;break
 case 'visit':
   if(!opened(w)||tea.visits>=999999)return w
   tea.visits++;break
 case 'light':
   if(!opened(w)||light===tea.light)return w
   tea.light=light;break
 case 'encounter':{
   const {site,choice}=event
   if(typeof site!=='string'||!Object.hasOwn(stories,site)||![0,1].includes(choice))invalid()
   // A repeated choice can be a new leg of a later trip. Save both records
   // together so undo and interrupted writes cannot leave them out of sync.
   const next=remember(site==='river'?stepTrip(w,event):w,site,choice)
   return next===w?w:checkWorld(next)
 }
 case 'journey':{
   if(event.site==='river')return w
   const next=stepTrip(w,event)
   if(next===w)return w
   return checkWorld(event.site==='chime'?remember(next,'chime',next.journey.trail[2].choice):next)
 }
 case 'tea-party':{
   const party=reserveParty(w,event)
   return party?checkWorld({...w,tea:{...tea,party}}):w
 }
 case 'focus':{
   const ramble=addTicket(w.ramble,event.ticket)
   return ramble===w.ramble?w:checkWorld({...w,ramble})
 }
 case 'outing':{
   const ramble=outing(w,event)
   return ramble===w.ramble?w:checkWorld({...w,ramble})
 }
 case 'ramble':{
   const ramble=rememberAnswer(w.ramble,event)
   return ramble===w.ramble?w:checkWorld({...w,ramble})
 }
 case 'street':{
   const street=streetMemory(w,event)
   return street===w.street?w:checkWorld({...w,street})
 }
 case 'visitor':{
   const invitation=updateInvitation(w.invitation,event)
   return invitation===w.invitation?w:checkWorld({...w,invitation})
 }
 case 'keeper':
   keeper=event.model
   if(typeof keeper!=='string'||!Object.hasOwn(hosts,keeper))invalid()
   if(keeper===w.keeper&&!items.some(i=>i.role==='keeper'))return w
   items=items.map(retire);break
 case 'place':
   if(!items.some(a=>a.id===item.id)&&items.length>=12)throw Error('场内最多可放置 12 件素材')
   if(item.role==='keeper'&&!inRoom(item))throw Error('请将店主放在茶室里，或点「茶室窗边」')
   items=items.filter(a=>a.id!==item.id)
   if(item.role==='keeper')items=items.map(retire)
   items.push(item);break
 case 'remove':items=items.filter(a=>a.id!==id);if(items.length===w.items.length)return w;break
 case 'import':return checkWorld(event.data)
 case 'reset':return newWorld()
 default:throw Error('未知的世界事件')
 }
 let events=w.events
 if(['take','gift','visit','light'].includes(type)){
   events=[...events,{type,at:Date.now(),visit:tea.visits,light:tea.light}]
   if(events.length>32)events.splice(2,1)
 }
 return checkWorld({...w,keeper,keeperChosen:type==='keeper'||w.keeperChosen,tea,items,events})
}
function connect(){
 return new Promise((resolve,reject)=>{
   const r=indexedDB.open(worldKey,1)
   r.onupgradeneeded=()=>r.result.createObjectStore('worlds')
   r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>db.close();resolve(db)}
   r.onerror=()=>reject(r.error)
   r.onblocked=()=>{r.onsuccess=()=>r.result.close();reject(Error('世界存档被占用'))}
 })
}
function transact(db,next){
 return new Promise((resolve,reject)=>{
   const tx=db.transaction('worlds',next?'readwrite':'readonly'),store=tx.objectStore('worlds')
   const r=store.get('home')
   let stale=false
   r.onsuccess=()=>{
     if(!next)return
     if((r.result?.revision??0)!==next.revision-1){stale=true;tx.abort();return}
     store.put(next,'home')
   }
   tx.oncomplete=()=>resolve(next||r.result)
   tx.onabort=()=>reject(Error(stale?'另一页已更新世界，请刷新后重试':'保存失败，原进度已保留。请检查存储空间'))
 })
}
export async function openWorld(){
 let db=null,head={revision:0,data:newWorld(),prior:null},busy=false,warning=''
 try{
   db=await connect()
   const saved=await transact(db)
   if(saved){
     if(!Number.isSafeInteger(saved.revision)||saved.revision<1)invalid()
     const {data,prior}=saved
     // The undo snapshot can identify a deliberate switch back to Arch-chan.
     if(data?.keeper==='arch'&&data.keeperChosen===undefined&&prior?.keeper&&prior.keeper!=='arch')data.keeperChosen=true
     head={revision:saved.revision,data:checkWorld(data),prior:prior?checkWorld(prior):null}
   }
 }catch{
   db?.close();db=null;warning='世界进度仅在本页保留，请导出备份'
 }
 head.data={...head.data,purse:fairPurse(head.data.purse)}
 return {
   get data(){return head.data},get revision(){return head.revision},
   refreshClimate(){
     const purse=fairPurse(head.data.purse)
     if(purse!==head.data.purse)head.data={...head.data,purse}
   },
   get canUndo(){return !!head.prior},warning,
   async commit(event,expected=head.revision){
     if(busy||expected!==head.revision)return false
     const data=event.type==='undo'?head.prior:change(head.data,event)
     if(!data||data===head.data)return false
     const next={data,revision:head.revision+1,prior:event.type==='undo'?null:head.data}
     busy=true
     try{
       if(db)await transact(db,next)
       head=next
       return true
     }finally{busy=false}
   }
 }
}
const encode=blob=>new Promise((resolve,reject)=>{
 const f=new FileReader()
 f.onload=()=>resolve(f.result.split(',')[1])
 f.onerror=()=>reject(Error('素材读取失败'))
 f.readAsDataURL(blob)
})
// Optional portable records never enter the world ledger or its undo snapshots.
function portable(w){
 const result={}
 if(w.memory!==undefined){
   result.memory=checkMemory(w.memory)
   if(!result.memory)throw Error('游记或记忆卡格式错误，已保留原存档。')
 }
 if(w.soundscape!==undefined)result.soundscape=cleanMix(w.soundscape,true)
 if(w.fairSky!=null){
   const s=cleanFairSky(w.fairSky)
   if(s.mode!==w.fairSky.mode||s.season!==w.fairSky.season)invalid()
   result.fairSky=s
 }
 return result
}
export async function packWorld(data,extras={}){
 const w=Object.assign(checkWorld(data),portable(extras))
 for(const item of w.items){
   const files=[]
   for(const {path,blob} of item.asset.files)files.push({path,base64:await encode(blob)})
   item.asset={kind:item.asset.kind,files}
 }
 return JSON.stringify(w)
}
export async function unpackWorld(file,readAsset,extras){
 if(!file||file.size>68*1024*1024)invalid()
 let w
 try{w=JSON.parse(await file.text())}catch{invalid()}
 if(w?.schema!==1||w.world!=='moon-bay'||!Array.isArray(w.items)||w.items.length>12)invalid()
 for(const i of w.items){
   const a=i?.asset
   if(!Array.isArray(a?.files)||a.files.length>128)invalid()
   const files=a.files.map(f=>{
     if(typeof f?.base64!=='string')invalid()
     let bytes
     try{bytes=Uint8Array.from(atob(f.base64),c=>c.charCodeAt(0))}catch{invalid()}
     return {path:f.path,blob:new Blob([bytes])}
   })
   i.asset=await readAsset(files,a.kind)
 }
 const clean=checkWorld(w)
 if(extras)Object.assign(extras,portable(w))
 return clean
}
