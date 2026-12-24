import {coords,flat,angle,smooth,wrap,clamp} from '../sim.js'
import {shows} from './program.js'

// Coordinates are surveyed on the existing navigation grid. A signed spacing
// adds a companion on a parallel path. Neither lane moves when the pair turns.
const lanes=[
  // Sea gate, approach, stairs and the pavilion walks.
  ['海上鸟居','lamp', .87, .72,-77, .72,-54],
  ['海上鸟居','sleeve',0,-1.37,-57,-1.37,-74],
  ['海上参道','fan',-.83,-.64,-50,-.64,-30],
  ['表参道','lamp',0,1.43,-29,1.43,-13],
  ['表参道','bag',.83,-1.8,-22,-1.8,-4],
  ['和伞参道','shade',0,1.68,-8,1.68,13],
  ['和伞参道','lamp',-.87,-1.07,-2,-1.07,7,-2.11,15],
  ['灯影长廊','fan',0,6,-11.18,33,-11.18],
  ['听雨间','sleeve',-.82,38,-11.6,52.34,-11.6],
  ['观池间','lamp',0,43,-46,43,-32,43,-17],
  ['镜水间','fan',.8,42.74,-7,42.74,8],
  ['花汀','bag',0,48,8.01,68,8.01],
  ['东岸石阶','lamp',0,58,10.5,58,27.3],
  ['樱汀桥','shade',0,81.26,16.05,81.26,31.8],
  ['霞樱汀','fan',-.86,69,42.15,83,42.15],
  ['登云南廊','bag',0,87.78,46,87.78,72],
  ['樱雪间','lamp',0,74.15,-35.2,84.3,-35.2],
  ['两人席','fan',0,66.25,-7,73.5,-7],
  // Lantern street, its two cross-streets and the route across the bridge.
  ['花灯街','shade',.91,-4.52,15,-4.52,22,-3.96,26.5],
  ['花灯街','fan',0,3.6,14.3,3.6,25.4],
  ['花灯街','lamp',-.85,-2.84,36.7,-2.84,49.5],
  ['花见茶屋','bag',0,3.87,37.9,3,44.2,3,49.7],
  ['花见茶屋','fan',0,-25.6,37,-10.2,37],
  ['御殿外廊','lamp',.83,-45.8,24.93,-23,24.93],
  ['御殿外廊','fan',0,-18.3,23.75,-6.9,23.75],
  ['八千代之间','sleeve',0,-54.2,20.1,-54.2,33.2],
  ['东岸樱堤','bag',.83,6.3,24.71,27.7,24.71],
  ['太鼓桥','fan',0,29.1,29.53,41.7,29.53],
  ['太鼓桥','lamp',0,53.3,30,59.3,30],
  ['渡船夜市','lamp',-.84,-35.04,49.6,-35.04,74.3],
  ['渡船夜市','shade',0,-33.6,57.8,-17.2,57.8],
  ['月夜见中门','lamp',0,1.35,51.1,1.35,71.8],
  ['月夜见中门','bag',.84,7.1,57,24.6,57],
  ['月夜见中门','fan',0,-24.5,50,-7,51],
  // A busier succession of pairs under the high-street shopfronts.
  ['不夜京南门','fan',-.84,-2.56,70,-2.56,88],
  ['不夜京南门','shade',0,2.6,74,3.06,88,3.06,96],
  ['不夜京','lamp',.89,-2.82,90,-2.82,99],
  ['不夜京','sleeve',0,2.7,110.2,2.91,124.8],
  ['不夜京','shade',.95,-4.5,110.7,-4.5,122.7],
  ['不夜京','fan',0,6.89,109,6.89,124.5],
  ['不夜京','lamp',-.88,-2.36,124.9,-2.36,141.4],
  ['不夜京','fan',0,2.46,127.2,2.46,147.8],
  ['樱茶寮','bag',0,-6.45,138.3,-6.45,154.2],
  ['星图书房','lamp',0,6.53,135.6,6.53,150.8],
  ['宵音阁','shade',.94,-3.9,148.8,-3.22,159,-3.22,172],
  ['灯市北街','bag',0,3,154.4,3,173.8],
  ['灯市北街','lamp',-.86,4.9,176.2,4.9,202],
  ['灯市北街','fan',0,-2.15,174,-2.15,199.2],
  ['北城尽头','lamp',.91,-3.74,204.1,-3.74,227],
  ['北城尽头','sleeve',0,2.88,205,2.88,226.8],
  ['风铃长廊','fan',0,-24,233.32,-6.85,233.32],
  ['风铃长廊','lamp',.82,6.94,234.11,27.3,234.11],
  // West and east lanes, courtyard, outer galleries and the high tower.
  ['南城横街','bag',-.89,-29.8,79.1,-10.7,79.1],
  ['南城横街','fan',0,12.86,79.1,41.65,79.1],
  ['樱渡南阶','lamp',0,-98.2,94.96,-78.6,94.96],
  ['樱渡北阶','bag',0,-81.43,118.83,-99.6,118.83],
  ['西市','shade',0,-66,105.62,-38,105.62],
  ['西市','lamp',.82,-54,109,-54,121.1],
  ['西市','bag',0,-32,105.92,-9.24,105.92],
  ['月白庭','lamp',0,-59.9,159.33,-52.3,159.33],
  ['月白庭','fan',.84,-40.1,153.83,-19.1,153.83],
  ['锦灯市','shade',0,41.46,159.21,61.55,159.21],
  ['锦灯市','bag',0,29.7,153.5,49.7,153.5],
  ['东市','lamp',0,19.3,105.56,43.97,105.56],
  ['东市','fan',0,53,98.4,53,124.2],
  ['登云南阶','fan',0,88,94.3,88,134],
  ['登云北阶','lamp',0,87.82,173.4,87.82,212.3],
  ['望月楼','sleeve',0,88.12,144.8,88.12,151.26],
  ['天渡栈桥','lamp',0,97.07,153.43,104.12,153.43],
  ['北海堤','shade',.95,-63.56,233.86,-45,233.86],
  ['北海堤','lamp',0,51.4,233.62,77.6,233.62],
  // The lantern walks follow the same shallow shelf as each waterside seat.
  // Keep its centre clear so an arriving visitor sees the full show.
  ['西汀',['lamp','lamp'],.91,-24.41,-61.73,-20.78,-56.02,-18.1,-50.75],
  ['西汀','lamp',.92,-35.88,-59.37,-35.12,-53.7,-29.2,-47.5],
  ['东汀',['lamp','lamp'],-.94,13.14,-45.55,10.47,-39.25,7.68,-35.69],
  ['东汀','lamp',.94,26.07,-42.56,29.42,-38.2,29.49,-31.71],
  ['汐见亭','lamp',0,-104.13,93.8,-104.13,120.6],
  ['汐见亭','fan',.84,-107.31,91.86,-107.31,96.03],
  ['汐见亭','bag',.88,-107.36,117.79,-107.36,121.97],
  ['望月台',['lamp','lamp'],.92,-80.16,234.4,-72.46,234.4],
  ['望月台','lamp',.94,-76.74,216.4,-76.74,227.2],
  ['鱼灯码头',['lamp','wand'],.89,-77.28,80.22,-69.19,80.22],
  ['鱼灯码头',['lamp','fan'],-.89,-58.16,80.14,-41.41,80.14],
  // Stagger colors and arrivals. Turn beside each display to keep the view clear.
  ['东北高廊',['lamp','fan'],.98,78.02,179.6,78.02,192.31,77.88,197.31],
  ['东桥头','fan',0,21.5,62.83,28.54,62.68,32.99,62.16],
  ['西侧水榭','fan',0,-22.81,21.86,-22.81,8.32],
  ['东市北铺','sleeve',0,68.8,94.24,55.86,94.24],
  ['西北城楼','shade',0,-78.18,212.5,-78.18,199,-78.29,192.15],
  ['东桥头',['wand','lamp'],.91,35.81,77.41,35.81,68.95,35.17,66.52],
  ['西市绫巷','sleeve',0,-23.06,94.5,-34.21,94.5],
  ['东北高廊','shade',0,78.12,218.47,78.12,206.58,78.64,201.93],
  ['西北城楼','fan',0,-57.11,189.82,-70.97,189.82],
  ['东南汀',['lamp','wand'],.96,7.42,-74.38,13.79,-74.38,16.74,-74.71],
  ['西市檐下',['bag','wand'],1.04,-18.13,81.74,-17.95,87.42,-17.17,88.51],
  ['西市绫巷',['lamp','fan'],.92,-56.75,94,-54.17,94,-47.47,94.39],
  ['东市南横街','lamp',0,24.82,81.06,37.12,81.06,43.84,82.82,45.56,82.63],
  ['东市南横街',['fan','bag'],-.96,69.82,79.11,49.61,79.06,48.98,79.31],
  ['西市绫巷','bag',0,-41.68,104.05,-41.68,95.68],
  ['东市北铺','lamp',0,38.98,94.02,51.32,94.02],
  ['西北城楼',['lamp','wand'],.96,-80.1,168.77,-80.1,174.86],
]

export function compile([zone,prop,gap,...xy],index) {
  const base=[]
  for(let i=0;i<xy.length;i+=2) base.push([xy[i],xy[i+1],0])
  const yaw=angle(base[0],base.at(-1))
  const speed=.73+(index*137%101)*.0031, hold=2.2+(index*17%11)*.21
  const distances=[0]
  for(let i=1;i<base.length;i++) distances.push(distances[i-1]+flat(base[i-1],base[i]))
  const length=distances.at(-1),travel=length/speed+.7, period=2*(travel+hold)
  const start=period*((index*.61803399+.32)%1)
  return (gap ? [0,gap] : [0]).map((offset,j)=>{
    const points=base.map(p=>coords(p,yaw,0,offset).slice(0,2))
    const look=Array.isArray(prop)?prop[j]:j ? (index%3 ? 'fan' : 'bag') : prop
    const center=[(points[0][0]+points.at(-1)[0])*.5,(points[0][1]+points.at(-1)[1])*.5]
    const radius=Math.max(...points.map(p=>flat(center,p)))
    return {id:zone+index+'-'+j,zone,points,distances,travel,period,length,speed,hold,
      prop:look,seed:index*7+13*j+3,start:start-j*(.31+index%4*.13),
      mate:j ? -gap : gap, center, radius}
  })
}
export const walkers=lanes.flatMap(compile)

// Accelerate for 0.7 s, cruise, then settle both feet before turning to wait.
// The sampled distance doubles as the gait clock: lag cannot slide a planted foot.
export function routePose(w,t) {
  const phase=(t+w.start+w.period)%w.period, half=w.period*.5, back=phase>=half
  const u=phase%half, remaining=w.travel-u
  const progress=clamp(Math.min(u,remaining)/.7,0,1)
  const distance=u<.7 ? w.speed*u*u/1.4 :
    remaining>.7 ? w.speed*(u-.35) : w.length-w.speed*Math.max(0,remaining)**2/1.4
  const s=back ? w.length-distance : distance
  let i=1
  while (i+1<w.distances.length && s>w.distances[i]) i++
  const a=w.points[i-1],b=w.points[i]
  const q=(s-w.distances[i-1])/(w.distances[i]-w.distances[i-1])
  const p=[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q]
  let yaw=angle(a,b)
  if(i+1<w.points.length && s>w.distances[i]-.63)
    yaw+=wrap(angle(b,w.points[i+1])-yaw)*.5*smooth((s-w.distances[i]+.63)/.63)
  if(i>1 && s<w.distances[i-1]+.63)
    yaw+=wrap(angle(w.points[i-2],a)-yaw)*.5*smooth((w.distances[i-1]+.63-s)/.63)
  if(back) yaw+=180
  const wait=smooth((-remaining/w.hold-.04)/.92)
  const turn=(w.mate ? Math.sign(w.mate)*(back ? -1 : 1) : (w.seed%2 ? -1 : 1))
  yaw+=turn*180*wait
  return {p,yaw,amount:progress,distance,wait:Math.sin(wait*Math.PI)}
}

// Local right and depth. The narrow lion bridge and the river platform only
// have space on the approach from behind the seated camera.
const groups={
  drum:[[-2.92,-1.21],[-3.41,-2.02],[2.94,-1.28],[3.42,-2.01],[2.41,-2.65]],
  fan:[[-3.28,-.63],[-3.81,-1.34],[3.17,-1.29],[3.91,-.82],[3.19,-2.73]],
  flute:[[-4.58,-6.14],[-3.69,-6.24],[-2.64,-6.73],[2.27,-7.38]],
  umbrella:[[-3.24,-.68],[-3.9,-1.37],[-2.81,-1.93],[-3.75,-2.56],[3.28,-.73],[4.16,-1.05],[3.26,-1.93],[3.92,-2.64]],
  koto:[[-2.74,-.95],[-3.61,-1.31],[2.09,-1.41],[2.61,-2.84]],
  poi:[[-3.53,-.81],[-4.41,-.84],[-3.2,-1.92],[-4.03,-2.38],[3.64,-.83],[4.53,-.87],[3.26,-1.93],[4.21,-2.12],[3.49,-3.26]],
  bells:[[-3.18,-.87],[-4.05,-1.29],[-3.02,-2.39],[3.14,-.83],[4.03,-1.33],[3.02,-2.67]],
  orrery:[[-3.27,-1.04],[-4.1,-1.45],[-3.34,-2.25],[3.33,-.89],[3.95,-1.65],[3.26,-2.26]],
  lion:[[-1.38,-4.31],[-1.41,-5.27],[1.45,-4.38],[1.34,-5.3]],
  // Two clusters at each viewpoint, only visible in the walking camera.
  hanabi:[[-2.8,-5.9,'lamp'],[-3.6,-5.23,'fan'],[-3.95,-6.35,'wand'],
    [3.07,-4.75,'wand'],[4.28,-4.8,'lamp'],[4.64,-6.02,'sleeve']],
  boats:[[-7.62,-6.32,'lamp'],[-7.88,-5.32,'fan'],[-6.6,-5.51,'sleeve'],
    [-2.22,-9.64,'lamp'],[-1.26,-9.53,'bag'],[-1.26,-8.37,'fan']],
  dragon:[[-9.23,-6.55,'wand'],[-9.38,-5.53,'lamp'],[-8.21,-5.95,'fan'],
    [-11.79,-6.12,'wand'],[-10.93,-6.63,'lamp'],[-11.01,-7.66,'sleeve']],
  caravan:[[-2.64,-.61,'fan'],[-3.64,-.77,'lamp'],[-3.05,-1.63,'wand'],
    [2.84,-1.51,'bag'],[3.28,-.65,'lamp'],[4.23,-.86,'sleeve']],
  skywrite:[[-3.61,-7.23,'wand'],[-4.55,-7.36,'lamp'],[-5.69,-7.14,'wand'],
    [2.47,-7.12,'fan'],[3.41,-7.26,'wand'],[4.29,-7.11,'lamp']],
  fountain:[[-4.33,-9.33,'lamp'],[-3.34,-9.32,'fan'],[-4.11,-10.28,'wand'],
    [2.74,-10.45,'wand'],[3.62,-10.06,'bag'],[3.85,-8.9,'lamp']],
}
export const spectators=shows.flatMap((stage,i)=>(groups[stage.id]||[]).map(([x,y,prop],j)=>{
  const p=coords(stage.p,stage.yaw,y,x).slice(0,2)
  const seed=182+i*17+j*11
  return {stage,id:stage.id+j,seed,p,yaw:angle(p,stage.p),prop:prop||['fan','lamp','wand','sleeve'][seed%4]}
}))
