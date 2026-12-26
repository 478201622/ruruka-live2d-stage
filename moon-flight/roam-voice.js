import {remarks,region,show} from './roam-lines.js'
import lines from './lines.js'
import {nightLines} from './town/night-lines.js'

export function roamingSpeech(env,walk){
 const {stage,sound,pilot,sky:{wardrobe,water,town}}=env
 const guns=['Mint','Meteor','Fish','Whale'],forms={white:'White',shadow:'Shadow',daily:'Daily'}
 const props={white:'LightRod',shadow:'DarkRod',daily:'Parasol'}
 const cues=remarks(Object.keys(lines))
 const node=document.createElement('div')
 node.id='roamCaption';node.hidden=true;node.setAttribute('role','status')
 node.innerHTML='<strong>露露卡</strong><b></b><span lang="ja"></span>'
 stage.append(node)
 const storage='moon.remarks.v1'
 const choices={voice:'台词',text:'仅字幕',off:'台词关'}
 const next={voice:'text',text:'off',off:'voice'}
 let mode=sound.speech?'voice':'off',buttons=[],textLeft=0
 try{
   const saved=localStorage.getItem(storage)
   if(Object.hasOwn(choices,saved))mode=saved
 }catch{}
 const night=nightLines(env,walk,lines,()=>mode)
 const dialog=document.getElementById('nightPage'),modal=document.getElementById('modal')
 function refresh(){
   for(const b of buttons){
     b.dataset.remarks=mode
     b.querySelector('span').textContent=choices[mode]
     b.title='随行台词 · '+(mode==='voice'?'日语配音和双语字幕':choices[mode])+'　[F2] 切换到'+(next[mode]==='voice'?'配音和字幕':choices[next[mode]])
     b.setAttribute('aria-label',b.title)
   }
 }
 function cycle(){
   night.clear();pause(true);mode=next[mode]
   try{localStorage.setItem(storage,mode)}catch{}
   if(mode==='voice')sound.unlock()
   refresh()
 }
 // Both walk and flight toolbars have mounted by the first frame.
 function mount(){
   for(const ref of stage.querySelectorAll('#airTools [data-air=sound],#walkHud [data-night=sound]')){
     const b=document.createElement('button')
     b.type='button';b.className='nightBtn'
     b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-5l-6 4z"/><path d="M8 10v2m4-5v8m4-6v4"/></svg><span></span>'
     b.onclick=e=>{e.stopPropagation();b.blur();cycle()}
     ref.before(b);buttons.push(b)
   }
   refresh()
   // Adapt to card layout changes without calculating layout every frame.
   const deck=document.getElementById('airDeck')
   new ResizeObserver(([entry])=>{
     if(entry.contentRect.height)node.style.setProperty('--deck',entry.contentRect.height+'px')
   }).observe(deck)
 }
 window.addEventListener('keydown',e=>{
   if(walk.chat?.active||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.repeat||modal.open||dialog.open&&e.key!=='F2'||
     e.target.closest('input,select,textarea,[contenteditable]')||
     !(env.inAir()||stage.dataset.moon==='walk'||stage.dataset.moon==='photo'&&e.key==='F2'))return
   if(e.key==='F2'){e.preventDefault();e.stopImmediatePropagation();cycle()}
   else if(['j','t','y'].includes(e.key.toLowerCase()))sound.unlock()
 },true)
 function display(key){
   if(!key){
     if(!node.hidden){node.hidden=true;node.dataset.line=''}
     return
   }
   if(node.dataset.line===key)return
   const [zh,ja]=lines[key]
   node.querySelector('b').textContent=zh
   node.querySelector('span').textContent=ja
   node.dataset.line=key;node.hidden=false
 }
 function pause(reset=false){
   cues.pause(reset);textLeft=0
   if(sound.clip.startsWith('talk'))sound.silence()
   display('')
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){night.clear();pause(true)}})
 return function update(dt){
   if(!buttons.length)mount()
   if(walk.chat?.active||walk.chat?.audio.current||walk.chat?.pending||walk.chat?.echo.hidden===false)return pause()
   if(night.tick())return pause()
   const foot=stage.dataset.moon==='walk'
   const air=env.inAir()
   if((!foot&&!air)||mode==='off'||!sound.enabled&&mode==='voice')return pause(true)
   if(dialog.open||modal.open||walk.adventures?.active||stage.dataset.chiming||foot&&(walk.range.active||walk.market.active||!walk.tea.words.hidden||walk.tea.editing))return pause()
   const p=air?pilot.p:walk.trip.p
   const site=air?env.sky.locationTitle(p):walk.tea.here===walk.tea.points.room?'风月间':walk.name
   textLeft=Math.max(0,textLeft-dt)
   const key=cues.tick(dt,{mode:air?'air':'walk',p,busy:!!sound.clip||textLeft>0,
     place:region(site),venue:show(town.current),attention:town.attention,splash:!!water.response,
     kit:water.active?guns[water.kit]:null,form:forms[wardrobe.id],loading:!!wardrobe.pending,
     bag:!!env.sky.world.data.pond?.bag,
     prop:wardrobe.grip==='free'?null:props[wardrobe.accessory],card:air?pilot.action:null,
     fast:air?pilot.speed>10.5:walk.trip.run>.46,takeoff:air&&!!pilot.ascent,landing:air&&!!pilot.landing})
   if(key){
     if(mode==='voice'&&sound.context)sound.speak(key,1,false,true)
     else{
       textLeft=Math.min(5.4,1.65+.12*lines[key][0].length)
       display(key)
     }
   }
   if(!textLeft)display(sound.speaking&&sound.clip.startsWith('talk')?sound.clip:'')
 }
}
