import {aquarium,byId,creel,pattern,latestRelease,releasedLine,atGlass,atHome,cups,scenePond,basketSize,label} from './records.js'
import {atWindow,atRiver,button,memo,swap} from './views.js'
import {downloadCard} from './catch-card.js'
import {SkyCatch} from './sky-catch.js'
import {CastUI} from './cast-ui.js'
import {rooftops} from '../rooftops.js'
import {eaves,docks,conditions,roofNames} from './sites.js'
import {distribution} from './catalog.js'
import {tackle} from './collection.js'
import {confirmSale,openGuide} from './guide.js'
import {heading} from '../nightui.js'
import {waterLimit,skyLimit,skyLabel,nextReturn} from '../town/ledger.js'

const error='<p class="pondError fuError" role="alert"></p>'
export class FishingVisit{
 constructor(owner){
   this.owner=owner;this.net=new SkyCatch(owner)
   this.place={mode:'water',site:'angling'};this.bait='dango'
   owner.env.sky.town.onFishingClue?.(async id=>{
     const clue=id==='snow'?'snow':id==='pinwheel'?'wind':null
     if(!clue||tackle(this.data)[clue]||owner.tea.busy)return
     if(await owner.save({op:'omen',clue}))
       owner.env.say(clue==='snow'?'初雪落在川床，霜花玻璃鲫游出来了。':'风铃声传到太鼓桥，去屋顶找风铃水母吧。',4900)
   })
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
 roofHeight(site){return rooftops.find(q=>q.id===site)?.z||0}
 start(mode='water',site='angling',here=false){
   const owner=this.owner,{env,w}=owner,{sky}=env
   if(creel(this.data).length>=basketSize)return this.bag()
   if(sky.rod.active||sky.snacking){env.say('手里的动作结束后，就可以下竿了。');return}
   const roof=mode==='roof',onSite=roof&&w.roof?.id===site
   if(roof&&!Object.hasOwn(roofNames,site)||!roof&&!Object.hasOwn(docks,site))return
   const target=roof&&eaves(w.city,site)
   if(roof&&!target){env.say('屋檐被挡住了，换个钓点吧。');return}
   if(here&&roof&&!onSite)return
   const source=conditions(owner,mode,site,'dango',roof?target.z:0)
   if(this.bait!=='dango'&&tackle(this.data)[this.bait]&&distribution({...source,bait:this.bait}).length)source.bait=this.bait
   this.bait=source.bait
   this.place={mode,site}
   sky.seating.cancel()
   if(roof){
     const air=env.inAir()
     if(air)env.enterWalk()
     owner.leave()
     if(!onSite||air){
       w.place(target.p,target.yaw,target,target.yaw)
       w.pitch=1.8;w.range=4.38;w.watchFrom=w.p.slice()
       w.motion.set('sit_ledge')
     }else if(!['stand','sit_ledge'].includes(w.motion.id))w.motion.set('stand')
     owner.out.show()
   }else owner.arrive(site)
   this.active=new CastUI(owner,source)
 }
 localRoof(){
   const r=this.owner.w.roof
   return !r?.standOnly&&r?.site&&Object.hasOwn(roofNames,r.id)?r.id:null
 }
 route(op,id){
   if(op==='water'||op==='roof')return this.start(op,id)
   if(op==='here')return this.start('roof',this.localRoof(),true)
   const {mode,site}=this.place
   this.start(mode,site)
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
   if(this.localRoof())return '<button type="button" data-rod="here" class="hereCast"><i>✦</i><span><b>星灯长竿　›</b><small>朝天甩竿 · 坐着也能钓</small></span></button>'
   if(key==='angling'&&this.goal!=='window')return this.goal==='creel'&&f?.where==='creel'?memo(f,'bag','鱼篓 · '+f.name,'带去窗边或放流埠'):''
   if(this.goingHome){
     const text=tea.open?key==='tank'?f.realm==='sky'?'按 E 放进'+skyLabel(p):'按 E 放进鱼缸':'去茶寮窗边':tea.hasFlower?'去北门送花':tea.available?'选一枝夜樱':w.nearby()?.id==='sakura'?'按 E 摇落夜樱':'先去霞樱汀摘花'
     return memo(f,'step','带'+f.name+'去窗边',text)
   }
   if(key==='tank'&&atGlass(p).length){
     const resident=atHome(f)?f:atGlass(p).at(-1)
     return memo(resident,'watch:'+resident.id,'窗边 · '+resident.name,resident.where==='cup'?'轻敲'+skyLabel(p)+'，听它的回应':'轻敲鱼缸，看看它怎么回应')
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
   if(op==='card'&&f){downloadCard(f);return}
   if(['map','book','lures','rods','finds'].includes(op))return openGuide(owner,op,id,replace)
   if(op==='buyRod'||op==='wearRod'){
     if(!await owner.save({op,id,seq:Number(replace)}))return
     env.sound.play('pair')
     return openGuide(owner,'rods')
   }
   if(op==='special'&&tackle(p).hyakki){
     this.bait='hyakki'
     return id==='market'?this.start('roof','market'):this.start('water','angling')
   }
   if(op==='start')return this.start()
   if(op==='fly')return this.net.launch(id==='high')
   if(['here','water','roof','again'].includes(op))return this.route(op,id)
   if(op==='buy'){
     if(!await owner.save({op:'buyBait',bait:id,seq:Number(replace)}))return
     this.bait=id;env.sound.play('pair')
     return openGuide(owner,'lures')
   }
   if(op==='bait'){
     if(id==='hyakki'&&this.place.mode==='roof'&&this.place.site!=='market'){
       this.bait=id
       return this.start('roof','market')
     }
     this.bait=id;return this.route('again')
   }
   if(op==='bead'||op==='cash'){
     if(await owner.save({op:op==='cash'?'cashStick':'marble',seq:Number(id)})){
       env.sound.play('pair');openGuide(owner,'finds')
     }
     return
   }
   if(op==='clue'&&['snow','wind'].includes(id)){
     if(env.inAir())env.enterWalk()
     owner.leave()
     const snow=id==='snow'
     const spot=env.sky.town.street.spots.find(s=>s.id===(snow?'snow1':'pinwheel1'))
     w.place(spot.seat,spot.yaw)
     env.sky.town.prefer(spot)
     w.watchFrom=w.p.slice()
     owner.out.show()
     return env.say(snow?'按 V 摇一场初雪，再去月读川床。':'按 V 转动风车，再去太鼓桥屋顶。',4600)
   }
   if(op==='offer'&&f?.where==='creel')return confirmSale(owner,f)
   if(op==='sell'&&f?.where==='creel'){
     if(await owner.save({op:'sell',id})){
       env.sound.play('pair');this.select('','')
       this.bag()
     }
     return
   }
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
     if(env.inAir())env.enterWalk()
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
   if(op==='watch'&&atHome(f)&&tea.open){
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
   if((op==='stock'||op==='cup')&&f?.where==='creel'){
     const star=f.realm==='sky'
     if(star!==(op==='cup'))return
     if((star?cups(p).length>=skyLimit(p):aquarium(p).length===waterLimit(p))&&!replace){
       env.page('pond',heading(star?'窗边'+skyLabel(p):'窗边鱼缸','close','风月间 · 交换')+swap(p,f)+error)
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
