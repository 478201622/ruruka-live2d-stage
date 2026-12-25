import {createTrail} from '../toys/chime-trail.js'
import {routes,todayOutdoors} from '../toys/outdoors.js'
import {bellPlayer} from '../toys/bell-player.js'
import {dayKey} from '../stalls/omikuji.js'
import {dist} from '../sim.js'

// The course borrows the free-flight pilot. Movement, cards and photo mode
// stay live, and walking away or landing leaves the saved challenge intact.
export class ChimeRun{
 constructor(out){
   this.out=out
   this.sounds=bellPlayer(out.env.sound)
   const {stage}=out.env
   stage.insertAdjacentHTML('beforeend',`<aside id="chimeRun" hidden>
    <button type="button" data-bells="start" title="回起点">重飞</button>
    <div><div class="chimeDots">${'<i></i>'.repeat(8)}</div><span role="status"></span></div>
    <button type="button" data-bells="guide" title="按住 W 时顺着铃道轻微转向，手动操作优先">引导开</button>
    <button type="button" data-bells="next" hidden>下一曲</button>
    <button type="button" data-bells="leave" title="收起指引">收起</button>
   </aside>`)
   this.panel=document.getElementById('chimeRun')
   this.note=this.panel.querySelector('span')
   this.dots=[...this.panel.querySelectorAll('i')]
   this.again=this.panel.querySelector('[data-bells=start]')
   this.next=this.panel.querySelector('[data-bells=next]')
   this.assist=this.panel.querySelector('[data-bells=guide]')
   this.guided=true
   this.panel.addEventListener('click',e=>{
     const b=e.target.closest('[data-bells]')
     if(!b||this.saving)return
     e.stopPropagation();b.blur()
     const r=this.run
     if(!r)return
     switch(b.dataset.bells){
       case 'start':{
         const p=r.recover()
         if(!p)return this.start(r.route.id)
         const f=out.env.pilot
         f.place(p,r.yaw);f.pitch=7.25
         break
       }
       case 'guide':
         this.guided=!this.guided
         this.assist.textContent=this.guided?'引导开':'引导关'
         this.assist.setAttribute('aria-pressed',String(this.guided))
         break
       case 'next':this.start(routes[(routes.indexOf(r.route)+1)%routes.length].id);break
       default:this.clear()
     }
   })
 }
 input(input){
   return this.guided&&this.run?this.run.guide(this.out.env.pilot,input):input
 }
 start(id='harbour'){
   const {env,tea}=this.out
   if(this.saving||tea.busy)return
   const run=createTrail(env.sky.town.paths,id)
   if(!run)return env.say('这条风铃道暂时被挡住了。')
   this.sounds.stop()
   this.sounds.warm()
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
   this.again.textContent='重飞'
   this.again.title='回起点'
   this.next.hidden=true
   this.assist.hidden=id==='harbour'
   this.assist.setAttribute('aria-pressed',String(this.guided))
   this.dismissal=false
   this.mark(0)
   this.note.textContent=run.route.name+' · 按住 W 向前穿铃'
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
   this.sounds.stop()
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
   const p=tea.world.data.purse,at=Date.now(),day=dayKey(new Date(at)),route=initial.route.id
   const prior=todayOutdoors(p,day).runs.includes(route)
   this.saving=tea.busy=true
   this.failed=false
   try{
     if(!prior&&!await tea.commit({type:'purse',op:'trail',route,passed:initial.index,at,day}))
       throw Error('当日记录已更新，请重新查看游玩手册')
     if(this.run!==initial)return
     this.paid=true
     this.assist.hidden=true
     this.next.hidden=false
     this.note.textContent='八铃齐亮 · '+(prior?'抵达'+initial.route.to:p.owned.includes('gold_bell_note')?'+30 星币':'+32 星币，获得音阶微音符')
     this.timer=7.5
   }catch(error){
     if(this.run!==initial)return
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
   if(s.advanced){
     this.mark(s.index)
     this.sounds.play(r.route.id,s.index)
   }
   if(s.done){
     if(!this.complete)this.complete=this.age
     if(!this.dismissal&&this.age-this.complete>1.65){this.dismissal=true;env.sky.setTrail(null)}
     if(!this.paid&&!this.failed)this.finish()
     if(this.paid&&(this.timer-=dt)<=0)this.clear()
     return
   }
   if(dist(env.pilot.p,r.bells[0])>170){this.clear();return}
   const name=s.missed?'补飞':'重飞'
   if(this.again.textContent!==name){
     this.again.textContent=name
     this.again.title=s.missed?'回到上一枚风铃，保留进度':'回起点'
   }
   const tip=s.missed?'漏过一铃 · 补飞保留进度':s.index===0?r.route.name+' · '+(this.assist.hidden||this.guided?'按住 W 穿铃':'手动飞行'):'下一枚 '+Math.ceil(s.distance)+' m'
   const words=s.index+' / 8　'+tip+(medium?'　中吉 +20%':'')
   if(this.note.textContent!==words)this.note.textContent=words
 }
}
