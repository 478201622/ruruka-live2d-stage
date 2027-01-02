import {street} from './craft.js'
import {lanternRows,foxPosts,procession,torii} from './lanterns.js'
import {tea,sign,pinwheel,mask} from './stalls.js'
import {stoneLion,sleepyCat,bellStand} from './guardians.js'
import {travellers,redParasol,parasolRack} from './travellers.js'
import {moon,blossom,shoal,pool,foxTail,footprints} from './night.js'

// Draw just the temporary installation. No persistent cast, lights, music
// or animation clocks survive an alley round, a reversal or an exit.
export function drawAlley(g,view,anchor,state){
  const s=street(g,view,anchor,state)
  moon(s)
  lanternRows(s)
  tea(s)
  sign(s)
  redParasol(s)
  pinwheel(s)
  mask(s)
  stoneLion(s)
  sleepyCat(s)
  shoal(s)
  parasolRack(s)
  pool(s)
  foxPosts(s)
  bellStand(s)
  travellers(s)
  procession(s)
  torii(s)
  foxTail(s)
  blossom(s)
  footprints(s)
  s.finish()
}
