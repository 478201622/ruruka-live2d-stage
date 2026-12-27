import {gallery,claimPin,finishRange,drawSlip} from './inputs.js'
import {ease,portrait,look} from './lens.js'
import {project} from '../sky.js'
import {rangeSite} from '../revel/range-site.js'
import {rackPlane,rangeCamera} from '../town/range-ray.js'
import {rangeTargets} from '../stalls/shooting.js'
import {marketSites,marketCamera} from '../stalls/registry.js'
import {mix} from '../sim.js'

function aim(s){
 const {sky:{water,town},screen:{moment},w}=s
 s.rack=rangeSite(town.paths)
 w.place(s.rack.p,s.rack.facing)
 s.game=gallery()
 water.equip(0)
 water.rangeBoard(rackPlane(s.rack),null)
 moment.className='reticle'
 s.release=()=>{
   s.closed=true
   moment.hidden=true;moment.className=''
   water.rangeAim(null);water.rangeBoard(null,null);water.stow()
   town.setRange(null)
 }
}
function volley(s){
 const {game,sky:{town,water},t,rack}=s
 // Jumping over a shot replays only the input at that time. During
 // playback the jet actually has to reach the rack from the nozzle.
 if(s.jumped){
   while(t>=game.next+.16)game.score(game.next+.16,game.aim(game.next))
 }
 const target=game.aim(t)
 const update=()=>{
   s.result=game.purse
   town.setRange({active:true,time:t,focus:target.slot,targets:rangeTargets(game.round,t)})
 }
 update()
 s.aim=rack.toWorld(target.x,target.z)
 water.rangeAim(t>21?null:s.aim)
 if(!s.waiting&&t>=game.next&&!s.jumped){
   s.waiting=water.rangeShot(s.aim,hit=>{
     if(s.closed)return
     s.waiting=false
     const event=game.score(s.t,hit)
     town.rangePulse(event)
     if(event.down)s.sound.play(event.slot===6?'finish':'bell',game.round.shots%3)
     s.result=game.purse
   })
 }
}
function marker({screen,sky,game,aim,t}){
 const {moment}=screen,point=project(sky.view,aim)
 moment.hidden=!point||game.round.shots>=5
 if(moment.hidden)return
 moment.style.left=point.x+'px';moment.style.top=point.y+'px'
 moment.classList.toggle('shot',t-(game.round.log.at(-1)?.t??-1)<.45)
}
function rangeHint({game,t}){
 const {shots,log}=game.round
 if(game.purse.capsule)return '命中！　星轨扭蛋券　+1'
 const event=log.at(-1)
 const caption=event?.hit&&t-event.t<1.54?event.name+(event.down?'　✓':'　再来一发'):
   shots<2?'试试下排的靶子':shots<4?'跟住移动的狐面':'等扭蛋券竖起来'
 return (5-shots)+' 发　·　'+caption
}
function counter(s){
 const {sky:{town},w}=s
 s.site=marketSites(town.paths).capsule
 w.place(s.site.p,s.site.facing)
 s.result=s.previous??finishRange()
 s.release=()=>town.setMarket(null)
}
function turn(s,quiet){
 s.result=claimPin(s.result)
 if(!s.result.head)return
 s.w.gesture('point')
 const {town}=s.sky
 town.setMarket({active:'capsule',time:5})
 town.marketPulse({key:'capsule',item:s.result.head})
 if(!quiet)s.sound.play('ready')
}
function pin(s){
 const purse=s.result=s.previous??claimPin()
 s.sky.setPrizes(purse)
 s.release=()=>s.sky.setPrizes(null)
}
function shrine(s){
 s.site=marketSites(s.sky.town.paths).fortune
 s.w.place(s.site.p,s.site.facing)
 pin(s)
 const done=s.release
 s.release=()=>{s.sky.town.setMarket(null);done()}
}
function shake(s,quiet){
 const {purse,sign}=drawSlip(s.result)
 s.result=purse;s.sign=sign
 s.sky.town.marketPulse({key:'fortune',fortune:s.sign,item:s.sign})
 s.w.gesture('point')
 if(!quiet)s.sound.play('pin')
}
export const targets=[
 {at:240,p:[-24,52.1],yaw:286,enter:s=>{s.rack=rangeSite(s.sky.town.paths)},landmark:'渡船夜市　·　水枪射靶',cues:[[2.6,'point']],
  camera:({f,u})=>portrait(f,u,[309,3.65,1.31,.3,46,-.19],[285,2.74,1.04,.19,47,.56])},
 {at:246,enter:aim,before:volley,after:marker,label:rangeHint,
  camera:({rack,ratio,t})=>{
    const cam=rangeCamera(rack,ratio)
    const u=ease(t,7,11)-ease(t,20,24)
    cam.fov-=8.3*u
    cam.pitch+=u*2
    return cam
  }},
 {at:272,p:[-23.86,53.49],yaw:90,landmark:'带上扭蛋券　·　去隔壁的摊位',
  enter:s=>{s.result=s.previous},
  input:({t})=>({forward:t<2.48?.69:0}),
  camera:({f,u})=>portrait(f,u,[64,2.47,1.1,.2,47,.44],[99,2.56,.85,.23,45,-.49])},
 {at:279,enter:counter,cues:[[5,turn],[7.46,({sound},quiet)=>{if(!quiet)sound.play('finish')}]],
  before:({sky,t})=>sky.town.setMarket({active:'capsule',time:t}),
  label:({t,result})=>t<5?'星軌ガチャ　·　投入扭蛋券':t<6.36?'转动把手':result.head?'获得　·　夜樱发夹':'星軌ガチャ',
  camera:({site,ratio,t})=>{
    if(t<4.2)return marketCamera(site,ratio)
    const u=ease(t,4.2,9.9)
    return look(site.toWorld(.82+.39*u,1.24,-2.18),site.toWorld(.15,.84,-.42),mix(44,34,u))
  }},
 {at:286.64,p:[-21.16,52.45],yaw:180,enter:pin,cues:[[.32,'peace']],
  landmark:'戴上夜樱发夹',
  camera:({f,u})=>portrait(f,u,[18,2.18,.22,.35,40,.19],[-4,1.88,.17,.43,39,-.04])},
 {at:289.48,enter:shrine,cues:[[.70,shake]],
  before:({t,sky,sign})=>sky.town.setMarket({active:'fortune',fortune:sign,count:sign?1:0,time:t}),
  label:({t})=>t<1.57?'おみくじ処　·　摇一支签':t>=8.85?'小吉　·　甜点券 ＋1':'',
  camera:({site,ratio,t})=>t<1.63?marketCamera(site,ratio):
    look(site.toWorld(.78+.41*ease(t,2,10),1.91,-2.56),site.toWorld(-.60,1.36,-.32),44)}
]
