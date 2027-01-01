import {dailySign,signCost} from '../stalls/omikuji.js'
import {tonight,signShort,marketWishes} from './guide-plan.js'

const toggleKey='moon.guide.folded'
const star=`<svg width="25" height="25" viewBox="0 0 30 30" aria-hidden="true" fill="none" stroke="currentColor">
 <circle cx="15" cy="15" r="11.5" stroke-dasharray="1 3"/><path d="M15 2 18 12 28 15 18 18 15 28 12 18 2 15 12 12Z" fill="currentColor" fill-opacity=".24"/><circle cx="15" cy="15" r="2.3" fill="currentColor"/></svg>`
export class StreetGuide{
 constructor(out){
   const {env,tea}=out
   this.out=out
   this.tea=tea
   this.env=env
   const bar=this.bar=document.createElement('section')
   bar.id='strollGuide'
   bar.setAttribute('aria-label','今夜逛街手记')
   bar.innerHTML=`<div class="guideNote">
     <button type="button" data-guide="fold" aria-controls="tonightPlan">${star}</button>
     <div id="tonightPlan"><span aria-live="polite"></span><button type="button" data-guide="go"></button></div>
   </div>
   <button type="button" data-guide="badge" aria-expanded="false" aria-controls="tonightSign" hidden></button>
   <div id="tonightSign" hidden><strong></strong><p></p><button type="button" data-guide="sign"></button></div>`
   const hud=env.root.querySelector('#walkHud')
   hud.querySelector('.nearLeft').append(tea.tag)
   hud.append(bar)
   this.b=k=>bar.querySelector('[data-guide="'+k+'"]')
   this.plan=bar.querySelector('#tonightPlan')
   this.details=bar.querySelector('#tonightSign')
   this.folded=false
   try{this.folded=localStorage.getItem(toggleKey)==='1'}catch{}
   bar.addEventListener('click',e=>{
     const b=e.target.closest('button')
     if(!b||b.disabled||tea.busy)return
     b.blur();e.stopPropagation()
     this.command(b.dataset.guide)
   })
   document.addEventListener('pointerdown',e=>{
     if(!this.details.hidden&&!bar.contains(e.target))this.toggle(false)
   },true)
   window.addEventListener('keydown',e=>{
     if(this.details.hidden||env.stage.dataset.moon!=='walk')return
     this.toggle(false)
     if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault()}
   },true)
 }
 toggle(on){
   this.details.hidden=!on
   this.b('badge').setAttribute('aria-expanded',String(on))
 }
 current(){
   const {market,pond,boats}=this.out
   return tonight({p:market.data,pond:pond.data,progress:this.tea.progress,weather:market.weather,reply:boats.ready,partner:this.partner})
 }
 command(key){
   const {out,tea,env}=this,{market,pond,trip:w}=out
   if(key==='badge')return this.toggle(this.details.hidden)
   this.toggle(false)
   if(key==='fold'){
     this.folded=!this.folded
     try{localStorage.setItem(toggleKey,this.folded?'1':'0')}catch{}
     this.update(true)
     return
   }
   if(key==='sign'){
     market.arrive('fortune')
     return market.act()
   }
   const {n,act,id}=this.current()
   if(n<=6&&act!=='visit'&&act!=='bank'&&act!=='take'&&act!=='north')env.night?.('nightGuide0'+n)
   env.sky.seating.cancel()
   out.hideTray()
   tea.dismiss()
   w.stop()
   switch(act){
     case 'fortune':return market.focus()?.key==='fortune'?market.act():market.arrive('fortune')
     case 'stall':case 'bank':return pond.focus()?.key===act?pond.act():pond.arrive(act)
     case 'tree':return w.nearby()?.id==='sakura'?out.act():tea.run('tree')
     case 'take':return tea.run('take')
     case 'north':return tea.run('sendBranch')
     case 'visit':return market.snacks.visit(id)
     case 'gifts':return tea.run('bag/snacks')
     case 'eat':case 'shop':{
       const gift=act==='shop',want=marketWishes(market.data.food).find(t=>t.npc===id)
       if(gift)this.partner=id
       market.reserve={slot:gift?'gift':'held',id:gift?want.id:id}
       if(market.focus()?.key==='snack')return market.act()
       return market.arrive('snack')
     }
     case 'photo':
       if(id==='sakura_tea_thief'){
         env.sky.water.stow()
         env.sky.wardrobe.hold('free',true)
       }
       return out.field.visit(id)
     case 'cards':return tea.run('bag/cards')
     case 'bells':return out.trail.start('harbour')
     case 'boats':return out.boats.jump()
     case 'shore':return out.play.command('shore')
   }
 }
 update(force=false){
   const {out,tea,env,bar}=this,{market,trip:w}=out
   const time=w.time
   if(!force&&time>=this.last&&time-this.last<.24&&this.change===tea.world.data)return
   this.last=time;this.change=tea.world.data
   bar.hidden=!!w.roof||tea.editing||!!w.actor.aboard||!tea.words.hidden||!!env.sky.seating.active||!!env.sky.skyDraw.active||
     !!out.pond?.line?.guiding
   if(bar.hidden){this.toggle(false);return}
   const item=this.current(),{act}=item
   const here=act==='fortune'&&market.focus()?.key==='fortune'||
     (act==='shop'||act==='eat')&&market.focus()?.key==='snack'||
     (act==='stall'||act==='bank')&&out.pond.focus()?.key===act||
     act==='tree'&&w.nearby()?.id==='sakura'
   const locked=!!out.field?.tracking
   const fold=this.folded||locked
   if(this.plan.hidden!==fold||this.locked!==locked){
     this.locked=locked
     this.plan.hidden=fold
     const toggle=this.b('fold')
     toggle.setAttribute('aria-expanded',String(!fold))
     toggle.title=toggle.ariaLabel=locked?'追拍中，结束后恢复手记':fold?'展开今夜逛街手记':'收起今夜逛街手记'
     toggle.disabled=locked
   }
   if(this.plan.firstChild.textContent!==item.text)this.plan.firstChild.textContent=item.text
   const action=here?'E · 互动':item.label
   if(this.b('go').textContent!==action)this.b('go').textContent=action
   if(bar.dataset.step!==String(item.n))bar.dataset.step=item.n
   if(bar.dataset.next!==act)bar.dataset.next=act
   const p=market.data,s=dailySign(p),badge=this.b('badge')
   badge.hidden=!s
   const sig=s&&[s.id,p.lot.tipped,p.lot.day,p.lot.today].join('/')
   if(sig!==this.fortune){
     this.fortune=sig;this.toggle(false)
     if(!s)return
     badge.textContent=signShort(s,p.lot.tipped)
     badge.title=s.rank+' · '+s.title+'，点开看详情'
     this.details.querySelector('strong').textContent=s.rank+' · '+s.title
     this.details.querySelector('p').textContent=s.id==='gentle'&&p.lot.tipped?'今日茶室谢礼 15 星币已领取。':s.detail+'。'
     this.b('sign').textContent='去签筒查看 · 重抽 '+signCost(p)+' 星币'
   }
   if(market.weather==='aurora'&&w.nearby()?.id==='chime'&&!w.destination&&w.run<.05){
     this.still??=time
     if(time-this.still>3){env.night?.('nightPhoto04');this.still=time+90}
   }else this.still=null
 }
}
