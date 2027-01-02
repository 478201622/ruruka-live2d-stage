import {add,blend,clamp,smooth} from '../sim.js'
import {diving,glide,wake} from './pond-swim.js'
import {times} from '../ornaments.js'
import {gate,gold,ice,milk,pearl,rod,sea,space,star,tau,wave,Z} from './stagecraft.js'
import {drawGoldfish} from './pond-fish.js'
import {starBowl,caustics} from '../sim/sky-tank.js'
import {withinTank} from '../sim/swim-space.js'
import {starCup} from '../fishing/star-cup.js'
import {windowPaper} from '../fishing/paper.js'
import {slab} from './pond-stall.js'
import {bellCharm} from './range-prizes.js'

const {sin,cos}=Math
const wax=[.397,.1,.041],ink=[.061,.016,.024],brass=[1.043,.412,.078],jade=[.034,.215,.199]
const sand=[.372,.228,.111],blue=[.018,.149,.226],frost=[.861,2.021,2.42],leaf=[.031,.712,.373]
const water=.331,sides=[-1,1]
function plinth(g,at,low){
  slab(g,at,.92,.35,-1.057,.16,ink,wax)
  slab(g,at,.969,.372,-.91,.034,brass)
  slab(g,at,.922,.354,-.884,.346,wax)
  slab(g,at,1.028,.428,-.551,.069,ink,brass)
  slab(g,at,1.049,.44,-.50,.032,brass)
  slab(g,at,1.034,.429,-.474,.079,ink,blue)
  slab(g,at,.982,.388,-.401,.035,blue,sand)
  for(const e of sides){
    const front=(x,z,d=.362)=>at(x,d*e,z)
    for(const z of [-.86,-.59])g.line(front(-.921,z),front(.921,z),.0059,brass)
    for(const v of sides){
      const x=.979*v,y=.38*e
      rod(g,at(x,y,-.397),at(x,y,.443),.019,.014,brass,low?5:8)
      for(const z of [-.394,.355])rod(g,at(x,y,z),at(x,y,z+.064),.033,.032,gold,6)
      const inset=(r,d,h)=>at(v*.518+r,e*.362+d,h)
      slab(g,inset,.369,.012,-.833,.22,jade)
      for(const j of sides)g.line(inset(j*.36,.017*e,-.836),inset(j*.36,.017*e,-.607),.006,brass)
      if(!low)for(let i=0;i<6;i++){
        const crest=(k,r)=>inset((i-2.5)*.119+r*cos(k),e*.018,-.804+r*sin(k))
        for(let j=0;j<8;j++)for(const r of [.059,.04])g.line(crest(j*tau/16,r),crest((j+1)*tau/16,r),.0033,brass)
      }
      g.line(at(x,y,.402),at(-x,y,.402),.014,brass)
      g.line(at(x,y,.414),at(-x,y,.414),.005,gold)
      g.line(at(x,y,.403),at(x,-y,.403),.012,brass)
    }
    const center=front(0,-.716,.391)
    g.ring(center,at.dir(.091),[0,0,.091],.009,gold,1,16)
    star(g,center,.075,gold,1,0,.34,4,[at.dir(1),Z])
  }
  if(!g.view.mirror){
    g.flush(0)
    g.disk(at(0,0,-1.019),at.dir(1.68),at.dir(0,.763),ink,.54)
    g.flush(1)
  }
}

function garden(g,at,t,low){
  for(let i=0;i<(low?13:42);i++){
    const x=.875*sin(i*3.53),d=.322*cos(i*7.08),r=.025+.035*(1+sin(i*7.97))
    pearl(g,at(x,d,-.36),[r,r*.618,r*.52],i%3?i%2?jade:blue:sand,5,null,3)
  }
  for(const e of sides){
    const root=at(e*.788,.169,-.358)
    for(let j=0;j<(low?4:12);j++){
      const x=.091*sin(j*3.75),shape=.077*cos(4.83*j),h=.229+.164*(1+sin(j*9.25+e))
      const curl=(u,r)=>add(root,at.dir(x+u*shape+.038*u*sin(t*1.34+u*5+j)+r*.027*sin(u*2.91),
        .128*cos(j)+shape*u+.017*sin(u*3.2)*r,h*u))
      const n=low?3:6
      for(let k=0;k<n;k++){
        const l=k/n,r=(k+1)/n
        g.quad(curl(l,-1),curl(l,1),curl(r,1),curl(r,-1),blend(jade,j%3?leaf:sea,r*.878))
        if(!low)g.line(curl(l,0),curl(r,0),.0021,leaf)
      }
    }
  }
}

function glass(g,at,t,low){
  // Thin laminated edges, waterline, sky caught in the four panes.
  for(const e of sides){
    const plane=(x,h)=>at(x,.378*e,h)
    g.quad(plane(-.968,-.389),plane(.968,-.389),plane(.968,water),plane(-.968,water),blue,.189)
    g.quad(at(e*.974,-.376,-.391),at(e*.974,.376,-.391),at(e*.974,.376,water),at(e*.974,-.376,water),ice,.114)
    if(!low){
      for(let j=0;j<3;j++){
        const x=e*(.73+.067*j),w=j===1?.035:.01
        g.quad(plane(x,.33),plane(x+w,.33),plane(x+w-.228*e,-.246),plane(x-.228*e,-.246),frost,.139)
      }
    }
  }
  g.quad(at(-.97,-.38,water),at(.97,-.38,water),at(.97,.38,water),at(-.97,.38,water),sea,.134)
  g.flush(1)
  for(const e of sides){
    for(const z of [-.356,water]){
      g.line(at(-.975,e*.381,z),at(.975,e*.381,z),.0051,frost,.68)
      g.line(at(e*.975,-.381,z),at(e*.975,.381,z),.0051,ice,.63)
    }
    for(const k of sides)g.line(at(e*.955,k*.38,-.387),at(e*.955,k*.38,.39),.0027,frost,.53)
    g.disk(at(e*.44,0,-.326),at.dir(.541),at.dir(0,.48),sea,.21)
    g.glow(at(e*.96,-.392,.358),.139,frost,.35)
  }
  for(let i=0;i<(low?6:18);i++){
    const u=(i*.339+t*(.336+.041*(i%3)))%1,x=(i%2?1:-1)*(.715+.075*sin(i*5+u*4))
    const p=at(x,.016+.164*cos(i*2.22),-.328+.634*u),r=.008+.011*(1+.55*cos(5*i))
    g.ring(p,times(g.view.R,r),times(g.view.U,r),.0029,frost,.59,8)
    g.glow(add(p,Z,r),.036,sea,.47)
  }
  g.flush(2)
}

// Each fish has its own patch of surface, even as a new one arrives. Swim
// in up to three rows. Centre partial rows, so the first six residents
// swim in two groups of three and the final twelve in three groups of four.
const columns=n=>Math.ceil(n/Math.ceil(n/4))
const place=(i,n)=>{
  if(n<=4)return (i-(n-1)*.5)*.371
  const m=columns(n),count=Math.min(m,n-i+i%m)
  return (i%m-(count-1)*.5)*(count===4?.427:.531)
}
const row=(i,n)=>n>4?(Math.floor(i/columns(n))-(Math.ceil(n/4)-1)*.5)*.19:n===1?0:i%2?.115:-.115
export function tankPose(index,count,t,feed,home,tempo=1,knock=null){
  const pair=count===4||count===3&&index!==1
  const phase=count>4?index*2.37:index%2*2.93+(index>1?1.05:0)
  const center=count>4?place(index,count):pair?(index<2?-.386:.386):0,reachX=count>4?(columns(count)===4?.079:.118):pair?.265:.659
  const food=place(index,count)
  const swimPath=u=>{
    const time=t+u*tempo,a=time*.692+phase+.086*sin(.41*time+index)
    const level=diving(time/(6.28+index*.173),index*.268+.341)
    const swim=[center+reachX*sin(a),.079*cos(a),-.145+.302*level]
    if(home){
      const rate=1-smooth((home.age+u-.73)/2.18)
      return blend(swim,[food+.064*sin(4*a),.066*cos(4*a),.157],rate)
    }
    if(!feed)return swim
    const age=feed.age+u-index*.082
    const reach=gate(age,.274,1.359,3.827,5.109)
    const rise=gate(age,.277,1.264,2.965,4.043)
    const dive=gate(age,2.965,4.043,4.043,5.05)
    const bite=age*7.15+index*1.29
    const eat=[food+.039*sin(a*3),
      .063*sin(2*a+index),.168+.007*sin(bite)]
    const p=blend(swim,eat,reach)
    // Glide below the crumbs before returning to the normal orbit.
    p[2]=swim[2]+(eat[2]-swim[2])*rise+(-.145-swim[2])*dive
    return p
  }
  const path=u=>{
    const p=swimPath(u)
    if(!knock||feed)return p
    const {taps,age,follow}=knock
    const a=age+u,tauAge=clamp((a-.52)/1.35,0,taps)*tau
    const orbit=taps?gate(a,0,.52,.52+taps*1.35,1.32+taps*1.35):0
    const aim=clamp(knock.x+u*knock.dx,center-reachX,center+reachX)
    const height=clamp(knock.z+u*knock.dz,-.13,.141)
    const seek=[aim+.012*sin(a*3),-.058+.016*cos(a*3),height+.015*sin(a*4)]
    const circle=[center+(count>4?reachX*.89:pair?.216:.308)*cos(tauAge),-.07-.057*sin(tauAge),.148*sin(tauAge)]
    return blend(blend(p,seek,follow),circle,orbit)
  }
  // As it leaves the food, the trailing upper lobe needs room to turn.
  const pitch=.431-.169*smooth((path(0)[2]-.084)/.077)
  const turn=feed?{age:feed.age,step:.45}:home?{age:home.age,step:.4625}:null
  const q=glide(path,pitch,.18,.197,turn)
  // Use the full turn radius for the nose and tail, while the body centre
  // stays in its lane. This keeps the yaw smooth alongside the glass.
  if(count>1)q.p[1]=row(index,count)+q.p[1]*.127
  // Leave room for a fully fanned tail when turning across a shared lane.
  const size=count>4?.219:count===1?.399:.338
  return {...q,size,wash:.035+.414*smooth((.169-q.p[2])/.318)}
}

export function drawTank(g,state,t,low,tempo,bell=false){
  const {pond,sites,feed,home}=state
  const at=space({p:sites.tank.aim,yaw:90})
  plinth(g,at,low)
  if(bell)bellCharm(g,at,t,low)
  garden(g,at,t,low)
  const swimmers=[]
  const screen=state.knock?.id||pond.tank.findLast(f=>f.kind)?.id
  for(let i=0;i<pond.tank.length;i++){
    const fish=pond.tank[i],arriving=fish.id===home?.fish.id?home:null
    const listening=state.knock?.id===fish.id?state.knock:null
    const q=tankPose(i,pond.tank.length,t,feed,arriving,tempo,listening)
    q.mark=fish.mark;q.shiny=fish.shiny
    const {p,size}=withinTank(q,fish,arriving?.38+.62*smooth(arriving.age/.57):1)
    if(screen===fish.id)windowPaper(g,at,fish,{...q,p},t,state.knock,low)
    const swimmer={p:at(...p),dir:at.dir(...q.dir),size}
    drawGoldfish(g,swimmer.p,swimmer.dir,size,fish.species,t+4*i,low,q)
    swimmers.push(swimmer)
  }
  g.flush(0)
  glass(g,at,t,low)
  for(const [i,q] of swimmers.entries()){
    const extra=feed?.bubbles==='all'||feed?.bubbles===pond.tank[i].species
    wake(g,q,t+i*.389,q.size,sites.tank.aim[2]+water,undefined,extra)
  }
  g.flush(2)
  if(state.knock&&!feed){
    const {id,taps,age,ring}=state.knock
    const i=pond.tank.findIndex(f=>f.id===id)
    if(i>=0){
      const q=swimmers[i]
      const hue=pond.tank[i].kind==='petal'?[2.6,1.02,1.31]:gold
      if(ring<.89){
        const o=at(0,-.382,water+.06)
        g.ring(o,at.dir(.033+.255*ring),[0,0,.026+.153*ring],.005,hue,1-smooth(ring/.89),28)
        g.glow(o,.186,hue,.81*(1-smooth(ring/.7)))
      }
      if(taps&&age>.52&&age<.52+taps*1.35){
        const portion=(age-.52)/1.35%1
        g.glow(q.p,.145,hue,.29)
        for(let n=0;n<=Math.floor((age-.52)/1.35);n++){
          const o=add(q.p,at.dir((n-1)*.046,0,.059+portion*.094+.013*sin(n)))
          star(g,o,.023,hue,.94*(1-portion),n+age*2)
        }
      }
      g.flush(2)
    }
  }
  if(pond.display>=2)caustics(g,at,t,low,pond.tank.length)
  if(pond.display>=3){
    if(pond.tackle?.marble)starCup(g,at,{...state,pond:{...pond,cup:null}},t,low)
    starBowl(g,at,state,t,low,tempo,tankPose)
  }else if(pond.cup||pond.tackle?.marble){
    const q=pond.cup&&tankPose(0,1,t,feed,home?.fish.id===pond.cup.id?home:null,tempo,state.knock?.id===pond.cup.id?state.knock:null)
    starCup(g,at,state,t,low,q)
  }
  if(pond.tank.length&&(feed||home&&home.fish.where!=='cup')){
    const a=(feed||home).age
    for(let j=0;j<(feed?18:10);j++){
      const u=a-.116*j
      if(u<0||u>1.8)continue
      const count=pond.tank.length,i=feed?j%count:count-1
      const x=place(i,count)+(feed?.092:.133)*sin(j*5)
      const z=feed?water+Math.max(0,.484-u*u*3.8)-.114*u:water*.4+.352*u
      const y=row(i,count)+.046*cos(j*43+u)
      const p=at(x,y,z),k=1-smooth((u-.718)/.98)
      star(g,p,(feed?.017:.033)*k,feed?gold:milk,.87,t+j,.55,5)
      g.glow(p,.081,feed?gold:ice,k*.69)
      if(u>.38)wave(g,at(x,y,water+.01),.157*(u-.38),.0033,frost,k*.42,12)
    }
    g.flush(2)
  }
}
