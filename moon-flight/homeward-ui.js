import {heading} from './nightui.js'
import {btn} from './scene-editor.js'
import {nearby} from './npc.js'
import {ending,endings,goal,replyPattern,tripActive} from './homeward.js'

const el=id=>document.getElementById(id)
const row=body=>'<div class="fuRow">'+body+'</div>'
const lantern='<svg viewBox="0 0 42 52" aria-hidden="true"><path d="M21 1V8M12 8H30M12 40H30M21 40V51M17 44V49M25 44V49"/><path d="M15 9C-3 14-3 34 15 39H27C45 34 45 14 27 9Z"/><path d="M17 9C8 17 8 31 17 39M25 9C34 17 34 31 25 39"/><path class="lampHeart" d="M21 16L23 22L28 24L23 26L21 32L19 26L14 24L19 22Z"/></svg>'
const stages={
 glow:['表参道','认一盏灯','去表参道点一盏灯，再和灯下的旅伴聊聊。'],
 river:['月读川床','给灯找个向导','水边的旅伴认识一队小鲸灯。去问问它们愿意怎么带路。'],
 chime:['太鼓桥','让桥听见','桥上的三只风铃能把水声传到风月间。听过铃声，再用同样的顺序回应。'],
 sakura:['霞樱汀','采一枝夜樱','风月间的北门还关着。到霞樱汀摇落夜樱，带一枝给店主。'],
 north:['风月间北门','敲开北门','樱枝在手，送给守在北门的店主。'],
 tea:['风月间茶席','留灯给谁','店主点好了灯芯。坐到茶席，和她一起决定把灯留在哪里。'],
 finish:['表参道','报一声平安','带着回信去找表参道的旅伴。她还在灯下等你。'],
 done:['表参道','一盏归灯','归灯已经安放好了。沿着旧路再访，听听旅伴怎么说。']
}
const epilogues=[
 '北门开了。晚归的人沿着一列灯找来，你的茶还热着。',
 '小鲸把灯送去了河面。每过一条船，就有一尾小灯转身送它。',
 '北门一左一右亮起两盏灯。一盏等客人，一盏等店主打烊。',
 '海盐和奶霜挨在一起。最后一班船走远了，河上还有两点亮光。'
]
const notes=['低','中','高']
const when=at=>new Date(at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
const logLine=({site,choice})=>{
 const marks={glow:['接下暖灯','接下双子灯'],river:['请小鲸排队引路','请海盐和奶霜并游'],chime:['回奏出港曲','回奏归航曲'],tea:['留在风月间北门','为夜渡的船引路']}
 return site==='finish'?'终章 · '+endings[choice]:marks[site][choice]
}
export class Homeward{
 constructor(tea){this.tea=tea}
 get data(){return this.tea.world.data}
 get j(){return this.data.journey}
 get next(){return goal(this.data)}
 get active(){return tripActive(this.j)}
 get lit(){return !!(this.data.encounters.glow||this.tea.out.visits.record.glow?.count)}
 get destination(){return this.next==='finish'?'glow':this.next}
 get short(){return '归灯 · '+stages[this.next][0]}
 get paired(){return this.j.trail[1]?.choice===1}
 get hostReady(){return this.tea.here===this.tea.points.room&&this.tea.speaker===this.tea.host}
 link(){
   const current=this.next==='done'?endings[ending(this.j)]:stages[this.next][0]
   const extra=this.active?this.j.trail.length+' / 5':this.next==='done'?this.j.album.length+' / 4 结局':'沿途邀约'
   return '<button class="fuBook tripLink" data-fu="trip">'+lantern+'<b>一盏归灯</b><span>'+current+'</span><small>'+extra+'　›</small></button>'
 }
 page(){
   const {tea,j,next}=this,[where,title,lead]=stages[next]
   tea.dismiss()
   const done=next==='done',key=ending(j)
   const top=done?endings[key]:title
   const text=done?epilogues[key]:next==='glow'&&this.lit?'表参道有盏灯认得你了。去听听旅伴的托付。':
     next==='sakura'&&tea.available?'你已经在霞樱汀摇落过夜樱。选一枝带到北门吧。':lead
   const cta=done?btn('trip/replay','再走一程','smallGold')+btn('trip/jump','去看归灯'):
     next==='sakura'&&tea.available?btn('take','带一枝给茶室','smallGold')+btn('trip/jump','再看一次夜樱'):
       btn('trip/walk','步行前往','smallGold')+btn('trip/jump','直达赴约')
   const log=j.trail.map(e=>'<li><span>'+logLine(e)+'</span><small>'+when(e.at)+'</small></li>').join('')
   const gallery=endings.map((name,k)=>{
     const a=j.album.find(b=>b.key===k)
     return '<li class="'+(a?'won':'locked')+'">'+lantern+'<span>'+(a?name:'未点亮')+'<small>'+(a?'第 '+a.count+' 次 · '+when(a.at):(k>1?'并游':'小鲸队')+' · '+(k%2?'河上':'北门'))+'</small></span></li>'
   }).join('')
   tea.env.page('homeward',heading('一盏归灯','close','风月间 · 夜行游记')+
     '<section class="fuPanel tripNote">'+lantern+'<small>'+where+'　/　'+(done?'终章':(j.trail.length+1)+' · 5')+'</small>'+
     '<h3>'+top+'</h3><p>'+text+'</p>'+row(cta+btn('trip/free','自由漫步'))+'</section>'+
     (log?'<ol class="tripLog">'+log+'</ol>':'')+
     '<div class="tripAlbum"><h3>灯影收藏　'+j.album.length+' / 4</h3><ul>'+gallery+'</ul></div>'+
     row(btn('home','风月间')+btn('friends','八景旅伴')+btn('store','世界存档'))+'<p class="fuError" role="status"></p>')
   tea.error(tea.world.warning)
 }
 async guide(direct){
   const {tea,next}=this,{w,points}=tea
   if(next==='north'||next==='tea'){
     const s=next==='north'?points.gate:points.room
     if(tea.here===s||direct){
       tea.go(s,true)
       return tea.meet()
     }
     return tea.go(s)
   }
   const id=next==='done'?'glow':this.destination
   const site=w.list.find(s=>s.id===id)
   if(!site)return
   if(direct)return tea.friends.find(id)
   const local=tea.decor.residents.find(i=>i.site===id)
   if(local&&nearby(w,local,3.25)){
     tea.dismiss();tea.env.close();w.stop()
     return tea.friends.attend(id)
   }
   // Walking to a companion uses the existing navigation controller. The
   // destination carries the site key even before the actor is streamed in.
   return tea.go({...tea.friends.viewAt(site),invitation:true,verb:'赴约'})
 }
 // A stamp or a character's answer is the trigger. Simply walking past the
 // opening scene must not give a hidden item or overwrite an old choice.
 invitation(site){
   if(site==='glow'&&this.next==='glow'&&this.lit)return btn('trip/begin','接下归灯','smallGold')
   if(site==='glow'&&this.next==='finish')return btn('trip/finish','把回信交给她','smallGold')
   if(site==='chime'&&this.next==='chime')return btn('trip/listen','听铃回奏','smallGold')
   if(site==='river'&&this.next==='river')return ''
   return this.next==='done'&&site==='glow'?btn('trip','翻开归灯游记'):''
 }
 greeting(site,fallback){
   const {next,j}=this
   if(site==='glow'){
     if(next==='glow'&&this.lit){
       const lead=fallback.startsWith('上次')||fallback.startsWith('今天换我')?fallback.split('。')[0]+'。':''
       return lead+'你点的灯里有一盏不肯飞高。它想给晚归的人照路，能带它去川床问问小鲸吗？'
     }
     if(next==='finish')return '我看见桥上的铃亮了！'+(this.paired?'连海盐和奶霜也游回来了。':'小鲸排成了一列。')+'店主托你带了什么话？'
     if(next==='done')return epilogues[ending(j)]+' 想再点一盏吗？'
     if(this.active)return '你接走的灯还在发亮。下一站是'+stages[next][0]+'，别急，我在这里等回信。'
   }
   if(site==='river'){
     if(next==='river')return '你把表参道的灯带来了！要让小鲸排成一列，还是叫海盐和奶霜一起带路？它们记得两首不同的曲子。'
     if(j.trail.length>1)return (this.paired?'海盐和奶霜一听见你就并排游过来了。':'那列小鲸灯又在排队等你了。')+
       (next==='chime'?'桥上的风铃还在等你回一声。':j.trail[3]?.choice?'它们每晚都在给船引路。':'听，灯芯还在唱。')
   }
   if(site==='chime'&&next==='chime')return (this.paired?'两盏灯是从海上回来的，得吹一段归航曲。':'一排小鲸要出港啦，给它们送一程吧。')+'听好三声铃，再照着敲给我听。'
   if(site==='chime'&&j.trail.length>=3)return '我认得你敲过的'+(this.paired?'归航曲':'出港曲')+'。现在桥上的风也会唱了。'
   if(site==='sakura'&&next==='sakura')return '听到桥上传来的铃了吗？店主等那盏灯很久了，带一枝樱花去敲门吧。'
   return fallback
 }
 hostText(){
   if(this.next==='tea')return (this.paired?'两点灯影一前一后游过来了。':'桥上三声铃刚落，门外就排好了一列灯。')+'这盏归灯，你想把它留给谁？'
   if(this.next==='finish')return '我把回信系在灯穗上了。替我告诉表参道的朋友，今晚有人等她回来。'
   if(this.next==='done')return this.j.trail[3].choice?'窗外那道亮光是你留下的。今晚最后一班船也靠岸了。':'北门外的灯还亮着。今天第一位客人就是循着它来的。'
   return ''
 }
 hostAction(){
   if(this.next==='tea')return btn('trip/offer','安放归灯','smallGold')
   if(this.next==='finish')return btn('trip','带回信去表参道')
   return ''
 }
 nextButtons(){return btn('trip/jump','去'+stages[this.next][0],'smallGold')+btn('trip','看路线')+btn('trip/free','自由漫步')}
 afterRiver(i){
   const text=this.paired?'听，海盐和奶霜在唱归航曲，声音从高到低。带去太鼓桥，别让最后一个音落水呀。':
     '小鲸要出港啦！听见了吗？一声比一声高。去太鼓桥把这段曲子敲给风听吧。'
   this.tea.speak(text,this.nextButtons(),'gift',i)
 }
 cancelMusic(){
   this.echo=null
   this.tea.words.removeAttribute('data-echo')
 }
 listen(i){
   const {tea}=this
   const keys=notes.map((label,k)=>btn('note/'+k,label+'音')).join('')
   tea.w.event=null
   tea.out.notice=0
   tea.speak('先听三声，再按相同的顺序敲铃。',keys+btn('trip/listen','再听一遍'),'hello',i)
   tea.words.dataset.echo='1'
   const ribbon=document.createElement('div')
   ribbon.className='chimeScore'
   ribbon.innerHTML=notes.map(()=>'<i>·</i>').join('')
   tea.words.querySelector('p').after(ribbon)
   this.echo={i,age:0,cue:0,notes:[],pattern:replyPattern(this.j),ring:-1,flash:0}
   this.refresh()
 }
 refresh(hint){
   const e=this.echo,box=this.tea.words,ready=e.cue===4
   const score=box.querySelectorAll('.chimeScore i')
   for(const [k,b] of box.querySelectorAll('[data-fu^="note/"]').entries()){
     b.disabled=!ready
     b.classList.toggle('playing',e.ring===k&&e.flash>0)
     const n=ready?e.notes[k]:k<e.cue?e.pattern[k]:undefined
     score[k].textContent=notes[n]||'·'
     score[k].classList.toggle('sounded',n!==undefined)
   }
   if(hint)box.querySelector('p').textContent=hint
 }
 sound(k){
   this.echo.ring=k;this.echo.flash=.48
   this.tea.env.sound.play('bell',k)
 }
 tick(dt){
   const e=this.echo
   if(!e)return
   if(e.i!==this.tea.speaker||!this.tea.words.dataset.echo||this.tea.w.destination||!nearby(this.tea.w,e.i,3.5)){
     this.cancelMusic();return
   }
   if(el('nightPage').open)return
   e.age+=dt
   if(e.flash>0){
     e.flash=Math.max(0,e.flash-dt)
     if(!e.flash)this.refresh()
   }
   if(e.cue<3&&e.age>=.38+e.cue*.7){
     this.sound(e.pattern[e.cue++])
     this.refresh()
   }else if(e.cue===3&&e.age>=2.73){
     e.cue=4
     this.refresh('轮到你啦。把刚才的三声敲回来。')
   }
 }
 async answer(k){
   const e=this.echo,{tea}=this
   if(!e||e.cue!==4||![0,1,2].includes(k)||this.next!=='chime'||tea.words.hidden||
     e.i!==tea.speaker||!nearby(tea.w,e.i,3.5)||el('nightPage').open||tea.w.destination)return
   this.sound(k)
   const n=e.notes.length
   if(e.pattern[n]!==k){
     e.notes=[]
     this.refresh('第'+(n+1)+'声是'+notes[e.pattern[n]]+'音。再从头试一次，或点「再听一遍」。')
     return
   }
   e.notes.push(k)
   this.refresh(n<2?'听见了，再接一声。':'第三声落在水面上。')
   if(n!==2)return
   const score=e.notes.slice()
   e.notes=[]
   if(!await tea.commit({type:'journey',site:'chime',notes:score}))return
   if(this.echo!==e)return
   const {w}=tea
   w.interact({...w.list.find(s=>s.id==='chime'),gesture:'point'},0)
   w.event.choice=this.paired?1:0
   w.event.noteIndex=2
   const extra=tea.open?'茶室的窗子亮了，灯在等你给它挑一个家。':tea.hasFlower?'拿好樱枝，去敲风月间的北门吧。':'灯芯醒了！去霞樱汀带一枝花，店主就知道是谁来了。'
   tea.speak(extra,this.nextButtons(),'gift',e.i)
 }
 async action(kind){
   const {tea,next}=this,{speaker:i,env,w}=tea
   if(!kind)return this.page()
   if(kind==='free'){
     tea.dismiss();env.close();w.stop();tea.out.seal.hidden=true
     return
   }
   if(kind==='walk'||kind==='jump')return this.guide(kind==='jump')
   if(kind==='replay'&&next==='done'){
     env.page('tripAgain',heading('再走一程')+'<div class="fuPanel"><p>把这一程收进灯影收藏，回到表参道重新接灯。茶室、旅伴回忆、八景印记和场景布置都会保留。</p>'+
       row(btn('trip','先不重游')+btn('trip/again','收好游记，重新出发','smallGold'))+'</div>')
     return
   }
   const record=(site,choice,notes)=>tea.commit({type:'journey',site,choice,notes})
   if(kind==='again'&&next==='done'&&el('nightPage').open&&el('nightPage').dataset.tab==='tripAgain'){
     if(await record('again'))return this.guide(true)
     return
   }
   if(tea.words.hidden||!i||w.destination||tea.editing||el('nightPage').open)return
   if(!nearby(w,i,3.5)&&!this.hostReady)return
   if(kind==='begin'&&next==='glow'&&i.site==='glow'&&this.lit){
     if(!await record('glow',this.data.encounters.glow?.last??0))return
     env.sound.play('launch')
     tea.speak('接稳啦！走到哪里，它都会跟在你身边。去月读川床找小鲸，回来记得告诉我，它最后去了哪儿。',this.nextButtons()+btn('bag','物品栏'),'gift',i)
   }else if(kind==='listen'&&next==='chime'&&i.site==='chime')this.listen(i)
   else if(kind==='offer'&&next==='tea'&&this.hostReady){
     tea.speak('北门外常有人冒夜赶路，河上也还有一班渡船。你想把光留在哪边？',
       btn('trip/door','挂在北门','smallGold')+btn('trip/boat','照亮夜渡')+btn('trip','想一想'),'reply')
   }else if((kind==='door'||kind==='boat')&&next==='tea'&&this.hostReady){
     if(!await record('tea',kind==='boat'?1:0))return
     env.sound.play('finish')
     tea.speak((kind==='boat'?'看，窗边挂起了纸船，渡口也会亮起来。':'看，门边亮起来了。')+'我写好了回信。告诉那位朋友，今晚也有人为她留灯。',this.nextButtons()+btn('bag','物品栏'),'gift')
   }else if(kind==='finish'&&next==='finish'&&i.site==='glow'){
     if(!await record('finish'))return
     env.sound.play('finish')
     w.interact(w.list.find(s=>s.id==='glow'),0)
     w.event.choice=this.j.trail[1].choice
     const k=ending(this.j)
     tea.speak('「'+endings[k]+'」　'+epilogues[k]+'谢谢你把这封信带回来。',btn('trip','收好游记','smallGold')+btn('trip/free','继续漫步'),'return',i)
   }
 }
}
