import {dist,add,flat,smooth} from '../sim.js'
import {glintPoint} from './sight.js'
import {drawGlade} from './glade.js'
import {drawCarousel} from './carousel.js'
import {drawSkywheel} from './skywheel.js'
import {drawGarden} from './garden.js'
import {drawAtelier} from './atelier.js'
import {drawBusker} from './buskers.js'
import {drawCurio} from './curios.js'
import {drawStall} from './stalls.js'
import {drawKeepsake,nightSky} from './keepsakes.js'
import {drawPavement} from './pavement.js'
import {drawStreetShell} from './sky-shots.js'
import {drawStreetToken,ribbonAt,drawRibbon} from './street-tokens.js'
import {drawAudienceCues} from './scenery.js'
import {star,milk,gold,inView} from './stagecraft.js'

// A little animated four-point glint belongs to the world, with occlusion
// and distance fade. No icons or map symbols appear in souvenir photos.
function glint(g,s,c,t,footDistance){
  const l=smooth((16-c.distance)/5)*smooth((10-footDistance)/1.4)
  if(!l)return
  const pulse=c.calm?0:Math.sin(3.2*t+s.seed)
  const o=glintPoint(s,t,c.calm)
  const radius=Math.max(.081,c.distance*.015)*(.95+.091*pulse)
  const {R,U}=g.view
  star(g,o,radius,milk,l*.93,.025,.283,4,[R,U])
  star(g,add(add(o,R,-radius*.64),U,radius*.631),radius*.33,gold,l,.03,.3,4,[R,U])
  g.glow(o,3.51*radius,gold,l*(.45+.21*pulse))
  g.flush(2)
}

export function drawPromenade(g,frame,t){
  const street=frame.street
  if(!street)return
  const v=g.view,watch=frame.watch
  const walking=!!frame.walk
  for(const s of street.spots){
    const distance=dist(v.eye,s.p)
    const radius=s.stall||s.actor||s.floor?2.9:1.91
    if(distance>(v.mirror?18:s.kind==='skywheel'&&walking?67:frame.light?25:33))continue
    const c=walking&&!frame.calm?street.rehearsal(s):street.read(s)
    // The mirror pool remembers the last release, without consuming the
    // player's separate reunion at the river or copying a fish into the save.
    if(s.id==='fish3'){
      const fish=frame.pond?.pond?.river.at(-1)
      c.returning=fish?.species
      c.returnMark=fish?.mark
    }
    // The hand and the stall can be in different parts of the frustum.
    if(c.partner||frame.walk?.streetPortrait){
      const i=frame.travellers?.find(i=>i.street.spot===s.id)
      if(i&&(!i.companion||flat(s.p,[i.x,i.y])<6)){
        c.calm=frame.calm
        drawStreetToken(g,s,c,i,!frame.photo?.landscape&&frame.walk?.streetPortrait===i.body3D)
      }
    }
    if(!c.active&&!inView(v,s.p,radius,1.25))continue
    if(!walking&&flat(s.p,frame.stage.p)>7.9&&distance<4)continue
    if(distance<.39&&watch!==s)continue
    c.calm=frame.calm
    c.light=frame.light||v.mirror||distance>10.7
    c.far=distance>(s.stall||s.actor?18.5:15.7)
    c.distance=distance
    if(s.floor)drawPavement(g,s,{...c,...street.pavement.read(s)})
    else if(s.kind==='skywheel')drawSkywheel(g,s,c)
    else if(s.kind==='carousel')drawCarousel(g,s,c)
    else if(s.kind==='glade')drawGlade(g,s,c)
    else if(s.kind==='flower')drawGarden(g,s,c)
    else if(s.atelier)drawAtelier(g,s,c)
    else if(s.stall)drawStall(g,s,c)
    else if(s.actor)drawBusker(g,s,c)
    else if(['music','stars','fanlight','snow'].includes(s.kind))drawCurio(g,s,c)
    else drawKeepsake(g,s,c)
    if(distance<16&&frame.streetMarks?.has(s.id)){
      const mark=ribbonAt(s,frame.streetMarks.get(s.id),c.returning)
      if(mark)drawRibbon(g,s,mark,c.calm?0:t)
    }
    if(s.kind==='starfall'&&c.active&&!v.mirror)nightSky(g,s,c)
    if(walking&&!s.floor&&(!c.active||c.ambient)&&!v.mirror&&!watch&&!frame.clean&&!frame.photo){
      const range=flat(frame.walk.p,s.p)
      if(range<10&&Math.abs(frame.walk.p[2]-s.p[2])<=1.81&&street.reachable(frame.walk.p,s))glint(g,s,c,t,range)
    }
  }
  if(walking)for(const q of street.cues){
    if(q.rocket){drawStreetShell(g,q,frame);continue}
    if(dist(v.eye,q.spot.p)>23)continue
    drawAudienceCues(g,q.spot,{time:t,beat:0,energy:0,cues:[q],calm:frame.calm,light:frame.light,playing:false})
  }
}
