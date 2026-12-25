import {boatVisit,boatReply,replyDue,greetings,noteText} from './boats.js'
import {riverBoats,boatPose} from './boats-draw.js'
import {project} from '../sky.js'
import {flat} from '../sim.js'
import {heading} from '../night-controls.js'
import {clearSight} from '../revel/visibility.js'
import {collagePhotos} from '../photo/collage.js'

const seal=`<svg viewBox="0 0 96 52" width="80" height="44" aria-hidden="true">
 <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5">
 <path d="M5 20 48 36 91 20 72 42H24Z M29 28 48 5 67 28M48 5V36M6 47H30M68 47H86M44 48H53"/>
 <path d="M75 2Q75 9 82 9Q75 9 75 16Q75 9 68 9Q75 9 75 2Z" fill="currentColor"/>
 <circle cx="17" cy="12" r="1.2"/><path d="M23 5v6m-3-3h6"/></g></svg>`
const button=(key,label,gold=false)=>`<button type="button" data-river="${key}" class="${gold?'riverGold':'riverBtn'}">${label}</button>`
const stamp=(name,letter)=>`<article class="riverPaper">
 <small>${letter}</small><p data-writing></p><footer>${name}</footer></article>`
const hint='下一次进城，在任一河岸拆居民回信。'

export class RiverBoats{
 constructor(out){
   this.out=out
   this.env=out.env
   this.tea=out.tea
   this.w=out.trip
   this.dialog=document.getElementById('nightPage')
   this.busy=false
   this.dialog.addEventListener('close',()=>{if(!this.active)this.release()})
   this.dialog.addEventListener('click',e=>{
     const b=e.target.closest('[data-river]')
     if(!this.active||!b||this.busy||b.disabled)return
     e.stopPropagation()
     this.command(b.dataset.river).catch(error=>this.warn(error.message))
   })
 }
 get active(){return this.dialog.open&&this.dialog.dataset.tab==='boats'}
 get data(){return this.tea.world.data.purse.boats}
 get ready(){return replyDue(this.data,this.visit)}
 get pending(){return !!this.data.letter&&!this.data.answered&&!this.ready}
 get street(){return this.env.sky.town.street}
 enter(){
   if(this.visit)return
   const seed=crypto.getRandomValues(new Uint32Array(1))[0]
   this.visit=boatVisit(this.data,seed)
   const ui=this
   let season,sites
   this.post=this.street.riverPost={
     get sites(){
       const current=ui.tea.world.data.purse.season
       if(current!==season||!sites){sites=riverBoats(ui.w.city,seed,current);season=current}
       return sites
     },
     get reply(){return ui.ready?this.sites.find(s=>s.shore===ui.data.letter.shore):null}
   }
 }
 near(){
   const {p,actor}=this.w
   if(!this.post||this.tea.editing||actor.aboard||this.w.nearby())return null
   for(const site of this.post.sites){
     if(flat(site.p,p)>2.12||Math.abs(site.p[2]-p[2])>1.06||!this.w.city.line(p,site.p))continue
     site.verb=this.ready?'查看居民回信':'读漂流纸船'
     return site
   }
   return null
 }
 jump(shore){
   if(!this.post||this.busy||this.tea.editing)return false
   const sites=this.post.sites
   const site=sites.find(s=>s.id===shore||s.shore===shore)||this.post.reply||sites[0]
   if(this.env.inAir())this.env.enterWalk()
   else this.env.close()
   this.out.hideTray()
   this.tea.dismiss()
   this.w.place(site.p,site.yaw)
   this.w.pitch=31
   this.w.range=3.22
   this.out.show()
   this.env.say(site.place+' · 点纸船或按 E '+(this.ready?'查看回信':'读信'),3200)
   return true
 }
 click(x,y,depth=Infinity){
   const {sky}=this.env,v=sky.view
   if(!this.post||this.tea.editing||this.active||this.w.actor.aboard||!v)return false
   for(const s of this.post.sites){
     if(flat(s.p,this.w.p)>8)continue
     const {aim}=boatPose(s,this.street.time)
     const q=project(v,aim)
     if(!q||depth+.59<q.d)continue
     const size=innerHeight/(2*q.d*Math.tan(this.out.frame.cam.fov*Math.PI/360))
     if(Math.abs(q.x-x)>Math.max(16,.76*size)||Math.abs(q.y-y-.19*size)>Math.max(18,.59*size))continue
     if(!clearSight(this.w.city,v.eye,aim))continue
     return this.open(s)
   }
   return false
 }
 open(s=this.near()){
   if(!s||this.busy||this.active||this.tea.editing)return false
   this.w.stop(true)
   this.out.hideTray()
   this.tea.dismiss()
   this.site=s
   this.draft=''
   this.photoId=null
   this.news()
   return true
 }
 release(){
   delete this.env.stage.dataset.boats
   this.draft=this.photoId=this.site=null
 }
 close(){
   if(this.active)this.env.close()
   this.release()
 }
 page(content){
   this.env.stage.dataset.boats='open'
   this.env.page('boats',heading('河畔纸船','close',this.site.place)+
     `<div class="riverDesk">${content}<p class="riverError" role="alert"></p></div>`)
   this.desk=this.dialog.querySelector('.riverDesk')
   return this.desk
 }
 warn(message){
   if(this.active)this.desk.querySelector('.riverError').textContent=message
 }
 news(){
   const [name,text]=this.site.note
   const sites=this.post.sites,next=sites[(sites.indexOf(this.site)+1)%sites.length]
   const head=this.ready?'有封回信漂到了岸边。':this.pending?'纸船已放流，'+hint:'写一句寄语，也可以附上一张照片。'
   const main=this.ready?button('open','拆开回信',true):this.pending?button('mine','查看寄语',true):button('write','写一封信',true)
   const desk=this.page(`${stamp(name,'岸边拾笺')}
     <div class="riverPrompt">${seal}<span>${head}</span></div>
     <div class="riverActions">${button('go:'+next.id,'下一只 · '+next.place)}${main}</div>
     ${this.data.answered?button('reply','重读上封回信'):''}`)
   desk.querySelector('[data-writing]').textContent=text
 }
 letter(){
   const {letter,answered}=this.data
   const reply=answered?boatReply(this.data):null
   const desk=this.page(`${reply?stamp(reply.name,'居民回信'):''}
    <section class="riverMine"><div><small>你的寄语</small><p></p></div>
      ${letter.photoId?'<span class="riverPrint">附图载入中</span>':''}</section>
    <div class="riverPrompt">${seal}<span>${reply?'已收下回礼 · '+reply.gift:hint}</span></div>
    <div class="riverActions">${button('back','岸边拾笺')}${reply?button('write','再寄一封',true):button('close','继续漫步',true)}</div>`)
   if(reply)desk.querySelector('[data-writing]').textContent=reply.text
   desk.querySelector('.riverMine p').textContent=letter.note
   if(letter.photoId)this.preview(desk,letter.photoId)
 }
 async photos(){
   const {items,failed}=await this.out.field.camera.photos.all()
   if(failed)throw Error('暂时无法打开本地相册，仍可只寄文字。')
   return collagePhotos(items).filter(e=>/^[\w-]{1,80}$/.test(e.id))
 }
 thumbnail(node,shot){
   const img=new Image(),url=URL.createObjectURL(shot.thumb?.size?shot.thumb:shot.photo)
   img.alt=shot.where||'相册照片'
   img.onload=img.onerror=()=>{
     URL.revokeObjectURL(url)
     if(node.isConnected&&img.naturalWidth)node.replaceChildren(img)
     else if(node.isConnected)node.textContent='预览失效'
   }
   img.src=url
 }
 async preview(desk,id){
   const node=desk.querySelector('.riverPrint')
   try{
     const shot=(await this.photos()).find(e=>e.id===id)
     if(!desk.isConnected)return
     if(shot)this.thumbnail(node,shot)
     else node.textContent='附图已移除'
   }catch{if(desk.isConnected)node.textContent='相册不可用'}
 }
 write(){
   const desk=this.page(`<div class="riverPresets">${greetings.map(([label],i)=>button('choose:'+i,label)).join('')}</div>
     <label class="riverNote"><span>写给捡到纸船的人</span><textarea rows="3" aria-label="你的寄语" placeholder="今晚，想把哪句话送到对岸？"></textarea><small></small></label>
     <section class="riverAttach">${this.photoId?'<span class="riverPrint">载入中</span>'+button('drop','移除'):''}
       ${button('photos',this.photoId?'换一张':'＋ 附一张照片')}</section>
     <p class="riverHelp">信和照片只留在本机。${hint}</p>
     <div class="riverActions">${button('back','返回')}${button('send','折好放流',true)}</div>`)
   const input=desk.querySelector('textarea'),count=desk.querySelector('.riverNote small')
   const update=()=>{
     this.draft=input.value
     const n=Array.from(noteText(this.draft)).length
     count.textContent=n+' / 40'
     count.classList.toggle('over',n>40)
     desk.querySelector('[data-river=send]').disabled=n<1||n>40
   }
   input.value=this.draft
   input.addEventListener('input',update)
   update()
   if(this.photoId)this.preview(desk,this.photoId)
 }
 async picker(index=0){
   const desk=this.desk,items=await this.photos()
   if(!desk.isConnected)return
   const pages=Math.ceil(items.length/6)
   index=Math.max(0,Math.min(index,pages-1))
   const rows=items.slice(index*6,index*6+6)
   const page=this.page(`<p class="riverHelp">${items.length?'选一张随信放流的照片':'还没有可附的照片。漫步时按 P 取景，按空格保存一张照片。'}</p>
     <div class="riverGrid">${rows.map(e=>button('attach:'+e.id,'载入中')).join('')}</div>
     <div class="riverActions">${button('write','返回写信')}${index?button('photos:'+(index-1),'上一页'):''}
       ${pages>1?'<small>'+(index+1)+' / '+pages+'</small>':''}${index+1<pages?button('photos:'+(index+1),'下一页'):''}</div>`)
   page.querySelectorAll('.riverGrid button').forEach((node,i)=>this.thumbnail(node,rows[i]))
 }
 async postLetter(action){
   const desk=this.desk,site=this.site,seq=this.data.seq
   const event={type:'purse',op:'boats',action,visit:this.visit,seq}
   this.busy=true
   try{
     if(action==='send'){
       const {draft:note,photoId}=this
       if(photoId&&!(await this.photos()).some(e=>e.id===photoId)){
         if(desk.isConnected)this.warn('附图已移除，请换一张或移除附图再放流。')
         return
       }
       if(!desk.isConnected)return
       Object.assign(event,{note,photoId,shore:site.shore})
     }
     if(!await this.tea.commit(event)){
       if(desk.isConnected)this.warn('世界存档已有变动，请重新进城后再试。')
       return
     }
     if(action==='send')this.post.launch={site,start:this.street.time}
     if(!desk.isConnected)return
     if(action==='open')this.letter()
     else{
       this.close()
       this.env.say('纸船已放流。'+hint,5100)
     }
   }catch(error){if(desk.isConnected)this.warn(error.message)}
   finally{this.busy=false}
 }
 async command(key){
   const [action,arg]=key.split(':')
   switch(action){
   case 'go':return this.jump(arg)
   case 'back':return this.news()
   case 'close':return this.close()
   case 'write':return this.write()
   case 'choose':this.draft=greetings[Number(arg)][1];return this.write()
   case 'photos':return this.picker(Number(arg)||0)
   case 'drop':this.photoId=null;return this.write()
   case 'attach':this.photoId=arg;return this.write()
   case 'mine':case 'reply':return this.letter()
   case 'send':case 'open':return this.postLetter(action)
   }
 }
}
