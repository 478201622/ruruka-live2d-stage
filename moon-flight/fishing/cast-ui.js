import {project} from '../sky.js'
import {creel,basketSize} from './records.js'
import {session,cast,advance,pull,redLine,dip,ring} from './line.js'
import {fishingFrame} from './angler.js'
import {baits,species} from './catalog.js'
import {tackle,collection} from './collection.js'
import {wardrobe,rodDesign} from './finishes.js'
import {docks,poolNames,titleOf,schoolFor} from './sites.js'
import {prize,button,returnVisit} from './views.js'

const tone={cast:'spring',tease:'pin',bite:'bell',reel:'pair',lift:'finish',lost:'spent'}
const idle=s=>s.phase==='aim'||s.phase==='lost'
function caption(s,pressed){
 switch(s.phase){
 case 'aim':return ['选一处水纹下竿','点水面，或按 1 / 2 选择落点']
 case 'cast':return ['等浮漂落稳','鱼正在靠近，先别收线']
 case 'tease':return [s.early||pressed?'还在试探，先松手':'浮漂轻晃，先等一等','金环合拢后，按住鼠标或空格']
 case 'bite':return pressed?['咬钩了！松开再按住','现在可以收线了']:['咬钩了！按住收线','在画面内按住鼠标或空格']
 case 'reel':return s.cooling?['松手，让线缓一缓','等指针退到青色区，再按住收线']:
   s.held?['慢慢收线','靠近红区就松手，降下来再按']:['按住继续收线','鼠标或空格 · 拉紧时松手']
 case 'lost':return ['线绷得太紧了，再试一次','鱼还在这儿。点一处水纹重新下竿']
 case 'lift':return ['钓到了！','正在收进鱼篓']
 default:return ['正在收进鱼篓…','']
 }
}
function skyCaption(s,pressed){
 if(s.phase==='aim')return ['选一处星光甩竿','点星环，或按 1 / 2 选方向 · F 甩向云隙']
 if(s.phase==='cast')return ['星漂升空','先让鱼游到星漂旁']
 if(s.phase==='tease')return ['鱼在试探','等双环变金，轻点一次鼠标或空格']
 if(s.phase==='bite'||s.phase==='reel'){
   if(pressed)return ['松开手，等下一圈','每次金环合拢，只需点一下']
   if(ring(s).ready)return ['金环合拢 · 现在点一下！','点画面或按空格　·　点亮三颗星']
   return [s.early?'稍早了一点，再等一圈':'看着星环靠近','变金时点一下　·　错过可以再等一圈']
 }
 return caption(s,pressed)
}
function panel(p,source,school){
 const {mode,site,bait}=source,roof=mode==='roof'
 const labels=poolNames(school,source),kit=tackle(p)
 const plans=Object.entries(school).map(([kind,f],i)=>{
   const info=species[f.kind]
   return '<button type="button" data-pool="'+kind+'" aria-label="'+labels[i]+' · '+f.name+'"><span><kbd>'+(i+1)+'</kbd>'+
     labels[i]+'<small>'+info.rank+'　'+info.name+'</small></span><i></i></button>'
 }).join('')
 return `<section class="lineDock" data-phase="aim" data-site="${site}" data-realm="${mode}" aria-label="${titleOf(source)}">
 <div class="lineTitle"><span class="lineSeal">${roof?'宵':docks[site].seal}</span><span><small>${titleOf(source)}</small><h2 id="nightHeading">${roof?'星灯长竿':site==='angling'?'窗边的第一尾鱼':'沿水垂钓'}</h2></span></div>
 <nav class="lineNav">${button('map','换钓点')}${button('book','图鉴')}${button('bag','鱼篓　'+creel(p).length+' / '+basketSize)}${button('exit','收竿　×')}</nav>
 ${returnVisit(p)}
 <div class="lineBait">${button('lures',baits[bait].name+'　'+(bait==='dango'?'∞':kit[bait])+'　⌄')}${button('rods','竿饰　'+rodDesign(wardrobe(p).active).name)}</div>
 <div class="linePools">${plans}</div>
 <div class="lineHint">
   <div class="lineCue" aria-live="polite"></div>
   ${roof?'<div class="starCount" hidden><i>✦</i><i>✦</i><i>✦</i></div>':''}
   <div class="lineTrack" hidden><div class="lineTension"><i></i></div><div class="lineLength"><b></b></div></div>
   <div class="lineHelp"></div>
 </div>
 <button class="linePull" type="button" hidden><i>◎</i><b>按住收线</b><small>空格</small></button>
 <div class="lineReward" hidden></div><p class="pondError fuError" role="alert"></p></section>`
}
const randomSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]
export class CastUI{
 constructor(owner,source){
   this.owner=owner
   const {env,w,dialog,data}=owner
   this.last=0
   this.seq=data.angling?.fish.length||0
   const state=this.state=session(randomSeed(),!this.seq)
   this.source=source
   state.roof=source.mode==='roof';state.site=source.site
   const finish=wardrobe(data).active
   if(finish!=='reed'){
     const {id,grip,tip,gem}=rodDesign(finish)
     state.finish={id,grip,tip,gem}
   }
   state.first=state.roof?!data.angling?.fish.some(f=>f.realm==='sky'):!data.angling?.fish.some(f=>f.realm==='water')
   this.school=schoolFor(data,source,state.seed)
   this.tackle=env.sky.water.active?env.sky.water.kit:null
   if(this.tackle!==null)env.sky.water.stow()
   w.stop(true)
   env.page('angling',panel(data,source,this.school))
   env.stage.dataset.dipping='line'
   const q=name=>dialog.querySelector('.line'+name)
   this.root=q('Dock')
   const hands=this.tackle!==null?'水枪':env.sky.wardrobe.grip==='staff'?'法杖':data.bag?'鱼袋':''
   if(hands)this.root.querySelector('.lineBait').insertAdjacentHTML('beforeend','<small>已暂收'+hands+' · 收竿归还</small>')
   this.pools=q('Pools');this.cue=q('Cue');this.help=q('Help')
   this.track=q('Track');this.press=q('Pull');this.reward=q('Reward')
   this.root.tabIndex=-1;this.root.focus({preventScroll:true})
   this.track.setAttribute('role','progressbar')
   this.track.setAttribute('aria-label','收线进度')
   this.events=new AbortController()
   const on=(target,event,fn)=>target.addEventListener(event,fn,{signal:this.events.signal})
   const reset=()=>{this.pointer=null;this.keydown=false;pull(state,false)}
   on(this.root,'pointerdown',e=>{
     if(!e.isPrimary||e.button!==0||e.target.closest('[data-rod]'))return
     if(idle(state)){
       const kind=e.target.closest('[data-pool]')?.dataset.pool
       if(kind)return this.throw(kind)
       if(e.target.closest('.lineHint,.lineNav,.lineTitle'))return
       const nearest=Object.entries(this.points||{}).map(([k,p])=>[k,Math.hypot(e.clientX-p.x,e.clientY-p.y)]).sort((a,b)=>a[1]-b[1])[0]
       if(nearest&&nearest[1]<innerHeight*.244)this.throw(nearest[0])
       return
     }
     this.root.setPointerCapture(e.pointerId);this.pointer=e.pointerId
     e.preventDefault()
     this.down()
   })
   on(this.root,'click',e=>{
     const pool=e.target.closest('[data-pool]')
     if(pool&&!e.detail)this.throw(pool.dataset.pool)
   })
   for(const type of ['pointerup','pointercancel','lostpointercapture'])on(this.root,type,e=>{
     if(e.pointerId!==this.pointer)return
     this.pointer=null
     if(!this.keydown)pull(state,false)
   })
   on(window,'keydown',e=>{
     if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||!['Space','Digit1','Digit2','KeyF'].includes(e.code)||e.target.closest('input,select,textarea,[contenteditable]'))return
     e.preventDefault()
     if(e.repeat)return
     if(e.code==='Space'){this.keydown=true;this.down()}
     else this.throw(e.code==='Digit2'?'lantern':'petal')
   })
   on(window,'keyup',e=>{
     if(e.code!=='Space')return
     this.keydown=false
     if(this.pointer==null)pull(state,false)
   })
   on(window,'blur',reset)
   on(document,'visibilitychange',reset)
 }
 down(){
   const s=this.state,phase=s.phase,step=s.progress
   pull(s,true)
   if(s.roof&&s.progress>step)this.owner.env.sound.play(s.phase==='lift'?'finish':'pair')
   else if(phase!==s.phase)this.owner.env.sound.play(tone[s.phase])
 }
 throw(kind){
   const s=this.state
   if(!idle(s)||!this.school[kind])return
   s.fish=this.school[kind]
   s.seed=s.fish.seed
   cast(s,kind)
   this.owner.env.sound.unlock()
   this.owner.env.sound.play(tone.cast)
 }
 dispose(){
   this.events.abort()
   const {water}=this.owner.env.sky
   if(this.tackle!==null&&!water.active)water.equip(this.tackle)
 }
 async land(){
   const owner=this.owner,s=this.state
   this.saving=true
   const ok=await owner.save({op:'land',seq:this.seq,kind:s.fish.kind,seed:s.seed,source:this.source})
   if(!this.root.isConnected)return
   if(!ok){
     this.cue.textContent='鱼篓有变化'
     this.help.textContent='请收竿后再试'
     return
   }
   const f=owner.data.angling.fish.at(-1)
   owner.line.select(f.id,'creel')
   this.root.dataset.stars='3'
   const best=collection(owner.data).caught[species[f.kind].id].best===f.id
   this.reward.innerHTML=prize(f,owner.tea.world.data.purse,this.seq===0,creel(owner.data).length<basketSize,best,owner.data)
   this.reward.hidden=false
   this.root.querySelector('[data-rod="bag"]').textContent='鱼篓　'+creel(owner.data).length+' / '+basketSize
 }
 tick(dt){
   const {w,env}=this.owner,{sky,sound}=env,s=this.state
   const phase=s.phase,prev=dip(s)
   if(!document.hidden)advance(s,dt)
   if(phase!==s.phase&&tone[s.phase])sound.play(tone[s.phase])
   if(s.phase==='tease'&&prev<.8&&dip(s)>=.8)sound.play('pin',1)
   if(s.tension>redLine&&this.last<=redLine)sound.play('spent',1)
   this.last=s.tension
   w.tick(dt,{})
   const ratio=innerWidth/innerHeight
   const f=fishingFrame(w.frame(ratio),sky.wardrobe.id,s,ratio)
   f.angling.school=this.school
   sky.render(f,w.time)
   if(this.root.dataset.phase!==s.phase)this.root.dataset.phase=s.phase
   this.pools.hidden=!idle(s)
   if(idle(s)){
     this.points={}
     for(const b of this.pools.children){
       const key=b.dataset.pool,pt=project(sky.view,f.angling.targets[key])
       if(!pt)continue
       this.points[key]=pt
       b.style.left=pt.x+'px';b.style.top=pt.y+'px'
     }
   }
   if(s.phase==='caught'){
     if(!this.saving)this.land()
     return
   }
   const early=this.keydown||this.pointer!=null
   const [line,hint]=(s.roof?skyCaption:caption)(s,early)
   if(this.cue.textContent!==line)this.cue.textContent=line
   if(this.help.textContent!==hint)this.help.textContent=hint
   this.press.hidden=s.phase!=='reel'&&s.phase!=='bite'
   if(s.roof){
     const count=this.root.querySelector('.starCount')
     count.hidden=this.press.hidden
     const {stars,ready}=ring(s)
     if(ready&&this.root.dataset.ready!=='yes')sound.play('bell',stars)
     this.root.dataset.ready=ready?'yes':'no'
     if(this.root.dataset.stars!==String(stars)){
       this.root.dataset.stars=stars
       Array.from(count.children).forEach((q,i)=>q.classList.toggle('lit',i<stars))
     }
     const op=early?'松开':ready?'收星':'等金环',b=this.press.querySelector('b')
     if(b.textContent!==op)b.textContent=op
     return
   }
   this.track.hidden=s.phase!=='reel'
   if(s.phase==='reel'){
     const release=s.cooling
     this.root.classList.toggle('straining',release)
     this.press.querySelector('b').textContent=release?(s.held?'快松手':'等回青色'):s.held?'收线中':'继续收线'
     this.track.setAttribute('aria-valuenow',Math.round(s.progress*100))
     this.track.style.setProperty('--line-force',s.tension*100+'%')
     this.track.style.setProperty('--line-pct',s.progress*100+'%')
   }else if(phase!==s.phase||s.phase==='bite'){
     this.root.classList.remove('straining')
     this.press.querySelector('b').textContent=s.phase==='bite'&&early?'松开再按':'按住收线'
   }
 }
}
