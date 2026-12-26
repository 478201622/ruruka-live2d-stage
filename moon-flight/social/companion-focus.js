import {angle,blend,flat,tilt} from '../sim.js'
import {button,heading} from '../night-controls.js'
import {bySky} from '../atmosphere/weather.js'
import {Mixer,storeMix,tracks,unlockSounds} from '../revel/soundscape-mixer.js'
import {FocusTimer,QuietArc,elapsedText,ticketFor} from './focus-clock.js'

const el=id=>document.getElementById(id)
const sub=(key,text,gold=false)=>button(key,'',text,text,gold?'smallGold':'smallBtn')
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const clock=ms=>new Date(ms).toLocaleDateString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit'})
const describe=({place,weather,who})=>[place,bySky[weather]?.name||'夜色',who||'独自小憩'].map(escape).join('　·　')
function stub(t){
 return '<article class="nightTicket"><div><small>专 注 夜 游 票 根　 /　'+clock(t.at)+'</small><strong>'+elapsedText(t.seconds)+
   '</strong></div><p>'+describe(t)+'</p></article>'
}
const modes=[15,25,45,0]
export class CompanionFocus{
 constructor(walk,camera){
   this.walk=walk;this.camera=camera;this.env=walk.env
   this.mixer=new Mixer(this.env.sound)
   this.nextSample=0;this.minutes=25;this.eco=true
   this.button=this.env.root.querySelector('[data-night=focus]')
   this.button.hidden=true
   this.now=document.createElement('button')
   this.now.id='quietNow';this.now.hidden=true
   this.now.title='结束静坐 · Esc'
   this.now.addEventListener('click',()=>this.end())
   this.env.root.append(this.now)
 }
 get tickets(){return this.walk.tea.world.data.ramble.journal?.tickets||[]}
 link(){
   const n=this.tickets.length
   return n?'<button class="fuBook" data-night="focus/tickets"><b>专注票根</b><span>最近一次　'+elapsedText(this.tickets[0].seconds)+'</span><small>'+n+' 张　›</small></button>':''
 }
 get active(){return !!this.timer}
 ready(f=this.walk.frame){
   return !this.camera.recording&&!this.walk.adventures.active&&!f?.seat?.leaving&&
     (f?.seat?.sit>.98||this.walk.trip.motion.weights.sit_ledge>.98)
 }
 describe(){
   const {trip:w,market,tea}=this.walk,seat=this.env.sky.seating.current
   const party=tea.decor.companion
   return {who:party.waiting?'':(party.actor?.name||'').slice(0,80),
     place:seat?seat.place+' · '+seat.name:w.roof?.name||this.walk.name,weather:market.weather||'clear'}
 }
 allows(now){
   if(!this.active||!this.eco)return true
   if(now<this.next-.5)return false
   const step=1000/30
   this.next=this.next<now-step?now+step:this.next+step
   return true
 }
 frame(f){
   const ready=this.ready(f)
   if(this.button.hidden===ready)this.button.hidden=!ready
   if(!this.active)return
   if(!ready){this.end();return}
   const now=performance.now()
   f.cam=this.arc.frame(this.base,this.center,this.walk.trip.city,(now-this.last)/1000)
   this.last=now
   const {left,due,seconds}=this.timer.read()
   const text=elapsedText(left??seconds)+'　·　结束'
   if(this.now.textContent!==text)this.now.textContent=text
   if(due)this.end(true)
 }
 start(){
   if(!this.ready()||this.active)return
   const choices=el('nightPage').querySelector('[name=minutes]:checked')
   if(choices){this.minutes=+choices.value;this.eco=el('focusEco').checked}
   this.env.sound.unlock();this.env.close()
   this.walk.tea.dismiss();this.walk.hideTray()
   const {hero,cam}=this.walk.frame,a=this.walk.tea.decor.companion.actor
   const pair=a?.perched>.8&&!a.obscured
   const p=this.center=pair?blend(hero.p,[a.x,a.y,hero.p[2]],.5):hero.p.slice()
   this.base={...cam,p:cam.p.slice()}
   if(pair){
     this.base.yaw=angle(cam.p,p)
     this.base.pitch=tilt(cam.p,p)
   }
   this.info=this.describe()
   this.timer=new FocusTimer(this.minutes)
   this.next=0;this.last=performance.now();this.arc=new QuietArc()
   this.env.stage.dataset.focusing='1'
   this.now.textContent=elapsedText(this.minutes*60)+'　·　结束'
   this.now.hidden=false;this.now.focus({preventScroll:true})
 }
 end(done=false){
   if(!this.timer)return
   const {seconds}=this.timer.read()
   this.timer=null;this.now.hidden=true;delete this.env.stage.dataset.focusing
   if(done)this.env.sound.play('bell')
   const t=this.ticket=ticketFor(this.info,seconds)
   const who=t.who?escape(t.who)+'　·　':''
   const line=done?'辛苦啦，抬头看看今晚的月亮吧。':'这段安静的时光，留给今晚的我们。'
   this.env.page('focusTicket',heading(done?'这一轮结束了':'稍作休息')+
     '<div class="quietPage"><p>'+who+line+'</p>'+stub(t)+'<div class="quietBar">'+
     sub('focus/save','存入手帐',true)+sub('focus/again','再来一轮')+sub('close','回到座位')+
     '</div><small role="status" id="focusNote"></small></div>')
 }
 async save(){
   const t=this.ticket,b=el('nightPage').querySelector('[data-night="focus/save"]')
   if(!t||!b||b.disabled)return
   b.disabled=true
   let ok=false
   try{ok=await this.walk.tea.commit({type:'focus',ticket:t})}catch{}
   if(!b.isConnected)return
   b.disabled=!ok
   if(ok)b.textContent='已存入手帐'
   el('focusNote').textContent=ok?'在「夜游手帐 → 专注票根」中重温。':'保存未完成，稍后可以再试。'
 }
 sample(walking){
   const now=performance.now()
   if(now<this.nextSample)return
   this.nextSample=now+300
   const {market,trip:w}=this.walk,{state}=this.mixer
   if((walking||this.env.inAir())&&state.unlocked.length<tracks.length){
     const p=walking?w.p:this.env.pilot.p
     let changed=unlockSounds(state,this.env.sky.seating.current?.spot||'',market.weather)
     for(const site of w.list){
       if(flat(p,site.p)<8&&Math.abs(p[2]-site.p[2])<17)
         changed=unlockSounds(state,site.id,market.weather)||changed
     }
     if(Object.values(market.sites).some(s=>flat(p,s.p)<6&&Math.abs(p[2]-s.p[2])<14))
       changed=unlockSounds(state,'market',market.weather)||changed
     if(changed)storeMix(state)
   }
   this.mixer.sync()
 }
 bank(){
   const {state}=this.mixer
   return '<section class="soundBank"><div class="quietBar"><b>城市声景　'+state.unlocked.length+' / 6</b>'+
     sub('soundscape/rain_tea','雨夜茶室')+sub('soundscape/breeze','晴风屋檐')+sub('soundscape/mute','静音')+
     '</div><div class="mixRows">'+tracks.map(t=>{
       const open=state.unlocked.includes(t.id),v=Math.round(state.volumes[t.id]*100)
       return '<label'+(open?'':' class="mixLocked"')+'><span>'+t.name+'</span><input type="range" min="0" max="100" value="'+v+
         '" aria-label="'+t.name+'" data-track="'+t.id+'"'+(open?'':' disabled')+'><output>'+(open?v+'%':'到访'+t.hint)+'</output></label>'
     }).join('')+'</div><div class="quietBar"><small>预设只混合已收集的声音。静音仅关闭这六轨。</small>'+
     sub('soundscape/sound',this.env.sound.enabled?'游戏声音已开':'开启游戏声音')+'</div></section>'
 }
 bind(){
   for(const slider of el('nightPage').querySelectorAll('[data-track]:enabled')){
     slider.oninput=()=>{
       this.env.sound.unlock()
       this.mixer.set(slider.dataset.track,+slider.value/100)
       slider.nextElementSibling.textContent=slider.value+'%'
       this.mixer.sync()
     }
     slider.onchange=()=>storeMix(this.mixer.state)
   }
 }
 panel(seated){
   this.walk.hideTray();this.walk.tea.dismiss()
   const choices=modes.map(n=>'<label><input type="radio" name="minutes" value="'+n+'"'+(this.minutes===n?' checked':'')+
     '><span>'+(n?n+' 分钟':'无计时')+'</span></label>').join('')
   this.env.page(seated?'focus':'soundscape',heading(seated?'静坐伴陪':'听见月读','close',seated?'同一片月色':'城市声景')+
     '<div class="quietPage">'+(seated?'<p>'+describe(this.describe())+'</p><div class="quietChoice">'+choices+
       '</div><div class="quietBar"><label><input id="focusEco" type="checkbox"'+(this.eco?' checked':'')+'> 省电帧率 30 fps</label>'+
       sub('focus/start','开始静坐',true)+'</div>':'<p>路过景点，收集当地的声音。找个座位或在屋檐坐下，还能和旅伴一起静坐。</p>')+
     this.bank()+this.link()+'</div>')
   this.bind()
 }
 command(key,arg){
   if(key==='soundscape'){
     if(!arg)return this.panel(false)
     const {sound,toggleSound}=this.env
     if(arg==='sound'){toggleSound();this.walk.displaySound()}
     else{sound.unlock();this.mixer.preset(arg);storeMix(this.mixer.state)}
     this.mixer.sync()
     const bank=el('nightPage').querySelector('.soundBank')
     if(bank){bank.outerHTML=this.bank();this.bind()}
     return
   }
   if(arg==='tickets'){
     const list=this.tickets
     return this.env.page('focusTickets',heading('专注票根','close','最近 '+list.length+' 张 · 保留 60 张')+
       '<div class="quietPage">'+list.map(stub).join('')+'</div>')
   }
   if(arg==='save')return this.save()
   if(arg==='start'||arg==='again')return this.start()
   if(this.ready())this.panel(true)
 }
}
