import {meet} from './companions.js'
import {around,portrait,ease,look} from './lens.js'
import {clamp,smooth,mix} from '../sim.js'

async function flyTogether(s){
 await meet(s,'pixie',true)
 const frame=s.screen.moment
 frame.className='finder'
 frame.replaceChildren(...Array.from({length:4},()=>document.createElement('i')))
 frame.append(document.createElement('span'))
 const flash=document.createElement('div')
 frame.append(flash)
 s.release=()=>{frame.hidden=true;frame.className='';frame.removeAttribute('style');frame.replaceChildren()}
}
function approach({pilot,air,t}){
 if(!air||t>=15.42)return {}
 const [,y,z]=pilot.p
 return {forward:clamp((y-2.38)*.27,0,.61),up:-clamp((z-10.4)*.31,0,.111)}
}
function rooftop({t,f}){
 if(t<7.35)return portrait(f,ease(t,0,8),[23,5.1,.86,.04,45,.62],[-27,3.86,.62,-.04,44,.54])
 if(t<14.92)return portrait(f,ease(t,7.35,15),[208,6.28,3.55,-.62,48,.52],[186,5.36,2.7,-.43,49,.39])
 if(t<23.45)return portrait(f,ease(t,15,23),[53,5.71,1.32,.06,45,-.53],[31,4.18,.28,.04,43,-.53])
 if(t<26.61)return around(f.hero.p,181-4.3*(t-23.45),3.78,1.54,.22,46,.56)
 return portrait(f,ease(t,26.61,32.81),[-34,4.68,.45,.09,43,-.54],[-8,3.74,.35,-.05,41,-.54])
}
function finder({t,screen:{moment}}){
 moment.hidden=t<26.7
 if(moment.hidden)return
 moment.querySelector('span').textContent='風月間　 /　 '+(t<33.06?'一起入镜':'留影')
 moment.lastChild.style.opacity=String(.94*smooth(1-Math.abs(t-33.06)/.35))
}
async function welcome(s){
 const {world,tea,decor,wall}=s.sky
 const old=world.data.tea,keeper=world.data.keeper
 // The film runs with a fresh, volatile world. The doorway grid and
 // actor list must still be restored when jumping out in either direction.
 world.data.tea={...old,branch:'delivered',visits:1}
 world.data.keeper='hiakari-inori'
 s.release=async()=>{
   wall.displayPrints(null)
   world.data.tea=old;world.data.keeper=keeper
   tea.sync()
   await decor.sync()
 }
 tea.sync()
 await decor.sync()
 s.w.place([81.28,8.66],0)
 decor.locate(s.w,true)
 await decor.welcome(decor.keeper)
 wall.displayPrints(s.screen.album.wall())
}
function teaLens({t}){
 if(t<2.11)return look([81.28,14.67-1.28*t,2.15],[81.28,8.08,1.74],53)
 if(t<7.4)return look([83.52-.19*ease(t,2.11,7.4),10.67,2.02],[80.22,9.54,1.57],57)
 if(t<10.36)return look([81.28,12.6,1.97],[79.72,10.94,1.58],55)
 if(t<13.05)return look([80.69,7.07,1.81],[80.57,11.56,1.54],55)
 if(t<19.94){
   const q=ease(t,13,19.94)
   return look([82.66+.87*q,6.04-.55*q,2.59],[85.76,5.568,2.69],mix(42,39,q))
 }
 return look([80.69,7.07,1.81],[80.57,11.56,1.54],55)
}
export const rooftopTrip=[
 {at:480,p:[83.5,62.36,18.2],air:true,yaw:180,enter:flyTogether,input:approach,
  cues:[[15.42,({pilot})=>pilot.land()],[19.1,({w})=>w.motion.set('sit_ledge')],
    [27.34,({w})=>w.motion.react({emotion:'happy'})],[31.08,({w})=>w.motion.gesture('peace')]],
  after:finder,
  label:({t})=>t<5?'结伴飞行':t>14.88&&t<19.21?'茶寮・風月間　·　屋顶降落':t>19.35&&t<24.6?'一起坐在屋檐上':'',
  camera:rooftop},
 {at:515,p:[81.28,8.66],yaw:0,enter:welcome,camera:teaLens,landmark:'風月間　·　窗边的茶席',
  cues:[[2.06,({sky})=>sky.decor.remark(sky.decor.keeper,'hello')],[5.76,'wave'],[12.18,'point'],[20.73,'promise']]}
]
