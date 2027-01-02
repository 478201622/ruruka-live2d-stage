import {qualityName} from '../capture.js'
import {aim,closeButton,text} from '../loop/markup.js'
import {savePortrait} from '../loop/portrait.js'
import {guestName,validGuest} from './menu.js'
import {job} from './tea-card.js'
import {sip,rooftop,terrace} from './seats.js'

// No new guest ledger. A recently served regular or an actual invitation
// can occupy the other cushion for this break, without spending the booking.
export function seatList(w,companion){
 const key=companion?.id||(companion?.actor?.id?'local:'+companion.actor.id:null)
 const people=new Map()
 const add=(id,source)=>{
   if(!validGuest(id)||people.has(id))return
   if(id.startsWith('local:')&&!w.items.some(i=>'local:'+i.id===id&&['guest','keeper'].includes(i.role)&&['rig','cubism'].includes(i.asset?.kind)))return
   people.set(id,{id,name:guestName(w,id),active:id===key,source})
 }
 add(key,'同行')
 for(const id of w.tea.party||[])add(id,'茶会')
 for(const g of w.teahouse?.last?.guests||[])if(!g.fan)add(g.id,'熟客')
 return [...people.values()]
}

export class TeaBreak{
 constructor(shop){
   this.shop=shop
   this.session=shop.session
   this.list=seatList(shop.w,shop.out.tea.decor.companion)
   this.friend=null
   this.picking=false
   this.closeUp=false
 }
 get root(){return this.shop.root}
 get roof(){return this.shop.screen==='rooftop'}
 get name(){return this.roof?'屋顶观星茶台':'临水露台'}
 get active(){return this.list.find(i=>i.active)}
 draw(h){
   const f=this.friend,first=this.active
   const title=f?this.name+' · '+text(f.name):this.name
   const subtitle=f?'茶还热着，一起看会儿夜景吧。':this.roof?'茶还热着，等一颗星落进杯里。':'一杯茶刚好喝到水里的月亮浮上来。'
   const seats=this.picking?`<section class="loopPanel sipGuests" aria-label="邀请同席">
     <div><b>对面的坐垫，留给谁？</b>${job('cancel','收起')}</div>
     <div class="sipNames">${this.list.map(({id,name,source},i)=>
       `<button class="loopBtn" type="button" data-shift="seat/${i}" data-seated="${text(id)}" aria-pressed="${id===f?.id}"><small>${source}</small>${text(name)}</button>`).join('')}</div></section>`:''
   const direct=first&&!f?job('together','邀'+text(first.name)+'同席','high sipWith'):''
   const other=this.list.length>1||(!first&&!f)?job('invite',f?'换一位':first?'选熟客':'邀请同席'):''
   const quality=qualityName(this.session.camera.prefs.photo)
   const shoot=job('portrait',(f?'合影':'留影')+' · '+quality,f?'high':'',!!f)
   const where=this.roof?job('sky','朝天甩竿',f||direct?'':'high'):h.level>=6?job('rooftop','去屋顶','high'):''
   this.root.dataset.service=this.shop.screen
   this.root.innerHTML=closeButton+`<div class="sipDock">${seats}
     <div class="loopPanel sipBar">
      <div class="sipPlace"><b>${title}</b><small class="sipReceipt" role="status">${subtitle}</small></div>
      ${direct+(this.list.length?other:'')+(f?job('alone','回到独坐'):'')+job('viewpair',this.closeUp?'看远景':'拉近')+shoot+
        job('shop',h.shift?'继续营业':'回茶寮')+where}
     </div></div>`
   this.receipt=this.root.querySelector('.sipReceipt')
   this.shutter=this.root.querySelector('[data-shift=portrait]')
   this.shutter.title='空格留影 · 使用摄影中的照片分辨率'
   if(this.picking)this.root.querySelector('[data-seated]')?.focus({preventScroll:true})
 }
 async act(op,arg){
   if(op==='portrait'){
     if(this.shutter.disabled||this.picking)return
     this.shutter.disabled=true
     this.receipt.textContent='在冲印了…'
     try{
       const tag=this.friend?'与'+this.friend.name+'同席':'一人茶席'
       const result=await savePortrait(this.session,'風月間 · '+this.name,tag,'tea')
       this.receipt.textContent=result.message
     }catch(error){this.receipt.textContent=error.message||'请再试一次'}
     finally{this.shutter.disabled=false}
     return
   }
   if(op==='invite'||op==='cancel')this.picking=op==='invite'&&!this.picking
   else if(op==='viewpair')this.closeUp=!this.closeUp
   else if(op==='alone')this.friend=null
   else if(op==='seat'||op==='together'){
     const next=op==='seat'?this.list[Number(arg)]:this.active
     if(!next)return
     this.friend=next
     this.arrival=this.session.time;this.reported=false
     this.session.env.sound.play('bell')
   }
   if(op!=='invite')this.picking=false
   this.shop.render()
   if(op==='cancel')this.root.querySelector('[data-shift=invite]')?.focus({preventScroll:true})
 }
 key(e){
   if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return false
   const cancel=this.picking&&e.code==='Escape'
   if(!cancel&&(e.code!=='Space'||this.picking||e.target?.closest?.('button')&&e.target!==this.shutter))return false
   if(e.type==='keydown'&&!e.repeat&&!this.shop.busy)this.shop.act(cancel?'cancel':'portrait')
   return true
 }
 // Availability follows what actually rendered. A body requested from the
 // street may still be loading, and a removed local guest can fail to load.
 rendered(f){
   const who=this.friend,cast=this.session.guest
   const seated=!who||cast?.id===who.id&&!cast.failed&&!cast.loading&&
     (cast.body?f.travellers?.some(i=>i.partySeat&&i.body3D===who.id):cast.actor&&this.session.env.sky.decor.ready(cast.actor))
   const cam=this.session.camera
   const disabled=!!(this.shop.busy||this.picking||!seated||cam.busy||cam.recording)
   if(this.shutter.disabled!==disabled)this.shutter.disabled=disabled
   if(who&&!seated&&this.session.time-this.arrival>6&&!this.reported){
     this.receipt.textContent='暂未入席，可换一位或稍后再邀。'
     this.reported=true
   }
 }
 frame(time){
   const lounge=this.roof?rooftop:terrace
   const seat=lounge.seats[1],[x,y,z]=seat.base
   const turn=.11*Math.sin(time*.18),pair=!!this.friend
   // Pivot about the tea table. In the wide shot the roof finial falls
   // between the guests, and in the portrait it clears the nearer crown.
   const side=this.closeUp,angle=(side?-34:-3.4)+12*turn,rad=angle*Math.PI/180
   const cam=pair?aim([x-.65-3.43*Math.sin(rad),y-3.43*Math.cos(rad),z+(side?.97:1.17)],
     angle,side?-.35:-7.65,side?31:40):
     aim([x+1.14+turn,y-2.63,z+1.26],-26-19*turn,side?-5.3:-10,side?32:44)
   const age=this.session.time-this.arrival
   const guest=pair?{id:this.friend.id,seat:{...lounge.seats[0],yaw:154},speaking:age<1.8}:null
   return {cam,p:seat.base,yaw:seat.yaw,visible:true,seat:sip(seat,time),guest,
     loop:{lounge:true,together:pair,teaTime:time}}
 }
}
