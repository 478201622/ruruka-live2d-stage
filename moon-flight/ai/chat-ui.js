import {ChatView} from './chat-view.js'
import {ChatAdapter,replyNames,sessionId,validLanguages} from './client.js'
import {openTopic,forgetTopic} from './topic.js'
import {ReplyAudio} from './speech.js'
import {snapshot,WalkContext} from './context.js'
import {FrameRequest,visionModes,wantsVision} from './vision.js'
import {exportMemory,changeMemory,clearMemory,saveMemory,compactMemory} from './memory.js'
import {dayKey} from '../stalls/omikuji.js'
import {inscribe} from './inscription.js'

const languageKey='moon.flight.chat.languages.v1'
const languageChoices=Object.entries(replyNames).map(([code,name])=>`<option value="${code}">${name}</option>`).join('')
function setupLanguages(chat){
 const first=chat.find('#mcFirst'),second=chat.find('#mcSecond')
 let saved
 try{saved=JSON.parse(localStorage.getItem(languageKey))}catch{}
 function sync(keys){
   chat.languages=keys
   first.value=keys[0]
   for(const option of second.options)option.disabled=option.value===first.value
   second.value=keys[1]||''
 }
 sync(validLanguages(saved)?saved:['zh','ja'])
 function change(){
   const other=second.value===first.value?chat.languages[0]:second.value
   sync(other?[first.value,other]:[first.value])
   try{localStorage.setItem(languageKey,JSON.stringify(chat.languages))}catch{}
   chat.audio.refresh()
 }
 first.onchange=second.onchange=change
}

const moon=`<svg viewBox="0 0 40 40" aria-hidden="true">
 <path d="M19 3 34 12v16l-15 9-15-9V12Z" fill="none" stroke="currentColor" opacity=".46"/>
 <path d="M20 8a11 11 0 1 0 10 16A11 11 0 0 1 20 8Zm6 0 1.7 5.2L33 15l-5.3 1.8L26 22l-1.8-5.2L19 15l5.2-1.8Z" fill="currentColor"/>
</svg>`
const panel=`<div class="mcBar" title="拖动标题栏移动，双击复位">
 ${moon}<div class="mcTitle"><strong id="mcTitle">露露卡</strong><span id="mcPlace"></span></div>
 <button data-chat-do="layout">画面内</button>
 <button data-chat-do="memory" aria-controls="mcJournal" aria-expanded="false">记忆</button>
 <button data-chat-do="topic" title="清除本机当前话题的最近 20 轮文字，保留游记">开启新话题</button>
 <button data-chat-do="close" aria-label="收起聊天" title="收起聊天 · Esc">×</button>
</div>
<div id="mcJournal" hidden>
 <div id="mcArchive"></div>
 <div class="mcTools">
  <button data-chat-do="pause"></button>
  <button data-chat-do="erase">清空记忆</button>
  <button data-chat-do="back">回到聊天</button>
 </div>
</div>
<div id="mcChat">
 <div id="mcPrefs">
  <div class="mcLanguages" role="group" aria-label="回复语言，最多两种">
   <label for="mcFirst">回复语言</label>
   <select id="mcFirst" aria-label="主要回复语言" title="主要回复语言">${languageChoices}</select>
   <span aria-hidden="true">＋</span>
   <select id="mcSecond" aria-label="对照语言" title="第二种语言，选无即为单语"><option value="">无</option>${languageChoices}</select>
  </div>
 </div>
 <div id="mcFeed">
  <button data-chat-do="expand" hidden>看全文 ↗</button>
  <div id="mcLog" role="log" aria-live="polite" aria-label="本次对话"></div>
 </div>
 <div class="mcStatus"><span id="mcStatus" role="status"></span><button data-chat-do="retry" hidden>重试</button></div>
 <div class="mcTools">
  <span>眼前画面</span>
  <div role="group" aria-label="附带游戏画面">${Object.entries(visionModes).map(([k,v])=>`<button data-chat-mode="${k}">${v}</button>`).join('')}</div>
  <button data-chat-do="voice" title="对话语音与 Tailscale 连接" aria-controls="mcAudioPane" aria-expanded="false">语音设置</button>
 </div>
 <div class="mcEdit">
  <textarea id="mcText" rows="2" placeholder="想和我聊些什么？" aria-label="给露露卡的话" maxlength="1200" autocapitalize="off" autocomplete="off" spellcheck="false"></textarea>
  <button data-chat-do="send"></button>
 </div>
 <div class="mcFoot"><span id="mcPlan"></span><span>/ 接话　Enter 发送　Esc 收起</span></div>
</div>`

function line(parent,text,tag='p'){
 const child=document.createElement(tag)
 child.textContent=text
 parent.append(child)
 return child
}
function caption(parent,reply){
 for(const [index,code] of reply.languages.entries()){
   if(reply[code])line(parent,reply[code],index?'small':'p').lang=code==='zh'?'zh-CN':code
 }
}

export class MoonChat{
 constructor(walk,{react=q=>walk.motion?.react(q)}={}){
   this.walk=walk
   this.env=walk.env
   this.react=react
   this.client=new ChatAdapter()
   this.shot=new FrameRequest()
   this.mode='auto'
   const root=this.root=document.createElement('aside')
   root.id='moonChat'
   root.hidden=true
   root.setAttribute('aria-labelledby','mcTitle')
   root.setAttribute('role','region')
   root.innerHTML=panel
   const echo=this.echo=document.createElement('div')
   echo.id='moonChatEcho'
   echo.hidden=true
   this.env.stage.append(root,echo)
   this.input=this.find('#mcText')
   this.log=this.find('#mcLog')
   setupLanguages(this)
   this.audio=new ReplyAudio(this)
   this.display=new ChatView(this)
   root.addEventListener('click',e=>{
     e.stopPropagation()
     const button=e.target.closest('button')
     if(button&&!button.disabled)this.command(button.dataset)
     if(e.detail&&button===document.activeElement)button.blur()
   })
   for(const event of ['pointerdown','pointerup','wheel'])root.addEventListener(event,e=>e.stopPropagation())
   root.addEventListener('keydown',e=>{
     e.stopPropagation()
     if(e.isComposing||e.keyCode===229)return
     if(e.key==='Escape'){
       e.preventDefault()
       if(!e.repeat)this.back()
     }else if(e.target===this.input&&e.key==='Enter'&&!e.shiftKey){
       e.preventDefault()
       if(!e.repeat)this.send()
     }
   })
   // Return movement to the game on any click outside the chat. Key-up
   // must reach the game even if a held movement key was released here.
   window.addEventListener('pointerdown',e=>{
     if(this.active&&!root.contains(e.target))this.releaseFocus()
   },true)
   window.addEventListener('keydown',e=>{
     if(!this.active||e.key!=='Escape'||e.isComposing||e.defaultPrevented||root.contains(e.target)||
       document.querySelector('dialog[open],#outfitPanel:not([hidden])'))return
     e.preventDefault()
     e.stopImmediatePropagation()
     if(!e.repeat)this.back()
   },true)
   this.input.addEventListener('input',()=>this.controls())
   addEventListener('storage',event=>{
     // A second open tab must not restore discarded text on its next send.
     if(!this.topic?.key||event.key!==this.topic.key||event.newValue!==null)return
     this.cancel()
     this.client.finish()
     this.topic.rounds.length=0
     this.newPage(true)
     this.controls()
     this.status('已在另一个窗口开启新话题。')
   })
   addEventListener('pagehide',e=>{this.resume=e.persisted&&!!this.visit;this.leave()})
   addEventListener('pageshow',e=>{if(e.persisted&&this.resume)this.enter()})
   document.addEventListener('visibilitychange',()=>{if(document.hidden)this.flush()})
 }
 get active(){return !this.root.hidden}
 get typing(){return this.active&&this.root.contains(document.activeElement)&&document.activeElement.matches('textarea,input,select')}
 get pauseRemarks(){
   return this.typing||this.audio.current||this.pending||!this.echo.hidden||
     (this.active&&this.reply&&Date.now()-this.reply.at<8000)
 }
 back(){
   if(this.audio.active)this.audio.view(false)
   else if(this.journal)this.showMemory(false)
   else this.close()
 }
 releaseFocus(){
   if(this.root.contains(document.activeElement))document.activeElement.blur()
 }
 find(s){return this.root.querySelector(s)}
 button(k){return this.find('[data-chat-do="'+k+'"]')}
 enter(){
   if(this.visit)return
   // A visit belongs to the travel journal. Chat only acquires a
   // transport session on send, and may outlive many visits.
   const id=sessionId()
   const visit=this.visit={id,date:dayKey(),state:new WalkContext(),next:0}
   this.newPage()
   this.memory=undefined
   this.resume=false
   this.loading=exportMemory().then(data=>{if(this.visit===visit)this.memory=data})
 }
 leave(){
   if(!this.visit)return Promise.resolve()
   this.cancel()
   this.close()
   this.hideEcho()
   this.audio.reset()
   this.dropLink?.()
   this.client.finish()
   this.check=null
   this.health=null
   this.topic=null
   const pending=this.flush()
   this.visit=null
   this.unread=false
   this.find('#mcArchive').replaceChildren()
   this.log.replaceChildren()
   this.input.value=''
   this.reply=null
   this.memory=undefined
   return pending
 }
 flush(note){
   const v=this.visit
   if(!v||this.memory?.enabled===false)return Promise.resolve()
   const text=v.state.summary()
   if(!note&&(!text||text===v.saved))return v.pending||this.loading
   v.saved=text
   const trip=text?{id:v.id,date:v.date,text}:null
   v.pending=saveMemory({trip,note}).then(data=>{
     if(this.visit!==v)return
     this.memory=data
   })
   return v.pending
 }
 note(text){this.visit?.state.note(text);this.flush()}
 photo(name){this.visit?.state.photo(name);this.flush()}
 sample(){
   const v=this.visit
   const state=v.state.update(snapshot(this.walk))
   if(this.active){
     const where=state.roof||state.place,el=this.find('#mcPlace')
     if(el.textContent!==where)el.textContent=where
   }
   return state
 }
 onFrame(hero){
   const v=this.visit
   if(!v)return
   this.shot.render(this.env.canvas)
   this.display.project(hero)
   const now=performance.now()
   if(now<v.next)return
   v.next=now+750
   this.sample()
   this.flush()
   if(this.active)this.controls()
 }
 toggle(){this.active?this.close():this.open()}
 open(focus=true){
   if(this.active){
     if(!focus)return
     if(this.audio.active)this.audio.view(false)
     if(this.journal)this.showMemory(false)
     this.input.focus({preventScroll:true})
     return
   }
   this.enter()
   this.hideEcho()
   this.root.hidden=false
   this.unread=false
   this.sample()
   this.showMemory(false,focus)
   // A background reply still owns the request slot and its connection.
   if(!this.pending&&!this.check)this.connect()
   // Keep online play independent of optional personal chat. No probe,
   // network address or authorization dialog on the title or during entry.
   if(!this.client.url&&!this.linkRequested&&location.protocol==='https:'){
     this.linkRequested=true
     import('./link.js').then(({offerLink})=>offerLink(this)).catch(()=>{
       this.linkRequested=false
       if(this.active)this.status('私人聊天暂时无法使用，可收起聊天继续游玩。')
     })
   }
 }
 close(){
   if(!this.active)return
   const latest=this.audio.current?.item.reply||this.reply
   const echo=!this.pending&&!this.journal&&latest&&(this.audio.current||Date.now()-latest.at<15000)
   // Hiding the UI never cancels a screenshot, model request or voice.
   this.audio.view(false)
   this.journal=false
   this.releaseFocus()
   this.root.hidden=true
   delete this.env.stage.dataset.chat
   if(echo)this.showEcho(latest)
 }
 showEcho(reply){
   this.hideEcho()
   caption(this.echo,reply)
   this.echo.hidden=false
   const finish=()=>{
     if(this.audio.current)this.echoTimer=setTimeout(finish,1250)
     else this.hideEcho()
   }
   this.echoTimer=setTimeout(finish,5000)
   this.reply=null
 }
 hideEcho(){clearTimeout(this.echoTimer);this.echo.hidden=true;this.echo.replaceChildren()}
 newPage(keepDraft=false){
   this.replay=false
   this.lastReplyTime=0
   this.audio.reset()
   this.reply=null
   this.unread=false
   this.hideEcho()
   this.log.replaceChildren()
   if(!keepDraft)this.input.value=''
   this.greeting=this.row('intro')
   line(this.greeting,'聊聊刚才的风景吧。','strong')
   line(this.greeting,this.client.url&&!this.dropLink?
     '发送时，本机服务会收到你的文字和游戏状态。首条会带上已启用的记忆，模型可能联网。':
     '游玩无需登录。聊天使用所连电脑的模型额度，每次附游戏状态，首条附已启用的记忆。')
   line(this.greeting,'问景、登顶或拍到风物时会自动附图，选「仅文字」可关闭。')
   line(this.greeting,'重连同一主机续聊最近 20 轮。开新话题即清除。')
 }
 restoreTopic(topic){
   this.topic=topic
   if(!topic.rounds.length)return ''
   this.greeting.remove()
   for(const entry of topic.rounds){
     line(this.row('user'),entry.message)
     caption(this.row('reply'),entry)
   }
   // No playable voice, animation, fresh bubble or unread event on restore.
   this.display.latest()
   return '已恢复上次话题 · 最近 '+topic.rounds.length+' 轮'
 }
 clearTopic(){
   this.cancel()
   this.client.finish()
   const cleared=forgetTopic(this.topic)
   this.newPage()
   this.storageNotice=cleared?'':'浏览器未能清除记录，请检查站点存储。'
 }
 get captionReady(){
   return !!(this.health?.available&&this.health.vision&&this.client.url&&!this.pending)
 }
 async caption(trip,bitmap,signal){
   if(!this.captionReady)return ''
   return inscribe({client:this.client,trip,bitmap,languages:[...this.languages],signal})
 }
 async connect(){
   const check=this.check={}
   this.health=null
   this.status(this.dropLink?'正在确认私人连接…':this.client.url?'正在查看本机服务…':'聊天为可选功能。')
   this.controls()
   const result=await this.client.health()
   if(this.check!==check)return
   let restored=''
   if(result.available&&!this.topic){
     const topic=await openTopic(this.topicHome||this.client.url)
     if(this.check!==check)return
     restored=this.restoreTopic(topic)
   }
   this.health=result
   this.check=null
   this.status(this.storageNotice||restored||(result.available?(result.vision?'':'当前服务只支持文字。'):result.reason))
   this.controls()
 }
 row(kind){
   const el=line(this.log,'','div')
   el.className='mcEntry '+kind
   return el
 }
 status(text){
   this.find('#mcStatus').textContent=text
   this.button('retry').hidden=!!(this.health?.available||this.health?.static||this.check)
 }
 get image(){
   return this.health?.vision&&wantsVision(this.mode,this.input.value,this.visit?.state.recentUntil>Date.now())
 }
 controls(){
   const busy=!!this.pending,ok=this.health?.available
   const send=this.button('send')
   send.disabled=!busy&&(!ok||!this.input.value.trim())
   send.textContent=busy?'取消':'发送'
   const hint=busy?'等待回复中，可以先写下一句…':this.display.inline?'按 / 接话，或点这里输入':'想和我聊些什么？'
   if(this.input.placeholder!==hint)this.input.placeholder=hint
   send.classList.toggle('mcCancel',busy)
   this.button('memory').disabled=busy
   this.button('topic').disabled=!!this.check
   this.audio.refresh()
   for(const b of this.root.querySelectorAll('[data-chat-mode]')){
     b.disabled=busy||!this.health?.vision
     b.setAttribute('aria-pressed',b.dataset.chatMode===(this.health?.vision?this.mode:'text'))
   }
   const plan=this.find('#mcPlan')
   const text=busy?'正在回复 · 可继续游玩':!ok?(this.client.url?'等待聊天服务':'未连接 · 游玩不受影响'):this.image?'下条将附游戏画面':'下条不附画面'
   if(plan.textContent!==text)plan.textContent=text
   this.root.classList.toggle('mcImage',!!this.image)
 }
 cancel(){
   const task=this.pending
   if(!task)return
   this.pending=null
   if(task.submitted)this.replay=true
   this.shot.cancel()
   this.client.cancel()
   task.row.remove()
   task.thinking.remove()
   this.respond(task,null)
   if(!this.input.value)this.input.value=task.draft
   this.status(this.input.value===task.draft?'已停止等待，原话仍在输入框。':'已停止等待，保留了正在写的下一句。')
   this.controls()
 }
 respond(task,result){
   // A late response must not stop a newer walk, cast, landing or player pose.
   const m=task.motion
   if(m&&m.emotion!=='think')return
   if(m&&m!==this.walk.motion){m.emotion='';return}
   const pilot=this.env.pilot
   const moving=this.env.inAir()?pilot.action||pilot.ascent||pilot.landing||pilot.speed>.1:this.walk.trip.amount>.03
   const busy=moving||m?.action||m?.holding||this.env.sky.rod.active||!this.active
   this.react(result?{emotion:result.emotion,pose:busy?'keep':result.pose}:null)
 }
 async send(){
   const message=this.input.value.trim()
   if(!this.active||this.journal||this.pending||!message||!this.health?.available)return
   // Freeze the choice displayed before pressing send. An unseen change of
   // scenery during the request must not attach a picture retroactively.
   const include=this.root.classList.contains('mcImage')
   const now=this.sample(),languages=this.languages
   const turn=this.client.turn
   const needsContext=!turn||this.health.driver!=='agy_cli'||this.replay||Date.now()-this.lastReplyTime>=900000
   const context=needsContext&&this.topic?this.topic.context(now,turn):now
   const task=this.pending={row:this.row('user'),thinking:this.row('thinking'),draft:this.input.value,motion:this.walk.motion}
   this.input.value=''
   line(task.row,message)
   line(task.thinking,'正在想…')
   this.audio.stop()
   this.releaseFocus()
   this.react({emotion:'think',pose:'keep'})
   this.status('')
   this.controls()
   this.display.latest()
   try{
     const image=include?await this.shot.take():''
     if(this.pending!==task)return
     const v=this.visit
     let memory
     if(!this.client.turn){
       // Another tab may just have cleared or paused memory.
       await (v.pending||this.loading)
       if(this.pending!==task)return
       const data=await exportMemory()
       if(this.pending!==task)return
       this.memory=data
       memory=compactMemory(data,v.id)
     }
     if(include&&!image)this.status('画面暂时不可用，这次只发文字。')
     line(task.row,image?'已附游戏画面':'未附画面','small')
     this.display.latest()
     v.state.recentUntil=0
     task.submitted=true
     const result=await this.client.send({message,context,image,memory,languages})
     if(this.pending!==task)return
     this.pending=null
     this.greeting.remove()
     task.thinking.remove()
     this.reply={at:Date.now(),languages,zh:result.zh,ja:result.ja,en:result.en,voiceId:result.voiceId,emotion:result.emotion}
     const row=this.row('reply')
     caption(row,this.reply)
     this.replay=!!image||result.rolled
     this.lastReplyTime=this.reply.at
     this.topic?.append(message,this.reply)
     if(this.topic&&!this.topic.persisted)this.status('浏览器存储不可用，本次话题仅在当前页面保留。')
     this.flush(result.memory_note)
     this.controls()
     this.respond(task,result)
     this.audio.attach(row,this.reply)
     this.display.latest()
     if(!this.active){
       this.unread=true
       this.showEcho(this.reply)
     }
   }catch(e){
     if(this.pending!==task)return
     this.cancel()
     if(e.code==='service')this.health={available:false}
     this.status(e.message)
     this.controls()
   }
 }
 command({chatDo:k,chatMode:mode}){
   if(mode){this.mode=mode;this.controls();this.input.focus();return}
   if(k==='layout'||k==='expand')return this.display.switch()
   if(k==='send')return this.pending?this.cancel():this.send()
   if(k==='close')return this.close()
   if(k==='retry')return this.connect()
   if(k==='voice')return this.audio.view(true)
   if(k==='topic'){
     this.clearTopic()
     this.react(null)
     this.showMemory(false)
     this.connect()
   }
   if(k==='back'||k==='memory')this.showMemory(k==='memory'&&!this.journal)
   if(k==='erase'||k==='pause')this.editMemory(k)
 }
 async showMemory(show,focus=true){
   this.audio.view(false)
   this.journal=show
   this.display.sync()
   if(!show)this.find('#mcArchive').replaceChildren()
   this.find('#mcChat').hidden=show
   this.find('#mcJournal').hidden=!show
   this.button('memory').setAttribute('aria-expanded',show)
   this.eraseArmed=false
   if(!show){
     this.controls()
     this.display.latest()
     if(focus)this.input.focus({preventScroll:true})
     return
   }
   this.showJournal()
   const visit=this.visit
   await this.flush()
   const data=await exportMemory()
   if(this.visit!==visit||!this.journal||this.editing)return
   this.memory=data
   this.showJournal()
 }
 showJournal(){
   const data=this.memory,body=this.find('#mcArchive')
   body.replaceChildren()
   const erase=this.button('erase'),pause=this.button('pause')
   pause.disabled=erase.disabled=!data
   erase.textContent=this.eraseArmed?'确认清空':'清空记忆'
   pause.textContent=data?.enabled?'暂停记忆':'开启记忆'
   if(!data){
     line(body,data===undefined?'正在翻阅游记…':'浏览器存储不可用，本次不保留记忆。')
     return
   }
   line(body,this.eraseArmed?'将删除当前话题、全部游记和事实，暂停记忆。':
     data.enabled?'新会话首条会附上精选事实和最近五次游记。':
     '已暂停游记和事实。下个新话题不会附带这些记忆。','p')
   line(body,'当前话题单独保留最近 20 轮文字，不随存档导出。点「开启新话题」清除。','small')
   line(body,'记得的小事 · '+data.facts.length,'strong')
   if(!data.facts.length)line(body,'还没有留下小事。','small')
   for(const fact of data.facts.slice().reverse())line(body,fact)
   line(body,'月读游记 · '+data.trips.length,'strong')
   for(const {id,date,text} of data.trips.slice(-6).reverse()){
     line(body,id===this.visit.id?date+' · 本次出游':date,'small')
     line(body,text)
   }
   body.scrollTop=0
 }
 async editMemory(k){
   if(!this.memory||this.editing)return
   if(k==='erase'&&!this.eraseArmed){
     this.eraseArmed=true
     this.showJournal()
     return
   }
   const v=this.visit
   this.editing=true
   const data=k==='erase'?await clearMemory():await changeMemory(!this.memory.enabled)
   this.editing=false
   if(this.visit!==v)return
   this.memory=data
   this.eraseArmed=false
   if(data){
     v.state=new WalkContext()
     v.saved=''
     this.sample()
     if(k==='erase')this.clearTopic()
   }
   this.showJournal()
 }
}
