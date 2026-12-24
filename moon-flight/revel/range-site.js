// West wall of the market's east court. Face west to shoot. The two regular
// pedestrian routes pass south and north of this patch of the 5.76 m gallery.
import {coords,angle} from '../sim.js'

export function rangeSite(city){
  const yaw=270,origin=[-27,53.1,city.height(-27,53.1)]
  const toWorld=(x,z,depth=0)=>coords(origin,yaw,depth,x,z)
  const p=toWorld(-1,0,-3),aim=toWorld(0,1.67)
  p[2]=city.height(...p)
  return {origin,p,aim,yaw,facing:(angle(p,aim)+360)%360,pitch:-7,range:3.3,toWorld}
}
