import {postcards,byCard,cardPlace,checkFrame,dailyCards,requirement} from '../photo/viewfinder.js'
import {dayKey} from '../stalls/omikuji.js'
import {dist} from '../sim.js'

const btn=(key,text,primary=false)=>`<button type="button" class="lotBtn${primary?' lotPrimary':''}" data-post="${key}">${text}</button>`
const badge=(name,on=false)=>`<span class="postBadge${on?' sealed':''}">${name}</span>`
// A tiny ink landscape for each location. Its position and painted accents
// come from the same subject as the requested snapshot.
const prints=[
 'M21 47Q81 63 139 47L136 54Q80 69 24 54Z M28 73H132V79H28Z M42 55H51L49 107H39Z M109 55H118L121 107H111Z',
 'M8 86Q80 9 152 86Q80 33 8 86Z M27 68V49H31V65Z M80 47V31H84V47Z M128 65V49H132V70Z M21 57Q80 9 139 57Q80 15 21 58Z',
 'M24 59H58L53 87H29Z M19 57L41 46L63 57Z M91 65H124L119 93H96Z M86 62L108 52L130 62Z',
 'M36 45H124V97H36Z M44 53V89H116V53Z M56 51H61V92H56Z M78 51H82V92H78Z M99 51H104V92H99Z M18 42L80 21L142 42Z',
 'M21 62Q73 4 139 54Q106 45 80 63Q58 50 21 62Z M78 55H82V99H78Z',
 'M12 78L39 54L72 78Z M49 89L80 37L111 89Z M74 96L114 50L155 96Z M29 91H136V101H29Z',
 'M19 69L80 46L141 69L117 70V88H137V97H23V88H43V70Z M56 71V88H104V71Z M48 38L80 22L112 38Z',
 'M49 96Q12 46 66 29Q82 19 80 49Q112 15 126 52Q120 68 102 65Q119 97 94 106Q75 104 79 68Q71 97 49 96Z',
 'M9 68Q80 20 151 68Q80 35 9 68Z M9 77Q80 124 151 77Q80 106 9 77Z',
 'M18 99H142V92H18Z M34 91V59H125V91Z M41 77H119V64H41Z M23 54L80 32L137 54Z M77 22H83V34H77Z',
 'M9 35Q54 76 89 33T155 27Q133 26 111 51Q69 91 9 35Z M22 52Q58 95 113 55L148 40Q82 118 22 52Z',
 'M32 67H76Q73 93 57 93Q36 93 32 67Z M84 67H128Q125 93 109 93Q88 93 84 67Z M20 95H140V99H20Z'
]
function engraving(c){
 const i=postcards.indexOf(c)
 return `<svg class="postInk" viewBox="0 0 160 110" aria-hidden="true">
 <rect width="160" height="110" fill="#f4dec0"/>
 <circle cx="${i%2?37:112}" cy="31" r="17" fill="#df8065"/>
 <path fill="#bec7c2" d="M0 63L30 33L68 77L112 54L160 81V110H0Z"/>
 <path fill="#85949e" d="M0 82L28 72L66 98L121 68L160 93V110H0Z"/>
 <path fill-rule="evenodd" d="${prints[i]}" fill="${i%3===0?'#924342':'#483854'}"/>
 <path d="M-10 95Q40 90 75 97T170 93M-10 102Q24 97 68 102T180 98" fill="none" stroke="#f5e0b9" stroke-width="2"/>
 </svg>`
}
export class PostcardWalk{
 constructor(field){
   this.field=field
   this.camera=field.camera
   this.env=field.env
   this.tea=field.tea
   this.env.root.addEventListener('click',e=>{
     const b=e.target.closest('button[data-post]')
     if(!b||b.disabled||this.tea.busy)return
     e.stopPropagation();b.blur()
     const [k,id]=b.dataset.post.split(':')
     this.command(k,id).catch(err=>this.tea.error(err.message))
   })
 }
 get cards(){return this.field.data.cards}
 get state(){
   const {field,tea}=this
   return {form:field.sky.wardrobe.id,light:tea.world.data.tea.light,weather:field.market.weather,open:tea.open}
 }
 get current(){return byCard[this.selected]}
 place(card){return cardPlace(card,this.field.w,this.tea.points)}
 bag(){
   const s=this.state,{stamps}=this.cards
   const picks=dailyCards(this.cards),count=Object.keys(stamps).length
   const list=picks.map(id=>{
     const c=byCard[id],found=stamps[id],need=requirement(c,s)
     const mode=need?need.includes('礼装')?'change':need.includes('等')?'sky':'tea':'go'
     const main=mode==='go'?'去取景':mode==='change'?'换装去拍':mode==='sky'?'看天象':'去风月间'
     return `<li data-postcard="${id}">
       <div class="postVista"${found?' data-photo="'+found+'"':''}>${engraving(c)}${badge(c.stamp,found)}</div>
       <b>${c.title}</b><small>${c.where} · ${c.need}</small><p>${c.hint}</p>
       <small class="postPrice">${found?'✓ 已盖邮戳':need||'首拍 +'+c.coins+' 星币'}</small>
       <div>${btn(mode+':'+id,main,!found&&!need)}${btn('swap:'+id,'换一张')}</div>
     </li>`
   }).join('')
   return `<section class="postPage"><ul>${list}</ul>
     <div class="stampRack">${postcards.map(c=>badge(c.stamp,stamps[c.id])).join('')}</div>
     <div class="postFoot"><div><b>邮戳　${count} / ${postcards.length}　·　${count>=3?'已获得复古相机':'集齐 3 张可领复古相机'}</b>
       <small>按 P 后转动镜头。四角亮起时按空格保存，未拍完的卡会保留。</small></div>
       ${btn('collage','拼贴游记',true)}</div>
     </section>`
 }
 async covers(){
   const views=[...document.querySelectorAll('#nightPage .postVista[data-photo]')]
   if(!views.length)return
   let photos=[]
   try{photos=(await this.camera.photos.all()).items}catch{return}
   for(const node of views){
     const shot=photos.find(e=>e.id===node.dataset.photo)
     if(!node.isConnected||!shot?.thumb)continue
     const img=new Image(),url=URL.createObjectURL(shot.thumb)
     img.onload=()=>{URL.revokeObjectURL(url);if(node.isConnected)node.firstElementChild.replaceWith(img)}
     img.onerror=()=>URL.revokeObjectURL(url)
     img.alt='已收录的实拍';img.src=url
   }
 }

 async command(k,id){
   if(k==='sky')return this.tea.run('bag/sky')
   if(k==='tea')return this.tea.run('home')
   if(k==='collage'){
     const {openCollage}=await import('../photo/collage.js')
     return openCollage({env:this.env,photos:this.camera.photos,world:this.tea.world.data,
       weather:this.field.market.weather,back:()=>this.tea.run('bag/cards')})
   }
   if(k==='cancel'){
     this.selected=null
     this.update(null)
     this.field.guide.update(this.camera.view)
     return
   }
   if(k==='align'&&this.camera.view&&this.current)return this.compose(this.camera.view,true)
   if(!Object.hasOwn(byCard,id))return
   if(k==='swap'){
     this.tea.busy=true
     try{
       if(!await this.tea.commit({type:'purse',op:'swap',day:dayKey(),id,seq:this.cards.seq}))return
     }finally{this.tea.busy=false}
     if(id===this.selected)this.selected=null
     return this.tea.run('bag/cards')
   }
   const c=byCard[id]
   if(k==='change'&&!await this.field.sky.wardrobe.change(id==='vf_shadow_bridge'?'shadow':'white'))
     return this.tea.error('造型暂时不可用。')
   const why=requirement(c,this.state)
   if(why)return this.tea.error(why+'，也可以先换一张。')
   this.field.request=null;this.field.guide.pin(null)
   this.selected=c.id
   const place=this.place(c)
   if(place.air)this.env.launch(place.p,c.yaw,c.pitch)
   else{
     this.field.go({p:place.p,yaw:c.yaw})
     const w=this.field.w
     w.pitch=c.pitch
     w.range=4.1
     w.viewYaw=c.yaw
     if(id==='vf_parade_wave')w.gesture('peace')
     this.field.out.show()
   }
   this.env.say(c.title+' · 按 P 取景，拖动调整角度，亮起金框时拍下。',4500)
 }
 frame(finder){
   const card=this.current
   if(!card||!finder)return null
   const f=finder.frame(),p=f.walk?.p||f.hero.p
   const place=this.place(card)
   if(!p||dist(place.p,p)>9||!!f.free!==place.air)return null
   return checkFrame(card,place,{...this.state,p,cam:f.cam,air:!!f.free,landscape:finder.landscape,pose:finder.pose})
 }
 compose(finder,aligned=false){
   const c=this.current
   if(!this.frame(finder))return
   const peace=c.id==='vf_parade_wave'
   const portrait=peace||['vf_shadow_bridge','vf_veil_back','vf_companion_tea'].includes(c.id)
   Object.assign(finder,{original:false,subjectPivot:null,focusAt:0,spin:false,
     yaw:c.yaw+(aligned?0:22),pitch:c.pitch,landscape:!portrait,
     roll:0,fov:portrait?40:52,raise:c.id==='vf_river_mirror'?-.4:.2,along:0,shift:portrait?.51:0,
     range:portrait?4.25:4.9,pose:peace?'peace':'now',p:.53,facing:peace})
   this.camera.update()
 }
 update(finder){
   const q=this.frame(finder)
   const visible=q&&!finder.minimal
   if(visible&&!this.node){
     const box=document.getElementById('viewBox')
     box.insertAdjacentHTML('beforeend',`<div id="postFinder" hidden>
       <div><b></b><small></small></div>${btn('align','对齐')+btn('cancel','收起')}</div>`)
     this.node=document.getElementById('postFinder')
     this.rim=box
     this.title=this.node.querySelector('b')
     this.tip=this.node.querySelector('small')
   }
   if(!this.node)return !!q
   this.node.hidden=!visible
   this.rim.classList.toggle('postalMatch',!!(visible&&q.match))
   if(visible){
     const title='寻景　'+this.current.title
     const tip=q.match?'已对齐 · 空格拍摄':q.issue
     if(this.title.textContent!==title)this.title.textContent=title
     if(this.tip.textContent!==tip)this.tip.textContent=tip
   }
   return !!q
 }
 capture(finder){
   if(!this.frame(finder)?.match||this.cards.stamps[this.selected])return
   return {id:this.selected,day:dayKey(),seq:this.cards.seq}
 }
 receipt(post,before,after){
   const c=byCard[post?.id]
   if(!c||before.cards.stamps[c.id]||!after.cards.stamps[c.id])return ''
   this.selected=null
   return '邮戳「'+c.stamp+'」　+'+c.coins+' 星币'+(!before.owned.includes('instant_cam')&&after.owned.includes('instant_cam')?'　获得复古拍立得相机':'')
 }
}
