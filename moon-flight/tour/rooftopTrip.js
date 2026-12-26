import {meet} from './companions.js'
import {around,portrait,ease} from './lens.js'
import {clamp,smooth} from '../sim.js'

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
 if(t<30)return around(f.hero.p,243-2.3*(t-23.45),4.26,2.19,.21,45,.53)
 return portrait(f,ease(t,30,38),[-34,4.68,.45,.09,43,-.54],[-8,3.74,.35,-.05,41,-.54])
}
function finder({t,screen:{moment}}){
 moment.hidden=t<31.45
 if(moment.hidden)return
 let last=41.6
 if(t>=52.8)last=52.8
 else if(t>=47.7)last=47.7
 moment.querySelector('span').textContent=t<47.7?'落樱夜市':t<52.8?'星河七夕':'满月秋灯会'
 moment.lastChild.style.opacity=String(.94*smooth(1-Math.abs(t-last)/.38))
}
const shutter=id=>({sky,sound},quiet)=>{
 if(id){
   sky.setSeason(id)
   sky.setWeather(id==='tanabata'?'lantern_rain':'aurora')
 }
 if(!quiet)sound.play('pin')
}
export const rooftopTrip=[
 {at:480,p:[83.5,62.36,18.2],air:true,yaw:180,enter:flyTogether,input:approach,
  cues:[[15.42,({pilot})=>pilot.land()],[19.1,({w})=>w.motion.set('sit_ledge')],
    [36.34,({w})=>w.motion.react({emotion:'happy'})],[40.13,({w})=>w.motion.gesture('peace')],
    [41.6,shutter()],[47.7,shutter('tanabata')],[52.8,shutter('autumn')],[55.18,({w})=>w.motion.gesture('wave')]],
  after:finder,
  label:({t})=>t<6?'结伴飞行':t>14.88&&t<19.21?'茶寮・風月間　·　屋顶降落':t>19.35&&t<24.6?'一起坐在屋檐上':'',
  camera:rooftop}
]
