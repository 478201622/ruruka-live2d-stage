import {project} from '../sky.js'
import {clamp} from '../sim.js'
import {byId,pattern,residents,basketSize,creel} from './records.js'

// Keep one little conversation on the glass. A burst of one to three
// taps is one gesture and at most one write to the player's world.
const number=['','一','两','三']
export class WindowVisit{
 constructor(owner,arrival){
   this.owner=owner
   this.aim=owner.site('tank').aim
   this.events=new AbortController()
   this.root=owner.dialog.querySelector('.pondWatch')
   this.root.classList.add('lineWindow');this.root.tabIndex=-1;this.root.focus({preventScroll:true})
   const bar=this.root.querySelector('.pondWatchBar')
   bar.insertAdjacentHTML('beforebegin',`<div class="windowReply"><b></b><span aria-live="polite"></span></div>`)
   bar.insertAdjacentHTML('afterbegin','<button type="button" class="smallBtn" data-knock>轻敲缸沿　○ ○ ○</button>')
   this.tapKey=bar.querySelector('[data-knock]')
   if(creel(owner.data).length<basketSize){
     bar.lastElementChild.insertAdjacentHTML('beforebegin','<button type="button" class="smallBtn" data-out>带它出缸</button>')
     this.take=bar.querySelector('[data-out]')
   }
   this.reply=this.root.querySelector('.windowReply span')
   const host=owner.tea.host
   this.root.querySelector('.windowReply b').textContent=host?.model?host.name:'風月間店主'
   const f=owner.line.fish
   this.choose(f?.where==='tank'?f:residents(owner.data).at(-1),arrival)
   const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:this.events.signal})
   on(this.root,'click',e=>{
     const choice=e.target.closest('[data-resident]')
     if(choice)this.choose(byId(owner.data,choice.dataset.resident))
     else if(e.target.closest('[data-knock]'))this.tap()
   })
   on(this.root,'pointermove',e=>this.track(e))
   on(this.root,'pointerdown',e=>{
     if(!e.isPrimary||e.button!==0||e.target.closest('button'))return
     if(this.track(e))this.tap()
   })
   on(window,'keydown',e=>{
     if(e.code!=='Space'||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('button:not([data-knock])'))return
     e.preventDefault()
     if(!e.repeat)this.tap()
   })
 }
 choose(f,arrival=false){
   if(!f||f.where!=='tank')return
   if(this.count&&!this.owner.tea.busy)this.answer()
   this.owner.line.select(f.id,'tank')
   if(this.take)this.take.dataset.rod='basket:'+f.id
   this.knock={id:f.id,age:12,taps:0,x:0,z:0,dx:0,dz:0,follow:0,ring:12}
   this.focus=0;this.count=0;this.wait=0;this.meal=false
   for(const chip of this.root.querySelectorAll('[data-resident]'))chip.setAttribute('aria-pressed',String(chip.dataset.resident===f.id))
   this.reply.textContent=(arrival?'纸窗上有鱼影了。':f.echo?'它还记得上次的'+number[f.echo]+'下。':'认出这'+pattern(f)+'了吗？')+'在玻璃上慢慢划，或轻敲一到三下。'
   this.dots()
 }
 dots(){
   this.tapKey.textContent='轻敲缸沿　'+[1,2,3].map(n=>n<=this.count?'●':'○').join(' ')
 }
 track(e){
   const {owner}=this
   const [x,y,z]=this.aim,view=owner.env.sky.view
   const a=project(view,[x-.379,y+.98,z+.4]),b=project(view,[x-.379,y-.98,z-.39])
   if(!a||!b)return false
   const u=(e.clientX-a.x)/(b.x-a.x),v=(e.clientY-a.y)/(b.y-a.y)
   if(u<0||v<0||u>1||v>1)return false
   this.targetX=clamp((u-.5)*1.84,-.63,.63)
   this.targetZ=clamp(.42-v*.75,-.135,.15)
   this.focus=1.95
   return true
 }
 tap(){
   if(this.owner.env.sky.town.pondFeeding){
     this.reply.textContent='它忙着吃呢。等它吃完再敲吧。'
     return
   }
   if(this.owner.tea.busy||this.count>=3)return
   this.count++;this.wait=this.count===3?.15:.67
   this.knock.ring=0
   this.dots()
   this.owner.env.sound.play('bell',this.count-1)
   this.reply.textContent=number[this.count]+'下……'+(this.count===3?'它听到了。':'')
 }
 async answer(){
   const k=this.knock,f=byId(this.owner.data,k.id),n=this.count
   if(!f||!n)return
   this.count=0;this.wait=0;k.age=0;k.taps=n
   this.reply.textContent='你敲了'+number[n]+'下。看，它要绕着灯影游几圈？'
   if(f.echo!==n)await this.owner.save({op:'knock',id:k.id,taps:n})
 }
 feeding(){
   this.knock.taps=this.count=0
   this.dots();this.meal=true
   this.reply.textContent='它们追着细碎的鱼食游上来了。'
 }
 tick(dt){
   const k=this.knock
   if(this.meal&&!this.owner.env.sky.town.pondFeeding){
     this.meal=false
     this.reply.textContent='吃饱啦。敲敲缸沿，看看它还记不记得。'
   }
   k.age+=dt;k.ring+=dt;this.focus-=dt
   if(this.count&&(this.wait-=dt)<=0)this.answer()
   if(k.taps&&k.age>k.taps*1.35+1.35){
     if(!this.count&&!this.owner.env.sky.town.pondFeeding)
       this.reply.textContent=['','它绕了一圈。再试试连着敲两下？','两下，两圈。它记住了。','一、二、三……它一圈都没少转。'][k.taps]
     k.taps=0
     this.dots()
   }
   const easing=1-Math.exp(-dt*4.8)
   k.follow+=((this.focus>0?1:0)-k.follow)*easing
   k.dx=((this.targetX??0)-k.x)*3.6;k.dz=((this.targetZ??0)-k.z)*3.6
   k.x+=k.dx*Math.min(dt,.15);k.z+=k.dz*Math.min(dt,.15)
   return k
 }
 dispose(){
   this.events.abort()
   if(this.count&&!this.owner.tea.busy)this.answer()
 }
}
