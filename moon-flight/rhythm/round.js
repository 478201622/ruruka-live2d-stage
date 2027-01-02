import {judge,windowSec,resultFor,scoreFor} from './judge.js'

// One round owns all mutable note state. It can be advanced from an input
// event between paints, or catch up in one pass after a slow render.
export class Round{
 constructor(song){
  this.song=song
  this.notes=song.notes.map(n=>({...n,done:false,head:null}))
  this.first=0
  this.counts={perfect:0,great:0,miss:0,maxCombo:0}
  this.combo=0
  this.hold=null
  this.last=null
  this.recent=[]
 }
 get score(){return scoreFor(this.counts,this.notes.length)}
 result(){return resultFor(this.song.stage,this.song.level,this.counts)}
 feedback(lane,hit,time){
  this.last={hit,time,lane}
  this.recent[lane]=this.last
 }
 resumeAt(time){
  this.last=null
  this.recent.length=0
  if(!this.hold)return time
  // A paused long note has no score yet. Let its head approach again.
  const head=this.hold
  this.hold=null
  head.head=null
  return head.time-.8
 }
 finish(note,hit,time){
  note.done=true
  if(note===this.hold)this.hold=null
  this.feedback(note.lane,hit,time)
  this.counts[hit]++
  this.combo=hit==='miss'?0:this.combo+1
  this.counts.maxCombo=Math.max(this.counts.maxCombo,this.combo)
  while(this.notes[this.first]?.done)this.first++
 }
 advance(now){
  for(let i=this.first;i<this.notes.length;i++){
   const n=this.notes[i]
   if(n.time>now)break
   if(n.done)continue
   if(n.head){
    if(now>=n.time+n.hold)this.finish(n,n.head,n.time+n.hold)
   }else if(judge(now-n.time)==='miss')this.finish(n,'miss',n.time+windowSec)
  }
 }
 press(lane,now,includePair=false){
  this.advance(now)
  for(let i=this.first;i<this.notes.length;i++){
   const n=this.notes[i]
   if(n.time-now>windowSec+1e-9)break
   if(n.lane!==lane||n.done||n.head)continue
   const hit=judge(now-n.time)
   if(n.hold){
    n.head=hit
    this.hold=n
    this.feedback(lane,hit,now)
   }else{
    this.finish(n,hit,now)
    // The earliest pending note may be an older tap in its late window.
    // Both halves of a chord are adjacent to one another in the chart.
    if(includePair){
     const other=this.notes[i-1]?.time===n.time?this.notes[i-1]:this.notes[i+1]
     if(other?.time===n.time&&!other.done&&!other.hold)this.finish(other,hit,now)
    }
   }
   return n
  }
  return null
 }
 release(lane,now){
  this.advance(now)
  // A syncopated hold can begin while the previous tap is still hittable.
  const n=this.hold
  if(!n||n.lane!==lane)return
  const tail=judge(now-n.time-n.hold)
  this.finish(n,tail==='perfect'?n.head:tail,now)
 }
}
