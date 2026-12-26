import {shows,seatAt} from '../revel/program.js'
import {shortcut} from '../revel/touch.js'
import {around,ease,portrait} from './lens.js'

// Use the performance's own beat counter. Joins are the same local taps
// as on a walk. A seek rebuilds only the remaining visual response.
function stage(id,offset=0){
 const show=shows.find(q=>q.id===id)
 return {
   p:seatAt(show),yaw:show.yaw,
   enter(s){
     const {town}=s.sky
     s.show=show
     town.reel.select(show);town.reel.start()
     s.release=()=>town.reel.select(show)
   },
   before({sky:{town},t,absolute},dt){
     town.prefer(show)
     town.reel.age=offset+Math.max(0,t-dt)
     town.reel.time=absolute-dt
   }
 }
}
function tap(at){
 return [at,(s,quiet)=>{
   const {sky:{town},show}=s
   const feature=shortcut(show,town.reel.serial)
   if(!quiet)town.join(show,{feature})
   else{
     const effect=town.reel.touch(feature.kind,feature)
     effect.age=Math.max(0,s.target-at-.12)
   }
 }]
}
const beat=n=>60*n/112
export const parade=[
 {at:360,...stage('drum'),landmark:'海上舞殿　·　赤狐太鼓',
  cues:[[2,'point'],[beat(31)-1.235,'@fireworks'],tap(beat(31)),tap(beat(32)),tap(beat(33))],
  camera:({f,show,t})=>{
    if(t<7.65)return around(show.p,20-16*ease(t,0,8),6.57-.096*t,1.61-.084*t,1.17,45,-.39)
    if(t<14.8)return around(show.p,-38+2.7*(t-7.65),3.54-.081*(t-7.65),.61,.97,42)
    if(t<17.97)return portrait(f,ease(t,14.8,18),[122,2.88,.16,.21,42,.23],[101,2.78,.24,.13,42,.41])
    return around(show.p,-11+2.66*(t-18),7.5+.15*(t-18),1.45,1.83,47,.12)
  }},
 {at:385,...stage('fan',6.6),landmark:'霞樱汀　·　白鹤双扇舞',
  cues:[[2,'wave'],tap(4.51),tap(6.26),[9,'@sakura'],tap(10.89)],
  camera:({show,t})=>t<8.5?around(show.p,31-1.23*t,4.27-.13*t,.72,1.16,45):
    around(show.p,-38+1.87*(t-8.5),4.25+.045*(t-8.5),.51,1.09,47,.28)},
 {at:401,...stage('whale',14),landmark:'流灯浅湖　·　星海鲸游',
  cues:[[4,'point'],tap(6.23),tap(8.08),tap(10.21),[14,'wave']],
  camera:({show,t})=>{
    if(t<8.8)return around(show.p,125+3.36*t,10.69-.26*t,1.79-.063*t,1.43,43,-.36)
    const jump=ease(t,11,15)-ease(t,16,19)
    return around(show.p,159-2.55*(t-8.8),9.1+.12*(t-8.8),1.13,1.66+1.04*jump,43)
  }}
]
