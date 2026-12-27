import {foley} from './foley.js'
import {lantern} from './lantern.js'
import {postcards} from './postcards.js'
import {Stroll} from '../grounds.js'
import {FreeFlight} from '../air.js'
import {flight} from './flight.js'
import {companions} from './companions.js'
import {pond} from './pond.js'
import {targets} from './targets.js'
import {sweets} from './sweets.js'
import {parade} from './parade.js'
import {weather} from './weather.js'
import {rooftopTrip} from './rooftopTrip.js'
import {finale} from './finale.js'
import {opening} from './opening.js'
import {clamp,smooth} from '../sim.js'
import {duration} from './timeline.js'

const guestKey={'安娜':'anna','大肥鱼':'ds','蓝精灵':'pixie','绯灯祈':'hiakari-inori'}
export const shots=[...opening,...flight,...companions,...pond,...targets,...sweets,...parade,...weather,...rooftopTrip,...finale]

// Each cut has a new starting position. Seeking only replays input inside
// that cut, without rendering intermediate frames or seeking a saved game.
export function direct(sky,sound,screen){
 const {decor,town,wardrobe}=sky
 const album=screen.album=postcards(screen),light=lantern(),fx=foley(sound)
 const w=new Stroll(sky),pilot=new FreeFlight(town.paths)
 let current=null,local=0,cursor=0,scene=null
 const fresh=async (shot,jump)=>{
   const previous=jump?null:scene?.result
   await scene?.release?.()
   screen.moment.removeAttribute('style')
   current=shot
   local=cursor=0
   const air=!!shot.air
   if(decor.companion.actor)decor.follow(w,null)
   town.setSights(null)
   const spot=w.list.find(s=>s.id===shot.site)
   const p=shot.p||spot?.p||[0,-16,5]
   const yaw=shot.yaw??spot?.yaw??0
   if(wardrobe.id!==(shot.form||'white'))await wardrobe.change(shot.form||'white')
   wardrobe.hold(shot.grip||'free',true)
   sky.setWeather(shot.weather||'clear')
   sky.setSeason(shot.season||'sakura',true)
   w.time=pilot.time=shot.at
   w.place(p,yaw)
   if(air)pilot.place(p,yaw)
   else decor.locate(w,true)
   scene={sky,sound,screen,w,pilot,spot,shot,air,previous,t:0,u:0,absolute:shot.at}
   await shot.enter?.(scene)
 }
 function cue(item,quiet){
   if(typeof item==='function'){item(scene,quiet);return}
   if(item.startsWith('@')){
     const spot=w.list.find(s=>s.id===item.slice(1))
     w.interact(spot)
     if(!quiet)sound.play(spot.sound)
   }else if(scene.air){
     if(item==='sit')pilot.rest()
     else if(pilot.use(item)&&!quiet)sound.play('launch')
   }else w.gesture(item)
 }
 function step(dt,quiet){
   const {shot}=scene
   if(quiet)town.street.time=(shot.street??91.5)+scene.absolute
   while(cursor<shot.cues?.length&&shot.cues[cursor][0]<=local+.00001)cue(shot.cues[cursor++][1],quiet)
   const input=shot.input?.(scene)??shot
   if(scene.air){
     pilot.tick(dt,{...input,daily:wardrobe.id==='daily'})
     if(pilot.arrived){
       const {p,yaw,roof}=pilot.arrived
       w.place(p,yaw,roof)
       w.land()
       pilot.arrived=null;scene.air=false
       decor.locate(w,true)
     }
   }else{
     w.tick(dt,input)
     decor.step(w,dt)
   }
   local+=dt;scene.t=local
   scene.absolute=shot.at+local
   shot.step?.(scene,dt,quiet)
 }
 async function render(at,jump=false){
   const i=shots.findLastIndex(s=>s.at<=at),shot=shots[i],t=at-shot.at
   const span=(shots[i+1]?.at??(Math.floor(shot.at/60)+1)*60)-shot.at
   const reset=current!==shot||jump||t<local-1e-5
   if(reset)await fresh(shot,jump)
   scene.jumped=jump;scene.target=t
   const delta=Math.max(0,t-local)
   // Walk and fly use their usual 60 Hz integration. Split director input
   // and companion steering as well when jumping or drawing a slow frame.
   while(local<t-1e-6)step(Math.min(t-local,1/30),jump)
   scene.u=clamp(t/span,0,1)
   scene.ratio=innerWidth/innerHeight
   const f=scene.f=scene.air?pilot.frame(wardrobe.grip,scene.ratio):w.frame(scene.ratio)
   if(f.walk){f.walk.path=null;f.walk.spots=[];f.walk.figures=decor.figures}
   const dt=Math.min(.12,delta)
   // The street advances by dt below. Anchor it to the programme clock
   // so a dropped frame cannot move a passer-by in front of a later shot.
   town.street.time=(shot.street??91.5)+at-dt
   town.setSights({weather:shot.weather||'clear',season:shot.season||'sakura',form:wardrobe.id,air:scene.air,p:scene.air?pilot.p:w.p})
   sky.advance(dt);town.advance(dt);sky.water.advance(dt)
   shot.before?.(scene,dt)
   f.cam=shot.camera?.(scene)??f.cam
   light(scene)
   f.stageCast=true
   fx(at,jump)
   if(sound.speaker)f.guestVoice={key:guestKey[sound.speaker],open:sound.voiced}
   sky.render(f,at)
   album.print(at,jump)
   shot.after?.(scene,dt)
   const tag=shot.label?shot.label(scene):shot.landmark
   screen.detail.hidden=!tag||(!shot.label&&(t<.4||t>Math.min(span-.4,5.3)))
   if(tag&&screen.detail.textContent!==tag)screen.detail.textContent=tag
   const fadeIn=shot.at===0?1.24:shot.at%60===0?.48:0
   const fadeOut=shots[i+1]?.at%60===0?.42:0
   screen.veil.style.opacity=String(1-Math.min(fadeIn?smooth(t/fadeIn):1,fadeOut?smooth((span-t)/fadeOut):1))
   return reset
 }
 return render
}
