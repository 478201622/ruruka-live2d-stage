import {look,portrait,ease} from './lens.js'
import {blend,smooth} from '../sim.js'
import {pondSites,pondWaterCam} from '../revel/pond-sites.js'
import {paint} from '../stalls/paint.js'
import {target,time} from '../stalls/scoop.js'
import {demonstrateScoop,landCatch} from './inputs.js'
import {blankPond} from '../town/ledger.js'

function poolView(s){
 const canvas=document.createElement('canvas')
 canvas.width=1400;canvas.height=820
 const pool=s.screen.moment
 pool.replaceChildren(canvas);pool.className='basin';pool.hidden=false
 s.play=demonstrateScoop()
 s.beforeFish=canvas.getContext('2d')
 s.release=()=>{pool.hidden=true;pool.style.opacity='';pool.className='';pool.replaceChildren()}
}
function paintNet(s){
 const {f,t,sound}=s
 f.watchTank=true
 const game=s.play(t)
 if(!s.jumped&&!s.caught&&game.caught&&t<20)sound.play('finish')
 s.caught=game.caught
 paint(s.beforeFish,game,t-time(game),true)
 s.screen.moment.style.opacity=String(smooth(t/.52))
 s.hint=s.caught?'捞到了　·　樱花斑':t<5?'萤鳞湾　·　捞金鱼':t<12?'看准鱼浮上来的时机':target(game)?'网圈变金　·　抬网':'按住沉网　·　慢慢靠近'
}
function bank(s){
 const {sky,w}=s
 const {bank}=pondSites(sky.town.paths,false)
 w.place(bank.p,0)
 sky.world.data.pond=landCatch()
 sky.town.setPond(sky.world.data.pond)
 s.release=()=>{
   sky.world.data.pond=blankPond()
   sky.town.setPond(null)
 }
}
function letGo({sky,w,sound},quiet){
 const fish=sky.world.data.pond.bag
 sky.world.data.pond=landCatch(true)
 sky.town.setPond(sky.world.data.pond)
 sky.town.pondPulse('release',fish)
 w.gesture('wave')
 if(!quiet)sound.play('ready')
}
export const pond=[
 {at:180,p:[-34.16,46.9],yaw:270,landmark:'渡船夜市　·　蛍鱗庵',cues:[[3,'point']],
  camera:({f,u})=>portrait(f,u,[282,2.29,.86,.12,55,-.8],[293,1.91,.77,-.04,53,-.86])},
 {at:188,p:[-34.16,46.9],yaw:270,enter:poolView,before:paintNet,camera:()=>({...pondWaterCam}),label:s=>s.hint},
 {at:212,p:[-65.22,62.94],yaw:0,enter:bank,landmark:'提着鱼袋　·　去栈桥',
  camera:({f,u})=>portrait(f,u,[134,3.6,.63,-.12,43,-.26],[101,2.19,.24,-.17,40,-.09])},
 {at:222,p:[-65.22,62.94],yaw:0,enter:bank,landmark:'灯籠流し桟橋　·　放生',cues:[[2.18,letGo]],
  camera:({f,u,t})=>{
    const q=ease(t,1.68,9.3)
    return look(blend([-67.41,60.25,3.31],[-65.16,63.86,2.74],q),
      blend([-65.19,63.70,.84],[-64.98,65.97,.05],q),46)
  }}
]
