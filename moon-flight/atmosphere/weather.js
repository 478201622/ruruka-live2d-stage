import {bySeason} from './seasons.js'
// A shared 25-minute sky. Looking out of the window never mutates a save.
// Only a visit to the bell or a saved memory registers an observation.
export const skies=[
 ['clear','晴夜星湾',48,'灯在水面连成一条路。'],
 ['fox_rain','狐狸嫁女 · 太阳雨',16,'去表参道，留意细雨里的提灯队伍。'],
 ['tears','蓝眼泪退潮',14,'海上鸟居东岸退潮了。去浅滩拾星砂，找发光的水母。'],
 ['aurora','极光之夜',12,'飞到舞殿上空，等天际的鲸影。'],
 ['lantern_rain','孔明灯雨',10,'去太鼓桥顶，看天灯慢慢盘成长龙。']
].map(([id,name,weight,desc])=>({id,name,weight,desc}))
export const bySky=Object.fromEntries(skies.map(s=>[s.id,s]))
export const interval=25*60*1000,lockDuration=30*60*1000
const known=id=>typeof id==='string'&&Object.hasOwn(bySky,id)
export const freshWeather=()=>({seen:[],lock:'',until:0})
export function checkWeather(w){
 if(w===undefined)return freshWeather()
 if(!w||!Array.isArray(w.seen)||w.seen.length>skies.length||new Set(w.seen).size!==w.seen.length||
   w.seen.some(k=>!known(k))||!Number.isSafeInteger(w.until)||w.until<0||
   (w.until?!w.seen.includes(w.lock):w.lock!==''))throw Error('天象记录不完整，已保留当前存档')
 return {seen:w.seen.slice(),lock:w.lock,until:w.until}
}
export function naturalSky(at){
 // Permuting each block of 100 slots keeps the weights exact. A local
 // clock tick is common to neighbouring tabs, including an offline launch.
 const slice=Math.floor(at/interval)
 const block=Math.floor(slice/100)
 const t=((slice*37+block*13)%100+100)%100
 let threshold=0
 return skies.find(s=>(threshold+=s.weight)>t).id
}
// A missing key preserves the remaining time on old wishes and on the free
// tide at the eastern pier. Explicit "auto" opts back into the shared clock.
export const fairSkyKey='moon.fair.sky.v1'
export function cleanFairSky(value){
 const mode=known(value?.mode)?value.mode:'auto'
 const season=typeof value?.season==='string'&&Object.hasOwn(bySeason,value.season)?value.season:null
 return {mode,season}
}
let temporary
export function readFairSky(){
 if(temporary!==undefined)return temporary
 try{
   const raw=localStorage.getItem(fairSkyKey)
   if(raw===null)return null
   try{return cleanFairSky(JSON.parse(raw))}catch{return cleanFairSky(null)}
 }catch{return null}
}
export function saveFairSky(value){
 const next=value==null?null:cleanFairSky(value)
 try{
   if(next)localStorage.setItem(fairSkyKey,JSON.stringify(next))
   else localStorage.removeItem(fairSkyKey)
   temporary=undefined
   return true
 }catch{temporary=next;return false}
}
export function weatherAt(w,at=Date.now(),fairSky=readFairSky()){
 if(fairSky)return known(fairSky.mode)?fairSky.mode:naturalSky(at)
 return w.lock&&w.until>at?w.lock:naturalSky(at)
}
export function nextWeather(w,at,fairSky=readFairSky()){
 if(known(fairSky?.mode))return null
 return !fairSky&&w.lock&&w.until>at?w.until:(Math.floor(at/interval)+1)*interval
}
// Apply an explicit choice before any stall or camera initializes. No ledger
// transaction, no undo step, no field-guide credit until an interaction.
export function fairPurse(p,choice=readFairSky()){
 if(!choice)return p
 const {season}=cleanFairSky(choice)
 const weather=p.weather.lock?{...p.weather,lock:'',until:0}:p.weather
 if(weather===p.weather&&(!season||season===p.season))return p
 return {...p,weather,season:season||p.season}
}
export function observeWeather(p,id){
 if(!known(id)||p.weather.seen.includes(id))return p
 return {...p,weather:{...p.weather,seen:[...p.weather.seen,id]}}
}
export function wishWeather(p,{id,at,until,observed}){
 const w=p.weather
 if(!Number.isSafeInteger(at)||at<=0||at>Number.MAX_SAFE_INTEGER-lockDuration||until!==w.until)return p
 if(id==='release')return !w.lock?p:{...p,weather:{...w,lock:'',until:0}}
 return id==='observe'?observeWeather(p,observed||weatherAt(w,at)):p
}
