import {around,portrait,ease,look} from './lens.js'
import {blend} from '../sim.js'

// Frame a known spot just as a player would: look in the direction of the
// guest, then cut in on the live animal. No sightings are added to the album.
const jelly=[-3.537,-71.372,2.034],wedding=[1.017,-24.591,1.938]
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
export const weather=[
 {at:420,site:'gate',yaw:223,weather:'tears',landmark:'海上鸟居　·　蓝眼泪退潮',
  cues:[[3.41,'point'],[7,'wave']],
  camera:({t,f})=>{
    if(t<7.33)return look(blend([2.56,-65.41,4.39],[.39,-65.7,3.32],ease(t,0,8)),blend(f.hero.p,jelly,.61),46)
    return around(jelly,192+4.11*(t-7.33),4.17-.14*(t-7.33),.43,.01,39)
  }},
 {at:435,site:'glow',street:112.5,weather:'fox_rain',form:'daily',grip:'carry',landmark:'表参道　·　狐狸嫁女',
  camera:({t,f})=>t<6.78?portrait(f,ease(t,0,7),[163,3.43,.97,.24,46,.17],[188,2.94,.83,.03,46,-.72]):
    around(wedding,161+1.83*(t-6.8),3.29-.043*(t-6.8),.36,.18,48)},
 {at:449,air:true,p:[-10,-62,8.4],yaw:198,grip:'staff',form:'shadow',
  enter:s=>{s.release=()=>s.sky.rod.cancel()},
  cues:[rain(4.6,[-15,-73,1.6]),rain(10.14,[-7,-76,1.91])],before:spell,
  label:({t})=>t<4.6?'黑色礼装':'星雨　·　按住瞄准，松开施放',
  camera:({t,f})=>{
    if(t<6.56)return portrait(f,ease(t,0,6.6),[27,2.59,.19,.17,42,.29],[-13,3.51,.32,.06,43,-.21])
    if(t<9.32)return around(f.hero.p,217,6.52,2.74,-1.32,49,-1.87)
    if(t<12.12)return around(f.hero.p,118,3.67,.27,.1,43,-.41)
    return look([-14.7,-56.31,10.2],[-9.89,-67.1,5.72],43)
  }},
 {at:464,air:true,p:[0,-76,14.58],yaw:118,grip:'carry',form:'shadow',weather:'aurora',landmark:'极光之夜　·　天空之鲸',
  camera:({t,f})=>t<7.93?look(blend([-5.31,-75,14.01],[-4.22,-76.41,13.9],ease(t,0,8)),blend(f.hero.p,whale,.54),44):
    around(whale,123+2.1*(t-8),14.55-.49*(t-8),-.72,.22,42)}
]
