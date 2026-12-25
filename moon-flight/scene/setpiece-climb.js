// All steps share the anchors the motion rig reads. A rung is centred
// 33 cm in front of the soles, including when descending from a parapet.
import {add} from '../sim.js'
import {rod,star,X,Y} from '../revel/stagecraft.js'
import {sides,brass,gold,cream,red,wine,ice,jade,pink,blossom,night} from '../revel/market-craft.js'
import {box,lathe,scale} from '../revel/pavilions.js'
import {burst,joint} from '../revel/vignette-craft.js'
import {slate,stone,rose,ivory,rope,cedar,orange,vermilion,plum,up,beam,hanging,deck,cue,lanternPost} from './setpiece-craft.js'

const {sin,cos,abs,round,max}=Math

function ladder(ctx,q,index,hot){
 const a=q.climb[index],p=index?q.climb[index-1].p:q.start,b=q.climb[index+1]
 const z=a.p[2]-p[2],n=max(1,round(abs(z)/.285)),h=z/n
 const last=z>0&&b?.kind==='ledge',top=last?b.p[2]-p[2]:z
 const white=q.id==='owl',river=q.id==='whale'
 // Finish the hand-holds at the top of the lip. A descending ladder opens
 // on the river side of the ledge so the player can lower both feet.
 const m=last?max(1,round((top-z)/.285)):0
 ctx.local(p,a.yaw,abs(top)+1,s=>{
   const rail=white?ivory:river?brass:vermilion
   if(river){
     const lo=z-.15,hh=.15-z
     box(s,0,.859,lo,.725,.449,hh,slate)
     for(let i=0;i<n;i+=2){
       const size=Math.min(2,n-i)*-h
       box(s,0,.593,h*i-size,.701,.208,size-.014,scale(stone,i%4===0?.342:.286))
     }
   }
   for(const e of sides){
     const x=e*.457,base=[x,.33,-.019],end=[x,.33,top+.043]
     beam(s,base,end,white?.057:.063,rail)
     if(white&&!s.low){
       let prev=base
       for(let i=0;i<=n*8+m*8;i++){
         const v=i/((m+n)*8),u=i*1.26,next=[x+.044*cos(u),.33+.044*sin(u),v*top]
         s.line(prev,next,.023,rope);prev=next
       }
     }
     if(last){
       // The underside of the platform is linked to the ladder, and struts
       // bear back towards the nearest facade rather than ending in midair.
       beam(s,[x,.33,z-.28],[x,.85,top-.112],.054,wine)
       beam(s,end,[x,.743,top-.054],.047,brass)
     }
     if(!index&&!river){
       box(s,x,.33,0,.085,.079,.158,brass)
       box(s,x,.33,.158,.076,.075,.041,gold)
     }
   }
   const tread=river?scale(stone,.65):white?rope:cedar
   for(let j=0;j<=n+m;j++){
     if(!j&&index&&q.climb[index-1].kind==='ladder')continue
     const k=j>n?z+(j-n)*(top-z)/m:j*h
     const lit=hot&&(j%3===0||j===n)
     const c=lit?(white?ice:gold):tread
     if(river)box(s,0,.333,k-.065,.557,.115,.084,c)
     else beam(s,[-.533,.33,k],[.533,.33,k],.042,c)
     if(!s.low||j%3===0){
       for(const e of sides){
         const x=e*.457
         s.line([x-.046,.271,k-.035],[x+.046,.271,k+.041],.018,white?wine:brass)
         s.line([x+.046,.269,k-.035],[x-.046,.269,k+.041],.018,white?red:gold)
       }
     }
     if(lit&&j>0&&!s.far)s.glow([-.431,.253,k],.133,white?ice:orange,.32)
   }
   if(hot&&!s.low){
     const t=(s.t*.73)%1
     for(const e of sides)star(s,[.456*e,.248,t*z],.087*sin(Math.PI*t),cream)
   }
 },37)
}

function terrace(ctx,p,yaw,w,d,tint=cedar,boom=0){
 ctx.local(p,yaw,2.4,s=>{
   deck(s,0,0,0,w,d,tint)
   for(const e of sides){
     const x=e*(w-.139)
     beam(s,[x,d-.11,-.714],[x,-d+.039,-.13],.052,wine)
     if(boom){
       const u=e*(w-.062)
       beam(s,[u,d-.142,0],[u,d-.142,boom],.048,vermilion)
       beam(s,[u,d-.142,boom],[u,-.148,boom],.039,brass)
       s.line([u,-.148,boom],[u,-.148,boom-.295],.013,wine)
       hanging(s,u,-.148,boom-.443,.145)
     }
   }
 },49)
}

function ridge(ctx,p,style,active){
 ctx.local(p,180,2,s=>{
   const w=1.08,d=style===1?.978:1.171
   deck(s,0,0,-.09,w,d,slate)
   // Ridge beams and raking brackets bear directly into the sloped roof.
   for(const e of sides)for(const j of sides){
     const y=j*(d-.231)
     beam(s,[.901*e,y,-.216],[e*.287,y,-.714],.064,wine)
     box(s,e*.736,y,-.377,.264,.061,.113,brass)
     box(s,e*.262,y,-.762,.077,.089,.523,cedar)
   }
   // Half-round glazed tiles with gilded end caps, a matching ridge strip
   // and clear gaps between the three jumps.
   for(let i=-5;i<=5;i++){
     const x=i*.193
     const col=i%2?slate:[.112,.233,.361]
     const a=[x,-d,-.077],b=[x,d,-.077]
     beam(s,a,b,.084,col)
     if(!s.low){
       for(let k=0;k<5;k++){
         const u=-d+.31+k*.397
         const cap=[x,u,-.077]
         rod(s,cap,[x,u+.027,-.077],.088,.089,scale(col,1.43),7)
       }
       s.oval(x,-d-.009,-.077,.079,.079,brass,9)
       s.oval(x,-d-.012,-.077,.057,.057,night,9)
       star(s,[x,-d-.013,-.077],.041,gold,1,i,.453,5)
     }
   }
   if(active){
     for(const e of sides){
       s.line([e*.77,-d,.018],[e*.77,d,.018],.012,gold)
       star(s,[e*.77,-d,.023],.102,cream,1,0,.253,4,[X,Y])
     }
   }
 })
}

function bells(ctx,q){
 q.chimes.forEach(([x,y,z],i)=>{
   ctx.local([x,y,z],180,1.88,s=>{
     const side=x>4.48?-1:1
     // Raked brass brackets keep the loose slips outside the runner's hair.
     const ledge=q.climb[[3,4,4,5,6][i]].p
     const foot=ledge[2]-z-.149
     const shift=Math.abs(y-ledge[1])>1?Math.sign(y-ledge[1])*.173:0
     beam(s,[0,0,foot],[0,0,.342],.033,vermilion)
     beam(s,[0,0,foot],[side*.146,shift,foot],.048,brass)
     box(s,0,0,foot-.043,.053,.052,.143,brass)
     beam(s,[0,0,.31],[.272*side,0,.31],.026,brass)
     const a=joint(s,[.23*side,0,.31],.147*sin(s.t*2.47+i*2.89))
     a.line([0,0,0],[0,0,-.133],.012,red)
     lathe(a,0,0,[[.154,-.35,ice],[.123,-.182,ivory],[.069,-.128]],9,brass)
     a.ring([0,0,-.348],[.151,0,0],[0,.151,0],.014,gold,1,10)
     a.line([0,0,-.28],[0,0,-.584],.011,brass)
     a.ball([0,0,-.407],[.039,.039,.043],gold,6)
     const slip=joint(a,[0,0,-.579],.267*sin(s.t*1.942+i))
     box(slip,0,0,-.299,.068,.007,.3,i%2?pink:jade)
     blossom(slip,0,-.012,-.11,.052,cream)
     a.glow([0,0,-.344],.426,gold,.712)
   },37)
 })
}

function cherry(ctx,p){
 ctx.local(p,0,4,s=>{
   const root=[2.611,-1.416,-1.033],heel=[1.73,-.46,-.579]
   // A planted tree at the outside corner of the veranda. The branch
   // starts at its fork, not at the end of the player's jump.
   lathe(s,2.69,-1.459,[[.696,-1.744,slate],[.612,-1.144,stone],[.65,-1.076,brass],[.573,-.959]],9,plum)
   rod(s,[2.689,-1.443,-1.126],root,.373,.342,plum,9)
   rod(s,root,[2.96,-1.018,.356],.332,.143,plum,8)
   rod(s,[2.96,-1.018,.356],[2.088,-.018,1.431],.167,.073,cedar,8)
   rod(s,root,heel,.286,.218,cedar,9)
   rod(s,heel,[-.9,.066,-.163],.212,.153,cedar,9)
   beam(s,[-.76,.04,-.076],[.833,-.098,-.076],.079,cedar)
   const sprig=(a,b,c,e)=>{
     rod(s,a,b,.114,.071,cedar,6)
     rod(s,b,c,.074,.016,cedar,5)
     for(let i=0;i<6;i++){
       const t=1.732*i
       const o=add(c,[.237*cos(t),.21*sin(t),.13*sin(t*2)])
       s.ball(o,[.18,.138,.153],i%3?[.98,.452,.508]:[.758,.174,.231],6)
       if(!s.low)blossom(s,o[0],o[1]+.152*e,o[2],.146,ivory,t)
     }
   }
   sprig([-.727,.041,-.16],[-1.268,.336,.426],[-1.405,.648,.834],1)
   sprig([1.383,-.462,-.474],[1.692,.188,.165],[1.321,.453,.614],1)
   sprig([2.915,-1.081,.31],[3.332,-.845,.721],[3.717,-.312,1.514],1)
   sprig([2.822,-.987,.492],[2.692,-1.473,1.295],[2.791,-1.673,1.97],1)
   if(!s.far){
     sprig([2.347,-.29,1.13],[1.873,-.192,1.853],[1.478,-.332,2.198],1)
     sprig([2.088,-.018,1.431],[2.469,.569,1.884],[2.798,.683,2.188],-1)
     sprig([3.273,-.87,.752],[3.983,-1.232,1.176],[4.318,-.94,1.971],1)
   }
   for(const e of sides)for(let j=0;j<3;j++){
     const x=e*(.369+.043*j)
     s.ring([x,-.017,-.157],[0,.165,0],[0,0,.171],.015,rope,1,9)
   }
 },39)
}

function quay(ctx,q){
 const [a,b,,base]=q.climb
 ctx.local(a.p,90,2,s=>deck(s,0,0,0,.784,.448,stone))
 ctx.local(b.p,90,7.8,s=>{
   box(s,0,-1.051,-.387,.784,.738,.389,stone)
   const foot=base.p[2]-b.p[2]
   for(const e of sides){
     const x=e*.672
     box(s,x,-.406,foot,.107,.153,-foot,slate)
     beam(s,[x,-1.821,-.137],[x,-.649,-2.511],.111,stone)
     for(let i=0;i<4;i++)box(s,x,-.406,foot+i*1.941,.117,.171,.076,brass)
   }
   // Above the last downward rung: two projecting treads leave an opening
   // for the descending body and both hands.
   for(const e of sides)box(s,e*.338,-.205,-.104,.237,.292,.104,stone)
 },52)
 ctx.local(base.p,90,2.1,s=>{
   box(s,0,0,-.693,1.17,.851,.595,slate)
   box(s,0,0,-.115,1.255,.926,.115,stone)
   for(const e of sides){
     lanternPost(s,e*1.04,.61,0,.623,ice)
     for(let i=0;i<3;i++)s.line([-.942,e*(.811-.023*i),.004],[.942,e*(.811-.023*i),.004],.008,brass)
   }
 },51)
}

// Permanent seats retain all the visible supports. The luminous wayfinding
// marks are limited to the active climb and excluded from photo capture.
export function approach(ctx,q,a=null){
 const p=q.climb.map(c=>c.p),step=a?.step||0
 const active=a&&(a.phase==='intro'||a.phase==='climb')
 const v=ctx.v.eye
 if(!p.length||Math.abs(v[0]-q.start[0])>54||Math.abs(v[1]-q.start[1])>54)return
 for(let i=0;i<p.length;i++){
   if(q.climb[i].kind==='ladder')ladder(ctx,q,i,active&&step===i&&!ctx.frame.photo)
 }
 if(q.id==='hat'){
   terrace(ctx,p[1],180,.996,.461,cedar,1.429)
   ctx.local(p[1],180,4.57,s=>{
     const foot=q.start[2]-p[1][2]
     for(const e of sides){
       const x=e*.717
       box(s,x,.146,foot,.064,.078,-foot-.156,vermilion)
       box(s,x,.146,foot,.09,.101,.144,brass)
       beam(s,[x,.146,-.734],[x,-.397,-.152],.052,wine)
       beam(s,[x,.183,-.293],[x,.713,2.486],.059,wine)
       beam(s,[x,.713,2.486],[x,.799,4.24],.067,wine)
     }
   })
   terrace(ctx,p[3],180,1.121,.884)
   for(let i=4;i<=6;i++)ridge(ctx,p[i],i-3,active&&step===i&&!ctx.frame.photo)
   bells(ctx,q)
 }else if(q.id==='tea'){
   ctx.local(p[0],180,1.1,s=>deck(s,0,.088,0,.718,.205))
   cherry(ctx,p[1])
   terrace(ctx,p[3],180,.932,.843)
   ridge(ctx,p[4],1,false)
 }else if(q.id==='owl'){
   terrace(ctx,p[2],180,.893,.663,vermilion,1.437)
   terrace(ctx,p[3],-135,.755,.655)
   terrace(ctx,p[4],180,.721,.532)
   ctx.local(p[2],0,3.91,s=>{
     for(const e of sides){
       const x=e*.362
       beam(s,[.992,-.169,-.381],[x,.294,-.119],.113,wine)
       beam(s,[.998,-.371,-.594],[x-.91,-1.435,.63],.084,wine)
       beam(s,[x-.91,-1.435,.53],[x-.91,-2.487,1.258],.077,vermilion)
     }
   })
   ctx.local(p[4],0,4,s=>{
     for(const e of sides)beam(s,[e*.624,.306,-.11],[e*.624,-1.58,-1.581],.081,wine)
   })
 }else if(q.id==='koi'){
   terrace(ctx,p[1],-90,.876,.535,vermilion,1.727)
   terrace(ctx,p[3],-90,.918,.754)
   terrace(ctx,p[4],90,.853,1.045,vermilion)
   ctx.local(p[4],90,2.7,s=>{
     for(const e of sides)beam(s,[e*.649,.816,-.123],[e*.649,-1.166,-1.773],.093,wine)
   })
 }else if(q.id==='whale')quay(ctx,q)
 const stepAge=a?.stepAge??a?.age
 if(!active&&!(q.id==='hat'&&step===p.length&&stepAge<1.13))return
 if(p[step])cue(ctx,add(p[step],up,.342),q.id==='whale'?ice:gold,.148)
 if(step>0&&step<=p.length&&q.climb[step-1].kind!=='ladder'&&stepAge<1.13){
   ctx.local(p[step-1],0,2,s=>burst(s,[0,0,.209],stepAge,1.53,[cream,gold,rose]))
 }
}
