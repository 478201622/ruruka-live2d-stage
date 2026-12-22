import {stages,loadStory} from '../splash-stages.js'
import {journal} from '../water3d-save.js'
import {stages as bay} from '../water3d-stages.js'
import {ledger, ribbons, summarize} from './ledger.js'
import {showAt} from './performances.js'

const diary=ledger()
const pageBase=new URL('../',import.meta.url)
const urlFor=path=>new URL(path,pageBase)
const slots=['表参道','海上鸟居','海上舞殿','和伞参道','花灯街','太鼓桥','霞樱汀','月读川床']
const spots=['glow','gate','fireworks','parasol','wish','chime','sakura','river']
const courses=['海上鸟居','樱汀川床','花灯街']
const leaf=['第一盏灯','月下留影','樱色花火']
export const lampNames=['心愿灯','飞星灯','花火灯','锦鲤灯','水月灯']
export const modeNames=['八景漫步','自由飞行','夜游纪念册','花灯街水战','霞樱汀水战','一弹三响','留一口给你','月下巡演']
export const pages=['?walk=1','?flight=1','?night=1','splash.html?mode=chapter','bay/','chimes.html','treats.html','?walk=1&show=drum']
export const activities=[...ribbons,'chimes','treats','revel']
export const returnSpots={splash:'wish',water3d:'sakura',chimes:'tea',treats:'tea'}
const formKey='moon.fair.look.v1'
const params=new URLSearchParams(globalThis.location?.search||'')
export const home=urlFor('fair.html')
const bySlot=(mode,id,title,stars=1)=>({mode,id:String(id),title,stars})
function read(key){
 try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
export function look(){
 const requested=globalThis.document?.body?.dataset.outfit||params.get('form')||read(formKey)
 return ['white','shadow','daily'].includes(requested)?requested:'white'
}
export function wear(value){
 try{localStorage.setItem(formKey,JSON.stringify(value));return true}catch{return false}
}
export function route(mode,form=look(),origin=null){
 const i=activities.indexOf(mode)
 if(i<0)return home.href
 const u=urlFor(pages[i])
 u.searchParams.set('fair','1')
 u.searchParams.set('form',form)
 if(origin)u.searchParams.set('via',origin)
 if(mode==='revel'&&showAt(origin))u.searchParams.set('show',showAt(origin).id)
 return u.href
}
export function summaries(){return summarize(diary.current)}
export function highTides(){
 const story=loadStory(JSON.stringify(read('moon.splash.v1')))
 return stages.filter(s=>story.tides[s.id]).length
}
export function lamps(){return ribbons.map(mode=>diary.current.marks.some(row=>row.mode===mode))}
export const persistent=()=>diary.saved
export function restore(){
 const stroll=read('moon.stroll.v1'),flight=read('moon.flight.v1')
 const events=[]
 for(const [i,key] of spots.entries()){
   if(Number.isSafeInteger(stroll?.[key]?.count)&&stroll[key].count>0)
     events.push(bySlot('walk',key,slots[i]))
 }
 if(flight?.rules==='stops-v1')for(const [i,name] of courses.entries()){
   const record=flight.records?.[i]
   if(record?.best>0&&record?.actions?.length)
     events.push(bySlot('flight',i,name,record.stars))
 }
 const story=loadStory(JSON.stringify(read('moon.splash.v1')))
 for(const s of stages)if(story.best[s.id])
   events.push(bySlot('splash',s.id,s.name,story.best[s.id]))
 const battle=journal(key=>localStorage.getItem(key),()=>{},()=>{})
 for(const s of bay)if(battle.stars(s.id))
   events.push(bySlot('water3d',s.id,s.title,battle.stars(s.id)))
 diary.collect(events)
 return summaries()
}
export function photoMarks(pictures){
 const events=[]
 for(const entry of pictures){
   const i=spots.indexOf(entry.spot)
   if(i>=0&&i<3&&entry.series==='moon.postcards.v1'&&!entry.temporary&&entry.photo&&entry.thumb)
     events.push(bySlot('night',entry.spot,leaf[i]))
 }
 diary.collect(events)
 return summaries()
}
export function earn(mode,id,title,stars=1){
 const slot=ribbons.indexOf(mode)
 if(slot<0)return false
 const old=lamps()
 if(!diary.collect([bySlot(mode,id,title,stars)]))return false
 if(!old[slot]&&lamps()[slot]){
   globalThis.dispatchEvent?.(new CustomEvent('moon:lit',{detail:{mode,name:lampNames[slot],count:lamps().filter(Boolean).length}}))
 }
 return true
}
if(typeof window!=='undefined')window.addEventListener('storage',()=>diary.refresh())
