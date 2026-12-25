import {smooth,add} from '../sim.js'
import {star,tau,rod} from './stagecraft.js'
import {lathe,scale} from './pavilions.js'
import {sides,blossom,ink,wine,red,brass,gold,paper,cream,ice,pink} from './market-craft.js'
import {joint,burst} from './vignette-craft.js'

const {sin,cos,abs}=Math
const sun=[2.62,.87,.17],peach=[2.16,.317,.312],mint=[.186,1.384,1.019]
function lamp(s,tint,face,shy){
 const n=s.low?8:16
 lathe(s,0,0,[[.124,-.335,ink],[.134,-.29,red],[.209,-.241,tint],[.255,-.141,tint],
   [.255,.151,tint],[.196,.261,tint],[.119,.286,wine],[.119,.334]],n,brass)
 if(!s.low)for(const h of [-.219,-.173,-.111,.118,.168,.217]){
   const r=.256-.47*Math.max(0,abs(h)-.146)
   s.ring([0,0,h],[r,0,0],[0,r,0],.0039,brass,1,n)
 }
 for(const e of sides){
   const z=.298*e
   s.ring([0,0,z],[.133,0,0],[0,.133,0],.008,gold,1,n)
 }
 s.glow([0,-.103,0],.709,tint,.314)
 if(!face){
   for(const e of sides)blossom(s,0,.263*e,.01,.127,cream,.391)
   return
 }
 for(const e of sides){
   const x=.095*e
   if(shy)s.path([[x-.038,-.239,.009],[x,-.256,.041],[x+.038,-.238,.008]],.012,ink)
   else{
     s.oval(x,-.248,.016,.029,.05,ink)
     s.oval(x-.009,-.253,.048,.009,.013,cream,7)
   }
   s.oval(e*.157,-.221,-.042,.041,.021,red,8)
   s.ball([e*.08,0,-.346],[.052,.061,.048],wine,6)
 }
 s.path([[-.035,-.264,-.026],[0,-.267,-.052],[.036,-.264,-.026]],.009,wine)
 blossom(s,0,-.243,.192,.069,cream,.37)
}

export function count(s,q,a){
 const {t}=s
 const reveal=smooth(a/.36)
 const p=[.073*sin(t*1.663)+.115*sin(a*6.78)*reveal,-.224*reveal,.027*cos(t*1.923)-.247*reveal]
 const g=joint(s,p,.061*sin(t*2.436)+.172*reveal*sin(4*a),0,tau*reveal)
 s.line([0,.177,.837],g.pt([0,0,.318]),.011,wine)
 lamp(g,a>.161?sun:peach,a>.161,a<1.27||sin(t*2.67)>.97)
 g.line([0,0,-.31],[.043*sin(3*t),0,-.534],.023,red)
 if(reveal>.3)for(const e of sides){
   const paw=[(.208-.088*reveal)*e,-.254,-.161+.161*sin(2.893*a)**2]
   g.path([[e*.214,-.042,-.102],[e*.239,-.175,-.168],paw],.024,wine)
   g.ball(paw,[.068,.047,.064],cream)
 }
 burst(s,p,a-.17,1.41)
}

function cast(g,e,lift){
 const x=-e*.307,z=-.135+.176*lift
 const glove=joint(g,[x,-.32,z],e*(-.166+.253*lift))
 g.path([[-e*.169,-.04,-.14],[-e*.303,-.178,-.15],[x,-.317,z]],.037,wine)
 glove.ball([0,0,0],[.108,.075,.096],paper)
 if(e<0){
   // The closed hand faces forward. The thumb crosses all four knuckles.
   for(let j=0;j<4;j++){
     const u=(j-1.5)*.048
     glove.ball([u,-.046,.041-.01*abs(j-1)],[.031,.047,.061],cream,6)
   }
   glove.ball([.029,-.088,-.019],[.071,.031,.039],paper,7)
 }else{
   for(const sign of sides){
     const tip=[sign*.096,-.013,.181]
     rod(glove,[sign*.029,0,.042],tip,.036,.027,cream,7)
     glove.ball(tip,[.027,.029,.031],cream,6)
   }
   glove.ball([-.022,-.064,.01],[.068,.043,.042],cream,7)
 }
}

export function twins(s,q,a){
 const {t}=s
 for(const e of sides){
   const win=e<0&&q.choice==='left',z=win?.69*sin(Math.min(1,smooth(a*.41))*Math.PI*3)**2:0
   const p=[e*.487,.025*e,z+.059*sin(3.14*t+e*.982)]
   const g=joint(s,p,.072*sin(t*2.48+e)+z*.36)
   lamp(g,e<0?sun:mint,true,z>.161||sin(t*2.574+e)>.979)
   g.line([0,0,-.322],[.041*sin(3*t+e),0,-.532],.02,red)
   const wave=z*.608+.054*sin(4.31*t+e)
   g.line([.187*e,0,-.126],[.33*e,-.058,wave],.022,brass)
   g.ball([.33*e,-.058,wave],[.059,.058,.063],paper)
   cast(g,e,z+.114*sin(3.477*t+e))
   if(win)for(const delay of [.07,.936,1.76])burst(s,p,a-delay,.871,[gold,cream,ice,pink])
 }
}

export function floatLamp(s,q,a){
 const {t}=s
 const lit=smooth(a/.61)
 const p=[.051*sin(t*2.364),-.036,.085*sin(t*3.17)+.329*lit]
 const g=joint(s,p,-p[0],0,.15*sin(t*1.86))
 // Suspended over the automaton. The streamer and both ends of the cable
 // turn with the actual parade, including while the photo clock is running.
 const tint=scale(sun,.24+.824*lit)
 lamp(g,tint,false,false)
 for(const e of sides){
   const anchor=[e*.501,-.209,-1.61]
   s.path([anchor,[e*.359,-.121,-.867],g.pt([e*.111,0,-.313])],.008,brass)
   s.ball([e*.359,-.121,-.867],[.041,.056,.061],lit>.32?gold:red,7)
 }
 if(a<0)return
 burst(s,p,a-.17,1.47)
 const show=smooth(a*1.37)*(1-smooth((a-4.25)/1.071))
 if(show<.01)return
 const card=joint(s,add(p,[.619*show,-.051,.284*show+.1*sin(a*4)]),.191*sin(4*a),0,tau*smooth(a/.936))
 const r=.282*show
 for(const e of sides){
   card.oval(0,.007*e,0,r,r,gold,16)
   card.oval(0,.014*e,0,r*.875,r*.875,paper,16)
   blossom(card,0,e*.022,0,.745*r,pink,.343)
   star(card,[0,.033*e,0],.371*r,gold,1,.26,.51,5)
   card.glow([0,.042*e,0],.413,gold,.489*show)
 }
}
