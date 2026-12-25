import {blend,clamp,smooth} from '../sim.js'
import {rod,star} from './stagecraft.js'
import {box} from './pavilions.js'
import {blossom,ink,wine,red,brass,timber,gold,cream,night,pink,paper,ice} from './market-craft.js'
import {joint,burst} from './vignette-craft.js'

// The drawing, pencil and approval seal live in paper space, not the HUD.
const strokes=[
 [[-21,1],[-22,9],[-19,16],[-14,20],[-8,22],[-3,21],[2,22],[11,21],[17,17],[21,10],[21,2]],
 [[-9,20],[-11,14],[-16,8],[-20,7]], [[-7,21],[-8,14],[-2,6],[2,5],[0,10],[1,14],[7,9],[13,7],[20,8]],
 [[-17,7],[-18,1],[-16,-6],[-10,-10],[-3,-13],[4,-12],[11,-10],[16,-5],[17,0],[16,7]],
 [[-17,2],[-21,-2],[-22,-10],[-25,-15],[-20,-15],[-16,-13],[-12,-10]],
 [[17,4],[22,-3],[21,-10],[25,-15],[19,-14],[14,-11]],
 [[-12,0],[-10,2],[-7,2],[-5,0]],[[4,0],[6,2],[9,2],[11,0]],
 [[-4,-4],[0,-6],[3,-4]], [[-8,-11],[-8,-15],[-15,-17],[-18,-22]],[[8,-11],[8,-15],[15,-17],[18,-22]],
 [[-7,-15],[0,-18],[7,-15],[7,-20],[0,-18],[-7,-20],[-7,-15]],
 [[18,-14],[25,-4],[30,-3],[33,-5],[26,-12]],[[25,-4],[24,3],[26,4],[28,-2],[31,4],[33,4],[31,-4]],
 [[-29,12],[-31,15],[-34,13],[-33,10],[-28,7],[-24,12],[-25,15],[-29,12]]
]
const total=strokes.reduce((a,k)=>a+k.length-1,0)
export function sketch(s,q,a){
 const f=a>=0?1:clamp(q.progress||0,0,1),h=smooth(a*2.31)
 const g=joint(s,[0,-.116,-.005],0,-.113)
 box(g,0,.025,-.354,.473,.042,.699,timber)
 box(g,0,-.018,-.339,.457,.013,.673,brass)
 box(g,0,-.037,-.314,.424,.012,.624,paper)
 for(const x of [-.337,.337]){
   box(g,x,-.069,.256,.048,.034,.116,night)
   box(g,x,-.072,.268,.049,.036,.021,gold)
   box(g,x,.046,-.518,.029,.139,.213,wine)
 }
 blossom(g,-.349,-.053,-.238,.044,pink,.274)
 star(g,[.318,-.054,.205],.064,gold)
 const at=([x,z])=>[x*.0106,-.061,z*.011]
 let count=total*f,end=at(strokes[0][0])
 for(const [j,stroke] of strokes.entries()){
   if(count<=0)break
   let prev=at(stroke[0])
   for(let i=1;count>0&&i<stroke.length;i++){
     end=blend(prev,at(stroke[i]),Math.min(count,1))
     g.line(prev,end,j<6?.009:.007,j===14?red:j===11?wine:ink)
     prev=end
     count--
   }
 }
 if(f>.69){
   g.oval(-.117,-.056,-.037,.032,.017,pink,8)
   g.oval(.115,-.056,-.037,.032,.017,pink,8)
   blossom(g,.158,-.073,.123,.046,red,-.284)
 }
 if(a>=0){
   const k=.059*h
   g.oval(.327,-.067,-.232,k,k,red,12)
   star(g,[.327,-.078,-.232],k*.778,cream,1,.317,.47,5)
   burst(s,[.196,-.241,-.091],a,.757,[gold,cream,ice])
 }
 const tip=a>=0||f<.001?[.418,-.086,-.246]:end
 const mid=[tip[0]+.049,tip[1]-.016,tip[2]+.046],top=[tip[0]+.277,tip[1]-.113,tip[2]+.29]
 rod(g,tip,mid,.006,.022,timber,6)
 rod(g,mid,top,.021,.021,gold,6)
 g.ball(top,[.022,.023,.026],red,6)
}
