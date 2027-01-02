import {terrace,rooftop} from './seats.js'
import {TeaBreak} from './tea-break.js'
import {dishBy,availableMenu} from './menu.js'
import {house,receipt} from './service.js'
import {renovations} from './upgrades.js'
import {aim,closeButton} from '../loop/markup.js'
import {title,job,invitation,papers,menuSheet,message,choose,prepare,response,report,expansion,display} from './tea-card.js'

const views=[
 aim([79.26,11.5,2.68],132,-23,54),
 aim([82.6,8.4,1.9],82,-6),
 aim([81.77,8.28,2.37],86,-5.4,47),
 aim([76.7,-1.87,2.03],49,-15,49),
 aim([35.91,29.87,8.5],103,-4,52),
 aim([80.28,3.9,6.56],143,-21,53)
]
const shelf=aim([84,5.12,1.92],95,-10.3)
const table=aim([80.36,8.66,1.99],105,-15.9),entry=aim([80.4,18.42,2.43],188,-6)
const blossom=aim([73.46,34.29,2.69],55,5,49)
const tabs=[['menu','今夜菜单'],['renovate','翻新'],['display','布置'],['report','账簿']]
export class TeaShift{
 constructor(session,root,arg){
   this.session=session
   this.out=session.out
   this.root=root
   this.root.classList.add('infuse')
   this.stock()
   const h=house(this.w)
   const lounge=[terrace,rooftop].find(i=>i.id===arg&&i.level<=h.level)
   this.landing=lounge?.id||(h.shift?'order':arg==='display'?'display':'menu')
   this.change(this.landing)
   root.addEventListener('click',e=>{
     const b=e.target.closest('[data-shift]')
     if(b&&!b.disabled&&!this.busy)this.act(b.dataset.shift)
   })
 }
 get w(){return this.session.data}
 get sky(){return this.out.market.weather||'clear'}
 stock(){
   const h=house(this.w),allowed=availableMenu(this.w,this.sky)
   this.menu=h.menu.filter(id=>allowed.includes(id))
   this.view=h.level
 }
 change(screen){
   this.screen=this.out.tea.open?screen:'welcome'
   this.started=this.session.time
   if(this.screen==='terrace'||this.screen==='rooftop')this.break??=new TeaBreak(this)
   else this.break=null
   this.render()
 }
 render(){
   const w=this.w,h=house(w),s=h.shift||h.last,r=this.screen
   const guest=['order','prep','tip'].includes(r)
   if(this.break)return this.break.draw(h)
   const nav=tabs.filter(([k])=>k!=='report'||h.last).map(([k,v])=>job(k,v,r===k?'now':'')).join('')
   let left='',body=''
   if(r==='welcome')body=invitation(this.out.tea.progress)
   if(r==='menu'){left=papers(w,this.sky);body=menuSheet(w,this.sky,this.menu)}
   if(r==='display')body=display(w)
   if(r==='renovate'){
     const item=renovations[this.view-1]
     body=expansion(w,this.view)
     left=`<aside class="infuseLetters"><b>${item.name}</b><p>${item.level>h.level?'翻新地点 · 建成后可见。':''}${item.detail}</p></aside>`
   }
   if(guest){
     const i=s.served.length-Number(r==='tip')
     const sale=r==='tip'&&receipt(s).entries[i]
     left=message(w,s,i,sale)
     body=r==='order'?choose(s):r==='prep'?prepare(dishBy[this.dish],this.pour):response(s,i)
   }
   if(r==='report')body=report(w)
   this.root.dataset.service=r
   this.root.innerHTML=closeButton+left+`<section class="loopPanel infuseSide">${title(w)}
     ${guest||r==='welcome'?'':`<nav class="infuseTabs">${nav}</nav>`}
     <div class="infuseBody">${body}</div><div class="infuseCaution" role="alert"></div></section>`
   this.meter=this.root.querySelector('.infuseMeter span')
 }
 async act(key){
   const {out,session}=this,{sound}=session.env,w=this.w,h=house(w),s=h.shift
   const [op,arg]=key.split('/')
   const save=e=>session.save({type:'service',...e})
   const say=msg=>{const el=this.root.querySelector('.infuseCaution');if(el)el.textContent=msg}
   this.busy=true
   try{
     if(this.break&&!['shop','rooftop','sky'].includes(op))return await this.break.act(op,arg)
     if(op==='welcome'){
       if(!out.tea.progress){
         // Make the same local stamp as an ordinary visit. Keep the
         // traveler's own stance and rooftop intact behind this shot.
         const tree=out.trip.list.find(q=>q.id==='sakura')
         if(out.visits.stamp(tree,'')){
           window.dispatchEvent(new CustomEvent('moon:clear',{detail:{mode:'walk',id:tree.id,title:tree.name,stars:1}}))
         }
         out.mark()
         sound.play('spring')
       }else{
         const gift=out.tea.hasFlower
         if(!await session.save({type:gift?'gift':'take'}))return say('请重新打开茶席，读取最新的世界。')
         sound.play(gift?'finish':'pick')
       }
       return this.change(this.landing)
     }
     if(op==='shop')return this.change(s?'order':'menu')
     if((op==='rooftop'&&h.level>=6)||(op==='terrace'&&h.level>=4)){
       sound.play('bell');return this.change(op)
     }
     if(!s&&tabs.some(([k])=>k===op)){
       if(op==='renovate')this.view=h.level
       if(op==='report'&&!h.last)return
       return this.change(op)
     }
     if(op==='window'){out.pond.arrive('tank');return out.pond.act()}
     if(op==='sky'&&h.level===6)return out.pond.line.start('roof','tea')
     if(op==='view'){this.view=Number(arg);return this.render()}
     if(op==='pick'){
       if(this.menu.includes(arg))this.menu=this.menu.filter(q=>q!==arg)
       else if(this.menu.length<3)this.menu.push(arg)
       else return say('招牌已满，再点一次选中的菜就能换下。')
       sound.play('pick',this.menu.length)
       return this.render()
     }
     if(op==='make'){
       this.dish=arg;this.pour=null;this.dot=0
       sound.play('pin');return this.change('prep')
     }
     if(op==='pour'&&this.pour===null){
       this.pour=Number(Math.abs(this.dot-.56)<=.17)
       sound.play(this.pour?'bell':'pick')
       return this.render()
     }
     if(op==='order')return this.change('order')
     if(op==='next')return this.change(s?'order':'report')
     if(op==='upgrade'&&await save({op,level:h.level+1})){
       sound.play('finish');this.view=h.level+1
       return this.change('renovate')
     }
     if(op==='put'&&await save({op:'place',id:arg,place:!h.ornaments.includes(arg)})){
       sound.play('pair');return this.render()
     }
     if(op==='open'&&await save({op,menu:this.menu,night:h.nights+1,sky:this.sky,seed:Math.floor(Math.random()*0x100000000)})){
       sound.play('ready');return this.change('order')
     }
     if((op==='serve'||op==='plain')&&s){
       const i=s.served.length,care=(this.pour||0)+(op==='serve'?Number(arg):0)
       if(await save({op:'serve',dish:this.dish,night:s.night,index:i,care})){
         sound.play(house(this.w).shift?'pair':'finish',care)
         return this.change('tip')
       }
     }
     say('这笔账还没记上。请重新打开茶席，按最新进度继续。')
   }catch(e){say('未能记账 · '+e.message)}
   finally{this.busy=false}
 }
 key(e){
   if(this.break)return this.break.key(e)
   if(this.screen!=='prep'||this.pour!==null||e.code!=='Space')return false
   if(e.type==='keydown'&&!e.repeat&&!this.busy)this.act('pour')
   return true
 }
 rendered(f){this.break?.rendered(f)}
 frame(){
   const h=house(this.w),screen=this.screen,s=h.shift||h.last,tip=screen==='tip',progress=this.out.tea.progress
   const time=this.session.time-this.started
   if(this.meter){
     this.dot=.5-.5*Math.cos(time*2.75)
     this.meter.style.left=(this.dot*100)+'%'
   }
   let cam=table,guest
   if(this.break)return this.break.frame(time)
   if(screen==='welcome')cam=progress===2?entry:blossom
   if(screen==='menu')cam=h.level>=3?views[2]:views[1]
   if(screen==='renovate')cam=views[this.view-1]
   if(screen==='display')cam=shelf
   if(screen==='report')cam=h.level>=4?views[3]:views[0]
   if(['order','prep','tip'].includes(screen)){
     const i=s.served.length-Number(tip),id=s.guests[i].id
     const outside=i>=5&&s.regular===7
     const seat=outside?terrace.seats[(i-5)%2]:this.out.tea.decor.table.sites.tea.seats[0]
     if(outside)cam=aim([seat.base[0]-.72,-1.85,1.9],31,-13,44)
     guest={id,seat,speaking:time<3.3}
   }
   return {cam,p:[80.91,8.68,.48],guest,loop:{fare:tip||screen==='prep'?this.dish:null,served:tip,age:time,blossoms:progress===1,lounge:['renovate','report'].includes(screen)}}
 }
}
