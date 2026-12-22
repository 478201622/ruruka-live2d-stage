// Shared by the model viewer and the offline motion sheet.
import {inspectionPose,seconds,flightKeys,flights,specials,grips} from './flight.js'
import {airborne,responses,gesturePose,takeBlink} from './gestures.js'
import {groundTake,walks} from './gait.js'

const $=id=>document.getElementById(id)
const air=flights.map(([id,label,en,hint])=>[id,label,en,seconds,hint])
const stunts=specials.map(([id,label,en,hint])=>[id,label,en,seconds,hint])
const group={flight:air,stunt:stunts,gesture:responses,ground:walks}
const all=new Map(Object.values(group).flat().map(x=>[x[0],x]))
const byId=id=>all.get(id)
const signed=(b,value)=>b.setAttribute('aria-pressed',!!value)
const sharedKeys=['flight','drive','bank','lean','turn','rise',...flightKeys]
const phases=([id,label],key)=>`<button data-${key}="${id}" title="${byId(id)[4]}">${label}</button>`
export function takeControls(offline){
 return `<section id="takes" aria-label="选择动作">
  <div id="takeModes" role="group" aria-label="动作分类">
   ${offline?'':'<button data-take="stage">演出</button>'}
   <button data-take="flight">飞行 <small>12</small></button>
   <button data-take="stunt">特技 <small>2</small></button>
   <button data-take="gesture">互动 <small>8</small></button>
   <button data-take="ground">步行 <small>3</small></button>
  </div>
  <div id="flightList" class="takeList" hidden>${air.map(x=>phases(x,'flightpose')).join('')}</div>
  <div id="stuntList" class="takeList" hidden>${stunts.map(x=>phases(x,'stunt')).join('')}</div>
  <div id="gestureList" class="takeList" hidden>${responses.map(x=>phases(x,'gesture')).join('')}</div>
  <div id="groundList" class="takeList" hidden>${walks.map(x=>phases(x,'gait')).join('')}</div>
  <div id="takeTime" hidden>
   <div id="takeLabels"><strong id="takeTitle"></strong><output id="timeCode" for="seekTake"></output></div>
   <input aria-label="动作进度，拖动后暂停" id="seekTake" type="range" min="0" step="1" max="84" value="0">
   <div class="takeKeys">
     <button id="toggleTake" title="空格键暂停或继续"></button>
     <button id="takeRate" title="切换播放速度">1×</button>
     <button id="chainTakes" title="依次播放当前组的动作">连播</button>
     <button id="nextFrame" title="暂停，向前一步">+1 帧</button>
   </div>
  </div>
 </section>`
}
export class TakePlayer{
 constructor(offline,refresh){
   this.offline=offline;this.refresh=refresh
   this.group='stage';this.ids={flight:'loop',stunt:'slip',gesture:'wave',ground:'walk'}
   this.time=0;this.speed=1;this.chain=false;this.paused=false
   const opts=new URLSearchParams(location.search)
   const id=opts.get('take')||location.hash.slice(1)
   this.grip=grips.find(([key])=>key===opts.get('grip'))?.[0]||(opts.get('staff')==='1'?'staff':'carry')
   if(offline||byId(id)){
     const kind=Object.keys(group).find(k=>group[k].includes(byId(id)))
     this.pick(kind||'flight',kind?id:'loop')
   }
   $('seekTake').addEventListener('input',e=>this.seek(Number(e.target.value)))
 }
 get active(){return this.group!=='stage'}
 get flying(){return this.group==='flight'||this.group==='stunt'}
 get id(){return this.ids[this.group]}
 get info(){return byId(this.id)}
 get length(){return this.info[3]}
 pick(kind,id){
   this.group=kind
   if(id)this.ids[kind]=id
   this.time=0;this.paused=false;this.previous=null
 }
 seek(frame){
   const n=Math.round(30*this.length)
   this.paused=true;this.previous=null;this.time=(frame+n+1)%(n+1)/30
   this.refresh()
 }
 button(b){
   switch(b.id){
    case 'toggleTake':this.paused=!this.paused;break
    case 'takeRate':this.speed=this.speed===1?.5:this.speed===.5?.25:1;break
    case 'chainTakes':this.chain=!this.chain;break
    case 'nextFrame':this.seek(Math.round(this.time*30)+1);break
    default:return false
   }
   return true
 }
 sync(show,grip){
   $('takes').hidden=!show
   for(const name of Object.keys(group))$(name+'List').hidden=this.group!==name
   $('takeTime').hidden=!this.active
   for(const b of $('takeModes').children)signed(b,this.group===b.dataset.take)
   if(!this.active)return
   for(const b of $(this.group+'List').children)signed(b,this.id===(b.dataset.flightpose||b.dataset.stunt||b.dataset.gesture||b.dataset.gait))
   const item=grip?'staff':this.group==='flight'?this.grip:'free'
   for(const b of $('flightSet').children)signed(b,b.dataset.item===item)
   const tag=this.flying?' · '+grips.find(g=>g[0]===item)[1]:''
   $('takeTitle').textContent=grip?'道具特写 · 双手持杖':this.info[1]+tag
   $('toggleTake').textContent=this.paused?'继续':'暂停'
   $('takeRate').textContent=this.speed+'×'
   $('seekTake').max=Math.round(this.length*30)
   signed($('chainTakes'),this.chain)
   this.mark()
 }
 mark(){
   const frame=Math.round(this.time*30)
   if($('seekTake').value!==String(frame))$('seekTake').value=frame
   $('timeCode').textContent=this.time.toFixed(2)+' / '+this.length.toFixed(2)+' s'
 }
 sample(dt,forceStaff=false){
   if(!this.paused){
     this.time+=dt*this.speed
     if(this.time>=this.length){
       this.time-=this.length
       this.previous=this.chain?this.id:null
       if(this.chain){
         const clips=group[this.group]
         this.ids[this.group]=clips[(clips.indexOf(this.info)+1)%clips.length][0]
         this.refresh()
       }
     }
     this.mark()
   }
   const time=this.time
   if(this.group==='ground'&&!forceStaff)return {time,recital:groundTake(this.id,time/this.length)}
   if(!this.flying&&!forceStaff)return {time,recital:gesturePose(this.id,time/this.length)}
   const style=forceStaff&&this.group!=='flight'?'glide':this.id
   const o={time,flight:1,flightLoop:true,...inspectionPose(time,style)}
   // Keep a continuous silhouette on automatic playback. Scrubbing always
   // shows the exact frame of the selected take, even at its first frame.
   if(!forceStaff&&this.previous&&time<.34){
     const old={flight:1,...inspectionPose(0,this.previous)},t=.5-.5*Math.cos(Math.PI*time/.34)
     for(const k of sharedKeys)o[k]=(1-t)*(old[k]||0)+t*(o[k]||0)
   }
   const blink=takeBlink(style,time)
   const grip=forceStaff?'staff':this.group==='stunt'?'free':this.grip
   o.blink=blink;o.mouth=grip!=='staff'&&o.cheer>.3
   if(grip!=='staff')o.recital=airborne({...o,carry:grip==='carry'})
   return o
 }
}
