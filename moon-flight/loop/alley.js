import {apply} from '../anomaly/anomalies.js'
import {alleyBook,answer,deal,clueBy} from './alley-loop.js'
import {pages} from './fox-pages.js'
import {Footfalls} from './fox-sound.js'
import {aim} from './markup.js'
import {anchor} from './places.js'
import {space} from '../revel/stagecraft.js'
import {clamp,wrap,rad} from '../sim.js'

const walk=new Set(['reference','play','study'])
const inputs=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'])
const begin=()=>({x:0,y:1.62,yaw:0,pitch:-4})
const at=space(anchor)
const signs={left:-1,right:1,sky:0,ahead:0,street:0}
function viewpoint(d){
 if(d.id==='an_umbrella_no_ref')return {x:-.45,y:8.9,yaw:-13,pitch:-14}
 if(d.id==='an_wrong_shadow'||d.id==='an_smiling_crowd')return {x:0,y:42.5,yaw:0,pitch:-7}
 if(d.id==='an_extra_fox')return {x:.6,y:d.y-7.7,yaw:-17,pitch:-3}
 if(d.id==='an_tall_passer')return {x:.46,y:28.2,yaw:16,pitch:7}
 if(d.id==='an_gold_puddle')return {x:0,y:30.8,yaw:0,pitch:-17}
 const distance=d.side==='sky'?22:3.94
 const y=clamp(d.y-distance,1.61,56.2),side=signs[d.side]
 return {x:side*.48,y,yaw:side*25,pitch:d.side==='sky'?11:d.y<12?-2:-6}
}
export class AlleyVisit{
 constructor(session,root){
   this.session=session;this.root=root
   root.classList.add('foxStreet')
   this.keys=new Set()
   this.effects=new Footfalls(session.env.sound)
   this.layer={id:null};this.pos=begin();this.stride=0
   this.show(this.a.active?'play':this.a.serial?'report':'intro')
   root.addEventListener('click',e=>{
     const target=e.target.closest('[data-fox]')
     if(target&&!this.busy)this.act(target.dataset.fox)
   })
   root.addEventListener('pointerdown',e=>{
     if(e.button!==0||!walk.has(this.screen)||e.target.closest('button,article,footer,.foxHint'))return
     root.setPointerCapture(e.pointerId)
     this.drag={id:e.pointerId,x:e.clientX,y:e.clientY}
     this.auto=0
   })
   root.addEventListener('pointermove',e=>{
     if(e.pointerId!==this.drag?.id||this.busy)return
     this.pos.yaw=wrap(this.pos.yaw-(e.clientX-this.drag.x)*.22)
     this.pos.pitch=clamp(this.pos.pitch+(e.clientY-this.drag.y)*.18,-52,54)
     this.drag.x=e.clientX;this.drag.y=e.clientY
   })
   for(const k of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(k,()=>{this.drag=null})
 }
 get a(){return alleyBook(this.session.data)}
 blur(){this.auto=0;this.keys.clear();this.drag=null}
 destroy(){this.blur();this.restore?.();this.effects.stop()}
 get current(){
   if(this.screen==='study')return this.compare?null:this.detail
   if(this.screen==='play')return this.a.current
   return null
 }
 show(screen){
   this.blur()
   this.screen=screen;this.compare=false
   this.restore?.();this.restore=apply(this.layer,this.current)
   this.effects.reset(this.current)
   this.root.dataset.lane=screen
   this.root.innerHTML=pages(this.session.data,this.a,screen,this.detail)
   this.bearing=this.root.querySelector('[data-bearing]')
   this.notice=this.root.querySelector('.foxNote')
   if(screen==='intro'||screen==='report')this.pos=this.a.lamp===8?
     {x:0,y:53,yaw:9,pitch:0}:begin()
   if(screen==='report'&&this.a.last.id&&this.a.lamp!==8){
     this.pos=viewpoint(clueBy[this.a.last.id])
     this.pos.yaw+=11
     this.restore?.();this.restore=apply(this.layer,this.a.last.id)
   }
 }
 toast(value){this.notice.textContent=value;this.until=this.session.time+2.84}
 async commit(event){
   this.busy=true
   this.blur()
   try{
     if(await this.session.save(event))return true
     this.toast('灯号已有更新，重新进入八番街即可继续。')
   }catch{this.toast('灯号未保存，请再试一次。')}
   finally{this.busy=false}
   return false
 }
 async act(key){
   if(this.busy)return
   const [op,id]=key.split('/')
   if(op==='begin'){
     this.session.env.sound.unlock()
     if(!this.a.active&&!await this.commit(deal(this.session.data)))return
     if(!this.root.isConnected)return
     this.pos=begin();this.session.env.sound.play('pin')
     return this.show('play')
   }
   if(op==='help'||op==='gallery'){
     if(!['study','gallery','help'].includes(this.screen)){
       this.previous={screen:this.screen,pos:{...this.pos}}
     }
     return this.show(op)
   }
   if(op==='return'){
     const q=this.previous
     this.previous=null
     if(q)this.pos=q.pos
     return this.show(q?.screen||(this.a.active?'play':'intro'))
   }
   if(op==='study'&&this.a.seen.includes(id)){
     if(!this.previous)this.previous={screen:this.screen,pos:{...this.pos}}
     this.detail=id;this.pos=viewpoint(clueBy[id])
     return this.show('study')
   }
   if(op==='swap'){
     this.compare=!this.compare
     this.restore();this.restore=apply(this.layer,this.current)
     this.effects.reset(this.current)
     this.root.querySelector('[data-fox="swap"]').textContent=this.compare?'看看异变':'对照原景'
     this.toast(this.compare?'正常街景':clueBy[this.detail].name)
     return
   }
   if(op==='reference'){this.pos=begin();return this.show('reference')}
   if(op==='water'||op==='sky')return this.session.out.pond.line.command('special',op==='sky'?'market':'angling')
   if(op==='ahead'||op==='back'){
     const heading=op==='ahead'?1:-1
     this.blur()
     this.auto=heading
     this.pos.yaw=heading<0?180:0
     this.pos.pitch=-4
     this.toast((heading<0?'正在回巷口':'正往鸟居走')+' · 空格停步')
   }
 }
 key(e){
   const {code}=e,down=e.type==='keydown',first=down&&!e.repeat,active=walk.has(this.screen)
   if(this.busy)return true
   if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return false
   if(code==='Escape')return false
   if(first&&code==='KeyE'&&['intro','reference','report'].includes(this.screen)){
     this.act(this.screen==='intro'?'reference':'begin')
     return true
   }
   if(!active)return false
   if(inputs.has(code)){
     if(down){this.keys.add(code);this.auto=0}
     else this.keys.delete(code)
     return true
   }
   if(code==='Space'||code==='KeyQ'){
     if(first){
       this.blur()
       if(code==='KeyQ')this.pos.yaw=wrap(this.pos.yaw+180)
     }
     return true
   }
   return false
 }
 async cross(way){
   const {pos}=this
   pos.y=way==='back'?.12:59.89
   this.blur()
   if(!await this.commit(answer(this.session.data,way))||!this.root.isConnected)return
   this.show('report')
   if(this.a.last.right)this.session.env.sound.play(this.a.lamp===8?'finish':'pair',Math.min(5,this.a.lamp-2))
   else this.effects.wrong()
 }
 step(dt){
   const {keys:k,pos:p,auto}=this
   const yes=(a,b)=>Number(k.has(a)||k.has(b))
   const forward=yes('KeyW','ArrowUp')-yes('KeyS','ArrowDown')
   const side=yes('KeyD')-yes('KeyA')
   const sprint=yes('ShiftLeft','ShiftRight')
   p.yaw=wrap(p.yaw+dt*96*(yes('ArrowRight')-yes('ArrowLeft')))
   const dir=p.yaw*rad,c=Math.cos(dir),s=Math.sin(dir)
   const dist=dt*(sprint?5.8:2.34)/Math.max(1,Math.hypot(side,forward))
   const x=p.x,y=p.y
   if(auto)p.y+=auto*dt*6.65
   else{
     p.x=clamp(x+dist*(side*c+forward*s),-1.25,1.25)
     p.y+=dist*(forward*c-side*s)
   }
   if(p.y<=0||p.y>=60){
     if(this.screen==='play')return void this.cross(p.y<=0?'back':'ahead')
     p.y=clamp(p.y,.05,59.95)
     this.blur()
     if(this.screen==='reference')this.toast('这里是正常街景 · 选「记住了，进巷」开始判断')
   }
   const length=Math.hypot(p.x-x,p.y-y)
   this.effects.update(dt,p.y,length)
   this.stride+=length
   this.bob=length?Math.sin(this.stride*5)*.025:0
   if(this.bearing){
     const content=(c>.48?'面向鸟居':c<-.48?'面向巷口':'街边')+'　'+Math.round(p.y)+' / 60 米'
     if(this.bearing.textContent!==content)this.bearing.textContent=content
   }
 }
 frame(dt){
   if(this.until&&this.session.time>this.until){this.notice.textContent='';this.until=0}
   if(!this.busy&&walk.has(this.screen))this.step(Math.min(dt,.14))
   const {x,y,yaw,pitch}=this.pos,t=this.session.time,a=this.a
   const cam=aim(at(x,y,1.588+(this.bob||0)),yaw,pitch,65)
   const alley={id:this.layer.id,t,x,y,yaw,cleared:a.lamp===8&&this.screen==='report',lamp:a.lamp}
   return {p:at(x,y),cam,yaw,loop:{alley}}
 }
}
