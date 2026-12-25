import {add,blend,smooth} from '../sim.js'
import {star,tau} from './stagecraft.js'
import {lathe,scale} from './pavilions.js'
import {sides,blossom,brass,cream,gold,ice,ink,night,paper,pink,red} from './market-craft.js'
import {joint,burst} from './vignette-craft.js'

const {sin,cos}=Math
const sapphire=[.025,.22,1.29],silk=[.067,.62,1.96]
export function hat(s,q,a){
 const {t,low}=s,fly=smooth(a*.513),home=s.at.local(q.p)
 const dock=[.68+.17*sin(t*1.69),home[1]+1.12,home[2]+1.78+.08*sin(t*2.21)]
 const p=blend([.012*sin(2*t),0,0],dock,fly),lift=sin(fly*Math.PI)
 p[0]+=1.21*lift;p[2]+=1.3*lift
 const g=joint(s,p,.12*sin(t*2.57)+.31*lift,.55-.446*fly+.047*sin(t*1.63),.23*sin(t)+tau*fly)
 const n=low?11:24
 // Curled brim, satin band and stitched crown.
 lathe(g,0,0,[[.452,-.056,sapphire],[.491,-.032,silk],[.473,-.015,sapphire],
   [.324,.038,sapphire],[.317,.119,silk],[.296,.228,silk],[.218,.293,sapphire],[.13,.307]],n,sapphire)
 lathe(g,0,0,[[.336,.038,gold],[.331,.049,cream],[.321,.147,gold],[.316,.161]],n)
 const rim=(r,z)=>g.ring([0,0,z],[r,0,0],[0,r,0],.007,paper,1,n)
 rim(.477,-.023)
 rim(.451,-.055)
 rim(.281,.005)
 if(!low){
   rim(.454,-.012)
   for(let j=0;j<6;j++){
     const u=tau*j/6
     const pt=(r,z)=>[cos(u)*r,sin(u)*r,z]
     g.path([pt(.315,.164),pt(.293,.229),pt(.219,.298),pt(0,.311)],.0039,sapphire)
   }
 }
 // There is a real underside for the take-off view.
 for(let i=0;i<n;i++){
   const at=(j,r,z)=>[r*sin(tau*j/n),r*cos(tau*j/n),z]
   g.quad(at(i,.454,-.055),at(i+1,.454,-.055),at(i+1,.273,.015),at(i,.273,.015),[.032,.124,.468])
   g.tri(at(i,.273,.015),at(i+1,.273,.015),[0,0,.195],night)
 }
 for(const e of sides){
   const leaf=[.183*e,-.291,.109]
   g.tri([0,-.333,.107],add(leaf,[0,0,.071]),add(leaf,[.023*e,0,-.047]),silk)
   // Wind travels along the free end; both knots stay on the hat.
   const pt=(i,d)=>{
     const f=i/8
     return [e*(.083+.399*f+.125*sin(f*8+t*2.5)*f)+d*.041,-.327-.089*sin(4*f)-.079*f,.083-.465*f*f+.078*f*sin(5*f+3*t)]
   }
   for(let j=0;j<8;j++){
     g.quad(pt(j,-1),pt(j,1),pt(j+1,1),pt(j+1,-1),j<3?silk:sapphire)
     g.line(pt(j,e),pt(j+1,e),.004,gold)
   }
 }
 blossom(g,0,-.345,.108,.106,cream,-.34)
 star(g,[0,-.355,.107],.051,gold,1,.32,.61,5)
 g.glow([0,-.36,.111],.19,gold,.54)
 if(a<0){
   const peg=s.at.local([-3.96,-4.346,7.31])
   s.path([g.pt([0,.45,-.019]),add(peg,[0,-.13,.012]),peg],.008,silk)
 }else{
   burst(s,p,a,1.22)
   burst(s,p,a-1.77,1.37,[gold,cream,ice])
   if(fly>.531&&!low)for(let j=0;j<7;j++){
     const u=j*tau/7+t*1.829,k=.54+.46*sin(3.251*t+j*5.264)
     const o=add(p,[.564*cos(u),.427*sin(u),-.275+.134*sin(u*2.124)])
     star(s,o,.049*k,j%2?gold:ice)
     s.glow(o,.091,ice,k*.597)
   }
 }
}

const persimmon=[1.69,.162,.059],coral=[2.19,.402,.164]
export function kite(s,q,a){
 const {low,t}=s,f=smooth(a/4.9)
 const p=[.07*sin(1.46*t)+f*(1.8+4.5*sin(f*3.95)),-f*6.08,f*9.1+.062*sin(3.28*t)]
 const g=joint(s,p,-.29-.109*sin(t*1.61)-f*.52,-.17*sin(2.34*t),.23*sin(t*1.171))
 // A paper goldfish stretched over a bowed bamboo spar. The irises and
 // scales are on both cheeks, so it still reads when circled in flight.
 const rows=[[-.474,.037,.028],[-.409,.128,.123],[-.265,.194,.229],[-.094,.203,.249],
    [.063,.177,.214],[.224,.119,.136],[.351,.059,.061]]
 const n=low?8:14
 for(let i=0;i<n;i++){
   const at=(u,j)=>[u[0],u[1]*cos(tau*j/n),u[2]*sin(tau*j/n)]
   for(let j=1;j<rows.length;j++){
     const u=rows[j-1],v=rows[j]
     const c=j===1?gold:j===3?red:j>4?coral:persimmon
     g.quad(at(u,i),at(u,i+1),at(v,i+1),at(v,i),scale(c,.88+.27*sin(tau*(i+.5)/n)))
   }
 }
 g.ring([-.474,0,0],[0,.045,0],[0,0,.035],.016,gold,1,n)
 g.path([[-.26,0,.216],[.014,0,.359],[.191,0,.139]],.009,brass)
 g.tri([-.26,0,.215],[.007,0,.366],[.179,0,.15],pink)
 for(const e of sides){
   const cheek=joint(g,[-.302,e*.192,.043],0,0,-e*.297)
   cheek.oval(0,0,0,.101,.096,cream)
   cheek.oval(-.013,e*.007,0,.071,.069,ink)
   cheek.oval(-.038,e*.012,.029,.022,.021,cream)
   if(!low)for(let j=0;j<3;j++)for(let k=-1;k<=1;k++){
     const x=-.078+j*.093,z=k*.087,y=(.204-j*.021-.022*k*k)*e
     g.path([[x,y,z-.041],[x+.037,y-e*.007,z-.022],[x+.043,y-e*.009,z+.009],[x,y,z+.041]],.006,gold)
   }
   g.tri([-.191,e*.163,-.071],[.047,e*.347,-.237],[.021,e*.148,-.113],red)
   g.line([-.191,e*.171,-.072],[.047,e*.347,-.237],.009,cream)
   const flap=.112*sin(t*6.26)
   const fork=[.706,flap,.231*e],root=[.308,0,.062*e]
   g.quad(root,fork,[.572,flap*.61,0],[.336,0,0],e>0?red:coral)
   g.line(root,fork,.01,gold)
   g.line(fork,[.572,flap*.61,0],.014,cream)
   const tail=(i,v)=>{
     const r=i/9
     return [.607+.715*r+.067*sin(t*5-r*6)*r,flap+.059*sin(2*t-r*4),e*(.141+.047*r)-.67*r*r+.089*r*sin(t*3.81-7*r)+v*.032]
   }
   for(let j=0;j<9;j++)g.quad(tail(j,-1),tail(j,1),tail(j+1,1),tail(j+1,-1),j%3===2?paper:e>0?pink:gold)
 }
 const end=g.pt([-.148,-.009,-.211])
 const peg=s.at.local([-36,84.37,9.28])
 const line=blend(peg,add(end,[-.13+.28*sin(3.64*t),0,-1.08]),smooth(a*2))
 s.path([end,add(blend(end,line,.58),[.092*sin(t*1.676),0,-.148]),line],.006,cream)
 burst(s,[0,0,-.184],a,1.61)
 if(a>0)burst(s,p,a-1.24,1.26,[gold,cream,ice])
}
