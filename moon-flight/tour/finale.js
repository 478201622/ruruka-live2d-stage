import {view} from '../js/gpu.js'
import {planBloom} from '../toys/sky-draw-path.js'
import {launch,applause} from '../toys/sky-draw-fx.js'
import {portrait,ease,pass} from './lens.js'
import {smooth} from '../sim.js'

const traceTime=3.37,flyTime=11.02
function heart(ratio){
 const unit=Math.min(.016,ratio*.023)
 return Array.from({length:96},(_,i)=>{
   const a=Math.PI*2*i/95
   return [.5+16*Math.sin(a)**3*unit/ratio,
     .297+unit*(-13*Math.cos(a)+5*Math.cos(2*a)+2*Math.cos(3*a)+Math.cos(4*a))]
 })
}
function draw(s){
 const {screen:{moment},sky}=s,ns='http://www.w3.org/2000/svg'
 const svg=document.createElementNS(ns,'svg')
 s.stroke=document.createElementNS(ns,'polyline')
 s.pen=document.createElementNS(ns,'circle')
 s.pen.setAttribute('r','5')
 svg.append(s.stroke,s.pen)
 moment.className='ink';moment.replaceChildren(svg)
 s.release=()=>{
   moment.hidden=true;moment.className='';moment.replaceChildren()
   sky.skyDraw.bloom=sky.town.street.skyBloom=null
 }
}
function bloom(s){
 const {sky,ratio,t,w,screen:{moment},pen,stroke}=s
 const age=t-flyTime
 if(ratio!==s.aspect){
   s.path=heart(ratio)
   s.aspect=ratio
   s.bloom=null
 }
 moment.hidden=t<traceTime||age>=0
 if(!moment.hidden){
   const count=Math.ceil(95*smooth((t-traceTime)/(flyTime-traceTime-.58)))+1
   const path=s.path.slice(0,count).map(([x,y])=>[x*innerWidth,y*innerHeight])
   stroke.setAttribute('points',path.join(' '))
   pen.setAttribute('cx',path.at(-1)[0]);pen.setAttribute('cy',path.at(-1)[1])
 }
 if(age>=0&&age<launch+applause){
   // The same 28 m projection and 36 sparks used by X on a walk. Rebuild
   // from the release lens when seeking directly into the blooming heart.
   s.bloom??=planBloom(s.path,view(inkLens(s),innerWidth,innerHeight),w.p,sky.wardrobe.id)
   s.bloom.age=age
   sky.skyDraw.bloom=sky.town.street.skyBloom=s.bloom
 }else sky.skyDraw.bloom=sky.town.street.skyBloom=null
}
function inkLens({w,t}){
 const [x,y,z]=w.p
 return {p:[x-.15,y+3.25,z+1.29],yaw:180,pitch:6+7.4*ease(t,0,traceTime),fov:53,roll:0}
}
export const finale=[
 {at:540,site:'river',yaw:180,
  cues:[[1.63,({w,spot,sound},quiet)=>{w.interact(spot);w.event.choice=1;if(!quiet)sound.play('ready')}]],
  camera:({t})=>pass(ease(t,0,8),[58.31,-18.53,2.11],[61.96,-18.22,1.38],[58.65,-15.37,.49],[60.91,-15.37,.29],48)},
 {at:548,site:'gate',yaw:180,camera:({u})=>pass(u,[-22,-108,12],[-11,-97,8],[0,-68,4],[0,-74,4],49)},
 {at:550.52,site:'gate',yaw:0,cues:[[.67,({w})=>w.motion.react({emotion:'happy'})],[2.41,'peace']],
  camera:({f,u})=>portrait(f,u,[173,2.24,.15,.36,40,.32],[184,1.88,.03,.34,41,.26])},
 {at:554,p:[0,-87.35],yaw:180,enter:draw,before:bloom,camera:inkLens,
  label:({t})=>t<2?'X　·　手绘花火':t<10.68?'在夜空中画一笔':'',
  cues:[[3.18,'point'],[10.93,'clap'],[flyTime,({sound},quiet)=>{if(!quiet)sound.play('launch')}],
    [flyTime+launch,({sound,sky,w},quiet)=>{
      sky.town.sightPulse({key:'stage_firework_fox',p:w.p})
      if(!quiet)sound.play('finish')
    }]]},
 {at:571,site:'gate',weather:'lantern_rain',
  camera:({u})=>pass(u,[-33,-107,21],[26,-111,20],[0,-35,2],[0,-31,7],47)},
 {at:586,p:[-1.21,-68.1],yaw:-22,
  cues:[[.5,'promise'],[6.6,({w})=>w.motion.react({emotion:'happy'})],[12.82,'wave']],
  camera:({f,t,ratio})=>{
    // Leave room for the invitation as she waves. Keep her in the centre
    // on tall displays, where the invitation sits below her face.
    const side=ratio>=1.2?Math.min(ratio,2.35)*.46:0
    return portrait(f,ease(t,0,13.8),[155,2.08,.13,.32,42,.16],[177,2.65,.08,.21,40,side])
  }}
]
