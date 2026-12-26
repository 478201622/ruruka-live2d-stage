import {project} from '../sky.js'

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi))
const followMs=4000

// Both layouts use the same log and editor. A view switch never touches
// the conversation, the private channel, the audio job or the frame latch.
export class ChatView{
 constructor(chat){
   this.chat=chat
   this.scene=false
   this.feed=chat.find('#mcFeed')
   const bar=chat.find('.mcBar')
   bar.addEventListener('pointerdown',e=>{
     if(!e.isPrimary||e.button!==0||this.inline||e.target.closest('button'))return
     e.preventDefault()
     chat.releaseFocus()
     const rect=chat.root.getBoundingClientRect()
     this.drag={id:e.pointerId,x:e.clientX-rect.left,y:e.clientY-rect.top}
     bar.setPointerCapture(e.pointerId)
   })
   bar.addEventListener('pointermove',e=>{
     const d=this.drag
     if(e.pointerId!==d?.id)return
     this.position={x:e.clientX-d.x,y:e.clientY-d.y}
     this.place()
   })
   bar.addEventListener('lostpointercapture',()=>{this.drag=null})
   bar.addEventListener('dblclick',e=>{
     if(this.inline||e.target.closest('button'))return
     this.position=null
     this.place()
   })
   // Card height constrains the window, which in turn resizes the log.
   // Collect measurements during delivery. Changing an observed box here
   // can otherwise produce an undelivered ResizeObserver notification.
   let scheduled=false,logChanged=false,deckHeight=0
   this.resize=new ResizeObserver(entries=>{
     for(const {target,contentRect} of entries){
       if(target===chat.log)logChanged=true
       if(target===this.deck&&contentRect.height)deckHeight=Math.ceil(contentRect.height)
     }
     if(scheduled)return
     scheduled=true
     requestAnimationFrame(()=>{
       scheduled=false
       if(deckHeight&&this.appliedHeight!==deckHeight){
         this.appliedHeight=deckHeight
         chat.root.style.setProperty('--mc-deck',deckHeight+'px')
       }
       this.place()
       if(logChanged&&chat.active&&!chat.journal)this.latest()
       logChanged=false
     })
   })
   this.resize.observe(chat.root)
   this.resize.observe(chat.env.stage)
   this.resize.observe(chat.log)
 }
 switch(){
   this.chat.releaseFocus()
   this.scene=!this.scene
   this.sync()
   this.chat.controls()
   this.latest()
 }
 sync(){
   const c=this.chat,b=c.button('layout')
   // The flight controls are mounted after chat. Their card height changes
   // with the viewport, so reserve only the space the actual cards occupy.
   if(!this.deck){
     this.deck=c.env.stage.querySelector('#airDeck .airCards')
     if(this.deck)this.resize.observe(this.deck)
   }
   b.hidden=!!c.journal||c.audio.active
   this.inline=this.scene&&!b.hidden
   c.root.classList.toggle('mcScene',this.inline)
   if(c.active)c.env.stage.dataset.chat=this.inline?'scene':'window'
   b.textContent=this.inline?'聊天窗':'画面内'
   b.title=this.inline?'展开聊天记录与设置':'新回复在角色旁停留 4 秒，再移到右侧快捷输入框上方'
   this.place()
   if(this.inline)this.project(this.hero)
 }
 latest(){
   const {log}=this.chat
   const latest=log.lastElementChild
   const expand=this.chat.button('expand')
   expand.hidden=!this.inline||!latest?.classList.contains('reply')||
     !Array.from(latest.querySelectorAll('p,small')).some(el=>el.scrollHeight>el.clientHeight+1)
   if(this.inline||latest===this.chat.greeting)log.scrollTop=0
   else if(latest){
     // Keep the opening lines of a long reply visible when expanding it.
     const top=latest.getBoundingClientRect().top-log.getBoundingClientRect().top+log.scrollTop
     log.scrollTop=Math.min(log.scrollHeight,top-8)
   }
 }
 place(){
   const {root,active}=this.chat
   if(!active)return
   const moved=!this.inline&&!!this.position
   root.classList.toggle('mcMoved',moved)
   if(!moved)return
   const {x,y}=this.position
   root.style.setProperty('--mc-x',Math.round(clamp(x,8,innerWidth-root.offsetWidth-8))+'px')
   root.style.setProperty('--mc-y',Math.round(clamp(y,8,innerHeight-root.offsetHeight-8))+'px')
 }
 project(hero){
   this.hero=hero
   if(!this.chat.active||!this.inline)return
   // A reply owns its own deadline. Dragging, resizing, replaying voice
   // or reopening an old message must not start another follow interval.
   const {reply,pending}=this.chat
   const dock=!!pending||!reply||Date.now()-reply.at>=followMs
   if(dock!==this.docked){
     this.docked=dock
     this.feed.classList.toggle('mcDocked',dock)
   }
   if(dock)return
   const view=this.chat.env.sky.view
   const pos=hero?.p
   const head=pos&&project(view,[pos[0],pos[1],pos[2]+.72])
   const center=pos&&project(view,pos)
   const w=innerWidth,h=innerHeight
   const size=head&&center?Math.abs(center.y-head.y):65
   const offset=clamp(size*.83+28,76,w*.2)
   const x=head?.x??w*.5,y=head?.y??h*.38
   const width=Math.min(310,w-40)
   const left=x+offset+width>w-18&&x>w/2
   const edge=left?clamp(x-offset,width+18,w-18):clamp(x+offset,18,w-width-18)
   const top=clamp(y,Math.min(209,h*.34),h*.54)
   const transform='translate3d('+Math.round(edge)+'px,'+Math.round(top)+'px,0) translate('+(left?'-100%':'0')+',-50%)'
   if(transform!==this.transform){
     this.transform=transform
     this.feed.classList.toggle('mcLeft',left)
     this.feed.style.setProperty('--mc-anchor',transform)
   }
 }
}
