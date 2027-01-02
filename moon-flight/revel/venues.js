// Both the in-town walk/flight and the optional director's view use one
// performance pass inside their host Harbor, including reflections & stills.
import {nightScenery} from '../loop/scenery.js'
import {dist,flat,add} from '../sim.js'
import {createTheatre} from './theatre.js'
import {geometry} from './geometry.js'
import {shows,ambientClock} from './program.js'
import {inView,space} from './stagecraft.js'

const volumes=shows.map(s=>({
  center:space(s)(0,s.offset||0,s.large?s.aim:2.3),
  radius:s.id==='hanabi'?23:s.id==='dragon'?16:s.id==='skywrite'?18:s.large?12:8,
  limit:s.id==='hanabi'?129:s.id==='dragon'?107:s.id==='skywrite'?101:s.large?74:53
}))

export function venues(bay,city,draw,sheet){
  const g=bay.g,gfx=geometry(g,city),theatre=createTheatre(bay,sheet)
  function paint(s,frame,t,showHero=false){
    const {walk,light}=frame
    g.drawBuffers(s.mirror?[g.COLOR_ATTACHMENT0]:[g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1])
    gfx.begin(s)
    if(showHero&&!s.mirror){
      const o=add(walk.p,[0,0,.026])
      gfx.disk(o,[.446,0,0],[0,.42,0],[.002,.003,.018],.52)
      gfx.flush(1)
    }
    if(walk?.path&&!s.mirror&&!bay.capture)trail(gfx,walk.path,t)
    const {stage,clock,calm}=frame
    const focused=frame.loop?.mode==='alley'||frame.loop?.mode==='rhythm'
    for(let i=0;!focused&&i<shows.length;i++){
      const spot=shows[i],d=flat(s.eye,spot.p),focus=spot===stage&&(!walk||clock.playing||clock.touches?.length&&d<14)
      const {center,radius,limit}=volumes[i]
      // The moving lantern is culled at its current location, not its berth.
      if(spot.id==='caravan'){
        if(!walk&&!focus)continue
      }else if((!focus||walk||s.mirror)&&(d>limit||Math.abs(s.eye[2]-center[2])>40||!inView(s,center,radius)))continue
      const play=focus?clock:ambientClock(spot,t,i)
      const state={...play,calm,light:light||s.mirror||(!focus&&d>13),far:!focus&&d>(frame.inTown&&!s.mirror?34:21),distance:d,focus}
      draw.stage(gfx,spot,state,frame)
    }
    if(!focused)draw.street?.(gfx,frame,t)
    nightScenery(gfx,frame,t,draw)
    const vertices=gfx.submit()
    bay.stats.tris+=vertices/3
    theatre.project(s)
    draw.overlay?.(g,s,frame,t)
    g.bindVertexArray(null);g.depthMask(true);g.disable(g.BLEND);g.disable(g.CULL_FACE)
    if(!s.mirror)g.drawBuffers([g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1])
  }
  return {...theatre,paint}
}
function trail(gfx,path,t){
  let distance=0
  for(let i=1;i<path.length&&distance<14;i++){
    const a=path[i-1],b=path[i],d=flat(a,b)
    for(let j=.47;j<d&&j+distance<14;j+=.7){
      const x=a[0]+(b[0]-a[0])*j/d,y=a[1]+(b[1]-a[1])*j/d
      gfx.disk([x,y,gfx.city.height(x,y)+.046],[.125,0,0],[0,.125,0],[1.6,1.1,.41],.56+.26*Math.cos(t*4-j*2))
    }
    distance+=d
  }
  gfx.flush(2)
}
