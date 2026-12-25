// Keepsakes use the town's ordinary cut-paper and lacquer pass. All motion
// comes from the stage clock, including the reflection and still-photo pass.
import {blend,clamp,smooth} from '../sim.js'
import {ambientClock,shows} from './program.js'
import {rod,star,tau} from './stagecraft.js'
import {box,lathe,scale} from './pavilions.js'
import {brass,gold,paper,cream,ink,wine,red,timber,jade,pink,sides} from './market-craft.js'

const {sin,cos,PI}=Math
const china=[.59,.97,1.09],leaf=[.056,.43,.167],honey=[.987,.307,.019]
const blue=[.006,.084,.36],sky=[.076,.769,2.91]
const rice=[1.72,1.86,1.72],flame=[1.26,.013,.027]
const xy=(x,y,z,r,a)=>[x+r*cos(a),y+r*sin(a),z]

function daisy(s,x,y,z,r){
 const stem=[x,y,z],point=(k,a)=>{
   const d=sin(a)*k*r
   return [x+k*r*cos(a),y+.75*d,z+.643*d+.016*k]
 }
 for(let j=0;j<10;j++){
   const a=tau*j/10
   s.quad(stem,point(.727,a-.235),point(1,a-.08),point(.944,a+.11),j%2?cream:rice)
   s.tri(stem,point(.944,a+.11),point(.657,a+.291),j%2?paper:rice)
 }
 s.ball([x,y-.006,z+.011],[r*.302,r*.302,r*.291],[1.59,.45,.023],8)
}

function cake(s,x,y,z){
 // A baked bream on its side, head towards the guest, fluted dorsal
 // fin and a crisp, forked tail. The paper liner sits inside the glaze.
 const p=(u,v,h)=>[x+.94*u-.342*v,y+.342*u+.94*v,z+h]
 const skin=(u,v)=>p(u,v,.054+.069*Math.sqrt(Math.max(0,1-((u+.039)/.174)**2-(v/.103)**2)))
 const crust=[.425,.108,.019]
 let prev
 for(const [k,h,c] of [[.87,.006,crust],[.99,.042,honey],[1,.061,honey],[.91,.076,honey],[.697,.101,honey],[.424,.114,honey],[0,.121,honey]]){
   const row=[],n=s.low?9:16
   for(let j=0;j<n;j++)row.push(p(-.039+cos(j*tau/n)*k*.174,sin(j*tau/n)*k*.103,h))
   if(prev)for(let j=0;j<n;j++){
     const next=(j+1)%n
     s.quad(prev[j],prev[next],row[next],row[j],scale(c,.95+.24*sin(j*tau/n)))
   }
   prev=row
 }
 for(const sign of sides){
   s.quad(p(.052,.052*sign,.065),p(.244,.106*sign,.061),p(.207,0,.042),p(.069,0,.084),honey)
   s.tri(p(-.081,.083*sign,.05),p(-.006,.139*sign,.054),p(.099,.076*sign,.037),brass)
   if(!s.low){
     for(const k of [.03,.062,.09])s.line(p(.114,.018*sign,.075),p(.204+.31*k,k*sign,.066),.003,crust)
     s.line(p(-.048,.082*sign,.069),p(-.006,.13*sign,.058),.003,crust)
   }
 }
 if(!s.low){
   for(let i=0;i<3;i++)for(let j=0;j<3;j++){
     const u=i*.044-.044-(j%2)*.012,v=(j-1)*.043
     s.path([skin(u,v-.022),skin(u+.014,v-.011),skin(u+.018,v),skin(u+.015,v+.012),skin(u,v+.022)],.003,crust)
   }
   s.path([skin(-.106,.066),skin(-.085,.022),skin(-.083,-.012),skin(-.11,-.063)],.004,crust)
 }
 s.ball(skin(-.144,.022),[.017,.018,.009],ink,8)
 s.ball(p(-.148,.024,.112),[.006,.006,.004],paper,5)
}
export function teaTable(s){
 const sides=s.low?10:22
 // Narrow foot tucked against the tree roots, with a lacquer top and
 // scalloped celadon plate. The lawn and small pavilion remain passable.
 lathe(s,0,0,[[.227,-.063,timber],[.256,.063,wine],[.251,.084,brass],[.137,.102,wine],
   [.104,.357,timber],[.197,.401,brass],[.405,.434,wine],[.407,.478,gold],[.411,.494]],sides,wine)
 lathe(s,0,0,[[.177,.494,jade],[.186,.52,china],[.361,.558,china],[.363,.581,gold],
   [.343,.586,jade],[.305,.564]],sides,[.927,.855,.611])
 if(!s.far){
   cake(s,.032,-.079,.565)
   lathe(s,.098,.159,[[.071,.564,brass],[.082,.579,jade],[.108,.697,china],[.106,.717,gold],
    [.095,.718,china],[.09,.695]],s.low?9:15,[.34,.261,.04])
   s.ring([.099,.158,.698],[.059,0,0],[0,.059,0],.002,paper,.53,10)
 }
 // One upright blossom gives the keepsake a readable silhouette at eye level.
 for(const [x,y,z,r] of [[-.2,.11,.695,.125],[-.077,.181,.631,.087],[-.226,-.023,.579,.069]]){
   if(s.low&&z<.66)continue
   s.line([-.13,.082,.565],[x,y,z],.007,leaf)
   s.quad([-.137,.087,.568],[x-.054,y-.027,.607],[x-.122,y+.025,.649],[x-.018,y+.01,.608],leaf)
   daisy(s,x,y,z,r)
 }
 if(!s.view.mirror){
   s.flush(0)
   s.disk([0,0,.029],[.484,0,0],[0,.475,0],ink,.81)
   s.disk([0,0,.496],[.394,0,0],[0,.394,0],ink,.76)
   s.disk([.021,-.074,.568],[.309,.083,0],[-.036,.17,0],brass,.55)
   s.flush(1)
 }
 if(s.low)return
 for(let j=0;j<18;j++){
   const u=tau*j/18
   s.line(xy(0,0,.583,.348,u),xy(0,0,.582,.313,u+.032),.006,j%2?jade:gold)
 }
 for(let j=0;j<5;j++){
   const u=(j/5+s.t*(s.calm?.046:.32))%1
   s.glow([.078+.053*sin(u*6),.165,.722+.22*u],.035,paper,.26*sin(PI*u))
 }
}

function redApple(s,x,z,j){
 const o=[x,-.022,z],p=(u,v,h)=>[x+u,v-.022,z+h]
 // Stepped apple profile is wider at the shoulder, with a dimple at the stem.
 lathe(s,x,o[1],[[.058,z-.155,wine],[.14,z-.113,flame],[.187,z-.016,flame],
   [.183,z+.078,red],[.139,z+.135,red],[.076,z+.161,flame],[.023,z+.139]],s.low?8:15,wine)
 rod(s,p(0,0,.131),p(j*.024,0,.235),.016,.011,timber,6)
 s.quad(p(0,0,.185),p(j*.089,-.01,.173),p(j*.168,0,.262),p(j*.068,-.013,.251),leaf)
 s.line(p(0,-.018,.184),p(j*.147,-.018,.253),.006,gold)
 for(const face of sides){
   s.path([p(-.135,.116*face,.071),p(-.108,.123*face,.103),p(-.077,.135*face,.118)],.012,cream)
   star(s,p(.028,.187*face,-.019),.092,gold,1,.31,.483,5)
   star(s,p(.028,.19*face,-.019),.061,paper,1,.31,.483,5)
 }
 s.line(p(0,0,-.151),p(0,0,-.206),.007,brass)
 const x1=x+.036*sin(j+s.t*(s.calm?.28:1.54))
 const tag=(u,h,v=0)=>[x1+u*h/.32+u,-.041+v,z-.203-h]
 s.quad(p(-.053,-.018,-.204),p(.053,-.018,-.204),tag(.025,.303),tag(-.025,.287),j>0?gold:rice)
 s.line(p(0,-.031,-.205),tag(0,.288,-.012),.006,red)
 star(s,tag(0,.19,-.015),.044,flame,1,.12,.382,5)
 s.glow(p(.034,-.18,-.016),.151,gold,.214)
}
export function appleTags(s,frame,view){
 // In reverse shots the show hides the rack to keep the performer visible.
 // Retain just its outer post as the support for this pair of tags.
 const [x,y,z]=view.eye,dx=-x,dy=31-y
 const u=clamp((dx*2.28+dy*1.112)/(dx*dx+dy*dy||1),0,1)
 if(!view.mirror&&(z-5.91)*u<=3.7&&Math.hypot(2.28-dx*u,1.112-dy*u)<=1.179){
   box(s,0,0,-3.134,.144,.173,.256,jade)
   box(s,0,0,-2.878,.119,.139,.069,brass)
   box(s,0,0,-2.809,.048,.048,2.879,timber)
   for(const h of [-2.623,-.24,-.028])box(s,0,0,h,.066,.066,.057,gold)
   rod(s,[0,0,.07],[0,0,.21],.048,.048,red,6)
 }
 box(s,-.451,0,-.028,.526,.046,.068,jade)
 rod(s,[-.832,0,-.027],[0,0,-.582],.016,.027,brass,6)
 box(s,0,0,-.576,.069,.063,.066,brass)
 box(s,-.954,0,-.051,.042,.057,.108,gold)
 for(const j of sides){
   const root=-.487+.236*j,z=-.899+j*.093
   const x=root+.033*sin(j+s.t*(s.calm?.23:1.49))
   s.line([root,0,-.032],[x+j*.024,-.022,z+.235],.009,gold)
   box(s,root,0,-.035,.028,.059,.088,wine)
   s.ball([x,-.016,z+.279],[.041,.045,.041],gold,7)
   redApple(s,x,z,j)
 }
}

// Five plaited loops. The thread alternates over and under its neighbours
// so the sailor's knot retains depth even from either end of the bridge.
export function echoKnot(s){
 const n=s.low?9:19
 // The finial is at [47.34,31.82]; tie both ends around the rail itself.
 s.path([[-.142,.315,-.298],[-.156,.243,-.209],[0,.029,.002],
   [.156,.243,-.209],[.142,.315,-.298]],.021,blue)
 s.ring([0,.309,-.298],[.155,0,0],[0,.149,0],.024,sky,1,n)
 for(let j=0;j<5;j++){
   const t=tau*j/5+PI/2
   for(let i=0;i<2;i++){
     const r=.138-.037*i
     const point=u=>{
       const a=tau*u/n,d=.145+r*cos(a),e=r*.787*sin(a)
       return [d*cos(t)-e*sin(t),.032*sin(a*2+j*1.41)-.025*i,d*sin(t)+e*cos(t)]
     }
     const color=i?rice:blue
     let prev
     for(let k=0;k<=n;k++){
       const a=point(k)
       if(s.low){
         if(k)s.line(prev,a,.024,color)
         prev=a
         continue
       }
       const angle=tau*k/n,h=Math.cos(angle),v=Math.sin(angle)*.787
       const row=[]
       for(let l=0;l<6;l++){
         const w=.0215*cos(l*tau/6)
         row.push([a[0]+w*(h*cos(t)-v*sin(t)),a[1]+.0215*sin(l*tau/6),a[2]+w*(h*sin(t)+v*cos(t))])
       }
       if(prev)for(let l=0;l<6;l++){
         const next=(l+1)%6
         s.quad(prev[l],prev[next],row[next],row[l],scale(color,.75+.264*cos(l-1)))
       }
       prev=row
     }
   }
 }
 s.ball([0,-.054,0],[.097,.039,.097],sky,9)
 star(s,[0,-.096,0],.078,gold,1,.31,.43,5)
 for(const j of sides){
   const t=s.t*(s.calm?.28:1.73)+j*.49
   const x=j*.137+.019*sin(t),z=-.372+j*.065
   s.path([[j*.074,-.006,-.122],[x,-.03,z],[x+.028*sin(t),-.05,z-.226]],.009,paper)
   s.ball([x,-.029,z],[.032,.032,.045],j<0?gold:sky,7)
   const u=x+.028*sin(t)
   for(let k=-1;k<=1;k++)s.line([u,-.053,z-.106],[u+k*.036+.017*sin(t),-.066,z-.263],.012,k===0?rice:blue)
 }
 const x=.038*sin(s.t*(s.calm?.33:1.48))
 s.line([0,-.06,-.044],[x,-.1,-.254],.009,gold)
 lathe(s,x,-.1,[[.131,-.479,gold],[.127,-.454,blue],[.163,-.411,sky],
   [.159,-.353,sky],[.126,-.3,china],[.072,-.265,gold],[.029,-.251]],s.low?7:14,gold)
 s.ball([x,-.11,-.49],[.042,.042,.051],gold,7)
 for(const side of sides)star(s,[x,-.102+side*.163,-.378],.061,cream,1,.1,.38)
 s.glow([x,-.266,-.39],.22,sky,.216)
 if(!s.low){
   const y=-.166,b=x*1.73
   s.line([x,-.11,-.49],[b,y,-.565],.005,paper)
   s.quad([b-.057,y,-.56],[b+.057,y,-.56],[b*2+.057,y+.012,-.82],[b*2-.057,y+.012,-.851],china)
   star(s,[b*1.53,y-.006,-.692],.044,blue,1,.307,.46,5)
   for(const h of [-.582,-.787])s.line([b*(h<-.7?1.91:1.15)-.055,y-.007,h],[b*(h<-.7?1.91:1.15)+.055,y-.007,h],.005,gold)
 }
}

function whale(s,p,c,accent){
 // A backlit paper skin over an asymmetric bamboo frame. Give the belly,
 // back and narrow tail one continuous profile, then fork the flukes.
 const n=s.low?9:18
 let prev
 for(const [x,w,h,z,binding] of [
   [-.47,.007,.008,.033],[-.443,.121,.118,.034],[-.367,.19,.188,.029],[-.263,.225,.226,.024],
   [-.104,.246,.255,.02,1],[.066,.229,.233,.016,1],[.196,.164,.154,.014],
   [.302,.104,.099,.043],[.373,.071,.073,.094],[.425,.057,.048,.168],[.453,.041,.022,.188]
 ]){
   const row=[]
   for(let j=0;j<n;j++)row.push(p(x,w*cos(j*tau/n),z+h*sin(j*tau/n)))
   if(prev)for(let j=0;j<n;j++){
     const a=(j+.5)*tau/n,next=(j+1)%n
     const white=sin(a)<-.34&&x<.302
     const k=(white?.87:.58)+.18*cos(a*.95)+.09*cos((x+.13)*7)+.22*sin(a)
     s.quad(prev[j],prev[next],row[next],row[j],scale(white?rice:c,k))
     if(binding)s.line(row[j],row[next],.005,gold)
   }
   prev=row
 }
 for(const side of sides){
   const v=(x,y,z)=>p(x,y*side,z)
   const a=v(.37,.009,.136),b=v(.449,.017,.206),d=v(.522,.135,.289)
   const tip=v(.518,.253,.315),wing=v(.365,.177,.226),end=v(.349,.084,.137)
   s.quad(a,b,d,wing,c)
   s.tri(wing,d,tip,c)
   s.tri(end,a,wing,accent)
   s.tri(wing,end,tip,scale(c,.52))
   if(!s.low)s.path([a,wing,tip],.005,accent)
   const root=v(.006,.196,-.049),edge=v(.139,.174,.014),point=v(.177,.384,-.092)
   s.quad(root,v(.036,.314,-.11),point,v(.091,.271,-.014),accent)
   s.tri(root,edge,v(.091,.271,-.014),scale(c,.62))
   s.tri(edge,v(.091,.271,-.014),point,c)
   s.ball(v(-.277,.226,.048),[.033,.021,.034],ink,8)
   s.ball(v(-.285,.246,.058),[.011,.011,.011],paper,5)
   s.ball(v(-.214,.234,.003),[.033,.011,.017],pink,6)
   star(s,v(-.019,.241,.058),.073,accent,1,.314,.38,5)
   if(!s.low){
     s.path([v(-.464,.028,-.007),v(-.447,.116,-.02),v(-.384,.166,.006)],.006,blue)
     for(let j=0;j<3;j++)s.line(v(-.102+j*.069,.225,-.076),v(-.102+j*.066,.163,-.172),.004,china)
   }
 }
 const [x,y,h]=p(-.102,0,0)
 lathe(s,x,y,[[.078,h+.25,brass],[.067,h+.283,gold],[.041,h+.292]],s.low?6:9,wine)
 s.glow([x,y-.25,h+.042],.31,c,.31)
 if(!s.low){
   const t=s.t*(s.calm?.23:.77)+x*.126
   for(const side of sides)for(let j=0;j<3;j++){
     const u=(t+j/3)%1,a=u*.186*side
     s.glow(p(-.102+a,0,.296+.69*u*(1-u)),.066,sky,.85*sin(PI*u))
   }
 }
}
export function twinWhales(s){
 const t=s.t*(s.calm?.281:.693)
 const pair=[]
 for(const j of sides){
   const x=.587*j+.695*sin(t*.653),y=.258*j+.154*cos(t*.653+j*.2)
   const z=.237+.043*cos(t*2+j*.81)
   const p=(a,b,h)=>[x+a,y+b,z+h+.037*a*sin(t*2+j)]
   whale(s,p,j<0?sky:[1.59,.579,.151],j<0?rice:cream)
   pair.push([x,y])
 }
 if(s.view.mirror)return
 s.flush(0)
 for(const [x,y] of pair){
   for(let i=0;i<(s.low?1:3);i++){
     const f=(t*.473+i/3)%1,r=.44+f*.33
     s.ring([x,y,.016],[r,0,0],[0,r*.52,0],.006,china,.63*(1-f),s.low?12:27)
   }
 }
 s.flush(1)
}

const sugar=[.085,1.57,5.7],frost=[1.26,2.93,4.73]
export function blueSugar(s,frame){
 const event=frame.walk?.event
 const c=frame.stage?.id==='drum'&&frame.clock?.playing?frame.clock:ambientClock(shows[0],s.t,0)
 const trigger=event?.spot?.id==='fireworks'&&event.age>=0&&event.age<3.55
 if(!trigger&&!c.playing)return
 // Timed with the drum's opening and each new sixteen-beat phrase. V always
 // launches an immediate special shell, even during the quiet intermission.
 const age=trigger?event.age:(c.beat%16)*60/c.bpm
 if(age<0||age>=3.54)return
 const p=[0,0,0],small=s.low||s.calm
 if(age<.62){
   const u=age/.62,h=-3.44*(1-u)**2
   s.line([0,0,h-.57],[0,0,h],.018,frost,.72)
   s.glow([0,0,h],.44,sugar,.83)
 }else{
   const v=age-.62,fade=1-smooth((v-1.19)/1.72),r=1.39*(1-Math.exp(-v*4.37))
   const corner=j=>{
     const a=PI*.5+j*PI/5+.014*v,k=j%2?.43:1
     return [cos(a)*k,sin(a*2)*.153,sin(a)*k]
   }
   // A five-point shell with gold hearts, short tails and cold white cores.
   const n=small?5:10
   for(let i=0;i<10;i++)for(let j=0;j<n;j++){
     const [x,y,z]=blend(corner(i),corner(i+1),j/n),id=i*n+j
     const dot=(f,d)=>[x*f,y*f,z*f-.16*d*d]
     const tip=dot(r,v),tail=dot(r*(.91-.24*Math.exp(-v*3)),v-.11)
     const k=fade*(.914+.086*sin(id*41+v*13))
     s.line(tail,tip,.013,sugar,k)
     s.glow(tip,j?.18:.33,j?sugar:frost,k)
     if(!j&&!(i%2))star(s,tip,.092,cream,k,v,.28)
     if(!small&&j%3===0){
       const h=dot(r*(1.25+.076*cos(id)),v*1.19)
       s.glow(h,.097,gold,k*.89)
     }
   }
   const hit=1-smooth(v/.46)
   if(hit)s.glow(p,.99,frost,hit)
   for(let j=0;j<(small?12:32);j++){
     const a=tau*j/(small?12:32),x=cos(a)*r,y=sin(a*5)*r*.231,z=sin(a)*r
     const size=.27+.06*cos(j*5)
     const point=f=>[x*f,y*f,z*f-.13*v*v]
     s.line(point(.064),point(size),.009,sugar,fade*.73)
     s.glow(point(size),.117,frost,fade*.8)
   }
 }
 s.flush(2)
}
