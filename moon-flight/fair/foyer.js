import lines from '../lines.js'
import {choose,pool} from './greetings.js'
import {score} from './score.js'
import {starlight} from './starlight.js'

const motionKey='moon.title.motion.v1',recentKey='moon.title.recent.v1'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function history(){
 try{
   const raw=JSON.parse(sessionStorage.getItem(recentKey))
   if(Array.isArray(raw))return raw.filter(k=>Object.hasOwn(lines,k)).slice(0,3)
 }catch{}
 return []
}

// VP9 alpha contains the real rig on a transparent stage. The spare corner
// carries an open-mouth crop rendered at the same head angle, never displayed
// on its own. A browser with opaque VP9 keeps the clean WebP portrait.
function performer(still,canvas){
 const pen=canvas.getContext('2d')
 const w=canvas.width,h=canvas.height
 // Sample alpha without forcing the large animated canvas into CPU mode.
 const probe=document.createElement('canvas')
 probe.width=probe.height=1
 const pixel=probe.getContext('2d',{willReadFrequently:true})
 let movie,skin,failed=false,checked=false,playing=false,last=-1,lastLip=0
 function run(enabled){
   playing=enabled
   if(!enabled){
     movie?.pause()
     if(lastLip)paint(0)
     return
   }
   if(!skin||!pen||failed)return
   if(!movie){
     movie=document.createElement('video')
     movie.muted=true;movie.loop=true;movie.playsInline=true
     if(!movie.canPlayType('video/webm;codecs="vp9"'))return
     movie.src='fair/views/hello-'+skin+'.webm'
     movie.addEventListener('error',fallback)
   }
   const current=movie
   if(movie.src)movie.play().catch(()=>{if(movie===current&&playing)fallback()})
 }
 function fallback(){
   failed=true
   movie?.pause()
   canvas.hidden=true
   still.hidden=false
 }
 function dress(id){
   if(skin===id)return
   if(movie){
     movie.removeEventListener('error',fallback)
     movie.pause();movie.removeAttribute('src');movie.load()
     movie=null
   }
   skin=id;failed=false;last=-1;checked=false;lastLip=0
   still.src='fair/views/hello-'+id+'.webp'
   still.hidden=false;canvas.hidden=true
   run(playing)
 }
 function paint(lip){
   if(failed||!movie||movie.readyState<2||!movie.videoWidth||movie.paused&&checked&&!lastLip)return
   if(last===movie.currentTime&&lip===lastLip)return
   if(!checked){
     pixel.clearRect(0,0,1,1)
     pixel.drawImage(movie,w-3,3,1,1,0,0,1,1)
     if(pixel.getImageData(0,0,1,1).data[3]>4){fallback();return}
     checked=true
     canvas.hidden=false;still.hidden=true
   }
   pen.clearRect(0,0,w,h)
   pen.drawImage(movie,0,0,w,h)
   last=movie.currentTime
   lastLip=lip
   pen.clearRect(0,0,220,100)
   if(lip>.015){
     // Keep the closed and open outlines from lingering over each other.
     pen.globalAlpha=lip*lip*(3-2*lip)
     pen.drawImage(movie,6,6,204,84,414,270,204,84)
     pen.globalAlpha=1
   }
 }
 return {dress,run,paint}
}

export function foyer($,symbol,refreshHint){
 const motion=$('motion'),caption=$('hello'),player=$('ruruka')
 const sound=score($('sound'),symbol,caption)
 const stage=performer($('still'),$('portrait'))
 const lights=starlight($('lanterns'),$('drift'))
 const recent=history(),state={}
 let preference=null,frame=0,t=0,previous=0,leaving=false,running=false
 let called=false,lastFire=-Infinity
 try{preference=localStorage.getItem(motionKey)}catch{}
 const moving=()=>preference?preference==='on':!reduced.matches
 const painting=()=>!document.hidden&&!leaving&&!document.querySelector('dialog[open]:not(#skyMenu,#bulletin)')
 function greet(occasion){
   const key=choose(pool(state,occasion).filter(id=>lines[id]),recent)
   if(!key)return
   recent.unshift(key);recent.splice(3)
   try{sessionStorage.setItem(recentKey,JSON.stringify(recent))}catch{}
   caption.dataset.line=key
   caption.querySelector('b').textContent=lines[key][0]
   caption.querySelector('small').textContent=lines[key][1]
   sound.speak(key)
 }
 function draw(now){
   frame=requestAnimationFrame(draw)
   if(now-previous<30)return
   if(previous)t+=Math.min(.08,(now-previous)*.001)
   previous=now
   lights.draw(t)
   stage.paint(sound.lip())
 }
 function sync(){
   const on=moving()
   motion.title=on?'暂停动态场景':'播放动态场景'
   motion.setAttribute('aria-label',motion.title)
   motion.setAttribute('aria-pressed',String(on))
   motion.querySelector('i').innerHTML=symbol(on?'pause':'play')
   const awake=painting()
   const live=on&&awake
   sound.pause(document.hidden||leaving||$('hallAlbum').open)
   if(!awake)sound.hush()
   document.body.classList.toggle('resting',!live)
   if(running===live)return
   running=live
   stage.run(live)
   previous=0
   if(frame)cancelAnimationFrame(frame)
   frame=live?requestAnimationFrame(draw):0
 }
 function resize(){
   lights.resize()
   lights.draw(t)
 }
 motion.addEventListener('click',()=>{
   preference=moving()?'off':'on'
   try{localStorage.setItem(motionKey,preference)}catch{}
   sync()
   refreshHint()
 })
 player.addEventListener('click',()=>{
   if(called||sound.active||sound.muted)greet('talk')
   called=true
   sound.unlock()
 })
 // Album playback stays independent. Navigation never waits for a sound.
 document.querySelector('main').addEventListener('click',e=>{
   if(e.target.closest('a,button')){
     if(e.target.closest('#games,#shows,#tonight,#skySwitch,#closet,#journal'))sound.unlock()
     return
   }
   if(moving()&&e.clientY<innerHeight*.6){
     lights.burst(e.clientX,e.clientY,t)
     if(t-lastFire>4){lastFire=t;greet('fireworks')}
   }
   sound.unlock()
 })
 window.addEventListener('resize',resize)
 document.addEventListener('visibilitychange',sync)
 window.addEventListener('pagehide',()=>{leaving=true;sync()})
 window.addEventListener('pageshow',()=>{leaving=false;sync()})
 reduced.addEventListener('change',()=>{sync();refreshHint()})
 const observer=new MutationObserver(sync)
 for(const dialog of document.querySelectorAll('dialog'))observer.observe(dialog,{attributes:true,attributeFilter:['open']})
 resize()
 sync()
 return {
   get moving(){return moving()},
   greet(kind){greet(kind);if(kind!=='dress')sound.begin()},
   evening(sky,season){
     if(state.sky===sky&&state.season===season)return
     Object.assign(state,{sky,season})
     lights.evening(sky,season);lights.draw(t)
   },
   dress(id){state.skin=id;stage.dress(id)}
 }
}
