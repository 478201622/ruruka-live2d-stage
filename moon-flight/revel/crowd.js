import {angle,clamp,flat,rad,smooth,wrap} from '../sim.js'
import {ambientClock,shows} from './program.js'
import {walkers,routePose,spectators} from './crowd-paths.js'
import {festivalWalkers} from './procession-neighbours.js'
import {ovation} from './procession-chorus.js'
import {localGuests} from './procession-curb.js'
import {drawSparks} from './procession-sparks.js'
import {drawGuest} from './crowd-people.js'
import {reactSky} from '../toys/sky-draw-fx.js'
import {streetEvents,streetReaction} from './street-audience.js'
import {obscuresVignette} from './vignette-sites.js'
import {drawGreeting} from './crowd-greetings.js'

// Avoid a stand locally, then merge back into the lane. Use the lane's fixed
// right axis in both directions, including during a turn beside the stand.
function pass(city,w,p,o,r) {
  const dx=p[0]-o[0],dy=p[1]-o[1],reach=r+1.15
  if(dx*dx+dy*dy>=reach*reach)return p
  const y=angle(w.points[0],w.points.at(-1))*rad,c=Math.cos(y),s=Math.sin(y)
  const lateral=c*dx-s*dy,along=Math.abs(dx*s+dy*c)
  if(Math.abs(lateral)>=r)return p
  // Ease across the lane if the player crosses it. Side-by-side friends
  // prefer their outer shoulders instead of converging on the same point.
  const side=-Math.sign(w.mate)||(w.seed%2?1:-1)
  const direction=clamp((lateral+side*.23)/.22,-1,1)
  const shift=(r-Math.abs(lateral))*smooth((reach-along)/1.26)
  const h=city.height(...p)
  if(Math.abs(h-o[2])>1.12)return p
  for(const k of [1,.7,.4]){
    const offset=direction*k*shift,q=[p[0]+offset*c,p[1]-offset*s]
    const z=city.height(...q)
    if(Math.abs(h-z)>=.22||!city.line(p,q)||!city.airFree(...q,z+.79)||!city.airFree(...q,z+1.52))continue
    if(w.prop==='shade'){
      let clear=true
      for(let i=0;i<8;i++)if(!city.airFree(q[0]+.59*Math.cos(i*.7854),q[1]+.59*Math.sin(i*.7854),z+1.87)){
        clear=false;break
      }
      if(!clear)continue
    }
    return q
  }
  return p
}

// Directory landings and the renderer must agree about the side on
// which a stroller goes around a lantern stall or a waiting neighbour.
export function walkPast(city,person,pos,stands,locals,hero,partner){
  for(const o of stands)pos=pass(city,person,pos,o.p,(o.radius||.54)+.32)
  for(const v of locals){
    if(Math.abs(pos[0]-v.p[0])<2.09)pos=pass(city,person,pos,v.ground,person.prop==='shade'?.84:.718)
  }
  if(partner)pos=pass(city,person,pos,partner,person.prop==='shade'?1.05:.83)
  if(hero)pos=pass(city,person,pos,hero,.71)
  return pos
}

function blocks(p,eye,target,width) {
  const dx=target[0]-eye[0],dy=target[1]-eye[1]
  const a=p[0]-eye[0],b=p[1]-eye[1],u=(dx*a+dy*b)/(dx*dx+dy*dy||1)
  if(u<=0||u>=1)return false
  const z=eye[2]+(target[2]+.85-eye[2])*u
  return z>=p[2]-.24&&z<p[2]+2.4&&(a-u*dx)**2+(b-u*dy)**2<width*width
}

function onScreen(view,p,wide) {
  const {F,R,U,eye,invl}=view,x=p[0]-eye[0],y=p[1]-eye[1],z=p[2]+.93-eye[2]
  const d=x*F[0]+y*F[1]+z*F[2]
  return d>-.66&&Math.abs(x*R[0]+y*R[1]+z*R[2])<d*invl[0]+(wide?1.03:.71)&&
    Math.abs(x*U[0]+y*U[1]+z*U[2])<d*invl[1]+1.15
}

function applaud(clock,seed) {
  const {beat=0,playing,energy=0,cues,encore,touches}=clock
  const tap=(Math.cos((beat-.11-.035*(seed%4))*Math.PI*(seed%3?2:1))*.5+.5)**2
  const lift=playing ? (.18+.42*energy)*(.28+.72*tap) : 0
  const swell=(effect,duration)=>{
    if(!effect)return 0
    const age=effect.age-(seed%5)*.044
    return smooth(age/.22)*smooth((duration-age)/.77)
  }
  const wave=Math.max(swell(encore,3.4),swell(cues?.at(-1),1.42),swell(touches?.at(-1),1.42))
  return Math.min(1,lift+.83*wave)
}

export function visibleVisitors(g,frame,t) {
  const {stage,clock,walk,calm,light}=frame
  if(!walk&&(stage.large||stage.id==='screen'))return []
  const {city,view}=g,{mirror}=view,eye=frame.cam.p,hero=walk?.p
  const friend=walk?.companionPortrait||walk?.companionFoot
  const range=mirror?18:light?23:32,crowd=[]
  const events=streetEvents(frame,range)
  const audience=walk&&frame.street?.parades?.audience
  const locals=audience&&!frame.watch?localGuests(city,frame.street.parades.teams,eye,range+2,frame.street.spots):[]
  for(const a of locals)a.ground=[...a.p,city.height(...a.p)]
  function place(person,pose) {
    const {id,seed,prop}=person,venue=person.stage,shade=prop==='shade'
    let pos=pose.p,yaw=pose.yaw
    if(flat(pos,eye)>range+1)return
    if(!venue&&!person.local)pos=walkPast(city,person,pos,frame.street?.spots||[],locals,hero,friend)
    const p=[...pos,city.height(...pos)+.012]
    const d=Math.hypot(p[0]-eye[0],p[1]-eye[1],p[2]+.94-eye[2])
    if(d>range||d<1.01||!onScreen(view,p,shade))return
    if(frame.follow&&(d<1.69||blocks(p,eye,frame.follow.p,.83+(shade?.47:0))))return
    if(person.local&&crowd.some(a=>flat(a.p,p)<(a.prop==='shade'?.8:.64)))return
    if(frame.watch&&blocks(p,eye,frame.watch.p,1.3+(shade?.52:0)))return
    // Keep both shoulders clear in the live view and in the souvenir.
    if(friend&&(blocks(p,eye,friend,.58+(shade?.4:0))||
      Math.abs(p[2]-friend[2])<1.32&&flat(p,friend)<(shade?.84:.69)))return
    if(obscuresVignette(p,eye,frame,shade))return
    if(blocks(p,eye,hero||stage.p,(hero?.61:1.42)+(shade?.4:0)))return
    const rangeToHero=hero&&Math.abs(p[2]-hero[2])<1.32 ? flat(p,hero) : Infinity
    if(rangeToHero<(shade?.7:.52))return
    const greeting=walk&&frame.street?.greetings?.get(id)
    const answer=greeting?smooth(greeting.age/.29)*smooth((2.6-greeting.age)/.88):0
    const greet=Math.max(answer,smooth((3.54-rangeToHero)/1.86)*(1-(pose.weight||0)*.91))
    const turn=greet?wrap(angle(p,hero)-yaw):0
    const attention=Math.max(answer,greet*smooth((155-Math.abs(turn))/42))
    const swivel=Math.max(0,answer*(1-(pose.amount||0)*.78))
    let look=clamp(turn*(.85-.64*swivel),-62,62)*attention
    yaw+=clamp(turn*(.15+.64*swivel),-19-101*swivel,19+101*swivel)*attention
    const hello=attention*(calm?.36:1)
    let cheer=0,gaze=0
    if(venue){
      const play=venue.id===stage.id&&(!walk||clock.playing)?clock:ambientClock(venue,t,shows.indexOf(venue))
      cheer=applaud(play,seed)*(1-hello*.75)*(calm?.24:1)
    }else if(pose.watching){
      const interest=(1-hello)*(calm?.31:1)
      look=clamp(look+pose.look*(1-attention),-62,62)
      gaze=pose.gaze*interest
      cheer=pose.cheer*interest
    }else if(events.length){
      const q=streetReaction(events,city,p,yaw,pose.amount||0,seed,attention,calm)
      if(q){
        yaw+=q.turn
        look=clamp(look+q.look,-62,62)
        gaze=q.gaze
        cheer=q.cheer
      }
    }
    const tier=mirror?(d<7?1:0):light?(d<4?2:d<10?1:0):(d<5?3:d<9?2:d<15?1:0)
    const line=frame.street?.parades
    const watching=(line?.relay?.called&&line.relay.senderTeam(id,p))||pose.watching
    const match=watching&&(line?.teams.find(m=>m.id===watching)||line?.trios?.teams.find(m=>m.id===watching))
    const interest=(pose.weight||0)*(1-hello)
    const relay=watching&&line?.relay?.active.length?line.relay.pose({id,p,yaw,watching}):null
    crowd.push({id,greeting,relay,local:!!person.local,marchBeat:match?.beat||0,marchStop:match?.stop||0,interest,
      applause:match?(match.group==='trio'?Math.max(match.stop*.63,match.combo?.86:0):ovation(match).weight)*interest:0,stage:venue,p,d,prop,seed,yaw,look,gaze,hello,cheer,tier,watching,
      amount:pose.amount||0,distance:pose.distance||0,scale:.86+((seed*17)%19)*.011})
  }
  for(const w of audience?festivalWalkers:walkers){
    const x=eye[0]-w.center[0],y=eye[1]-w.center[1]
    if(x*x+y*y<(range+w.radius+1)**2)place(w,audience?audience.pose(w,t):routePose(w,t))
  }
  for(const a of spectators)place(a,a)
  for(const a of locals)place(a,a)
  crowd.sort((a,b)=>a.d-b.d)
  // A long street can show several full audiences in a single wide frame.
  for(let i=0;i<crowd.length;i++){
    const max=i<5?3:i<11?2:i<24?1:0
    crowd[i].tier=Math.min(max,crowd[i].tier)
  }
  return crowd
}

export function drawCrowd(g,frame,t) {
  const people=visibleVisitors(g,frame,t)
  if(frame.street&&!g.view.mirror)frame.street.people=frame.walk?people:[]
  if(!people.length)return
  const lights=[]
  for(const v of people) drawGuest(g,reactSky(v,frame.street?.skyBloom,frame.calm),t,frame.calm,lights)
  g.flush(0)
  if(frame.street?.parades?.relay?.active.length)drawSparks(g,people,frame,t)
  if(g.view.mirror)return
  for(const v of people)if(v.tier>0)g.disk(v.p,[.32,0,0],[0,.31,0],[.005,.003,.014],.58)
  g.flush(1)
  for(const light of lights)g.glow(...light)
  g.flush(2)
  for(const v of people)if(v.greeting)drawGreeting(g,v,frame,v.greeting)
}
