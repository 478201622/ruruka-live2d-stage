// All three methods share one lock. The world point is sampled at release.
// Quick taps keep the original cinematic. Neither steering nor the water
// controls are owned by the sight.
import {skillFor} from './arcana.js'

export function spellControls(env,dock,button,visible,fire){
 const {sky,canvas}=env
 const sight=document.createElement('div')
 sight.id='spellSight';sight.hidden=true
 sight.innerHTML='<svg viewBox="-32 -32 64 64" fill="none" stroke="currentColor" aria-hidden="true">'+
   '<circle r="20" stroke-width="1.3" stroke-dasharray="23.42 8" transform="rotate(11.5)"/>'+
   '<circle r="15" opacity=".7" stroke-dasharray="2 2.71"/>'+
   '<path d="M0 -30 3 -24 0 -17 -3 -24Z M30 0 24 3 17 0 24 -3Z M0 30 3 24 0 17 -3 24Z M-30 0 -24 3 -17 0 -24 -3Z"/>'+
   '<path fill="currentColor" d="M0 -9 2 -2 9 0 2 2 0 9 -2 2 -9 0 -2 -2Z"/></svg><span></span>'
 dock.append(sight)
 const label=sight.lastChild
 let hold=null,cursor=[.5,.5],ignoreClick=false
 const ready=()=>visible()&&!sky.water.active&&!sky.rod.active&&!sky.wardrobe.pending&&!!skillFor(sky.wardrobe)
 const pointer=e=>[e.clientX/innerWidth,e.clientY/innerHeight].map(x=>Math.max(.001,Math.min(.999,x)))
 const valid=()=>ready()&&hold.form===sky.wardrobe.id&&hold.grip===sky.wardrobe.grip&&hold.prop===sky.wardrobe.accessory
 function reset(){
   const old=hold
   hold=null;sight.hidden=true
   canvas.classList.remove('spellAiming')
   if(old?.node?.hasPointerCapture(old.id))old.node.releasePointerCapture(old.id)
 }
 function update(){
   const active=sky.rod.active
   if(hold&&!valid()){reset();return}
   if(hold&&performance.now()-hold.start>=210)hold.aim=true
   const locked=!hold&&active?.target&&active.time<(active.id==='rain'?2.16:2.42)
   if(!hold?.aim&&!locked){sight.hidden=true;return}
   const hit=sky.spellTarget(cursor,locked?active.target:env.aimTrip?.(null,cursor))
   if(!hit){sight.hidden=true;return}
   const {x,y,range}=hit
   sight.hidden=false
   sight.classList.toggle('locked',!!locked)
   sight.style.left=x+'px';sight.style.top=y+'px'
   label.style.left=Math.max(108-x,Math.min(innerWidth-108-x,0))+'px'
   label.style.top=(y>innerHeight-77?-58:32)+'px'
   const meters=range.toFixed(1)+' m'
   const msg=locked?'已锁定　'+meters:meters+'　松开施放 · Esc 取消'
   if(label.textContent!==msg)label.textContent=msg
   if(hold)canvas.classList.add('spellAiming')
 }
 function begin(e){
   const node=e?.currentTarget,scene=node===canvas
   if(node===button)ignoreClick=false
   if(hold||!ready()||e&&e.button!==(scene?2:0))return
   if(e){
     if(scene)cursor=pointer(e)
     else{ignoreClick=true;cursor=[.5,.5]}
     node.setPointerCapture(e.pointerId)
     e.preventDefault()
   }
   env.sound.unlock()
   hold={node,id:e?.pointerId,start:performance.now(),aim:scene,form:sky.wardrobe.id,grip:sky.wardrobe.grip,prop:sky.wardrobe.accessory}
   update()
 }
 function finish(e){
   if(!hold||hold.id!==e?.pointerId)return
   if(!valid())return reset()
   const aim=hold.aim||performance.now()-hold.start>=210
   if(e&&aim&&(hold.node===canvas||!button.contains(document.elementFromPoint(e.clientX,e.clientY))))cursor=pointer(e)
   const hit=aim&&sky.spellTarget(cursor,env.aimTrip?.(null,cursor))
   reset()
   if(!aim||hit)fire(hit?.p)
   update()
 }
 for(const node of [canvas,button]){
   node.addEventListener('pointerdown',begin)
   node.addEventListener('pointerup',finish)
   for(const event of ['pointercancel','lostpointercapture'])node.addEventListener(event,e=>{
     if(hold?.id===e.pointerId)reset()
   })
 }
 // Browsers may still dispatch click after pointerup on a captured button.
 button.addEventListener('click',e=>{
   if(ignoreClick&&e.detail){e.preventDefault();e.stopPropagation();button.blur()}
   ignoreClick=false
 })
 canvas.addEventListener('contextmenu',e=>{
   if(visible()&&!sky.water.active&&!!skillFor(sky.wardrobe))e.preventDefault()
 })
 addEventListener('pointermove',e=>{
   if(hold?.node&&hold.id!==e.pointerId)return
   if(e.target===canvas||hold&&(!hold.node||hold.node===canvas||!button.contains(document.elementFromPoint(e.clientX,e.clientY)))){
     cursor=pointer(e)
     if(hold?.node===button)hold.aim=true
     if(hold)update()
   }
 })
 addEventListener('keydown',e=>{
   if(!hold)return
   if(e.key==='Escape'){
     e.preventDefault();e.stopImmediatePropagation();reset()
   }else if(['p','b','g','n','j','y','t','u','i','l'].includes(e.key.toLowerCase()))reset()
 },true)
 addEventListener('keyup',e=>{if(e.key.toLowerCase()==='k')finish()},true)
 addEventListener('blur',reset)
 document.addEventListener('visibilitychange',reset)
 return {begin,update,reset}
}
