import {clamp,flat,add,angle,dist} from '../sim.js'
import {project} from '../sky.js'
import {openWorld} from './world.js'
import {Audience} from './view.js'
import {Concert,effects,shows,stageAt,seatAt,ambientClock} from './program.js'
import {createMusic} from './music.js'
import {bind} from './control.js'
import {el,mount} from './ui.js'
import {mountReturn} from './return.js'
import {pickFeature,shortcut,perform} from './touch.js'
import {skyAim} from './sky-shots.js'
import {traceKoi,callKoi} from './koi-visit.js'
import {gladeGesture,lanternAnswer} from './fireflies.js'
import {canJoin,stageTap,hitPose} from './sight.js'
import {FestivalWalk} from './walk-events.js'
import {arpeggio,followUp} from './gestures.js'
import {setOutStalls} from './lanes.js'
import {kerbSeat,walkBehind,followLens,heardTeam,concertLevel} from './procession-view.js'
import {waterLanes,fromShore} from './procession-lagoon.js'
import {trioLanes,sampleTrio,alleySeat} from './procession-alleys.js'
import {trailStart} from './procession-traces.js'
import {guideTap} from './procession-afterglow.js'
import {hitProcession,passingTeam} from './procession-scene.js'
import * as draw from './show.js'

export async function start(progress){
  const canvas=el('bay'),music=createMusic()
  const query=new URLSearchParams(location.search)
  const first=shows.find(s=>s.id===query.get('show'))||shows[0]
  const reel=new Concert(first)
  const [world]=await Promise.all([openWorld(canvas,first,progress,draw),music.warm(first.id)])
  const street=new FestivalWalk(world.city)
  const parade=street.parades
  const spotId=id=>street.spots.find(s=>s.id===id)
  const placeId=id=>spotId(id)||shows.find(s=>s.id===id)
  const restoreLanes=setOutStalls(world.city,street.spots)
  const view=new Audience(world,first)
  const ui=mount(action)
  mountReturn(ui.hud,world.closet,query.get('via'))
  let busy=false,hidden=false,sound=true,volume=.72,prior=0,frame=null,live=true
  let calm=matchMedia('(prefers-reduced-motion: reduce)').matches
  let tour=0,interlude=0
  const busyUI=el('crossing')
  const blocked=()=>busy||ui.modal.open||!live||document.hidden
  function status(){
    return {loop:reel.loop,light:world.light,volume,calm,tour:!!tour}
  }
  function localStage(){return stageAt(view.trip.p,12,s=>canJoin(world.city,view.trip.p,s))}
  function nearby(){
    if(!view.walking)return null
    const m=parade.passing
    if(m&&(parade.follow||m.id===parade.featured||m.id===parade.relay.called?.team))return m
    const p=view.trip.p
    return street.watch||street.nearest(p)||parade.trios.near(p)||localStage()||m||parade.lagoon.near(p)||street.companion(view.trip)
  }
  function refresh(){
    const p=nearby()
    const where=view.walking?(p?.place||world.locationTitle(view.trip.p)||'月读湾'):reel.stage.place
    ui.update(reel,view,where,p,street,tour)
  }
  function unlock(){if(sound&&!document.hidden)music.unlock()}
  function soundUpdate(){
    let clock=reel.read(),level=1
    if(view.walking){
      const stage=reel.stage,pos=view.trip.p,d=flat(pos,stage.p)
      if(!clock.playing&&!clock.touches.length&&d<19){
        clock=ambientClock(stage,street.time,shows.indexOf(stage))
        level=.66
      }
      if(clock.paused||d>19||Math.abs(pos[2]-stage.p[2])>5.32){clock.playing=false;clock.paused=false}
      level*=clamp((19-d)/13,0,1)*(street.watch?.22:1)
    }
    const open=sound&&!blocked()
    const passing=open&&view.walking&&!street.watch?heardTeam(world.city,parade.teams,view.trip.p,world.view,parade.follow):null
    if(passing){
      let crowd=0
      for(const a of parade.audience.places.values())if(a.show===passing.team.id&&a.pose.weight>.56)crowd++
      for(const a of street.people)if(a.local&&a.watching===passing.team.id&&a.interest>.56)crowd++
      passing.crowd=crowd
      // Recede behind a close passer-by. A deliberate performance at a
      // fixed venue still takes priority unless we're following a march.
      if(!parade.follow)passing.gain*=1-.72*concertLevel(reel,view.trip.p)
      level*=1-passing.gain*.96
    }
    music.sync(reel.stage.id,clock,open?volume:0,level)
    music.march(passing)
  }
  function panOf(p){
    const v=world.view
    return v?clamp(((p[0]-v.eye[0])*v.R[0]+(p[1]-v.eye[1])*v.R[1])*.19,-.87,.87):0
  }
  function sparkSound(s,level){
    if(!s.manual&&(calm||concertLevel(reel,view.trip.p)>.08||parade.follow&&parade.follow!==s.team))return
    music.chime(s,level,panOf(s.p))
  }
  function soundStep(e){
    if(!sound||!view.walking||street.watch)return
    const gain=(e.finale?.78:.53)*(calm?.68:1)*(1-.54*concertLevel(reel,view.trip.p))
    music.chime(e,gain,panOf(e.p))
  }
  function soundSpot(kind,index,s,level=1){
    if(!sound||!view.walking||flat(view.trip.p,s.p)>(s.water?20:12))return
    const pan=panOf(s.p)
    music.touch(kind,index,s.floor?(index-3)*.153:pan,level)
  }
  function stopTour(){tour=interlude=0}
  function close(){
    if(ui.modal.open){ui.hide();input.clear();prior=0}
  }
  function clearWalk(foot){
    view.trip.stop()
    street.cancel(foot)
    ui.notify('')
  }
  // All cross-town jumps use a surveyed viewing point; assets are made
  // resident before the first frame and the previous choir is faded out.
  async function moveTo(s,prepare,enter){
    if(busy||!s)return
    close()
    busy=true;input.clear();music.quiet()
    busyUI.textContent=s.place;busyUI.hidden=false;ui.notify('')
    try{
      await Promise.all(prepare())
      clearWalk()
      enter()
      paint(0)
    }finally{busy=false;busyUI.hidden=true;prior=0;soundUpdate()}
  }
  async function travel(stage,play=false,onTour=false){
    if(busy||!stage)return
    if(!onTour)stopTour()
    close()
    if(stage===reel.stage&&!view.walking&&!play){view.pick('track');return}
    return moveTo(stage,()=>[world.prepare(stage.p,stage.yaw),music.warm(stage.id)],()=>{
      view.seat(stage)
      reel.select(stage)
      if(play)reel.start()
    })
  }
  async function visit(s,opening=false){
    if(!s||busy)return
    if(!s.kind)return travel(s,opening)
    stopTour()
    await moveTo(s,()=>[world.prepare(s.p,s.yaw)],()=>{
      reel.select(reel.stage)
      view.walkAt(s)
    })
    if(opening)activate(s)
  }
  function join(m){
    const w=view.trip
    street.target=street.watch=null
    w.stop();input.clear()
    parade.follow=m.id;parade.style=0;parade.featured=''
    walkBehind(w,m,0)
    view.firstPerson=true
  }
  async function meet(id,follow=false){
    if(busy)return
    const m=parade.snapshot(street.time).find(a=>a.id===id)
    if(!m)return
    const curb=kerbSeat(world.city,m,street.spots,innerWidth/innerHeight)
    if(!curb)return ui.notify('前方正在过弯，稍等片刻再试')
    stopTour()
    if(sound)void music.warmMarch(id)
    return moveTo(m,()=>[world.prepare(m.p,curb.yaw)],()=>{
      reel.select(reel.stage)
      view.walkAt(curb)
      view.trip.pitch=curb.pitch
      parade.featured=m.id
      if(follow)join(m)
    })
  }
  async function visitLane(id,water=false){
    const c=water?waterLanes.find(c=>c.id==='rays-'+id):trioLanes.find(c=>c.key===id)
    if(!c)return paint(0)
    const place=water?fromShore(world.city,c,street.spots):alleySeat(world.city,sampleTrio(c,street.time,world.city),street.spots)
    if(!place)return paint(0)
    stopTour()
    return moveTo(place,()=>[world.prepare(place.p,place.yaw)],()=>{
      reel.select(reel.stage)
      view.walkAt(place)
      view.trip.pitch=place.pitch
    })
  }
  function beckon(m,index){
    if(!m||!view.walking||street.watch||parade.follow||busy)return
    const p=view.trip.p
    if(index==null)index=m.members.reduce((a,b)=>flat(a.p,p)<flat(b.p,p)?a:b).index
    if(m.kind==='rays'){
      const call=parade.lagoon.call(m,index)
      soundSpot(call.combo?'magic':'bubble',index,m.members[index],.66)
      ui.notify('')
      return
    }
    const call=parade.trios.call(m,index,p)
    if(m.kind==='fox')soundSpot(call.combo?'magic':'paper',0,m.members[index],.63)
    else if(m.kind==='tanuki')soundSpot(call.combo?'paper':'drumTap',0,m.members[index],.68)
    else soundSpot(call.combo?'purr':'cat',index,m.members[index],.71)
    ui.notify('')
  }
  function answer(m,side){
    if(!m||!view.walking||street.watch||busy)return
    const q=parade.answer(m.id,side??(parade.replies.get(m.id)?.side===1?-1:1))
    parade.featured=m.id
    ui.notify('')
    soundUpdate()
    if(sound)music.reply(m,q.combo,q.side,heardTeam(world.city,[m],view.trip.p,world.view,parade.follow)?.pan||0)
    refresh()
    return q
  }
  function walkMode(tip=true){
    stopTour()
    if(!view.walking){
      view.pick('walk')
      if(tip)ui.notify('点路面前往　·　顺着鼓声找巡游　·　G 夜游图',3100)
    }
  }
  function release(){
    street.watch=null
    parade.follow='';parade.featured=''
  }
  function activate(s,point){
    if(!s||!view.walking||busy)return
    unlock()
    if(s.kind==='procession')return answer(s)
    if(s.group==='trio'||s.kind==='rays')return beckon(s)
    // Keep the troupe selected while the neighbours pass a light.
    // Otherwise a nearby stall can steal the second hint or drop the camera.
    const wave=s.visitor?.watching&&s.visitor.watching===parade.passing?.id
    if(!wave)release()
    if(!parade.follow){
      view.trip.stop()
      input.clear()
      street.target=null
    }
    ui.notify('')
    soundUpdate()
    if(s.visitor)street.greet(s.visitor,soundSpot,point)
    else street.fire(s,soundSpot)
    refresh()
  }
  function route(s){
    if(!s||busy)return
    close()
    walkMode(false)
    release()
    const w=view.trip,seat=seatAt(s)
    w.stop();street.target=null
    if(flat(w.p,seat)<.41){
      w.viewYaw=w.yaw=angle(w.p,s.p)
      ui.notify('已在'+s.name+'旁')
      return
    }
    const stop={p:seat,name:s.name,verb:s.verb||'入席',yaw:angle(seat,s.p)}
    if(!w.walkTo(seat,stop))return ui.notify('这里无法直接步行到达，可在游览图中直达',3200)
    street.target=s
    w.left=flat(w.p,seat)
    if(view.firstPerson)w.pitch=6.8
    ui.notify('前往'+s.name+'　·　移动或按 X 停下')
  }
  async function save(){
    if(!frame||busy)return
    busy=true;input.clear();music.quiet()
    try{
      const photo=await world.photograph(frame,street.time)
      const file=document.createElement('a'),url=URL.createObjectURL(photo)
      file.download='月下巡演-'+(nearby()?.name||(view.walking?'漫步':reel.stage.name))+'-'+Date.now()+'.png'
      file.href=url;document.body.appendChild(file);file.click();file.remove()
      setTimeout(()=>URL.revokeObjectURL(url),30000)
      ui.notify('已拍下此刻 · PNG')
    }catch(err){ui.notify(err.message,3500)}
    finally{busy=false;prior=0}
  }
  function selectStage(s){
    if(s&&s!==reel.stage){
      view.stage=s;reel.select(s);void music.warm(s.id)
    }
  }
  async function returnSeat(play=false){
    selectStage(localStage())
    const target=reel.stage
    if(flat(view.trip.p,target.p)>18)return travel(target,play)
    if(play&&(!reel.running||reel.paused)){
      busy=true;input.clear()
      try{
        await music.warm(target.id)
        reel.toggle()
      }finally{busy=false;prior=0}
    }
    clearWalk()
    input.clear();view.seat(target);refresh()
  }
  function interact(p){
    if(!p||busy||!live)return
    unlock()
    if(p.kind==='mote')return lanternAnswer(street,p,soundSpot)
    if(p.kind==='pad'){
      if(view.walking&&p.spot?.floor)street.pavement.press(p.spot,p.index,soundSpot)
      return
    }
    if(reel.paused)reel.toggle()
    soundUpdate()
    if(p.kind==='wish'&&!p.dir)p={...p,dir:world.view.R.slice(0,2)}
    perform(reel,p,music)
  }
  function action(cmd,value){
    if(busy||!live)return
    const [key,arg]=cmd.split('/')
    unlock()
    if(key==='back'){
      if(ui.modal.open)return close()
      if(hidden)return action('clean')
      if(view.walking&&(street.watch||parade.follow))return release()
      if(view.walking&&view.trip.destination)return action('stop')
      if(view.walking)return returnSeat()
      if(view.mode==='orbit'){input.clear();view.pick('track');ui.notify('');return}
      if(reel.running||tour||reel.touches.length||reel.cues.length)return action('stop')
      return
    }
    if(['menu','help','settings','map','parades'].includes(key)){
      input.clear();music.quiet();ui.notify('')
      if(key==='menu')ui.list(view.walking?localStage():reel.stage,tour)
      else if(key==='parades')ui.parades(world.city,street,view)
      else if(key==='map')ui.atlas(world.city,street,view,view.walking?nearby():reel.stage)
      else if(key==='help')ui.help()
      else ui.settings(status())
      return
    }
    if(key==='road'||key==='escort')return meet(arg,key==='escort')
    if(key==='answer')return answer(parade.teams.find(m=>m.id===arg))
    if(key==='follow'){
      if(parade.follow){release();return}
      if(view.walking&&parade.passing){join(parade.passing);paint(0);return}
      return action('parades')
    }
    if(key==='to')return travel(shows.find(s=>s.id===arg))
    if(key==='visit'||key==='open')return visit(placeId(arg),key==='open')
    if(key==='route')return route(placeId(arg))
    if(key==='prev'||key==='next'){
      const i=(shows.indexOf(reel.stage)+(key==='next'?1:-1)+shows.length)%shows.length
      return travel(shows[i])
    }
    if(key==='tour'){
      if(tour){stopTour();close();ui.notify('已关闭连演')}
      else{
        close()
        reel.loop=false
        tour=shows.length
        if(view.walking)return travel(localStage()||reel.stage,true,true)
        if(!reel.running||reel.paused)reel.toggle()
        ui.notify('连演开启　·　从这一场开始，演完一圈停下')
      }
    }
    if(key==='photo')return save()
    if(key==='step'){release();street.target=null;return walkMode()}
    if(key==='walk'){
      input.clear()
      if(view.walking)return returnSeat()
      else walkMode()
    }else if(key==='lens'){
      if(parade.follow){
        parade.style=(parade.style+1)%3
      }else if(view.walking){
        release()
        view.firstPerson=!view.firstPerson
        view.trip.pitch=view.firstPerson?4.1:9.6
      }else view.cycle()
    }else if(key==='clean'){
      hidden=!hidden;ui.clean(hidden)
    }else if(key==='play'){
      if(view.walking){
        if(parade.follow)return answer(parade.passing)
        const near=localStage()
        if(!near)return nearby()?.kind?activate(nearby()):action('map')
        return returnSeat(true)
      }else{interlude=0;reel.toggle()}
    }else if(key==='restart'){
      if(view.walking)return action('near')
      interlude=0;reel.start()
    }else if(key==='stop'){
      stopTour()
      music.quiet()
      if(view.walking){input.clear();clearWalk(view.trip.p)}
      else reel.select(reel.stage)
    }else if(key==='seek'){interlude=0;reel.seek(value)}
    else if(effects.includes(key)){
      if(view.walking){
        let aim=null
        if(key==='sky'&&!street.watch){
          const u=street.counter%2?.34:.66
          aim=value||skyAim(world.view,world.city,view.trip,u,.225)||skyAim(world.view,world.city,view.trip,1-u,.18)
        }
        street.cue(view.trip,key,aim)
        if(street.cues.at(-1)?.secret)music.cue('encore')
      }
      else{if(reel.paused)reel.toggle();reel.cue(key)}
      soundUpdate()
      music.cue(!view.walking&&reel.stage.id==='hanabi'?'sky':key)
      ui.flash(key)
    }else if(key==='sound'){
      sound=!sound
      if(sound&&volume===0)volume=.72
      ui.sound(sound)
      if(sound)unlock()
      else music.quiet()
    }else if(key==='volume'){
      volume=value/100;sound=value>0;ui.sound(sound)
      if(sound)unlock()
    }else if(key==='loop'){
      reel.loop=!reel.loop
      if(reel.loop)stopTour()
      if(!ui.modal.open)ui.notify(reel.loop?'单曲循环已开启':'单曲循环已关闭')
    }else if(key==='calm')calm=!calm
    else if(key==='quality')world.resize(!world.light)
    else if(key==='expand'){
      const request=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
      request?.catch(()=>ui.notify('当前窗口无法全屏'))
    }else if(key==='near'){
      if(view.walking){
        if(street.target)return action('stop')
        const spot=nearby()
        if(!spot)return action('map')
        if(spot.kind)return activate(spot)
        return returnSeat(true)
      }
      return interact(shortcut(reel.stage,reel.serial))
    }else if(key==='note'){
      const index=Number(arg)
      if(view.walking){
        const s=nearby()
        if(s?.floor)return interact({kind:'pad',spot:s,index})
        if(localStage()!==reel.stage)return
      }
      if(reel.stage.id==='bells'&&index<5)interact({kind:'tone',index})
      if(reel.stage.id==='fountain')interact({kind:'jet',index})
      return
    }
    if(ui.modal.open){
      const checks={sound,loop:reel.loop,tour:!!tour,quality:world.light,calm}
      for(const b of ui.modal.querySelectorAll('.switch'))b.setAttribute('aria-pressed',String(checks[b.dataset.action]))
      const bar=el('volume')
      if(bar){
        bar.value=Math.round(volume*100);bar.style.setProperty('--fill',bar.value+'%')
        bar.nextElementSibling.value=bar.value
      }
    }
    soundUpdate();refresh()
  }
  function hit(x,y){
    const v=world.view
    if(!v||!frame)return null
    const target=reel.stage
    let procession=null
    if(!view.walking){
      const feature=pickFeature(v,target,frame.clock,x,y)
      if(feature&&(target.id!=='umbrella'||reel.running||Math.abs(feature.x)>.43))return {feature}
    }else{
      if(!street.watch||street.watch.floor){
        const pad=street.pavement.hit(v,view.trip.p,x/innerWidth,y/innerHeight)
        if(pad&&street.reachable(view.trip.p,pad.spot))return {feature:pad}
      }
      if(street.watch?.kind==='glade'){
        const aim=gladeGesture(v,street.watch,x/innerWidth,y/innerHeight)
        if(aim)return {feature:aim}
      }
      if(street.watch)return {spot:street.watch}
      const spot=street.hit(v,view.trip.p,x,y,frame)
      const groups=parade.follow?parade.teams:parade.teams.concat(parade.trios.teams,parade.lagoon.teams)
      procession=hitProcession(world.city,groups,view.trip.p,v,x/innerWidth,y/innerHeight,calm)
      if(procession&&spot?.visitor&&street.repeatingWave(spot.visitor,x,y))return {spot}
      if(procession&&parade.follow)return {procession}
      if(frame.guide&&guideTap(world.city,v,frame.guide,x/innerWidth,y/innerHeight,
          Math.min(procession?.distance??Infinity,spot?dist(v.eye,add(spot.p,[0,0,1]))-.05:Infinity)))return {guide:frame.guide}
      if(spot&&(!procession||procession.distance>=dist(v.eye,add(spot.p,[0,0,1]))-.05))return {spot}
      if(!procession){
        const fish=traceKoi(v,frame.passing,world.city,x/innerWidth,y/innerHeight)
        if(fish)return {fish}
      }
      const stage=hitPose(frame,v,world.city,x,y,procession?.distance)
      if(stage)return {stage}
    }
    for(const s of (view.walking?shows:[target])){
      if(view.walking&&frame.poses?.has(s))continue
      if(stageTap(v,world.city,view.walking?view.trip.p:null,s,x,y,procession?.distance))return {stage:s}
    }
    return procession?{procession}:null
  }
  function tap(x,y){
    const pick=hit(x,y)
    if(pick?.procession&&pick.procession.team.kind!=='procession')return beckon(pick.procession.team,pick.procession.index)
    if(pick?.procession)return answer(pick.procession.team,pick.procession.side)
    if(pick?.spot)return activate(pick.spot,[x,y])
    if(pick?.guide)return parade.trail.turn(pick.guide,street.time,soundStep,frame.hideVisitor?'first':'shoulder')
    if(pick?.fish)return callKoi(street,pick.fish,view.trip,soundSpot)
    if(pick?.feature)return interact(pick.feature.kind==='mote'?{...pick.feature,first:true}:pick.feature)
    if(pick?.stage){
      if(view.walking)return travel(pick.stage,true)
      action('play');return
    }
    const p=view.ground(x,y)
    if(!view.walking){
      const st=reel.stage
      if(p&&flat(p,st.p)<4.4){
         const cue=st.id==='drum'?'sky':st.id==='flute'?'wave':'bloom'
         action(cue);return
      }
      return
    }
    if(!p){
      const sky=skyAim(world.view,world.city,view.trip,x/innerWidth,y/innerHeight)
      if(sky)return action('sky',sky)
      ui.notify('点近处的路面前往，或抬头点天空放烟花')
      return
    }
    const w=view.trip
    release()
    w.stop();street.target=null
    if(flat(w.p,p)<15)street.water(p,soundSpot)
    if(flat(w.p,p)<.37)return
    if(!w.walkTo(p))ui.notify('这里没有步道，试试旁边的路面')
  }
  const input=bind({canvas,stick:el('touchPad'),blocked,action,unlock,tap,
    hover:(x,y)=>canvas.classList.toggle('target',!!hit(x,y)),
    instrument:(x,y,starting=false)=>{
      if(!view.walking&&!['koto','bells','fountain','skywrite'].includes(reel.stage.id))return
      const p=hit(x,y)?.feature
      if(p?.kind==='pad')return p
      if(p?.kind==='mote'){
        // Drag from a side margin to leave the glade. Crossing a margin
        // mid-stroke keeps the fireflies on the same finger.
        if(starting&&(x<innerWidth*.065||x>innerWidth*.935))return
        return p
      }
      if(p?.kind==='stamp'){
        // Start at an edge to move the camera, even when zoomed into the lights.
        // Keep edge taps and strokes that cross this margin fully playable.
        if(starting&&(x<innerWidth*.05||x>innerWidth*.95||y<innerHeight*.05||y>innerHeight*.95))return
        return {...p,kind:'ink'}
      }
      if(p?.kind==='jet'||p?.kind==='tone'||p?.kind==='string'&&p.y!=null)return p
    },
    playKeys:(a,b)=>{
      if(b?.kind==='ink'||b?.kind==='mote')return interact({...b,first:!a})
      for(const key of arpeggio(a,b))interact(b.kind==='pad'?{...key,spot:b.spot}:key)
    },
    drag:(x,y)=>{release();view.turn(x,y)},
    zoom:k=>{release();if(view.walking)view.firstPerson=false;view.zoom(k)}})
  const tip=el('nearAction')
  function near(){
    tip.hidden=true
    if(!view.walking||hidden||street.watch||street.target)return
    const s=nearby()
    if(!s||s.floor||s.kind==='procession'||parade.follow)return
    const q=project(world.view,add(s.p,[0,0,s.rail?.98:s.kind?s.height+.59:2.34]))
    const label=s.name+' · '+(s.verb||(reel.running?'入席':'开演'))
    if(!q||!ui.roomForLabel(q.x,q.y,label))return
    tip.hidden=false;tip.style.left=q.x+'px';tip.style.top=q.y+'px'
    if(tip.textContent!==label)tip.textContent=label
  }
  function paint(dt){
    const clock=draw.scoreFrame(reel.stage,reel.read(),!view.walking),watch=view.walking?street.watch:null
    frame={...view.frame(clock,dt,innerWidth/innerHeight,calm,watch,watch&&street.read(watch)),
      stage:reel.stage,clock,calm,light:world.light,street,watch,clean:hidden}
    if(view.walking){
      parade.update(street.time,view.trip,calm)
      const escort=parade.teams.find(m=>m.id===parade.follow)
      parade.passing=watch?null:escort||passingTeam(world.city,parade.teams,view.trip.p)
      if(parade.passing?.id!==parade.featured)parade.featured=''
      if(!watch&&!escort)frame.guide=parade.trail.pose(parade.teams,street.time,calm)
      if(escort){
        frame.cam=followLens(world.city,escort,parade.style,innerWidth/innerHeight,calm)
        frame.follow=escort
        frame.hideVisitor=true
      }
    }
    if(frame.fish)clock.fish=frame.fish
    world.render(frame,street.time)
    refresh()
    near()
  }
  function loop(now){
    if(!live)return
    if(!blocked()){
      const seconds=prior?Math.max(0,(now-prior)/1000):0
      const dt=Math.min(.084,seconds)
      prior=now
      const controls=input.controls()
      if(view.walking&&Math.hypot(controls.side,controls.forward)>.08){release();street.target=null}
      const march=parade.follow&&parade.snapshot(street.time+seconds).find(m=>m.id===parade.follow)
      if(march)walkBehind(view.trip,march,seconds)
      const report=march?'':view.tick(dt,controls)
      if(report)ui.notify(report)
      if(!view.trip.destination)street.target=null
      if(view.walking&&!street.watch&&!march)selectStage(stageAt(view.trip.p,18.8))
      reel.tick(seconds)
      followUp(reel,music)
      if(!reel.paused||view.walking)street.tick(seconds,soundSpot,view.walking?view.trip:null,input.heldPad())
      if(view.walking&&!street.watch&&sound)parade.relay.listen(seconds,view.trip.p,sparkSound,street.people)
      if(view.walking&&!street.watch&&!march)street.pavement.step(view.trip.p,soundSpot)
      if(view.walking)parade.trail.step(parade.teams,view.trip.p,street.time,soundStep,
        !!(street.watch||march||street.pavement.last))
      if(view.walking&&!street.watch&&!march){
        if(sound){
          const quiet=calm||concertLevel(reel,view.trip.p)>.08
          parade.trios.listen(view.trip.p,seconds,soundSpot,quiet)
          parade.lagoon.listen(view.trip.p,seconds,soundSpot,quiet)
          if(!quiet&&!parade.passing)street.hearRehearsal(view.trip.p,seconds,soundSpot)
        }
      }
      paint(dt)
      soundUpdate()
      if(tour&&reel.ended&&(interlude+=seconds)>=1.07){
        interlude=0
        if(--tour)void travel(shows[(shows.indexOf(reel.stage)+1)%shows.length],true,true)
        else ui.notify('今夜巡演已绕城一周')
      }
    }else prior=0
    requestAnimationFrame(loop)
  }
  addEventListener('resize',()=>{
    world.resize()
    if(!busy&&live)paint(0)
  })
  document.addEventListener('visibilitychange',()=>{
    prior=0;input.clear()
    if(document.hidden)music.quiet()
  })
  addEventListener('pagehide',e=>{
    music.quiet()
    if(!e.persisted){live=false;music.dispose();world.dispose();restoreLanes()}
  })
  addEventListener('keydown',e=>{
    if(e.defaultPrevented||!ui.modal.open||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
    if(e.isComposing||e.target?.matches?.('input[type="search"]'))return
    const key=e.key.toLowerCase()
    if(key==='/'&&ui.modal.dataset.tab==='map'){
      e.preventDefault();ui.modal.querySelector('.find')?.click();return
    }
    const command={j:'parades',m:'menu',g:'map'}[key]
    if(!command)return
    e.preventDefault()
    if(ui.modal.dataset.tab===(key==='m'?'bill':command))close()
    else action(command)
  })
  const landing=spotId(query.get('spot'))
  if(landing)await visit(landing)
  else if(query.has('water'))await visitLane(query.get('water'),true)
  else if(query.has('alley'))await visitLane(query.get('alley'))
  else if(query.has('parade')&&parade.snapshot(street.time).some(m=>m.id===query.get('parade'))){
    const id=query.get('parade')
    if(query.get('trail')==='1'){
      const start=trailStart(parade.find(id).route,world.city)
      if(sound)void music.warmMarch(id)
      await moveTo(start,()=>[world.prepare(start.p,start.yaw)],()=>{
        street.time=start.time
        view.walkAt(start)
        view.trip.pitch=start.pitch
      })
      ui.notify('顺着灯纹走几步，点一下飞来的小伙伴',4400)
    }else await meet(id,query.get('follow')==='1')
  }else paint(0)
  ui.clean(false)
  requestAnimationFrame(loop)
}
