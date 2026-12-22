// A pair of folded, painted paper panels and a bamboo spine. Each half is
// planar, so the brushwork and the scalloped outlines follow the same fold.
import {add} from '../sim.js'
import {offset} from './pavilions.js'
import {star} from './stagecraft.js'
const {cos,sin,abs}=Math
const ink=[.026,.018,.069],white=[2.3,1.773,1.149],gold=[2.584,1.103,.154]
const blue=[.063,.243,1.124],cyan=[.051,1.22,1.414],red=[1.728,.077,.017],orange=[2.148,.499,.039]
const lavender=[.746,.277,1.424],rose=[2.031,.167,.629]

function swallow({poly,dot,line},e){
  poly(ink,0,[[0,.19],[.32,.447],[1,.884],[.829,.196],[.543,.044],[.193,-.108],[0,-.371]])
  poly(blue,.017,[[0,.112],[.354,.377],[.966,.849],[.766,.277],[.174,-.009]])
  poly(cyan,.026,[[.162,.122],[.922,.79],[.613,.365]])
  poly(white,.034,[[.184,.094],[.816,.324],[.549,.141]])
  poly(ink,0,[[0,-.14],[.18,-.113],[.691,-.873],[.131,-.487],[0,-.324]])
  poly(cyan,.021,[[.102,-.183],[.61,-.792],[.232,-.393]])
  poly(ink,.041,[[0,.667],[.171,.497],[.228,.074],[0,-.397]])
  poly(white,.051,[[0,.343],[.183,.102],[.119,-.195],[0,-.379]])
  poly(red,.067,[[0,.409],[.157,.227],[0,.04]])
  poly(gold,.067,[[0,.729],[.094,.531],[0,.554]])
  dot(.088,.442,.036,white)
  line(.016,gold,[[0,.19],[.32,.447],[1,.884],[.829,.196],[.543,.044]])
  if(e===1)line(.013,gold,[[0,-.363],[0,.006]])
}
function butterfly({poly,dot,line},e,variant){
  const c=variant?lavender:blue,d=variant?rose:cyan
  poly(ink,0,[[0,.14],[.269,.573],[.716,.854],[.944,.814],[1,.553],[.895,.181],[.656,.028],[0,-.135]])
  poly(c,.022,[[.029,.156],[.267,.531],[.716,.775],[.895,.751],[.934,.535],[.82,.218],[.119,-.041]])
  poly(d,.04,[[.074,.133],[.231,.421],[.761,.664],[.85,.482],[.618,.243]])
  poly(ink,0,[[0,-.027],[.619,.073],[.83,-.18],[.707,-.489],[.493,-.597],[.42,-.839],[.163,-.461]])
  poly(c,.022,[[.074,-.058],[.565,.036],[.739,-.194],[.627,-.417],[.384,-.547]])
  poly(d,.038,[[.084,-.109],[.512,-.035],[.651,-.203],[.454,-.473]])
  line(.013,gold,[[0,.139],[.266,.577],[.716,.854],[.944,.814],[1,.553],[.895,.181],[.656,.028],[.826,-.176],[.707,-.484],[.493,-.597],[.42,-.839]])
  for(const [x,z] of [[.295,.522],[.73,.761],[.92,.413],[.537,.061],[.681,-.37],[.353,-.469]]){
    line(.014,ink,[[.047,.028],[x,z]])
    dot(x,z,.043,white)
  }
  for(const [x,z,r] of [[.669,.483,.141],[.481,-.254,.121]]){
    dot(x,z,r,ink)
    dot(x,z,r*.726,orange,.112)
    dot(x-.017,z+.024,r*.357,white,.127)
  }
  line(.017,ink,[[0,.219],[.065,.417],[.173,.512]])
  dot(.173,.512,.03,gold)
  if(e===1){
    line(.052,ink,[[0,-.451],[0,.307]])
    line(.024,gold,[[0,-.348],[0,.197]],.158)
    dot(0,.273,.089,gold,.172)
  }
}
function koi({poly,dot,line},e){
  poly(red,0,[[0,.976],[.274,.789],[.409,.497],[.414,-.114],[.176,-.573],[0,-.684]])
  poly(orange,.015,[[.336,.336],[.671,.141],[.726,-.183],[.326,-.016]])
  poly(white,.024,[[.138,-.503],[.572,-.628],[.686,-1.079],[0,-.779],[0,-.553]])
  poly(red,.036,[[.167,-.653],[.496,-.676],[.611,-1.011]])
  poly(white,.021,[[0,.25],[.42,.357],[.355,.083],[0,.002]])
  poly(white,.024,[[0,.019],[.169,-.015],[.253,-.362],[0,-.581]])
  line(.023,gold,[[0,.976],[.274,.789],[.409,.497],[.414,-.114],[.176,-.573],[.572,-.628],[.686,-1.079],[0,-.779]])
  for(let j=0;j<3;j++){
    const z=.076-j*.176
    line(.022,gold,[[.011,z],[.126,z-.086],[.238,z-.017],[.337-j*.044,z+.054]])
  }
  dot(.213,.55,.147,white)
  dot(.213,.55,.093,ink,.123)
  dot(.183,.591,.031,white,.145)
  line(.024,ink,[[0,.781],[.122,.793]])
  if(e===1)line(.015,gold,[[0,-.604],[0,.226]])
}
function tail(s,start,x,air,phase,color){
  const n=s.simple?6:14
  const at=u=>offset(start,x*(.011+.33*air)*u+(.023+.245*air)*u*sin(phase-5*u),
    .071*u*sin(phase*.612+3*u),-u*(.289+.514*air))
  let a=start
  for(let j=1;j<=n;j++){
    const b=at(j/n)
    s.line(a,b,.012,color)
    if(!s.simple&&j%4===1){
      const r=.031+.036*air
      for(const side of [-1,1])s.tri(b,offset(b,r*side,-.014,-r*.47),offset(b,r*side,.014,r*.469),j===5?gold:white)
    }
    a=b
  }
}
export function drawKite(s,j,o,r,roll,air){
  const phase=s.wind*2.243+j+.941*s.pulse
  const flap=.112*sin(phase)+.077+air*.289*sin(phase*1.724)
  const u=[cos(roll),0,sin(roll)],v=[-sin(roll),0,cos(roll)]
  const p=(x,z,d=0)=>add(add(offset(o,0,r*(abs(x)*flap-d),0),u,r*x),v,r*z)
  for(const e of [-1,1]){
    if(s.far){
      const a=p(e*(j===2?.41:1),j===2?.462:.869),b=p(e*.497,-.226)
      const c=p(e*.467,j===2?-.981:-.736)
      s.tri(o,a,b,j===0?cyan:j===1?blue:red)
      s.tri(o,b,c,j===0?blue:gold)
      if(air>.01)s.line(c,offset(c,e*.259*air,0,-.757*air),.017,gold)
      continue
    }
    const poly=(color,d,points)=>{
      const a=p(e*points[0][0],points[0][1],d)
      let b=p(e*points[1][0],points[1][1],d)
      for(let i=2;i<points.length;i++){
        const q=p(e*points[i][0],points[i][1],d)
        s.tri(a,b,q,color)
        b=q
      }
    }
    const line=(w,c,points,d=.084)=>{
      if(s.simple&&w<.016)return
      let a
      for(const [x,z] of points){
        const b=p(e*x,z,d)
        if(a)s.line(a,b,w*r,c)
        a=b
      }
    }
    const dot=(x,z,w,c,d=.097)=>{
      if(s.simple&&w<.05)return
      star(s,p(e*x,z,d),r*w,c,1,roll,.927,s.simple?3:5,[u,v])
    }
    const paint=[butterfly,swallow,koi][j]
    paint({poly,dot,line},e,s.seed%2)
    const knot=[[.42,-.839],[.691,-.873],[.686,-1.079]][j]
    tail(s,p(e*knot[0],knot[1]),e,air,phase+e*.334,j===2?red:j===0?gold:cyan)
  }
  s.lights.push([p(0,.224,.218),r*.868,j===2?orange:cyan,.225+air*.25])
}
