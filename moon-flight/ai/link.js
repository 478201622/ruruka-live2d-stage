// Optional private connection for one GitHub Pages project. No endpoint is read
// from links, model output or world saves. An explicitly remembered address
// only prefills the field. Opening the approved origin requires a trusted click.
export function privateOrigin(input){
 const m=/^(?:https:\/\/)?([a-z\d][a-z\d-]{0,62}\.[a-z\d][a-z\d-]{0,62}\.ts\.net)(?::8443)?\/?$/i.exec(String(input).trim())
 return m?'https://'+m[1].toLowerCase()+':8443':''
}

export function offerLink(chat){
 if(location.origin!=='https://478201622.github.io'||!location.pathname.startsWith('/ruruka-live2d-stage/moon-flight/')||window!==top)return
 const wrap=document.createElement('div')
 wrap.className='mcTools homeLink'
 wrap.innerHTML='<input type="text" maxlength="152" aria-label="本机的 Tailscale 地址" placeholder="粘贴家中电脑的 .ts.net 地址" spellcheck="false" autocomplete="off"><span hidden></span><button type="button">连接电脑</button>'
 chat.find('#mcFeed').before(wrap)
 const field=wrap.querySelector('input'),label=wrap.querySelector('span'),btn=wrap.querySelector('button')
 label.setAttribute('aria-live','polite')
 const idle='两台电脑都需在 Tailscale 客户端连接同一账号。'
 const client=chat.client
 const original={health:client.health.bind(client),fetch:client.fetch,url:client.url}
 let current=null,seq=0
 const recall=document.createElement('div')
 recall.className='mcRecall'
 recall.innerHTML='<label><input id="mcRemember" type="checkbox">记住地址</label><button type="button" id="mcForget" aria-label="忘记地址" title="清除本浏览器保存的地址">清除</button><small role="status"></small>'
 chat.find('#mcPrefs').append(recall)
 const remember=recall.querySelector('input'),forget=recall.querySelector('button'),notice=recall.querySelector('small')
 const key='moon.flight.chat.home.v1'
 let saved=''
 try{saved=privateOrigin(localStorage.getItem(key)||'')}catch{}
 field.value=saved
 remember.checked=!!saved
 forget.hidden=!saved
 function persist(address){
   try{
     if(address)localStorage.setItem(key,address)
     else localStorage.removeItem(key)
     saved=address
     forget.hidden=!saved
     notice.textContent=''
   }catch{
     remember.checked=!!saved
     notice.textContent=address?'浏览器无法保存':'未能清除'
   }
 }
 remember.title='仅在本浏览器保存已确认的地址，每次连接仍需授权'
 remember.onchange=()=>{
   if(!remember.checked)persist('')
   else if(current?.channel)persist(current.home)
 }
 forget.onclick=()=>{
   const old=saved
   persist('')
   if(!saved){
     remember.checked=false
     if(privateOrigin(field.value)===old)field.value=''
   }
 }
 function drop(note='',leave=false){
   const c=current
   if(!c)return
   current=null
   clearInterval(c.watch)
   clearTimeout(c.limit)
   removeEventListener('message',c.hello)
   chat.cancel()
   chat.audio.reset()
   client.finish()
   chat.topicHome=''
   chat.topic=null
   if(!leave&&c.channel)chat.newPage(true)
   for(const r of c.waiting.values())r.reject(Error('已断开'))
   c.waiting.clear()
   if(c.channel){
     c.channel.postMessage({type:'bye'})
     c.channel.close()
   }
   // Once approved, the child has disowned its opener. It closes itself
   // on "bye". Trying to navigate or close it here is blocked by Chromium.
   if(!c.channel&&!c.peer.closed)c.peer.close()
   client.fetch=original.fetch
   client.url=original.url
   field.hidden=false
   label.hidden=true
   btn.textContent='连接电脑'
   chat.check=null
   chat.health={available:false,static:true,reason:idle}
   chat.status(note||(c.channel?'已断开，重连同一台电脑即可接着聊。':idle))
   chat.controls()
 }
 client.health=()=>current?.channel?original.health():Promise.resolve({available:false,static:true,reason:current?'请在新窗口确认。':idle})
 function send(c,init={},voice=false){
   const id=++seq
   const msg=init.body?{type:voice?'voice':'chat',body:JSON.parse(init.body),id}:{type:'health',id}
   if((current!==c&&!msg.body?.end)||!c.channel)return Promise.reject(Error('closed'))
   if(msg.body?.end){
     c.channel.postMessage(msg)
     return Promise.resolve()
   }
   return new Promise((resolve,reject)=>{
     if(init.signal?.aborted)return reject(Error('cancelled'))
     const cancel=()=>{
       c.waiting.delete(id)
       c.channel.postMessage({type:'cancel',id})
       reject(Error('cancelled'))
     }
     init.signal?.addEventListener('abort',cancel,{once:true})
     c.waiting.set(id,{reject,voice,done:r=>{
       init.signal?.removeEventListener('abort',cancel)
       resolve({ok:r.status===200,text:async()=>r.text,arrayBuffer:async()=>r.audio})
     }})
     c.channel.postMessage(msg)
   })
 }
 btn.addEventListener('click',event=>{
   if(!event.isTrusted)return
   if(current){drop();return}
   const home=privateOrigin(field.value)
   if(!home){chat.status('请填写自己电脑的完整私网主机名，格式为 电脑名.网络名.ts.net。');field.focus();return}
   const peer=window.open(home+'/connect','_blank','popup,width=470,height=550')
   if(!peer){chat.status('请允许本游戏打开授权窗口后再试。');return}
   field.hidden=true;label.hidden=false;label.title=home
   label.textContent='等待确认 · '+new URL(home).hostname
   btn.textContent='取消连接'
   const c=current={home,peer,waiting:new Map()}
   c.hello=e=>{
     if(e.origin!==home||e.source!==peer||current!==c||c.channel||peer.closed)return
     if(e.data?.type==='moon-hello-v1'){
       peer.postMessage({type:'moon-game-v1'},home)
       return
     }
     if(e.data?.type!=='moon-link-v1'||!e.ports[0])return
     removeEventListener('message',c.hello)
     clearTimeout(c.limit)
     c.channel=e.ports[0]
     field.value=c.home
     if(remember.checked)persist(c.home)
     c.channel.onmessage=({data})=>{
       if(current!==c||!data)return
       if(data.type==='bye'){drop();return}
       const r=c.waiting.get(data.id)
       if(!r||(r.voice&&data.status===200?!(data.audio instanceof ArrayBuffer):typeof data.text!=='string'))return
       c.waiting.delete(data.id)
       r.done(data)
     }
     // Only the successfully authorized host can restore its transcript.
     chat.topicHome=c.home
     chat.newPage(true)
     client.url=home+'/api/chat'
     client.fetch=(url,init)=>send(c,init,url===client.url+'/voice')
     chat.mode='text'
     label.textContent='私人连接 · '+new URL(home).host
     label.title=home
     btn.textContent='断开'
     chat.connect()
     if(chat.active&&chat.root.contains(document.activeElement))chat.input.focus()
   }
   addEventListener('message',c.hello)
   c.limit=setTimeout(()=>{if(current===c)drop('授权超时，请检查私网地址。')},90000)
   c.watch=setInterval(()=>{if(peer.closed&&current===c)drop('私网窗口已经关闭。')},650)
   chat.status('请在弹窗确认。超时请检查两端 Tailscale 是否已用同一账号连接。')
 })
 chat.dropLink=()=>drop('',true)
 if(chat.active)chat.connect()
}
