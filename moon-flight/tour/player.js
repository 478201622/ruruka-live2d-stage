import {forms} from '../fair/forms.js'
import {chimes} from '../chimes.js'
import {clamp,smooth} from '../sim.js'
import {chapters,duration,stamp} from './timeline.js'
import {narration} from './narration.js'

const $=id=>document.getElementById(id)
const theatre=$('theatre'),canvas=$('world'),toc=$('contents'),loading=$('loading')
const seek=$('seek'),track=$('track'),clock=$('clock'),tag=$('tag'),unlock=$('unlock')
const paths={
 play:'M6 4L20 12 6 20Z',pause:'M7 4H9V20H7ZM15 4H17V20H15Z',
 prev:'M5 5V19M19 5L8 12 19 19Z',next:'M19 5V19M5 5L16 12 5 19Z',
 volume:'M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 6Q25 12 19 18',
 mute:'M3 9H7L12 5V19L7 15H3ZM16 10L21 15M21 10L16 15',
 full:'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15',
 loop:'M3 11V9Q3 6 6 6H21L18 3M21 6L18 9M21 13V15Q21 18 18 18H3L6 21M3 18L6 15'
}
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>'
for(const name of ['prev','next','loop','full'])$(name).innerHTML=icon(name)
unlock.querySelector('i').innerHTML=icon('volume')
if(!document.fullscreenEnabled)$('full').hidden=true
const sound=chimes(true,false),voice=narration(sound,$('narration'))
voice.pause(true)
let time=0,active=-1,last=0,paused=false,loop=false,ended=false,pending=null
const invited=new URLSearchParams(location.search).has('invite')
const stops=['gate',null,'chime','pond','range','snack','fireworks','shore','tearoom','gate']
function writeBack(link){
 $('where').textContent=link?.textContent||'＿＿＿＿'
 $('answer').textContent=link?.dataset.hint||'选一处，和露露卡接着走。'
}
for(const link of $('places').children){
 link.onpointerenter=link.onfocus=()=>writeBack(link)
 link.onpointerleave=link.onblur=()=>writeBack()
}
function reply(){
 const show=ended||time>=594&&!loop
 if($('closing').hidden!==show)return
 $('closing').hidden=!show
 writeBack()
}
let showUntil=0,drag=false,menuResume=false,ready=false,redraw=false,muted=false
function wake(){
 showUntil=performance.now()+3200
 theatre.setAttribute('data-controls','')
}
function controls(){
 const on=paused||ended||drag||toc.open||performance.now()<showUntil||document.activeElement.matches(':focus-visible')&&document.activeElement!==document.body
 theatre.toggleAttribute('data-controls',on)
}
function speaker(){
 const audible=voice.enabled&&(voice.audible||paused||ended)
 if($('sound').dataset.on!==String(audible)){
   $('sound').dataset.on=String(audible)
   $('sound').innerHTML=icon(audible?'volume':'mute')
   $('sound').setAttribute('aria-label',audible?'静音':'开启声音')
 }
 unlock.hidden=audible||muted||ended||!ready
}
function enable(on=true){
 muted=!on
 voice.setEnabled(on)
 speaker()
}
function showPause(){
 theatre.toggleAttribute('data-paused',paused)
 $('play').innerHTML=icon(ended||paused?'play':'pause')
 $('play').setAttribute('aria-label',ended?'重新播放':paused?'继续播放':'暂停')
 reply()
 voice.pause(paused||ended)
 speaker()
 wake()
}
function pause(value=!paused){
 paused=value
 last=0
 showPause()
}
function play(){
 if(ended){jump(0);pause(false)}
 else pause()
}
function jump(seconds){
 pending=clamp(seconds,0,duration)
 if(ended){ended=false;pause(true)}
 last=0
 wake()
}
function move(i){
 const chapter=chapters[clamp(i,0,chapters.length-1)]
 jump(chapter.start)
}
function refresh(){
 const i=Math.min(chapters.length-1,Math.floor(time/60)),chapter=chapters[i]
 if(i!==active){
   active=i
   $('join').href=stops[i]?'./?walk=1&fair=1&via='+stops[i]:'./?flight=1&fair=1'
   $('join').title=i===1?'进入自由飞行':'去'+['海上鸟居','','太鼓桥','萤鳞湾','星靶摊','小吃摊','海上舞殿','退潮浅滩','風月間','海上鸟居'][i]
   const ordinal=String(i+1).padStart(2,'0')
   $('chapters').querySelector('b').textContent=ordinal+'　'+chapter.name
   tag.querySelector('strong').textContent=chapter.name
   tag.querySelector('span').textContent=ordinal+'　/　'+chapter.place
   for(const [j,button] of Array.from($('destinations').children).entries())
     button.setAttribute('aria-current',i===j?'true':'false')
 }
 const fromStart=time-chapter.start
 const opening=$('opening')
 opening.hidden=time>=10.6
 opening.style.opacity=String(smooth((time-1.1)/1.5)*smooth((10.6-time)/1.8))
 tag.hidden=!i||fromStart>6.6
 tag.style.opacity=String(smooth((fromStart-.5)/.8)*smooth((6.6-fromStart)/1.1))
 if(!drag){
   seek.value=String(time)
   track.style.setProperty('--done',time/duration*100+'%')
   clock.textContent=stamp(time)
   seek.setAttribute('aria-valuetext',stamp(time)+' '+chapter.name)
 }
 reply();speaker();controls()
}
for(const [i,c] of chapters.entries()){
 const b=document.createElement('button')
 b.innerHTML='<time>'+stamp(c.start)+'</time><b>'+c.name+'</b><small>'+c.note+'</small>'
 b.onclick=()=>{toc.close();move(i)}
 $('destinations').append(b)
 if(i){
   const pin=document.createElement('i')
   pin.style.left=c.start*100/duration+'%';$('ticks').append(pin)
 }
}
function menu(){
 if(toc.open)return toc.close()
 menuResume=!paused&&!ended
 pause(true);toc.showModal()
 $('destinations').children[active]?.focus()
}
$('chapters').onclick=menu
$('dismiss').onclick=()=>toc.close()
toc.addEventListener('close',()=>{if(menuResume)pause(false)})
toc.onclick=e=>{if(e.target===toc&&!toc.matches(':hover'))toc.close()}
$('play').onclick=play
$('again').onclick=()=>{jump(0);pause(false)}
$('next').onclick=()=>move((active+1)%chapters.length)
$('prev').onclick=()=>move(active-1)
$('loop').onclick=()=>{$('loop').setAttribute('aria-pressed',String(loop=!loop))}
$('sound').onclick=()=>enable($('sound').dataset.on!=='true')
$('subtitles').onclick=()=>{
 const mode=voice.subtitles()
 $('subtitles').textContent=['中日','中文','无字幕'][mode]
 $('subtitles').toggleAttribute('data-off',mode===2)
 voice.read(time)
}
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await theatre.requestFullscreen()}catch{}
}
let accept
const consent=new Promise(resolve=>{accept=resolve})
$('silent').onclick=()=>{muted=true;accept()}
$('begin').textContent=invited?'开启日语配音，入场':'开启日语配音'
$('begin').disabled=false
$('begin').onclick=()=>{
 // Run the audio unlock in the click itself, even while the town is loading.
 voice.pause(false)
 enable()
 $('begin').textContent='日语配音已开启'
 accept()
 $('begin').disabled=true
}
unlock.onclick=()=>{enable();if(time>2&&time<9)jump(1.8)}
function tip(t){
 const i=Math.min(chapters.length-1,Math.floor(t/60))
 const target=$('hoverTime')
 target.textContent=stamp(t)+'　'+chapters[i].name
 target.hidden=false
 target.style.left=clamp(t/duration*100,12,88)+'%'
}
seek.onpointermove=e=>{
 const box=track.getBoundingClientRect()
 tip(clamp((e.clientX-box.left)/box.width,0,1)*duration)
}
seek.onpointerleave=()=>{$('hoverTime').hidden=true}
seek.onpointerdown=()=>{drag=true;voice.pause(true)}
seek.oninput=()=>{
 const t=Number(seek.value)
 clock.textContent=stamp(t)
 track.style.setProperty('--done',t/duration*100+'%')
 if(!drag)jump(t)
 else tip(t)
}
function drop(){
 if(!drag)return
 drag=false
 $('hoverTime').hidden=true
 jump(Number(seek.value))
 voice.pause(paused)
}
window.addEventListener('pointerup',drop)
window.addEventListener('pointercancel',drop)
window.addEventListener('pointermove',wake,{passive:true})
window.addEventListener('pointerdown',wake,{passive:true})
canvas.onclick=()=>{if(!voice.audible&&!muted&&!paused)unlock.click();else play()}
window.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return
 wake()
 if(!ready||toc.open||e.target===seek&&e.key.startsWith('Arrow'))return
 if(e.key===' '&&e.target.matches('button:focus-visible'))return
 const action={' ':play,k:play,c:menu,m:()=>$('sound').click(),s:()=>$('subtitles').click(),f:()=>$('full').click(),
   arrowleft:()=>jump(time-10),arrowright:()=>jump(time+10),arrowup:()=>$('prev').click(),arrowdown:()=>$('next').click(),
   home:()=>jump(0),end:()=>jump(duration),escape:()=>pause(true)}[e.key.toLowerCase()]
 if(!action)return
 e.preventDefault()
 if(!e.repeat||e.key.startsWith('Arrow'))action()
})
function fail(e){
 document.body.dataset.error='1'
 voice.pause(true)
 loading.hidden=false
 loading.removeAttribute('data-lit')
 $('silent').hidden=true
 loading.querySelector('p').textContent='游览暂时中断，请重新载入或返回首页。'
 $('begin').disabled=false
 $('begin').textContent='重新载入'
 $('begin').onclick=()=>location.reload()
 console.error(e)
}
async function start(){
 document.body.dataset.outfit='white'
 document.body.dataset.pilot=forms.white
 voice.read(0)
 // Keep the invitation and audio button responsive while the town's
 // larger module graph is still downloading.
 const [{loadSky},{direct}]=await Promise.all([import('../sky.js'),import('./director.js')])
 const sky=await loadSky(canvas,x=>{
   loading.querySelector('progress').value=x
   loading.querySelector('p').textContent=x<.4?'正在点亮港湾的灯火':x<.9?'正在搭起夜市的摊位':'露露卡正在写最后一笔'
 },sound,{preview:true})
 const render=direct(sky,sound,{canvas,veil:$('veil'),detail:$('detail'),moment:$('moment'),souvenirs:$('souvenirs')})
 await render(0,true)
 if(invited&&!voice.enabled){
   loading.setAttribute('data-lit','')
   loading.querySelector('p').textContent='十分钟实时演出　·　中日字幕'
   loading.querySelector('progress').value=1
   $('silent').hidden=false
   // Resizing the WebGL drawing buffer clears it. While the show is
   // waiting on admission, repaint just this frame, without advancing it.
   let token=0
   const preview=()=>{
     cancelAnimationFrame(token)
     token=requestAnimationFrame(()=>render(0).catch(fail))
   }
   addEventListener('resize',preview)
   try{await consent}
   finally{
     removeEventListener('resize',preview)
     cancelAnimationFrame(token)
   }
 }
 loading.hidden=true
 document.body.dataset.ready='1';ready=true
 if(!voice.enabled&&!muted&&document.referrer.startsWith(location.origin+'/'))enable()
 showPause();refresh()
 let wait=0,holdCue=false,holdSince=0
 async function tick(now){
   if(document.hidden){last=holdSince=0;return requestAnimationFrame(loopFrame)}
   const jumpTo=pending
   pending=null
   // A seek can land in the last seconds of a line before its MP3 arrives.
   // Keep the requested frame and exact offset. Never delay linear playback
   // or wait for a future line. A new seek or mute cancels this hold.
   if(holdCue){
     if(jumpTo!==null||drag||!voice.pendingAt(time)||holdSince&&now-holdSince>=7000){
       holdCue=false
     }else if(!paused){
       holdSince||=now
       if(now-holdSince>=500){
         $('buffer').textContent='正在载入日语配音'
         $('buffer').hidden=false
       }
       last=0
       // Web Audio may resume between frames while the scene is held.
       speaker();controls()
       return requestAnimationFrame(loopFrame)
     }
     holdSince=0
     $('buffer').hidden=true
   }
   if(jumpTo!==null||!drag&&(!paused&&!ended||redraw)){
     let target=jumpTo??Math.min(duration,time+(last&&!paused&&!ended?clamp((now-last)/1000,0,1):0))
     last=now;redraw=false
     if(target>=duration&&loop&&jumpTo===null){target=0;ended=false}
     const jumped=jumpTo!==null||target<time
     if(jumped)voice.pause(true)
     wait=setTimeout(()=>{
       const c=chapters[Math.min(9,Math.floor(target/60))]
       $('buffer').textContent='正在前往　'+c.place
       $('buffer').hidden=false
     },650)
     const start=performance.now()
     const cut=await render(target,jumped)
     clearTimeout(wait);$('buffer').hidden=true
     if(jumped||cut&&performance.now()-start>250)last=0
     if(jumped)voice.pause(document.hidden||paused)
     time=target
     if(time>=duration&&!ended){ended=true;showPause()}
     voice.read(time,jumped)
     if(jumped)holdCue=voice.pendingAt?.(time)
     refresh()
   }else controls()
   requestAnimationFrame(loopFrame)
 }
 const loopFrame=now=>tick(now).catch(fail)
 addEventListener('resize',()=>{redraw=true})
 document.addEventListener('visibilitychange',()=>{
   last=0
   voice.pause(document.hidden||paused||ended)
 })
 addEventListener('pagehide',e=>{if(!e.persisted)sky.town.dispose()})
 canvas.addEventListener('webglcontextlost',()=>fail(new Error('图形设备连接已中断')))
 requestAnimationFrame(loopFrame)
}
start().catch(fail)
