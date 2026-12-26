import {clamp,mix,rad,smooth,wrap} from '../sim.js'
import {canvasPoint,clearHeading,planBloom,resampleInk,sampleInk,skyDistance} from './sky-draw-path.js'
import {applause,inks,launch,paintBloom,peak} from './sky-draw-fx.js'
import {duoBloom,paintDuoBloom} from '../social/duo-lights.js'

const names={star:'五角星',heart:'爱心',free:'自由笔触'}
const cooldown=3
const stop=e=>{e.preventDefault();e.stopImmediatePropagation()}
const markup=`<svg aria-hidden="true" preserveAspectRatio="none">
  <polyline class="skyGlow"/><polyline class="skyThread"/><path class="skyBeads"/>
  <circle r="5"/><path class="skyPen" d="M0 -13 L2 -2 10 0 2 2 0 13 -2 2 -10 0 -2 -2 Z"/>
 </svg>
 <div class="skyStrip">
  <div class="skyWords"><b>手绘烟花</b><small></small></div>
  <button type="button" data-sky-ink="up" title="抬头，向更高的天空取景">仰望</button>
  <button type="button" data-sky-ink="photo" title="进入取景框，保留烟花">留影 <kbd>P</kbd></button>
  <button type="button" data-sky-ink="close">收笔 <kbd>Esc</kbd></button>
  <i></i>
 </div>`

// Never store the drawing itself in the world save. A launched bloom owns
// a snapshot of the world points, not a reference to the active camera.
export class SkyDraw{
 constructor(){
   this.active=false;this.wait=0;this.bloom=null;this.lift=0
 }
 get drawing(){return !!this.stroke}
 mount({env,walk,camera,photo}){
   this.dispose()
   this.env=env;this.walk=walk;this.camera=camera;this.photo=photo
   this.calm=matchMedia('(prefers-reduced-motion: reduce)').matches
   const panel=this.panel=document.createElement('div')
   panel.id='skyDraw';panel.hidden=true;panel.innerHTML=markup
   env.root.append(panel)
   this.svg=panel.querySelector('svg')
   this.words=panel.querySelector('.skyWords')
   this.meter=panel.querySelector('i')
   this.saveButton=panel.querySelector('[data-sky-ink=photo]')
   const signal=(this.inputs=new AbortController()).signal
   panel.addEventListener('click',e=>{
     const b=e.target.closest('[data-sky-ink]')
     if(!b)return
     stop(e);b.blur()
     const k=b.dataset.skyInk
     if(k==='close')return this.close()
     if(this.pointer||this.camera.busy)return
     if(k==='photo')return this.photo()
     this.raise()
   },{signal})
   for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','contextmenu','wheel']){
     window.addEventListener(type,e=>this.input(e),{signal,capture:true,passive:false})
   }
   window.addEventListener('blur',()=>this.cancel(),{signal})
   document.addEventListener('visibilitychange',()=>this.cancel(),{signal})
 }
 dispose(){
   this.inputs?.abort()
   this.clear()
   this.panel?.remove()
 }
 blocked(){
   const {sky,stage}=this.env
   return !['walk','photo'].includes(stage.dataset.moon)||this.camera.busy||
     !!stage.querySelector('dialog[open],#outfitPanel:not([hidden])')||
     !!(stage.dataset.range||stage.dataset.market||this.walk.tea?.editing||sky.rod?.active)
 }
 toggle(){
   if(this.active)return this.close()
   if(!this.panel||this.blocked())return false
   const {sky,stage,canvas}=this.env
   if(!sky.view)return false
   const lens=this.camera.view,cam=sky.shotCam
   if(!lens){
     this.walk.trip.stop()
     this.walk.hideTray()
     sky.water?.release()
     const initial=clearHeading(sky.city,this.walkCam||cam)
     this.pitch=initial.pitch;this.turn=initial.turn
     this.ease=1/Math.max(.24,Math.abs(this.turn)/245)
   }else if(lens.spin){
     lens.spin=false;this.camera.update()
   }
   this.inFinder=!!lens
   this.active=true
   this.panel.hidden=false;stage.dataset.skyDraw='ready'
   this.saveButton.hidden=!!lens
   this.layout(true);this.notice('')
   if(lens&&cam&&cam.pitch<14)this.raise(clearHeading(sky.city,cam))
   canvas.focus({preventScroll:true})
   return true
 }
 close(){
   if(!this.active)return false
   this.cancel()
   this.active=false
   delete this.env.stage.dataset.skyDraw
   this.panel.hidden=true
   return true
 }
 clear(){
   this.close()
   this.lift=0;this.bloom=this.embers=null;this.wait=0
   this.walkCam=this.frame=null
   const street=this.env?.sky.town?.street
   if(street)street.skyBloom=null
 }
 raise(initial){
   const lens=this.camera.view
   if(lens){
     // Pivot a short distance in front of the eye. A high composition
     // shouldn't put the camera underground or inside the player's head.
     const cam=this.env.sky.shotCam||lens.frame().cam
     const pitch=initial?.pitch??(cam.pitch<22?24:Math.min(67,cam.pitch+14))
     const yaw=wrap(cam.yaw+(initial?.turn||0))
     const a=yaw*rad,c=Math.cos(pitch*rad)
     const forward=[Math.sin(a)*c,Math.cos(a)*c,Math.sin(pitch*rad)]
     lens.range=3; lens.subjectPivot=cam.p.map((v,i)=>v+lens.range*forward[i])
     lens.original=lens.spin=false
     lens.pitch=-pitch;lens.yaw=yaw;lens.fov=Math.max(56,lens.fov)
     lens.shift=lens.along=lens.raise=0
     lens.focusAt=lens.stop?skyDistance:0
     this.camera.update()
   }else this.pitch=Math.min(67,this.pitch+15)
   this.notice('')
 }
 layout(force=false){
   const {canvas}=this.env
   // The camera changes left/top when changing aspect or hiding its panel.
   // Avoid querying layout each frame while the same viewport is in use.
   const key=innerWidth+'x'+innerHeight+canvas.style.cssText
   if(!force&&key===this.size)return
   this.size=key
   const r=this.rect=canvas.getBoundingClientRect()
   Object.assign(this.panel.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})
   this.panel.classList.toggle('narrow',r.width<555)
   this.svg.setAttribute('viewBox',`0 0 ${r.width} ${r.height}`)
   if(this.stroke)this.trace()
   else this.svg.style.display='none'
 }
 trace(){
   const {width:w,height:h}=this.rect
   const xy=([u,v])=>[u*w,v*h],svg=this.svg
   const line=this.stroke.map(q=>xy(q).join(',')).join(' ')
   for(const el of svg.querySelectorAll('polyline'))el.setAttribute('points',line)
   const beads=resampleInk(this.stroke,w/h)
   const d=beads.map(q=>{
     const [x,y]=xy(q)
     return `M${x} ${y-2.5}l1.6 2.5 -1.6 2.5 -1.6 -2.5Z`
   }).join('')
   svg.querySelector('.skyBeads').setAttribute('d',d)
   const [x,y]=xy(this.stroke[0]),ring=svg.querySelector('circle')
   ring.setAttribute('cx',x);ring.setAttribute('cy',y)
   svg.querySelector('.skyPen').setAttribute('transform','translate('+xy(this.stroke.at(-1)).join(' ')+')')
   svg.style.display='block'
 }
 notice(text){
   this.message=text;this.hintTime=text?2.55:0
   this.hint()
 }
 hint(){
   if(!this.active)return
   const b=this.bloom,lens=this.camera.view
   const ink=inks[this.env.sky.wardrobe.id]||inks.white
   const flying=b&&this.wait>0
   const title=flying?names[b.shape]+' · '+(inks[b.form]||ink).name:'手绘烟花 · '+ink.name
   const subtitle=this.message||(this.stroke?'松手绽放　画星星或爱心会更亮':
     flying?(lens?(lens.live?'空格拍照　D 定格':'空格拍照　D 继续'):'按 P 留影')+'　·　'+this.wait.toFixed(1)+' 秒':
     this.panel.classList.contains('narrow')?'左键画，松开绽放':'按住左键在夜空画一笔　右键转镜')
   if(this.words.firstChild.textContent!==title)this.words.firstChild.textContent=title
   if(this.words.lastChild.textContent!==subtitle)this.words.lastChild.textContent=subtitle
   this.panel.style.setProperty('--sky-ink',ink.line)
   this.meter.style.transform='scaleX('+(1-this.wait/cooldown)+')'
 }
 cancel(){
   if(!this.pointer)return
   const id=this.pointer.id
   this.pointer=null;this.stroke=null
   const {canvas}=this.env
   if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
   this.svg.style.display='none'
   if(this.active)this.env.stage.dataset.skyDraw='ready'
 }
 input(e){
   if(!this.active||e.target!==this.env.canvas)return
   if(e.type==='wheel'){
     if(this.pointer)stop(e)
     return
   }
   if(e.type==='contextmenu')return stop(e)
   const id=e.pointerId
   if(e.type==='pointerdown'){
     stop(e)
     if(this.pointer||this.blocked()||![0,2].includes(e.button))return
     if(!e.button&&this.wait>0)return
     this.layout(true)
     if(this.camera.view)this.camera.view.spin=false
     this.env.canvas.focus({preventScroll:true})
     this.env.canvas.setPointerCapture(id)
     this.pointer={id,x:e.clientX,y:e.clientY}
     if(e.button===0){
       this.env.stage.dataset.skyDraw='drawing'
       this.stroke=[canvasPoint(this.rect,e.clientX,e.clientY)]
       this.trace()
     }
     this.notice('')
     return
   }
   if(!this.pointer||id!==this.pointer.id)return
   stop(e)
   if(!['pointermove','pointerup'].includes(e.type))return this.cancel()
   this.layout()
   const {width,height}=this.rect
   if(this.stroke){
     const samples=e.getCoalescedEvents?.()||[]
     for(const v of samples)sampleInk(this.stroke,canvasPoint(this.rect,v.clientX,v.clientY),width/height)
     sampleInk(this.stroke,canvasPoint(this.rect,e.clientX,e.clientY),width/height)
     if(e.type==='pointermove')this.trace()
     else{
       const path=this.stroke
       this.cancel()
       if(!this.blocked())this.fire(path)
     }
   }else{
     const speed=clamp(182/width,.108,.39)
     const dx=(e.clientX-this.pointer.x)*speed,dy=(e.clientY-this.pointer.y)*speed*.8
     if(this.camera.view){
       const lens=this.camera.view,pitch=lens.pitch
       lens.orbit(dx,dy)
       if(pitch< -47)lens.pitch=clamp(pitch+dy,-72,86)
       this.camera.update()
     }else{
       this.turn=wrap(this.turn+dx)
       this.ease=1/Math.max(.24,Math.abs(this.turn)/245)
       this.pitch=clamp(this.pitch-dy,3,72)
     }
     this.pointer.x=e.clientX;this.pointer.y=e.clientY
     if(e.type==='pointerup')this.cancel()
   }
 }
 fire(path){
   if(this.wait>0)return
   const {sky}=this.env
   const source=this.frame?.walk?.p||this.frame?.hero?.p
   if(!source)return
   const q=planBloom(path,sky.view,source,sky.wardrobe.id)
   if(!q)return this.notice('画得稍大一点，再松手试试')
   if(q.center[2]<source[2]+4||q.points.some(p=>p[2]<source[2]+1.8))
     return this.notice('画得再高一点，或点「仰望」')
   // The draw pass depth-tests every spark. A few probes on release let
   // us reject a roof without reading back depth while the pen is moving.
   let open=0
   for(let i=2;i<q.uv.length;i+=5)if(!(sky.distanceAt(...q.uv[i])<skyDistance-.2))open++
   if(open<4)return this.notice('前面有遮挡，右键转向开阔的天空')
   // Up to 820 ms of the previous applause can overlap the next fuse.
   // A picture held for composition, on the other hand, is replaced.
   this.embers=this.bloom?.age>=cooldown?this.bloom:null
   this.bloom=q;this.wait=cooldown
   const friend=sky.decor?.companion
   if(this.frame.free&&friend?.pause==='air')q.duo=duoBloom(q,friend.actor)
   this.notice(q.duo?.closed?'与'+friend.actor.name+'合绘了一道星轨 · 双人星印':'')
 }
 prepare(f,dt=0){
   if(!this.panel)return
   const {sky,stage}=this.env
   const photo=!!f.photo
   if(!f.walk&&!photo||f.walk?.audition||!(photo||stage.dataset.moon==='walk')){
     if(this.active||this.bloom||this.lift)this.clear()
     return
   }
   if(this.active&&(this.inFinder!==photo||stage.dataset.range||stage.dataset.market))this.close()
   if(!photo&&this.frame!==f)this.walkCam=f.cam
   this.frame=f
   // Apply the sky tilt only to the rendered walk frame. The hero's orbit,
   // shoulder height, collision boom and subsequent follow camera are intact.
   if(photo)this.lift=0
   if(!photo&&(this.active||this.lift)){
     this.lift=clamp(this.lift+(this.active?1:-1)*(this.calm?1:dt*this.ease),0,1)
     const u=smooth(this.lift),c=this.walkCam
     f.cam={...c,yaw:wrap(c.yaw+u*this.turn),pitch:mix(c.pitch,this.pitch,u),fov:mix(c.fov,Math.max(c.fov,56),u)}
   }
   if(this.camera.busy)dt=0
   this.wait=Math.max(0,this.wait-dt)
   const b=this.bloom
   if(b){
     const before=b.age
     // A brush stroke made in a paused finder still gets its reveal.
     // Freeze it fully open, then let D advance the live environment.
     const step=photo&&!this.camera.view?.live?Math.min(dt,Math.max(0,peak-b.age)):dt
     b.age+=step
     if(this.embers&&(this.embers.age+=step)>=launch+applause)this.embers=null
     if(before<launch&&b.age>=launch&&!photo)sky.town.sightPulse?.({key:'stage_firework_fox',p:b.source})
     if(b.age>=launch+applause)this.bloom=null
   }
   if(sky.town?.street)sky.town.street.skyBloom=this.embers&&b.age<launch+.25?this.embers:this.bloom
   if(this.active){
     this.layout()
     if((this.hintTime-=dt)<=0)this.message=''
     this.hint()
   }
 }
 paint(view,effects){
   if(this.bloom)effects.cast(view,draw=>{
     if(this.embers)paintBloom(this.embers,draw,this.calm)
     paintBloom(this.bloom,draw,this.calm)
     paintDuoBloom(this.bloom,draw)
   })
 }
}
