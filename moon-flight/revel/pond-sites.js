// Walkable feet, a shoulder-camera framing and the physical centre of each
// object. The market is on a 5.76 m gallery. Follow the stairs down to the
// open NORTH edge of the ferry pier, clear of both the stern and the rail.
import {coords,add} from '../sim.js'
import {definitions} from './spots.js'
import {shows,seatAt} from './program.js'

// Open water beside the gallery, with the reflected strand at lower left.
export const pondWaterCam={p:[-40.53,46.86,3.50],yaw:224,pitch:-82,fov:47,roll:0}

export const portrait=()=>globalThis.innerWidth/globalThis.innerHeight<.79
export function pondSites(city,tall=portrait()){
  const ground=([x,y])=>[x,y,city.height(x,y)]
  const [,,,,x,y,face]=definitions.find(([kind,place])=>kind==='fish'&&place==='渡船夜市')
  const bowl=ground([x,y]),show=shows.find(s=>s.id==='caravan')
  return {
    stall:{p:ground(coords(bowl,face,-2.34)),yaw:face-(tall?3:24),pitch:tall?22:-3,range:tall?4.4:3.32,aim:add(bowl,[0,0,.72])},
    bank:{p:ground([-65.22,62.94]),yaw:tall?5:-19,pitch:tall?53:29,range:tall?5.1:3.45,aim:[-64.82,66.11,.054]},
    tank:{p:ground([83.14,10.76]),yaw:tall?111:92,pitch:tall?36:7,range:tall?3.7:2.85,aim:add(ground([85.17,9.51]),[0,0,1.05])},
    parade:{p:ground(seatAt(show)),yaw:show.yaw-11,pitch:tall?-4:0,range:tall?4.8:3.8,aim:add(show.p,[0,0,1.39])}
  }
}
