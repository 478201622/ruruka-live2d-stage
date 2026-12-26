import {installLink} from './desktop.js'

const glyph='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 9v2m4-6v10M10 2v16m4-12v8m4-6v4"/></svg>'
const template=`<div class="mcVoiceTop">
 <button data-audio-back aria-label="返回聊天">‹　聊天</button><strong>语音与连接</strong>
</div>
<div class="mcListen">
 <div class="mcVoiceRow"><strong>${glyph} 对话语音</strong>
  <button type="button" id="mcVoiceSwitch" role="switch" aria-checked="true" aria-label="对话语音"><span>开</span><i></i></button>
 </div>
 <div class="mcChoice" role="group" aria-label="播放方式">
  <button data-say="manual">点击播放</button><button data-say="auto">自动播放</button>
 </div>
 <p id="mcVoiceHint"></p>
 <div class="mcVoiceRow" id="mcVoiceService" hidden>
  <button data-voice-source="role">角色日语</button><button data-voice-source="local">系统朗读</button>
 </div>
 <button id="mcUnmute" hidden>打开游戏声音</button>
</div>
<div class="mcTail">
 <div class="mcVoiceRow"><strong>私人连接</strong><span id="mcLinkState"></span></div>
 <p data-tail-note>两台电脑都要在 Tailscale 客户端里连接同一账号。</p>
 <a class="mcTailOpen" data-tail-open><i aria-hidden="true"></i>打开 Tailscale <span>↗</span></a>
 <details><summary>Windows 首次设置</summary>
  <p>能直接打开就无需设置。先<a href="https://tailscale.com/download/windows" target="_blank" rel="noreferrer noopener">安装官方客户端</a>。确认安装在下方位置，再下载并双击设置文件，按提示导入。</p>
  <code>C:\\Program Files\\Tailscale\\tailscale-ipn.exe</code>
  <button data-tail-setup>下载快捷方式设置 · .reg</button>
  <p>仅为当前用户登记 moonflight-tailscale 链接，固定打开上述程序。其他安装位置请从开始菜单启动。</p>
 </details>
</div>`

function systemVoices(){
 const map=new Map()
 for(const v of window.speechSynthesis?.getVoices?.()||[]){
   const key=v.lang.split(/[-_]/)[0].toLowerCase()
   if(v.localService===true&&!map.has(key))map.set(key,v)
 }
 return map
}

export class ReplyAudio{
 constructor(chat){
   this.chat=chat
   this.sound=chat.env.sound
   this.mode='manual'
   this.enabled=true
   this.source='role'
   this.current=null
   this.lines=[]
   this.voices=systemVoices()
   const pane=this.pane=document.createElement('section')
   pane.id='mcAudioPane';pane.hidden=true;pane.innerHTML=template
   chat.root.append(pane)
   installLink(pane)
   this.find=s=>pane.querySelector(s)
   this.toggle=this.find('#mcVoiceSwitch')
   this.toggle.onclick=()=>{
     this.enabled=!this.enabled
     if(!this.enabled)this.stop()
     this.refresh()
   }
   this.find('[data-audio-back]').onclick=()=>this.view(false)
   this.find('#mcUnmute').onclick=()=>{
     if(!this.sound.enabled)this.chat.env.toggleSound()
     this.sound.unlock()
     this.refresh()
   }
   for(const b of pane.querySelectorAll('[data-say]'))b.onclick=()=>{
     this.mode=b.dataset.say;this.enabled=true
     this.sound.unlock()
     this.refresh()
   }
   for(const b of pane.querySelectorAll('[data-voice-source]'))b.onclick=()=>{
     this.stop();this.source=b.dataset.voiceSource;this.refresh()
   }
   window.speechSynthesis?.addEventListener?.('voiceschanged',()=>{this.voices=systemVoices();this.refresh()})
   this.sound.onQuiet(()=>this.stop())
   this.refresh()
 }
 localVoice(reply){
   const keys=reply?.languages||this.chat.languages
   const code=keys.find(k=>this.voices.has(k)&&(!reply||reply[k]))
   return code&&{voice:this.voices.get(code),code}
 }
 get active(){return !this.pane.hidden}
 get role(){return !!this.chat.health?.voice&&this.source!=='local'}
 get automatic(){return this.enabled&&this.mode==='auto'&&this.sound.enabled}
 view(on){
   if(on===this.active)return
   this.pane.hidden=!on
   this.chat.root.classList.toggle('mcAudioView',on)
   this.chat.button('voice').setAttribute('aria-expanded',on)
   this.chat.display.sync()
   if(on){
     this.find('details').open=false
     this.pane.scrollTop=0
     this.voices=systemVoices()
     this.refresh()
     this.find('[data-audio-back]').focus()
   }else if(this.chat.active)this.chat.input.focus()
 }
 reset(){
   this.stop()
   for(const item of this.lines)item.button.remove()
   this.lines.length=0
   this.mode='manual'
   this.source='role'
   this.view(false)
   this.refresh()
 }
 refresh(){
   const {chat}=this
   const available=!!chat.health?.available
   const toggle=this.toggle
   toggle.setAttribute('aria-checked',this.enabled)
   toggle.firstChild.textContent=this.enabled?'开':'关'
   const quick=chat.button('voice')
   const state=!this.enabled?'关':this.mode==='auto'?'自动':'点播'
   const label=available?'语音 · '+state:'语音设置'
   if(quick.textContent!==label)quick.textContent=label
   this.find('#mcUnmute').hidden=this.sound.enabled
   for(const b of this.pane.querySelectorAll('[data-say]')){
     b.setAttribute('aria-pressed',this.enabled&&b.dataset.say===this.mode)
     b.disabled=!this.enabled
   }
   const selector=this.find('#mcVoiceService')
   const japanese=chat.languages.includes('ja'),local=this.localVoice()
   selector.hidden=!(chat.health?.voice&&japanese&&(local||this.source==='local'))
   for(const b of selector.querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.voiceSource===this.source)
   const note=this.find('#mcVoiceHint')
   note.textContent=!this.enabled?'已关闭对话语音，只显示字幕。':
      !available?'连接自己的电脑后，可点播每条回复。':
      this.role&&japanese?(this.mode==='auto'?'新回复会自动播放，收起聊天仍可边走边听。':'点击回复下的播放键即可听到日语。')+' 仅将日语台词交给 MiniMax 合成，使用语音额度。':
      local?'当前使用本机离线语音 · '+local.voice.lang:
      '本机没有匹配的离线语音。'+(!japanese&&chat.health?.voice?'选择日语后可以播放角色语音。':'保留文字回复。')
   this.find('#mcLinkState').textContent=available?(chat.dropLink?'私网已连接':'本机已连接'):'未连接'
   for(const item of this.lines)this.paint(item)
 }
 paint(item){
   const {button,reply}=item
   const live=this.current?.item===item
   const remote=this.role&&reply.voiceId
   const ready=remote?!!item.data:item.heard
   const available=this.chat.health?.available
   button.hidden=!this.enabled||!(remote||this.localVoice(reply))
   button.disabled=!available||!!this.chat.pending
   const phase=live?(this.current.started?'playing':'waiting'):'idle'
   const text=live?(this.current.started?'停止':'取消合成'):!this.sound.enabled?'开声音播放':ready?'重播':remote?'播放日语':'系统朗读'
   if(button.dataset.phase!==phase)button.dataset.phase=phase
   if(button.lastChild.textContent!==text)button.lastChild.textContent=text
   button.title=live?'停止这条语音':remote?(ready?'重播已合成的语音':'由 MiniMax 合成这句日语，使用语音额度'):'使用设备上的离线语音'
 }
 attach(row,reply){
   const button=document.createElement('button')
   button.type='button';button.className='mcPlay'
   button.innerHTML=glyph+'<span></span>'
   const item={reply,button}
   button.onclick=()=>this.play(item)
   row.append(button)
   this.lines.push(item)
   if(this.lines.length>40){
     const old=this.lines.shift()
     old.button.remove();old.data=null
   }
   this.paint(item)
   if(this.automatic&&!button.hidden&&!this.sound.paused)this.play(item,true)
 }
 stop(){
   const job=this.current
   if(!job)return
   this.current=null
   clearTimeout(job.timer)
   job.ctl.abort()
   if(job.speech)window.speechSynthesis?.cancel()
   if(this.sound.clip==='dialogue')this.sound.silence()
   this.paint(job.item)
 }
 async play(item,auto=false){
   const same=this.current?.item===item
   this.stop()
   const {chat,sound}=this
   if(same||!this.enabled||!chat.health?.available||chat.pending||document.hidden)return
   if(!sound.enabled&&!auto)chat.env.toggleSound()
   if(!sound.enabled)return
   sound.unlock()
   const job=this.current={item,ctl:new AbortController()}
   const live=()=>this.current===job
   const done=()=>{
     if(!live())return
     clearTimeout(job.timer);this.current=null
     this.paint(item)
   }
   const fail=reason=>{if(live()){this.stop();chat.status(reason)}}
   const {reply}=item
   const start=()=>{
     job.started=true;item.heard=true
     if(!auto)chat.react({emotion:reply.emotion,pose:'keep'})
     this.paint(item)
   }
   this.paint(item)
   if(!auto)chat.status('')
   if(!this.role||!reply.voiceId){
     const local=this.localVoice(reply)
     const v=local?.voice,text=local&&reply[local.code]
     if(!text){done();return}
     try{
       const speak=job.speech=new SpeechSynthesisUtterance(text)
       speak.voice=v;speak.lang=v.lang;speak.onend=done
       speak.onerror=()=>fail('设备朗读暂不可用。')
       start();window.speechSynthesis.speak(speak)
     }catch{fail('设备朗读暂不可用。')}
     return
   }
   try{
     job.timer=setTimeout(()=>fail('语音准备超时，文字已保留。'),30000)
     const data=item.data||await chat.client.audio(reply.voiceId,job.ctl.signal)
     if(!live())return
     if(!sound.context)throw Error()
     const buffer=await sound.context.decodeAudioData(data.slice(0))
     if(!live())return
     clearTimeout(job.timer)
     item.data=data
     if(!sound.dialogue(buffer,done)){
       fail('请先打开游戏声音，再点播放。')
       return
     }
     start()
   }catch(e){fail(e.code==='tts'?e.message:'语音未能播放，点击可重试。')}
 }
}
