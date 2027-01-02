import {Finder} from './finder.js'
import {ViewSharing} from './view-sharing.js'
import {startClip,timecode,canRecord} from './recorder.js'
import {develop,developClip} from './album.js'
import {Gallery} from './gallery.js'
import {levels,outputSize,movieSize,readSettings,storeSettings,qualityName} from './capture.js'
import {liveGestures as responses} from './gestures.js'
import {el} from './hud.js'
const inFrame=cb=>requestAnimationFrame(()=>requestAnimationFrame(cb))
const label=(v,k)=>{
 if(k==='fov'||k==='roll'||k==='bodyYaw')return +v.toFixed(1)+'°'
 if(k==='p')return Math.round(v*100)+'%'
 if(k==='moment')return v.toFixed(1)+' s'
 if(k==='ev'||k==='bloom')return (k==='ev'&&v>0?'+':'')+v.toFixed(2)
 return v.toFixed(2)+' m'
}
const active=(key,on)=>document.querySelectorAll('#findHud [data-night="'+key+'"]').forEach(b=>b.setAttribute('aria-pressed',String(on)))
const field=k=>el('slide-'+k)
const group=(name,show)=>el('findHud').querySelector('[data-night="'+name+'"]').hidden=!show
export class Camera extends Gallery{
 constructor(env){
   super(env)
   this.prefs=readSettings()
   this.sharing=new ViewSharing(this)
   this.busy=false;this.view=null;this.recording=null
   this.available=canRecord(env.canvas)
   const badge=this.badge=document.createElement('button')
   badge.id='playClip';badge.hidden=true
   env.stage.append(badge)
   badge.addEventListener('click',e=>{
     e.stopPropagation();badge.blur()
     if(this.recording)return this.stopRecording()
     badge.hidden=true
     if(badge.classList.contains('saved')){
       env.root.hidden=false
       this.browse()
     }
   })
   // pagehide is too late to await MediaRecorder.onstop and an IndexedDB
   // transaction. Let the game finish a clip before a same-tab departure.
   this.protectClip=e=>{e.preventDefault();e.returnValue=true}
   document.addEventListener('click',e=>{
     if(!this.recording&&!this.writingClip)return
     if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
     const link=e.target.closest('a.fairHome,a.gameTile,a#pier')
     if(!link||link.origin!==location.origin||link.target&&link.target!=='_self'||link.hasAttribute('download'))return
     e.preventDefault();e.stopImmediatePropagation()
     this.afterClip=link
     if(this.view)env.say('正在保存录像…')
     else this.badge.textContent='正在保存录像…'
     this.stopRecording()
   },true)
   addEventListener('pagehide',()=>this.stopRecording())
   document.addEventListener('visibilitychange',()=>{if(document.hidden)this.stopRecording()})
   const pose=el('snapPose')
   let pointerSelection=false
   pose.addEventListener('pointerdown',()=>pointerSelection=true)
   pose.addEventListener('keydown',()=>pointerSelection=false)
   pose.addEventListener('change',()=>{
     // Mouse/touch users can release the shutter without an extra click.
     // Keyboard navigation keeps the native list focused for arrow keys.
     if(pointerSelection)pose.blur()
     pointerSelection=false
   })
   el('findHud').addEventListener('input',e=>{
     const node=e.target,lens=this.view
     if(!lens||this.busy)return
     if(node.id==='snapPose'){
       lens.pose=node.value
       this.update();return
     }
     if(!node.dataset.dial)return
     const k=node.dataset.dial
     lens[k]=+node.value
     if(k==='raise'||k==='shift'){
       lens.focusAt=0;lens.original=false
     }
     this.tell(node)
   })
   addEventListener('resize',()=>{
     if(this.view){this.layout();this.updateSettings()}
   })
 }
 show(frame,t,where){
   const {sky}=this.env
   this.badge.hidden=true
   const encounter=frame.walk?.encounter
   const f=this.view=new Finder(sky,frame,t,encounter?.where||where,this.format)
   if(frame.walk?.streetPortrait)f.pair()
   else if(!encounter)sky.decor?.companion?.compose(f)
   f.outingKey=sky.decor?.companion?.diary?.active?.key
   el('photoTitle').querySelector('strong').textContent=f.where
   el('findHud').hidden=false
   el('finderPanel').scrollTop=0
   this.update();this.layout()
 }
 close(){
   const {sky,canvas}=this.env
   this.sharing.end()
   this.view=null
   this.field?.update(null)
   el('findHud').hidden=true
   for(const k of ['top','left','width','height'])canvas.style[k]=''
   sky.resize()
 }
 layout(){
   const {canvas}=this.env
   el('findHud').classList.toggle('minimal',this.view.minimal)
   this.view.layout(canvas,el('viewBox'),el('finderPanel'))
 }
 draw(dt=0){
   const f=this.view
   f.tick(dt)
   this.env.sky.render(f.frame(),f.sceneTime)
   this.field?.update(f.shared?null:f)
   this.sampleRecording()
 }
 sampleRecording(){
   if(!this.recording||this.busy)return
   this.recording.sample()
   const text=this.recording.preparing?'准备录像…':'停止　'+timecode(this.recording.seconds)
   const label=this.view?el('cameraRecord').querySelector('span'):this.badge
   if(label.textContent!==text)label.textContent=text
 }
 playMessage(text,playable=false){
   const b=this.badge
   clearTimeout(this.hideClip)
   b.textContent=text;b.hidden=false;b.disabled=false
   b.classList.toggle('saved',playable)
   b.title=playable?'在相册回看录像':'停止游玩录像 [Shift + R]'
   if(!this.recording)this.hideClip=setTimeout(()=>b.hidden=true,4800)
 }
 startRecording(place){
   if(this.recording||this.busy)return
   const {say,sound}=this.env,f=this.view
   const where=f?.where||place
   sound.unlock()
   try{
     this.recording=startClip(this.env,f?.format,(clip,err)=>this.saveClip(clip,err,where),this.prefs)
     addEventListener('beforeunload',this.protectClip)
     if(f){this.update();this.draw()}
     else this.playMessage(this.recording.preparing?'准备录像…':'停止　00:00')
   }catch(e){
     const error=e?.message||'录像启动失败，请重试。'
     if(f)say(error,4500)
     else this.playMessage(error)
   }
 }
 stopRecording(){
   if(!this.recording||this.busy)return
   this.busy=true
   this.badge.disabled=true
   this.recording.finish()
 }
 async saveClip(clip,err,where){
   const {say}=this.env,playing=!this.view
   this.recording=null
   this.writingClip=this.busy=true
   let stored=false
   try{
     if(err)throw Error(err)
     const tag=(playing?'游玩录像':'录像')+' · '+timecode(clip.seconds)
     const entry=await developClip(clip,where,tag)
     const ok=await this.photos.add(entry)
     stored=ok
     if(playing)this.playMessage(ok?'已存相册　回看录像':'本页暂存　回看并下载',true)
     else say(ok?'录像已存入相册 · 按 L 回看或下载':'录像暂存在本页，请从相册下载后再关闭。',ok?3400:6200)
   }catch(e){
     const error=e?.message||'录像保存中断，请重试。'
     if(playing)this.playMessage(error)
     else say(error,4600)
   }finally{
     removeEventListener('beforeunload',this.protectClip)
     this.writingClip=this.busy=false
     const next=this.afterClip
     this.afterClip=null
     // Replay the home action after recording. An in-place title must
     // keep this document and its private channel alive.
     if(stored&&next){
       if(next.isConnected&&next.matches('#walkHud .fairHome,#airTools .fairHome'))next.click()
       else location.assign(next.href)
     }
     if(this.view){
       this.update()
       this.layout()
     }
   }
 }
 tell(node){
   const f=this.view,k=node.dataset.dial
   node.nextElementSibling.textContent=label(f[k],k)
 }
 updateSettings(){
   const {photo,video,fps}=this.prefs,format=this.view.format
   el('photoPreset').textContent=qualityName(photo)
   el('moviePreset').textContent=qualityName(video)+' · '+fps+' 帧'
   el('photoSize').textContent=outputSize(format,photo).join(' × ')
   el('videoSize').textContent=movieSize(format,video).join(' × ')
   el('playSize').textContent=movieSize(null,video,innerWidth,innerHeight).join(' × ')
   el('fpsSize').textContent=this.recording?'录制中，已锁定画质':video===2160&&fps===60?'繁忙街区建议 30 帧':'帧 / 秒'
   for(const k of Object.keys(levels)){
     const buttons=el('opts-'+k).querySelectorAll('button')
     for(const b of buttons){
       b.disabled=!!this.recording||k!=='photo'&&!this.available
       b.setAttribute('aria-pressed',String(b.dataset.night===k+'/'+this.prefs[k]))
     }
   }
 }
 update(){
   this.updateSettings()
   const f=this.view,walk=f.base.walk
   const on=!!this.recording,rec=el('cameraRecord')
   const root=el('findHud')
   root.classList.toggle('recording',on)
   for(const node of root.querySelectorAll('#opts-format button,#shutter,[data-night=album]'))node.disabled=on
   group('restoreView',!!this.sharing.origin)
   for(const b of root.querySelectorAll('.viewKeys button,[data-night=restoreView]'))b.disabled=on
   active('scene/live',f.live);active('scene/still',!f.live)
   active('record',on)
   group('playRecord',!!(f.base.walk||f.base.free)&&!on&&this.available)
   rec.disabled=!this.available
   rec.title=!this.available?'当前浏览器不支持录像':on?'停止录像并存入相册 [R]':'录制取景框画面和已开启的游戏声音，最长 3 分钟 [R]'
   if(!on)rec.querySelector('span').textContent='取景录像'
   for(const k of ['spin','grid','eyes','landscape','route'])active(k,f[k])
   for(const k of ['format','stop'])for(const b of el('opts-'+k).querySelectorAll('button')){
     b.setAttribute('aria-pressed',String(b.dataset.night===k+'/'+f[k]))
   }
   el('gridLines').hidden=!f.grid
   el('meter').hidden=true
   group('route',!walk&&!f.base.free);group('eyes',!f.landscape)
   field('bodyYaw').parentElement.hidden=f.landscape
   el('groundShots').hidden=!walk&&!f.base.stance
   const duet=walk?.duet,button=el('pairMoment')
   button.hidden=!duet?.companion||duet.roofPair||!!f.base.seat||f.landscape||this.env.sky.decor?.companion?.diary?.log.done!==3
   button.textContent=duet?.keepsakeB?'切回原合拍':'纪念合拍 · B'
   button.setAttribute('aria-pressed',String(!!duet?.keepsakeB))
   el('poseLabel').hidden=f.landscape
   el('snapPose').value=f.pose
   field('p').parentElement.hidden=f.landscape||['now','stand'].includes(f.pose)
   field('moment').parentElement.hidden=!walk?.event
   for(const node of el('findHud').querySelectorAll('[data-dial]')){
     node.value=f[node.dataset.dial];this.tell(node)
   }
   el('lensCaption').textContent=f.focusAt?'焦点 '+f.focusAt.toFixed(2)+' m':on?'仅录取景画面 · R 停止':f.spin?'拖动接管镜头':'拖动环绕 · 空格拍摄'
 }
 focus(x,y){
   const f=this.view
   const distance=this.env.sky.distanceAt(x,y)
   if(!Number.isFinite(distance))return
   f.focusAt=distance
   if(!f.stop)f.stop=2.8
   this.update()
   const target=el('meter')
   target.style.left=x*100+'%';target.style.top=y*100+'%';target.hidden=false
   clearTimeout(this.fade);this.fade=setTimeout(()=>target.hidden=true,1110)
 }
 opt(k,arg){
   const f=this.view
   if(!f)return
   if(this.sharing.run(k))return
   if(k==='record')return this.recording?this.stopRecording():this.startRecording()
   if(k==='quality'){
     const panel=el('qualitySet')
     panel.hidden=!panel.hidden
     el('qualitySummary').setAttribute('aria-expanded',String(!panel.hidden))
     return
   }
   if(this.recording&&(k==='shoot'||k==='format'||Object.hasOwn(levels,k)))return
   if(Object.hasOwn(levels,k)&&levels[k].includes(+arg)){
     this.prefs[k]=+arg
     storeSettings(this.prefs)
     this.updateSettings()
     return
   }
   if(k==='keepsakeB'&&!el('pairMoment').hidden){
     const walk=f.base.walk,on=!walk.duet.keepsakeB
     walk.duet={...walk.duet,keepsakeB:on}
     if(on){
       f.priorPairPose={pose:f.pose,p:f.p}
       f.pose='peace';f.p=.52
     }else Object.assign(f,f.priorPairPose)
   }
   if(k==='scene')f.live=arg?arg==='live':!f.live
   if(k==='spin')f.spin=!f.spin
   if(k==='shoot')return this.shoot()
   if(k==='format'){
     f.format=this.format=arg
     if(f.original&&f.base.walk?.duet?.roofPair&&f.roll===0&&f.fov===f.base.cam.fov){
       const {ev,bloom,stop,pose,p,bodyYaw,eyes,landscape}=f
       this.env.sky.decor.companion.compose(f)
       Object.assign(f,{ev,bloom,stop,pose,p,bodyYaw,eyes,landscape})
     }
   }
   if(k==='stop')f.stop=+arg
   if(k==='autoFocus')f.focusAt=0
   if(k==='preset')f.preset(arg)
   if(k==='in'||k==='out')f.dolly(k==='in'?.85:1/.85)
   if(['minimal','grid','eyes','landscape','route'].includes(k))f[k]=!f[k]
   this.update()
   if(k==='format'||k==='minimal')this.layout()
 }
 async shoot(){
   const f=this.view
   if(!f||this.busy)return
   const {say,sound}=this.env
   this.busy=true
   const root=el('findHud')
   root.inert=true;root.classList.add('exposing')
   say('正在冲印…',0)
   try{
     // Give the UI a frame to acknowledge the shutter before native sampling.
     await new Promise(inFrame)
     const c=f.snap(this.prefs.photo)
     const shot=f.shared?null:this.field?.capture(f)
     const gesture=responses.find(([k])=>k===f.pose)?.[1]
     const tag=f.landscape?'夜景':f.base.walk?(gesture||f.base.walk.event?.spot.verb||'漫步'):'飞行'
     const e=await develop(c,f.where,tag)
     e.weather=f.shared?.weather||shot?.weather||''
     e.outfit=shot?.outfit||this.env.sky.wardrobe.id
     e.site=f.base.walk&&!f.shared?this.field?.w.nearby(4)?.id||'':''
     const ok=await this.photos.add(e)
     this.env.sky.decor?.companion?.diary?.capture(f,e.id,f.outingKey)
     const receipt=ok&&shot?await this.field.save(shot,e.id):''
     const size=e.w+' × '+e.h
     const note=receipt?receipt+'　·　'+size:'已存入相册 · '+size
     say(ok?note:'相册暂存本次照片，请在关闭前下载',receipt?4500:ok?2600:5500)
     sound.play('pin')
   }catch(e){say(e?.message||'拍摄中断，请重试',4200)}
   finally{
     root.inert=false;root.classList.remove('exposing')
     this.busy=false
   }
 }
}
