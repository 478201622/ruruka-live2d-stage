// The city owns the camera, movement, save and clocks. Performances are
// temporary visitors in that scene. No second Harbor or input loop.
import {add,angle,clamp,dist,flat,wrap,smooth} from '../sim.js'
import {groundPivot} from '../gait.js'
import {figureSheet} from '../scene-assets.js'
import {venues} from './venues.js'
import * as draw from './show.js'
import {Concert,shows,stageAt,ambientClock,response} from './program.js'
import {Processions} from './processions.js'
import {FestivalWalk} from './walk-events.js'
import {setOutStalls} from './lanes.js'
import {tideScene} from './tide-scene.js'
import {canJoin,clearSight,hitPose,stageTap} from './sight.js'
import {heardTeam} from './procession-view.js'
import {hitProcession,passingTeam} from './procession-scene.js'
import {callKoi,traceKoi} from './koi-visit.js'
import {pondScene} from './pond-scene.js'
import {rangeScene} from './range-scene.js'
import {marketScene} from './market-scene.js'
import {sightScene} from './sight-scene.js'
import {perform,shortcut,pickFeature} from './touch.js'
import {arpeggio,followUp} from './gestures.js'
import {gladeGesture,lanternAnswer} from './fireflies.js'
import {guideTap} from './procession-afterglow.js'
import {createMusic} from './music.js'

const up=[0,0,1]
const airborne={aboard:true}
const flightReach=5.2
const gap=(p,s)=>Math.abs(p[2]-s.p[2])
const opening=91.5 // the band pauses at the torii, beside the starting path
export const titleOf=s=>s.act||s.name
export const verbOf=s=>s.verb||response[s.id]
export function canReach(city,p,s,maxHeight){
  if(s.kind==='procession')return s.members.some(a=>flat(p,a.p)<10.5&&gap(p,a)<5.2&&clearSight(city,add(p,up,1.42),add(a.p,up,1.24)))
  if(s.kind==='rays')return gap(p,s)<5.2&&flat(p,s.p)<13.5
  if(s.group==='trio')return gap(p,s)<3.4&&flat(p,s.p)<7.8&&clearSight(city,add(p,up,1.4),add(s.p,up,.67))
  if(s.act)return flat(p,s.p)<12.8&&canJoin(city,p,s,maxHeight)
  if(dist(p,s.p)>6.2||gap(p,s)>4.75)return false
  return clearSight(city,add(p,up,1.43),add(s.p,up,s.rail?.81:Math.min(1.48,s.height*.74)))
}
// The preview has its own performance clocks. Keep the same venue IDs,
// camera and renderer. No visitor input, footstep, rewards or save writes.
const later=items=>items.map(item=>({...item}))
function previewStage(street,reel){
 const copy=Object.create(street)
 const crowds=copy.parades=new Processions(street.city,street.spots)
 crowds.replies=new Map(street.parades.replies)
 crowds.trios.calls=new Map(street.parades.trios.calls)
 crowds.trail=street.parades.trail // pose() only, never step()
 copy.visits=new Map([...street.visits].map(([s,v])=>[s,{...v}]))
 copy.greetings=new Map([...street.greetings].map(([id,v])=>[id,{...v}]))
 copy.cues=later(street.cues)
 copy.callers=later(street.callers)
 copy.people=[]
 const floor=street.pavement
 copy.pavement=Object.assign(Object.create(floor),{
   recent:new Map([...floor.recent].map(([s,v])=>[s,{notes:later(v.notes),encore:v.encore&&{...v.encore}}])),
   song:floor.song&&{...floor.song}
 })
 const play=Object.assign(Object.create(reel),{
   cues:later(reel.cues),touches:later(reel.touches),encore:reel.encore&&{...reel.encore}
 })
 let last=0
 return {street:copy,reel:play,seek(drift){
   // One time sample may be drawn in the finder, reflections and many
   // exposure passes. Only advance once for the sample.
   if(drift<=last)return
   play.tick(drift-last)
   copy.tick(drift-last,null)
   last=drift
 }}
}

import {reserveSetpieceSeats} from '../scene/setpiece-clearance.js'
import {setpieceSights} from '../scene/setpieces.js'
import {vignetteSites} from './vignette-sites.js'
import {reserveFriendTable} from './friend-marks-paths.js'

export function townShows(bay,city,sound){
 const hall=venues(bay,city,draw,figureSheet)
 const street=new FestivalWalk(city),bands=street.parades,music=createMusic(sound)
 // Only the walker and landing planner need to avoid the occupied floor.
 // The original terrain, camera, editor and flight routes keep their grid.
 const paths=Object.create(city)
 paths.g=city.g.slice()
 const pond=pondScene(city,street)
 const range=rangeScene(city,street)
 const market=marketScene(city,street)
 setOutStalls(paths,street.spots,pond.sites,range.site,market.sites)
 const tide=tideScene(paths,bay)
 const nature=sightScene(paths)
 const encounters=vignetteSites(paths)
 let vignettes=[],fishingClue=null
 const reel=new Concert(shows[0])
 street.time=reel.time=opening
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
 let frame=null,view=null,near=null,queued=0,muted=true,preferred=null
 const pan=p=>view?clamp(((p[0]-view.eye[0])*view.R[0]+(p[1]-view.eye[1])*view.R[1])*.19,-.87,.87):0
 function tone(kind,index,s,level=1){
   if(!frame||!sound.enabled||dist(frame.walk.p,s.p)>(s.water?20:13))return
   music.touch(kind,index,s.floor?(index-3)*.153:pan(s.p),level)
 }
 function hush(){
   queued=0
   if(!muted){music.quiet();sound.stage(0);muted=true}
 }
 let preview=null
 function score(play=reel,t=street.time){
   const s=play.stage
   return draw.scoreFrame(s,play.running||play.touches.length?play.read():ambientClock(s,t,shows.indexOf(s)),true)
 }
 function listen(){
   if(!sound.enabled||!sound.context||document.hidden||!frame||frame.photo)return hush()
   muted=false
   music.unlock()
   const {walk:{p},stage,clock}=frame
   let level=smooth((21-dist(p,stage.p))/15)*smooth((8-gap(p,stage))/4)
   const passing=heardTeam(city,bands.teams,p,view)
   if(passing){
     passing.gain*=1-.86*level
     level*=1-.9*passing.gain
   }
   sound.stage(Math.round(16*Math.max(level*Number(clock.playing),passing?.gain||0))/16)
   music.sync(stage.id,clock,sound.speaking?.24:.62,level)
   music.march(passing)
 }
 let maxHeight
 const reachable=(p,s)=>canReach(city,p,s,maxHeight)
 const accessible=(s,p)=>reachable(p,s)
 function closest(w){
   const {p,viewYaw}=w
   let chosen=null,best=Infinity
   const consider=(s,bonus=0)=>{
     if(!s||!accessible(s,p))return
     const target=s.kind==='procession'?s.members.reduce((a,b)=>flat(a.p,p)<flat(b.p,p)?a:b):s
     const d=flat(target.p,p),turn=Math.abs(wrap(angle(p,target.p)-viewYaw))
     // A visible performance beats a stall immediately behind the camera.
     // Keep a small margin when a moving troupe passes a second invitation.
     const cost=d*.72+Math.min(6,turn*.047)-bonus-(s.id&&s.id===near?.id&&s.kind===near.kind?1:0)
     if(cost<best){chosen=s;best=cost}
   }
   for(const s of shows)if(flat(s.p,p)<12.8)consider(s,s.large?5:2)
   for(const s of street.spots)if(flat(s.p,p)<6.2)consider(s)
   for(const m of bands.teams)if(flat(m.p,p)<17)consider(m,2.2)
   consider(bands.trios.near(p),.4)
   consider(bands.lagoon.near(p),3)
   if(!chosen)consider(street.companion(w))
   if(preferred){
     const {item}=preferred
     const match=item.kind==='procession'?bands.teams.find(m=>m.id===item.id):item
     if(match&&accessible(match,p)&&street.time<preferred.until)return match
     preferred=null
   }
   return chosen
 }
 function select(s){
   if(s&&reel.stage!==s)reel.select(s)
 }
 function stepSound(e){
   if(sound.enabled)music.chime(e,e.finale?.68:.36,pan(e.p))
 }
 function prepare(f,light){
   const drift=f.photo?.drift||0
   if(!drift)preview=null
   const dt=f.photo||f.loop?0:queued
   queued=0
   if(!(f.walk||f.free)||f.walk?.audition){
     reserveSetpieceSeats(bay.life,null)
     frame=near=null
     hush()
     return
   }
   maxHeight=f.free?flightReach:undefined
   const w={...f.walk,p:f.walk?.p||add(f.route?.after?.p||f.hero.p,up,-groundPivot),
     ...f.walk?.gait,viewYaw:f.cam.yaw,yaw:f.hero.yaw,phase:f.walk?.gait?.phase,actor:f.walk?null:airborne}
   reserveFriendTable(paths,f.friendMarks,f.walk?.p)
   if(dt){
     reel.tick(dt)
     street.tick(dt,tone,w)
     followUp(reel,music)
     if(f.walk){
       street.pavement.step(w.p,tone)
       bands.trail.step(bands.teams,w.p,street.time,stepSound,!!street.pavement.last)
     }
   }
   if(drift)(preview??=previewStage(street,reel)).seek(drift)
   const streetView=preview?.street||street,procession=streetView.parades
   if(!dt)procession.update(streetView.time,w,calm)
   procession.passing=passingTeam(city,procession.teams,w.p)
   if(!f.photo&&!f.loop){
     near=closest(w)
     select(near?.act?near:stageAt(w.p,20.9))
   }
   // Reuse the existing portrait sightlines for the few seconds in
   // which a street guest performs. Other parade members keep walking.
   const companion=f.travellers?.find(i=>w.streetPortrait?i.body3D===w.streetPortrait:
     preferred?.item.id===i.street.spot&&preferred.until>street.time)
   if(companion&&!w.speakerFoot)w.speakerFoot=[companion.x,companion.y,companion.z]
   frame={maxHeight,reachable,vignettes,travellers:f.travellers,streetMarks:f.streetMarks,friendMarks:f.friendMarks,friendGL:bay.g,wallDish:f.wallDish,wallSand:f.wallSand,cam:f.cam,hero:f.hero,walk:w,street:streetView,pond:pond.sample(streetView.time),watch:null,inTown:true,hideVisitor:!f.walk,
     range:range.sample(streetView.time),market:market.sample(streetView.time),tide:tide.sample(streetView.time,dt,w,calm),
     sights:nature.sample(streetView.time,dt,w,calm),
     clean:!!f.photo,photo:f.photo,stage:reel.stage,clock:score(preview?.reel,streetView.time),light,calm}
   frame.loop=f.loop
   frame.teahouse=f.teahouse
   frame.angling=f.angling
   frame.shoal=f.shoal
   if(f.angling)frame.sights=frame.sights.filter(s=>s.id!=='shadow_star_butterflies')
   frame.pond.knock=f.knock
   reserveSetpieceSeats(bay.life,f.adventure)
   if(f.adventure){
     frame.adventure=f.adventure
     const extra=frame.rare=setpieceSights(f.adventure)||[]
     if(extra.length)frame.sights=frame.sights.filter(s=>!extra.some(a=>a.id===s.id))
   }
   if(f.walk)frame.guide=procession.trail.pose(procession.teams,streetView.time,calm)
   hall.update(frame,streetView.time)
   if(dt&&sound.enabled&&!f.photo){
     const quiet=calm||near?.act!=null
     bands.relay.listen(dt,w.p,(s,gain)=>music.chime(s,gain,pan(s.p)),street.people)
     bands.trios.listen(w.p,dt,tone,quiet)
     bands.lagoon.listen(w.p,dt,tone,quiet)
     if(!quiet&&!bands.passing)street.hearRehearsal(w.p,dt,tone)
   }
   if(!f.loop)listen()
 }
 function paint(v){
   if(!frame)return
   if(!v.mirror)view=v
   hall.paint(v,frame,frame.loop?.time??frame.street.time)
 }
 function prefer(item){
   preferred={item,until:street.time+6}
 }
 function join(target,hit={}){
   const s=target===undefined?near:target
   if(!frame||frame.photo||!s||!accessible(s,frame.walk.p))return false
   sound.unlock()
   if(s.act){
     select(s)
     // Join the beat currently being heard, including after landing mid-song.
     if(!reel.running){
       const c=ambientClock(s,street.time,shows.indexOf(s))
       reel.start()
       if(c.playing)reel.age=c.age
     }
     frame.stage=s;frame.clock=score()
     listen()
     const feature=hit.feature||shortcut(s,reel.serial)
     if(feature.kind==='wish'&&!feature.dir)feature.dir=view.R.slice(0,2)
     perform(reel,feature,music)
     // A spray or tool can also trigger a stage. Only the direct V
     // interaction and a deliberate tap should recall a released fish.
     if(s.id==='caravan'&&(target===undefined||hit.feature))pond.meet(frame)
   }else{
     listen()
     if(s.kind==='procession'){
       const q=bands.answer(s.id,hit.side??(bands.replies.get(s.id)?.side===1?-1:1))
       music.reply(s,q.combo,q.side,pan(s.p))
     }else if(s.group==='trio'||s.kind==='rays'){
       const index=hit.index??s.members.reduce((a,b)=>flat(a.p,frame.walk.p)<flat(b.p,frame.walk.p)?a:b).index
       const water=s.kind==='rays'
       const call=water?bands.lagoon.call(s,index):bands.trios.call(s,index,frame.walk.p)
       tone(call.combo?'magic':water?'bubble':s.kind==='fox'?'paper':s.kind==='tanuki'?'drumTap':'cat',index,s.members[index],.71)
     }else if(s.visitor)street.greet(s.visitor,tone,hit.point)
     else if(s.floor&&hit.index!=null)street.pavement.press(s,hit.index,tone)
     else{
       street.fire(s,tone)
       if(s.id==='snow1'||s.id==='pinwheel1')fishingClue?.(s.kind)
       street.watch=null // never take the camera away from the visitor
     }
   }
   if(s.act||s.kind==='procession'||street.spots.includes(s))prefer(s)
   return true
 }
 function instrument(x,y){
   if(!frame||!view||frame.photo||!near)return
   const u=x/innerWidth,v=y/innerHeight,p=frame.walk.p
   if(near.floor){
     const pad=street.pavement.hit(view,p,u,v,maxHeight)
     if(pad&&accessible(pad.spot,p))return pad
   }
   if(near.kind==='glade')return gladeGesture(view,near,u,v,true)
   if(near!==frame.stage||!['bells','fountain','koto','skywrite'].includes(near.id))return
   const q=pickFeature(view,near,frame.clock,x,y)
   if(!q)return
   if(q.kind==='stamp'){
     if(u<.06||u>.94||v<.06||v>.94)return
     return {...q,kind:'ink',spot:near}
   }
   if(q.kind==='jet'||q.kind==='tone'||q.kind==='string'&&q.y!=null)return {...q,spot:near}
 }
 function playStroke(previous,b){
   const {spot,...key}=b
   if(!frame||frame.photo||!accessible(spot,frame.walk.p))return false
   if(key.kind==='mote'){
     if(!street.visits.get(spot)||!street.read(spot).active)join(spot)
     return lanternAnswer(street,{...b,first:!previous},tone,near)
   }
   if(key.kind==='ink')return join(spot,{feature:{...key,first:!previous}})
   let played=false
   for(const feature of arpeggio(previous,key)){
     if(join(spot,key.kind==='pad'?feature:{feature}))played=true
   }
   return played
 }
 function tap(x,y){
   if(!frame||!view||frame.photo)return false
   const {walk,stage,clock}=frame,p=walk.p,u=x/innerWidth,v=y/innerHeight
   const pad=street.pavement.hit(view,p,u,v,maxHeight)
   if(pad&&join(pad.spot,pad))return pad.spot
   const staff=street.hit(view,p,x,y,frame)
   const groups=bands.teams.concat(bands.trios.teams,bands.lagoon.teams)
   const pass=hitProcession(city,groups,p,view,u,v,calm,maxHeight)
   const depth=staff?dist(view.eye,add(staff.p,up,1))-.05:Infinity
   if(frame.guide&&guideTap(city,view,frame.guide,u,v,Math.min(pass?.distance??Infinity,depth))){
     sound.unlock()
     bands.trail.turn(frame.guide,street.time,stepSound,'shoulder')
     return {name:'折纸小伙伴',verb:'回身'}
   }
   if(staff&&(!pass||pass.distance>=depth||staff.visitor&&street.repeatingWave(staff.visitor,x,y))&&join(staff,{point:[x,y]}))return staff
   const fish=traceKoi(view,frame.passing,city,u,v)
   if(fish&&!pass){
     callKoi(street,fish,walk,tone)
     pond.meet(frame,fish)
     return {name:'锦鲤灯',verb:'唤鱼灯'}
   }
   const pose=hitPose(frame,view,city,x,y,pass?.distance)
   const target=pose||shows.find(s=>!frame.poses?.has(s)&&stageTap(view,city,p,s,x,y,pass?.distance,maxHeight))
   if(target&&join(target,{feature:pickFeature(view,target,target===stage?clock:ambientClock(target,street.time,shows.indexOf(target)),x,y)}))return target
   if(pass&&join(pass.team,pass))return pass.team
   // Only localised hit regions are eligible on the open street. In
   // particular a tap on empty sky or pavement must still steer the player.
   if(near?.act&&near===stage&&['fountain','bells','koto','skywrite','drum','orrery'].includes(near.id)){
     const feature=pickFeature(view,stage,clock,x,y)
     if(feature&&join(near,{feature}))return near
   }
   return false
 }
 function dispose(){
   hush()
   hall.dispose();music.dispose()
 }
 return {prepare,paint,paths,street,reel,tide,join,tap,instrument,playStroke,hush,prefer,dispose,
   tapWater:p=>!!frame&&!frame.photo&&street.water(p,tone),
   vignetteSites:encounters,setVignette(list){vignettes=list||[]},
   setPond:pond.setPond,onPondCall:pond.onPondCall,onFishingClue(fn){fishingClue=fn},
   setRange:range.setRange,rangePulse:range.rangePulse,
   setMarket:market.setMarket,marketPulse:market.marketPulse,
   setSights:nature.setSights,sightings(){
     const list=nature.sightings(),extra=frame?.rare
     return extra?.length?list.filter(s=>!extra.some(a=>a.id===s.id)).concat(extra):list
   },sightPulse:nature.sightPulse,
   pondPulse:(kind,fish,bubbles)=>pond.pulse(kind,frame,fish,null,bubbles),
   get pondFeeding(){return !!frame?.pond?.feed},
   advance(dt){queued=dt},
   get current(){return near},get attention(){return preferred},get active(){return !!frame&&!frame.photo}}
}
