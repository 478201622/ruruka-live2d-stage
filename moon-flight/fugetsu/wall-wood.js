import {board} from './photo-wall.js'
import {serveDish} from '../revel/market-snack.js'
import {shop} from '../revel/market-craft.js'
import {slab} from '../revel/pond-stall.js'
import {star,rod,pearl,Y,Z} from '../revel/stagecraft.js'

const gilding=[1.36,.72,.238],edge=[.478,.157,.058],wood=[.136,.035,.036],light=[2.4,1.53,.66]
const glass=[.048,.49,.66],water=[.143,1.38,1.67]
const {x,y,z,w,h}=board
const p=(r,d,a)=>[x+d,y-r,a]
const sides=[-1,1]
function jar(g,n,t){
 const a=(r,d,u)=>p(r+.76,d-.072,u+1.625)
 const lathe=(lo,hi,r,s,paint)=>rod(g,a(0,0,lo),a(0,0,hi),r,s,paint,14)
 lathe(0,.024,.092,.109,gilding)
 lathe(.024,.171,.105,.105,glass)
 lathe(.17,.231,.105,.056,water)
 lathe(.23,.292,.052,.053,glass)
 lathe(.252,.271,.061,.061,gilding)
 lathe(.272,.312,.043,.048,edge)
 lathe(.311,.327,.052,.052,gilding)
 const b=.053+Math.min(n,6)*.012
 g.line(a(-.069,-.084,.05),a(-.069,-.084,.171),.004,water)
 g.line(a(.081,-.071,.05),a(.081,-.071,b),.003,light)
 star(g,a(.002,-.11,.11),.064,light,1,.18,.37,5,[Y,Z])
 for(let i=0;i<Math.min(10,n+3);i++){
   const s=.5+.5*Math.sin(i*13+t*1.8)
   star(g,a(.104*Math.cos(i*2.54),-.109,.22+.14*s),.007+.008*s,water,1,i,.28,4,[Y,Z])
 }
}
export function drawFrames(g,frame,t){
 if(frame.wallSand==null||Math.hypot(frame.cam.p[0]-x,frame.cam.p[1]-y,frame.cam.p[2]-z)>23)return
 const back=(r,d,k)=>p(r,.106+d,k)
 slab(g,back,w/2+.04,.095,z-h/2-.044,h+.088,wood,edge)
 const ledge=(r,d,k)=>p(r,.012+d,k)
 slab(g,ledge,1.108,.178,1.552,.066,wood,edge)
 slab(g,ledge,1.114,.182,1.598,.009,gilding)
 for(const i of sides){
   const u=i*(w/2+.02),v=z+i*(h/2+.02)
   g.line(p(u,-.008,z-h/2-.016),p(u,-.008,z+h/2+.016),.012,gilding)
   g.line(p(-w/2,-.009,v),p(w/2,-.009,v),.012,gilding)
   g.line(p(.874*i,.135,1.28),p(.874*i,-.103,1.553),.029,edge)
   for(const j of sides)star(g,p(u,-.025,z+j*(h/2+.021)),.054,light,1,0,.46,4,[Y,Z])
 }
 // Three slim books and a small plum branch on the left of the seasonal shelf.
 for(let i=0;i<3;i++){
   const pos=(r,d,k)=>p(r-.726+i*.018,d-.004,k)
   slab(g,pos,.231,.112,1.62+i*.044,.044,[wood,[.018,.101,.118],edge][i],gilding)
   g.line(pos(-.19,-.116,1.641+i*.044),pos(.17,-.116,1.641+i*.044),.005,light)
 }
 pearl(g,p(-.333,0,1.717),[.072,.072,.1],[1.2,.8,.56],10)
 rod(g,p(-.333,0,1.776),p(-.333,0,1.827),.026,.039,gilding)
 for(const side of sides){
   const tip=p(-.333+.112*side,0,1.925+.027*side)
   g.line(p(-.333,0,1.824),tip,.006,edge)
   for(let i=0;i<5;i++){
     const a=i*Math.PI*.4
     pearl(g,[tip[0],tip[1]+.026*Math.sin(a),tip[2]+.026*Math.cos(a)],[.012,.021,.022],[1.7,.51,.485],6)
   }
 }
 if(frame.wallSand>0)jar(g,frame.wallSand,t)
 if(frame.wallDish){
   // Once keepsakes use the top shelf, give the player's snack its own tea stand.
   const lower=frame.teahouse?.ornaments.length
   if(lower){
     const ledge=(r,d,k)=>p(.17+r,d-.062,k)
     slab(g,ledge,.247,.199,.998,.045,wood,edge)
     slab(g,ledge,.248,.2,1.028,.008,gilding)
     for(const s of sides)g.line(ledge(s*.19,.157,.845),ledge(s*.19,-.106,1.004),.018,wood)
   }
   const stand=shop(g,{origin:p(.17,-.064,lower?1.043:1.618),yaw:90},t,frame.light||g.view.mirror,false,true)
   serveDish(stand,frame.wallDish)
   stand.finish()
 }
}
