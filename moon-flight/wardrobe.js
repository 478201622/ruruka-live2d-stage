// A single renderer owns the scene, even while another outfit is decoding.
import {pilotDraw,readPilot} from './pilot.js'
import {dressDraw} from './daily.js'
import {flightPose,grips} from './flight.js'
import {wear,look} from './fair/pass.js'
import {handOrder} from './town/track-hand.js'

const holdKey='moon.fair.grip.v1'
const names={white:'白色礼装',shadow:'黑色礼装',daily:'日常装'}
const valid=key=>grips.some(([id])=>id===key)
export function savedGrip(){
 try{
   const key=localStorage.getItem(holdKey)
   if(valid(key))return key
   const old=JSON.parse(localStorage.getItem('moon.flight.v1'))
   if(valid(old?.grip))return old.grip
   if(old?.held===true)return 'staff'
 }catch{}
 return 'carry'
}
export function prepareForm(forms){
 const skin=look()
 const key=Object.hasOwn(forms,skin)?skin:'white'
 document.body.dataset.outfit=key
 document.body.dataset.pilot=forms[key]
}
function setLook(key,path){
 document.body.dataset.outfit=key
 document.body.dataset.pilot=path
 const saved=wear(key)
 const link=href=>{
   const url=new URL(href,location.href)
   url.searchParams.set('form',key)
   return url.href
 }
 history.replaceState(history.state,'',link(location.href))
 for(const el of document.querySelectorAll('a.fairHome,a.gameTile,#pier'))el.href=link(el.href)
 if(document.body.dataset.afterAlbum)document.body.dataset.afterAlbum=link(document.body.dataset.afterAlbum)
 return saved
}
function load(path,signal){
 const url=new URL(path,document.baseURI).href
 if(typeof Worker==='undefined')return readPilot(url)
 return new Promise((resolve,reject)=>{
   let worker
   const close=()=>{worker?.terminate();signal.removeEventListener('abort',cancel)}
   const cancel=()=>{close();reject(new DOMException('换装已取消','AbortError'))}
   const fallback=()=>{close();readPilot(url).then(resolve,reject)}
   try{worker=new Worker(new URL('./rig-loader.js',import.meta.url),{type:'module'})}
   catch{return fallback()}
   signal.addEventListener('abort',cancel,{once:true})
   worker.onmessage=({data})=>{
     close()
     if(data.error)reject(new Error(data.error))
     else resolve(data)
   }
   worker.onerror=e=>{e.preventDefault();fallback()}
   worker.postMessage(url)
 })
}
const propKey='moon.fair.accessory.v1'
const props={auto:'随装',white:'白杖',shadow:'黑杖',daily:'折伞'}
function preferredProp(){
 try{
   const key=localStorage.getItem(propKey)
   if(key&&Object.hasOwn(props,key))return key
 }catch{}
 return 'auto'
}
export function wardrobe(g,data,forms,small=false,preview=false){
 let grip=preview?'free':savedGrip(),id=document.body.dataset.outfit||'white',prop='auto',request=null
 let preferredGrip=grip,shownHand=''
 const rigs=new Map()
 function build(rig){
   const draw=pilotDraw(g,rig)
   return {paint:dressDraw(draw,rig,flightPose),dispose:draw.dispose,handheld:draw.handheld}
 }
 rigs.set(id,build(data))
 const current=()=>prop==='auto'?id:prop
 function trim(){
   const keep=new Set([id,current()])
   for(const [key,entry] of rigs){
     if(rigs.size<=Math.max(keep.size,small?1:2))break
     if(!keep.has(key)){entry.dispose();rigs.delete(key)}
   }
 }
 function update(skin,selection,temporary=false){
   if(!Object.hasOwn(forms,skin)||!Object.hasOwn(props,selection))return Promise.resolve(false)
   if(request?.skin===skin&&request.prop===selection)return request.task
   request?.controller.abort()
   request=null
   if(id===skin&&selection===prop){api.refresh?.();return Promise.resolve(true)}
   const task={skin,prop:selection,controller:new AbortController()}
   request=task
   api.refresh?.()
   task.task=(async()=>{
     try{
       // Commit both choices together. An old worker must never replace a
       // newer outfit or leave a partially switched pair on the screen.
       for(const key of new Set([skin,selection==='auto'?skin:selection])){
         if(!rigs.has(key)){
           const rig=await load(forms[key],task.controller.signal)
           if(request!==task)return false
           rigs.set(key,build(rig))
         }
         const entry=rigs.get(key)
         rigs.delete(key);rigs.set(key,entry)
       }
       let saved=true
       if(!preview&&id!==skin)saved=setLook(skin,forms[skin])
       if(!preview&&!temporary&&prop!==selection)try{localStorage.setItem(propKey,selection)}catch{saved=false}
       id=skin;prop=selection;request=null
       trim()
       api.refresh?.(saved?'':'本次选择仅在本页有效')
       return true
     }catch(error){
       if(request===task){
         request=null;trim()
         api.refresh?.('未能载入造型，已保留原搭配。请重试。')
       }
       return false
     }
   })()
   return task.task
 }
 const api={
   get preferredGrip(){return preferredGrip},
   get id(){return id},get grip(){return grip},get prop(){return prop},get accessory(){return current()},
   get pending(){return request?.skin},get pendingProp(){return request?.prop},
   draw(s,m,o){
     const other=current()
     if(id!==other)o.handheld=rigs.get(other).handheld
     rigs.get(id).paint(s,m,o)
   },
   // A one-off photo choice. Explicitly taking a prop, fish or snack cancels
   // it. Never write the temporary grip to the player's saved preference.
   showing(key){return !!key&&key===shownHand&&grip==='free'},
   showHand(key){
     api.hold('free',true)
     shownHand=key||''
   },
   hold(key,quiet=false){
     if(!valid(key))return false
     shownHand=''
     grip=key
     if(!quiet)preferredGrip=key
     let saved=true
     if(!preview&&!quiet)try{localStorage.setItem(holdKey,key)}catch{saved=false}
     api.onGrip?.(key)
     api.refresh?.(saved?'':'本次选择仅在本页有效')
     return true
   },
   change(key){return update(key,request?.prop??prop)},
   equip(key){return update(request?.skin??id,key)},
   borrow(key){return update(id,key,true)}
 }
 const saved=preview?'auto':preferredProp()
 if(saved!=='auto')api.equip(saved)
 return api
}

const icon='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="m3 5 6-3q3 5 6 0l6 3 2 5-5 2v9H6v-9L1 10Z"/><path d="m12 9 1.2 2.6L16 13l-2.8 1.3L12 17l-1.3-2.7L8 13l2.7-1.4Z"/></svg>'
const defaultBars='#airTools,#walkHud .nearRight,#findHud .nearRight,.nightActions,#nightEntries'
export function outfitControls(stage,api,{panelKey='j',toggleKey='t',bars=defaultBars}={}){
 const panel=document.createElement('aside')
 panel.id='outfitPanel';panel.hidden=true;panel.setAttribute('aria-label','更换造型与手持')
 panel.innerHTML='<header><strong>更换造型</strong><button title="收起" aria-label="收起造型" data-outfit-close>×</button></header>'+
   '<div class="outfits">'+Object.entries(names).map(([id,label])=>'<button data-change="'+id+'"><img alt="" src="fair/views/closet-'+id+'.jpg"><span>'+label+'</span></button>').join('')+'</div>'+
   '<h3></h3><div class="holds props">'+Object.entries(props).map(([id,label])=>'<button data-prop="'+id+'">'+label+'</button>').join('')+'</div>'+
   '<div class="holds">'+[['free','空手'],['carry','单手'],['staff','双手']].map(([key,label])=>'<button data-hold="'+key+'">'+label+'</button>').join('')+
   '</div><p role="status"></p>'+(bars===defaultBars?'<small class="gripOrder">展示顺序　'+handOrder+'<br>按 I 打开配饰图鉴，可直接收起遮挡物。</small>':'')
 stage.append(panel)
 const toggles=[]
 for(const bar of stage.querySelectorAll(bars)){
   const b=document.createElement('button')
   b.className='nightBtn outfitToggle'
   b.type='button';b.setAttribute('aria-controls',panel.id)
   b.setAttribute('aria-label','更换造型与手持')
   b.innerHTML=icon+'<span>造型</span>'
   bar.prepend(b);toggles.push(b)
   b.onclick=e=>{e.stopPropagation();b.blur();open(panel.hidden)}
 }
 let held=api.grip==='staff'?'staff':'carry'
 const changeGrip=()=>api.hold(api.grip==='free'?held:'free')
 const tools=stage.querySelector('#cityDock .cityRow')
 const quick=tools&&document.createElement('button')
 if(quick){
   quick.type='button'
   quick.className='quickGrip'
   quick.innerHTML='<span></span><kbd>'+toggleKey.toUpperCase()+'</kbd>'
   quick.onclick=e=>{e.stopPropagation();quick.blur();changeGrip()}
   tools.querySelector('[data-city=cast]').before(quick)
 }
 const refresh=(note='')=>{
   if(api.grip!=='free')held=api.grip
   const prop=api.accessory==='daily'?'折伞':'法杖'
   if(quick){
     const free=api.grip==='free'
     quick.dataset.prop=api.accessory
     quick.querySelector('span').textContent=(free?'取':'收')+(prop==='折伞'?'伞':'杖')
     quick.title=(free?'取出':'收起')+prop+' ['+toggleKey.toUpperCase()+']\n展示顺序　'+handOrder
     quick.setAttribute('aria-label',quick.title)
   }
   for(const b of toggles){
     b.setAttribute('aria-expanded',String(!panel.hidden))
     b.title='切换造型与'+prop+' ['+panelKey.toUpperCase()+']　'+names[api.id]+' · '+grips.find(([id])=>id===api.grip)[1]
     b.querySelector('span').textContent='造型 · '+prop
   }
   for(const b of panel.querySelectorAll('[data-change]')){
     b.setAttribute('aria-pressed',String(api.id===b.dataset.change))
     b.setAttribute('aria-busy',String(api.pending!==api.id&&api.pending===b.dataset.change))
   }
   for(const b of panel.querySelectorAll('[data-hold]'))b.setAttribute('aria-pressed',String(api.grip===b.dataset.hold))
   for(const b of panel.querySelectorAll('[data-prop]')){
     b.setAttribute('aria-pressed',String(api.prop===b.dataset.prop))
     b.setAttribute('aria-busy',String(api.pendingProp!==api.prop&&api.pendingProp===b.dataset.prop))
   }
   panel.querySelector('h3').textContent='手持 · '+props[api.accessory]+(api.prop==='auto'?'（随服装）':'')
   panel.querySelector('p').textContent=note||(api.pending?'正在载入…':'Y 换装　 '+toggleKey.toUpperCase()+' 收起 / 取出'+prop)
 }
 function open(on){
   panel.hidden=!on;refresh()
 }
 api.refresh=refresh;refresh()
 panel.onclick=e=>{
   e.stopPropagation()
   const b=e.target.closest('button')
   if(!b)return
   b.blur()
   if(b.dataset.change)api.change(b.dataset.change)
   else if(b.dataset.prop){
     if(api.grip==='free'&&b.dataset.prop!=='auto')api.hold(held)
     api.equip(b.dataset.prop)
   }else if(b.dataset.hold)api.hold(b.dataset.hold)
   else open(false)
 }
 window.addEventListener('pointerdown',e=>{
   if(!panel.hidden&&!e.target.closest('#outfitPanel,.outfitToggle'))open(false)
 },true)
 window.addEventListener('keydown',e=>{
   if(stage.hidden||e.target.closest('#moonChat')||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,select,textarea,[contenteditable]')||
      document.querySelector('dialog[open],#finderPanel[inert],#placeArt:not([hidden])'))return
   const k=e.key.toLowerCase()
   if(k==='escape'&&!panel.hidden)open(false)
   else if(k===panelKey&&!e.repeat)open(panel.hidden)
   else if(k===toggleKey&&!e.repeat)changeGrip()
   else if(k==='y'&&!e.repeat){
     const ids=Object.keys(names)
     api.change(ids[(ids.indexOf(api.pending||api.id)+1)%ids.length])
   }else return
   e.preventDefault();e.stopImmediatePropagation()
 },true)
 return api
}
