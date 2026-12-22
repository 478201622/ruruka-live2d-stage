// Distances in the harbour grid, not screen coordinates. Every member reads
// the tangent at their own arc length so a turn travels through the queue.
import {angle,clamp,coords,flat,mix,smooth,wrap} from '../sim.js'

const specs=[
 {id:'crane',name:'樱莲鹤灯',group:'float',area:'不夜京 · 灯市北街',glyph:'鹤',
  ink:'#ffa9b4',variant:0,bpm:96,speed:1.12,phase:-12,wide:1,
  line:'朱轮载着纸鹤过长街。点亮莲台，等白羽飞离车顶。',
  path:[[-2.42,114,2.42],[2.42,114,2.42],[2.42,202,2.42],[-2.42,202,2.42],
   [-2.42,181,2],[-1.16,176.6,2],[-1.16,170.4,2],[-2.42,166,2]],
  pauses:[[2.42,137],[2.42,184],[-2.42,157],[-2.42,124]]},
 {id:'ruby',name:'花街双狮',group:'lion',area:'花灯街 · 御殿外廊',glyph:'狮',
  ink:'#ff9267',variant:0,bpm:128,speed:1.37,phase:15,wide:.28,
  line:'引球的走在前，大小两头狮子一前一后跟过来。',
  path:[[-2.28,13.5,2.35],[2.8,13.5,2.6],[2.8,23.86,2.3],[30,23.86,1.34],[30,26.36,1.34],
   [12.23,26.36,1.4],[8.9,25.65,1.3],[2.18,25.65,2.3],[1.79,30.6,1.28],[1.49,33.68,.89],[3.68,35.41,1.04],[3.86,40.65,1.68],[1.69,47.25,1.82],
   [-1.85,47.25,1.82],[-1.99,34,1.5],[-1.88,30.6,1.7],[-2.72,25.49,2.29],[-17.98,25.53,2],
   [-29,26.02,1.36],[-29,23.52,1.28],[-2.28,23.52,2.1]],
  pauses:[[17,23.65],[1.7,44.3],[-18,25.5],[-2.28,19]]},
 {id:'tide',name:'潮音鼓吹',group:'band',area:'海上鸟居 · 表参道',glyph:'鼓',
  ink:'#ffc867',variant:0,bpm:112,speed:1.34,phase:-8,wide:0,
  line:'海上的鼓声沿栈桥而来，提灯人领着笛手和鼓手绕过鸟居。',
  path:[[-2.04,-75.25,2],[2.04,-75.25,2],[2.04,-67.5,2],[.71,-61,2],
   [.71,-16,2],[.43,-11.3,1.8],[1.81,-7.2,1.95],[1.81,-3.4,1.78],[-1.81,-3.4,1.78],
   [-1.81,-8.31,2],[-.56,-16,2],[-.56,-60.5,2],[-1.54,-70,2]],
  pauses:[[2.04,-70],[.71,-36.5],[-1.81,-7],[-.56,-23.3],[-.56,-53]]},
 {id:'peacock',name:'碧羽青鸾',group:'float',area:'西市 · 南城横街',glyph:'鸾',
  ink:'#87f3d5',variant:1,bpm:96,speed:1.08,phase:21,wide:.3,
  line:'蓝绿螺钿灯车经过檐下，等青鸾迎着灯火开屏。',
  path:[[-41.12,79.69,1.39],[-36.91,79.69,1.54],[-33,79.93,1.8],[-17,79.93,2],
   [-11,79.82,2.5],[-5,79.93,2],[5,79.85,2],[10,78.94,2],[16,78.88,2],[21.2,78.68,1.55],
   [26.28,78.68,1.6],[26.28,81.67,1.58],[22.3,81.67,1.75],[18.47,79.53,1.65],[10.8,79.34,2],[7.1,79.68,1.47],
   [3,80.95,2],[-9,81.6,2],[-16.75,80.55,1.8],[-32.41,80.55,2],[-36.9,82.58,1.8],[-41.12,82.58,1.49]],
  pauses:[[-26,79.93],[1,79.3],[23,78.77],[-11,81.24]]},
 {id:'reed',name:'绫巷笛社',group:'band',area:'西市 · 樱渡',glyph:'笛',
  ink:'#b3e4fb',variant:1,bpm:116,speed:1.32,phase:41,wide:0,
  line:'跟住蓝羽笛手，巷口一转，鼓点会接着笛子的尾音。',
  path:[[-77.35,93.63,1.8],[-52.41,93.63,1.05],[-52.41,105.34,1.06],
   [-41.31,105.34,1.08],[-41.31,94.26,1.15],[-29.19,94.26,1.27],
   [-29.19,102.68,1.83],[-30.24,108.2,1.98],[-30.24,117.85,1.21],[-43,117.85,1.72],[-61,117.93,1.35],[-67,117.28,1.7],[-77.35,117.28,1.8]],
  pauses:[[-61,93.63],[-32.9,94.26],[-30.24,110],[-63,117.53]]},
 {id:'ivory',name:'锦灯白狮',group:'lion',area:'东市 · 锦灯横街',glyph:'瑞',
  ink:'#fff1ba',variant:1,bpm:128,speed:1.42,phase:11,wide:0,
  line:'月白狮穿过巷口，前脚一收，接住你抛来的绣球。',
  path:[[64.37,79.39,1.85],[78.22,79.39,3],[78.22,141.47,2.74],[41.34,141.47,1.3],
   [41.16,125.45,1.85],[41.16,117.65,2.17],[42.32,113.61,1.2],[42.32,105.87,1.02],[64.67,105.87,1.44],[64.37,92.2,1.4]],
  pauses:[[68,79.39],[78.22,113],[59,141.47],[45,105.87],[64.42,90.18]]},
 {id:'moth',name:'流萤蝶引',group:'lamps',area:'北廊西巷 · 西北城楼',glyph:'蝶',
  ink:'#e0b8ff',variant:0,bpm:96,speed:1.24,phase:16,wide:0,
  line:'紫藤灯一路点到城楼下，光蝶在伞尖上停一停。',
  path:[[-77.16,177.43,1.84],[-29.77,177.43,1.28],[-29.77,190,1.7],[-30.76,200.3,1.85],[-30.86,213.04,1.12],[-39,213.05,1.72],[-50.4,213.35,1.22],
  [-53.31,213.67,.61],[-52.88,216.65,1.38],[-52.88,233.61,1.55],[-75.18,233.61,1.52],[-75.18,226,1.5],[-77.35,219,1.65],[-77.35,194.3,1.8],
  [-76.66,191.2,1.25],[-76.66,188.8,1.25],[-77.16,185.5,1.4]],
  pauses:[[-51,177.17],[-30.4,202],[-65,231.23],[-76.66,190]]},
 {id:'hare',name:'月兔送灯',group:'lamps',area:'北海堤 · 东北高廊',glyph:'兔',
  ink:'#99e8ff',variant:1,bpm:104,speed:1.28,phase:27,wide:0,
  line:'一串兔灯穿过北海堤，长耳朵会随着你的节拍轻轻晃动。',
  path:[[19.16,231.15,1.72],[19.16,213.37,1.36],[41.83,213.37,1.16],
    [41.83,177.43,1.17],[78.1,177.43,1.85],[78.1,193.82,1.5],[76.98,197.2,1.5],
    [76.98,202.55,1.5],[78.29,207.11,1.6],[78.29,231.15,2.5]],
  pauses:[[34,213.37],[64,177.43],[77.56,205],[56,231.15],[23,231.15]]}
]

export function lane(path){
 const segments=[],L=path.length
 const radius=path.map((p,i)=>{
   const a=path[(i+L-1)%L],b=path[(i+1)%L]
   const t=Math.min(p[2],flat(a,p)*.495,flat(p,b)*.495)
   const move=q=>[mix(p[0],q[0],t/flat(q,p)),mix(p[1],q[1],t/flat(q,p))]
   return [move(a),move(b),t]
 })
 // Cubic with a circular tangent at a right-angled street junction.
 for(let i=0;i<L;i++){
   const p=path[i],[a,b,r]=radius[i],n=Math.ceil(r*28)+3
   const pole=q=>[mix(q[0],p[0],.552285),mix(q[1],p[1],.552285)]
   const v=pole(a),w=pole(b)
   for(let j=0;j<=n;j++){
     const t=j/n,u=1-t
     segments.push([0,1].map(k=>u*u*u*a[k]+3*t*u*(u*v[k]+t*w[k])+t*t*t*b[k]))
   }
 }
 const arc=[0]
 for(let i=0;i<segments.length;i++)arc.push(arc[i]+flat(segments[i],segments[(i+1)%segments.length]))
 segments.push(segments[0])
 return {segments,arc,length:arc.at(-1)}
}
const modulo=(s,n)=>s-Math.floor(s/n)*n
function point(c,d){
 const s=modulo(d,c.length),arr=c.arc
 let lo=0,hi=arr.length-1
 while(hi-lo>1){const i=(hi+lo)>>1;if(arr[i]>s)hi=i;else lo=i}
 const k=(s-arr[lo])/(arr[hi]-arr[lo]),a=c.segments[lo],b=c.segments[hi]
 return [mix(a[0],b[0],k),mix(a[1],b[1],k)]
}
export function sampleLane(c,d,offset=0){
 const p=point(c,d)
 const yaw=angle(point(c,d-.109),point(c,d+.109))
 return {p:offset?coords([p[0],p[1],0],yaw,0,offset).slice(0,2):p,yaw}
}
function near(c,p){
 let best=Infinity,d=0
 for(let i=1;i<c.arc.length;i++){
   const a=c.segments[i-1],b=c.segments[i],x=b[0]-a[0],y=b[1]-a[1]
   const u=clamp(((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y),0,1)
   const offset=Math.hypot(p[0]-a[0]-x*u,p[1]-a[1]-y*u)
   if(offset<best){d=mix(c.arc[i-1],c.arc[i],u);best=offset}
 }
 return d
}
const lengths={float:4,lion:2.7,band:2.7,lamps:2.7}
const labels={float:'花车',lion:'舞狮',band:'乐队',lamps:'灯舞'}
const verbs={float:'开花灯',lion:'抛绣球',band:'合奏',lamps:'送一盏'}
const formations={
 float:[['lantern',3.6,.52],['fan',2.21,-.49],['float',0,0],['fan',-2.34,.65],['drum',-3.75,-.41],['lantern',-5.04,.43]],
 lion:[['pearl',2.35,.08],['lion',0,0],['lion',-2.72,0],['drum',-4.89,.38],['cymbal',-6.33,-.46]],
 band:[['lantern',3.17,.38],['flute',1.55,-.58],['drum',0,.45],['cymbal',-1.54,-.47],['flute',-3,.47],['fan',-4.55,-.45]],
 lamps:[['lantern',2.84,0],['fan',1.39,0],['lantern',0,0],['flute',-1.48,0],['lantern',-3.09,0]]
}
function compile(spec,index){
 const c={...spec,...lane(spec.path),idx:index,height:lengths[spec.group],title:labels[spec.group],verb:verbs[spec.group],parts:formations[spec.group]}
 let beats=0
 const marks=spec.pauses.map(p=>near(c,p)).sort((a,b)=>a-b)
 c.stops=marks.map((s,i)=>{
   const length=(marks[i+1]??marks[0]+c.length)-s,solo=spec.group==='float'?16:spec.group==='lion'?16:12
   const ramp=spec.group==='float'?3:2
   const move=Math.max(8,Math.round((length/spec.speed*spec.bpm/60+ramp)/4)*4)
   const first=beats
   beats+=move+solo
   return {s,length,first,solo,ramp,move,stride:length/(move-ramp)}
 })
 c.period=beats*60/c.bpm
 c.beats=beats
 return c
}
export const circuits=specs.map(compile)
export function scheduleAt(c,time){
 const rate=c.bpm/60,beat=time*rate+c.phase
 const lap=Math.floor(beat/c.beats),now=beat-lap*c.beats
 let index=c.stops.length-1
 while(index>0&&c.stops[index].first>now)index--
 const s=c.stops[index],age=now-s.first,u=age-s.solo,r=s.ramp,last=s.move-u
 const stop=smooth((age+.01)/1.6)*smooth(-u/1.47)
 // Integral of the trapezoidal speed profile. Braking ends on beat one.
 const stride=u<0?0:u<r?u*u/(2*r):last<r?s.move-r-last*last/(2*r):u-r*.5
 const distance=lap*c.length+s.s+stride*s.stride
 const speed=clamp(Math.min(u,last)/r,0,1)*s.stride*rate
 return {time,beat,speed,stop,distance,atRest:u<0,index,soloBeat:age,remaining:(u<0?-u:last)/rate}
}
// Rim of the old tiled roof above the South Market. The hinges fold
// before the tips enter a low eave and unfurl again on the open square.
export function wingWidth(c,p){
  if(c.id!=='peacock')return 1.7
  const [x,y]=p
  const passage=smooth((x-2.7)/2.3)*smooth((15-x)/2.3)
  const east=smooth((x-9.3)/2.9)*smooth((y-78.89)/.41)
  const west=smooth((-x-13)/3)*smooth((y-79.94)/.56)
  return 1.7-.67*Math.max(passage,east,west)
}
export function marchersAt(c,m,city){
 return c.parts.map(([role,offset,bias],index)=>{
   const distance=m.distance+offset
   const {p,yaw}=sampleLane(c,distance,c.wide*bias)
   const isLion=role==='lion',isCart=role==='float'
   return {p:[p[0],p[1],city.height(...p)+.014],yaw,index,role,distance,
     radius:isCart?1.19:isLion?1.015:.396,height:isCart?3.86:isLion?2.32:role==='lantern'?2.72:role==='pearl'?2.26:1.87,
     variant:isLion&&offset<0?1-c.variant:c.variant,offset,clearance:isCart?wingWidth(c,p):undefined}
 })
}
