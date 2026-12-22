import {songs,bellKey} from './songbook.js'
import {meal,mealKey,trayHit,servePlate} from './tray.js'
import {flat} from '../sim.js'
import {seat} from '../teahouse.js'

const colors=[[.19,2.72,2.23],[3.3,.4,1.04],[3.4,1.96,.26]]
const thread=[.55,.25,.082],rim=[2.53,1.27,.26]
const interval=.275
let active=false,plate=null,bells=[],playing=null,caption,cursor=0,frame=0
const silent=[.12,.043,.014]

// Only the night fair opts in. Ordinary walks, flight replays and old saves
// neither read nor create a second activity log.
export function prepareTable(){
 if(active)return
 active=true
 bells=songs();plate=meal().last
 caption=document.createElement('div')
 caption.id='teaTune'
 caption.hidden=true
 caption.setAttribute('role','status')
 window.addEventListener('storage',e=>{
   if(e.key===null||e.key===mealKey)plate=meal().last
   if(e.key!==null&&e.key!==bellKey)return
   bells=songs();cursor=0;stopTune()
 })
 window.addEventListener('pagehide',stopTune)
 window.addEventListener('pageshow',e=>{if(e.persisted){bells=songs();plate=meal().last;cursor=0}})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTune()})
}
export function tableButtons(tea,btn){
 if(!allowed(tea)||tea.here!==tea.points.room)return ''
 return btn('table','互动游戏 · 一弹三响','smallGold')+btn('serve','互动游戏 · 留一口给你')+
     (bells.length?btn('listen','听窗边风铃'):'')
}
export function stopTune(){
 playing?.cancel()
 playing=null
 if(caption)caption.hidden=true
 cancelAnimationFrame(frame)
 frame=0
}
function anchor(city,id){
 const k=Number(id)-1
 return [82.29-.53*k,12.77,city.height(...seat)+2.97+.14*Math.cos(k*3.14)]
}
function peak(o){return [o[0],o[1],o[2]-.31]}
function allowed(tea){
 return active&&tea.open&&!tea.editing&&!tea.w.destination&&flat(tea.w.p,seat)<5.1
}
export function touchBell(tea,project,x,y,z){
 if(!allowed(tea))return false
 if(trayHit(tea,plate,project,x,y,z))return true
 if(!bells.length)return false
 const {sky}=tea.env
 let chosen,distance=Infinity
 for(const b of bells){
   const o=peak(anchor(sky.city,b.id)),q=project(sky.view,o)
   if(!q||q.d<.32||q.d>z+.29)continue
   const radius=Math.max(21,Math.min(91,innerHeight*.19/(q.d*sky.view.invl[1])))
   const d=Math.hypot(x-q.x,(y-q.y)*.71)
   if(d>radius||d>=distance)continue
   distance=d;chosen=b
 }
 if(!chosen)return false
 ring(tea,chosen)
 return true
}
function ring(tea,b){
 stopTune()
 const {env}=tea
 tea.homeward.cancelMusic()
 if(!env.sound.enabled)return env.say('打开声音，再轻触这只风铃。',2200)
 const result=env.sound.melody(b.notes,interval)
 if(!result)return env.say('暂时听不到风铃，请再轻触一次。',2200)
 playing={id:b.id,...result}
 env.say()
 if(!caption.isConnected)document.getElementById('walkHud').append(caption)
 caption.replaceChildren()
 const title=document.createElement('strong')
 title.textContent=b.title+'　'+b.strokes+' 杆'
 caption.append(title)
 const notes=b.notes.map((n,i)=>{
   const bead=document.createElement('i')
   bead.style.setProperty('--pitch',((n-71)*.65)+'px')
   bead.setAttribute('aria-hidden','true')
   caption.append(bead)
   return bead
 })
 caption.hidden=false
 let step=-1
 function listen(){
   const t=playing?.elapsed()??-1
   if(t<-.06||caption.parentElement.hidden||!allowed(tea))return stopTune()
   const i=Math.min(notes.length-1,Math.floor(t/interval))
   if(i!==step){
     notes[i]?.classList.add('struck')
     notes[step]?.classList.remove('struck')
     caption.dataset.note=i+1
     step=i
   }
   frame=requestAnimationFrame(listen)
 }
 listen()
}
export function atTable(tea,key){
 if(!allowed(tea)||tea.words.hidden||tea.speaker!==tea.host||tea.here!==tea.points.room)return
 if(key==='listen'){
   if(bells.length){
     ring(tea,bells.at(-1-cursor))
     cursor=(cursor+1)%bells.length
   }
   return
 }
 if(key!=='table'&&key!=='serve')return
 tea.dismiss()
 window.dispatchEvent(new CustomEvent('moon:visit',{detail:{mode:key==='serve'?'treats':'chimes',site:'tea'}}))
}
export function teaScene(draw){
 const {walk,city,t,chime,glow,line,ring:loop,flush}=draw
 if(active)servePlate(plate,draw)
 if(!active||!walk.flowers||walk.audition||!bells.length||flat(walk.p,seat)>21)return
 const rail=city.height(...seat)+3.21
 line([81,12.77,rail],[82.63,12.77,rail],.018,thread)
 const light=[]
 for(const b of bells){
   const o=anchor(city,b.id),h=peak(o),base=[o[0],o[1],rail]
   const age=b.id===playing?.id?playing.elapsed():-1
   const pulse=age>=0&&age/interval<b.notes.length?Math.exp(-8*(age%interval)):0
   const a=.48*Math.sin(.92*t+2*b.id)+pulse*.87
   const c=colors[Number(b.id)-1]
   line(base,o,.009,rim)
   chime(o,a,c)
   // A dark return on the lip and a pair of gold hoops separate the
   // transparent glass from the bright cherry canopy, even at dawn.
   const [x,y,z]=h
   loop([x,y,z+.044],[.213,0,0],[0,.213,0],.012,silent,.87,28)
   loop([x,y,z+.067],[.207,0,0],[0,.207,0],.007,rim,.96,28)
   loop([x,y,z+.131],[.153,0,0],[0,.153,0],.007,c,.92,24)
   loop([x,y,z+.249],[.043,0,0],[0,0,.056],.011,rim,1,16)
   line([x,y,z+.029],[x,y,z-.114],.008,rim)
   loop([x,y,z-.124],[.029,0,0],[0,0,.029],.017,rim,.96,12)
   light.push([h,c,pulse])
 }
 flush(1)
 for(const [h,c,pulse] of light)glow(h,.32+.25*pulse,c,.3+.66*pulse)
 flush(2)
}
