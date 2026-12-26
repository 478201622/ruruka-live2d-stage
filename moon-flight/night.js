// Isolated night-walk prototype. Reuse the game's ground, scene and shutter.
// Only a confirmed print goes into the normal local photo album.
import {readFairSky,weatherAt} from './atmosphere/weather.js'
import {loadSky,project} from './sky.js'
import {moonSeal} from './tarot-art.js'
import {Stroll} from './grounds.js'
import {Finder,formats} from './finder.js'
import {levels,qualityName,readSettings,storeSettings,outputSize} from './capture.js'
import {album,develop,savePhoto} from './album.js'
import {chimes} from './chimes.js'
import {icon as I} from './foil.js'
import {clamp,coords} from './sim.js'
import {scenes,returnScenes,series,moment,booklet} from './postcards.js'

const el=id=>document.getElementById(id)
function initialSound(){
 try{return JSON.parse(localStorage.getItem('moon.flight.v1'))?.sound!==false}catch{return true}
}
const frames=()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))
const panel=`
 <canvas id="world" aria-label="月读夜游"></canvas>
 <div id="night">
  <div id="nightTop">
   <div class="nightBrand"><img src="${moonSeal()}" alt=""><div><small>月读星轨</small><strong>夜游纪念册</strong></div></div>
   <div class="nightActions">
    <button id="stills" title="今晚拍到的照片" disabled>${I('album',19)}<span></span></button>
    <button id="music"></button>
   </div>
  </div>
  <div id="request" aria-live="polite"><img src="model/portrait.png" alt=""><div><small></small><strong></strong></div></div>
  <button id="lantern"><span></span>${I('down',19)}</button>
  <div id="edgeMarks" hidden></div>
  <div id="nightBottom">
   <div id="walkStatus" role="status" hidden></div>
   <div id="strip" hidden>
    <div id="cue" role="status"></div>
    <div id="film"><small></small><input type="range" id="instant" min="0" max="100" value="0" aria-label="左右拖动，挑选照片里的时刻"><small></small></div>
   </div>
   <div class="take">
    <button id="retake" hidden>${I('undo',17)}重拍</button>
    <button id="advance" class="primary"></button>
    <select id="wishQuality" aria-label="照片分辨率" hidden>
     ${levels.photo.map(n=>`<option value="${n}">${qualityName(n)}</option>`).join('')}
    </select>
   </div>
   <div id="messageLine" role="status" hidden></div>
  </div>
  <div id="print" hidden><img alt="刚刚拍下的夜景"><strong></strong></div>
  <div id="caption" hidden></div>
  <dialog id="keepsakes" aria-labelledby="bookTitle">
   <small>月 读 星 轨</small><h2 id="bookTitle"></h2>
   <div id="prints"></div><p id="localNote"></p>
   <div class="take"><button id="return"></button><button id="again" class="primary">再逛一次</button></div>
  </dialog>
 </div>`

export async function start(stage,progress){
 stage.innerHTML=panel
 const canvas=el('world'),night=el('night'),photos=album(),book=el('keepsakes')
 const [sky,saved]=await Promise.all([loadSky(canvas,progress),photos.all()])
 const {world}=sky
 const preference=readFairSky()
 let weather=weatherAt(world.data.purse.weather,Date.now(),preference),forecastCheck=0
 sky.setWeather(weather)
 sky.setSeason(world.data.purse.season)
 const trip=new Stroll(sky),pages=booklet(saved.items),sound=chimes(initialSound(),false)
 const slider=el('instant'),main=el('advance'),marker=el('lantern'),cue=el('cue')
 const quality=el('wishQuality'),prefs=readSettings()
 quality.value=String(prefs.photo)
 quality.onchange=()=>{
   prefs.photo=+quality.value
   storeSettings(prefs)
   layout()
   slider.focus({preventScroll:true})
 }
 const set=(id,text='')=>{const node=el(id);node.hidden=!text;node.textContent=text}
 const phase=()=>night.dataset.phase
 let list=pages[0]?.again?returnScenes:scenes
 let previewURL=null
 let index=0,target,scene,lens,exposure,choice,previous,pan=null,bookUrls=[]
 const action=(key,text)=>{main.innerHTML=I(key,21)+text}
 function music(){
   const label=sound.enabled?'关闭声音':'打开声音'
   el('music').innerHTML=I(sound.enabled?'sound':'mute',19)
   el('music').setAttribute('aria-label',label)
   el('music').title=label
 }
 function count(){
   const b=el('stills')
   b.querySelector('span').textContent=pages.length+' / '+scenes.length
   b.disabled=!pages.length
   b.setAttribute('aria-label','查看纪念册，已收下 '+pages.length+' 张照片，共 '+scenes.length+' 张')
 }
 function preview(){
   choice=moment(scene,+slider.value)
   lens.moment=choice.age
   lens.time=lens.base.walk.event.start+choice.age
   lens.p=.23+.46*(+slider.value/100)
   const teaching=index===0&&!scene.again
   const hint=teaching&&choice.ready?'灯飞过头顶了，可以拍了':
     teaching?'向右拖动，让灯飞起来':'左右拖动，挑一个瞬间'
   if(cue.textContent!==hint)cue.textContent=hint
   cue.classList.toggle('caught',teaching&&choice.ready)
   slider.setAttribute('aria-valuetext',teaching?choice.hint:slider.value+'%')
   set('messageLine')
 }
 function layout(){
   if(!lens||phase()!=='pick')return
   const tall=innerWidth/innerHeight<.84
   lens.format=tall?'4:5':'16:9'
   quality.title='照片分辨率　'+outputSize(lens.format,prefs.photo).join(' × ')
   // Keep the complete exposure visible between the wish and the controls.
   const bottom=id=>el(id).getBoundingClientRect().bottom
   const top=Math.max(bottom('nightTop'),bottom('request'))+8
   const space=el('nightBottom').getBoundingClientRect().top-top-10
   const [w,h]=formats[lens.format],scale=Math.min(innerWidth/w,Math.max(60,space)/h)
   const width=Math.floor(w*scale),height=Math.floor(h*scale)
   for(const elmt of [canvas,el('edgeMarks')])Object.assign(elmt.style,{
     width:width+'px',height:height+'px',left:Math.round((innerWidth-width)/2)+'px',
     top:Math.round(top+(space-height)/2)+'px'
   })
   lens.range=4.4
   lens.pitch=scene.id==='gate'?0:-3
   lens.fov=42
   sky.resize()
 }
 function phaseTo(name){
   night.dataset.phase=name
   const picking=name==='pick',checking=name==='check',busy=name==='busy'
   marker.hidden=name!=='go'
   el('edgeMarks').hidden=!picking
   el('strip').hidden=!picking
   quality.hidden=!picking
   el('retake').hidden=!checking
   el('print').hidden=!checking
   el('request').hidden=checking
   main.disabled=busy
   el('stills').disabled=busy||!pages.length
   set('messageLine');set('walkStatus')
   if(name==='go')action('walk',scene.go)
   if(name==='walk')action('next','直接到达')
   if(picking)action('camera','拍照')
   if(checking)action('album','收进纪念册')
   if(name==='done')action('album','翻开纪念册')
   if(busy)action('frame','正在冲印…')
 }
 function startPage(n,restore=false){
   index=n;scene=list[n]
   target=trip.list.find(s=>s.id===scene.id)
   if(restore){
     const prior=n&&trip.list.find(s=>s.id===scenes[n-1].id)
     if(prior)trip.place(prior.p,prior.yaw)
     else trip.place([0,-16],180)
   }
   lens=null;pan=null;exposure=null
   trip.event=null
   for(const key of ['width','height','top','left'])canvas.style[key]=''
   sky.resize()
   const wish=el('request')
   wish.querySelector('small').textContent='第'+['一','二','三'][index]+'张　·　'+target.name
   wish.querySelector('strong').textContent=scene.wish
   marker.querySelector('span').textContent=scene.object
   marker.setAttribute('aria-label',scene.go)
   const ends=el('film').querySelectorAll('small')
   ends[0].textContent=scene.start;ends[1].textContent=scene.end
   phaseTo('go');count()
 }
 function pose(){
   trip.interact(target,scene.pattern||0)
   const base=trip.frame(innerWidth/innerHeight)
   base.walk.spots=[]
   // Raise the drawn circle clear of the deck in the frozen composition.
   if(scene.id==='gate')base.walk.event={...base.walk.event,from:coords(trip.p,target.yaw,0,0,.34)}
   lens=new Finder(sky,base,trip.time,target.name)
   lens.preset('wide')
   lens.yaw=target.yaw;lens.raise=.38
   lens.pose=target.gesture
   slider.value=0
   phaseTo('pick');preview();layout()
   sound.play(target.sound)
 }
 function go(){
   if(!trip.walkTo(target.p,target)){
     phaseTo('walk')
     set('walkStatus','步道不通，可以直接到达')
     return
   }
   phaseTo('walk');sound.play('pick')
 }
 function arrive(){
   trip.place(target.p,target.yaw)
   pose()
 }
 function discard(){
   exposure=null
   el('print').querySelector('img').removeAttribute('src')
   if(previewURL)URL.revokeObjectURL(previewURL)
   previewURL=null
 }
 async function shoot(){
   if(!choice.ready){
     cue.textContent=choice.hint
     sound.play('cancel')
     slider.focus({preventScroll:true})
     return
   }
   phaseTo('busy');sound.play('pin')
   try{
     await frames()
     exposure=await develop(lens.snap(prefs.photo),target.name,scene.title)
     exposure.weather=weather
     previewURL=URL.createObjectURL(exposure.photo)
     const print=el('print')
     print.querySelector('img').src=previewURL
     print.querySelector('strong').textContent=scene.caption
     phaseTo('check')
   }catch(err){
     discard();phaseTo('pick');layout()
     set('messageLine',err.message||'这次没拍好，请再试一次')
   }
 }
 async function confirm(){
   if(!exposure)return
   phaseTo('busy')
   const entry={...exposure,series,spot:target.id,roll:pages[0]?.roll||exposure.id,again:!!scene.again}
   const saved=await photos.add(entry)
   if(!saved)entry.temporary=true
   else{
     // The album is authoritative. Retaking or leaving a proof never marks a sighting.
     const w=world.data.purse.weather
     if(!w.seen.includes(entry.weather)){
       try{await world.commit({type:'purse',op:'weather',id:'observe',observed:entry.weather,at:Date.now(),until:w.until})}
       catch{set('messageLine','照片已保存，天象记录暂未更新。')}
     }
     window.dispatchEvent(new CustomEvent('moon:clear',{detail:{mode:'night',id:entry.spot,title:scene.title,stars:1}}))
   }
   pages[index]=entry
   discard()
   sound.play(index===scenes.length-1?'finish':'ready')
   if(index+1===scenes.length){
     phaseTo('done');count();openBook()
   }else{
     startPage(index+1)
     if(!saved)set('messageLine','这张照片只保留到关闭页面，请在纪念册里下载。')
   }
 }
 function closeBook(){
   book.close()
   for(const url of bookUrls)URL.revokeObjectURL(url)
   bookUrls=[]
   previous=null
 }
 function openBook(){
   if(phase()==='busy'||book.open||!pages.length)return
   const complete=phase()==='done'
   el('bookTitle').textContent=complete?'今晚的三张照片':'夜游纪念册'
   el('again').hidden=!complete
   el('return').textContent=complete?'回到月读漫步':'继续夜游'
   el('prints').replaceChildren(...pages.map((entry,i)=>{
     const b=document.createElement('button')
     const url=URL.createObjectURL(entry.thumb);bookUrls.push(url)
     b.innerHTML='<img alt=""><strong>'+list[i].title+'</strong><small>'+I('save',15)+' 下载原图</small>'
     b.querySelector('img').src=url
     b.setAttribute('aria-label',list[i].title+'，下载原图')
     b.onclick=()=>savePhoto(entry)
     return b
   }))
   el('localNote').textContent=pages.some(p=>p.temporary)?
     '有照片只能暂存在本页，请在离开前下载。':'照片已保存到本机相册，点照片可下载原图。'
   book.showModal()
 }
 function advance(){
   if(book.open)return
   switch(phase()){
     case 'go':return go()
     case 'walk':return arrive()
     case 'pick':return shoot()
     case 'check':return confirm()
     case 'done':return openBook()
   }
 }
 function tick(dt){
   if(lens){
     if(phase()==='pick')sky.render(lens.frame(),lens.time)
     return
   }
   if(trip.time>=forecastCheck){
     forecastCheck=trip.time+1
     const now=weatherAt(world.data.purse.weather,Date.now(),preference)
     if(now!==weather)sky.setWeather(weather=now)
   }
   const report=trip.tick(dt)
   if(phase()==='walk'){
     if(!trip.destination){
       if(trip.nearby()===target){pose();return}
       if(report)set('walkStatus',report)
     }else{
       const text='前往'+target.name+'　'+Math.ceil(trip.left)+' 米'
       if(el('walkStatus').textContent!==text)set('walkStatus',text)
     }
   }
   const f=trip.frame(innerWidth/innerHeight)
   f.walk.spots=[target]
   sky.render(f,trip.time)
   if(phase()==='go'){
     const q=project(sky.view,coords(target.p,target.yaw,.13,.76,1.4))
     marker.hidden=!q||q.y<el('request').getBoundingClientRect().bottom+62||q.y>innerHeight-120||q.x<68||q.x>innerWidth-68
     if(!marker.hidden){
       marker.style.left=Math.round(q.x)+'px';marker.style.top=Math.round(q.y)+'px'
     }
   }
 }
 const unlock=()=>sound.unlock()
 document.addEventListener('pointerdown',unlock,{capture:true,passive:true})
 document.addEventListener('visibilitychange',()=>{previous=null})
 el('music').onclick=()=>{sound.toggle();music()}
 el('stills').onclick=openBook
 el('again').onclick=()=>{
   closeBook()
   list=list===scenes?returnScenes:scenes
   pages.length=0
   startPage(0,true)
 }
 el('return').onclick=()=>{
   if(phase()==='done')location.href=document.body.dataset.afterAlbum||'?walk=1'
   else closeBook()
 }
 book.oncancel=e=>{e.preventDefault();if(phase()!=='done')closeBook()}
 marker.onclick=main.onclick=e=>{if(e.detail<2)advance()}
 el('retake').onclick=()=>{discard();phaseTo('pick');layout();sound.play('cancel')}
 slider.oninput=preview
 addEventListener('resize',layout)
 addEventListener('keydown',e=>{
   if(book.open||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target===quality)return
   if(phase()==='pick'&&['ArrowLeft','ArrowRight'].includes(e.key)){
     e.preventDefault()
     slider.value=+slider.value+(e.key==='ArrowLeft'?-2:2);preview();return
   }
   if(e.key==='Escape'&&phase()==='check')return el('retake').click()
   if(e.key!==' '&&e.key!=='Enter')return
   unlock()
   if(e.repeat){e.preventDefault();return}
   if(e.target.nodeName==='BUTTON')return
   e.preventDefault();advance()
 })
 canvas.addEventListener('pointerdown',e=>{
   if(phase()!=='pick'||pan||e.button!==0)return
   canvas.setPointerCapture(e.pointerId)
   pan={id:e.pointerId,x:e.clientX,value:+slider.value}
 })
 canvas.addEventListener('pointermove',e=>{
   if(pan?.id!==e.pointerId||phase()!=='pick')return
   slider.value=pan.value+(e.clientX-pan.x)*150/canvas.clientWidth
   preview()
 })
 canvas.addEventListener('lostpointercapture',()=>{pan=null})
 function loop(time){
   if(!document.hidden&&!book.open){
     const dt=previous?clamp((time-previous)*.001,0,.085):.016
     previous=time;tick(dt)
   }
   requestAnimationFrame(loop)
 }
 music()
 startPage(Math.min(pages.length,scenes.length-1),true)
 tick(0)
 if(pages.length===scenes.length){phaseTo('done');openBook()}
 requestAnimationFrame(loop)
 return sky.wardrobe
}
