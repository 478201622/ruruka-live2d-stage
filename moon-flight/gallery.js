// Common viewer for the title screen and the in-game camera. No stage bootstrap.
import {album,timeLabel,savePhoto} from './album.js'
import {button,heading} from './night-controls.js'
const el=id=>document.getElementById(id)
// Use the decoded original. Keep the clicked detail in view and avoid
// allocating a second full-resolution canvas for the magnified photo.
function inspect(view){
 const frame=view.parentElement,hint=el('zoomHint')
 let full=false,drag,moved=false
 function toggle(x,y){
   if(!view.naturalWidth)return
   const box=view.getBoundingClientRect()
   const u=x===undefined ? .5 : (x-box.left)/box.width
   const v=y===undefined ? .5 : (y-box.top)/box.height
   full=!full
   frame.style.height=full?frame.clientHeight+'px':''
   frame.setAttribute('aria-pressed',String(full))
   frame.scrollLeft=full?view.naturalWidth*u-frame.clientWidth/2:0
   frame.scrollTop=full?view.naturalHeight*v-frame.clientHeight/2:0
   hint.textContent=full?'拖动查看 · 点图缩回':'点图放大'
 }
 frame.onkeydown=e=>{
   const pan={ArrowRight:[64,0],ArrowLeft:[-64,0],ArrowDown:[0,64],ArrowUp:[0,-64]}
   if(full&&Object.hasOwn(pan,e.key)){
     e.preventDefault()
     frame.scrollBy(...pan[e.key])
     return
   }
   if(e.key!=='Enter'&&e.key!==' ')return
   e.preventDefault()
   if(!e.repeat)toggle()
 }
 frame.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return
   moved=false
   if(!full)return
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:frame.scrollLeft,top:frame.scrollTop}
   frame.setPointerCapture(e.pointerId)
 }
 frame.onpointermove=e=>{
   if(e.pointerId!==drag?.id)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(Math.abs(dx)+Math.abs(dy)>4)moved=true
   if(!moved)return
   frame.scrollLeft=drag.left-dx
   frame.scrollTop=drag.top-dy
 }
 frame.onlostpointercapture=()=>drag=null
 frame.onclick=e=>{
   if(!e.detail)toggle()
   else if(!moved)toggle(e.clientX,e.clientY)
 }
}
export class Gallery{
 constructor(env){
   this.env=env;this.photos=env.photos||album()
   this.ticket=0;this.urls=[]
 }
 clear(){
   // Stop pending range reads before the blob URL is revoked.
   const player=document.querySelector('video#printView')
   if(player){
     player.pause()
     player.removeAttribute('src')
     player.load()
   }
   ++this.ticket
   for(const u of this.urls)URL.revokeObjectURL(u)
   this.urls.length=0;this.items=null
 }
 url(blob){
   const u=URL.createObjectURL(blob);this.urls.push(u);return u
 }
 async browse(){
   const {page}=this.env
   page('album',heading('本地相册')+'<p class="nightEmpty">正在读取相册…</p>')
   const ticket=this.ticket
   const {items,failed}=await this.photos.all()
   if(this.ticket!==ticket)return
   const hint=failed?(items.length?'相册暂不可用，请及时下载本页的暂存内容。':'无法打开本地相册，请允许浏览器保存本机数据后重试。'):
     items.some(x=>x.temporary)?'标为暂存的内容只在本页保留，请及时下载。':'照片和录像保存在当前浏览器。点开即可查看或下载。'
   const empty=this.env.emptyAlbum||'<p class="nightEmpty">相册还空着。按 P 取景，空格拍照，R 录像。</p>'
   page('album',heading('本地相册','close',items.length+' 项')+
     '<p class="albumHint">'+hint+'</p>'+
     (items.length?'<div id="negatives"></div>':failed?'':empty))
   this.items=items
   items.forEach((e,i)=>{
     const q=document.createElement('button')
     q.dataset.night='print/'+i
     if(e.video)q.classList.add('clip')
     q.innerHTML=`<img src="${this.url(e.thumb)}" loading="lazy" alt=""><span></span><small><time>${timeLabel(e)}</time><em></em></small>`
     q.querySelector('em').textContent=e.w+' × '+e.h
     q.querySelector('span').textContent=(e.temporary?'暂存 · ':'')+e.where+' · '+e.tag
     if(e.video)q.querySelector('span').classList.add('movieTime')
     el('negatives').append(q)
   })
 }
 showPrint(i,confirm=false){
   const items=this.items,e=items?.[i]
   if(!e)return
   const {page}=this.env
   const movie=!!e.video,kind=movie?'录像':'照片'
   const controls=confirm?
       (movie?'要删除这段录像吗？':'要删除这张照片吗？')+button('print/'+i,'','保留','','nightBtn')+button('erase/'+i,'','确认删除','确认删除'+kind,'warnBtn'):
       button('album','album','相册','返回相册','nightBtn')+
       button('save/'+i,'save',movie?'下载录像':'下载原图',movie?'下载 '+e.video.toUpperCase()+' 录像':'下载 PNG 原图','goldBtn')+
       button('remove/'+i,'','删除','从相册删除'+kind,'nightBtn')
   // Confirmation belongs to the existing player. Keeping the video node
   // preserves the playhead and avoids a second read of the same large file.
   const old=el('printView')
   if(old&&old.dataset.item===e.id){
     if(movie)old.pause()
     el('printActions').innerHTML=controls
     return
   }
   page('print',heading(movie?'月读录像':'月读留影','album',(i+1)+' / '+items.length)+
     (movie?'<video id="printView" controls playsinline preload="auto" aria-label="播放录像"></video>':'<div id="printFrame" role="button" tabindex="0" aria-label="以原始尺寸查看照片" aria-pressed="false"><img id="printView" draggable="false" alt="相片原图"></div>')+
     '<div id="printName"></div><small id="printSize"></small>'+(movie?'':'<small id="zoomHint">点图放大</small>')+
     '<div class="printOptions" id="printActions">'+controls+'</div>')
   this.items=items
   const view=el('printView')
   view.dataset.item=e.id
   view.src=this.url(e.photo)
   if(!movie)inspect(view)
   el('printName').textContent=e.where+' · '+e.tag
   el('printSize').textContent=timeLabel(e)+'　 '+e.w+' × '+e.h+'　'+(e.video||'png').toUpperCase()+
     (movie&&e.fps?'　目标 '+e.fps+' 帧/秒':'')
 }
 async gallery(k,arg){
   const i=+arg,e=this.items?.[i]
   if(k==='album')return this.browse()
   if(!e)return
   if(k==='print'||k==='remove')this.showPrint(i,k==='remove')
   if(k==='save')savePhoto(e)
   if(k==='erase'){
     const ticket=this.ticket
     try{await this.photos.remove(e)}
     catch{if(ticket===this.ticket)el('printSize').textContent='暂时无法删除，请重试。';return}
     if(ticket===this.ticket)this.browse()
   }
 }
}
