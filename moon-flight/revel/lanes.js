// A reversible set of footprints on the private promenade's navigation mesh.
// Neither the binary terrain nor any original game session is touched.
import {where,xy,RATE,NX,NY,EDGE} from '../js/world.js'
import {rad} from '../sim.js'
import {shows} from './program.js'

export function setOutStalls(city,spots){
  const changed=new Map()
  function mark(point,r,depth=0){
    const [cx,cy]=where(...point.p)
    const span=Math.ceil((r+.09)*RATE)
    const yaw=point.yaw*rad,a=Math.cos(yaw),b=Math.sin(yaw)
    for(let j=-span;j<=span;j++)for(let i=-span;i<=span;i++){
      const x=cx+i,y=cy+j
      if(x<0||x>=NX||y<0||y>=NY)continue
      const k=x+y*NX,cell=city.g[k]
      if((cell>>10)<EDGE||Math.abs((cell&1023)*.04-point.p[2])>1.05)continue
      const p=xy(x,y),dx=p[0]-point.p[0],dy=p[1]-point.p[1]
      const inside=depth?Math.abs(a*dx-b*dy)<r&&Math.abs(b*dx+a*dy)<depth:dx*dx+dy*dy<r*r
      if(inside){
        changed.set(k,cell)
        city.g[k]=cell&1023
      }
    }
  }
  for(const s of spots){
    if(s.rail||s.floor)continue
    if(s.atelier)mark(s,.95,.411)
    else if(s.stall)mark(s,1.01,.56)
    else mark(s,s.radius+.16)
  }
  for(const s of shows){
    if(s.keepOut===0)continue
    if(s.id==='koto')mark(s,1.22,.66)
    else mark(s,s.keepOut??(s.id==='drum'?1.03:.74))
  }
  return ()=>{for(const [k,v] of changed)city.g[k]=v}
}
