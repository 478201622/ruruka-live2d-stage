import {project} from '../sky.js'
import {clamp} from '../sim.js'
import {byId,pattern,residents,cups,basketSize,creel,atHome} from './records.js'

// Keep one little conversation on the glass. A burst of one to three
// taps is one gesture and at most one write to the player's world.
const number=['','一','两','三']
export class WindowVisit{
 constructor(owner,arrival){
   this.owner=owner
   this.star=owner.line.fish?.where==='cup'
   const [x,y,z]=owner.site('tank').aim
   this.orb=this.star&&owner.data.display===3
   this.skyName=this.orb?'星水球':'星盏'
   this.aim=this.orb?[x-.085,y,z+1.285]:this.star?[x-.04,y-.47,z+.85]:[x,y,z]
   this.events=new AbortController()
   this.root=owner.dialog.querySelector('.pondWatch')
   this.root.classList.add('lineWindow');this.root.tabIndex=-1;this.root.focus({preventScroll:true})
   const bar=this.root.querySelector('.pondWatchBar')
   bar.insertAdjacentHTML('beforebegin',`<div class="windowReply"><b></b><span aria-live="polite"></span></div>`)
   bar.insertAdjacentHTML('afterbegin','<button type="button" class="smallBtn" data-knock>轻敲缸沿　○ ○ ○</button>')
   const other=this.star?residents(owner.data):cups(owner.data)
   if(other.length){
     const label=this.star?'看水鱼':owner.data.display===3?'看星水球':'看星盏'
     bar.insertAdjacentHTML('afterbegin',`<button type="button" class="smallBtn" data-switch-tank data-rod="watch:${other.at(-1).id}">${label}</button>`)
   }
   this.tapKey=bar.querySelector('[data-knock]')
   if(creel(owner.data).length<basketSize){
     bar.lastElementChild.insertAdjacentHTML('beforebegin','<button type="button" class="smallBtn" data-out>带它出缸</button>')
     this.take=bar.querySelector('[data-out]')
     if(this.star)this.take.textContent='带出'+this.skyName
   }
   this.reply=this.root.querySelector('.windowReply span')
   this.duet=document.createElement('button')
   this.duet.className='smallBtn windowSong'
   this.duet.type='button'
   this.reply.after(this.duet)
   const host=owner.tea.host
   this.root.querySelector('.windowReply b').textContent=host?.model?host.name:'風月間店主'
   const f=owner.line.fish
   this.choose(atHome(f)?f:residents(owner.data).at(-1),arrival)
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
   const rail=this.root.querySelector('.pondNames')
   on(rail,'wheel',e=>{
     if(e.deltaX||rail.scrollWidth<=rail.clientWidth)return
     e.preventDefault()
     rail.scrollLeft+=e.deltaY*(e.deltaMode?25:1)
   })
   on(window,'keydown',e=>{
     if(['ArrowLeft','ArrowRight'].includes(e.code)&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
       const buttons=[...rail.querySelectorAll('[data-resident]')]
       if(!buttons.length)return
       const index=buttons.findIndex(b=>b.getAttribute('aria-pressed')==='true')
       e.preventDefault()
       const selected=buttons[(index+(e.code==='ArrowLeft'?-1:1)+buttons.length)%buttons.length]
       this.choose(byId(owner.data,selected.dataset.resident))
       this.root.focus({preventScroll:true})
       return
     }
     if(e.code!=='Space'||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('button:not([data-knock])'))return
     e.preventDefault()
     if(!e.repeat)this.tap()
   })
 }
 choose(f,arrival=false){
   if(!atHome(f)||this.star!==(f.where==='cup'))return
   if(this.count&&!this.owner.tea.busy)this.answer()
   this.owner.line.select(f.id,'tank')
   if(this.take)this.take.dataset.rod='basket:'+f.id
   this.knock={id:f.id,age:12,taps:0,x:0,z:0,dx:0,dz:0,follow:0,ring:12}
   this.focus=0;this.count=0;this.wait=0;this.meal=false
   this.echo(f.echo)
   for(const chip of this.root.querySelectorAll('[data-resident]'))chip.setAttribute('aria-pressed',String(chip.dataset.resident===f.id))
   this.root.querySelector('[data-resident][aria-pressed="true"]')?.scrollIntoView({block:'nearest',inline:'nearest'})
   this.reply.textContent=(f.echo?'它还记得上次的'+number[f.echo]+'下。':arrival?this.star?'窗边多了一盏会游动的星光。':'纸窗上有鱼影了。':'认出这'+pattern(f)+'了吗？')+'在玻璃上慢慢划，或轻敲一到三下。'
   this.dots()
 }
 dots(){
   this.tapKey.textContent=(this.star?'轻敲'+this.skyName+'　':'轻敲缸沿　')+[1,2,3].map(n=>n<=this.count?'●':'○').join(' ')
 }
 track(e){
   const {owner}=this
   const [x,y,z]=this.aim,view=owner.env.sky.view
   const size=this.orb?.635:.33
   const a=this.star?project(view,[x,y+size,z+size]):project(view,[x-.379,y+.98,z+.4])
   const b=this.star?project(view,[x,y-size,z-size]):project(view,[x-.379,y-.98,z-.39])
   if(!a||!b)return false
   const u=(e.clientX-a.x)/(b.x-a.x),v=(e.clientY-a.y)/(b.y-a.y)
   if(u<0||v<0||u>1||v>1||this.star&&Math.hypot(u-.5,v-.5)>.51)return false
   this.targetX=clamp((u-.5)*1.84,-.63,.63)
   this.targetZ=clamp(.42-v*.75,-.135,.15)
   this.focus=1.95
   return true
 }
 echo(n){
   this.duet.hidden=!n
   if(!n)return
   this.duet.dataset.loop='rhythm/star_duet/'+n
   this.duet.textContent='和 Star Lan 接这'+number[n]+'下　›'
 }
 tap(){
   if(this.owner.env.sky.town.pondFeeding){
     this.reply.textContent='它忙着吃呢。等它吃完再敲吧。'
     return
   }
   if(this.owner.tea.busy||this.count>=3)return
   this.echo(0)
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
   if(k===this.knock&&!this.count&&byId(this.owner.data,k.id)?.echo===n)this.echo(n)
 }
 feeding(){
   this.knock.taps=this.count=0
   this.dots();this.meal=true
   this.reply.textContent=this.star?'星屑落进'+this.skyName+'，它游上来了。':'它们追着细碎的鱼食游上来了。'
 }
 tick(dt){
   const k=this.knock
   if(this.meal&&!this.owner.env.sky.town.pondFeeding){
     this.meal=false
     this.reply.textContent=this.star?'吃饱啦。再敲敲'+this.skyName+'？':'吃饱啦。敲敲缸沿，看看它还记不记得。'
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
