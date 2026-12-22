import {coords} from '../sim.js'
import {gold as honey} from './stagecraft.js'

// A folded crane is made of actual creased faces. Tap all three audience
// effects in a short phrase to send a pair of them across the footlights.
export function crane(g,o,yaw,scale,flap,dye){
  const at=(x,y,z)=>coords(o,yaw,y*scale,x*scale,z*scale)
  const tip=at(0,.6,.44),breast=at(0,.24,0),tail=at(0,-.82,.29),back=at(0,-.19,-.095)
  const head=at(0,.52,.71)
  for(const side of [-1,1]){
    const inner=at(side*.143,-.064,.03),fold=at(side*.49,.08,.25*flap),wing=at(side*1.08,-.09,.68*flap+.1)
    g.tri(inner,breast,back,dye)
    g.tri(breast,fold,wing,[1.34,1.04,.67]);g.tri(breast,inner,fold,dye)
    g.tri(inner,wing,fold,[2.06,1.53,.85]);g.tri(inner,tail,wing,dye)
    g.tri(inner,tail,back,[.5,.27,.23]);g.tri(inner,head,breast,dye)
    g.tri(head,tip,at(0,.81,.51),[2.19,.45,.12])
    g.line(head,inner,.008*scale,honey);g.line(wing,fold,.013*scale,honey)
  }
}

