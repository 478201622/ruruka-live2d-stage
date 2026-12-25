import {add,blend,smooth} from '../sim.js'
import {star,gate,tau} from './stagecraft.js'
import {lathe} from './pavilions.js'
import {crane,sleepy} from './sight-animals.js'
import {sides,blossom,cream,brass,gold,night,paper,pink,jade} from './market-craft.js'
import {burst,joint} from './vignette-craft.js'

const {sin,cos}=Math
const leaf=[.192,.435,.107],sakura=[1.96,.594,.706]
function sweet(s,p){
 const g=joint(s,p,-.095)
 g.ball([0,0,0],[.164,.117,.113],sakura,11)
 for(const e of sides){
   g.quad([e*.174,0,.073],[e*.104,-.131,.03],[0,-.088,-.116],[0,0,-.117],leaf)
   g.tri([e*.092,-.114,.033],[0,-.129,.038],[0,-.104,-.101],jade)
   g.path([[0,-.104,-.096],[e*.123,-.117,.017],[e*.163,0,.058]],.006,gold)
 }
 blossom(g,.048,-.117,.057,.049,cream,.357)
}

export function mochi(s,q,a){
 const {t}=s,release=smooth((a-.058)/1.082),k=.545+.39*sin(4.13*t)
 const away=smooth((a-.25)*.497)
 const p=[.132*sin(2.01*t)-.67*away,.429+.211*away,.071*cos(3.464*t)+.19*away]
 const g=joint(s,p,.118*sin(4.643*t),0,.22*sin(1.624*t)+.816*away)
 crane(g,{id:'crane_chase',k})
 const tip=g.pt([.071,-.397,.129+.058*k+.017*sin(t*2.641)])
 // The same parcel moves from the beak down to the leaf-lined saucer.
 const desk=q.p[2]-q.aim[2]
 const dish=[.094,-.124,desk+.194]
 lathe(s,dish[0],dish[1],[[.211,desk+.006,night],[.326,desk+.053,gold],[.322,desk+.068]],12,paper)
 const food=blend(add(tip,[0,0,-.121]),dish,release)
 food[0]+=.139*sin(release*Math.PI)
 food[2]+=.077*sin(release*Math.PI)
 sweet(s,food)
 burst(s,dish,a-.927,.962,[gold,cream,pink])
 if(away>0)for(let j=0;j<5;j++){
   const f=(.247*j+t*.436)%1
   blossom(s,-.271+cos(4*f+j)*.532,.181*sin(3*j),.16-f,away*.044*sin(f*Math.PI),sakura,f*7.94)
 }
}

export function tanuki(s,q,a){
 const {t}=s
 const arrive=smooth(a/1.29),nod=gate(a,.34,1.11,1.48,2.173)
 const turn=-.39*(1-arrive)+.121*sin(t*1.739)
 const g=joint(s,[0,0,0],.068*nod,0,turn)
 sleepy(g,{id:'torii_tanuki',k:.16+.15*sin(2.718*t)+.519*nod})
 // A sprig of osmanthus and a small tea jelly on the doorstep.
 const x=-.441,y=.077,z=-.422
 lathe(s,x,y,[[.142,z-.031,night],[.193,z+.013,brass],[.192,z+.021]],12,cream)
 lathe(s,x,y,[[.137,z+.021,gold],[.102,z+.133,brass],[.086,z+.151]],11,gold)
 for(let j=0;j<4;j++)blossom(s,x+.047*cos(tau*j/4),y-.073,z+.163+.029*sin(4.34*j),.028,paper,j)
 s.line([x-.073,y-.02,z+.126],[x-.133,y-.013,z+.215],.009,leaf)
 for(let j=0;j<3;j++){
   const f=(j/3+t*.47)%1,w=.039*sin(Math.PI*f)
   const p=[x+.088*sin(f*5+j),y,z+.193+.433*f]
   star(s,p,w,gold,.94,1.571)
   s.glow(p,w*2.158,gold,.416)
 }
 if(a<0)return
 // One notched petal lands on its head and stays for the portrait.
 const petal=blend([-.663,-.522,.937],g.pt([.013,-.264,.367-.091*nod]),arrive)
 petal[0]+=.29*sin(arrive*5.95)*(1-arrive)
 petal[2]+=.171*sin(Math.PI*arrive)+.023*sin(3.53*t)
 const h=joint(s,petal,.56*cos(8*arrive)+.195*sin(2.69*t))
 for(const e of sides){
   h.quad([0,0,-.104],[e*.074,0,-.005],[e*.041,0,.078],[0,0,.049],e>0?sakura:pink)
   h.line([0,-.003,-.091],[e*.041,-.003,.03],.004,paper)
 }
 h.glow([0,0,.032],.169,pink,.436)
 burst(s,[0,-.219,.387],a-1.094,.881,[gold,pink,cream])
}
