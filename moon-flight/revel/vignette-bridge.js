import {add,smooth} from '../sim.js'
import {gate,rod,star,tau} from './stagecraft.js'
import {box,lathe} from './pavilions.js'
import {blossom,sides,ink,wine,red,timber,brass,gold,paper,cream,night,ice,pink} from './market-craft.js'
import {joint,burst} from './vignette-craft.js'
const {sin,cos}=Math

export function bell(s,q,a){
 const {t,low}=s
 const move=s.calm?.32:1
 const fix=smooth(a/.51),sway=(1-fix)*(.44+.097*move*sin(t*2.23))+fix*.042*move*sin(4.27*t)
 // A short cedar hanger sits astride the bridge post, clear of the handrail.
 box(s,0,.403,-.248,.043,.043,.89,timber)
 box(s,0,.183,.606,.054,.288,.066,timber)
 box(s,0,.403,.548,.058,.059,.046,brass)
 box(s,0,-.041,.606,.056,.042,.07,brass)
 s.line([0,.398,.39],[0,.11,.624],.032,brass)
 const g=joint(s,[0,0,.61],sway)
 g.path([[0,0,0],[-.043,0,-.076],[.036,0,-.114],[.031,0,-.052]],.013,gold)
 g.line([0,0,-.11],[0,0,-.348],.008,red)
 const n=low?8:16
 lathe(g,0,0,[[.261,-.677,gold],[.261,-.649,red],[.257,-.602,cream],
   [.234,-.464,paper],[.151,-.36,red],[.06,-.333]],n,brass)
 g.ball([0,0,-.31],[.044,.044,.037],gold,7)
 for(let i=0;i<6;i++){
   const u=tau*i/6
   const stripe=(v,r,h)=>[r*sin(u+v),-r*cos(u+v),h]
   g.quad(stripe(-.31,.065,-.337),stripe(.31,.065,-.337),stripe(.243,.158,-.359),stripe(-.243,.158,-.359),red)
   g.quad(stripe(-.243,.158,-.359),stripe(.243,.158,-.359),stripe(.051,.237,-.467),stripe(-.051,.237,-.467),red)
   if(!low)blossom(joint(g,stripe(0,.256,-.544),0,0,u),0,0,0,.055,red,.2*i)
 }
 const h=joint(g,[0,0,-.557],-.23*sway+.101*move*sin(4.19*t)+.37*move*sin(13*a)*gate(a,0,.4,.54,1.68))
 h.line([0,0,0],[0,0,-.36],.009,brass)
 h.ball([0,0,-.216],[.067,.061,.073],gold)
 // An actual bent paper strip, with red edging and a gold blossom seal.
 const pt=(i,d)=>[.091*d,.054*sin(.71*i+t*3.1)*i*.14,-.36-.065*i]
 for(let j=0;j<8;j++){
   h.quad(pt(j,-1),pt(j,1),pt(j+1,1),pt(j+1,-1),j%7===0?red:paper)
   for(const e of sides)h.line(pt(j,e),pt(j+1,e),.005,red)
 }
 blossom(h,0,pt(3,0)[1]-.013,-.552,.068,red,.53)
 star(h,[0,pt(5,0)[1]-.015,-.694],.039,gold)
 h.glow([0,0,-.242],.39,gold,.43)
 for(let i=0;i<5&&!s.far;i++){
   const f=(a-.23-.26*i)/1.61
   if(f<=0||f>=1)continue
   const r=.066*sin(Math.PI*f)
   const p=[sides[i%2]*(.16+.67*f),-.147-.023*i,-.56+1.7*f+.16*sin(6*f+i)]
   const c=i%2?ice:gold
   const tip=add(p,[r*.8,0,r*3.6])
   s.oval(...p,r,.68*r,c)
   s.path([add(p,[r*.71,0,0]),tip,add(tip,[1.42*r,0,-.74*r])],r*.235,c)
   s.glow(p,.189,c,.6)
 }
 burst(s,[0,0,-.019],a-.35,.94)
}

function fireworks(s,a,i){
 if(a<0||a>1.28)return
 const c=[gold,pink,ice,cream][i%4],x=(i-1)*.627
 const at=f=>[.41+(x-.41)*f,.08+f*.73,.212+f*(1.453-f*.659)+i%2*.154*f]
 const stage=a/.31
 if(stage<1){
   const p=at(stage)
   s.line(at(Math.max(0,stage-.22)),p,.022,c)
   star(s,p,.08,cream)
   s.glow(p,.31,c,.93)
   return
 }
 const center=at(1),f=(a-.31)/.97,n=s.low?10:21
 const rad=(.589+.137*(i%2))*(1-(1-f)**2)
 for(let j=0;j<n;j++){
   const u=tau*j/n
   const point=r=>add(center,[r*cos(u),.38*r*sin(4*u),r*sin(u)-.312*f*f])
   const p=point(rad),tint=j%4===0?cream:c
   s.line(point(.782*rad),p,.016*(1-f),tint)
   if(j%2===0){
     star(s,p,.066*(1-f),tint)
     s.glow(p,.15,tint,.94*(1-f))
   }
 }
}

export function duet(s,q,a){
 const {t,low}=s
 const first=q.choice!=='firework'
 const drum=a-(first?.037:1.712),spark=a-(first?1.372:.038)
 // Two five-second arrangements use the same beat spacing. Only one
 // leads each time, then both meet again on the last downbeat.
 const beats=first?[0,.39,.79,1.019,1.225,2.505,3.236,3.82,4.207]:[0,.338,.796,1.038,1.517,1.839,2.494]
 const shot=first?[0,.835,1.664,2.312]:[0,.725,1.388,3.618]
 const press=[0,0]
 let pulse=0
 for(const [i,start] of beats.entries()){
   const f=drum-start
   if(f<-.21||f>.32)continue
   press[i%2]=gate(f,-.21,-.02,.015,.263)
   pulse=Math.max(pulse,gate(f,-.042,0,.019,.315))
 }
 box(s,0,-.025,-.34,.626,.256,.061,wine)
 box(s,0,-.025,-.281,.631,.258,.022,brass)
 for(const e of sides){
   const x=.426*e
   box(s,x,.238,-.41,.041,.214,.062,timber)
   s.line([x,.398,-.63],[x,-.196,-.289],.031,timber)
 }
 const g=joint(s,[-.137,-.068,.051],0,1.153)
 const n=low?10:19
 lathe(g,0,0,[[.246,-.187,brass],[.256,-.156,red],[.291,0,red],[.257,.15,night],[.277,.167,gold],[.274,.207]],n,paper)
 for(let j=0;j<n;j++){
   const rim=i=>[.246*cos(tau*i/n),.246*sin(tau*i/n),-.187]
   g.tri([0,0,-.187],rim(j),rim(j+1),paper)
 }
 g.ring([0,0,.21],[.237,0,0],[0,.237,0],.008,wine,1,n)
 for(let i=0;i<n;i++){
   const u=tau*i/n
   const x=.254*cos(u),y=.254*sin(u)
   if(!low||i%2===0)g.line([x,y,.204],[x,y,.222],.012,ink)
 }
 star(g,[0,0,.213],.131,red,1,Math.PI/2,.54,5,[[1,0,0],[0,1,0]])
 g.glow([0,0,.248],.485,gold,pulse*.84)
 for(const [i,e] of sides.entries()){
   const k=press[i]
   const at=[.284*e,-.226,.382]
   const end=[e*(.199-.123*k),-.087+.049*sin(t*2+i)*(1-k),.559-k*.318]
   const axis=[.246*e,-.119,.074]
   rod(g,axis,at,.023,.018,brass,6)
   g.ball(at,[.032,.03,.037],wine,6)
   rod(g,at,end,.017,.022,brass,6)
   g.ball(end,[.033,.034,.031],cream,7)
 }
 lathe(s,.42,-.027,[[.142,-.261,brass],[.148,-.231,night],[.107,.158,brass],[.121,.216]],n,ink)
 star(s,[.416,-.164,-.021],.085,gold,1,.1,.47,5)
 if(a>=0&&a<=5&&!s.far){
   for(const [i,start] of shot.entries())fireworks(s,spark-start,i)
   for(const [j,f] of beats.entries()){
     const b=drum-f
     if(b<=0||b>.345)continue
     const r=.216+.59*b
     g.ring([0,0,.22+b*.44],[r,0,0],[0,r,0],.013*(1-b*2.81),j%2?ice:gold,1,n)
   }
 }
}
