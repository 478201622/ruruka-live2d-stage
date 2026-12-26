import {friendButton} from './scene/invitations.js'
import {heading} from './nightui.js'
import {project} from './sky.js'
import {clamp,flat} from './sim.js'
import {hosts,nearby,pos,defaultKeeper} from './npc.js'
import {performer,stories} from './residents.js'
import {btn} from './scene-editor.js'
import {activityLink} from './scene-visits.js'
import {owned,receipt,choiceLabel} from './satchel.js'
import {GuestVisit} from './guest-visit.js'
import {CompanionMenu} from './social/companion-menu.js'

const el=id=>document.getElementById(id)
const count=mark=>!mark?0:mark.seen===3?2:1
export class Friends{
 constructor(tea){
   this.tea=tea
   this.stay=new GuestVisit(tea)
   this.companion=new CompanionMenu(tea)
   const label=this.label=document.createElement('button')
   label.id='friendName';label.hidden=true
   el('walkHud').append(label)
 }
 get memories(){return this.tea.world.data.encounters}
 get total(){return Object.values(this.memories).reduce((n,m)=>n+count(m),0)}
 get resident(){
   const {w,decor}=this.tea
   return decor.residents.find(i=>!i.companion&&decor.ready(i)&&nearby(w,i,2.52))
 }
 get nearest(){
   const {w,decor}=this.tea
   const local=this.resident,guest=decor.invitee
   if(!nearby(w,guest,2.52))return local||this.tea.street.nearest()||(!this.tea.out.market?.snacks?.canBite&&!decor.companion.pause&&nearby(w,decor.companion.actor,3.22)?decor.companion.actor:null)
   return local&&flat(w.p,pos(local))<=flat(w.p,pos(guest))?local:guest
 }
 directory(){
   const {w,host,env}=this.tea
   const cards=w.list.map(s=>{
     const key=performer(s.id,host.model),story=stories[s.id]
     const mark=this.memories[s.id],seen=count(mark)
     return `<button class="friendCard" data-fu="find/${s.id}" aria-label="去${s.name}见${hosts[key][0]}">
       <img alt="" src="./guests/${key}.webp">
       <span><small>${s.name}</small><strong>${hosts[key][0]}</strong>
       <em>${story.title}</em></span><span class="friendState">${seen===2?'已集齐':seen?'再会':'初见'}<span>${[0,1].map(b=>'<i class="'+(mark?.seen&1<<b?'lit':'')+'"></i>').join('')}</span></span>
     </button>`
   }).join('')
   env.page('friends',heading('八景旅伴','close','已收集 '+this.total+' / 16 段回忆')+
     this.companion.panel()+this.tea.party.link()+this.companion.desk.link()+this.stay.card()+'<button class="fuBook" data-city="tab/people"><b>街巷旅人</b><span>交谈、邀逛与街边演出</span><small>相遇地点 ›</small></button><div class="friendsGrid">'+cards+'</div><p class="castNote">和旅人交谈时选「一起逛逛」。按 P 合影，点同行名牌可以选路或告别。</p>'+
     '<div class="fuRow">'+btn('findHost','去风月间见店主','smallGold')+btn('adventure','旅伴邀约')+btn('parade','移动试演')+
     (this.stay.record.current?btn('stay/preview','3D 旅客'):'')+btn('art','布置自己的旅人')+
     btn('home','风月间')+'</div><p class="fuError" role="status"></p>')
 }
 viewAt(site){
   // Look across the narrow boardwalk on both walking and direct arrivals.
   return site.id==='river'?{...site,yaw:site.yaw+(innerWidth/innerHeight<.82?24:27)}:site
 }
 async find(id){
   const {tea}=this,{w,decor}=tea
   const site=w.list.find(s=>s.id===id)
   if(!site)return
   tea.greeted=null
   tea.go(this.viewAt(site),true)
   if(id==='river')w.pitch=20
   decor.locate(w,true)
   return this.attend(id)
 }
 async attend(id){
   const {tea}=this,{w,decor}=tea
   const actor=decor.residents.find(i=>i.site===id)
   if(!actor)return
   if(!decor.ready(actor))tea.env.say('正在等'+actor.name+'…')
   if(!await decor.welcome(actor))throw Error('旅伴未能到场，请重新赴约')
   if(!el('nightPage').open&&!w.destination&&!el('walkHud').hidden&&nearby(w,actor,5)){
     tea.out.notice=0;tea.out.seal.hidden=true
     this.talk(actor)
   }
 }
 talk(i){
   const {tea}=this,{w}=tea,id=i.site,story=stories[id]
   if(i.companion&&(!story||!nearby(w,i,3.25)))return this.companion.talk()
   if(!nearby(w,i,3.25)){
     const site=w.list.find(s=>s.id===id)
     return tea.go({...site,id:'npc.'+i.id,name:i.name,verb:'交谈'})
   }
   const mark=this.memories[id],choices=story.choices
   let text=story.first
   if(i.model===defaultKeeper)text='今天换我来陪你。我把铃铛摘下来了，听得见这里的风吗？'
   else if(id==='wish'&&tea.out.visits.record.wish?.wish)text='你的愿笺还挂在原处。风把它吹翻了，我保证没偷看。给它添件信物吧？'
   else if(id==='sakura'&&tea.open)text='绯色的樱枝在茶室开了吧？我还留了些花瓣，给你的茶点添点颜色。'
   if(mark)text='上次你选了'+choices[mark.last][2]+'。'+(mark.seen===3?'两种都试过了，今晚想看哪一种？':'今天还想试试看另一种吗？')
   const lead=tea.homeward.invitation(id)
   const storyText=tea.homeward.greeting(id,text)
   tea.speak(storyText,lead+choices.map(([label],n)=>btn('choose/'+n,choiceLabel(id,n,label,mark?.seen&1<<n),
     'giftChoice '+(!mark&&n===0||mark&&n!==mark.last?'smallGold':'smallBtn'))).join('')+friendButton(i.model)+this.companion.invite(i)+btn('friends','换景')+activityLink(id,btn),mark?'return':'hello',i)
   if(!mark)tea.words.querySelector('.fuRow').before(Object.assign(document.createElement('small'),{
     className:'giftHelp',textContent:'选一个动作，收下信物。以后可在物品栏里再用。'
   }))
 }
 async choose(n){
   const {tea}=this,{w,speaker:i,out,env}=tea
   if(!i?.site||![0,1].includes(n)||!nearby(w,i,3.5)||tea.words.hidden)return
   const site=w.list.find(s=>s.id===i.site),story=stories[site.id]
   const [,reply,,gesture,sound]=story.choices[n]
   const delivering=site.id==='river'&&tea.homeward.next==='river'
   const fresh=!owned(this.memories,site.id,n)
   const changed=await tea.commit({type:'encounter',site:site.id,choice:n})
   if(!changed&&(fresh||this.memories[site.id]?.last!==n))return
   if(tea.speaker!==i||!nearby(w,i,3.5))return
   // This is a voluntary encounter, distinct from the ordinary E action.
   // Shaking the cherry tree is also the original first step of the tea story.
   const blossom=site.id==='sakura'&&n===0
   if(blossom&&!tea.available){
     if(!out.visits.stamp(site,''))tea.error('手帐仅在本页保留')
     out.mark()
   }
   w.interact({...site,gesture},n)
   w.event.choice=n;w.event.noteIndex=0
   out.notice=0;out.seal.hidden=true
   env.sound.play(sound,site.id==='chime'&&n===1?2:n)
   if(delivering&&tea.homeward.next==='chime'){
     if(tea.world.warning)env.say(tea.world.warning)
     tea.homeward.afterRiver(i)
     if(fresh)receipt(tea,site.id,n)
     return
   }
   let extra=tea.homeward.invitation(site.id)
   if(blossom&&!tea.open)extra=tea.hasFlower?btn('sendBranch','去送花','smallGold'):btn('take','带一枝去茶室','smallGold')
   let answer=reply
   if(site.id==='glow'&&extra&&tea.homeward.next==='glow')answer+=' 有一盏想去风月间。带它去川床找小鲸，好吗？'
   if(blossom&&tea.open)answer='你送的那一枝还在窗边。这回给你自己留一朵吧。'
   if(tea.world.warning)env.say(tea.world.warning)
   tea.speak(answer,extra+btn('use/'+site.id+n,'在这里使用',extra?'smallBtn':'smallGold')+
      this.companion.invite(i)+btn('chatAgain','再聊聊')+(fresh?'':btn('bag','物品栏'))+btn('friends','八景旅伴')+activityLink(site.id,btn),n?'return':'gift',i)
   if(fresh)receipt(tea,site.id,n)
 }
 sound(){
   const {w,env}=this.tea,e=w.event
   if(e?.choice==null||e.spot.id!=='chime'||e.noteIndex>=2)return
   const t=e.choice?[.62,1.66]:[.4,.8]
   if(e.age>=t[e.noteIndex]){
     e.noteIndex++
     env.sound.play('bell',e.choice?2-e.noteIndex:e.noteIndex)
   }
 }
 update(){
   const {tea,label}=this,{w,decor,env}=tea
   this.companion.notice()
   const hide=()=>{if(!label.hidden)label.hidden=true}
   if(env.sky.water?.active||!tea.words.hidden||tea.editing||w.destination||w.event?.age<2.5)return hide()
   const guest=decor.invitee
   const i=nearby(w,guest,7)&&!w.nearby()?this.nearest||guest:decor.residents.find(a=>decor.ready(a)&&nearby(w,a,7))||tea.street.nearest(6.1)
   if(!i)return hide()
   const p=pos(i)
   // The highest floating reaction lifts the entire mesh by 22% of
   // its height. Use a steady anchor so the text does not bob on each beat.
   p[2]+=i.size*(i.body3D&&i.floating?1.22:1)+.07
   const q=project(env.sky.view,p)
   if(!q||q.d<.5||q.x<22||q.x>innerWidth-22||q.y<92||q.y>innerHeight-90)return hide()
   const x=clamp(q.x,69,innerWidth-69)
   const y=tea.out.labelY(x,q.y,i.street&&el('moonToast'))
   if(y===null||i.street&&y>q.y+8)return hide()
   const key=i.companion?'companion/chat':i.street?'streetCall/'+i.street.key:i.body3D?'stay/call':'call/'+i.site
   const tag=i.companion?'同行':i.street?'旅人':i.body3D?'赴约':tea.homeward.active&&tea.homeward.destination===i.site?'归灯':'交谈'
   if(label.dataset.fu!==key||label.dataset.tag!==tag||label.textContent!==i.name+'  ·  '+tag){
     label.dataset.fu=key;label.dataset.tag=tag;label.textContent=i.name+'  ·  '+tag
   }
   label.style.left=x+'px';label.style.top=y+'px'
   if(label.hidden)label.hidden=false
 }
}
