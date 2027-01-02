import {add,dist} from '../sim.js'
import {inView,space,pearl,wave,rod,star,tau,gold,ice,lilac,sakura,milk,Z,X,Y} from '../revel/stagecraft.js'
import {room} from '../sim/tea-scene.js'
import {stagesHere,foxGate,anchor} from './places.js'
import {drawAlley} from '../anomaly/alley-scene.js'
import {ensemble} from './ensemble.js'

const {sin,cos}=Math
const wood=[.157,.039,.025],brass=[1.24,.55,.11],mask=[1.58,1.09,1.95],ink=[.133,.021,.19]
function rings(g,t){
 for(const [i,stage] of stagesHere.entries()){
   const foot=add(stage.gate,Z,.034)
   if(dist(foot,g.view.eye)>24||!inView(g.view,foot,1.16))continue
   const shade=[gold,sakura,ice,lilac][i]
   wave(g,foot,.77+.038*sin(t*3),.018,shade,.69,32)
   for(let n=0;n<6;n++)star(g,g.around(foot,.76,n*tau/6+.39*t,.016),.087,milk,.84,t*1.33,.35,4,[X,Y])
   for(let n=0;n<9;n++){
     const h=(.56*t+n*.396)%1
     const p=g.around(foot,.65,n*2.77+.76*h,h*.71)
     star(g,p,.026,shade,1-h,t)
     g.glow(p,.112,shade,.43*(1-h))
   }
 }
 g.flush(2)
}
function northGate(g,t){
 if(dist(foxGate,g.view.eye)>38||!inView(g.view,foxGate,2.93))return
 // Both approaches can see the fox at walking eye height. Place the
 // post outside the interaction circle, clear of the player's hair.
 const at=space({p:foxGate,yaw:0}),post=(x=0,z=0)=>at(x-1.63,.31,z)
 rod(g,post(),post(0,2.66),.078,.056,wood)
 rod(g,post(0,.03),post(0,.33),.15,.106,brass)
 rod(g,post(-.16,2.51),post(1.21,2.51),.056,.058,wood)
 rod(g,post(0,1.99),post(.52,2.51),.032,.027,wood)
 rod(g,post(0,2.66),post(0,2.78),.084,.01,brass)
 const p=post(.77+.047*sin(t*1.82),1.827+.014*cos(t*2.4))
 g.line(post(.77,2.51),p,.012,brass)
 g.lantern(p,.333,lilac,.35)
 for(const side of [-1,1])foxFace(g,p,side)
 g.flush(0)
 g.glow(p,.97,lilac,.44)
 wave(g,at(0,0,.034),.71,.021,lilac,.81)
 g.flush(2)
}
function foxFace(g,p,side){
 const face=(x,z,d=-.32)=>add(p,[x,side*d,z])
 pearl(g,face(0,.025,-.296),[.203,.07,.172],mask)
 for(const s of [-1,1]){
   const point=(x,z,d)=>face(x*s,z,d)
   g.tri(point(.046,.158),point(.225,.289),point(.185,.041),mask)
   g.tri(point(.098,.148,-.34),point(.206,.243,-.34),point(.155,.106,-.34),ink)
   for(let j=0;j<3;j++){
     const u=n=>point(.045+n*.033,.023+.01*n*n,-.371)
     g.line(u(j),u(j+1),.009,ink)
   }
   g.line(point(.068,-.021,-.369),point(.142,-.003,-.36),.006,sakura)
 }
 pearl(g,face(0,-.046,-.374),[.023,.013,.017],ink,7)
 star(g,face(0,.121,-.372),.037,brass,1,0,.36,4,[X,Z])
}
const floor=space(anchor)
function deck(g){
 // Dry-jointed flags are the *only* visible surface. A raised deck
 // clears both the old flat roadway and the flower beds beside it.
 const tones=[[.112,.101,.157],[.096,.097,.14],[.117,.116,.156],[.112,.103,.144]]
 const start=-4,end=65
 for(let i=start;i<end;i++){
   if(!inView(g.view,floor(0,i+.5),4.98))continue
   for(let j=-3;j<3;j++){
     const a=j*1.075,b=a+1.075
     g.quad(floor(a,i),floor(b,i),floor(b,i+1),floor(a,i+1),tones[(i*23+j*11+j*j*7)&3])
     g.line(floor(a,i,.002),floor(b,i,.002),.008,ink)
     if(j>-3)g.line(floor(a,i,.002),floor(a,i+1,.002),.006,ink)
   }
   for(const s of [-1,1]){
     g.line(floor(s*2.04,i,.002),floor(s*2.04,i+1,.002),.012,brass)
     if(i%4===0)star(g,floor(s*2.04,i,.003),.091,brass,1,0,.4,4,[X,Y])
   }
 }
 g.flush(0)
}
export function nightScenery(g,f,t,draw){
 if(!f.inTown)return
 if(f.loop?.mode==='rhythm')return ensemble(g,f,draw)
 if(f.loop?.mode==='alley'){
   deck(g)
   drawAlley(g,g.view,anchor,f.loop.alley)
   return
 }
 room(g,f,t)
 if(!g.view.mirror&&f.walk&&!f.loop&&!f.photo&&!f.angling)rings(g,t)
 if(!f.loop)northGate(g,t)
}
