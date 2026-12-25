import {WIDTH,HEIGHT,active,advance,aim,aligned,belowNet,cancelInput,createScoop,dip,key,lift,names,
 pause,retry,secondsLeft,sinceEvent,submerged,target,tooFast} from './scoop.js'
import {paint} from './paint.js'
import {fishRoutes} from '../town/pond-view.js'

const panel=`
 <div class="scoop-title">
  <div class="scoop-name"><span>星願<br>夜市</span><strong lang="ja">金魚すくい・蛍鱗庵</strong></div>
  <svg class="scoop-ornament" width="110" height="26" viewBox="0 0 110 26" fill="currentColor" aria-hidden="true">
   <path d="M0 13L30 12L40 13L30 14ZM110 13L80 12L70 13L80 14Z"/>
   <path d="M57 3a10 10 0 1 0 8 13A10 10 0 0 1 57 3ZM61 4l1.1 4L66 9l-3.9 1L61 14l-1-4-4-1 4-1Z"/>
   <circle cx="42" cy="13" r="1.2"/><circle cx="68" cy="13" r="1.2"/>
  </svg>
  <div class="scoop-readout">
  <div class="scoop-paper">
   <div>纸网 <b data-scoop="paper"></b></div>
   <span><i></i></span>
  </div>
  <div class="scoop-clock">
   <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="12" cy="13" r="9"/><path d="M12 6v7l4 3M10 1h4M12 1v3"/></svg>
   <b data-scoop="time"></b>秒
  </div>
  <button data-scoop="cancel" type="button">离开</button>
  </div>
 </div>
 <canvas data-scoop="basin" tabindex="0" role="application" aria-label="捞金鱼。鼠标或方向键移网，按住左键或空格下网，网圈变金松开。蓝色虚线表示鱼太深。"></canvas>
 <div class="scoop-foot">
  <div class="scoop-copy" role="status" aria-atomic="true">
   <strong data-scoop="message"></strong><span data-scoop="hint"></span>
  </div>
  <div class="scoop-keys"><span><kbd>鼠标 / 方向键</kbd>移网</span><span><kbd>左键 / 空格</kbd>下网</span></div>
  <div data-scoop="routes" hidden></div>
  <button data-scoop="retry" type="button" hidden>再试一次</button>
  <button data-scoop="bag" type="button" hidden>装进鱼袋</button>
 </div>`

const dipTip='按住下网，沉到鱼下，网圈变金时松开'
const deepTip='蓝色虚线表示鱼太深，等它上浮变亮。'
function guide(s){
 if(s.paused)return ['已暂停','回到摊前后，重新按住下网。']
 if(s.phase==='caught')return s.caught==='mirror'
  ?['捞到了 · 镜月鱼','灯影与真鱼叠成了一尾月光。']
  :['捞到了 · '+names[s.caught],'先装进鱼袋，再选去处。']
 if(s.phase==='broken')return ['纸网破了，免费再试','移得太快、泡得太久，纸网容易破。']
 if(s.phase==='timeout')return ['时间到了，免费再试',dipTip+'。']
 const deep=belowNet(s)
 if(deep&&!target(s))return ['等'+names[deep.species]+'浮起',s.held===null?deepTip:'蓝色虚线还捞不到鱼，等网圈变金再松开。']
 if(s.held!==null){
  if(!submerged(s))return ['继续按住，等纸网沉到鱼下','网圈变金时松开。']
  if(tooFast(s))return ['慢一点，别惊动它','移得太快，纸网也容易破。']
  const f=target(s)
  if(f)return aligned(s,f)?['金影相叠，快松开！','鱼灯的倒影落在了网心。']:['网圈变金了，松开捞起'+names[f.species]+'！','鱼游到网圈里了。']
  return ['按住慢移，等鱼游进网心','网圈变金时松开，别让纸网泡太久。']
 }
 if(s.keys.size){
  const d=f=>Math.hypot(f.x-s.net.x,f.y-s.net.y)
  const f=s.fish.reduce((a,b)=>d(a)<d(b)?a:b)
  const dx=f.x-s.net.x,dy=f.y-s.net.y
  const dir=(Math.abs(dx)<15?'':dx<0?'左':'右')+(Math.abs(dy)<15?'':dy<0?'上':'下')
  return [names[f.species]+(d(f)<28?'就在网下':'在网圈'+dir+'方'),'按住空格下网，网圈变金时松开。']
 }
 if(s.feedback&&sinceEvent(s)<(s.feedback==='deep' ? .7 : 1.65)){
  const tip={deep:'这一网没够到鱼身',shallow:'再按久一点，等网沉下去',fast:'抬得太急了，先稳住纸网',miss:'它溜走了，试试迎着鱼头下网'}
  if(tip[s.feedback])return [tip[s.feedback],s.feedback==='deep'?deepTip:dipTip+'。']
 }
 if(s.phase==='ready')return [dipTip,deepTip]
 const near=s.fish.some(f=>aligned(s,f))
 if(near)return ['鱼灯的倒影与鱼重合了','试着把它们一起捞起来。']
 if(s.durability<.25)return ['纸网快破了，瞄准再下网',dipTip+'。']
 if(s.lamp.x>50&&s.lamp.x<650)
  return [dipTip,'鱼灯过来了，试试同时捞起倒影和真鱼。']
 return [dipTip,deepTip]
}

export function openScoop(host,{seed,season,onCatch,onCancel,overWater=false,purse,onDip,onCaught}){
 let state=createScoop(seed,season),frame=0,last=performance.now(),ended=0,pointer=null,disposed=false,locked=false
 const listeners=new AbortController()
 const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:listeners.signal})
 const root=document.createElement('section')
 root.className=overWater?'town-scoop scoop-water':'town-scoop'
 root.setAttribute('aria-label','金魚すくい・蛍鱗庵 · 捞金鱼')
 root.innerHTML=panel
 host.append(root)
 const get=name=>root.querySelector('[data-scoop="'+name+'"]')
 const canvas=get('basin'),ctx=canvas.getContext('2d')
 const scale=overWater?2:Math.min(2,Math.max(1.5,window.devicePixelRatio||1))
 canvas.width=Math.round(WIDTH*scale)
 canvas.height=Math.round(HEIGHT*scale)
 const timer=get('time'),paper=get('paper'),bar=root.querySelector('.scoop-paper i')
 const message=get('message'),hint=get('hint'),keys=root.querySelector('.scoop-keys')
 const bag=get('bag'),again=get('retry'),cancel=get('cancel'),routes=get('routes')
 let dipped=false
 function firstDip(){
  if(!dipped&&submerged(state)){dipped=true;onDip?.()}
 }
 function text(el,value){if(el.textContent!==value)el.textContent=value}
 function release(){
  const id=pointer
  pointer=null
  if(id!==null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
 }
 function render(){
  if(disposed)return
  const pct=Math.ceil(state.durability*100)+'%',seconds=secondsLeft(state)
  const [title,line]=guide(state)
  if(timer.textContent!==String(seconds)){
   text(timer,String(seconds))
   root.classList.toggle('scoop-hurry',seconds<=5)
  }
  text(message,title)
  text(hint,line)
  const net=!active(state)||state.paused?'':target(state)?'gold':belowNet(state)?'deep':line===deepTip?'learn':''
  if(root.dataset.net!==net)root.dataset.net=net
  if(paper.textContent!==pct){
   text(paper,pct)
   bar.style.width=pct
   root.classList.toggle('scoop-low',state.durability<.25)
  }
  if(state.phase!==root.dataset.phase){
   root.dataset.phase=state.phase
   keys.hidden=!active(state)
   bag.hidden=state.phase!=='caught'
   routes.hidden=bag.hidden
   if(!bag.hidden){
    routes.innerHTML=fishRoutes(state.caught,purse)
    onCaught?.(state.caught)
   }
   again.hidden=active(state)||!bag.hidden
   canvas.tabIndex=active(state)?0:-1
   if(!active(state)){
    ended=performance.now()
    release()
    ;(bag.hidden?again:bag).focus({preventScroll:true})
   }
  }
  paint(ctx,state,ended?Math.min(2,(performance.now()-ended)/1000):0,overWater)
 }
 function sync(){
  const now=performance.now()
  advance(state,(now-last)/1000)
  last=now
  firstDip()
 }
 function loop(){
  frame=0
  if(disposed||state.paused)return
  sync()
  render()
  if(!disposed&&(active(state)||last-ended<2000))frame=requestAnimationFrame(loop)
 }
 function stopInput(){
  release()
  cancelInput(state)
 }
 function paused(value){
  if(disposed||!active(state)||state.paused===value)return
  stopInput()
  pause(state,value)
  cancelAnimationFrame(frame)
  last=performance.now()
  if(value)render()
  else loop()
 }
 function locate(e){
  const r=canvas.getBoundingClientRect()
  const x=(e.clientX-r.left)*WIDTH/r.width,y=(e.clientY-r.top)*HEIGHT/r.height
  if(x<0||x>WIDTH||y<0||y>HEIGHT)return false
  aim(state,x,y,e.pointerId)
  return true
 }
 listen(canvas,'pointerdown',e=>{
  if(!active(state)||state.paused||!e.isPrimary||e.button!==0||state.held!==null)return
  e.preventDefault()
  sync()
  if(!active(state)||!locate(e))return
  canvas.focus({preventScroll:true})
  state.keys.clear()
  if(dip(state,e.pointerId)){
   pointer=e.pointerId
   canvas.setPointerCapture(pointer)
  }
 })
 listen(canvas,'pointermove',e=>{
  if(!e.isPrimary||state.keys.size||state.held==='key'||!active(state))return
  sync()
  locate(e)
 })
 listen(canvas,'pointerup',e=>{
  if(e.pointerId!==pointer||e.button!==0)return
  sync()
  if(locate(e))lift(state,e.pointerId)
  else cancelInput(state)
  release()
  render()
 })
 for(const type of ['lostpointercapture','pointercancel'])
  listen(canvas,type,e=>{if(e.pointerId===pointer)stopInput()})
 listen(canvas,'contextmenu',e=>e.preventDefault())
 for(const type of ['keydown','keyup'])listen(canvas,type,e=>{
  if(type==='keydown'&&(e.altKey||e.ctrlKey||e.metaKey))return
  sync()
  if(key(state,e.code,type==='keydown',e.repeat)){
   e.preventDefault()
   e.stopPropagation()
   if(type==='keyup')render()
  }
 })
 // Holding Space until the paper tears must never press a newly focused button.
 listen(root,'keydown',e=>{
  if(e.repeat&&e.code==='Space'&&e.target!==canvas)e.preventDefault()
 })
 listen(canvas,'blur',stopInput)
 listen(window,'blur',()=>paused(true))
 listen(window,'focus',()=>paused(document.hidden))
 listen(document,'visibilitychange',()=>paused(document.hidden||!document.hasFocus()))
 listen(again,'click',()=>{
  if(locked||active(state)||state.phase==='caught')return
  cancelAnimationFrame(frame)
  state=retry(state)
  last=performance.now()
  ended=0
  loop()
  canvas.focus({preventScroll:true})
 })
 listen(cancel,'click',()=>{
  if(locked)return
  locked=true
  stopInput()
  cancelAnimationFrame(frame)
  onCancel()
 })
 listen(bag,'click',async()=>{
  if(locked||state.phase!=='caught')return
  locked=bag.disabled=cancel.disabled=true
  let result
  try{result=await onCatch(state.caught)}catch{result=false}
  if(result===false&&!disposed){
   locked=bag.disabled=cancel.disabled=false
   bag.focus({preventScroll:true})
  }
 })
 loop()
 canvas.focus({preventScroll:true})
 return ()=>{
  if(disposed)return
  disposed=true
  cancelAnimationFrame(frame)
  listeners.abort()
  stopInput()
  root.remove()
 }
}
