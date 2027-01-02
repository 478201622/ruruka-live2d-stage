import {terrace,rooftop} from './seats.js'
import {add,dist,blend,coords} from '../sim.js'
import {inView,space,pearl,rod,star,wave,gold,ice,sakura,milk,Z,X,Y,tau} from '../revel/stagecraft.js'
import {slab} from '../revel/pond-stall.js'
import {board} from '../fugetsu/photo-wall.js'

const {sin,cos,PI}=Math
const wood=[.21,.054,.042],plum=[.28,.035,.075],trim=[1,.47,.12],paper=[1.44,.98,.62],ink=[.043,.014,.032]
const pink=[2.08,.62,.694],jade=[.052,.182,.19],stone=[.27,.36,.43]
const visible=(g,p,r,far=24)=>dist(p,g.view.eye)<far&&inView(g.view,p,r)
const round=(g,p,r,c)=>pearl(g,p,[r,r,r],c,9)
function cup(g,p,shade=milk){
 const up=(z)=>add(p,Z,z)
 rod(g,p,up(.064),.044,.059,shade,12)
 rod(g,up(.064),up(.073),.06,.06,trim,12)
 rod(g,up(.072),up(.074),.05,.051,wood,12)
}
function lacquer(g,at,w,d,z){
 for(const i of [-1,1])for(const j of [-1,1]){
   const foot=at(i*(w-.075),j*(d-.064),0)
   rod(g,foot,add(foot,Z,z),.035,.052,plum)
 }
 slab(g,at,w-.014,d-.014,z-.076,.086,wood)
 slab(g,at,w,d,z,.02,trim)
 slab(g,at,w+.008,d+.008,z+.019,.034,plum,wood)
}
function crown(g,at,t,roof){
 // Both benches are drawn with the same mesh and height as the real
 // sitting animation. Leave the central strip clear of knees and hems.
 lacquer(g,at,.206,.308,.557)
 cup(g,at(0,-.159,.611))
 cup(g,at(0,.156,.611))
 const p=at(0,0,.70)
 g.lantern(p,.083,roof?ice:pink,.3)
 g.flush(0)
 for(let j=0;j<7;j++){
   const h=(t*.52+j*.19)%1
   const q=at(.03*sin(h*6),.152,h*.33+.683)
   g.glow(q,.043+.022*h,milk,.2*(1-h))
 }
 g.glow(p,.28,roof?ice:gold,.38)
 g.flush(2)
}
function pendant(g,t,fish){
 // Hung either side of the player's dessert. Positive y is toward the books.
 const at=space({p:[board.x-.137,board.y+(fish?.166:-.493),1.555],yaw:90})
 const x=.019*sin(t*1.36+(fish?0:1))
 const knot=at(x,0,-.082)
 g.line(at(),knot,.0039,trim)
 round(g,knot,.017,trim)
 if(fish){
   for(const s of [-1,1]){
     const pos=at(x*1.4+s*.034,0,-.2+s*.061)
     const fin=s>0?ice:pink
     const u=(a,d,z)=>add(add(pos,at.dir(s*a,d,z)),Z,.135*a)
     g.line(knot,pos,.0032,trim)
     pearl(g,pos,[.032,.071,.043],s===1?[.095,.51,1.21]:[1.96,.21,.157],11)
     for(const side of [-1,1]){
       const tail=u(-.116,.03*sin(3*t+s),.044*side)
       const lip=u(-.104,.03*sin(3*t+s),0)
       g.tri(u(-.041,0,0),tail,lip,fin)
       g.line(u(-.044,-.001,0),tail,.003,trim)
     }
     round(g,u(.035,-.023,.006),.011,ink)
     round(g,u(.039,-.033,.008),.004,milk)
     for(let j=0;j<2;j++)star(g,u(-.026*j,-.034,j*.018-.007),.014-j*.003,milk)
   }
 }else{
   const cap=at(x*1.3,0,-.153)
   pearl(g,cap,[.074,.074,.072],[.063,.234,.38],14)
   rod(g,cap,at(x*1.45,0,-.194),.074,.079,[.105,.394,.538],14)
   rod(g,at(x*1.45,0,-.195),at(x*1.45,0,-.206),.08,.08,trim,14)
   star(g,at(x*1.38,-.079,-.15),.024,gold)
   for(const s of [-1,1])round(g,at(x*1.38+s*.045,-.063,-.173),.006,milk)
   const tag=at(x*2,0,-.244),end=at(x*4,.008,-.349)
   g.line(cap,tag,.003,trim)
   round(g,tag,.014,gold)
   const shift=(o,r)=>add(o,Y,r*.022)
   g.quad(shift(tag,-1),shift(tag,1),shift(end,1),shift(end,-1),sakura)
   star(g,add(blend(tag,end,.64),X,-.002),.016,milk)
 }
}
function changingRoom(g,list,t){
 if(list.includes('paired_carp'))pendant(g,t,true)
 if(list.includes('star_bell'))pendant(g,t,false)
 // Retain the original books, signed photos, sand jar and plum branch.
 for(const [i,id] of ['wink_lantern','lion_dango','double_moon'].entries()){
   if(!list.includes(id))continue
   const at=space({p:[board.x-.058,board.y+.115-i*.29,1.62],yaw:90})
   rod(g,at(),at(0,0,.026),.119,.117,trim,12)
   rod(g,at(0,0,.026),at(0,0,.054),.109,.106,wood,12)
   if(!i){
     const blink=(t%2.7<.24)
     g.lantern(at(0,0,.167),.107,pink,.1)
     for(const side of [-1,1]){
       for(let j=0;j<4;j++){
         const d=n=>at(side*.042+(n-2)*.011,-.104,.176-(blink?-.017:.011)*cos(n*PI/4-PI/2))
         g.line(d(j),d(j+1),.0047,ink)
       }
       if(!blink)round(g,at(side*.041,-.104,.176),.009,ink)
     }
     round(g,at(0,-.112,.142),.011,plum)
   }else if(i===1){
     round(g,at(0,0,.112),.072,stone)
     round(g,at(0,-.024,.214),.083,stone)
     for(const s of [-1,1]){
       round(g,at(s*.069,.008,.272),.032,stone)
       round(g,at(s*.036,-.098,.22),.013,ink)
       round(g,at(s*.05,-.062,.082),.031,[.45,.56,.59])
       for(let j=0;j<3;j++)round(g,at(s*(.079-.006*j),.017,.249-.043*j),.03,j%2?trim:jade)
     }
     round(g,at(0,-.104,.188),.024,ink)
     g.line(at(-.105,-.121,.134),at(.11,-.115,.194),.006,ink)
     for(let j=0;j<3;j++)round(g,at(-.044+.051*j,-.119,.15+.017*j),.025,[pink,milk,ice][j])
   }else{
     const glow=at(-.026,0,.208+.01*sin(t))
     rod(g,at(),glow,.009,.008,trim)
     round(g,glow,.093,pink)
     round(g,at(.072,-.043,.134+.026*cos(t)),.055,[2.16,.78,1.46])
     g.ring(glow,at.dir(.122,0,.046),at.dir(-.039,0,.129),.005,trim,1,22)
     star(g,at(-.055,-.096,.213),.025,milk)
   }
 }
 g.flush(0)
}
// Served dishes stay on the actual tea tray throughout the thank-you.
function dessert(g,loop){
 const {base,yaw}=loop.seat
 const at=space({p:coords(base,yaw,loop.body?.66:.265,-.122,.512),yaw:yaw+180})
 const id=loop.fare
 rod(g,at(),at(0,0,.017),.09,.111,trim,14)
 rod(g,at(0,0,.016),at(0,0,.023),.11,.11,paper,14)
 if(id.includes('dango')){
   g.line(at(-.119,0,.046),at(.092,0,.081),.004,wood)
   for(let n=0;n<3;n++){
     const p=at((n-1)*.057,0,.058+.008*n)
     round(g,p,.03,id==='seasalt_dango'?milk:[pink,paper,jade][n])
     round(g,add(p,Z,.023),.014,id==='seasalt_dango'?paper:pink)
   }
 }else{
   const soda=id.endsWith('soda'),mint=id==='choco_mint',aurora=id==='aurora'
   const tint=mint?[.38,1.39,.93]:soda?id==='star_soda'?ice:pink:aurora?[1.41,.68,2.31]:paper
   const top=soda?.194:mint?.163:.102
   rod(g,at(0,0,.027),at(0,0,top),.052,soda?.065:.082,tint,14)
   rod(g,at(0,0,top),at(0,0,top+.008),.083,.081,trim,14)
   round(g,at(0,0,top+.01),.052,mint?tint:id==='chestnut'?wood:milk)
   if(soda||mint)rod(g,at(0,0,top),at(.08,.015,top+.118),.006,.005,paper)
   star(g,at(-.03,-.028,top+.076),.031,gold,1,.35,.43,5)
 }
 g.flush(0)
 if(loop.served)for(let j=0;j<6;j++){
   const a=loop.age*1.6+j*2.91,u=(loop.age*.52+j*.4)%1
   star(g,at(.15*cos(a),.12*sin(a),.04+.29*u),.018*sin(u*PI),gold,.74,j)
 }
 g.flush(2)
}
function garland(g,a,b,t){
 const at=u=>add(blend(a,b,u),Z,-.49*sin(PI*u))
 const low=dist(at(.5),g.view.eye)>24
 const dots=[]
 for(let j=1;j<=12;j++){
   const p=at(j/12)
   g.line(at((j-1)/12),p,.013,wood)
   if(j%2===0)continue
   const c=j===1||j===7?gold:pink
   const lamp=add(p,Z,-.186+.026*sin(1.4*t+j))
   g.line(p,lamp,.008,trim)
   if(!low)g.lantern(lamp,.099,c,.3,true)
   dots.push([lamp,c])
 }
 g.flush(0)
 for(const [p,c] of dots){
   star(g,p,.125,c,.85,0,.46,5)
   g.glow(p,.38,c,.49)
 }
 g.flush(2)
}
function blossomTrail(g,t){
 for(let j=0;j<=5;j++){
   const at=s=>[35.2+j*4.1,29.82+2.14*s,10.88-.025*(35.2+4.1*j-45.9)**2]
   if(!visible(g,at(0),3.6,40))continue
   for(const s of [-1,1])rod(g,add(at(s),Z,-3.12),at(s),.037,.036,wood,6)
   garland(g,at(-1),at(1),t+j)
 }
 for(let j=0;j<=5;j++){
   const at=s=>[3.17*s,14.7+5.84*j,9.44]
   if(visible(g,at(0),4,43))garland(g,at(-1),at(1),t+j)
 }
}
// Three places at the shared counter and one by the open window. The
// flat rush mats reuse the existing seats without changing walk clearance.
const tatami=[[83.53,8.67,-90],[83.04,10.12,-90],[83.05,7.17,-90],[77.56,9.64,82]]
function rushMats(g){
 for(const [x,y,yaw] of tatami){
   const p=[x,y,.482]
   if(!visible(g,p,1.29,12))continue
   const at=space({p,yaw})
   slab(g,at,.58,.864,.005,.014,jade)
   slab(g,at,.49,.847,.019,.004,trim,[.417,.288,.123])
   for(const side of [-1,1]){
     g.line(at(.508*side,-.83,.024),at(.508*side,.83,.024),.006,trim)
     for(const k of [-1,1]){
       const stitch=(i,j)=>at(side*(.54+i),k*(.74+j),.025)
       g.quad(stitch(.021,0),stitch(0,.061),stitch(-.021,0),stitch(0,-.061),paper)
     }
   }
   if(dist(p,g.view.eye)<5.4)for(let i=-14;i<=14;i++){
     const r=i*.057
     g.quad(at(-.49,r,.026),at(.49,r,.026),at(.49,r+.025,.026),at(-.49,r+.025,.026),[.377,.248,.104])
   }
 }
}
export function room(g,f,t){
 const h=f.teahouse,level=h?.level||1,loop=f.loop
 if(level>=5)blossomTrail(g,t)
 if(level>=4&&visible(g,terrace.p,2.23)){
   const at=space({p:terrace.p,yaw:0})
   slab(g,at,1.31,1.216,-.156,.14,wood)
   slab(g,at,1.314,1.216,-.044,.01,trim)
   for(let j=-5;j<6;j++){
     const plank=(x,y,z)=>at(x+j*.238,y,z)
     slab(g,plank,.118,.234*5.18,-.024,.024,wood,j%2?[.367,.129,.083]:[.33,.11,.077])
   }
   for(const s of [-1,1]){
     for(const y of [-1.14,1.12]){
       const foot=at(s*1.226,y,-.66)
       rod(g,foot,add(foot,Z,1),.084,.068,wood)
       rod(g,at(s*1.226,y,.265),at(s*1.226,y,.295),.071,.071,trim)
       if(y<0){
         g.lantern(at(s*1.226,y,.46),.112,pink,.3)
         g.flush(0);g.glow(at(s*1.226,y,.46),.28,pink,.48);g.flush(2)
       }
     }
     g.line(at(1.226*s,-1.14,.32),at(1.226*s,1.12,.32),.025,plum)
   }
   crown(g,at,t,false)
 }
 if(level>=6&&visible(g,rooftop.p,1.85)){
   const at=space({p:rooftop.p,yaw:0})
   slab(g,at,1.09,.438,-.22,.22,wood)
   slab(g,at,1.099,.444,-.051,.018,trim)
   crown(g,at,t,true)
 }
 if(loop?.fare&&loop.seat)dessert(g,loop)
 if(f.wallSand!=null&&visible(g,[81.26,8.55,1.4],5.17)){
   rushMats(g)
   if(h?.ornaments.length)changingRoom(g,h.ornaments,t)
   if(!loop&&!f.photo){
     const p=[80.75,7.23,.526]
     wave(g,p,.53,.018,gold,.64+.14*cos(t*3))
     star(g,add(p,Z,.16+.058*sin(t*2)),.08,gold)
     g.flush(2)
   }
 }
 if(loop?.blossoms)for(let j=0;j<38;j++){
   const u=(j*.618+t*.31)%1,a=t*.73+j*11
   const p=[75.4+1.42*cos(a),36.74+.93*sin(a),.92+4.01*u]
   g.disk(p,[.04*sin(a),0,.034*cos(a)],[.018*cos(a),.013,.018*sin(a)],sakura,.82)
 }
 g.flush(1)
}
