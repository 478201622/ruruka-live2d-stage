import {kits} from './water3d-guns.js'

const drop='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 2C9 7 4.6 11.5 4.6 15A7.4 7.4 0 0 0 19.4 15C19.4 11.5 15 7 12 2Z"/><path d="M8 14q-.4 3.8 4 5"/></svg>'
export function sprayControls(env,dock,allowed){
 const {canvas,sky}=env,{water}=sky
 const button=document.createElement('button')
 button.dataset.city='water';button.setAttribute('title','拿出或收起水枪 [U]')
 dock.firstChild.append(button)
 dock.insertAdjacentHTML('beforeend',
  '<div id="waterStrip" hidden><div><button data-city="switch" title="换一款水枪 [Z]"><strong></strong><kbd>Z</kbd></button>'+
  '<button data-city="fire" title="按住向准星喷水 [K]">喷水 <kbd>K</kbd></button></div>'+
  '<div><button data-city="use"><strong></strong><kbd>O</kbd></button><button data-city="extras">换配件</button></div>'+
  '<small>按住右键瞄准喷水 · 左键照常互动</small></div><i id="waterAim" hidden></i>')
 const strip=dock.querySelector('#waterStrip'),reticle=dock.querySelector('#waterAim')
 const switcher=strip.querySelector('strong'),trigger=strip.querySelector('[data-city=fire]')
 const tool=strip.querySelector('[data-city=use] strong'),message=strip.querySelector('small')
 let pointing=null,used=null,active=null
 function update(){
   const on=water.active
   if(active!==on){
     active=on
     button.innerHTML=drop+(on?'收水枪':'水枪')+' <kbd>U</kbd>'
     button.setAttribute('aria-pressed',String(on))
   }
   reticle.hidden=strip.hidden=!on
   if(!on)return
   const kit=kits[water.kit]
   if(switcher.textContent!==kit.name){
     switcher.textContent=kit.name
     dock.style.setProperty('--aqua',kit.color)
   }
   const [u,v]=water.position
   reticle.style.left=u*100+'vw';reticle.style.top=v*100+'vh'
   reticle.classList.toggle('pumping',water.held)
   if(tool.textContent!==water.gear.tool.name)tool.textContent=water.gear.tool.name
   const reply=water.response
   const line=water.gear.tip||(reply?'水花回应 · '+(reply.act||reply.name):'按住右键瞄准喷水 · 左键照常互动')
   if(message.textContent!==line)message.textContent=line
 }
 function run(cmd,n){
   if(cmd==='water')water.active?water.stow():water.equip(water.kit)
   if(cmd==='switch')water.equip((water.kit+1)%kits.length)
   if(cmd==='use')water.useTool()
   if(cmd==='tool'){
     env.close()
     water.gear.select(n)
     if(!water.active)water.equip(water.kit)
   }
   if(cmd==='kit'){
     env.close()
     if(water.active&&water.kit===Number(n))water.stow()
     else water.equip(Number(n))
   }
   update()
 }
 const cursor=e=>[e.clientX/innerWidth,e.clientY/innerHeight]
 function end(e){
   if(e.pointerId!==pointing)return
   water.release(false)
   pointing=null
 }
 function reset(){
   pointing=null;used=null;water.release()
 }
 function begin(e){
   if(!allowed()||!water.active||pointing!==null)return
   const scene=e.currentTarget===canvas
   if(e.button!==(scene?2:0))return
   e.preventDefault()
   pointing=e.pointerId
   e.currentTarget.setPointerCapture(pointing)
   water.trigger(scene?cursor(e):null)
 }
 for(const node of [trigger,canvas]){
   node.addEventListener('pointerdown',begin)
   node.addEventListener('pointerup',end)
   node.addEventListener('pointercancel',reset)
   node.addEventListener('lostpointercapture',end)
 }
 trigger.addEventListener('click',e=>{
   if(!e.detail&&allowed()&&water.active){water.trigger();water.release(false)}
 })
 canvas.addEventListener('pointermove',e=>{
   if(pointing===e.pointerId)water.move(cursor(e))
 })
 canvas.addEventListener('contextmenu',e=>{if(allowed()&&water.active)e.preventDefault()})
 addEventListener('blur',reset)
 document.addEventListener('visibilitychange',reset)
 addEventListener('keydown',e=>{
   if(!allowed()||e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.target.closest('input,textarea,select,[contenteditable]'))return
   const k=e.key.toLowerCase()
   if(k==='t'&&water.active){
     e.stopImmediatePropagation();e.preventDefault()
     if(!e.repeat)water.stow()
     return
   }
   if(k==='escape'||k==='b'||k==='g'||k==='p'||k==='j')reset()
   if(k!=='u'&&(!water.active||!['k','z','o'].includes(k)))return
   e.stopImmediatePropagation();e.preventDefault()
   if(e.repeat)return
   if(k==='k'){used=k;water.trigger()}
   else run(k==='u'?'water':k==='o'?'use':'switch')
 },true)
 addEventListener('keyup',e=>{
   if(used===e.key.toLowerCase()){used=null;water.release(false)}
 })
 env.stage.addEventListener('click',e=>{
   if(e.target.closest('#outfitPanel [data-prop],#outfitPanel [data-hold]'))water.stow()
 },true)
 return {run,update,reset}
}
