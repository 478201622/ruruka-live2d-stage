import {connect,button} from './links.js'
import {returnSpots,home,look,route} from './pass.js'
import {songs} from './songbook.js'
import {meal} from './tray.js'
import {roomSeal} from '../tarot-art.js'

const params=new URLSearchParams(location.search)
const mode=document.body.dataset.fairMode
const emblems={splash:['street','.festival h1'],water3d:['sakura','#walk .brand'],chimes:['chimes','.brand'],treats:['treats','.brand']}
if(Object.hasOwn(emblems,mode)){
 const [id,selector]=emblems[mode]
 const stamp=document.createElement('img')
 stamp.alt='';stamp.className='roomStamp'
 stamp.src=roomSeal(id)
 document.querySelector(selector)?.prepend(stamp)
}
if(params.get('fair')==='1' && Object.hasOwn(returnSpots,mode)){
 if(returnSpots[mode]!=='tea'){
   // The main stage already carries these styles. Standalone games load them on return trips.
   const style=document.createElement('link')
   style.rel='stylesheet'
   style.href=new URL('./links.css',import.meta.url).href
   document.head.append(style)
   connect([mode])
 }
 const site=params.get('via')===returnSpots[mode]?returnSpots[mode]:null
 function actions(where,mini=false){
   const tray=document.createElement('nav')
   tray.setAttribute('aria-label','夜游会')
   tray.className='fairActions'
   if(site)tray.append(button(mode,site,mini))
   tray.append(button(mode,null,mini))
   document.querySelector(where)?.append(tray)
 }
 if(mode==='splash'){
   actions('#hud .utility',true)
   actions('#story .festival',true)
   actions('#modal .sheet')
 }else if(returnSpots[mode]==='tea'){
   const back=document.querySelector('[data-fair-return]')
   const lobby=document.querySelector('[data-fair-home]')
   const url=new URL(home)
   url.searchParams.set('from',mode)
   url.searchParams.set('form',look())
   lobby.onclick=()=>location.assign(url)
   back.onclick=()=>location.assign(route('walk',look(),'tea'))
   const label=()=>{
     if(mode==='treats')back.textContent=meal().last?'回茶室看点心':'去风月间'
     else back.textContent=songs().length?'去风月间听铃':'去风月间'
   }
   label()
   if(mode==='treats')window.addEventListener('moon:treats',label)
   else window.addEventListener('moon:table',({detail})=>{
     const b=songs().find(s=>s.id===detail?.id)
     if(!b||b.notes.join()!==detail.notes?.join())return
     label()
     document.getElementById('overline').textContent=b.title+'　·　窗边风铃 '+songs().length+' / 3'
   })
 }else{
   actions('#walk',true)
   actions('#overlay .panel')
 }
}
