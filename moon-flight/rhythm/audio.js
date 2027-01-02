// Short, original one-shots. Render each timbre once and let the shared
// Web Audio graph handle playback rate and sample-accurate start times.
const rate=24000
const voices={
 // base frequency, decay seconds, strike bend, overtone (ratio, weight)
 skin:[80,.164,1.4,[[1,.67],[1.51,.25],[2.16,.18],[4.7,.14],[9.1,.09]]],
 rim:[376,.044,.2,[[1,.55],[1.8,.43],[3.14,.25],[6.01,.18]]],
 tick:[910,.027,.07,[[1,.71],[2.7,.28]]],
 bell:[523.25,.172,0,[[1,.58],[2.01,.19],[2.73,.16],[4.07,.12]]],
 silk:[261.63,.218,.015,[[1,.5],[1.004,.21],[2.005,.22],[3.014,.12],[5.01,.08]]],
 lute:[261.63,.104,.04,[[1,.52],[2,.29],[3,.23],[4.015,.09],[6.025,.08]]],
 bass:[130.81,.234,.014,[[1,.66],[2,.22],[3,.095]]]
}
function sample(ctx,id){
 const [hz,life,bend,partials]=voices[id]
 const b=ctx.createBuffer(1,Math.ceil(life*6*rate),rate),data=b.getChannelData(0)
 for(const [ratio,amount] of partials){
  const decay=Math.exp(-Math.sqrt(ratio)/(rate*life))
  let phase=0,amp=amount,sweep=bend
  for(let i=0;i<data.length;i++){
   phase+=2*Math.PI*hz*ratio*(1+sweep)/rate
   data[i]+=amp*Math.sin(phase)
   amp*=decay
   sweep*=.997
  }
 }
 const attack=id==='bass'||id==='silk'?150:24
 for(let i=0;i<data.length;i++)data[i]*=Math.min(1,i/attack,(data.length-i-1)/160)
 return b
}

const bands={
 fox_taiko:{lead:'rim',roots:[-7,-7,-4,-2,0,-4,-2,-7],answers:[0,7,3,12,7,3,10,7]},
 sakura_fan:{lead:'silk',roots:[2,-3,-1,2,-5,2,4,-3],answers:[12,7,14,16,12,19,7,9]},
 street_band:{lead:'lute',roots:[0,5,-3,-5,0,-3,5,-5],answers:[7,12,4,9,12,2,7,16]},
 star_duet:{lead:'bell',roots:[-3,4,2,-5,-3,2,4,-3],answers:[0,7,12,2,4,12,7,0]}
}
const pitch=n=>2**(n/12)
export function arrange(song){
 const {meter,bpm,bars,stage,level}=song
 const {lead,roots,answers}=bands[stage],events=[]
 const add=(beat,voice,gain,key=0)=>events.push({time:beat*60/bpm,voice,gain,rate:pitch(key)})
 for(let i=-4;i<0;i++)add(i,'tick',.32,i===-1?5:0)
 const drum=stage==='fox_taiko',duet=stage==='star_duet',street=stage==='street_band'
 for(let bar=0;bar<bars;bar++){
  const start=bar*meter,final=bar===bars-1
  const root=roots[final?0:bar%8]
  const answer=answers[(bar+Math.floor(bar/8)*3)%8]
  add(start,'bass',drum?.11:.18,root)
  add(start,'skin',drum?.32:.12,drum?0:4)
  if(final){
   add(start,'silk',.23,root+7)
   add(start,'bell',.16,root)
   continue
  }
  for(let i=1;i<meter;i++){
   const beat=start+i
   if(drum){
    add(beat,i===2?'skin':'rim',i===2?.24:.115,i===2?2:0)
    if(bar%4===3)add(beat+.5,'rim',.085,4)
   }else if(street){
    add(beat,i===2?'bass':'rim',i===2?.15:.085,i===2?root+7:-3)
    add(beat+.5,'lute',.088,root+(i===2?12:7))
   }else if(duet){
    add(beat,'silk',.125,root+(i===2?answer:7))
    if(i===2)add(beat,'skin',.105,4)
   }else add(beat,'silk',.116,root+(i===1?7:answer))
  }
  const reply=duet?'bell':drum?'lute':lead
  add(start+(street?.5:0),reply,.12,root+(duet?0:answer))
  if(bar%2||level==='encore')add(start+meter-.5,reply,.085,root+(duet?answer:7))
 }
 // An audible accent at each playable onset, including syncopations.
 let last=-1
 for(const n of song.accents||song.notes){
  if(last===n.beat)continue
  last=n.beat
  const bar=Math.floor(n.beat/meter)
  const root=roots[bar===bars-1?0:bar%8]
  const key=drum?(n.lane%2)*4:root+[0,4,7,12][n.lane]
  add(n.beat,lead,n.hold?.225:.166,key)
 }
 return events.sort((a,b)=>a.time-b.time)
}

export class RhythmAudio{
 constructor(host){
  this.host=host
  this.active=new Set()
  this.bank=new Map()
 }
 get ready(){
  return !!this.host.output&&this.host.context?.state==='running'
 }
 get time(){return this.context.currentTime-this.origin}
 prepare(events){
  this.stop()
  if(this.context!==this.host.context)this.bank.clear()
  this.context=this.host.context
  for(const {voice} of events){
   if(!this.bank.has(voice))this.bank.set(voice,sample(this.context,voice))
  }
  this.events=events
  this.index=0
 }
 play({voice,rate,gain},at){
  const ctx=this.context,src=ctx.createBufferSource(),gate=ctx.createGain()
  src.buffer=this.bank.get(voice)
  src.playbackRate.value=rate
  gate.gain.value=gain
  src.connect(gate)
  gate.connect(this.host.output)
  this.active.add(src)
  src.onended=()=>{
   this.active.delete(src)
   src.disconnect()
   gate.disconnect()
   src.onended=null
  }
  src.start(at)
 }
 preview(){
  this.prepare([{voice:'tick'}])
  this.events=[]
  this.origin=this.context.currentTime+.25
  for(let i=0;i<4;i++)this.play({voice:'tick',gain:.33,rate:1},this.origin+i*.5)
 }
 start(song,from=-4*60/song.bpm){
  this.prepare(arrange(song))
  this.origin=this.context.currentTime+.035-from
  while(this.events[this.index]?.time<from-1e-9)this.index++
  this.pump()
 }
 pump(){
  if(!this.events||!this.ready)return
  // Only fill the near future. A slow frame skips stale attacks instead of
  // stacking them at the current time or moving later beats.
  const now=this.context.currentTime
  while(this.index<this.events.length){
   const event=this.events[this.index],at=this.origin+event.time
   if(at>now+.55)break
   if(at>=now-.025)this.play(event,Math.max(now,at))
   this.index++
  }
 }
 respond(lane,hit){
  if(!this.events||!this.ready||hit==='miss')return
  this.play({voice:'bell',gain:hit==='perfect'?.115:.073,rate:pitch([0,4,7,12][lane])},this.context.currentTime)
 }
 stop(){
  this.events=null
  for(const src of this.active){
   src.stop()
   src.onended()
  }
 }
}
