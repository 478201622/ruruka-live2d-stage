import {aquarium,byId,creel,pattern,latestRelease,releasedLine,residents,scenePond,basketSize,label} from './records.js'
import {atWindow,atRiver,button,memo,swap} from './views.js'
import {CastUI} from './cast-ui.js'
import {heading} from '../nightui.js'
import {capacity,nextReturn} from '../town/ledger.js'

const error='<p class="pondError fuError" role="alert"></p>'
export class FishingVisit{
 constructor(owner){
   this.owner=owner
   this.select('','')
   owner.env.root.addEventListener('click',e=>{
     const b=e.target.closest('[data-rod]')
     if(!b||b.disabled||owner.tea.busy)return
     e.stopPropagation();b.blur()
     this.command(...b.dataset.rod.split(':'))
   })
 }
 get data(){return this.owner.data}
 get fish(){return byId(this.data,this.id)}
 get guiding(){
   const site=this.owner.focus()?.key
   return this.goingHome||site==='angling'||(this.data.angling&&['bank','parade','tank'].includes(site))
 }
 get goingHome(){return this.goal==='window'&&this.fish?.where==='creel'}
 select(id,goal){
   this.id=id;this.goal=goal
   this.owner.badgeData=null
 }
 dispose(){
   this.active?.dispose()
   this.active=null
 }
 start(){
   const owner=this.owner
   if(creel(this.data).length>=basketSize)return this.bag()
   const {sky}=owner.env
   if(sky.rod.active){owner.env.say('等法杖的星光散去，再按 E 下竿。');return}
   sky.seating.cancel()
   owner.arrive('angling')
   this.active=new CastUI(owner)
 }
 bag(){return this.owner.tea.run('bag/pond')}
 // The renderer receives a read-only mixed snapshot. A paper catch never
 // becomes a rod catch, nor does either type consume the other's hand slot.
 sync(){
   const {env}=this.owner
   if(!this.fish)this.select('','')
   env.sky.town.setPond(scenePond(this.data))
 }
 returning(){
   const f=this.fish
   if(f?.where==='river'&&this.goal==='parade')return f
   const line=releasedLine(this.data),prior=nextReturn(this.data)
   if(prior&&this.goal==='paper')return prior
   const recent=latestRelease(this.data)
   if(recent&&!recent.called)return recent
   return line.findLast(q=>!q.called)||(prior&&!prior.called?prior:recent)
 }
 badge(key){
   const {tea,w}=this.owner,p=this.data,f=this.fish
   if(key==='angling'&&this.goal!=='window')return this.goal==='creel'&&f?.where==='creel'?memo(f,'bag','鱼篓 · '+f.name,'带去窗边或放流埠'):''
   if(this.goingHome){
     const text=tea.open?key==='tank'?'按 E 放进鱼缸':'去茶寮窗边':tea.hasFlower?'去北门送花':tea.available?'选一枝夜樱':w.nearby()?.id==='sakura'?'按 E 摇落夜樱':'先去霞樱汀摘花'
     return memo(f,'step','带'+f.name+'去窗边',text)
   }
   if(key==='tank'&&residents(p).length){
     const resident=f?.where==='tank'?f:residents(p).at(-1)
     return memo(resident,'watch:'+resident.id,'窗边 · '+resident.name,'轻敲鱼缸，看看它怎么回应')
   }
   if(f?.where==='creel'&&this.goal==='bank'&&key==='bank')return memo(f,'confirm',f.name,'按 E 确认放生')
   if(key==='bank'||key==='parade'){
     const q=this.returning()
     if(q?.kind&&(!p.bag||this.goal==='parade'||key==='parade')){
       return memo(q,key==='parade'?'call':'parade:'+q.id,q.name+' · '+pattern(q),key==='parade'?q.called?'E 再唤一声 · V 放灯':'E 唤它回来 · V 放灯':'去鱼灯巡城重逢')
     }
   }
   if(!p.bag&&this.goal==='creel'&&f?.where==='creel'&&key==='tank')return memo(f,'bag','鱼篓 · '+f.name,'带去窗边或放流埠')
   return ''
 }
 tank(){
   return atWindow(this.data,this.id)
 }
 bank(){
   const target=this.goal==='bank'&&this.fish?.where==='creel'
   if(this.data.bag&&!target)return ''
   const f=target?this.fish:creel(this.data).at(-1)
   if(f)return atRiver(f,this.owner.tea.world.data.purse)
   const q=this.returning()
   if(q?.kind)return '<section class="lineBox"><h3>河灯往桥下游去了</h3><p>'+label(q)+'，沿河灯游向了渡船夜市。</p>'+button('parade:'+q.id,'去鱼灯巡城重逢',true)+'</section>'
   return ''
 }
 async command(op,id,replace){
   const owner=this.owner,{tea,env,out,w}=owner,p=this.data,f=byId(p,id)
   const site=owner.focus()?.key
   if(op==='exit')return env.close()
   if(op==='start'||op==='again')return this.start()
   if(op==='bag')return this.bag()
   if(op==='step'){
     if(!this.goingHome)return this.bag()
     if(tea.open&&site==='tank')return owner.act()
     if(!tea.open&&!tea.hasFlower){
       if(tea.available)return tea.run('take')
       if(w.nearby()?.id==='sakura')return out.atLandmark(w.nearby())
     }
     return this.command('window',this.id)
   }
   // A deliberate visit uses the hand and the lower-left guide. A plain
   // exit from fishing still returns the player's previous water kit.
   if(f&&['window','bank','stroll','parade','watch'].includes(op)){
     if(this.active)this.active.tackle=null
     if(env.sky.water.active)env.sky.water.stow()
   }
   if(op==='window'&&f?.where==='creel'){
     this.select(id,'window')
     if(tea.open)return owner.arrive('tank')
     owner.leave()
     if(tea.hasFlower)return tea.run('sendBranch')
     if(tea.available)return tea.run('home')
     await tea.run('tree')
     env.say('鱼已收在鱼篓里。按 E 摇落夜樱，带一枝给茶寮店主。',5200)
     return
   }
   if((op==='bank'||op==='stroll')&&f?.where==='creel'){
     this.select(id,'bank')
     return op==='stroll'?owner.stroll('bank'):owner.arrive('bank')
   }
   if(op==='parade'&&f?.where==='river'){
     this.select(id,'parade');return owner.arrive('parade')
   }
   if(op==='call'&&site==='parade'||op==='confirm'&&site==='bank')return owner.act()
   if(op==='watch'&&f?.where==='tank'&&tea.open){
     this.select(id,'tank')
     if(site!=='tank')owner.arrive('tank')
     return owner.watch()
   }
   if(op==='release'&&site==='bank'&&f?.where==='creel'){
     const before=tea.world.data.purse.coins
     if(!await owner.save({op:'letGo',id}))return
     owner.leave();this.select(id,'parade')
     env.sky.town.pondPulse('release',f)
     env.sound.play('launch')
     env.say(f.name+'游进河里了。谢礼 +'+(tea.world.data.purse.coins-before)+' 星币 · 去鱼灯巡城找找'+pattern(f)+'。',5300)
     return
   }
   if(site!=='tank'||!tea.open)return
   if(op==='tank')return owner.act()
   if(op==='stock'&&f?.where==='creel'){
     if(aquarium(p).length===capacity&&!replace){
       env.page('pond',heading('窗边鱼缸','close','风月间 · 交换')+swap(p,f)+error)
       return
     }
     if(!await owner.save({op,id,replace}))return
     this.select(id,'tank')
     env.sky.town.pondPulse('home',f)
     env.sound.play('pair')
     owner.watch(true)
     return
   }
   if(op==='basket'||op==='recover'){
     const glass=owner.aquarium?.knock
     if(op==='basket'&&glass?.count){
       await glass.answer()
       if(owner.aquarium?.knock!==glass)return
     }
     if(!await owner.save({op,id}))return
     if(op==='basket'){this.select(id,'creel');return this.bag()}
     owner.leave();env.say('金鱼回到手提鱼袋了。');return
   }
 }
 async reunion(f,trigger){
   const {owner}=this
   const fresh=byId(this.data,f.id)
   if(fresh?.where!=='river'||!fresh.called&&!await owner.save({op:'recall',id:f.id}))return
   this.select(f.id,'parade')
   if(trigger)owner.env.sky.town.pondPulse('call',f)
   owner.env.sound.play('pair')
   const memory=f.echo?'还记得在窗边敲的'+['','一','两','三'][f.echo]+'下吗？':'它记得你放它回河的地方。'
   owner.env.say((fresh.called?'又见面啦！':'认出来了！')+label(f)+'。'+memory,5700)
 }
}
