import {home, earn, restore, lamps, route, returnSpots, look, persistent} from './pass.js'
import {setLights} from './pier.js'
import {prepareTable} from './teabells.js'

const icons={
 home:'M2 11 12 3l10 8M5 10v10h5v-6h4v6h5V10',
 return:'M10 6 4 12l6 6M4 12h11q5 0 5 6'
}
export function button(mode,site,mini=false){
 const item=document.createElement('a')
 const url=new URL(home)
 url.searchParams.set('from',mode)
 url.searchParams.set('form',look())
 item.className='fairHome'+(mini?' fairMini':'')
 item.href=site?route('walk',look(),site):url.href
 item.title=site?(site==='tea'?'回风月间':site==='wish'?'回花灯街':'回霞樱汀'):'回夜游会'
 item.setAttribute('aria-label',item.title)
 item.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[site?'return':'home']+'"/></svg>'
 const name=document.createElement('span')
 name.textContent=item.title
 item.append(name)
 // No spacebar shot or Enter on the flight deck underneath a focused link.
 item.addEventListener('keydown',e=>{if(e.key==='Enter')e.stopPropagation()})
 return item
}
export function connect(modes){
 const style=document.createElement('link')
 style.rel='stylesheet'
 style.href=new URL('./links.css',import.meta.url).href
 document.head.append(style)
 const ribbon=document.createElement('div')
 ribbon.id='fairRibbon'
 ribbon.setAttribute('role','status')
 document.body.append(ribbon)
 let timer
 const update=()=>setLights(lamps())
 restore();update()
 window.addEventListener('storage',update)
 window.addEventListener('moon:clear',({detail:d})=>{
   if(!d||!modes.includes(d.mode)||!['string','number'].includes(typeof d.id))return
   earn(d.mode,d.id,d.title,d.stars)
   update()
 })
 window.addEventListener('moon:lit',({detail:{name,count}})=>{
   ribbon.textContent=name+'已点亮　'+count+' / '+lamps().length+(persistent()?'　·　表参道':'　·　本页暂存')
   ribbon.classList.add('lit')
   clearTimeout(timer)
   timer=setTimeout(()=>ribbon.classList.remove('lit'),2900)
 })
}

export async function prepare(night){
 const {forms}=await import('./forms.js')
 const skin=look()
 document.body.dataset.outfit=Object.hasOwn(forms,skin)?skin:'white'
 document.body.dataset.pilot=forms[document.body.dataset.outfit]
 connect(night?['night']:['walk','flight'])
 const walk=route('walk')
 if(night){
   document.body.dataset.afterAlbum=walk
   return
 }
 await prepareVisits()
}

export async function prepareVisits(){
 prepareTable()
 const {setSceneVisitModes}=await import('../scene-visits.js')
 window.addEventListener('moon:visit',({detail})=>{
   if(detail && Object.hasOwn(returnSpots,detail.mode)){
     const site=returnSpots[detail.mode]
     if((site==='sakura'?'garden':site)===detail.site)location.assign(route(detail.mode,look(),site))
   }
 })
 setSceneVisitModes([...Object.keys(returnSpots),'revel'])
}

export function mount(night){
 if(night){
   document.querySelector('.nightActions').append(button('night',null,true))
   document.querySelector('#keepsakes .take').append(button('night'))
   return
 }
 document.querySelector('#hud .utility').append(button('challenge',null,true))
 document.querySelector('#airTools')?.append(button('flight',null,true))
 for(const panel of document.querySelectorAll('.nearRight'))panel.append(button('walk',null,true))
 const sheet=document.querySelector('#sheet')
 const result=()=>{
   if(sheet.parentElement.dataset.page==='result'&&!sheet.querySelector('.fairHome'))
     sheet.querySelector('.sheetHeading')?.append(button('challenge'))
 }
 new MutationObserver(result).observe(sheet,{childList:true})
 result()
}
