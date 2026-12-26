import {heading} from './nightui.js'
import {nearby} from './npc.js'
import {angle,clamp,flat,rad,smooth,wrap} from './sim.js'
import {btn} from './scene-editor.js'
import {guestNames,guestStories,guestStop} from './invitation.js'

const el=id=>document.getElementById(id)
const here=tab=>el('nightPage').open&&el('nightPage').dataset.tab===tab
const place=site=>guestStories[site][0]
const accents={anna:'#ff8779',fawn:'#7ae6bf',pixie:'#86caff'}
const pin=key=>'<svg class="visitorPin" aria-hidden="true" style="color:'+accents[key]+'" viewBox="-28 -28 56 56">'+
 [0,90,180,270].map(t=>'<g transform="rotate('+t+')"><path fill="currentColor" d="M0 0 Q-14-12-5-21 L14-19 6-8Z"/><path fill="#ffe5ae" d="M-5-21Q7-20 6-8L14-19Z"/></g>').join('')+
 '<circle r="4" fill="#fff2bb"/></svg>'
const stories={
 anna:{
   wish:'我攒了几张红纸。你捏住纸角，我来穿轴，给这里添一架风车吧！',
   waiting:'红纸一直夹在书里。还记得我们约好要折一架风车吗？',
   craft:'转起来了！红的是你的那张，金色的是我的。下次认准这抹红，就能找到我。',
   return:'风车还在转。你捏的那道折痕，我拿金纸包了一圈。',
   spin:'风车转得真快！这回我们猜猜，哪片叶子会先停在上面？'
 },
 fawn:{
   wish:'小鹿耳朵先听见了风。要不要拿这片青叶，和我折一架风车？',
   waiting:'这片叶子，我一直替你夹着。今天的风正好，咱们动手吧。',
   craft:'听，青叶擦过小竹节了。我把风车插在这里，你来了，我就听得见。',
   return:'我刚听见风车响了两声，果然是你。要再听听吗？',
   spin:'嘘……风车的竹节响了，听着像不像小鹿跑过草地？'
 },
 pixie:{
   wish:'借我一点月光好吗？我想拿翅膀上的蓝粉，和你做一架会发亮的风车。',
   waiting:'我可留了一小袋蓝粉。趁月亮还在，一起把风车做好吧！',
   craft:'看，蓝色的光追着金色的光！我会替你看着风车，等你回来。',
   return:'你回来了！这架蓝风车都快赶上我的翅膀了。要不要让它再快一点？',
   spin:'呀，风车赢了！再借我一阵风，下回我一定飞得更快。'
 }
}
function line(key,site,memory){
 const voice=stories[key],breeze=guestStories[site][2]
 if(!memory)return breeze+voice.wish
 if(!memory.wheel)return (memory.first===site?'又见面啦。':'从'+place(memory.first)+'把你等到这儿了。')+voice.waiting
 if(memory.wheel!==site)return '在'+place(memory.wheel)+'一起做的风车，我也带来了。'+breeze
 return voice.return
}
const event=(current,action)=>({type:'visitor',action,...current})
const actions=wheel=>btn('stay/wheel',wheel?'拨动风车':'一起做风车','smallGold')+btn('stay/move','换地点')+btn('stay/bye','送别')
const blocked='两处会面点都有布景，请换一景，或先挪开素材。'
const notice='<p class="fuError" role="status"></p>'

// A standing invitation has its own explicit visits. It does not call meet(),
// stamp(), or any of the resident story actions.
export class GuestVisit{
 constructor(tea){this.tea=tea}
 get record(){return this.tea.world.data.invitation}
 stop(site){
   const {w,world}=this.tea
   return guestStop(w.city,w.list.find(s=>s.id===site),world.data.items)
 }
 frame(f,ratio){
   const {decor,w,speaker,words,talkAt}=this.tea
   const meeting=decor.invitee?.meeting
   if(!meeting||ratio>=1.36)return
   // Compose the visitor and their windmill together only at the meeting
   // view. Release the offset smoothly as the player moves or turns.
   const focus=smooth((1.18-flat(w.p,meeting.p))/.99)*smooth((36-Math.abs(wrap(w.viewYaw-meeting.yaw)))/28)
     *smooth((w.range-2.32)/1.35)
   if(!focus)return
   // Match the view on either side of the phone breakpoint. Keep the
   // outside sail, with a small margin, inside the horizontal field of view.
   const cam=f.cam
   cam.fov+=focus*Math.max(0,44+7*smooth((1.02-ratio)/.28)-cam.fov)
   const half=Math.atan(Math.tan(cam.fov*rad/2)*ratio)/rad
   const outer=Math.abs(wrap(angle(cam.p,meeting.wind)-w.viewYaw))+5.7
   const turn=clamp(outer-half,5.5*smooth((.82-ratio)/.18),11)
   cam.yaw+=meeting.side*turn*focus
   if(speaker===decor.invitee&&!words.hidden){
     f.cam.pitch-=focus*smooth((w.time-talkAt)/.29)*smooth((740-innerHeight)/185)*4.6
   }
 }
 card(){
   const {current,memories}=this.record
   if(!current)return '<button class="guestCard guestPick" data-fu="stay/preview">'+pin('anna')+
     '<span><strong>风车之约</strong><small>从三位 3D 旅客中，邀请一位留在八景。</small></span><b>去试演 ›</b></button>'
   const {key,site}=current,m=memories[key],spot=guestStories[site]
   const note=!this.stop(site)?'会面处已有布景，换个地点吧。':m?.wheel?place(m.wheel)+'做的风车':m?'初见于'+place(m.first):'等你打招呼'
   return '<section class="guestCard">'+pin(key)+'<span><strong>'+guestNames[key]+' · '+spot[0]+
     '</strong><small>'+spot[1]+'　/　'+note+'</small></span><div class="fuRow">'+
     btn('stay/meet','去赴约','smallGold')+btn('stay/move','换地点')+btn('stay/bye','送别')+'</div></section>'
 }
 picker(trial){
   const {editor,env}=this.tea,{current}=this.record
   const key=trial?editor.trial?.body3D:current?.key
   if(!key)return
   const changing=current&&current.key!==key
   const title=(changing?'改邀 ':current?'和 ':'邀请 ')+guestNames[key]+(current&&!changing?' 在哪见面？':' 常驻')
   const hint=changing?'选好地点，'+guestNames[current.key]+' 会先告别。做好的风车会留着。':
     '选一处赴约，日后可在「八景旅伴」换地点或送别。'
   const buttons=Object.entries(guestStories).map(([id,[name]])=>{
     const selected=current?.site===id&&!changing
     const disabled=!this.stop(id)
     return '<button class="'+(selected?'smallGold':'smallBtn')+'" data-fu="stay/at-'+id+'"'+(disabled?' disabled':'')+'>'+
       (selected?'✓ ':'')+name+(disabled?' · 已占':'')+'</button>'
   }).join('')
   const body='<p>'+hint+'</p><div class="guestSpots">'+buttons+'</div>'
   if(trial){
     el('stayPicker').innerHTML='<div class="trialTitle"><h3>'+title+'</h3>'+btn('stay/back','返回')+'</div>'+body
     el('strideTrial').hidden=true
     el('stayPicker').hidden=false
     editor.panel.scrollTop=0
   }else env.page('stay',heading(title)+'<div class="fuPanel">'+body+notice+btn('stay/cancel','取消')+'</div>')
 }
 async travel(site,choose){
   const {tea}=this,{editor,env,decor,w,out}=tea
   const trial=tea.editing&&!el('stayPicker').hidden
   if(choose&&!trial&&!here('stay'))return
   const {current}=this.record,key=trial?editor.trial?.body3D:current?.key
   if(!key)return
   const stop=this.stop(site)
   if(!stop)throw Error(blocked)
   if(choose&&(key!==current?.key||site!==current.site)&&
     !await tea.commit(event({key,site},'invite')))return
   if(decor.companion.actor?.body3D===key)decor.follow(w,null)
   tea.greeted=null
   tea.go({...stop,name:place(site),verb:'与'+guestNames[key]+'交谈'},true)
   if(trial)await editor.end(false,true)
   decor.locate(w,true)
   await decor.guestLoading
   if(!decor.invitee)return tea.error(decor.warning||'请在八景旅伴里重新赴约')
   if(el('nightPage').open||el('walkHud').hidden)return
   out.update()
   env.say(tea.world.warning||place(site)+' · 按 E 或点 '+guestNames[key]+' 交谈')
 }
 speak(i,text,type){
   const {tea}=this,key=i.body3D
   tea.speak(text,actions(!!this.record.memories[key]?.wheel)+tea.friends.companion.invite(i),type,i)
   const head=tea.words.querySelector('.npcHead')
   head.querySelector('small').textContent='风车之约 · '+place(i.landmark)
   head.querySelector('.npcFace').outerHTML=pin(key)
   head.querySelector('.visitorPin').dataset.side=i.meeting.side
 }
 async engage(target){
   const i=target?.windmill||target
   const {tea}=this,{decor,w}=tea,{current,memories}=this.record
   if(!i||i!==decor.invitee||i.body3D!==current?.key||i.landmark!==current.site)return
   const {key,site}=current
   if(!nearby(w,i,2.6)){
     const stop=this.stop(site)
     if(stop)tea.go({...stop,id:'npc.'+i.id,name:i.name,verb:'交谈',spin:!!target.windmill})
     return
   }
   const past=memories[key]
   if(target.windmill&&past?.wheel)return this.spin(i,false)
   if(!past&&!await tea.commit(event(current,'greet')))return
   if(i!==decor.invitee||!nearby(w,i,2.6)||el('walkHud').hidden||el('nightPage').open)return
   this.speak(i,line(key,site,past),past?'return':'hello')
 }
 async wheel(){
   const {tea}=this,{speaker:i,w,decor}=tea,{current,memories}=this.record
   if(!i||i!==decor.invitee||tea.words.hidden||!nearby(w,i,3.5)||i.body3D!==current?.key||i.landmark!==current.site)return
   const prior=memories[current.key]
   if(!prior)return
   if(!prior.wheel&&!await tea.commit(event(current,'craft')))return
   if(i!==tea.speaker||el('walkHud').hidden||el('nightPage').open)return
   decor.locate(w)
   this.spin(i,!prior.wheel)
 }
 spin(i,first){
   this.tea.env.sound.play('bell',first?0:2)
   const voice=stories[i.body3D]
   this.speak(i,first?voice.craft:voice.spin,'gift')
 }
 async action(k){
   const {tea}=this,{editor,env,w,decor}=tea,{current}=this.record
   if(k==='preview'&&here('friends')){
     editor.primeVisitor()
     return editor.action('show3D')
   }
   if(k==='invite'&&editor.trial?.body3D)return this.picker(true)
   if(k==='back'&&editor.trial?.body3D){
     el('stayPicker').hidden=true;el('strideTrial').hidden=false;editor.panel.scrollTop=0
     return
   }
   if(k.startsWith('at-'))return this.travel(k.slice(3),true)
   if(!current)return
   const {key,site}=current
   if(k==='meet')return this.travel(site,false)
   if(k==='call')return this.engage(decor.invitee)
   if(k==='wheel')return this.wheel()
   if(k==='move')return this.picker(false)
   if(k==='cancel')return tea.words.hidden?tea.friends.directory():env.close()
   if(k==='bye'){
     const note=this.record.memories[key]?.wheel?'她会带走风车。再邀请时，你们还能一起拨动它。':'之后随时可以在 3D 试演里重新邀请。'
     return env.page('farewell',heading('和 '+guestNames[key]+' 告别？')+
       '<div class="fuPanel"><p>'+note+'</p>'+notice+'<div class="fuRow">'+btn('stay/cancel','取消')+btn('stay/confirm','确认送别','smallGold')+'</div></div>')
   }
   if(k==='confirm'&&here('farewell')&&await tea.commit(event(current,'dismiss'))){
     tea.dismiss();tea.greeted=null
     if(w.destination?.spot?.id==='npc.vrm.'+key)w.stop()
     decor.locate(w);env.close();tea.out.update()
     env.say(tea.world.warning||guestNames[key]+' 已离开'+place(site)+'，期待再会。')
   }
 }
}
