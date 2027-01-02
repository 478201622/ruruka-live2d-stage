import {DuetPhoto} from './duet-photo.js'
import {RhythmUI} from '../rhythm/rhythm-ui.js'
import {musicBook} from './rewards.js'
import {stagesHere} from './places.js'
import {mimic,duo,duetSteps,danceGait} from './mimic-pose.js'
import {aim} from './markup.js'
import {clamp} from '../sim.js'
import {stages,cheerStamps} from '../rhythm/charts.js'

export class ConcertNight{
 constructor(session,root,stage,echo){
   this.session=session
   const {env}=session,{sound}=env
   sound.silence();sound.solo(true);sound.air(0)
   const book=musicBook(session.data)
   this.seq=book.shows
   const host=this.host={
     get context(){return sound.context},
     output:null,
     wake(){
       const ready=sound.clock()
       if(sound.context&&!this.output){
         this.output=sound.context.createGain()
         // Muted performances still have a live, sample-accurate clock.
         this.output.gain.value=sound.enabled?1:0
         this.output.connect(sound.output)
       }
       return ready
     }
   }
   this.ui=new RhythmUI({root,host,stage,echo:echo>=1&&echo<=3?echo:0,offsetMs:book.offsetMs,stamps:book.stamps,best:book.best,
     onOffset:offsetMs=>session.save({type:'performance',op:'offset',offsetMs}).catch(()=>false),
     onFinish:r=>this.finish(r),
     get fans(){return session.data.teahouse?.fans},
     onExit:()=>env.close(),
     onTea:()=>session.open('service'),onAlley:()=>session.open('alley')})
   const button=this.button=document.createElement('button')
   button.type='button';button.className='loopBtn recitalClip'
   button.title='录下舞台和演奏声 · 使用摄影的画质设置 · Shift + R'
   button.addEventListener('click',()=>{this.record();button.blur()})
   root.append(button)
   this.photo=new DuetPhoto(this,root)
 }
 async finish(result){
   if(!result.score)return false
   const ok=await this.session.save({type:'performance',op:'finish',seq:this.seq,result})
   if(ok){
     this.seq++
     this.session.env.sound.play(result.grade==='S'?'finish':'bell')
   }
   return ok
 }
 record(){
   const c=this.session.camera
   if(c.busy||this.photo.active)return
   this.ui.holdForClip()
   if(c.recording){
     this.restoring=3
     return c.stopRecording()
   }
   c.startRecording(stages.find(s=>s.id===this.ui.stage).name)
   this.started=c.recording
   this.tried=true
 }
 key(e){
   if(this.photo.active)return this.photo.key(e)
   if(e.shiftKey&&e.code==='KeyR'&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
     if(e.type==='keydown'&&!e.repeat)this.record()
     return true
   }
   return this.ui.key(e)
 }
 blur(){this.ui.pause()}
 destroy(){
   if(this.started&&this.session.camera.recording===this.started)this.session.camera.stopRecording()
   this.ui.destroy()
   this.host.output?.disconnect()
 }
 frame(){
   const c=this.session.camera
   if(this.ui.resizing){
     if(this.restoring){
       // Recording is cleared when the ordinary render size is restored.
       if(!c.recording){
         this.restoring--
         if(!this.restoring)this.ui.rejoin()
       }
     }else if(!c.recording?.preparing)this.ui.rejoin()
   }else this.restoring=0
   const q=this.ui.frame()
   this.photo.update()
   const label=c.busy?'正在保存…':c.recording?c.badge.textContent:
     this.tried&&!c.badge.hidden?c.badge.classList.contains('saved')?'已存相册 · 再录':c.badge.textContent:'◉　录制舞台'
   if(this.button.textContent!==label){
     this.button.textContent=label
     this.button.toggleAttribute('data-live',!!c.recording)
     this.button.disabled=!!c.busy
   }
   const {p:[x,y,z],act}=stagesHere.find(i=>i.id===q.stage)
   const menu=q.phase==='menu',result=q.phase==='result'||q.phase==='answered',playing=q.phase==='playing'
   // Hold both performers on the last audio tick in a paused take.
   const t=menu||result?this.session.time:Math.max(0,q.time)
   const cue=menu||result?{...q,hit:null,phrase:null,age:Infinity,beat:t*q.bpm/60*.65,time:t}:q
   if(this.photo.active){
     cue.beat=1+2*this.photo.pose
     cue.hit='perfect';cue.age=.24
   }
   const duet=act==='duet',fan=act==='fan'
   const space=fan?1.21:duet?.94:1.1
   const ratio=innerWidth/innerHeight,side=playing?0:clamp(1.61/ratio,.73,1.16)
   const field=clamp(39*Math.max(1,1.31/ratio),39,82)
   const face=duet?duo(cue):null
   const guest=duet?{id:'star_lan',p:[x-space,y,z],dance:face,steps:duetSteps(cue),size:1.83}:null
   const p=[x+space,y,z]
   const cam=aim([x+side,y-(playing?5.12:5.38),z+1.63],0,playing?-10.9:-7.5,field)
   const yaw=180
   const frame={p,yaw,visible:true,cam,guest,recital:mimic,t,
     gait:danceGait(act,cue),loop:{cue,act,props:[],left:[x-space,y,z],right:p,stage:[x,y,z],result,cheer:this.ui.stamps>=cheerStamps}}
   if(this.photo.active)this.photo.compose(frame,t)
   return frame
 }
}
