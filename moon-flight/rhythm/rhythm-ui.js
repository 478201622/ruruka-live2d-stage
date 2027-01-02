import {refrain,phraseAt} from './refrain.js'
import {chart,stages,encoreStamps} from './charts.js'
import {offsetMs,calibrated,award} from './judge.js'
import {Round} from './round.js'
import {RhythmAudio} from './audio.js'
import {panel,label,StarStrip,savedMessage} from './views.js'

const lanes={KeyD:0,KeyF:1,KeyJ:2,KeyK:3,ArrowLeft:0,ArrowDown:1,ArrowUp:2,ArrowRight:3}
export class RhythmUI{
 constructor(options){
  const {root,host,stage,stamps,best}=options
  this.actions=options
  this.audio=new RhythmAudio(host)
  this.full=chart(stage,'sightsee')||chart(stages[0].id,'sightsee')
  this.offset=offsetMs(options.offsetMs)
  this.stamps=Number.isInteger(stamps)?stamps:0
  this.best={...best}
  this.time=0
  this.pressed=new Set()
  this.bindings=new Map()
  this.doc=root.ownerDocument
  const dock=this.dock=this.doc.createElement('section')
  dock.className='rhythmDock'
  dock.tabIndex=-1
  dock.setAttribute('aria-label','同台节拍演出')
  root.append(dock)
  this.events=new AbortController()
  const on=(target,type,fn)=>target.addEventListener(type,fn,{signal:this.events.signal})
  on(dock,'click',e=>this.click(e))
  on(dock,'input',e=>this.tune(e.target.valueAsNumber))
  on(dock,'change',()=>this.actions.onOffset?.(this.offset))
  on(dock,'pointerdown',e=>this.pointerDown(e))
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
   on(dock,type,e=>this.up('touch'+e.pointerId))
  }
  on(this.doc,'visibilitychange',()=>{
   if(!this.doc.hidden)return
   this.waiting=null
   if(this.phase==='playing')this.pause()
   else this.cancelPreview()
  })
  this.show('menu')
 }
 get song(){return this.lesson||this.full}
 get stage(){return this.song.stage}
 get level(){return this.song.level}
 show(phase,focus){
  this.phase=phase
  const dock=this.dock
  dock.dataset.phase=phase
  dock.innerHTML=panel(this)
  this.strip=phase==='playing'?new StarStrip(dock,this.song):null
  const target=focus?dock.querySelector(focus):dock
  target.focus({preventScroll:true})
 }
 message(value){
  const el=this.dock.querySelector('.rhMessage')
  if(el)el.textContent=value
 }
 tune(value){
  this.offset=offsetMs(value)
  this.dock.querySelector('input').value=this.offset
  this.dock.querySelector('output').textContent=label(this.offset)
 }
 choose(stage,level){
  if(level==='encore'&&this.stamps<encoreStamps)return
  const song=chart(stage,level)
  if(!song)return
  const changed=stage!==this.stage
  this.waiting=null
  this.cancelPreview()
  this.full=song
  if(changed)this.actions.onStage?.(stage)
  if(!this.dead)this.show('menu',changed?'[data-stage="'+stage+'"]':'[data-level="'+level+'"]')
 }
 click(e){
  const button=e.target.closest('button')
  if(!button||button.disabled||this.dead)return
  const {rhythm,stage,level,lane}=button.dataset
  e.stopPropagation()
  if(rhythm==='exit')return this.actions.onExit?.()
  if(this.saving)return
  if(this.phase==='menu'){
   if(stage)return this.choose(stage,this.level==='encore'&&stage!==this.stage?'orbit':this.level)
   if(level)return this.choose(this.stage,level)
   if(rhythm==='reset'){
    this.tune(0)
    return this.actions.onOffset?.(0)
   }
   if(rhythm==='lesson'||rhythm==='start'||rhythm==='preview')return this.request(rhythm)
  }
  if(this.phase==='playing'){
   if(rhythm==='pause')return this.pause()
   // Keyboard and assistive-technology activation of a lane has no pointer.
   if(lane!==undefined&&e.detail===0){
    this.down('button',Number(lane),true)
    this.up('button')
   }
   return
  }
  if(this.phase==='answered'){
   if(rhythm==='lesson')return this.request('lesson')
   if(rhythm==='start')return this.request('start')
  }
  if(rhythm==='tea')return this.actions.onTea?.()
  if(rhythm==='alley')return this.actions.onAlley?.()
  if(rhythm==='menu'){
   this.time=0
   this.waiting=this.round=this.outcome=this.lesson=null
   this.show('menu')
  }
  if(rhythm==='resume'||rhythm==='retry')this.request(rhythm)
 }
 request(action){
  if(this.dead||this.saving||this.doc.hidden)return
  this.cancelPreview()
  const job=this.waiting={action}
  this.message('正在等待声音开启，可再次点击。')
  const failed=()=>{
   if(this.waiting!==job)return
   this.waiting=null
   this.message('声音开启失败，请重试。')
  }
  try{
   const waking=this.audio.host.wake?.()
   waking?.then?.(()=>this.checkAudio(),failed)
  }catch{return failed()}
  this.checkAudio()
 }
 checkAudio(){
  if(!this.waiting||this.dead||this.doc.hidden||!this.audio.ready)return
  const {action}=this.waiting
  this.waiting=null
  this.message('')
  if(action==='preview'){
   this.audio.preview()
   this.clicks=Array.from(this.dock.querySelectorAll('.rhClicks i'))
   return
  }
  if(action==='resume')this.time=this.round.resumeAt(this.time)
  else{
   this.outcome=null
   if(action!=='retry')this.lesson=action==='lesson'?refrain(this.stage,this.actions.echo):null
   this.round=new Round(this.song)
   this.time=-4*60/this.song.bpm-this.offset/1000
  }
  this.show('playing')
  this.audio.start(this.song,this.time+this.offset/1000)
  this.frame()
 }
 cancelPreview(){
  if(!this.clicks)return
  this.audio.stop()
  for(const dot of this.clicks)dot.removeAttribute('data-on')
  this.clicks=null
 }
 now(){
  return this.resizing?this.time:calibrated(this.audio.time,this.offset)
 }
 holdForClip(){
  if(this.phase!=='playing'||this.resizing)return
  this.time=Math.min(this.now(),this.song.duration)
  this.round.advance(this.time)
  this.audio.stop()
  this.clearInput()
  this.resizing=true
 }
 rejoin(){
  if(!this.resizing||this.phase!=='playing'||this.dead)return
  if(this.doc.hidden||!this.audio.ready)return this.pause()
  this.resizing=false
  // Lead into the next unjudged star. A partly held note gets its head
  // back, and all previously judged notes retain their original result.
  const beat=60/this.song.bpm
  this.time=Math.max(-4*beat-this.offset/1000,Math.min(this.time-beat,this.round.resumeAt(this.time)))
  this.audio.start(this.song,this.time+this.offset/1000)
 }
 pause(){
  if(this.phase!=='playing')return
  this.holdForClip()
  this.resizing=false
  this.show('paused')
 }
 key(e){
  if(this.dead)return false
  const down=e.type==='keydown'
  const code=e.code||(e.key===' '?'Space':e.key?.length===1?'Key'+e.key.toUpperCase():e.key)
  if(!down&&this.bindings.has(code)){
   this.up(code)
   return true
  }
  if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return false
  if(code==='Escape'){
   if(down&&!e.repeat)this.actions.onExit?.()
   return true
  }
  if(code==='KeyP'&&(this.phase==='playing'||this.phase==='paused')){
   if(down&&!e.repeat){
    if(this.phase==='playing')this.pause()
    else this.request('resume')
   }
   return true
  }
  if(this.phase!=='playing')return false
  const lane=this.level==='sightsee'?(code==='Space'?0:undefined):lanes[code]
  if(!Number.isInteger(lane))return false
  if(down&&!e.repeat)this.down(code,lane)
  return true
 }
 pointerDown(e){
  if(this.phase!=='playing'||e.button!==0||e.target.closest('[data-rhythm]'))return
  const lane=this.level==='sightsee'?0:Number(e.target.closest('[data-lane]')?.dataset.lane)
  if(!Number.isInteger(lane))return
  e.preventDefault()
  this.dock.setPointerCapture(e.pointerId)
  this.down('touch'+e.pointerId,lane,e.pointerType==='mouse')
 }
 down(id,lane,mouse=false){
  if(this.resizing||this.bindings.has(id)||!this.audio.ready||this.doc.hidden)return
  this.bindings.set(id,lane)
  if(this.pressed.has(lane))return
  this.pressed.add(lane)
  const now=this.now(),round=this.round
  if(round.press(lane,now,mouse))this.audio.respond(lane,round.last.hit)
 }
 up(id){
  if(!this.bindings.has(id))return
  const lane=this.bindings.get(id)
  this.bindings.delete(id)
  for(const held of this.bindings.values())if(held===lane)return
  this.pressed.delete(lane)
  if(this.phase==='playing')this.round.release(lane,this.now())
 }
 clearInput(){
  const held=Array.from(this.bindings.keys())
  this.bindings.clear()
  this.pressed.clear()
  for(const key of held){
   if(!key.startsWith('touch'))continue
   const id=Number(key.slice(5))
   if(this.dock.hasPointerCapture(id))this.dock.releasePointerCapture(id)
  }
 }
 async finish(){
  if(this.lesson){
   this.audio.stop()
   this.clearInput()
   this.show('answered')
   return
  }
  const r=this.outcome=this.round.result()
  this.audio.stop()
  this.clearInput()
  this.saving=true
  this.show('result')
  const buttons=this.dock.querySelectorAll('.rhResult button')
  for(const b of buttons)b.disabled=true
  let ok=false
  try{ok=(await this.actions.onFinish(r))===true}catch{}
  if(this.dead)return
  this.saving=false
  for(const b of buttons)b.disabled=false
  const prior=this.stamps
  if(ok&&r.score){
   this.stamps+=award(r.grade).stamps
   if((this.best[r.stage]?.[r.level]?.score||0)<r.score){
    this.best[r.stage]={...this.best[r.stage],[r.level]:{score:r.score,grade:r.grade}}
   }
  }
  this.message(savedMessage(r,ok,prior<encoreStamps&&this.stamps>=encoreStamps,this.actions.fans))
 }
 frame(){
  if(this.dead)return null
  if(this.waiting)this.checkAudio()
  if(this.clicks){
   const t=this.now()
   if(!this.audio.ready||t>=2)this.cancelPreview()
   else this.clicks.forEach((dot,i)=>dot.toggleAttribute('data-on',t>=i*.5&&t<i*.5+.22))
  }
  const {stage,level,bpm,duration}=this.song
  if(this.phase==='playing'){
   if(this.doc.hidden||!this.audio.ready||this.audio.context!==this.audio.host.context)this.pause()
   else if(!this.resizing){
    this.audio.pump()
    this.time=Math.min(this.now(),duration)
    this.round.advance(this.time)
    if(this.time>=duration)this.finish()
   }
  }
  const {phase,round,time}=this,beat=time*bpm/60,last=round?.last
  const state={phase,stage,level,bpm,duration,time,beat,phrase:phraseAt(this.song,time),
   countIn:Math.min(4,Math.max(0,Math.ceil(-beat))),
   hit:last?.hit??null,lane:last?.lane??null,age:last?time-last.time:Infinity,
   score:round?.score||0,combo:round?.combo||0,perfect:0,great:0,miss:0,maxCombo:0,...round?.counts}
  if(this.strip)this.strip.draw(state,round,this.pressed)
  return state
 }
 destroy(){
  if(this.dead)return
  this.dead=true
  this.waiting=null
  this.events.abort()
  this.clearInput()
  this.audio.stop()
  this.dock.remove()
  this.strip=this.round=this.clicks=null
 }
}
