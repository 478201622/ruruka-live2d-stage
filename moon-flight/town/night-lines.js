// A single pending response is enough. Leaving a counter must never produce
// a train of instructions for a game that has already ended.
export const priority=k=>/^night(?:Act|Gift(?!01)|Gacha02|Omikuji01|Pond02|Photo0[13])/.test(k)?3:
 /^night(?:Guide|Photo04)/.test(k)?1:2
const repeat=k=>k.startsWith('nightGuide')?45000:k==='nightPhoto04'?90000:13000
export function nightQueue(){
 const heard=new Map()
 let waiting=null
 return {
  add(key,now){
   if(heard.has(key)&&now-heard.get(key)<repeat(key))return false
   if(waiting&&waiting.end>=now&&priority(waiting.key)>priority(key))return false
   waiting={key,end:now+(priority(key)===3?8200:4200)}
   return true
  },
  take(now,valid=()=>true){
   const x=waiting
   waiting=null
   if(!x||now>x.end||!valid(x.key))return ''
   heard.set(x.key,now)
   return x.key
  },
  clear(){waiting=null}
 }
}
export function nightLines(env,walk,lines,mode){
 const {sound,stage}=env,box=document.createElement('aside'),q=nightQueue()
 box.id='nightLine'
 box.setAttribute('role','status')
 box.innerHTML='<b></b><span lang="ja"></span>'
 box.hidden=true
 stage.append(box)
 let key='',until=0,quiet=0,spoken=false,layer=null
 const allowed=()=>mode()!=='off'&&(mode()==='text'||sound.enabled)&&!document.hidden
 const relevant=k=>{
   if(stage.dataset.moon==='photo'&&!k.startsWith('nightPhoto'))return false
   if(k.startsWith('nightAct'))return !!walk.adventures?.relevant(k)
   if(walk.adventures?.active&&k.startsWith('nightGuide'))return false
   if(k==='nightGuide01')return !walk.market.sign
   if(k==='nightGuide02')return !walk.pond.data.bag
   if(k==='nightGuide03')return walk.tea.progress<2
   if(k==='nightGuide04')return !walk.market.data.food.gift
   if(k==='nightGuide05')return !Object.keys(walk.market.data.book.best).length
   if(k==='nightPond02')return !!walk.pond.data.bag||!!walk.pond.water
   if(k==='nightPond01')return !!walk.pond.water
   if(k==='nightRange01'||k==='nightRange02')return walk.range.active&&!walk.range.play.done
   if(k==='nightOmikuji02')return walk.market.key==='fortune'&&!walk.market.sign
   if(k==='nightGacha01')return walk.market.key==='capsule'&&walk.market.phase==='opening'
   if(k==='nightPhoto02')return stage.dataset.moon==='photo'
   return true
 }
 function stop(){
   if(sound.clip.startsWith('night'))sound.silence()
   key='';box.hidden=true;box.dataset.line=''
   if(layer){layer=null;stage.append(box)}
 }
 function place(){
   const modal=document.getElementById('nightPage')
   // A modal is in the browser's top layer. Give its own subtitle lane
   // to the scoop scene, then return the strip to the walk when it closes.
   const to=modal.open&&modal.dataset.tab==='scoop'?modal:stage.dataset.moon==='photo'?document.getElementById('viewBox'):null
   if(to!==layer||!box.isConnected){
     layer=to
     ;(layer||stage).append(box)
   }
 }
 function tick(){
   const t=performance.now()
   if(!allowed()||!(stage.dataset.moon||env.inAir())){
     if(key)stop()
     q.clear();return false
   }
   if(key&&!relevant(key)&&(key.startsWith('nightGuide')||key.startsWith('nightAct')||stage.dataset.moon==='photo'))stop()
   if(key){
     place()
     if((spoken&&sound.clip===key&&t<until+6500)||t<until)return true
     stop();quiet=t+360
   }
   if(t<quiet)return true
   if(sound.clip&&!sound.clip.startsWith('talk'))return false
   key=q.take(t,relevant)
   if(!key)return false
   if(sound.clip.startsWith('talk'))sound.silence()
   const [zh,ja]=lines[key]
   spoken=mode()==='voice'&&!!sound.context
   until=t+Math.max(2900,Math.min(5400,1400+zh.length*107))
   box.dataset.line=key
   box.querySelector('b').textContent=zh
   box.querySelector('span').textContent=ja
   place();box.hidden=false
   if(spoken)sound.speak(key,1,false,true)
   return true
 }
 env.night=k=>{
   if(!allowed()||!k?.startsWith('night')||!Object.hasOwn(lines,k))return
   if(mode()==='voice')sound.unlock()
   q.add(k,performance.now())
 }
 return {tick,clear(){q.clear();stop()}}
}
