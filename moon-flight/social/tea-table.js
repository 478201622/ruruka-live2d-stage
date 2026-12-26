import {partyArea,partyCast,partySites,partyId,partyTalk} from './tea-party.js'
import {builtin} from '../npc.js'
import {flat} from '../sim.js'

// The two tables borrow street meshes and resident textures. The live
// escort is never replaced, teleported into the seat or saved as a local.
export class TeaTable{
 constructor(city,world){
   this.world=world
   this.city=city
   this.sites=partySites(city)
 }
 locate(w,follower,company,load,release){
   const data=this.world.data
   const site=data.tea.party&&!w.roof&&!w.actor.aboard?partyArea(this.sites,w.p,data.tea.branch==='delivered'):null
   const prior=this.current
   if(!site&&!prior||site&&site===prior?.site&&this.data===data&&this.follower===follower)return
   this.data=data;this.follower=follower
   this.current=null
   if(site){
     const guests=partyCast(data).map((v,j)=>{
       const seat=site.seats[j],delay=j*1.67
       if(v.body)return {...v,seat,delay}
       const src=company().find(i=>partyId(i)===v.id)||v.item||{...builtin(v.id,this.city),id:'tea.'+v.id}
       const [x,y,z]=seat.base
       const actor={...src,x,y,z,role:'guest',site:null,glide:true,yaw:null,companion:false,rhythm:null,
         size:Math.max(1.35,Math.min(1.85,src.size)),partySeat:seat,partyKey:v.id,delay}
       return {...v,seat,delay,actor}
     })
     const ids=guests.map(q=>q.id)
     this.current={guests,ids,site,bodies:guests.filter(q=>q.body).map(q=>q.id),
       people:guests.filter(q=>q.actor).map(q=>q.actor),talk:partyTalk(ids),start:w.time}
     for(const actor of this.current.people)load(actor)
   }
   for(const i of prior?.people||[]){
     if(i.id.startsWith('tea.')&&!this.current?.people.some(q=>q.id===i.id))release(i.id)
   }
 }
 visitors(list){
   const at=this.current
   return at?[...list.filter(i=>i.role==='prop'||!at.ids.includes(partyId(i))),...at.people]:list
 }
 frame(f,time){
   const at=this.current
   if(!at)return
   const clock=time-at.start
   const turn=Math.floor(clock/5.2)%at.talk.length
   const line=clock%5.2<4.68?at.talk[turn]:null
   f.party={...at,clock,line}
 }
}
