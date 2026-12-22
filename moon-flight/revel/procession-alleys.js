// Small lanterns on quieter paths that cannot take the wide festival carts.
import {add,angle,coords,flat,mix,smooth,wrap,clamp,tilt} from '../sim.js'
import {lane,sampleLane,scheduleAt} from './procession-roads.js'
import {freeCell} from '../grounds.js'
import {spectators,routePose} from './crowd-paths.js'
import {festivalWalkers} from './procession-neighbours.js'
import {waitingPlaces,inTheWay} from './procession-curb.js'
import {clearSight} from './sight.js'
import {foxDance,foxMusic} from './procession-foxfire.js'

const rounds=[
 ['plum','花灯街 · 铃巷',-145,[
   [-24.72,35.99,1.65],[-24.35,48.37,1.21],[-24.69,57.36,1.26],[-26.67,57.36,1.14],
   [-26.67,66.92,1.4],[-36.45,66.92,1.23],[-36.45,49.17,.82],[-35.55,47.73,.78],[-35.55,35.99,1.1]
 ]],
 ['pine','御殿 · 东阶',-23,[
   [16.42,48.21,2],[29.17,48.38,2.4],[26.71,57.19,2.1],[29.55,62.51,1.51],[29.03,67.42,2.11],
   [8.42,67.41,1.91],[8.91,60.36,2],[14.48,58.44,2.4]
 ]],
 ['drumgate','不夜京 · 南门',20,[
   [-16.85,86.47,1.6],[4.27,86.71,2.41],[4.02,95.74,1.3],[-2.02,95.56,2.15],[-2.15,89.1,1.45],
   [-8.4,89.44,1.54],[-12.97,87.79,1.06],[-16.85,87.83,.72]
 ]],
 ['citrus','西市 · 纸鸢巷',-16,[
   [-77.87,129.28,1.49],[-53.67,129.34,1.1],[-53.67,141.43,1.1],[-78.18,141.32,1.86]
 ]],
 ['brocade','锦灯横街 · 东廊',-11,[
   [41.5,153.94,1.1],[72.44,153.62,1.38],[72.59,158.25,1.63],[59.18,158.34,1.5],
   [48.56,158.69,1.02],[40.43,158.69,1.06],[40.43,155.99,.72]
 ]],
 ['garden','月白庭 · 花墙',-11,[
   [-40.65,153.24,1.06],[-18.59,153.78,1.55],[-18.59,165.64,1.23],[-40.61,165.73,1.07]
 ]],
 ['sea','北海堤 · 南廊',-27,[
   [-18.01,200.18,1.2],[-6.89,200.25,1.01],[-6.83,207.73,.82],[-7,212.14,.94],
   [-8.78,212.24,.91],[-18.12,212.24,1.04]
 ]]
]
const drums=[
 ['fan','霞樱汀 · 樱汀桥',-63,[
   [80.54,12.9,1.46],[80.04,10.73,1.05],[82.56,10.73,1.12],[81.99,13.52,1.48],[81.99,30.13,1.31],[80.54,30.13,1.28]
 ]],
 ['stars','望月楼 · 星仪回廊',-65,[
   [87.69,146.59,1.69],[101.92,146.59,1.6],[101.92,160.49,1.67],[87.69,160.49,1.9]
 ]],
 ['bells','北海堤 · 风铃长廊',-124,[
   [-48.12,230.56,1.25],[-5.24,230.56,1.25],[-5.24,233.04,1.27],[-48.12,233.04,1.27]
 ]],
 ['bridge','太鼓桥 · 西廊',-4,[
   [26.25,29.73,1.11],[35.56,29.73,1.63],[35.56,36.78,1.44],[15.77,36.78,1.07],[15.77,34.58,1.23],[18.54,35.56,.94],[26.25,35.56,1.1]
 ]],
 ['bubble','花汀 · 泡影桥头',-14,[
   [54.15,8.72,1.05],[57.35,8.43,.97],[57.73,4.91,1.34],[61.51,4.91,1.33],[61.51,11.04,1.43],[54.15,11.48,1.12]
 ]],
 ['boats','汐见亭 · 莲灯栈桥',-15,[
   [-103.68,94.33,1.68],[-97.52,94.33,1.51],[-97.52,119.47,1.72],[-103.68,119.47,1.62],[-103.68,114.48,1.21],
   [-104.56,111.21,1.55],[-104.56,102.8,1.45],[-103.68,99.51,1.13]
 ]],
 ['glade','北廊东巷 · 鸟钟长廊',-14,[
   [56.48,211.97,1.43],[63.1,211.97,1.28],[65.61,213.19,1.31],[71.36,213.17,.78],
   [72.87,212.94,.72],[75.21,212.94,1.11],[75.21,214.32,1.09],[65.43,214.32,1.22],
   [63.75,213.57,1.14],[56.48,213.57,1.27]
 ]]
]
const parasols=[
 ['cloud','登云南廊 · 浮云渡',-19,[
   [87.5,54.97,0.91],[87.5,56.2,0.7],[87.98,57.68,0.82],[88.28,59.13,0.87],[87.55,60.71,0.68],
   [87.98,62.53,1.14],[87.99,66.93,0.57],[87.5,67.97,0.59],[87.5,69.23,0.92],[88.7,69.23,0.86],
   [88.7,67.97,0.58],[88.52,67.1,0.42],[88.52,62.36,1.09],[87.64,60.77,0.63],[88.58,59.14,0.86],
   [88.55,57.04,0.51],[88.69,56.25,0.45],[88.69,54.97,0.84]
 ]],
 ['loom','锦灯横街 · 织光巷',-14,[
   [54.75,128.46,0.84],[57.35,128.45,0.56],[58.71,128.31,1.1],[58.71,129.83,1.2],[57.26,129.29,0.54],
   [55.17,130.13,0.98],[44.47,130.16,1.2],[44.47,128.92,1.14],[51.69,128.92,1.1],[52.61,127.57,1.07],
   [52.54,119.09,1.11],[51.44,117.74,0.89],[51.43,109.2,1.15],[52.62,109.2,1.01],[52.53,112.97,0.93],
   [53.4,115.49,1.17],[53.35,127.6,0.75]
 ]],
 ['lotus','月白西庭 · 莲灯阶',-106,[
   [-81.42,179.85,1.63],[-80.49,182.55,1.12],[-80.56,185.56,1.23],[-79.4,185.56,1.32],[-79.72,177.91,1.74],
   [-76.91,173.05,1.94],[-76.95,168.32,1.47],[-73.84,165.04,1.8],[-74.31,162.26,1.63],[-77.15,160.01,1.7],
   [-77.25,146.38,1.95],[-79.96,146.4,1.86],[-79.85,153.58,1.74],[-81.11,157.44,1.56],[-79.85,165.66,1.88],
   [-81.47,169.13,1.69]
 ]]
]
const {min,max,abs}=Math
export const trioLanes=rounds.concat(drums,parasols).map(([id,area,phase,path],idx)=>{
  const fox=idx>=rounds.length+drums.length,tanuki=!fox&&idx>=rounds.length
  const c={...lane(path),id:(fox?'fox-':tanuki?'tanuki-':'cats-')+id,key:id,tanuki,fox,area,phase,bpm:120,idx}
  const n=c.length>52?3:2,length=c.length/n,move=4*Math.ceil((length/.51+2)/4),solo=9
  c.beats=n*(solo+move)
  c.period=c.beats*.5
  c.stops=Array.from({length:n},(_,i)=>({s:(i+.39)*length,length,first:i*(solo+move),
    move,ramp:2,stride:length/(move-2),solo}))
  return c
})

// Integral of a speed envelope. Tapping the leader never teleports the tail
// around a corner. Once the cats have waved, they resume the same footfall.
function offset(reply,time){
  if(!reply)return {delay:0,held:0,release:0,age:99}
  const age=max(0,time-reply.time)
  const r=reply.fade,n=reply.combo?4.21:2.36,e=.68
  const brake=min(age,r),accel=clamp(age-n,0,e)
  const delay=min(age,n)-(1-reply.start)*brake*(1-brake/(2*r))+accel-accel*accel/(2*e)
  return {delay:delay+reply.delay,held:mix(reply.start,1,brake/r)-accel/e,release:smooth(accel/e),age}
}
export function sampleTrio(c,time,city,reply){
  const {delay,held,age,release}=offset(reply,time)
  const step=scheduleAt(c,time-delay)
  const speed=step.speed*(1-held),stop=max(step.stop,smooth(held))
  const members=[0,1,2].map((index)=>{
    const distance=step.distance-index*1.37
    const q=sampleLane(c,distance)
    const p=[...q.p,city.height(...q.p)+.017]
    const lag=!reply?0:((index-reply.index+3)%3)*.172
    const responding=age>=lag&&age-lag<5.23
    const facing=responding?wrap(angle(p,reply.ear)-q.yaw):0
    const swivel=mix(reply?.from[index]||0,clamp(facing,-116,116),smooth((age-lag)/.58))
    const yaw=q.yaw+swivel*(1-release)
    return {id:c.id,index,variant:(index+c.idx)%3,seed:c.idx*11+index*37+7,
      p,yaw,distance,speed,time,stop,beat:time*2+c.phase,
      age:responding?age-lag:99,combo:responding&&reply.combo,side:facing<0?-1:1}
  })
  const {p,yaw}=members[1]
  const m={route:c,id:c.id,kind:c.fox?'fox':c.tanuki?'tanuki':'kittens',group:'trio',
    aim:add(p,[0,0,c.fox?1.24:.72]),beat:members[1].beat,place:c.area,
    name:c.fox?'狐火伞舞':c.tanuki?'豆狸腹鼓队':'招福猫灯队',
    verb:c.fox?'接狐火':c.tanuki?'敲腹鼓':'招招手',
    tone:c.fox?'#ffb995':c.tanuki?'#b4ed9a':'#ffcb82',
    height:c.fox?1.64:1.21,p,yaw,stop,soloBeat:step.soloBeat,members,age,combo:!!reply?.combo&&age<5,distance:step.distance,speed,time}
  return c.fox?foxDance(m,reply):m
}

// For the optional photo guide, choose a nearby place on the pavement.
// The trio must be visible and still have space to walk past the viewer.
export function alleySeat(city,m,stands=[]){
  let best=null,score=-Infinity
  const queue=waitingPlaces(city,m.p,m.time,stands,8)
  const moving=[]
  for(const w of festivalWalkers)if(flat(w.center,m.p)<w.radius+8){
    for(const dt of [0,.91,1.82,2.73])moving.push(routePose(w,m.time+dt).p)
  }
  const road=[]
  for(let i=-2;i<=8;i+=.32)road.push(sampleLane(m.route,m.distance+i).p)
  for(const yaw of [43,-43,54,-54,32,-32,69,-69,21,-21,89,-89,125,-125,160,-160]){
    for(const r of [3.83,3.24,4.32,2.78,4.88,5.3]){
      const seat=coords(m.p,m.yaw+yaw,r).slice(0,2)
      if(!freeCell(city,...seat))continue
      const z=city.height(...seat),eye=[...seat,z+1.57]
      if(abs(z-m.p[2])>.39||!city.airFree(...eye))continue
      const gap=min(...road.map(p=>flat(p,seat)))
      if(gap<.96||m.members.some(a=>flat(a.p,seat)<1.89))continue
      let rating=2*min(2.41,gap)-abs(41-abs(yaw))*.036-abs(r-3.81)
      if(stands.some(a=>flat(a.p,seat)<max((a.radius||.5)+.55,5.39)))rating-=6
      if(spectators.some(a=>flat(a.p,seat)<1.18))rating-=9
      if(rating<=score)continue
      for(const a of m.members){
        if(stands.some(s=>!s.floor&&inTheWay(s.p,seat,a.p,(s.radius||.5)+.23)))rating-=11
        if(queue.some(q=>inTheWay(q,seat,a.p)))rating-=6.43
        if(moving.some(q=>inTheWay(q,seat,a.p)))rating-=1.08
        if(!clearSight(city,eye,add(a.p,[0,0,.74])))rating-=17
        if(!clearSight(city,eye,add(a.p,[0,0,.22])))rating-=3
      }
      if(rating<=score)continue
      score=rating
      best={seat,p:m.p,place:m.place,kind:m.kind,yaw:angle(seat,m.p),pitch:-tilt(eye,add(m.p,[0,0,.76]))}
    }
  }
  return best
}

export class AlleyTroupes{
  constructor(city){this.city=city;this.clear()}
  clear(){this.teams=[];this.calls=new Map();this.time=-1}
  update(t,p){
    if(this.time===t&&this.teams.length)return
    this.time=t
    this.teams=trioLanes.map(c=>sampleTrio(c,t,this.city,this.calls.get(c.id)))
  }
  call(team,index,p){
    const old=this.calls.get(team.id),q=offset(old,this.time)
    const from=team.members.map(a=>wrap(a.yaw-sampleLane(team.route,a.distance).yaw))
    const reply={time:this.time,index,ear:p.slice(),delay:q.delay,start:q.held,from,
      combo:q.age<2.3,fade:max(.003,.38*(1-q.held))}
    this.calls.set(team.id,reply)
    return reply
  }
  listen(p,dt,play,calm=false){
    if(!(dt>0&&dt<.21))return
    for(const m of this.teams){
      const d=flat(p,m.p)
      if(d>11.4||abs(p[2]-m.p[2])>2)continue
      const ring=m.soloBeat/2
      if(m.age>5&&(calm||ring>2||d>7.5))continue
      if(!clearSight(this.city,add(p,[0,0,1.59]),add(m.p,[0,0,.76])))continue
      const cross=(age,when)=>age>=when&&age-dt<when
      const gain=smooth((11.4-d)/7)
      if(m.route.fox){
        foxMusic(m,dt,play,gain,calm)
        continue
      }
      if(m.route.tanuki){
        const first=m.members[this.calls.get(m.id)?.index??0]
        if(m.age>5){
          const beat=Math.floor(m.beat)
          if(m.beat-beat<dt*2)play('drumTap',beat%2?1:0,m.members[Math.abs(beat%3)],.26*gain)
        }else if(m.combo){
          for(const t of [.18,.33,.48])if(cross(m.age,t))play('drumTap',t===.48?0:1,first,.62*gain)
          for(let j=0;j<3;j++){
            if(cross(m.age,.98+.23*j))play('starlit',1+2*j,first,.73*gain)
            if(cross(m.age,2.96+.41*j))play(j===2?'clink':'bubble',0,first,.49*gain)
          }
        }else{
          for(const t of [.84,1.31])if(cross(m.age,t))play('drumTap',t===.84?0:1,first,.65*gain)
        }
        continue
      }
      for(const a of m.members){
        if(a.age<5){
          if(cross(a.age,.33))play('bell',a.variant*2,a,.54*gain)
          if(a.combo&&cross(a.age,1.17))play('clink',0,a,.34*gain)
        }else if(m.age>5&&cross(ring,.51+.36*a.index))play('bell',a.variant*2,a,.207*gain)
      }
    }
  }
  near(p,r=5.7){
    let found=null
    for(const m of this.teams){
      if(flat(m.p,p)>r+1.52||abs(m.p[2]-p[2])>1.43)continue
      for(const a of m.members){
        const d=flat(a.p,p)
        if(d>=r||!clearSight(this.city,add(p,[0,0,1.57]),add(a.p,[0,0,.72])))continue
        found=m;r=d
      }
    }
    return found
  }
}
