import {around,portrait,ease,look} from './lens.js'
import {blend} from '../sim.js'

// Frame a known spot just as a player would: look in the direction of the
// guest, then cut in on the live animal. No sightings are added to the album.
const whale=[13.94,-83.81,17.692]
const rain=(start,target)=>[start,s=>{
 if(!s.jumped||s.target-start<3.37){
   s.sky.rod.start(s.sky.wardrobe,target)
   s.castAt=start
 }
}]
function spell({sky,t,castAt},dt){
 if(sky.rod.active)sky.rod.active.time=Math.max(0,t-castAt-dt)
}
const shore=[31.04,-66.31]
const seasons=['sakura','goldfish','autumn','tanabata']
const skies=['clear','fox_rain','lantern_rain','aurora']
function lowTide(s){
 const {sky,w}=s
 sky.town.tide.set({active:true,taken:[]})
 w.place(shore,120)
 sky.decor.locate(w,true)
 s.tripod=[shore[0],shore[1],w.p[2]+1]
 s.release=()=>sky.town.tide.set(null)
}
function tide(s){
 const {t,f,sky}=s
 // She backs up without turning away from the lamp. Mirror the step
 // cycle while the original walk controller measures dry sand and water.
 if(t>23.17){
   f.hero.yaw=120-12*ease(t,25,29)
   if(t<25.65&&f.hero.gait)f.hero.gait={...f.hero.gait,phase:-f.hero.gait.phase}
 }
 const i=Math.min(3,Math.floor((t-30)/2))
 if(i>=0){
   sky.setSeason(seasons[i],s.jumped)
   sky.setWeather(skies[i])
 }
}
function shoreLens({t,tripod:p}){
 if(t<4.46)return around(p,121+5*ease(t,0,4.5),6.73-.34*t,.38,.09,44,-.52)
 if(t<11.32)return around(p,197+14*ease(t,4.46,11.32),3.56-.116*(t-4.46),.22,.05,43,-.55)
 return around(p,244,3.94,.34,-.13,42,-.74)
}
export const weather=[
 {at:420,p:shore,yaw:120,weather:'tears',enter:lowTide,
  input:({t})=>({forward:t>=17.36&&t<18.18?.52:t>=23.36&&t<23.89?-.45:0}),
  cues:[[6.11,'think'],[15.43,'point'],[28.53,'promise'],[33.8,({w})=>w.motion.react({emotion:'happy'})]],
  before:tide,camera:shoreLens},
 {at:458,air:true,p:[-10,-62,8.4],yaw:198,grip:'staff',form:'shadow',
  enter:s=>{s.release=()=>s.sky.rod.cancel()},
  cues:[rain(3.78,[-15,-73,1.6])],before:spell,
  label:({t})=>t<3.78?'黑色礼装':'星雨　·　按住瞄准，松开施放',
  camera:({t,f})=>{
    if(t<5.89)return portrait(f,ease(t,0,6.6),[27,2.59,.19,.17,42,.29],[-13,3.51,.32,.06,43,-.21])
    const u=ease(t,5.89,10)
    return look([-14.16-u*2.31,-56.13,10.37-.98*u],[-11.73-u*1.36,-65.6,6.54-.9*u],47)
  }},
 {at:468,air:true,p:[0,-76,14.58],yaw:118,grip:'carry',form:'shadow',weather:'aurora',landmark:'极光之夜　·　天空之鲸',
  camera:({t,f})=>t<7.93?look(blend([-5.31,-75,14.01],[-4.22,-76.41,13.9],ease(t,0,8)),blend(f.hero.p,whale,.54),44):
    portrait(f,ease(t,7.93,12),[-61,3.36,.14,.26,41,.36],[-59,2.98,.19,.23,41,.38])}
]
