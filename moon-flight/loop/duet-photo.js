// Use the same native, HUD-free photo and album pipeline as the camera.
// A pose changes only the stage frame. The original walk stays untouched.
import {savePortrait} from './portrait.js'
import {qualityName} from '../capture.js'
import {encoreStamps} from '../rhythm/charts.js'
import {aim} from './markup.js'

const poses=['花火谢幕','星桥相望']
export class DuetPhoto{
 constructor(concert,root){
   this.concert=concert
   this.session=concert.session
   this.cam=this.session.camera
   this.pose=-1
   const dock=this.dock=document.createElement('div')
   dock.className='duoPrint'
   dock.hidden=true
   dock.innerHTML=`<button type="button" class="loopBtn loopX" data-print="back">‹　返回舞台</button>
   <div class="printBar loopPanel"><span>星纱双人舞</span>
    ${poses.map((s,i)=>`<button type="button" data-print="${i}" class="loopBtn">${s}</button>`).join('')}
    <button class="loopBtn high" type="button" data-print="save">拍下　${qualityName(this.cam.prefs.photo)}</button>
    <button class="loopBtn" type="button" data-print="hang" hidden>挂到茶寮</button>
    <small role="status"></small></div>`
   this.label=dock.querySelector('small')
   this.hang=dock.querySelector('[data-print=hang]')
   this.save=dock.querySelector('[data-print=save]')
   const open=this.open=document.createElement('button')
   open.type='button';open.className='loopBtn duetPhoto';open.hidden=true
   open.textContent='✧　双人合影'
   open.addEventListener('click',()=>this.choose(0))
   dock.addEventListener('click',e=>{
     const key=e.target.closest('[data-print]')?.dataset.print
     if(!key||this.busy)return
     if(key==='back')return this.close()
     if(key==='save')return this.shoot()
     if(key==='hang'&&!this.hang.hidden){
       const {out}=this.session
       out.wall.arrive()
       out.wall.act()
       return
     }
     if(key==='0'||key==='1')this.choose(Number(key))
   })
   root.append(open,dock)
 }
 get active(){return this.pose>=0}
 allowed(){
   const {ui}=this.concert
   return ui.stage==='star_duet'&&ui.stamps>=encoreStamps&&
     ['menu','answered','result'].includes(ui.phase)&&!ui.saving&&!ui.waiting
 }
 update(){
   const {guest}=this.session
   const hide=this.active||!this.allowed()
   if(this.open.hidden!==hide)this.open.hidden=hide
   if(!hide){
     const disabled=!!(this.cam.busy||this.cam.recording||!guest?.actor||guest.loading||guest.failed)
     if(this.open.disabled!==disabled)this.open.disabled=disabled
   }
   if(this.concert.button.hidden!==this.active)this.concert.button.hidden=this.active
 }
 choose(i){
   if(!this.allowed()||this.busy||this.cam.busy||this.cam.recording)return
   this.pose=i
   this.hang.hidden=true
   this.dock.hidden=false
   this.concert.ui.dock.hidden=true
   this.label.textContent='空格拍摄 · 使用摄影里的照片分辨率'
   for(const el of this.dock.querySelectorAll('[data-print]')){
     if(poses[Number(el.dataset.print)])el.setAttribute('aria-pressed',String(Number(el.dataset.print)===i))
   }
   this.save.focus({preventScroll:true})
 }
 close(){
   if(this.busy)return
   this.pose=-1
   this.dock.hidden=true
   this.concert.ui.dock.hidden=false
   this.update()
   this.open.focus({preventScroll:true})
 }
 key(e){
   if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return false
   if(!['Escape','Space','ArrowLeft','ArrowRight'].includes(e.code))return false
   if(e.code==='Space'&&e.target?.closest?.('[data-print]')&&e.target!==this.save)return false
   if(e.type!=='keydown'||e.repeat)return true
   if(e.code==='Escape')this.close()
   if(e.code==='Space')this.shoot()
   if(e.code==='ArrowLeft'||e.code==='ArrowRight')this.choose(1-this.pose)
   return true
 }
 async shoot(){
   if(this.busy||this.cam.busy||this.cam.recording||!this.active)return
   this.busy=true
   for(const b of this.dock.querySelectorAll('button'))b.disabled=true
   this.label.textContent='在冲印了…'
   try{
     const {saved,message}=await savePortrait(this.session,'海上舞殿 · 星纱双人舞',poses[this.pose],'fireworks')
     this.hang.hidden=!saved||!this.session.out.tea.open
     this.label.textContent=message+(saved&&this.hang.hidden?' · 茶寮开门后可以挂上照片':'')
   }catch(error){this.label.textContent=error.message||'请再试一次'}
   finally{
     this.busy=false
     for(const b of this.dock.querySelectorAll('button'))b.disabled=false
     this.save.focus({preventScroll:true})
   }
 }
 compose(frame,t){
   const {loop:l,guest}=frame,turn=this.pose===1
   const [x,y,z]=l.stage
   frame.cam=aim([x,y-4.52,z+1.38],0,-4.2,34)
   frame.yaw=turn?201:180
   const dx=turn?.69:.78
   frame.p=l.right=[x+dx,y,z]
   guest.p=l.left=[x-dx,y,z]
   Object.assign(guest.dance,{look:turn?.76:0,x:turn?14:0,z:turn?-4:6,smile:1,mouth:.14,left:1,right:1})
   l.portrait=this.pose
   l.sparkTime=.483+.064*Math.sin(t*1.27)
 }
}
