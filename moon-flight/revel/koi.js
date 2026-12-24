// 鱼灯巡城 · brocade lantern carp. All attachments ride the same centreline.
import {unit,sub,blend} from '../sim.js'
import {times} from '../ornaments.js'
import {koiPose,sides,ease} from './koi-frame.js'
import {workshop,lemon} from './koi-craft.js'
import {brocade} from './koi-brocade.js'
import {fins} from './koi-silk.js'
import {face} from './koi-face.js'
import {knots} from './koi-knots.js'
export {koiPose}

function light(g,s){
  if(!g.disk||!s.mid){
    for(const d of [3.41,1.328,-1.88,-4.83])for(const e of sides){
      const o=s.surface(d,e*1.724,.162)
      g.glow(o,2.534*s.scale,lemon,.134+.233*s.flash)
    }
    return
  }
  // Soft pools sit just outside the lit silk. Their two tangents follow
  // the individual hoops, so their projected widths contract towards the rim.
  const {scale,flash,phase,coat}=s
  const tint=blend(coat.glaze,coat.foil,.296)
  const lamps=s.full?[1.32,2.01,2.697]:[1.477]
  for(const d of [2.102,.204,-1.693,-3.591,-5.489]){
    const f=s.frame(d)
    const pulse=.5+.5*Math.sin(phase*1.764+d*.816)
    const blink=flash*Math.exp(-.216*(d+4.63-7*flash)**2)
    for(const e of sides)for(const a of lamps){
      const angle=e*a
      const o=s.surface(d,angle,a>2.516?.114:.207)
      const tangent=unit(sub(s.surface(d,angle+.185),s.surface(d,angle-.185)))
      const span=(a>2.4?.72:1.136)*(d< -4?.521:d< -2?.839:1)
      const normal=unit(sub(o,s.at(d)))
      const v=g.view?.eye?unit(sub(g.view.eye,o)):normal
      const facing=normal[0]*v[0]+normal[1]*v[1]+normal[2]*v[2]
      const brightness=(.144+.189*pulse+.354*blink)*ease(facing,.326,.811)
      g.disk(o,times(f.f,scale*(d< -4?.611:1.023)),times(tangent,scale*span),tint,brightness)
    }
  }
}

export function drawKoi(g,q){
  const s=workshop(g,koiPose(q))
  if(q.coat)s.coat=q.coat
  brocade(s)
  q.emblem?.(s)
  fins(s)
  face(s)
  knots(s)
  g.flush(0)
  for(const args of s.veil)g.quad(...args)
  g.flush(1)
  if(!g.view?.mirror){
    light(g,s)
    for(const args of s.lights)g.glow(...args)
  }
  g.flush(2)
}
