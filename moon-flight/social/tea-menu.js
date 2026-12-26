import {partyId,partyCast} from './tea-party.js'
import {rambleStories} from './ramble.js'
import {btn} from '../scene-editor.js'
import {heading} from '../night-controls.js'
import {project} from '../sky.js'
import {clamp,flat,angle,coords,blend,smooth} from '../sim.js'
import {lensAt} from '../walkview.js'

const el=k=>document.getElementById(k)
const act=(cmd,label,gold=false)=>btn('party/'+cmd,label,gold?'smallGold':'smallBtn')
const note='风月间还在等一枝夜樱，今晚可以先去川床。'
export class TeaMenu{
 constructor(tea){
   this.tea=tea
   const b=this.bubble=document.createElement('button')
   b.id='partyBubble';b.hidden=true;b.type='button';b.dataset.fu='party/open'
   b.innerHTML='<b></b><span></span>'
   el('walkHud').append(b)
 }
 get data(){return this.tea.world.data}
 get ids(){return this.data.tea.party||[]}
 link(){
   return '<button class="fuBook" data-fu="party/open"><b>约今晚喝茶</b><span>川床 · 风月间</span><small>'+this.ids.length+' / 3 席　›</small></button>'
 }
 invite(i){
   const id=partyId(i)
   return id?(this.ids.includes(id)?act('open','查看茶席'):act('ask:'+id,'约今晚喝茶')):''
 }
 menu(replace='',notice=''){
   const {tea}=this,guests=partyCast(this.data)
   const booked=guests.length
   const options=Object.entries(rambleStories).map(([id,v])=>[id,v.name])
   for(const i of this.data.items)if(partyId(i))options.push([partyId(i),i.label||i.name||'自设旅人'])
   tea.dismiss()
   tea.env.page('party',heading('月下小聚','close',booked+' / 3 席')+
     '<p class="albumHint">约几位旅人同桌喝茶。到川床或风月间就能听见他们聊天，离席后继续和原来的旅伴散步。</p>'+
     '<div id="partySlots">'+[0,1,2].map(j=>{
       const q=guests[j]
       return '<section><small>第 '+(j+1)+' 席</small><b></b>'+(q?act('remove:'+q.id,'取消邀请'):'<small>等一位朋友</small>')+'</section>'
     }).join('')+'</div><div class="fuRow partyPick"><label for="partyWho">邀请旅人</label><select id="partyWho"></select>'+act('add','发出邀请',true)+'</div>'+
     '<div id="partyAnswer" role="status"><span></span>'+(replace?act('replace:'+replace,'替换第一席',true)+act('open','保留原席'):'')+'</div>'+
     '<div class="fuRow partyGo">'+(booked?act('go:river','去月读川床',true)+(tea.open?act('go:tea','去风月间',true):''):'')+
     btn('friends','找旅伴')+(booked?act('clear','结束小聚'):'')+'</div>'+
     (tea.open?'':'<p class="castNote">'+note+'</p>')+'<p class="fuError" role="status"></p>')
   const select=el('partyWho')
   for(const [id,name] of options)if(!this.ids.includes(id))select.add(new Option(name,id))
   if(replace)select.value=replace
   el('partySlots').querySelectorAll('b').forEach((node,j)=>node.textContent=guests[j]?.name||'留座')
   const who=options.find(q=>q[0]===replace)?.[1]
   el('partyAnswer').firstElementChild.textContent=replace?'三席已满。请'+who+'接替最早邀请的'+guests[0].name+'吗？':notice
 }
 async action(k){
   const {tea}=this,{w,env}=tea
   if(tea.editing||w.actor.aboard)return
   if(k==='open')return this.menu()
   const [cmd,...parts]=k.split(':'),id=cmd==='add'?el('partyWho')?.value:parts.join(':')
   if(cmd==='go'){
     const site=tea.decor.table.sites[id]
     if(!site||!this.ids.length||id==='tea'&&!tea.open)return this.menu('',note)
     if(env.sky.seating.active)env.sky.seating.cancel()
     tea.dismiss();env.close()
     // Arrive beside the table so the nearest guest stays in view.
     const p=coords(site.p,site.yaw,-.36,id==='tea'?-1.99:1.78)
     if((w.city.cell(...p)>>10)<9)return this.menu('','站位被挡住了，可以步行到茶席。')
     w.place(p,angle(p,site.seats[0].base),null,site.yaw)
     w.range=4.8;w.pitch=10
     this.arrival={site,p}
     tea.greeted=tea.host
     return
   }
   if((cmd==='add'||cmd==='ask')&&this.ids.length===3)return this.menu(id)
   const op=cmd==='ask'||cmd==='add'?'invite':cmd
   const ok=await tea.commit({type:'tea-party',op,id})
   this.menu('',!ok?'名单保持原样。':op==='clear'?'茶散了，下次再见。':op==='remove'?'已经留出一个空位。':'邀请已记下。选个地方，去听听大家在聊什么。')
 }
 frame(f){
   const a=this.arrival,w=this.tea.w
   if(!a)return
   if(f.party?.site!==a.site||w.roof||flat(w.p,a.p)>.95||w.motion.active||w.range<1.8){this.arrival=null;return}
   const target=coords(a.site.p,a.site.yaw,.82,a.site.id==='tea'?-.36:.36,1.02)
   const origin=[w.p[0],w.p[1],w.p[2]+1.035]
   const k=1-smooth(flat(w.p,a.p)/.95)
   f.cam=lensAt(w.city,blend(origin,target,k),w.viewYaw,w.pitch,w.range,44+3*k,.22*(1-k),0,true)
 }
 update(f){
   const {tea,bubble:b}=this,party=f?.party
   b.hidden=true
   this.ready=false
   if(!party)return
   const {decor}=tea
   this.ready=party.guests.every(q=>q.body?!!decor.street.actor(q.id):decor.ready(q.actor))
   if(!party.line||!tea.words.hidden||tea.editing||el('nightPage').open||tea.out.market.active||tea.out.range.active)return
   const guest=party.guests.find(q=>q.id===party.line.id)
   if(!guest)return
   const i=guest.body?decor.street.actor(guest.id):guest.actor
   if(!i||!guest.body&&!decor.ready(i)||flat(guest.seat.base,tea.w.p)<.68)return
   const [x,y,z]=guest.seat.base
   const at=project(tea.env.sky.view,[x,y,z+1.57])
   if(!at||at.d<=.45||at.x<0||at.x>innerWidth||at.y<-26||at.y>innerHeight-78)return
   b.firstElementChild.textContent=guest.name+'　·　茶席 ›'
   b.lastElementChild.textContent=party.line.text
   b.hidden=false
   const edge=b.offsetWidth*.5+14
   b.style.left=clamp(at.x,edge,innerWidth-edge)+'px'
   b.style.top=Math.max(at.y-11,146+b.offsetHeight)+'px'
 }
}
