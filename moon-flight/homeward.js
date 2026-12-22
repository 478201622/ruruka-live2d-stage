// 一盏归灯. A checkpoint is written only for a completed action. No timers,
// camera state, unfinished notes or preview objects belong to the save.
export const blankTrip=()=>({v:1,trail:[],album:[]})
export const places=['glow','river','chime','tea','finish']
export const endings=['门前一列星','小鲸送晚舟','两盏长明','并肩过月河']
export const replyPattern=j=>j.trail[1]?.choice?[2,1,0]:[0,1,2]
export const ending=j=>j.trail.length>=4?j.trail[1].choice*2+j.trail[3].choice:null
export const tripActive=j=>j.trail.length>0&&j.trail.length<5
export function goal({journey:j,tea}){
 if(j.trail.length===3){
   if(tea.branch==='none')return 'sakura'
   if(tea.branch==='carried')return 'north'
 }
 return places[j.trail.length]||'done'
}
const binary=n=>n===0||n===1
const time=n=>Number.isSafeInteger(n)&&n>=0&&n<=8640000000000000
function invalid(){throw Error('归灯游记不完整，已保留当前进度')}
export function checkTrip(value,tea){
 if(value===undefined)return blankTrip()
 if(value?.v!==1||!Array.isArray(value.trail)||value.trail.length>5||
   !Array.isArray(value.album)||value.album.length>4)invalid()
 if((value.trail.length>3||value.album.length)&&tea.branch!=='delivered')invalid()
 const keys=new Set()
 const album=value.album.map(entry=>{
   if(!entry||!Number.isSafeInteger(entry.key)||!endings[entry.key]||keys.has(entry.key)||
     !Number.isSafeInteger(entry.count)||entry.count<1||!time(entry.at))invalid()
   const {key,count,at}=entry
   keys.add(key)
   return {key,count,at}
 })
 const trail=[]
 for(const entry of value.trail){
   if(!entry||entry.site!==places[trail.length]||!time(entry.at))invalid()
   const {site,choice,at}=entry
   if(site==='finish'){
     if(choice!==ending({trail})||!album.some(a=>a.key===choice&&a.at===at))invalid()
   }else if(!binary(choice)||site==='chime'&&choice!==trail[1].choice)invalid()
   trail.push({site,choice,at})
 }
 return {v:1,trail,album}
}
export function stepTrip(w,event){
 const {journey:j}=w,{site,notes}=event
 const target=goal(w)
 if(site==='again')return target==='done'?{...w,journey:{...j,trail:[]}}:w
 if(site!==target||!places.includes(site))return w
 let choice=event.choice,album=j.album
 const at=Date.now()
 if(site==='chime'){
   const score=replyPattern(j)
   if(!Array.isArray(notes)||notes.length!==score.length||score.some((v,k)=>notes[k]!==v))return w
   choice=j.trail[1].choice
 }else if(site==='finish'){
   choice=ending(j)
   const last=album.find(a=>a.key===choice)
   const count=Math.min(Number.MAX_SAFE_INTEGER,(last?.count||0)+1)
   album=[...album.filter(a=>a.key!==choice),{key:choice,count,at}]
 }else if(!binary(choice))return w
 return {...w,journey:{v:1,trail:[...j.trail,{site,choice,at}],album}}
}
