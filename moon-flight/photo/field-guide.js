import {angle,clamp,dist,flat,wrap} from '../sim.js'
import {byID} from '../grounds.js'
import {lensAt} from '../walkview.js'
import {byId as accessories} from '../trinkets/catalog.js'
import {sights} from './sights.js'
import {emptyBook,bookProgress,photoWeather} from './book.js'
import {gradeFrame,photoStars,subjectRange} from './grader.js'

const catalog=new Map(sights.map(s=>[s.id,s]))
const stars=n=>'★'.repeat(n)+'☆'.repeat(5-n)
const pageSize=4
const button=(command,label,cls='smallBtn',disabled=false)=>`<button type="button" class="${cls}" data-guide="${command}"${disabled?' disabled':''}>${label}</button>`
const place=s=>byID(s.spot)?.name||'月读城'
const photoIcon=`<svg aria-hidden="true" viewBox="0 0 28 28" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
 <path d="M3 10V4h6m10 0h6v6M3 18v6h6m10 0h6v-6M14 6q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8Z"/></svg>`

function blocksView(eye,p,actor){
 const [x,y,z]=actor.p||[actor.x,actor.y,actor.z]
 const dx=p[0]-eye[0],dy=p[1]-eye[1]
 const t=((x-eye[0])*dx+(y-eye[1])*dy)/(dx*dx+dy*dy||1)
 if(t<.01||t>.98)return false
 const height=eye[2]+t*(p[2]-eye[2])-z,shade=actor.prop==='shade'
 return height>-.18&&height<(actor.size||1.9)+(shade?.6:.2)&&
   Math.hypot(eye[0]+dx*t-x,eye[1]+dy*t-y)<(shade?1:.61)
}

// Pick a clear orbit about the *visible object*. Move only the finder, leaving
// the visitor, the world, the choice of moment and the shutter untouched.
export function aimSubject(finder,entry){
 if(!finder?.sky?.city||!entry?.p||!(entry.h>0)||!catalog.has(entry.id))return false
 const {p,h}=entry,city=finder.sky.city,hero=finder.base.hero.p
 if(dist(hero,p)>subjectRange)return false
 const current=finder.frame().cam.p
 const heading=angle(current,p),toward=angle(hero,p)
 const range=clamp(5.58*h,1.4,16)
 const street=finder.sky.town?.street
 const people=[...(finder.base.walk?.figures||[]),...(street?.people||[]),
   ...(street?.parades?.teams||[]).flatMap(group=>group.members||[])]
 let best=null,score=-Infinity
 for(const yaw of [heading,toward,...[24,-24,50,-50,82,-82,122,-122,180].map(a=>wrap(toward+a))]){
   for(const pitch of [8,19,-6,31]){
     const cam=lensAt(city,p,yaw,pitch,range,36)
     if(cam.span<Math.max(.6,h*1.85))continue
     const offset=Math.abs(wrap(yaw-heading))
     let rating=cam.span/range*8-offset*.013-Math.abs(pitch-8)*.028
     if(people.some(actor=>blocksView(cam.p,p,actor)))rating-=7
     // Keep the player's head out of the line of sight when possible.
     if(!finder.landscape&&flat(cam.p,hero)<cam.span&&flat(hero,p)>.1){
       const t=clamp(flat(cam.p,hero)/cam.span,0,1)
       const eye=cam.p
       const gap=Math.hypot(eye[0]+(p[0]-eye[0])*t-hero[0],eye[1]+(p[1]-eye[1])*t-hero[1])
       if(gap<.57&&Math.abs(eye[2]+(p[2]-eye[2])*t-hero[2])<1.1)rating-=5
     }
     if(rating>score){
       score=rating
       best={yaw,pitch,range:cam.span,fov:Math.round(clamp(360/Math.PI*Math.atan(h/(.55*cam.span)),24,74))}
     }
   }
 }
 if(!best)return false
 Object.assign(finder,best,{subjectPivot:p.slice(),original:false,spin:false,focusAt:0,
   raise:0,along:0,shift:0,roll:0})
 return true
}

const goal=(name,n,total)=>`<span class="${n>=total?'fgDone':''}">${n>=total?'✓ ':''}${name} <b>${Math.min(n,total)} / ${total}</b></span>`
function cardFor(s,book){
 const mark=book.best[s.id]
 const caption=mark?stars(photoStars(mark.total))+'　'+mark.total+' 分':s.rare?'特别奇景':'待收录'
 const preview=mark?`<div class="fgThumb" data-cover="${s.id}"><span>${photoIcon}寻回照片…</span></div>`:
   `<div class="fgThumb fgSeal"><span>${byID(s.spot)?.seal||'月'}</span></div>`
 return `<div class="fgCard" data-found="${!!mark}" data-rare="${s.rare}">
   <div class="fgCardHead">${preview}<div><small>${place(s)}${s.rare?' · 限定':''}</small><b>${s.name}</b>
      <em>${caption}</em></div></div>
   <p>${s.hint}</p><div class="fgCardFoot">
     <small>${book.shadow.includes(s.id)?'黑衣已摄':'等候 · '+s.action}</small>
     <button type="button" class="smallBtn" data-wild="visit:${s.id}" data-spot="${s.spot}">去取景</button></div>
 </div>`
}
export function guideBook(book,page=0){
 const {found,total,shadow,tears}=bookProgress(book),pages=Math.ceil(total/pageSize)
 const n=clamp(page,0,pages-1)
 const cards=sights.slice(n*pageSize,(n+1)*pageSize)
 return `<div id="wildIndex">
   <div class="fgSummary"><b>月读风物志 <span>${found} / ${total}</span></b>
     <div>${goal('萤火随身灯',found,8)}${goal('黑衣月屑环',shadow,3)}${goal('蓝眼泪水纹',Number(tears),1)}</div>
   </div>
   <p class="fgTip">按 P 取景，点「对准」找奇景。按空格存进相册，首次收录多得 25 星币，升星再补差额。</p>
   <div class="fgCards">${cards.map(s=>cardFor(s,book)).join('')}</div>
   <div class="fgPaging">${button('page:'+(n-1),'上一页','smallBtn',!n)}
     <span>${cards.every(s=>s.rare)?'特别奇景':'沿街寻景'}　${n+1} / ${pages}</span>
     ${button('page:'+(n+1),'下一页','smallBtn',n+1>=pages)}</div>
 </div>`
}

// Keep a missing cover distinct from an undiscovered subject. Album files may
// have been deleted since the shot or may live on the original device.
export function guideCover(book,id,items){
 const mark=book.best[id]
 return mark?items.find(e=>e.id===mark.photoId&&!e.video&&!e.temporary)?.thumb||null:null
}
// A single field-guide entry can have a different snack at the festival.
function subjectAt(s,scene){
 return scene?.phase==='done'&&scene.site?.id==='crane'&&s.id==='sakura_tea_thief'?
   {...s,name:'偷吃鲷鱼烧的纸鹤',action:'停在掌心'}:s
}
export function photoReceipt(shot,before,after,scene){
 const old=before.book||emptyBook(),next=after.book||old
 const changed=shot.entries.filter(e=>next.best[e.id]?.photoId===shot.photoId&&old.best[e.id]?.photoId!==shot.photoId)
 const top=changed[0]||shot.entries[0]
 const parts=[]
 if(top){
   const s=subjectAt(catalog.get(top.id),scene)
   const label=!changed.length?'保留最佳':old.best[top.id]?'升星':'首录'
   parts.push(s.name+' · '+stars(photoStars(top.total))+' '+label)
   if(changed.length>1)parts.push('共更新 '+changed.length+' 种')
 }
 if(after.coins>before.coins)parts.push('+'+(after.coins-before.coins)+' 星币')
 for(const id of after.owned)if(!before.owned.includes(id)&&accessories[id])parts.push('获得'+accessories[id].name)
 return parts.join('　')
}

function hint(subject,item,dynamic){
 if(!item)return subject.hint
 const {h,x,y}=item.screenBox
 if(item.occluded)return '被挡住了，试着转动镜头'
 if(Math.hypot(x-.5,y-.5)>.14)return '把它移到画面中间'
 if(h<.28)return '拉近一点，主体占画面约三分之一'
 if(h>.4)return '拉远一点，留些背景'
 if(item.actionState==='special')return subject.action+' · 空格拍下'
 return dynamic?'等待'+subject.action:'按 D 看它动起来'
}
const el=id=>document.getElementById(id)
export class FieldGuide{
 constructor({sky,getPurse,photos,weather=()=>'clear',lucky=()=>false,onAim=()=>{}}){
   this.sky=sky;this.getPurse=getPurse;this.photos=photos
   this.weather=weather;this.lucky=lucky;this.onAim=onAim
   this.page=0;this.next=0;this.collapsed=false
 }
 get book(){return this.getPurse()?.book||emptyBook()}
 pin(id){
   this.pinned=catalog.has(id)?id:null
   this.next=0;this.collapsed=false
   if(this.pinned)this.page=Math.floor(sights.findIndex(s=>s.id===id)/pageSize)
 }
 bag(){
   if(!this.bound){
     this.bound=true
     el('nightPage').addEventListener('click',e=>{
       const button=e.target.closest('#wildIndex button[data-guide]')
       if(!button||button.disabled)return
       const [key,num]=button.dataset.guide.split(':')
       if(key!=='page')return
       this.page=+num
       el('wildIndex').outerHTML=this.bag()
       this.covers()
     })
   }
   return guideBook(this.book,this.page)
 }
 async covers(){
   const root=el('wildIndex')
   if(!root||!root.querySelector('[data-cover]'))return
   const book=this.book
   let items=[]
   try{items=(await this.photos.all()).items}catch{}
   if(!root.isConnected)return
   for(const node of root.querySelectorAll('[data-cover]')){
     const id=node.dataset.cover,blob=guideCover(book,id,items)
     const lost=()=>{node.innerHTML='<span>'+photoIcon+'原照不在本机</span>'}
     if(!blob){lost();continue}
     const img=document.createElement('img'),url=URL.createObjectURL(blob)
     img.alt=catalog.get(id).name+' · 最佳照片'
     img.onload=()=>URL.revokeObjectURL(url)
     img.onerror=()=>{URL.revokeObjectURL(url);lost()}
     node.replaceChildren(img);img.src=url
   }
 }
 observe(finder){
   const {sky}=this,frame=finder.frame()
   const current=this.weather(),weather=photoWeather.includes(current)?current:'clear'
   const sightings=(sky.town?.sightings?.()||[]).filter(s=>catalog.has(s.id))
   const entries=gradeFrame({view:sky.view,city:sky.city,sightings,figures:frame.walk?.figures,
     event:frame.walk?.event,lucky:this.lucky(),weather,distanceAt:sky.distanceAt})
   return {entries,sightings,weather,outfit:sky.wardrobe.id}
 }
 capture(finder){
   const {weather,outfit,entries}=this.observe(finder)
   return {weather,outfit,entries:entries.map(({id,total})=>({id,total}))}
 }
 receipt(shot,before,after,scene){return photoReceipt(shot,before,after,scene)}
 mount(){
   el('viewBox').insertAdjacentHTML('beforeend',`<div id="wildHud" hidden>
     <div class="fgTools">${button('toggle',photoIcon,'fgFold')}
       <div class="fgWords"><b></b><small></small></div>
       ${button('aim','对准','fgAim')}${button('next','换一个','fgNext')}
     </div><div class="fgHint"></div></div>`)
   const node=this.node=el('wildHud')
   this.title=node.querySelector('b')
   this.status=node.querySelector('small')
   this.tip=node.querySelector('.fgHint')
   this.more=node.querySelector('.fgNext')
   this.toggle=node.querySelector('.fgFold')
   node.addEventListener('click',event=>{
     const b=event.target.closest('button[data-guide]')
     if(!b||!this.finder||!this.target)return
     event.stopPropagation();b.blur()
     const cmd=b.dataset.guide
     if(cmd==='toggle')this.collapsed=!this.collapsed
     if(cmd==='next'){
       const i=this.near.findIndex(e=>e.id===this.target.id)
       this.pin(this.near[(i+1)%this.near.length].id)
     }
     if(cmd==='aim'){
       const entry=this.sky.town.sightings().find(e=>e.id===this.target.id)
       if(!entry||!aimSubject(this.finder,entry)){
         this.tip.textContent='从附近的空处再试一次'
         this.next=performance.now()+1800
         return
       }
       this.pin(entry.id);this.onAim()
     }
     this.next=0
     this.update(this.finder)
   })
 }
 update(finder){
   const changed=finder!==this.finder
   this.finder=finder
   if(!finder||finder.minimal||!(finder.base.walk||finder.base.free)){
     if(this.node)this.node.hidden=true
     this.next=0
     return
   }
   if(!this.node)this.mount()
   const now=performance.now()
   if(!changed&&now<this.next)return
   this.next=now+240
   const {entries,sightings}=this.observe(finder)
   const hero=finder.base.hero.p
   const near=this.near=sightings.filter(s=>dist(hero,s.p)<=subjectRange).sort((a,b)=>dist(hero,a.p)-dist(hero,b.p))
   const choice=near.find(s=>s.id===this.pinned)||near.find(s=>s.id===entries[0]?.id)||near[0]
   this.target=choice
   if(!choice){this.node.hidden=true;return}
   const subject=subjectAt(catalog.get(choice.id),finder.base?.adventure),item=entries.find(e=>e.id===choice.id)
   this.node.hidden=false
   this.node.classList.toggle('folded',this.collapsed)
   this.toggle.title=this.collapsed?'展开风物志':'收起风物志'
   this.toggle.setAttribute('aria-label',this.toggle.title)
   this.toggle.setAttribute('aria-expanded',String(!this.collapsed))
   if(this.collapsed)return
   this.more.hidden=near.length<2
   this.title.textContent=subject.name
   this.status.textContent=item?stars(item.stars)+'　预估 '+item.total+' 分'+(item.lucky?' · 绝佳快门':''):'风物志 · '+place(subject)
   this.tip.textContent=hint(subject,item,finder.live)
   this.node.dataset.special=String(item?.actionState==='special')
 }
}
