// Five-second street acts. No ambient clock, input handlers or outside assets.
import {PI,add,blend} from '../sim.js'
import {geometry} from './players.js'
import {buskerPose} from './busker-motion.js'
import {palette,dress,distant} from './busker-costume.js'
import {props,soapFilm,sparks} from './busker-props.js'
export {buskerPose}

function rug(g,c){
  const n=g.full?24:10
  const point=(i,r)=>[r*Math.cos(2*PI*i/n),r*Math.sin(2*PI*i/n),0]
  for(let i=0;i<n;i++){
    const a=point(i,.473),b=point(i+1,.473)
    const u=point(i,.445),v=point(i+1,.445)
    g.quad(a,b,v,u,i%2?c.thread:c.main)
    g.tri([0,0,0],u,v,blend(c.shade,c.coat,i%2?.321:.55))
    if(g.full){
      const h=point(i+.5,.348),l=point(i+.145,.403),r=point(i+.855,.403)
      g.tri(add(h,[0,0,.001]),add(l,[0,0,.001]),add(r,[0,0,.001]),c.thread)
    }
  }
}

export function drawBusker(gfx,spot,c){
  const g=geometry(gfx,spot,c.light||c.far||c.distance>=10)
  const silhouette=c.far||c.distance>=18||gfx.view.mirror
  const p=buskerPose(spot,c,silhouette),cloth=palette(p)
  if(silhouette){
    distant(g,p,cloth)
    gfx.flush(0)
    return
  }
  rug(g,cloth)
  dress(g,p,cloth)
  props(g,p,cloth)
  gfx.flush(0)
  for(const f of p.feet)g.shadow(f.ankle,.128,.216,f.yaw,.693-3*f.lift)
  g.shadow([0,0,0],.342,.318,0,.532)
  soapFilm(gfx,g,p)
  gfx.flush(1)
  sparks(gfx,g,p,cloth)
  gfx.flush(2)
}
