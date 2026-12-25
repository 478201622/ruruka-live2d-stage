// A short bamboo rack wraps the existing 萤鳞湾 bowl. Keep the middle clear
// for the original V performance and use the same paper and lacquer as the quay.
import {add,blend} from '../sim.js'
import {times} from '../ornaments.js'
import {bowlLevel} from './pond-fish.js'
import {space,star,rod,tau,Z,gold,milk,sea} from './stagecraft.js'
const {sin,cos}=Math
const wood=[.214,.053,.027],ink=[.016,.02,.076],paper=[1.97,1.39,.77],copper=[.997,.381,.076]
const red=[1.33,.036,.056],indigo=[.019,.104,.212],aqua=[.013,.471,.521]
const sides=[-1,1]

export function slab(g,at,w,d,z,h,color,crown=color){
  const a=at(-w,-d,z),b=at(w,-d,z),c=at(w,d,z),e=at(-w,d,z)
  const A=at(-w,-d,z+h),B=at(w,-d,z+h),C=at(w,d,z+h),E=at(-w,d,z+h)
  g.quad(a,b,B,A,color);g.quad(c,e,E,C,color)
  g.quad(b,c,C,B,times(color,.72));g.quad(a,e,E,A,times(color,.72))
  g.quad(A,B,C,E,crown);g.quad(a,b,c,e,times(color,.47))
}

// Five stitched leaves share the same beam and keep their wind response.
const strokes=[
  // 金
  [[[.1,3.7],[2.8,2.2],[5,.04],[7.9,2.52],[9.95,3.5]],[[2.4,3.5],[7.5,3.5]],[[1.4,5.35],[8.62,5.35]],
   [[5,3.61],[5,8.9]],[[2,6.36],[3.27,7.91]],[[8,6.19],[6.81,7.98]],[[.56,8.99],[9.57,8.99]]],
  // 魚
  [[[3.74,0],[2.35,1.79],[.28,3.54]],[[2.9,1.04],[7.26,1.04],[5.32,3.25]],[[1.97,7.38],[1.97,3.28],[8.18,3.28],[8.18,7.42]],
   [[2.05,5.25],[8,5.25]],[[2.04,7.14],[8,7.14]],[[5,3.43],[5,7.06]],[[1.76,8.18],[.52,9.79]],[[3.92,8.26],[4.27,9.93]],[[6.3,8.2],[6.95,9.92]],[[8.5,8.1],[9.84,9.88]]],
  [[[.15,3.15],[9.83,2.3]],[[5.92,.13],[6.19,5.56],[5.8,6.58],[4.5,6.93],[3.4,6.05],[3.62,4.92],[4.52,4.53],[5.52,4.82],[6.1,5.8],[5.5,7.86],[3.15,9.94]]],
  [[[7.65,.53],[3.95,3.67],[2.74,4.95],[3.86,5.99],[6.73,8.2],[7.62,9.73]]],
  [[[1,1.35],[.91,4.77],[1.43,6.94],[2.93,8.73],[4.35,6.66]],[[6.9,2.15],[8.71,4.49],[9.4,7.16]]]
]
function curtain(g,at,index,t,low){
  const x=(index-2)*.259,d=.041*sin(t*1.88+index),hue=index%2?indigo:red
  const pt=(r,h,offset=0)=>at(x+r*.604,.143-d*(2.41-h)*2+offset,h+.036*r*sin(t+index))
  g.quad(pt(-.207,2.42),pt(.207,2.42),pt(.204,1.922),pt(-.204,1.922),hue)
  for(const h of [1.939,2.392])g.line(pt(-.2,h,-.004),pt(.2,h,-.004),.004,gold)
  for(const s of sides)g.line(pt(.196*s,1.971,-.004),pt(.196*s,2.366,-.004),.0037,copper)
  if(!low)for(let k=0;k<5;k++){
    const c=(k-2)*.078
    for(let j=0;j<6;j++){
      const u=j*Math.PI/6,v=(j+1)*Math.PI/6
      g.line(pt(c+.039*cos(u),1.946+.041*sin(u),-.006),
        pt(c+.039*cos(v),1.946+.041*sin(v),-.006),.0033,paper)
    }
  }
  const letter=([u,v])=>pt((u-5)*.0197,2.294-v*.0243,-.01)
  for(const path of strokes[index]){
    for(let j=1;j<path.length;j++)g.line(letter(path[j-1]),letter(path[j]),.0092,milk)
  }
}

function net(g,at,e,t){
  const twist=.021*sin(.91*t+e),c=e>0?red:aqua
  const hub=at(.644*e,-.021,1.004+.061*e)
  const u=at.dir(.159,.028*e,.016*e),v=at.dir(-.012*e,.019,.159)
  const foot=at(.788*e,.001,.599),rim=add(hub,v,-1)
  rod(g,foot,rim,.025,.014,wood,7)
  g.line(foot,rim,.008,gold)
  g.ring(hub,u,v,.018,c,1,26)
  g.ring(hub,times(u,.881),times(v,.881),.004,gold,1,24)
  const loop=a=>add(add(hub,u,cos(a)),v,sin(a))
  for(let j=0;j<24;j++)g.tri(hub,loop(tau*j/24),loop(tau*(j+1)/24),paper)
  const mark=add(hub,at.dir(0,-.025))
  star(g,mark,.052,c,1,twist,.31,5,[at.dir(1),Z])
  g.line(rim,blend(rim,foot,.22),.019,c)
  for(let k=0;k<3;k++)g.line(rim,add(at(.798*e+.018*k,-.085,.755-.039*k),at.dir(twist)),.006,red)
}

// A transparent collar gives the existing shallow dish a little depth.
// The original two-tone ceramic lip remains visible around the base.
function bowlGlass(g,at,low){
  const n=low?16:32,top=bowlLevel+.018
  const p=(i,z,r=.414)=>at(r*cos(tau*i/n),r*sin(tau*i/n),z)
  for(const z of [top,.593])g.ring(at(0,0,z),at.dir(.417),at.dir(0,.417),.008,copper,1,n)
  g.ring(at(0,0,top+.006),at.dir(.417),at.dir(0,.417),.003,gold,1,n)
  g.flush(0)
  for(let i=0;i<n;i++){
    const l=p(i,bowlLevel),r=p(i+1,bowlLevel)
    g.quad(p(i,.583),p(i+1,.583),r,l,aqua,.17)
    g.tri(l,r,at(0,0,bowlLevel),sea,.118)
    if(!low&&i%7===0)g.line(p(i,.595,.415),p(i+.53,bowlLevel,.415),.008,milk,.235)
  }
  g.flush(1)
  g.ring(at(0,0,bowlLevel),at.dir(.409),at.dir(0,.409),.003,sea,.683,n)
  g.flush(2)
}

export function drawScoopStall(g,p,t,low){
  const at=space({p,yaw:270})
  bowlGlass(g,at,low)
  const beam=([x,y,z],[u,v,h],r,c)=>rod(g,at(x,y,z),at(u,v,h),r,r,c,low?5:8)
  for(const e of sides){
    beam([.891*e,.174,0],[.891*e,.174,2.47],.044,wood)
    for(const z of [.1,.49,1.38,2.373])beam([.891*e,.174,z],[.891*e,.174,z+.054],.049,copper)
    beam([.806*e,.176,2.421],[.806*e,.006,2.117],.008,ink)
    const lamp=at(.806*e,.006,1.947)
    g.lantern(lamp,.142,red,.43)
    for(const z of [1.881,1.947,2.013])g.ring(at(.806*e,.006,z),at.dir(.141),at.dir(0,.14),.0053,red,1,12)
    beam([.806*e,.006,1.745],[.808*e,.006,1.60],.024,red)
    for(const j of sides)beam([.806*e,.006,1.724],[.811*e+.032*j,.006,1.597],.006,copper)
    const corner=(x,d,h)=>at(.688*e+x,d,h)
    slab(g,corner,.189,.249,.08,.435,wood)
    slab(g,corner,.203,.263,.519,.063,copper,paper)
    slab(g,corner,.189,.251,.111,.374,indigo)
    for(const z of [.108,.454])g.line(corner(-.19,-.254,z),corner(.19,-.254,z),.007,copper)
    star(g,corner(0,-.258,.292),.099,gold,1,.31,.425,5,[at.dir(1),Z])
    net(g,at,e,t)
  }
  beam([-1.056,.164,2.433],[1.056,.164,2.433],.052,wood)
  slab(g,at,1.111,.345,2.45,.05,ink,indigo)
  slab(g,at,1.104,.341,2.494,.018,copper)
  for(let j=0;j<5;j++)curtain(g,at,j,t,low)
  if(!low)for(const e of sides){
    for(let i=0;i<7;i++){
      const x=e*(.048+i*.156)
      beam([x,-.333,2.516],[x,.36,2.519],.018,ink)
    }
    const point=at(e*.98,-.338,2.456)
    g.line(point,at(e*1.082,-.34,2.431),.013,gold)
    star(g,at(e*1.022,-.35,2.454),.056,gold,1,.11,.36,4,[at.dir(1),Z])
  }
  g.flush(0)
  for(const e of sides)g.glow(at(e*.806,-.135,1.95),.436,[2.65,.38,.064],.52)
  g.glow(at(0,-.152,.607),.69,sea,.093)
  g.flush(2)
}
