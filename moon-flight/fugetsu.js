import {TeaMenu} from './social/tea-menu.js'
import {friendButton} from './scene/invitations.js'
import {heading} from './nightui.js'
import {publishNight} from './town/events.js'
import {lights,opened,packWorld,unpackWorld} from './moonworld.js'
import {tankLink} from './town/pond-view.js'
import {totalCaught} from './fishing/records.js'
import {button as rodButton} from './fishing/views.js'
import {atTea,teaPoints} from './teahouse.js'
import {SceneEditor,btn} from './scene-editor.js'
import {readAsset} from './scene-assets.js'
import {exportMemory,importMemory} from './ai/memory.js'
import {storeMix,cleanMix} from './revel/soundscape-mixer.js'
import {readFairSky} from './atmosphere/weather.js'
import {flat,angle,coords,wrap,clamp,smooth} from './sim.js'
import {sign,openBag,gameMenu,token,playToken} from './satchel.js'
import {Friends} from './friends.js'
import {StreetFriends} from './scene/street-friends.js'
import {Homeward} from './homeward-ui.js'
import {visitSite} from './scene-visits.js'
import {atTable,tableButtons,stopTune} from './fair/teabells.js'
import {stories} from './residents.js'
import {guestLink,guestBook,changeDish,observeRoom,invited,sayHello,answerGuest} from './fugetsu/guest-book.js'
import {guestLine,nearby,pos} from './npc.js'

const el=id=>document.getElementById(id)
const blossom='<svg viewBox="-22 -22 44 44" aria-hidden="true">'+Array.from({length:5},(_,i)=>
 '<path transform="rotate('+i*72+')" d="M0 0Q-12-12-4-19L0-16 4-19Q12-12 0 0Z"/>').join('')+'<circle r="3" fill="#ffdfa3"/></svg>'
const row=body=>'<div class="fuRow">'+body+'</div>'
const notice='<p class="fuError" role="status"></p>'
function journal(events){
 if(!events.length)return ''
 const rows=events.slice().reverse().map(({type,at,visit,light})=>{
   const msg={take:'在霞樱汀收好樱枝',gift:'送花，店主推开北门',visit:'第 '+visit+' 次见面',light:'把窗外换成'+lights[light]}[type]
   const date=at?new Date(at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'旧存档'
   return '<li><span>'+msg+'</span><small>'+date+'</small></li>'
 })
 return '<details class="teaLog"><summary>茶室记事　'+rows.length+' 则</summary><ol>'+rows.join('')+'</ol></details>'
}
export class Fugetsu{
 constructor(out){
   const {sky,root}=out.env
   this.out=out;this.env=out.env;this.w=out.trip
   this.world=sky.world;this.points=teaPoints(sky.city);this.met=false
   el('walkHud').insertAdjacentHTML('beforeend',`
    <nav id="walkShortcuts" aria-label="漫步互动">
     <button class="nightBtn" data-night="talk" title="与旅伴交谈 [C]">${sign('pals')}<span>找旅伴</span></button>
     <button class="nightBtn" data-fu="bag" title="物品栏 [I]">${sign('bag')}物品栏</button>
     <button class="nightBtn" data-fu="games">${sign('games')}互动游戏</button>
    </nav>
    <button id="teaTag" data-fu="home">${blossom}<span lang="ja">風月間</span><small></small></button>
    <aside id="teaWords" aria-live="polite" hidden></aside>`)
   this.tag=el('teaTag');this.words=el('teaWords')
   this.homeward=new Homeward(this)
   this.street=new StreetFriends(this)
   this.party=new TeaMenu(this)
   this.friends=new Friends(this)
   this.editor=new SceneEditor(out,e=>this.commit(e))
   this.editor.run=(k,files,kind)=>this.run(k,files,kind)
   root.addEventListener('click',e=>{
     const b=e.target.closest('[data-fu]')
     if(!b||b.disabled)return
     e.stopPropagation();b.blur();this.run(b.dataset.fu)
   })
   this.update()
 }
 frame(f,ratio){
   const aim=this.target
   f.walk.flowers=this.open
   const {j,echo}=this.homeward
   if(j.trail.length&&!this.editing)f.walk.journey={trail:j.trail,echo,sites:this.w.list}
   observeRoom(this)
   this.decor.locate(this.w)
   if(!this.editing)this.decor.table.frame(f,this.w.time)
   if(aim&&this.words.hidden&&!f.party)f.walk.spots=[...this.w.list,aim]
   if(f.party||this.party.arrival)this.party.frame(f)
   f.walk.figures=this.decor.figures
   if(!this.editing)this.decor.companion.frame(this.w,f,ratio)
   if(this.speaker&&!this.words.hidden)f.walk.speakerFoot=pos(this.speaker)
   // On a narrow phone, fit both sides of the alcove while walking up to the window.
   if(ratio<.74){
     const guest=this.decor.invitee
     const gap=Math.min(flat(this.w.p,this.points.room.p),guest?flat(this.w.p,pos(guest)):Infinity,...this.decor.residents.map(i=>flat(this.w.p,pos(i))))
     const widen=Math.min(35,Math.max(0,(.74-ratio)*116))
     f.cam.fov+=widen*Math.min(1,Math.max(0,(4.8-gap)/2.6))
     if(this.speaker&&!this.words.hidden&&!this.w.pan&&!this.editing){
       const turn=wrap(angle(f.cam.p,pos(this.speaker))-f.cam.yaw)
       const ease=smooth((this.w.time-this.talkAt)/.29)
       // On a phone leave room for the taller portrait and the answer buttons.
       if(Math.abs(turn)<35){
         f.cam.yaw+=ease*clamp(turn*.28,-4,4)
         f.cam.pitch-=ease*2.4
       }
     }
   }
   this.friends.stay.frame(f,ratio)
   this.editor.frame(f,ratio)
 }
 get tea(){return this.world.data.tea}
 get open(){return opened(this.world.data)}
 get hasFlower(){return this.tea.branch==='carried'}
 get available(){return !!this.out.visits.record.sakura?.count}
 get decor(){return this.env.sky.decor}
 get host(){return this.decor.keeper}
 get here(){return atTea(this.w,this.points)||(nearby(this.w,this.host,3.12)?this.points.room:null)}
 get rare(){return invited(this)}
 get guestPrompt(){
   if(this.words.hidden||!this.speaker?.rareGuest)return ''
   return this.words.querySelector('[data-fu^="answerGuest/"]')?.textContent||'收起对话'
 }
 replyToGuest(){
   if(this.busy)return
   const reply=this.words.querySelector('[data-fu^="answerGuest/"]')
   if(reply)return this.run(reply.dataset.fu)
   this.dismiss()
 }
 get visitor(){return this.rare||this.decor.guests.filter(i=>nearby(this.w,i,2.48))
   .sort((a,b)=>flat(this.w.p,pos(a))-flat(this.w.p,pos(b)))[0]}
 dismiss(){
   stopTune()
   this.homeward.cancelMusic()
   this.words.hidden=true;this.speaker=null;this.decor.silence()
 }
 // A greeting is armed again only after the player actually leaves. Closing
 // the speech bubble, changing the view or opening a menu does not re-arm it.
 approach(dt){
   if(this.decor.table.current)return
   if(this.editing)return
   const {w}=this
   if(this.greeted&&!nearby(w,this.greeted,4.05))this.greeted=null
   if(this.busy||w.destination||!this.words.hidden||el('nightPage').open){
     this.waiting=0;return
   }
   const local=this.friends.resident
   // Leave the original E interaction in charge at the landmark itself.
   const who=nearby(w,this.host,3.12)?this.host:this.visitor||(!w.nearby()&&nearby(w,local,1.82)?local:null)
   if(!who||this.greeted){this.waiting=0;return}
   if(this.pendingHello!==who.id){this.pendingHello=who.id;this.waiting=0}
   this.waiting+=dt
   if(this.waiting>=.16){this.waiting=0;this.run('chat',who)}
 }
 engage(i){
   const {w}=this
   if(!i||this.editing)return
   if(i.partySeat)return this.party.menu()
   if(i===this.decor.attractor.actor&&this.rare===i)return sayHello(this)
   if(i===this.decor.companion?.actor)return this.friends.talk(i)
   if(i.street)return this.street.talk(i)
   if(i.body3D||i.windmill)return this.friends.stay.engage(i)
   if(i.site)return this.friends.talk(i)
   const host=i.role==='keeper'
   if(nearby(w,i,host?3.12:2.6)||host&&this.here===this.points.room){
     if(host)return this.meet()
     return this.speak(i.line||guestLine,this.friends.companion.invite(i)+btn('quiet','再会','smallGold'),'hello',i)
   }
   if(host)return this.go(this.points.room)
   const q=pos(i),yaw=angle(w.p,q)
   const [x,y]=coords(q,yaw,-1.85,0)
   const to=w.city.nearest(x,y,1.6)
   if(!to||!w.city.line(to,q))return this.env.say('离她再近一些，就能交谈了。')
   this.go({id:'npc.'+i.id,p:to,yaw,name:i.label||'旅人',verb:'交谈'})
 }
 // A deliberate click takes priority over automatic greetings at the same spot.
 arrived(dest){
   if(dest.ramble){
     this.waiting=0
     this.greeted=this.friends.resident
     return true
   }
   if(dest.invitation){
     this.run('attend/'+dest.id);return true
   }
   if(dest.id==='fugetsu.north'&&this.homeward.active&&this.hasFlower&&this.here===this.points.gate){
     this.run('meet');return true
   }
   if(dest.id==='fugetsu.seat'&&this.here===this.points.room){
     this.run('meet');return true
   }
   const visitor=[...this.decor.guests,...this.decor.residents,this.decor.invitee,this.decor.attractor.actor,...this.street.cast.actors].find(i=>i&&'npc.'+i.id===dest.id)
   if(nearby(this.w,visitor,visitor?.site?3.25:2.6)){
     this.run('chat',dest.spin?{windmill:visitor}:visitor);return true
   }
   return false
 }
 get editing(){return !!this.editor.item}
 get progress(){return this.open?3:this.hasFlower?2:this.available?1:0}
 get target(){return this.open?this.points.room:this.hasFlower?this.points.gate:null}
 get verb(){
   if(!this.here)return ''
   if(!this.open)return this.hasFlower?'送上樱枝':this.here===this.points.gate?'叩门问候':'与店主交谈'
   return this.here===this.points.room?'与店主交谈':'入席看花'
 }
 get next(){
   return ['去霞樱汀','带一枝给茶室','送花到北门','第 '+this.tea.visits+' 次见面 · '+lights[this.tea.light]][this.progress]
 }
 summary(){
   return '<button class="fuBook" data-fu="home">'+blossom+'<b>风月间</b><span>'+this.next+'</span><small>布景 · 存档 ›</small></button>'
 }
 update(){
   const {w}=this
   const s=this.here
   if(!this.editing&&flat(w.p,this.points.room.p)>8)this.met=false
   const away=this.speaker?.site?!nearby(w,this.speaker,3.65):this.speaker?.role==='guest'?!nearby(w,this.speaker,3.5):!s
   if(!this.words.hidden&&(away||w.destination||this.editing))this.dismiss()
   this.tag.hidden=!this.out.seal.hidden||this.editing
   const note=this.world.warning?'仅本页':this.homeward.active?this.homeward.short:this.next
   if(this.tag.lastElementChild.textContent!==note)this.tag.lastElementChild.textContent=note
   this.tag.classList.toggle('holding',this.hasFlower)
   this.friends.update()
   this.party.update(this.out.frame)
 }
 go(point,direct=false){
   this.dismiss()
   this.out.move(point,direct)
 }
 home(){
   const i=this.progress,here=this.here
   const titles=['桥那头的夜樱','把花带到风月间','桥头的约定','茶室已开门']
   const story=['到霞樱汀摇落夜樱。桥的另一头，有人正等着第一枝花。','花瓣落在肩上。选一枝带去茶室，店主会为你推开临桥的木格门。','樱枝已收好。沿桥到北门，靠近后按 E 亲手送花。','你送的樱枝还在茶席旁。北门已经打开，沿桥过来就能望见窗外。']
   const primary=i===0?btn('walkTree','步行前往','smallGold')+btn('tree','直达霞樱汀'):
     i===1?btn('take','带一枝给茶室','smallGold'):
     here&&(!this.open||here===this.points.room)?btn('meet',this.verb,'smallGold'):
     btn('route',this.open?'步行入席':'沿桥去北门','smallGold')+btn('jump',this.open?'直达茶席':'直达北门')
   this.env.page('fu',heading('茶寮・風月間','close','樱枝来信')+
     `<section class="fuPanel invitation"><div class="fuBloom">${blossom}</div>
       <small>${this.open?'北门已开　/　'+this.next:'茶室邀约　/　'+(i+1)+' · 3'}</small>
       <h3>${titles[i]}</h3><p>${story[i]}</p>${row(primary)}
     </section><div class="fuSteps">${['摇落夜樱','带上樱枝','推开北门'].map((txt,k)=>'<span class="'+(k<i?'done':'')+'">'+(k<i?'✓ ':k+1+'　')+txt+'</span>').join('')}</div>
     <button class="fuBook" data-loop="service"><b>深夜茶席</b><span>${this.open?this.world.data.teahouse?.shift?'继续营业':'备菜 · 翻新 · 摆件':'带一枝夜樱开门'}</span><small>经营茶寮　›</small></button>
     ${guestLink(this)}${this.open?tankLink(this.world.data.pond):''}${this.homeward.link()}${this.friendLink()}${this.friends.companion.desk.link()}
     <div class="fuRow hostChoice">${this.open?'<button class="smallBtn" data-wall="jump">照片墙 · 祭典日历</button>':''}<button class="smallBtn" data-wild="gate">北门祈愿铃</button>${btn('findHost','去见店主','smallGold')}${btn('cast','换店主 · 试演')}</div>
     ${row(btn('art','场景布置 · 图片 / Live2D')+btn('store','世界存档'))}${notice}`)
   this.error(this.world.warning||this.env.sky.decor.warning)
 }
 friendLink(){
   return '<button class="fuBook friendLink" data-fu="friends"><b>八景旅伴</b><span>六位故人 · 同行合拍</span><small>'+this.friends.total+' / 16 段回忆　›</small></button>'
 }
 store(msg=''){
   this.env.page('store',heading('世界存档','close','本机 · 第 '+this.world.revision+' 版')+
     `<div class="fuPanel"><h3>${this.open?'北门已开 · '+lights[this.tea.light]:this.hasFlower?'樱枝在手':'未送花'}</h3>
     <p>与店主见面 ${this.tea.visits} 次，场景中有 ${this.world.data.items.length} 件素材。已收集 ${this.friends.total} / 16 段旅伴回忆。归灯游记有 ${this.homeward.j.album.length} 种结局。茶寮 Lv.${this.world.data.teahouse?.level||1}，开店 ${this.world.data.teahouse?.nights||0} 晚，演出印章 ${this.world.data.rhythm?.stamps||0} 枚，异变 ${this.world.data.alley?.seen.length||0} / 24。已钓到或捞到 ${totalCaught(this.world.data.pond)} 尾鱼，射靶完成 ${this.world.data.purse.rounds} 局，现有 ${this.world.data.purse.coins} 星币。</p>
     <p>备份含天象、祭典季、夜市与茶室进度、旅伴回忆、同行进度、小聚邀约、专注票根、声景和场景素材。八景印记、愿笺、照片、茶室小游戏和飞行记录单独保留。</p>
      <label class="mcBackup"><input type="checkbox" id="withMemory" checked>一并导出游记和记忆卡（不含对话原文与截图）</label>
     ${row(btn('export','导出 JSON','smallGold')+btn('import','导入备份'))}
     <input type="file" accept="application/json,.json" id="worldFile" hidden>
     <small>本机存档按浏览器和端口区分。导出文件保留相框位置与纸船上的照片编号，原图和录像留在本机相册。</small>${journal(this.world.data.events)}</div>
     ${row((this.world.canUndo?btn('undo','撤回上一步'):'')+btn('askReset','重置世界')+btn('home','返回风月间'))}${notice}`)
   this.error(msg||this.world.warning)
   el('worldFile').onchange=e=>{if(e.target.files[0])this.run('loadFile',e.target.files[0])}
 }
 error(msg){
   if(!msg)return
   const node=el('nightPage').open&&el('nightPage').querySelector('.fuError')
   if(node)node.textContent=msg
   else this.env.say(msg,4400)
 }
 async commit(e){
   const before=this.world.data.purse
   if(e.type==='purse')e={...e,sky:this.out.market.weather}
   if(e.type==='import'){
     // Test the decoded mesh before replacing the saved world, even when
     // the backup has a well-formed manifest and a damaged .moc3 body.
     const display=this.env.sky.decor
     try{
       if(!e.data.items.some(i=>i.role==='keeper'))await display.prepare(display.cast(e.data.keeper))
       for(const i of e.data.items)await display.prepare(i)
       if(!await this.world.commit(e))throw Error('世界已更新，请重试')
     }catch(error){await display.sync(true);throw error}
   }else if(!await this.world.commit(e))return false
   this.out.pond.sync()
   this.out.range.sync()
   this.out.market.afterWorldChange(e)
   const highlight={take:'在北门拾起了樱枝',gift:'送出樱枝，打开北门',place:'摆放了一件新布景',
      wall:'调整了茶室照片墙','window-rest':'在茶室窗边休息'}[e.type]||
      (e.type==='pond'&&{release:'在河畔放生金鱼',feed:'在鱼缸喂鱼',land:'在霞樱汀钓到一尾鱼',stock:'让鱼住进茶寮窗边',knock:'敲了鱼缸，鱼儿跟着绕圈',letGo:'在放流埠送鱼回河',recall:'在鱼灯巡城遇见放生的鱼'}[e.op])
   if(highlight)this.out.chat?.note(highlight)
   publishNight(this.world,before,e)
   this.env.sky.tea.sync(e.type==='gift')
   if(['wall','reset','undo','import'].includes(e.type))this.env.sky.wall.update()
   if(['undo','reset','import'].includes(e.type)){
     this.w.stop();this.dismiss();this.decor.attractor.clear()
     this.street.reply=null
     this.friends.companion.diary.reset()
     this.met=this.open&&flat(this.w.p,this.points.room.p)<8
     this.greeted=null
     if((this.w.city.cell(...this.w.p)>>10)<9)this.w.place(this.points.gate.p,180)
     await this.env.sky.decor.sync(e.type==='undo')
     this.greeted=this.host
   }
   this.update()
   return true
 }
 speak(text,choices,type='hello',i=this.host){
   this.homeward.cancelMusic()
   this.env.close();this.env.say();this.w.stop();this.out.hideTray()
   if(this.speaker!==i||this.words.hidden)this.talkAt=this.w.time
   this.speaker=i;this.greeted=i;this.waiting=0
   const guest=i.role==='guest'
   const status=i.site?stories[i.site].title:guest?'夜游旅人':this.open?'第 '+this.tea.visits+' 次见面':'初访'
   delete this.words.dataset.ramble
   this.words.dataset.reaction=type
   this.words.dataset.site=i.site||''
   this.words.innerHTML=`<div class="npcHead"><canvas class="npcFace" width="196" height="196" aria-hidden="true"></canvas>
     <div><b></b><small>${status}</small></div>${btn('quiet','收起')}</div><p></p>${row(choices)}`
   this.words.querySelector('b').textContent=i.site?i.name:guest?i.label||'旅人':i.model?i.name+' · 店主':'风月间店主'
   this.words.querySelector('p').textContent=text
   this.words.hidden=false
   this.decor.speak(i,type,this.words.querySelector('canvas'))
 }
 talk(changed=false,revisit=false){
   const sky=lights[this.tea.light]
   const words=changed?'就留这片'+sky+'吧。下次来，我还给你留着这扇窗。':
    this.tea.visits>1?'又见面了。你送的那枝夜樱还在，窗外也留着你上次选的'+sky+'。':'我把樱枝插在窗边了。坐一会儿吧，你想看什么光景？'
   const story=this.homeward.hostText()
   const welcome=(revisit?'上回的'+sky+'还留着。':'')+story
   this.speak(!changed&&story?welcome:words,this.homeward.hostAction()+this.friends.companion.invite(this.host)+friendButton(this.host.model)+Object.entries(lights).map(([k,v])=>btn('light/'+k,v,k===this.tea.light?'smallGold':'smallBtn')).join('')+tableButtons(this,btn)+btn('leave','回霞樱汀'),
     revisit?'return':'reply')
 }
 async meet(){
   const {gate,room}=this.points
   if(!this.here)return this.home()
   const actor=this.host
   if(actor.model&&!this.decor.ready(actor)){
     this.env.say('正在等'+actor.name+'…')
     if(!await this.decor.welcome(actor))this.env.say('店主的模型暂时无法显示')
     if(!this.here||this.w.destination||el('nightPage').open||el('walkHud').hidden)return
   }
   if(!this.open){
     if(!this.hasFlower)return this.speak('桥那头的夜樱开了吗？下次来，能给我带一枝吗？',btn('home','看看邀约','smallGold'))
     return this.speak('是霞樱汀的夜樱呀。把花枝给我，我来推开门，咱们一起看花。',btn('gift','送花，推开北门','smallGold')+btn('quiet','稍后再来'))
   }
   if(this.here===gate)return this.go(room)
   if(!this.met){await this.commit({type:'visit'});this.met=true}
   this.talk(false,this.tea.visits>1)
 }
 async run(key,files,kind){
   if(this.busy)return
   if(key==='teaPhoto')return this.decor.attractor.photo(this)
   this.busy=true
   const [k,a]=key.split('/'),{w,env}=this,{gate,room}=this.points
   const tree=w.list.find(s=>s.id==='sakura')
   try{
     if(env.inAir?.()&&!['bag','games','nightnote','use'].includes(k))env.enterWalk()
     switch(k){
     case 'hostBook':return guestBook(this)
     case 'setDish':return await changeDish(this,a)
     case 'teaVisit':{
       const i=this.decor.attractor.actor
       if(!i||!this.decor.attractor.ready)return guestBook(this)
       env.close();this.dismiss()
       return this.engage(i)
     }
     case 'answerGuest':return await answerGuest(this,a)
     case 'party':return await this.party.action(a)
     case 'companion':return await this.friends.companion.action(a)
     case 'journal':return await this.friends.companion.desk.command(a)
     case 'remember':return this.friends.companion.desk.shelf(a)
     case 'bag':return openBag(this,a)
     case 'games':return gameMenu(this)
     case 'nightnote':return this.out.visitNight('nightnote')
     case 'use':{
       const item=token(this,a?.slice(0,-1),Number(a?.slice(-1)))
       if(item)playToken(this,item)
       return
     }
     case 'sendBranch':
       if(!this.hasFlower)return
       this.go(gate,true);return await this.meet()
     case 'home':return this.home()
     case 'adventure':return await this.out.adventures.open(a)
     case 'friends':return this.friends.directory()
     case 'stay':return await this.friends.stay.action(a)
     case 'streetMeet':return await this.street.meet(a)
     case 'streetCall':return await this.street.talk(this.street.cast.actor(a))
     case 'streetMask':return await this.street.wear()
      case 'streetPhoto':if(this.speaker?.street)env.shoot();return
     case 'trip':return await this.homeward.action(a)
     case 'note':return await this.homeward.answer(Number(a))
     case 'attend':return await this.friends.attend(a)
     case 'find':return await this.friends.find(a)
     case 'serve':case 'table':case 'listen':return atTable(this,k)
     case 'visitSite':return visitSite(this,a)
     case 'call':return this.engage(this.decor.residents.find(i=>i.site===a))
     case 'choose':return await this.friends.choose(Number(a))
     case 'chatAgain':if(this.speaker?.site)this.friends.talk(this.speaker);return
     case 'quiet':this.dismiss();return
     case 'findHost':this.go(room,true);return await this.meet()
     case 'chat':return await this.engage(files)
     case 'tree':case 'walkTree':return this.go(tree,k==='tree')
     case 'take':
       if(!this.available||!await this.commit({type:'take'}))return
       env.sound.play('spring');this.out.seal.hidden=true;this.dismiss();this.home()
       el('nightPage').querySelector('.fuPanel').insertAdjacentHTML('afterbegin','<div class="giftNotice" role="status">'+sign('sakura')+'樱枝已放入物品栏'+(this.out.pond.line.goingHome?btn('sendBranch','带鱼去北门送花','smallGold'):btn('bag','打开物品栏'))+'</div>')
       return
     case 'jump':case 'route':return this.go(this.target,k==='jump')
     case 'meet':return await this.meet()
     case 'gift':
       if(!this.here||!this.hasFlower||!await this.commit({type:'gift'}))return
       this.met=true;w.gesture('promise',false);env.sound.play('finish')
       if(this.out.pond.line.goingHome){
         const {fish}=this.out.pond.line
         this.speak('花枝放在窗边吧。你还带了一尾'+fish.name+'呀，要不要让它住在花影底下？',rodButton('window:'+fish.id,'带鱼去窗边',true)+btn('quiet','等会儿再去'),'gift')
         return
       }
       this.speak('好香啊……谢谢你特意带来。我把它插在窗边。往后从桥上来，就走这扇门吧。',btn('enter',this.here===room?'一起看花':'入席看花','smallGold')+btn('adventure/tea','赴屋顶茶会')+btn('bag','物品栏'),'gift');return
     case 'enter':if(this.here===room)return this.talk();return this.go(room)
     case 'leave':this.met=false;return this.go(tree,true)
     case 'light':
       if(this.here!==room||!await this.commit({type:'light',light:a}))return
       env.sound.play('bell');this.talk(true);return
     case 'store':return this.store()
     case 'export':{
       const extras={fairSky:readFairSky(),soundscape:this.out.focus.mixer.state}
       if(el('withMemory').checked){
         await this.out.chat?.flush()
         extras.memory=await exportMemory()
         if(!extras.memory)throw Error('暂时无法读取游记。取消勾选后可以单独导出世界。')
       }
       const json=await packWorld(this.world.data,extras),link=document.createElement('a')
       link.href=URL.createObjectURL(new Blob([json],{type:'application/json'}))
       link.download='月读星轨_世界存档_v1.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
       return
     }
     case 'import':el('worldFile').value='';el('worldFile').click();return
     case 'loadFile':
       this.pending=null
       this.extras={}
       this.pending=await unpackWorld(files,readAsset,this.extras)
       if(!el('nightPage').open||el('nightPage').dataset.tab!=='store')return
       this.confirm('import','导入将替换星币、射靶进度、奖品、夜市鱼谱、鱼袋、鱼缸、茶席营业、演出成绩、八番街进度、风车之约、归灯游记、茶室进度、旅伴回忆、专注票根和场景素材。'+(this.extras.soundscape?'同时恢复已收集的声景和混音。':'')+'备份中有 '+this.pending.items.length+' 件素材、'+totalCaught(this.pending.pond)+' 尾鱼、'+this.pending.purse.coins+' 星币。');return
     case 'askReset':return this.confirm('reset','将合上北门，重置星币，清除射靶进度、奖品、夜市鱼谱、鱼袋、鱼缸、茶席营业、演出成绩、八番街进度、风车之约、归灯游记、送花进度、店主记忆、旅伴回忆和场景素材。')
     case 'undo':case 'reset':case 'replace':{
       const dialog=el('nightPage'),panel=dialog.firstElementChild
       const restore=k==='replace'&&el('restoreMemory')?.checked&&this.extras.memory
       const choice=readFairSky(),mix=this.out.focus.mixer,previous=cleanMix(mix.state)
       const rollback=k==='undo'&&this.extraUndo?.rev===this.world.revision?this.extraUndo:null
       const event=k==='replace'?{type:'import',data:this.pending,fairSky:this.extras.fairSky}:{type:k}
       if(rollback)event.fairSky=rollback.fairSky
       if(!await this.commit(event))return
       const imported=k==='replace'?this.extras.soundscape:rollback?.soundscape
       this.extraUndo=k==='undo'?null:{rev:this.world.revision,fairSky:choice,soundscape:imported?previous:null}
       if(imported){mix.stop();mix.state=imported;storeMix(imported);mix.sync()}
       this.pending=null
       this.extras=null
       let note=this.world.warning||'已更新世界，八景和飞行记录保持原状。'
       if(restore){
         await this.out.chat?.leave()
         const saved=await importMemory(restore)
         this.out.chat?.enter()
         note=saved?'已导入世界、游记和记忆卡。':'已导入世界。游记写入失败，请检查本机存储。'
       }
       if(dialog.open&&dialog.firstElementChild===panel)this.store(note)
       else if(!dialog.open)this.env.say(note)
       return
     }
     default:return await this.editor.action(k,a,files,kind)
     }
   }catch(e){this.error(e?.message||'操作失败，请重试')}
   finally{this.busy=false}
 }
 confirm(k,msg){
   const memory=k==='import'&&this.extras?.memory
   const option=memory?'<label class="mcBackup"><input type="checkbox" id="restoreMemory">用备份替换本机的游记、记忆卡和记忆开关（'+memory.trips.length+' 篇 · '+memory.facts.length+' 张）。此项单独保存，无法随世界撤回。</label>':''
   this.env.page('store',heading('确认更改')+'<div class="fuPanel"><p>'+msg+' 世界可撤回一步，手帐、相册与飞行记录不受影响。</p>'+option+
    row(btn('store','取消')+btn(k==='reset'?'reset':'replace',k==='reset'?'确认重置':'确认导入','smallGold'))+'</div>'+notice)
 }
}
