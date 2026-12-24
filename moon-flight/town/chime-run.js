import {createTrail} from '../toys/chime-trail.js'
import {dist} from '../sim.js'

// The course borrows the free-flight pilot. Movement, cards and photo mode
// stay live, and walking away or landing leaves the saved challenge intact.
export class ChimeRun{
 constructor(out){
   this.out=out
   const {stage}=out.env
   stage.insertAdjacentHTML('beforeend',`<aside id="chimeRun" hidden>
    <button type="button" data-bells="start" title="回起点">重飞</button>
    <div><div class="chimeDots">${'<i></i>'.repeat(8)}</div><span role="status"></span></div>
    <button type="button" data-bells="leave" title="收起指引">收起</button>
   </aside>`)
   this.panel=document.getElementById('chimeRun')
   this.note=this.panel.querySelector('span')
   this.dots=[...this.panel.querySelectorAll('i')]
   this.panel.addEventListener('click',e=>{
     const b=e.target.closest('[data-bells]')
     if(!b||this.saving)return
     e.stopPropagation();b.blur()
     if(b.dataset.bells==='start')this.start()
     else this.clear()
   })
 }
 start(){
   const {env,tea}=this.out
   if(this.saving||tea.busy)return
   const run=createTrail(env.sky.town.paths)
   if(!run)return env.say('桥上的风铃道暂时被挡住了。')
   env.launch(run.start,run.yaw,7.25)
   env.pilot.chiming=true
   env.stage.dataset.chiming='1'
   this.run=run
   this.age=0
   this.timer=0
   this.paid=false
   this.complete=false
   this.failed=false
   this.panel.hidden=false
   this.dismissal=false
   this.mark(0)
   this.note.textContent='按住 W 向前 · 依次穿过 8 枚风铃'
   env.sky.setTrail(run)
 }
 mark(n){
   this.dots.forEach((dot,i)=>{
     dot.classList.toggle('chimed',i<n)
     dot.classList.toggle('next',i===n)
   })
 }
 clear(){
   if(!this.run)return
   this.out.env.sky.setTrail(null)
   this.out.env.pilot.chiming=false
   delete this.out.env.stage.dataset.chiming
   this.run=null
   this.panel.hidden=true
 }
 async finish(){
   if(!this.run?.done||this.saving)return
   const {tea}=this.out,initial=this.run
   if(tea.busy)return
   const prior=tea.world.data.purse.owned.includes('gold_bell_note')
   this.saving=tea.busy=true
   this.failed=false
   try{
     if(!prior&&!await tea.commit({type:'purse',op:'trail',passed:initial.index}))return
     this.paid=true
     this.note.textContent=prior?'八铃齐亮 · 抵达海上鸟居':'八铃齐亮 · +32 星币，获得音阶微音符'
     this.timer=5.8
   }catch(error){
     this.failed=true
     this.note.textContent=error.message
   }finally{
     tea.busy=this.saving=false
   }
 }
 advance(dt,medium){
   if(!this.run)return
   const r=this.run,{env}=this.out
   this.age+=dt
   const s=r.tick(env.pilot.p,dt,medium)
   if(s.advanced)this.mark(s.index)
   if(s.done){
     if(!this.complete)this.complete=this.age
     if(!this.dismissal&&this.age-this.complete>1.65){this.dismissal=true;env.sky.setTrail(null)}
     if(!this.paid&&!this.failed)this.finish()
     if(this.paid&&(this.timer-=dt)<=0)this.clear()
     return
   }
   if(dist(env.pilot.p,r.bells[0])>170){this.clear();return}
   const tip=s.missed?'回头补穿 · 已点亮的风铃保留':s.index===0?'按住 W 向前穿铃':'下一枚 '+Math.ceil(s.distance)+' m'
   const words=s.index+' / 8　'+tip+(medium?'　中吉 +20%':'')
   if(this.note.textContent!==words)this.note.textContent=words
 }
}
