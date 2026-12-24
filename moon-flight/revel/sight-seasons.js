// Three physical guests. Only their small light motes face the camera.
// The moon bridge has no collision. The real bridge and tea sill keep theirs.
import {rod,star,tau} from './stagecraft.js'
import {scale,box} from './pavilions.js'
import {sides,ink,gold,cream,paper,pink,red,wine,brass,timber,ice,night,blossom} from './market-craft.js'

const {sin,cos,PI}=Math
const frost=[.826,1.788,2.863],glaze=[.223,.697,1.634],dusk=[.061,.227,.719]
const coral=[1.708,.481,.079],silk=[1.624,.954,.301]

function taper(s,path,widths,tint,edges=8){
 for(let j=1;j<path.length;j++){
   const r=widths[j]
   rod(s,path[j-1],path[j],widths[j-1],r,tint,edges)
   if(j<path.length-1&&!s.far)s.ball(path[j],[r,r,r],tint,edges)
 }
}

function moonBridge(s,k){
 const p=(x,y=0)=>[x,y,-1.059-.108*x*x]
 s.flush(0)
 for(let j=0;j<28;j++){
   const x=(j-14)*.167,h=x+.167,b=.96-.948*(x/2.341)**2
   s.quad(p(x,-.39),p(h,-.39),p(h,.39),p(x,.39),dusk,b*(.176+.303*k))
   for(const e of sides)s.line(p(x,e*.384),p(h,.384*e),.013,frost,b*(.257+.691*k))
   s.line(p(x,-.357),p(x,.357),.008,glaze,b*(.411+.529*k))
 }
 s.flush(1)
 if(s.far)return
 // The moon is a thin crescent in the antlers, independent of sky weather.
 for(let i=0;i<15;i++){
   const v=i*2.617+.346*s.t
   const u=1-(i*.7141+s.t*.327)%1,x=1.891*cos(v)
   const pt=[x,.23*sin(v),p(x)[2]+(1-u)*(.28+.259*k)]
   star(s,pt,.036*u,frost,1,v)
 }
}

export function moonDeer(s,q){
 const k=q.k,t=s.t,a=.018*sin(2.278*t)
 moonBridge(s,k)
 const hoof=(x,y)=>[x,y,-1.009-.108*x*x]
 for(const e of sides){
   const h=e*.13
   const lifted=e<0?.399*k:0
   const arm=[-.325,h,-.219+a],knee=[-.37-.668*lifted+.068*e,h,-.59+.462*lifted]
   const at=hoof(-.347+e*.128-.16*lifted,h)
   at[2]+=lifted
   const hip=[.387,h,-.141+a],back=hoof(.528-e*.198,h)
   const shade=e===1?dusk:glaze
   taper(s,[arm,knee,at],[.096,.045,.028],shade,6)
   taper(s,[hip,[.343-e*.096,h,-.443],[.512-e*.152,h,-.643],back],[.118,.079,.044,.027],shade,6)
   for(const end of [at,back]){
     s.ball(end,[.069,.047,.049],frost,6)
     s.glow(end,.214,ice,.22+.6*k)
   }
 }
 s.ball([.05,0,-.152+a],[.548,.214,.252],dusk,14)
 s.ball([.373,0,-.151+a],[.265,.211,.268],dusk,11)
 s.ball([-.295,0,-.142+a],[.226,.226,.241],glaze,11)
 const head=[-.619,-.04,.389+.112*k+.025*sin(2.117*t)]
 taper(s,[[-.334,0,-.116+a],[-.427,0,.107],head],[.195,.158,.093],glaze)
 s.path([[-.439,-.175,-.22],[-.523,-.106,.087],[-.647,-.088,head[2]-.04]],.017,frost)
 const tail=[.752,.017,.067+a+.079*sin(2.629*t)]
 rod(s,[.46,0,-.11],tail,.092,.017,frost)
 if(!s.far)for(let j=0;j<13;j++){
   const x=(j%5)*.139-.188,z=-.017-(j%3)*.077+a
   const d=.211*Math.sqrt(Math.max(.242,1-((x-.047)/.625)**2-((z+.148)/.29)**2))
   star(s,[x,-d-.018,z],j%3?.019:.038,frost,1,t*.413+j)
 }
 const p=(x,y,z)=>[head[0]+x,head[1]+y,head[2]+z]
 s.ball(head,[.211,.163,.173],glaze,11)
 const nose=p(-.203,-.085,-.108+.062*k)
 rod(s,p(-.067,-.029,-.026),nose,.139,.071,frost)
 s.ball(nose,[.066,.061,.061],frost,8)
 s.ball([nose[0]-.062,nose[1]-.038,nose[2]+.023],[.042,.039,.031],night,8)
 s.ball(p(-.073,-.156,.024),[.047,.023,.042],night,8)
 star(s,p(-.083,-.179,.035),.024,cream)
 for(const e of sides){
   const pos=(x,y,z)=>p(x*e+.011,y+.053*e,z)
   const tip=pos(.364,.026,.217+.042*sin(t*1.824+e))
   s.tri(pos(.069,.019,.117),tip,pos(.155,.016,-.029),glaze)
   s.tri(pos(.112,.002,.104),tip,pos(.176,.001,.017),ice)
   const path=[[.062,.038,.095],[.113,.054,.269],[.293,.053,.428],[.348,.074,.644]]
   const antler=(nodes,widths)=>taper(s,nodes.map(v=>pos(...v)),widths,scale(frost,.547+k*.55),6)
   antler(path,[.031,.026,.021,.007])
   antler([path[2],[.45,.066,.461],[.527,.072,.591]],[.019,.015,.004])
   antler([path[1],[.162,.044,.451],[.125,.045,.542]],[.021,.013,.004])
   const top=pos(...path[3])
   star(s,top,.031+.038*k,cream,1,t*.79)
   s.glow(top,.203,ice,.247+.46*k)
 }
 const crescent=(i,r)=>p(.013+r*cos(tau*i/26),.036,.514+r*sin(tau*i/26))
 const inner=i=>p(.055+.079*cos(tau*i/26),.036,.543+.079*sin(tau*i/26))
 for(let j=0;j<26;j++)s.quad(crescent(j,.132),crescent(j+1,.132),inner(j+1),inner(j),cream)
 s.glow(p(0,.024,.526),.361,ice,.424+.376*k)
}

function starCarp(s,e,k){
 const t=s.t+.621*e,warm=e>0
 const skin=warm?silk:glaze,edge=warm?cream:frost,patch=warm?coral:dusk
 const p=(u,y=0,z=0)=>{
   const a=t*2.893-u*3.827,j=t*.907
   const x=.686-u*1.32+.246*sin(j)+e*.236
   const d=e*.178+.087*sin(a)*u+.073*cos(j)
   return [x,d+y,e*(.39-.107*k)+.094*cos(j-u*3.6)+.116*sin(a)*u+z]
 }
 const ribs=[[0,.037],[.052,.131],[.215,.211],[.367,.221],[.481,.176],[.58,.137],[.698,.079],[.773,.055]]
 const n=s.low?7:12
 const point=([u,r],j)=>p(u,r*.815*cos(tau*j/n),r*sin(tau*j/n))
 for(let i=1;i<ribs.length;i++){
   const a=ribs[i-1],b=ribs[i]
   for(let j=0;j<n;j++){
     const z=sin(tau*(j+.5)/n)
     const c=z<-.549?edge:(i===2||i===4&&j%7<4||i===6)&&z>.04?patch:skin
     s.quad(point(a,j),point(a,j+1),point(b,j+1),point(b,j),scale(c,.813+.19*z))
   }
 }
 s.ball(p(.014),[.039,.053,.048],skin,7)
 s.line(p(-.005,-.039),p(.025,-.074,-.024),.009,ink)
 for(const side of sides){
   s.ball(p(.1,side*.129,.029),[.044,.034,.046],ink,8)
   s.ball(p(.09,side*.159,.045),[.016,.012,.015],cream,6)
   const fin=p(.477,side*(.322+.071*sin(4.127*t)),-.122)
   s.tri(p(.244,side*.155,.023),fin,p(.372,side*.146,-.052),edge)
   s.line(p(.268,side*.162,.007),fin,.007,skin)
   const gill=[]
   for(let j=0;j<=5;j++){
     const v=(j/5-.5)*1.36
     gill.push(p(.209+.043*cos(v),side*.173*cos(v),.209*sin(v)))
   }
   s.path(gill,.009,edge)
 }
 s.tri(p(.225,0,.201),p(.531,0,.287),p(.568,0,.117),edge)
 for(const side of sides){
   const edgeAt=(j,f)=>p(.748+j*.036,.01*j,side*(.012+f*j*.036+.072*sin(j*PI/9)))
   for(let j=0;j<9;j++){
     s.quad(edgeAt(j,1),edgeAt(j+1,1),edgeAt(j+1,.261),edgeAt(j,.261),j<4?skin:edge)
     s.line(edgeAt(j,.264),edgeAt(j+1,.264),.009,patch)
     s.line(edgeAt(j,.721),edgeAt(j+1,.721),.006,skin)
   }
 }
 if(s.far)return
 for(let i=0;i<8;i++){
   const u=.293+.052*i
   star(s,p(u,-(i<4?.171:.124),.028*cos(i*4)),i%2?.014:.029,edge,1,t+i)
 }
 // Delayed twin ribbons follow the exact path of the caudal fin.
 s.flush(0)
 for(const side of sides)for(let j=0;j<15;j++){
   const pt=f=>p(1.035+f*.088,.084,side*(.261-.013*f))
   const fade=(1-j/15)*(.25+.753*k)
   s.line(pt(j),pt(j+1),.014,edge,fade)
   if(j%2===0)star(s,pt(j),.061*fade,edge,fade,t+j)
 }
 s.flush(1)
 s.glow(p(.524),.61,skin,.183+.358*k)
}

export function silkKoi(s,q){
 for(const e of sides)starCarp(s,e,q.k)
 if(s.low)return
 for(let i=0;i<18;i++){
   const a=i*2.41+s.t*.611
   const p=[1.289*cos(a),.041*sin(a*3),.794*sin(a)]
   const c=i%2?gold:ice
   const r=(.018+.026*q.k)*(.57+.43*cos(i+s.t*3.141))
   star(s,p,r,c,1,a)
   s.glow(p,4*r,c,.41)
 }
}

// The sill is a continuation of the aquarium cabinet. The fox stays on the
// cushion as it breathes; its head lifts only enough to twitch a sleepy ear.
export function lightFox(s,q){
 const t=s.t,k=q.k
 const amber=[1.871,.676,.153],ivory=[2.027,1.61,.856]
 box(s,0,.176,-.923,.427,.445,.541,[.012,.186,.228])
 box(s,0,.142,-.407,.463,.477,.074,timber)
 box(s,0,.142,-.373,.468,.48,.017,brass)
 s.ball([0,0,-.282],[.46,.331,.097],wine,14)
 s.ball([0,0,-.257],[.447,.321,.081],red,13)
 s.ring([0,0,-.271],[.451,0,0],[0,.331,0],.008,gold,1,24)
 for(const e of sides){
   s.line([.349*e,-.273,-.913],[.349*e,-.273,-.411],.009,brass)
   const tassel=[.41*e,-.157,-.293]
   s.line(tassel,[.419*e,-.208,-.345],.007,gold)
   s.ball(tassel,[.024,.025,.022],gold,6)
 }
 for(const z of [-.447,-.868])s.line([-.349,-.273,z],[.349,-.273,z],.008,brass)
 s.ring([0,-.276,-.659],[.129,0,0],[0,0,.129],.006,brass,1,24)
 blossom(s,0,-.286,-.659,.081,brass)
 const lift=.009+.009*sin(t*2.793),rise=.027*k+.441*lift
 s.ball([.084,.038,-.027+lift],[.288,.192,.192+lift],amber,13)
 s.ball([-.051,.003,-.105],[.239,.197,.114],ivory,11)
 for(const e of sides)s.ball([-.143+.068*e,-.173,-.139],[.073,.078,.067],cream,9)
 const p=(x,y,z)=>[-.132+x,-.091+y,.018+rise+z-.116*x]
 for(const e of sides){
   const shake=sin(t*15.2+e)*k*Math.max(0,sin(t*2.653+e))
   const corner=p(.168*e+.014*shake,.019,.274-.028*shake)
   const a=p(.042*e,-.076,.127),b=p(.197*e,-.056,.026)
   s.tri(a,corner,b,silk)
   s.tri(a,corner,p(.082*e,.092,.079),amber)
   s.tri(b,corner,p(.082*e,.092,.079),amber)
   s.tri(p(.103*e,-.089,.132),[corner[0]*.942,corner[1]-.028,corner[2]-.035],p(.177*e,-.081,.073),pink)
 }
 s.ball(p(0,0,0),[.193,.151,.171],silk,15)
 for(const e of sides){
   s.ball(p(.091*e,-.065,-.046),[.116,.103,.091],ivory,11)
   s.tri(p(.146*e,-.082,.014),p(.236*e,-.061,-.024),p(.152*e,-.089,-.103),ivory)
   s.path([p(.037*e,-.164,.005),p(.068*e,-.171,-.009),p(.093*e,-.171,-.006),p(.119*e,-.164,.014)],.007,wine)
   s.line(p(.112*e,-.165,-.038),p(.151*e,-.156,-.02),.006,coral)
 }
 s.ball(p(0,-.126,-.069),[.084,.064,.051],cream,10)
 s.ball(p(0,-.192,-.046),[.019,.014,.012],ink,7)
 blossom(s,...p(0,-.147,.071),.037,red,.124)
 const curl=[[.204,.051,-.069],[.311,.011,-.079],[.328,-.104,-.083],[.231,-.197,-.092],[.092,-.246,-.128],[.011,-.252,-.134]]
 const width=[.081,.104,.112,.116,.082,.046]
 taper(s,curl.slice(0,-1),width,coral,9)
 const tuft=[-.144-.017*sin(2.734*t),-.317,-.097+.032*k]
 taper(s,[curl.at(-2),curl.at(-1),tuft],[.081,.077,.009],cream,10)
 if(!s.far){
   const u=t*.496%1,v=sin(PI*u)
   const b=p(-.208+.047*cos(t*2.891),-.194,.025+u*.229)
   s.flush(0)
   s.oval(...b,.037*v,.034*v,ice,11,v*.396*k)
   s.ring(b,[.038*v,0,0],[0,0,.035*v],.002,cream,v*.619*k,12)
   s.flush(1)
   if(k>.05)star(s,b,.018*v*k,cream,1,t)
   for(let j=0;j<7;j++){
     const a=t*.476+j*2.341
     const pt=[.392*cos(a),.091*sin(a),.092+.132*cos(a*2.34)]
     const r=(.017+.019*k)*(.59+.41*cos(a*4))
     star(s,pt,r,cream,1,a)
   }
 }
 s.glow(p(.04,0,.091),.382,gold,.29+.157*k)
}
