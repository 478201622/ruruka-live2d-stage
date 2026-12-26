import {blend,dist,rad,wrap} from '../sim.js'

export const elapsedText=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
export class FocusTimer{
 constructor(minutes=25,start=Date.now()){
   this.start=start;this.seconds=0
   this.minutes=[0,15,25,45].includes(minutes)?minutes:25
 }
 read(now=Date.now()){
   // requestAnimationFrame and the simulation clock pause in a background tab.
   // Measure wall time and never add ticks or move backwards on clock corrections.
   const limit=this.minutes*60
   const elapsed=Math.max(this.seconds,Math.floor((now-this.start)/1000))
   this.seconds=Math.min(limit||Infinity,elapsed)
   return {seconds:this.seconds,left:limit?limit-this.seconds:null,due:!!limit&&elapsed>=limit}
 }
}
const validText=(s,n)=>typeof s==='string'&&s.length<=n
export function ticketFor(info,seconds,at=Date.now()){
 const {who,place,weather}=info||{}
 if(!Number.isSafeInteger(at)||at<0||at>8.64e15||!Number.isSafeInteger(seconds)||seconds<0||seconds>86400*30||
    !validText(who,80)||!validText(place,80)||!validText(weather,32))return null
 return {who,place,weather,seconds,at}
}
export function reviveTickets(list){
 if(!Array.isArray(list)||list.length>60||list.some(t=>!ticketFor(t,t?.seconds,t?.at??null)))throw Error('这张专注票根信息不完整。')
 return list.map(t=>ticketFor(t,t.seconds,t.at))
}
export function addTicket(ramble,raw){
 const q=ticketFor(raw,raw?.seconds,raw?.at??null),list=ramble.journal?.tickets||[]
 if(!q||list.some(t=>t.at===q.at))return ramble
 return {...ramble,journal:{version:1,travelers:{},...ramble.journal,tickets:[q,...list].slice(0,60)}}
}

function clear(city,p,eye){
 if(!city.airFree(...eye))return false
 const steps=Math.ceil(dist(p,eye)/.12)
 for(let j=1;j<steps;j++)if(city.solid(...blend(p,eye,j/steps)))return false
 return true
}
export class QuietArc{
 constructor(){this.angle=0;this.direction=1}
 frame(base,p,city,dt){
   const delta=.6*Math.min(.1,Math.max(0,dt)),x=base.p[0]-p[0],y=base.p[1]-p[1]
   const rotate=a=>{
     const c=Math.cos(a*rad),s=Math.sin(a*rad)
     return [p[0]+x*c+y*s,p[1]+y*c-x*s,base.p[2]]
   }
   const a=this.angle+delta*this.direction
   if(Math.abs(a)>24||!clear(city,p,rotate(a)))this.direction*=-1
   else this.angle=a
   if(!this.angle)return base
   return {...base,p:rotate(this.angle),yaw:wrap(base.yaw+this.angle)}
 }
}
