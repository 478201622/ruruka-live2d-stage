import {roster as all,symbols} from './souvenirs.js'
import {progress,seals} from './journal.js'
import {encounters} from './duo-encounters.js'
import {rambleStories} from './ramble.js'
import {paintPage,printLine,makeCover,stamps} from './ramble-card.js'
import {heading} from '../night-controls.js'
import {btn} from '../scene-editor.js'
import {Finder} from '../finder.js'
import {develop} from '../album.js'
import {offlineLine} from '../ai/inscription.js'

const el=id=>document.getElementById(id)
const action=(k,label,gold=false)=>btn('journal/'+k,label,gold?'smallGold':'smallBtn')
const count=n=>(n&1)+(n>>1&1)
const emblem=(id,lit)=>{
 const token=lit?symbols[id]:'M15 17V13A5 5 0 1 1 25 13V17M12 17H28V30H12Z M20 22V26'
 return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="'+token+'"/></svg>'
}

// All strings printed as markup below belong to the shipped roster.
// Imported names, handwritten lines and private photos never enter HTML.
export class RambleDesk{
 constructor(menu){
   this.menu=menu
   this.diary=menu.diary
   this.tea=menu.tea
   this.shortcut=document.createElement('button')
   this.shortcut.id='lastOuting';this.shortcut.type='button'
   this.shortcut.hidden=true;this.shortcut.dataset.fu='journal/last'
   this.shortcut.textContent='✦　留一页手帐'
   el('walkHud').append(this.shortcut)
 }
 get photos(){return this.tea.out.wall.photos}
 get world(){return this.tea.world.data}
 get current(){return this.diary.active||this.diary.last}
 get total(){return all.filter(id=>progress(this.world,id).done===3).length}
 prompt(){
   this.shortcut.hidden=!this.diary.last
   this.until=this.tea.w.time+9
 }
 tick(){
   if(this.shortcut.hidden)return
   if(!this.diary.last||this.diary.active||this.tea.w.time>this.until||!this.tea.words.hidden)this.shortcut.hidden=true
 }
 link(){
   const x=this.current
   return '<button class="fuBook" data-fu="journal/shelf"><b>旅伴纪念架</b><span>'+this.total+' / 21 件信物</span><small>'+
     (x?'同行手帐 · ':'')+'两条路线 ›</small></button>'
 }
 shelf(selected){
   const {tea,world,diary}=this
   const id=all.includes(selected)?selected:diary.active?.id||diary.last?.id||all.find(k=>progress(world,k).walks)||'anna'
   const s=rambleStories[id],record=progress(world,id),surprise=encounters[id]
   const hint=record.discovery?'<b class="rambleGold">✦ '+surprise.title+'</b>':surprise?'<span>'+surprise.hint+'</span>':''
   const cards=all.map(k=>{
     const {done,walks}=progress(world,k),lit=done===3
     const name=rambleStories[k].name
     return '<button class="rambleToken'+(lit?' earned':'')+'" data-fu="remember/'+k+'" aria-pressed="'+(k===id)+'" title="'+name+' · '+(lit?makeCover[k]:count(done)+' / 2 条路线')+'">'+
       emblem(k,lit)+'<b>'+name+'</b><small>'+(lit?makeCover[k]:walks?count(done)+' / 2':'未同行')+'</small></button>'
   }).join('')
   const rows=s.options.map((v,j)=>{
     const done=record.done&1<<j,read=world.ramble.answers[id]?.seen&1<<j
     return '<section><strong>'+(done?'✦ ':'◇ ')+v.say+'</strong><small>'+stamps[v.site]+(done?' · 已留印':'')+'</small><p>'+
       (read?v.reply:'与旅伴聊过后，可以在这里重温回答。')+(done?'<br>'+v.arrive:'')+'</p></section>'
   }).join('')
   const marks=seals.filter((_,i)=>record.visited&1<<i).map(k=>stamps[k]).join('　')
   tea.dismiss()
   tea.env.page('rambleShelf',heading('旅伴纪念架','close',this.total+' / 21 件信物')+
     '<div class="rambleShelfBar"><p>选一个回答，和旅伴一起在目的地互动。走完两条路线，点亮信物和纪念合拍。</p>'+
     (this.current?action(diary.active?'card':'last',diary.active?'制作同行手帐':'上次同行手帐',true):'')+btn('friends','找旅伴')+'</div>'+
     '<div class="rambleShowcase"><div class="rambleTokens">'+cards+'</div><article class="rambleNotes"><small>同行 '+record.walks+' 次　·　'+s.topic+'</small>'+
     '<h3>'+s.name+'　'+(record.done===3?'✦ '+makeCover[id]:'')+'</h3><p>'+s.question+'</p>'+rows+
     (marks?'<small>已收集　'+marks+'</small>':'')+'<p>'+hint+'</p></article></div>')
 }
 clear(){
   this.page?.stopCaption?.()
   this.page?.bitmap?.close()
   this.page=null
 }
 async card(trip){
   if(!trip)return this.shelf()
   const {tea,diary}=this
   const current=trip===diary.active
   if(current){
     trip.answer=this.menu.route
     trip.sky=diary.sky
   }
   tea.dismiss()
   this.clear()
   const page=this.page={trip}
   const entry=trip.photo?await this.photos.get(trip.photo).catch(()=>null):null
   if(entry&&!entry.video)try{page.bitmap=await createImageBitmap(entry.photo)}catch{}
   if(this.page!==page){page.bitmap?.close();return}
   tea.env.page('rambleCard',heading('同行手帐','close','月读星轨　/　1200 × 760')+
     '<section class="ramblePaperDesk"><canvas id="ramblePaper" aria-label="本次同行手帐预览"></canvas>'+
     '<div class="rambleWrite"><label for="rambleWords">临别题词</label><input id="rambleWords" autocomplete="off" maxlength="48" placeholder="留一句话，最多 24 字">'+
     (current?action('snap',page.bitmap?'重新抓拍':'顺手抓拍一张'):'')+action('shelf','纪念架')+'</div>'+
     '<div class="ramblePrint"><span role="status" id="rambleState"></span>'+action('save','存入相册')+action('hang','挂上照片墙')+
     action('download','下载 PNG',true)+'</div><div id="rambleHang" class="fuRow"></div></section>')
   const paper=el('ramblePaper'),words=el('rambleWords')
   page.paper=paper
   page.render=()=>{
     page.data=paintPage(paper,trip,page.bitmap)
     words.value=page.data.words
     el('rambleHang').replaceChildren()
     this.note(page.bitmap?'本次同行的合照':'纯印章页 · 没有使用其他旅程的照片')
   }
   page.render()
   paper.dataset.loaded=page.bitmap?trip.photo:'stamps'
   this.bindCaption(page,words)
   words.addEventListener('input',()=>{
     page.stopCaption()
     if(words.matches(':focus')&&words.value===page.data.words)return
     trip.inscription=printLine(words.value)
     page.data=paintPage(paper,trip,page.bitmap)
     el('rambleHang').replaceChildren()
     this.note('题词最多 24 字，按预览保存')
   })
   words.addEventListener('change',()=>{words.value=page.data.words})
   el('nightPage').addEventListener('close',()=>{if(page===this.page)this.clear()},{once:true})
 }
 bindCaption(page,words){
   const chat=this.tea.out.chat
   const {trip,paper,bitmap}=page
   const button=document.createElement('button')
   button.type='button';button.id='rambleCaption';button.className='smallBtn'
   const title=el('nightPage').querySelector('.moonHead')
   title.insertBefore(button,title.lastElementChild)
   const ready=()=>bitmap&&chat?.captionReady
   const reset=()=>{
     const connected=ready()
     button.disabled=false
     button.textContent=connected?'✦ AI 合照题词':'换句题词'
     button.title=connected?'点击后仅发送这张合照的缩略图和本次同行信息，采用首选语言。':'从本机题词中换一句，可直接编辑。'
   }
   reset()
   button.onclick=async()=>{
     if(button.disabled||this.page!==page)return
     const current=words.value,lang=chat?.languages?.[0]||'zh'
     const ai=ready()
     let caption=''
     const request=page.request=new AbortController()
     if(ai){
       button.disabled=true;button.textContent='题词中…'
       this.note('正在为本页合照题词 · 可以继续编辑')
       caption=await chat.caption(trip,bitmap,request.signal)
     }
     if(request.signal.aborted||page!==this.page||!paper.isConnected||request!==page.request)return
     page.request=null;reset()
     if(words.value!==current)return
     trip.inscription=caption||offlineLine(lang,current)
     page.render()
     this.note((caption?'合照题词':ai?'已换用本地题词':'本地题词')+' · 可以继续编辑，最多 24 字')
   }
   page.stopCaption=()=>{
     if(!page.request)return
     page.request.abort();page.request=null;reset()
   }
 }
 note(v){if(el('rambleState'))el('rambleState').textContent=v}
 async snap(){
   const {tea,diary}=this,trip=diary.active,c=diary.walk
   if(!trip||trip!==this.page?.trip||!tea.out.frame?.walk)return
   if(c.waiting||c.actor.obscured)return this.note('等旅伴会合，再一起拍照。')
   const f=new Finder(tea.env.sky,tea.out.frame,tea.w.time,tea.out.name,'3:2')
   c.request=true
   try{c.compose(f)}finally{c.request=false}
   if(!diary.inFrame(f))return this.note('等两人走近一点，再一起拍照。')
   const canvas=tea.env.sky.still(f.frame(),f.sceneTime,1500,1000)
   const entry=await develop(canvas,f.where,'同行抓拍')
   await this.photos.add(entry)
   diary.capture(f,entry.id,trip.key)
   if(this.page?.paper?.isConnected&&trip===diary.active)await this.card(trip)
 }
 async save(){
   const page=this.page,{trip,paper,data}=page
   const stamp=JSON.stringify([trip.photo,!!page.bitmap,data])
   const prior=trip.printed
   if(prior?.stamp===stamp){
     const stored=await this.photos.get(prior.id).catch(()=>null)
     if(stored)return stored
   }
   const entry=await develop(paper,'与'+trip.name+'的月夜','同行手帐')
   if(!await this.photos.add(entry))entry.temporary=true
   trip.printed={id:entry.id,stamp}
   return entry
 }
 async command(k){
   const {tea,diary,page}=this
   if(k==='shelf'){this.clear();return this.shelf()}
   if(k==='card'||k==='last')return this.card(k==='card'?diary.active:diary.last)
   if(!page?.paper?.isConnected)return
   page.stopCaption()
   if(k==='snap')return this.snap()
   if(k==='download'){
     const blob=await new Promise(resolve=>page.paper.toBlob(resolve,'image/png'))
     if(!blob)return this.note('未能生成图片，请重试')
     const a=document.createElement('a'),url=URL.createObjectURL(blob)
     a.href=url;a.download=page.data.filename;a.click()
     setTimeout(()=>URL.revokeObjectURL(url),30000)
     return this.note('已生成 PNG · 1200 × 760')
   }
   if(k==='hang'&&!tea.open)return this.note('带樱枝到风月间北门，开门后就能挂上手帐。')
   if(k==='save'||k==='hang'){
     const entry=await this.save()
     if(!page.paper.isConnected)return
     if(entry.temporary)return this.note('相册暂存中，请先下载 PNG。')
     if(k==='save')return this.note('已保存到本机相册')
     if(this.world.wallPhotos.includes(entry.id))return this.note('这页手帐已在照片墙上')
     const index=this.world.wallPhotos.indexOf('')
     page.pending={entry,before:[...this.world.wallPhotos]}
     if(index>=0)return this.hang(index)
     this.note('请选择要替换的相框，原照会留在相册里。')
     el('rambleHang').innerHTML=page.pending.before.map((_,i)=>action('frame'+i,'替换相框 0'+(i+1))).join('')
   }
   if(/^frame[0-5]$/.test(k)&&page.pending)return this.hang(+k.at(-1))
 }
 async hang(index){
   const {entry,before}=this.page.pending
   this.page.pending=null
   el('rambleHang').replaceChildren()
   if(!await this.photos.get(entry.id))return this.note('已从相册移除，请重新保存。')
   const ok=await this.tea.commit({type:'wall',photoId:entry.id,index,before:before[index]})
   this.note(ok?'已挂到风月间 · 相框 0'+(index+1):'照片墙有变化，请重新选择。')
 }
}
