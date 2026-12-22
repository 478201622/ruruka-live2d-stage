// Positions and cues are local to each little display. The renderer groups
// solids, glass and light across all objects after we return.
import {add,mix} from '../sim.js'
import {gate,space,tau,X,Z} from './stagecraft.js'
import {ease,ink} from './curio-craft.js'
import {musicBox} from './curio-music.js'
import {starBook} from './curio-atlas.js'
import {paintedFan} from './curio-fan.js'
import {snowGlobe} from './curio-snow.js'

const exhibits={music:musicBox,stars:starBook,fanlight:paintedFan,snow:snowGlobe}
export function drawCurio(g,spot,c){
  const exhibit=exhibits[spot.kind]
  if(!exhibit)return
  const at=space(spot),t=c.active?c.age:6
  const retrigger=t<.66&&Number.isFinite(c.previousAge)
  const previous=retrigger?c.previousAge+t:6
  const cross=retrigger?1-ease(t,0,.66):0
  // The previous opening continues for part of a second on a second tap.
  // Interpolate hinges and folds. Cross-fade independent particle flights.
  const value=f=>cross?mix(f(t),f(previous),cross):f(t)
  const cue=(a,b,d,e)=>value(time=>gate(time,a,b,d,e))
  const local=v=>at.local(add(spot.p,v))
  const s={
    variation:spot.variation||1,seed:spot.seed,calm:c.calm,move:c.calm?.51:1,
    wind:c.time*(c.calm?.317:1)+spot.seed*.306,
    simple:!!(c.light||c.far||g.view.mirror),far:c.far,mirror:g.view.mirror,
    view:{R:X,U:Z},eye:at.local(g.view.eye),R:local(g.view.R),U:local(g.view.U),
    value,cue,glass:[],spark:[],glows:[],
    turn(f){
      // Choose the nearest whole turn once at the tap, avoiding a rewind.
      const carry=cross?tau*Math.round(f(c.previousAge)/tau):0
      return value(f)+carry*(1-cross)
    },
    flights(f){
      if(cross>0)f(previous,cross)
      if(cross<1)f(t,1-cross)
    },
    tri:(a,b,d,col,k)=>g.tri(at(...a),at(...b),at(...d),col,k),
    quad:(a,b,d,e,col,k)=>g.quad(at(...a),at(...b),at(...d),at(...e),col,k),
    line:(a,b,w,col,k)=>g.line(at(...a),at(...b),w,col,k),
    halo:(p,r,col,k)=>s.glows.push([at(...p),r,col,k])
  }
  exhibit(s)
  g.flush(0)
  if(!s.mirror&&!s.far)g.disk(at(0,0,-.021),at.dir(.52,0,0),at.dir(0,.461,0),ink,.694)
  for(const draw of s.glass)draw()
  g.flush(1)
  for(const draw of s.spark)draw()
  for(const args of s.glows)g.glow(...args)
  g.flush(2)
}
