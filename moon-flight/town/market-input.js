import {project} from '../sky.js'
import {marketHit} from '../stalls/registry.js'

// Use the same projection as the renderer, including the short camera ease.
// A food has its own pick area; a cabinet click is only a shortcut to a roll.
export function locateSamples(m){
 const view=m.sky.view,snack=m.key==='snack'
 m.hot=m.samples.flatMap(({p,r,id})=>{
   const q=project(view,p)
   if(!q)return []
   return [{...q,id,r:r*innerHeight/(2*q.d*view.invl[1])}]
 })
 const target=m.hot.find(s=>!snack||s.id===m.snacks.id),ring=m.touch
 ring.hidden=!target||m.phase!=='ready'||!!m.slide
 if(ring.hidden)return
 const d=Math.round(Math.min(128,Math.max(42,target.r*(snack?2.12:1.64))))
 const style=`width:${d}px;height:${d}px;left:${Math.round(target.x)}px;top:${Math.round(target.y)}px`
 if(ring.getAttribute('style')!==style)ring.setAttribute('style',style)
}
function pick(m,e){
 const {clientX:x,clientY:y}=e
 if(m.key!=='snack')return marketHit(m.site,m.sky.view,x/innerWidth,y/innerHeight)?m.key:''
 const nearest=m.hot?.map(({id,x:u,y:v,r})=>({id,d:Math.hypot((u-x)/r,(v-y)/(r*1.42))})).sort((a,b)=>a.d-b.d)[0]
 return nearest?.d<1.18?nearest.id:''
}
export function bindMarket(m){
 const {canvas,root}=m.env
 root.addEventListener('click',e=>{
   const b=e.target.closest('button[data-lot]')
   if(!b||b.disabled)return
   b.blur();e.stopPropagation()
   m.command(b.dataset.lot)
 })
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','contextmenu','wheel']){
   canvas.addEventListener(type,e=>{
     if(!m.active)return
     e.preventDefault();e.stopImmediatePropagation()
     if(type==='pointercancel'){m.pointer=null;return}
     if(m.phase!=='ready'||performance.now()<m.allowAt||m.tea.busy)return
     const id=pick(m,e)
     if(type==='pointermove'){
       m.env.stage.toggleAttribute('data-picking',!!id)
       return
     }
     if(type==='pointerdown'&&e.button===0&&id){
       m.pointer={id,pointerId:e.pointerId}
       canvas.setPointerCapture(e.pointerId)
     }
     if(type==='pointerup'&&m.pointer?.pointerId===e.pointerId){
       const match=m.pointer.id===id
       m.pointer=null
       if(!match)return
       if(m.key==='snack')m.snacks.command('pick:'+id)
       else m.defaultAction()
     }
   },{capture:true,passive:false})
 }
 addEventListener('keydown',e=>{
   const k=e.key.toLowerCase()
   if(!m.active||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||k==='r'&&e.shiftKey||k==='tab'||k==='f2')return
   if(e.target.closest('button')&&[' ','enter'].includes(k)&&!e.repeat)return
   e.preventDefault();e.stopImmediatePropagation()
   if(e.repeat)return
   if(['escape','w','a','s','d'].includes(k))m.leave()
   else if(k==='i'&&!m.tea.busy){
     m.leave()
     m.tea.run('bag/prizes')
   }else if(k==='e')m.defaultAction()
 },true)
}
