import {star,tau,rod,pearl} from './stagecraft.js'
import {scale,lathe} from './pavilions.js'
import {sides,ink,wine,red,gold,brass,paper,cream,ice,pink,blossom,mapped} from './market-craft.js'
import {crane} from './sight-animals.js'

const {sin,cos,PI}=Math
const blue=[.037,.374,.963],mint=[.128,1.449,1.431],scarlet=[1.317,.073,.034],copper=[.681,.141,.019]

function paperPlane(s,x,y,z){
 const tip=[x-.196,y-.716,z-.041],keel=[x+.061,y+.233,z-.176]
 for(const e of sides){
   const edge=[x+e*.582,y+.311,z+.164],rib=[x+.098*e,y+.138,z+.017]
   s.tri(tip,edge,rib,e>0?cream:paper)
   s.tri(tip,keel,rib,e>0?[.394,.224,.35]:[.931,.617,.436])
   s.line(tip,edge,.012,gold)
   s.line(tip,rib,.011,brass)
   const points=[]
   for(let j=0;j<8;j++){
     const u=j/7
     points.push([edge[0]+.148*sin(4.142*u-s.t)*u,edge[1]+u*.841,
       edge[2]-.389*u+.116*sin(u*4.318+s.t*3.65)*u])
   }
   s.path(points,.009,ice)
 }
 star(s,tip,.081,gold,1,s.t)
 s.glow(tip,.193,paper,.43)
}

export function paperChase(s,q){
 const x=.176*sin(s.t*1.447),y=-.647,z=-.427+.079*sin(s.t*2.241)
 paperPlane(s,x,y,z)
 for(let j=-1;j<=1;j++){
   const side=Math.abs(j),u=j*.794+.118*sin(s.t*2.81+j*5.33)
   const v=.237+.379*side,w=.216+.314*side+.091*sin(2.719*s.t+j*3.62)
   const r=side?.596:.687,c=cos(.211*j),b=sin(.211*j)
   const at=([a,d,h])=>[u+r*(a*c-d*b),v+r*(a*b+d*c),w+h*r]
   const bird={t:s.t+j*4.334,
     tri:(a,b,c,t)=>s.tri(at(a),at(b),at(c),t),
     line:(a,b,k,t)=>s.line(at(a),at(b),k*r,t),
     ball:(p,[x,y,z],t,n)=>s.ball(at(p),[x*r,y*r,z*r],t,n)}
   crane(bird,q)
   if(!s.low)for(let i=0;i<7;i++){
     const a=(i/7+s.t*.766)%1
     const p=[u+.191*sin(3*i),v+.74*a,w-.317*a]
     star(s,p,.024*q.k*sin(PI*a),i%2?gold:ice,1,i)
   }
 }
}

// The little drummer balances on the left lantern rack of the big stage.
// The mallets and the spark fans use the same downbeat and jump.
export function drummer(s,q){
 const t=s.t,k=q.k,beat=.5-.5*cos(t*5.617)
 const air=q.p[2]-q.anchor[2]
 const z=.168+.034*k-.021*beat
 const tail=[[.083,.119,-.198],[.317,.047,-.241],[.461,.051,-.184],[.596,.078,.037],[.566,.099,.168]]
 const radii=[.069,.122,.118,.084,.012]
 for(let j=1;j<tail.length;j++){
   const tint=j===tail.length-1?cream:copper
   rod(s,tail[j-1],tail[j],radii[j-1],radii[j],tint,8)
   if(j<tail.length-1)s.ball(tail[j],Array(3).fill(radii[j]),tint,8)
 }
 lathe(s,0,0,[[.183,-.336,wine],[.184,-.291,scarlet],[.127,-.111,brass],[.181,.023]],10,scarlet)
 for(const e of sides){
   const x=.092*e
   s.line([x,0,-.267],[x+.048*e,-.016,-.388+.12*air],.043,copper)
   s.ball([x+.047*e,-.044,-.393+.06*air],[.071,.084,.048],ink,7)
   s.line([.109*e,-.094,-.018],[0,-.161,-.162],.013,cream)
   const height=beat*(e>0?.246:.149)+.188*k
   const hand=[.322*e,-.146,height-.192],elbow=[.22*e,-.047,-.159+.131*k]
   rod(s,[.077*e,0,-.014],elbow,.091,.075,scarlet,7)
   rod(s,elbow,hand,.082,.106,red,7)
   s.ball(hand,[.052,.053,.051],paper,7)
   const tip=[.481*e,-.157,height+.076]
   s.line([hand[0]-.043*e,hand[1],hand[2]-.075],tip,.014,brass)
   s.ball(tip,[.051,.053,.051],gold,8)
   if(!s.far){
     const f=(t*.894+e*.246+1)%1
     for(let j=0;j<12;j++){
       const p=r=>[tip[0]+.324*cos(tau*j/12)*r,tip[1]+.031*sin(j*4),
         tip[2]+.247*sin(tau*j/12)*r+.233*r]
       const c=j%3?gold:pink
       const w=.009*(1-f)*k
       if(w<.0005)continue
       s.line(p(f*.633),p(f),w,c)
       star(s,p(f),.021*(1-f)*k,cream,1,j)
     }
     s.glow(tip,.23,scarlet,.63*k)
   }
 }
 // The rack is above eye level. Look down at the applauding visitor.
 const angle=.431+.083*beat,c=cos(angle),h=sin(angle)
 const face=mapped(s,([a,d,u])=>[a,-.024+(d+.024)*c-u*h,z+u*c+(d+.024)*h])
 pearl(face,[0,-.024,0],[.219,.16,.195],cream,s.low?6:12)
 for(const e of sides){
   const p=(u,d,h)=>[u*e,d,h]
   face.tri(p(.063,-.043,.121),p(.205,-.056,.281),p(.203,-.071,.045),cream)
   face.tri(p(.11,-.064,.125),p(.181,-.077,.232),p(.193,-.083,.079),scarlet)
   face.line(p(.041,-.185,.023),p(.093,-.175,-.002),.011,wine)
   face.line(p(.093,-.175,-.002),p(.151,-.147,.036),.011,wine)
   face.line(p(.101,-.167,-.038),p(.162,-.126,-.017),.008,red)
   face.line(p(.056,-.169,.069),p(.139,-.127,.104),.014,red)
 }
 pearl(face,[0,-.182,-.049],[.023,.011,.014],ink,6)
 blossom(face,0,-.174,.088,.032,red)
 s.oval(0,-.181,-.211,.13,.123,copper,14)
 s.oval(0,-.19,-.211,.104,.1,paper,14)
 s.ring([0,-.197,-.211],[.091,0,0],[0,0,.088],.006,wine,1,16)
 blossom(s,0,-.204,-.211,.062,red)
}

function heart(a){
 return [.964*sin(a)**3,.037*sin(2*a),.058*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))+.166]
}
export function heartWhales(s,q){
 const k=q.k
 s.flush(0)
 for(let j=0;j<66;j++){
   const a=tau*j/66,b=tau*(j+1)/66
   s.line(heart(a),heart(b),.014,j%3?ice:pink,.173+.634*k)
 }
 s.flush(1)
 for(let i=0;i<5;i++){
   const a=i*tau/5+s.t*.633,[x,y,z]=heart(a)
   const c=cos(a),d=sin(a)
   const tint=[ice,mint,blue,ice,blue][i]
   const p=(u,b,h)=>[x+u*c-b*d,y+u*d+b*c,z+h]
   s.ball([x,y,z],[.18,.113,.136],tint,10)
   s.ball(p(.01,-.047,-.061),[.151,.081,.077],paper,9)
   for(const e of sides){
     s.ball(p(.083,e*.104,.021),[.022,.019,.023],ink,7)
     s.ball(p(.074,e*.12,.029),[.008,.008,.007],cream,5)
   }
   s.tri(p(-.108,.023,.08),p(-.113,-.029,-.078),p(-.246,.034,.047),tint)
   const h=.082+.051*sin(s.t*4.514+i)
   for(const e of sides)s.tri(p(-.211,.014,.036),p(-.352,.052,h+.104*e),p(-.278,.031,h*.864),tint)
   const fin=p(-.09,-.192,-.121)
   s.tri(p(-.097,-.114,.022),p(.018,-.131,-.027),fin,scale(tint,.767))
   s.line(p(0,0,-.128),p(-.016,-.004,-.217),.007,gold)
   star(s,p(-.017,-.014,-.227),.044,gold,1,a,.442,5)
   s.glow([x,y,z],.384,tint,.364)
 }
 if(k>.023){
   star(s,[0,-.061,-.092],.101*k,pink,1,s.t*.61)
   s.glow([0,0,-.094],.247*k,pink,.612)
 }
}
