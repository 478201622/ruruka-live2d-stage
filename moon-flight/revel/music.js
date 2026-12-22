import {piece} from './score.js'
import {effect,ambience,gestures} from './audio/synthesis.js'
import {applause,footfall} from './audio/procession-crowd.js'
import {onStreet} from './procession-chorus.js'
import {createMarchBook} from './audio/procession-book.js'
import {sparkNote} from './audio/procession-peals.js'
import {marchReply} from './audio/procession-score.js'
import {createLibrary} from './audio/library.js'
import {street,streetKey,streetKinds,onDemand,recentVoiceLimit} from './audio/streets.js'

// One source per performance, with the room sound already printed into it.
// The stage clock owns the playhead. A seek restores notes already in flight,
// and no pending note callbacks can fire after a pause or scene change.
export function createMusic(shared=null) {
  const doc=globalThis.document
  const library=createLibrary(), fallbackCues=new Map()
  let ctx=null, guard, master, disposed=false
  let scene=null, score=null, level=0, track=null, bed=null, encore=null
  const cues=new Set(), streetVoices=new Set()
  const marches=createMarchBook(),answers=new Set()
  let parade=null,passing=null
  const sounds=new Set(),steps=new Map(),bells=new Map()

  // Replace each PCM view with its AudioBuffer on first playback. Keeping both
  // copies of a long performance would double the resident sample memory.
  function buffer(page,key,make) {
    const item=page.get(key) ?? make()
    if (!item.channels) return item
    const {channels,rate}=item
    const b=ctx.createBuffer(channels.length,channels[0].length,rate)
    channels.forEach((data,i)=>b.getChannelData(i).set(data))
    page.set(key,b)
    return b
  }
  function fade(gain,target,seconds) {
    const t=ctx.currentTime,v=gain.value
    if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(t)
    else gain.cancelScheduledValues(t)
    // A completed ramp leaves no future event for cancelAndHold to replace.
    // Anchor the next slope now so it cannot start at the old ramp's end.
    gain.setValueAtTime(v,t)
    gain.linearRampToValueAtTime(target,t+seconds)
  }
  function unlock() {
    if (disposed || doc?.hidden) return
    if (!ctx) {
      if(shared){
        ctx=shared.context
        if(!ctx)return
      }else{
        const Device=globalThis.AudioContext || globalThis.webkitAudioContext
        if(!Device)return
        try {ctx=new Device({latencyHint:'interactive'})} catch {return}
      }
      master=ctx.createGain()
      master.gain.value=level
      // Transparent at normal levels. Round off coincident fireworks, bells
      // and drum attacks before applying the user's linear volume control.
      guard=ctx.createWaveShaper()
      guard.curve=Float32Array.from({length:2049},(_,i)=>{
        const x=i/1024-1
        return Math.abs(x)<.68 ? x : Math.sign(x)*(.68+.29*Math.tanh((Math.abs(x)-.68)/.29))
      })
      guard.connect(master).connect(ctx.destination)
    }
    if (!shared&&(ctx.state==='suspended' || ctx.state==='interrupted')) ctx.resume().catch(()=>{})
  }
  function start(b,offset=0,loop=false,gain=1,pan=null,rise=null) {
    const src=ctx.createBufferSource(), gate=ctx.createGain()
    const now=ctx.currentTime
    const voice={src,gate,origin:now-offset,age:offset}
    src.buffer=b
    src.loop=loop
    gate.gain.value=0
    const panner=pan!==null && ctx.createStereoPanner ? ctx.createStereoPanner() : null
    voice.pan=panner?.pan
    if (panner) {
      panner.pan.value=Number.isFinite(pan) ? Math.max(-1,Math.min(1,pan)) : 0
      src.connect(panner).connect(gate)
    } else src.connect(gate)
    gate.connect(guard)
    fade(gate.gain,gain,rise??(loop ? .38 : offset>0 ? .012 : .002))
    src.onended=()=>{
      src.disconnect()
      panner?.disconnect()
      gate.disconnect()
      cues.delete(voice)
      streetVoices.delete(voice)
      answers.delete(voice)
      sounds.delete(voice)
    }
    src.start(now,offset)
    return voice
  }
  function stop(voice,seconds=.006) {
    if (!voice) return
    fade(voice.gate.gain,0,seconds)
    voice.src.stop(ctx.currentTime+seconds+.002)
    answers.delete(voice)
    sounds.delete(voice)
    cues.delete(voice)
    streetVoices.delete(voice)
  }
  function stopStage() {
    stop(track)
    track=null
    for (const voice of cues) stop(voice)
    for (const voice of streetVoices) stop(voice)
  }
  function quiet() {
    if (ctx && level) fade(master.gain,0,.006)
    level=0
    stopStage()
    stop(bed)
    bed=null
    stop(parade);parade=passing=null
    for(const voice of sounds)stop(voice)
    for(const voice of answers)stop(voice)
  }
  function cue(kind) {
    if (!ctx || !level || doc?.hidden || !gestures.includes(kind)) return
    const tonic=score?.tonic ?? 62
    const b=buffer(library.read(scene) ?? fallbackCues,kind+tonic,()=>effect(kind,tonic))
    if (cues.size>=4) stop(cues.values().next().value)
    cues.add(start(b,0,false,.84))
  }
  function touch(kind,index=0,pan=0,volume=1) {
    if (!ctx || !level || doc?.hidden || !streetKinds.includes(kind)) return
    const key=streetKey(kind,index)
    const page=onDemand(kind)?library.recent:library.common
    const b=buffer(page,key,()=>street(kind,index))
    if (streetVoices.size>=recentVoiceLimit) stop(streetVoices.values().next().value)
    const instrument=kind==='bell'||kind==='kotoTap'||kind==='drumTap'||kind==='jet'
    streetVoices.add(start(b,0,false,(instrument ? .98 : .79)*Math.max(0,Math.min(1,volume)),pan))
  }
  function sync(id,clock,volume,trackGain=1) {
    if (disposed) return
    const changed=scene!==id
    if (changed) {
      stopStage()
      scene=id
      encore=null
      score=piece(id)
      library.select(id)
      fallbackCues.clear()
    }
    // Consume the cue even when silent. Unmuting must not re-fire a burst.
    const answer=clock.encore && clock.encore.seed!==encore && clock.encore.age<.32
    if (clock.encore) encore=clock.encore.seed
    if (clock.paused || doc?.hidden || !Number.isFinite(volume) || volume<=0) {
      quiet()
      return
    }
    if ((!shared||trackGain>0) && (changed || !level) && score && typeof Worker==='function') library.warm(id)
    const target=Math.min(1,volume)
    if (ctx && target!==level) fade(master.gain,target,.014)
    level=target
    if (!ctx) return
    if (!bed&&!shared) bed=start(buffer(library.common,'air',ambience),0,true)
    if (answer) cue('encore')
    const age=clock.age
    if (shared&&trackGain<=0 || !clock.playing || !score || !Number.isFinite(age) || age<0 || age>=score.beats*60/score.bpm) {
      stop(track)
      track=null
      return
    }
    if (!library.read(id)) library.warm(id)
    const page=library.read(id)
    if (!page) return
    if (fallbackCues.size) fallbackCues.clear()
    const b=buffer(page,'track')
    if (age>=b.duration) return
    if (track && (age<track.age-.001 || Math.abs(ctx.currentTime-track.origin-age)>.085)) {
      stop(track)
      track=null
    }
    const gain=Number.isFinite(trackGain)?Math.min(1,Math.max(0,trackGain)):1
    if (!track) {
      track=start(b,age,false,gain)
      track.level=gain
    } else if (Math.abs(track.level-gain)>.009) {
      fade(track.gate.gain,gain,.107)
      track.level=gain
    }
    track.age=age
  }

  function streetNoise(m,at){
    if(passing&&passing.id!==m.id){
      for(const v of sounds)stop(v,.054)
      for(const v of answers)stop(v,.068)
    }
    const q=passing=onStreet(passing,m)
    if(at.gain<.21)return
    const available=()=>{if(sounds.size>=5)stop(sounds.values().next().value,.013)}
    if(q.foot){
      const i=Math.abs(q.step%5),kind=m.route.group
      const voice=buffer(steps,kind+i,()=>footfall(kind,i))
      available()
      const weight=Math.min(1,m.speed)*at.gain*(kind==='float'?.55:.48)
      sounds.add(start(voice,0,false,weight,at.pan+(i%2?.07:-.07)))
    }
    if(q.clap&&at.crowd){
      const seed=m.route.idx*53+Math.floor(m.beat)
      const pcm=applause(seed,Math.min(1,.32+.115*at.crowd))
      available()
      sounds.add(start(buffer(new Map(),0,()=>pcm),0,false,.82*at.gain,at.pan*.4))
    }
  }
  function march(at){
    if(!ctx||disposed||!level||doc?.hidden)return
    if(!at){
      stop(parade,.13);parade=passing=null
      for(const voice of sounds)stop(voice,.096)
      for(const voice of answers)stop(voice,.1)
      return
    }
    const {team:m,pan}=at,id=m.id,part=m.atRest?'solo':'walk'
    streetNoise(m,at)
    const page=marches.read(id)
    if(!page){
      if(parade?.id!==id){stop(parade,.12);parade=null}
      void marches.warm(id)
      return
    }
    const b=buffer(page,part)
    const age=(m.atRest?m.soloBeat:m.beat)*60/m.route.bpm
    const gain=at.gain*.93
    if(parade&&(parade.id!==id||parade.part!==part||Math.abs(ctx.currentTime-parade.origin-age)>.097)){
      stop(parade,.062);parade=null
    }
    if(!parade){
      const phase=age-Math.floor(age/b.duration)*b.duration
      parade=start(b,phase,true,gain,pan,.063)
      Object.assign(parade,{id,part,level:gain,origin:ctx.currentTime-age,balance:pan})
      return
    }
    if(Math.abs(parade.level-gain)>.011){
      fade(parade.gate.gain,gain,.13)
      parade.level=gain
    }
    if(parade.pan&&Math.abs(parade.balance-pan)>.015){
      if(parade.pan.linearRampToValueAtTime)fade(parade.pan,pan,.075)
      else parade.pan.value=pan
      parade.balance=pan
    }
  }
  function chime({team,index,finale},gain,pan){
    if(!ctx||!level||doc?.hidden||disposed||!(gain>0))return
    const key=team+'-'+index+(finale?'*':'')
    if(!bells.has(key)){
      const pcm=sparkNote(team,index,finale)
      if(!pcm)return
      if(bells.size>=16)bells.delete(bells.keys().next().value)
      bells.set(key,pcm)
    }
    const b=buffer(bells,key)
    if(streetVoices.size>=recentVoiceLimit)stop(streetVoices.values().next().value,.024)
    streetVoices.add(start(b,0,false,Math.min(1,gain),pan))
  }
  function reply(m,combo,side,pan=0){
    if(!ctx||!level||doc?.hidden||disposed)return
    const pcm=marchReply(m.id,combo,side,m.beat)
    if(!pcm)return
    if(answers.size>=4)stop(answers.values().next().value,.04)
    answers.add(start(buffer(new Map(),0,()=>pcm),0,false,1.08,pan))
  }
  function onVisibility() { if (doc.hidden) quiet() }
  doc?.addEventListener('visibilitychange',onVisibility)
  globalThis.addEventListener?.('pagehide',quiet)
  function dispose() {
    if (disposed) return
    disposed=true
    quiet()
    steps.clear();bells.clear()
    marches.dispose()
    library.dispose()
    doc?.removeEventListener('visibilitychange',onVisibility)
    globalThis.removeEventListener?.('pagehide',quiet)
    fallbackCues.clear()
    score=null
    if (ctx&&!shared) ctx.close().catch(()=>{})
    ctx=null
  }
  return {unlock,sync,cue,touch,quiet,dispose,warm:library.warm,warmMarch:marches.warm,march,reply,chime}
}
