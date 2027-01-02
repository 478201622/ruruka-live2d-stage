// Brief live foley in the festival mixer. Visual cues also work muted.
import {clueBy} from './alley-loop.js'
export class Footfalls {
 constructor(sound){this.sound=sound;this.reset(null)}
 reset(id){
   this.id=id
   this.sound.solo(id==='an_no_bgm')
   this.elapsed=0;this.next=0;this.chime=0;this.breath=0
   this.stop()
 }
 stop(){
   if(!this.bus)return
   const t=this.sound.context.currentTime
   this.bus.gain.setTargetAtTime(0,t,.012)
   this.bus.disconnect()
   this.bus=null
 }
 tone(hz,to,len,k,kind='sine',delay=0,reverse=false){
   const {sound}=this,c=sound.context
   if(!sound.enabled||!c||c.state!=='running')return
   if(!this.bus){this.bus=c.createGain();this.bus.connect(sound.output)}
   const src=c.createOscillator(),vol=c.createGain(),t=c.currentTime+delay
   src.type=kind
   src.frequency.setValueAtTime(hz,t)
   src.frequency.exponentialRampToValueAtTime(to,t+len)
   vol.gain.setValueAtTime(.00001,t)
   vol.gain.exponentialRampToValueAtTime(k,t+(reverse?len*.8:.008))
   vol.gain.exponentialRampToValueAtTime(.00001,t+len)
   src.connect(vol).connect(this.bus)
   src.start(t);src.stop(t+len+.01)
 }
 wrong(){this.tone(720,363,.19,.34,'triangle');this.tone(429,299,.16,.18,'sine',.135)}
 update(dt,y,travel){
   this.elapsed+=dt
   this.next-=travel
   if(travel>.001&&this.next<=0){
     this.next=.85
     const a=this.id==='an_no_bgm'?.56:.109
     this.tone(369,169,.108,a,'triangle')
     this.tone(685,481,.1,a*.47,'sine',.042)
   }
   if(Math.abs(y-clueBy.an_drum_beat.y)<7&&this.elapsed>=this.chime){
     this.chime=this.elapsed+2.34
     const backwards=this.id==='an_drum_beat'
     this.tone(975,960,.39,.085,'sine',backwards?.315:0,backwards)
     this.tone(1423,1418,.38,.056,'sine',backwards?0:.192,backwards)
     if(backwards){
       this.tone(467,938,.306,.036,'triangle',.75,true)
       this.tone(923,498,.325,.042,'triangle',1.012)
     }
   }
   if(this.id==='an_reverse_pinwheel'&&Math.abs(y-clueBy.an_reverse_pinwheel.y)<6&&this.elapsed>=this.breath){
     this.breath=this.elapsed+.286
     this.tone(327,201,.21,.018,'triangle',0,true)
   }
 }
}
