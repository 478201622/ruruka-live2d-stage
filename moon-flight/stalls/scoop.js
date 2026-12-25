// Coordinates are in basin units. Run movement, paper wear and hit tests on the same clock.
import {bySeason} from '../atmosphere/seasons.js'
export const WIDTH=700, HEIGHT=410, RADIUS=44, SECONDS=32
export const names=Object.freeze({
 gold:'流金',sakura:'樱花斑',ink:'黑龙睛',koi:'锦鲤纹',moon:'月光琉金',star:'夜光星斑',mirror:'镜月鱼'
})
const HZ=60, SINK=15, REACH=32, MAX_DEPTH=.62
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function ramp(x,from,to){
 const u=clamp((x-from)/(to-from),0,1)
 return u*u*(3-2*u)
}
const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}

// Each entry sets species, centre, orbit, angular velocity, body size.
// The lead fish and the moving reflection share a lane, so every pass has a crossing.
const lanes=[
 ['gold',350,205,66,16,.48,1.03],
 ['sakura',147,103,72,32,.46,1.06],
 ['moon',345,99,77,31,.66,1.08],
 ['gold',540,103,73,32,.44,.91],
 ['ink',139,206,68,31,.51,.98],
 ['koi',550,206,78,31,.52,1.04],
 ['gold',147,309,74,31,.53,.96],
 ['sakura',338,310,75,31,.47,.93],
 ['star',538,309,79,31,.68,1.05],
 // Keep the opening catch and the moving lamp clear.
 ['',235,151,54,17,.55,.88],
 ['',451,258,48,20,.61,.9],
 ['',463,152,40,19,.59,.86],
 // The summer festival adds a second, smaller shoal in the lateral eddies.
 ['sakura',99,151,44,16,.54,.8],
 ['moon',599,153,38,18,.48,.86],
 ['ink',99,257,46,19,.63,.78],
 ['koi',600,257,42,17,.61,.8],
 ['sakura',251,265,41,17,.59,.84],
 ['star',354,337,61,16,.64,.77]
]
function fishAt(index,phase){
 const [species,cx,cy,rx,ry,rate,size]=lanes[index]
 const a=phase,b=phase*1.41
 return {index,species,phase,rate,size,x:cx+rx*Math.sin(a),y:cy+ry*Math.sin(b),
  period:6.2+phase*.39+(index%3)*.22,offset:(index*.382+phase*.026)%1,
  z:0,pitch:0,splash:null,
  angle:Math.atan2(ry*1.41*Math.cos(b),rx*Math.cos(a)),dx:0,dy:0,fright:0}
}
export function createScoop(seed=0,season){
 let n=1779033703
 for(const c of String(seed))n=Math.imul(n^c.charCodeAt(0),16777619)
 const fish=lanes.slice(0,9).map((_,i)=>{
  n=(Math.imul(n,1664525)+1013904223)>>>0
  return fishAt(i,n/4294967296*Math.PI*2)
 })
 const special=bySeason[season]
 if(special){
  const {extra,fish:species}=special
  n=(Math.imul(n,1664525)+1013904223)>>>0
  const count=Math.floor(extra+n/4294967296)
  for(let i=0;i<count;i++){
   n=(Math.imul(n,1664525)+1013904223)>>>0
   const visitor=fishAt(i+9,n/4294967296*Math.PI*2)
   fish.push({...visitor,species:visitor.species||species})
  }
 }
 const lamp={x:-66,y:205,dir:1}
 for(const f of fish)f.y+=dive(f,lamp,0,f.x,f.y)
 return {seed,season,phase:'ready',paused:false,tick:0,fraction:0,remaining:SECONDS*HZ,durability:1,
  net:{x:350,y:255,tx:350,ty:255,speed:0,depth:0},held:null,keys:new Set(),
  fish,lamp,feedback:'',at:0,caught:null,winner:null}
}
export const active=s=>s.phase==='ready'||s.phase==='playing'
export const secondsLeft=s=>Math.ceil(s.remaining/HZ)
export const depth=s=>Math.min(1,s.net.depth/SINK)
export const submerged=s=>s.held!==null && depth(s)===1
// Bodies are longer than they are wide. Test the two silhouettes at the waterline.
export const aligned=(s,f)=>Math.hypot(s.lamp.x-f.x,(s.lamp.y-f.y)*1.35)<=44
export const tooFast=s=>s.net.speed>230
export const time=s=>s.tick/HZ
export const sinceEvent=s=>(s.tick-s.at)/HZ

function note(s,feedback){
 s.feedback=feedback
 s.at=s.tick
}
function moveNet(s,x,y){
 const n=s.net
 n.tx=clamp(x,52,WIDTH-52)
 n.ty=clamp(y,52,HEIGHT-52)
 if(s.held===null){
  n.x=n.tx
  n.y=n.ty
 }
}
export function aim(s,x,y,id){
 if(!active(s)||s.paused||!Number.isFinite(x)||!Number.isFinite(y))return
 if(s.held!==null && s.held!==id)return
 moveNet(s,x,y)
}
export function dip(s,id){
 if(!active(s)||s.paused||s.held!==null||id==null)return false
 s.held=id
 s.phase='playing'
 note(s,'dip')
 return true
}
export function cancelInput(s){
 s.keys.clear()
 s.held=null
 const n=s.net
 n.speed=n.depth=0
 n.tx=n.x
 n.ty=n.y
}
export function pause(s,paused=true){
 if(!active(s))return
 cancelInput(s)
 s.paused=paused
}
function finish(s,phase){
 cancelInput(s)
 s.phase=phase
 note(s,phase)
}
export function retry(s){
 return s.phase==='broken'||s.phase==='timeout'?createScoop(s.seed,s.season):s
}

// z is depth below the surface. At the bottom even a centred fish is below the paper.
export const reachable=f=>f.z<MAX_DEPTH
export const catchRadius=f=>reachable(f)?REACH-14*f.z:0
export function belowNet(s){
 let nearest=null,range=REACH
 for(const f of s.fish){
  const d=distance(s.net,f)
  if(d<=range){nearest=f;range=d}
 }
 return nearest&&!reachable(nearest)?nearest:null
}

// A reflected lamp by itself has no hitbox. Use the same alignment for the glow
// and the catch, preferring an overlapping pair if two fish are in the hoop.
export function target(s){
 if(!submerged(s)||tooFast(s))return null
 let best=null,score=Infinity
 for(const f of s.fish){
  const d=distance(s.net,f)
  if(!reachable(f)||d>catchRadius(f))continue
  const priority=d-(aligned(s,f)?REACH+1:0)
  if(priority<score){score=priority;best=f}
 }
 return best
}
export function lift(s,id){
 if(s.held===null||s.held!==id||s.paused||!active(s))return
 const f=target(s)
 if(f){
  s.caught=aligned(s,f)?'mirror':f.species
  s.winner=f.index
  finish(s,'caught')
 }else{
  note(s,!submerged(s)?'shallow':tooFast(s)?'fast':belowNet(s)?'deep':'miss')
  cancelInput(s)
 }
}
export function key(s,code,down,repeat=false){
 if(!active(s)||s.paused||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(code))return false
 if(s.held!==null&&s.held!=='key')return true
 if(code==='Space'){
  if(!down)lift(s,'key')
  else if(!repeat)dip(s,'key')
 }else if(!down)s.keys.delete(code)
 else if(!repeat)s.keys.add(code)
 return true
}

// A dive consists of a shallow cruise, an eased descent, time at depth and
// an ascent. Approach the moving light before it crosses the fish, even when
// the player has scared it out of its lane. At a crossing the depth is zero.
function dive(f,lamp,t,x,y){
 const u=(t/f.period+f.offset)%1
 const cycle=ramp(u,.32,.52)*(1-ramp(u,.73,.95))
 const opening=f.index===0?ramp(t,3.2,4.45):1
 const fromLamp=Math.hypot(x-lamp.x,1.35*(y-lamp.y))
 const z=cycle*opening*ramp(fromLamp,65,150)
 f.pitch=t===0?0:clamp((z-f.z)*HZ*.86,-1,1)
 const rising=f.z>.16&&z<=.16
 if(t>0&&(rising||(f.z<.22&&z>=.22))){
  const lead=rising?15:-22
  f.splash={x:x+lead*Math.cos(f.angle),y:y+lead*Math.sin(f.angle),at:t,rising}
 }else if(f.splash&&t-f.splash.at>1.1)f.splash=null
 f.z=z
 return 9*z
}
function swim(s,f,t){
 const [,cx,cy,rx,ry]=lanes[f.index],a=f.phase+t*f.rate
 const n=s.net,d=distance(f,n)
 // A slowly lowered net disturbs the surface less than a sideways sweep.
 // A fish following the light stays calmer while the hoop settles.
 const response=(1-.8*f.z)*(.22+.78*ramp(distance(f,s.lamp),48,114))
 const alarm=s.held===null?0:clamp(1-d/121,0,1)*(.31+n.speed/180)*response
 f.fright=clamp(f.fright*.91+alarm*.12,0,1)
 const push=1.9*f.fright/Math.max(6,d)
 f.dx=f.dx*.971+(f.x-n.x)*push
 f.dy=f.dy*.971+(f.y-n.y)*push
 const x=clamp(cx+rx*Math.sin(a)+f.dx,55,WIDTH-55)
 const baseY=clamp(cy+ry*Math.sin(a*1.41)+f.dy,63,HEIGHT-63)
 const y=Math.min(HEIGHT-59,baseY+dive(f,s.lamp,t,x,baseY))
 if(Math.hypot(x-f.x,y-f.y)>.025){
  const turn=Math.atan2(y-f.y,x-f.x)-f.angle
  f.angle+=clamp(Math.atan2(Math.sin(turn),Math.cos(turn))*.19,-.16,.16)
 }
 f.x=x
 f.y=y
}
function step(s){
 const n=s.net
 s.tick++
 const t=time(s)
 if(s.phase==='playing' && --s.remaining<=0)return finish(s,'timeout')
 if(s.keys.size){
  let x=0,y=0
  for(const code of s.keys){x+=arrows[code][0];y+=arrows[code][1]}
  const scale=(s.held===null?246:133)/HZ/Math.max(1,Math.hypot(x,y))
  moveNet(s,n.tx+x*scale,n.ty+y*scale)
 }
 if(s.held!==null){
  const dx=n.tx-n.x,dy=n.ty-n.y,dist=Math.hypot(dx,dy)
  const speed=Math.min(dist*HZ,425)
  if(dist>0){
   n.x+=dx*speed/(dist*HZ)
   n.y+=dy*speed/(dist*HZ)
  }
  n.speed+=(speed-n.speed)*.3
  n.depth++
  const drag=Math.max(0,(speed-115)/230)
  s.durability=Math.max(0,s.durability-(.078+.21*drag*drag)/HZ-(n.depth===1?.032:0))
  if(!s.durability)return finish(s,'broken')
 }
 const pass=(t*3/SECONDS)%2
 s.lamp.dir=pass<1?1:-1
 const u=1-Math.abs(1-pass)
 // Ease across the middle to leave enough time to sink and lift the paper.
 s.lamp.x=(u+.31*Math.sin(u*2*Math.PI)/(2*Math.PI))*(WIDTH+132)-66
 // Let the current bend the reflection towards the two outer swimmers. This
 // turns a momentary edge contact into a visible crossing, without moving its
 // central pass or delaying the next sweep.
 const x=s.lamp.x,side=s.fish[x<WIDTH/2?4:5]
 const y=205+5*Math.sin(x/83)+3*Math.sin(t*1.7)
 const bend=ramp(Math.abs(x-WIDTH/2),110,150)*(1-ramp(Math.abs(x-side.x),44,124))
 s.lamp.y=y+.91*bend*(side.y-y)
 for(const f of s.fish)swim(s,f,t)
}
export function advance(s,seconds){
 if(s.paused||!active(s)||!Number.isFinite(seconds)||seconds<=0)return
 const frames=s.fraction+HZ*seconds
 const count=Math.floor(frames+1e-8)
 s.fraction=frames-count
 for(let i=0;i<count&&active(s);i++)step(s)
}
