// All route decorations use the festival's depth-tested geometry. World
// positions, tones and the last choice are derived from the saved trail.
import {add,coords,flat} from './sim.js'
import {seat} from './teahouse.js'

const {sin,cos,PI}=Math,up=[0,0,1],amber=[2.84,1.28,.23],rose=[2.17,.34,.53]
const azure=[.15,.79,2.26],mint=[.16,1.69,1.68],white=[3.1,2.27,1.66],ink=[.19,.055,.034]
const tones=[mint,amber,rose]
export function homewardLights({lantern,chime,glow,line,ring,ribbon,tri,flush}){
 return function draw({p,journey,flowers,event},hero,t,photo,mirror){
   const {trail,sites,echo}=journey
   const paired=trail[1]?.choice===1,ferry=trail[3]?.choice===1,complete=trail.length===5
   const kernels=[]
   function light(q,size,c,low=false){
     lantern(q,size,c,.24*sin(t+q[1]),low)
     kernels.push([q,size,c])
   }
   function boat(q,c,r){
     light(q,r,c,true)
     for(const sign of [-1,1]){
       tri(add(q,[-.65,0,0],r),add(q,[-1.75,sign*.81,.56],r),add(q,[-1.52,0,.1],r),c)
       glow(add(q,[.39,.84*sign,.18],r),.059,white,1.75)
     }
   }

   // The shopkeeper hangs miniature paper ferries beside the open door.
   // Use a silhouette above eye level so the visitor cannot hide the choice.
   function ferryLamp(q,c,scale){
     const pt=(x,z,y=0)=>add(q,[x,y,z],scale)
     const bow=pt(.4,.095),stern=pt(-.39,.095),keel=pt(0,-.1,-.072)
     line(pt(0,.28),[q[0],q[1],3.64],.006,amber)
     tri(stern,pt(-.2,-.108),keel,c);tri(keel,pt(.22,-.108),bow,c)
     tri(stern,keel,bow,amber)
     line(stern,bow,.011,white)
     line(pt(0,.057),pt(0,.5),.009,ink)
     tri(pt(.025,.42),pt(.025,.12),pt(.25,.12),c)
     tri(pt(-.024,.34),pt(-.24,.12),pt(-.024,.12),white)
     ribbon(pt(0,-.095),.034,.17,c,.3*sin(t+q[0]))
     kernels.push([q,.18,c])
   }
   // Keep the travelling light beside the player, free of the footpath.
   if(!complete&&!photo?.landscape){
     const dual=trail.length===1?trail[0].choice===1:paired
     const q=coords(p,hero.yaw,.09,-.62,.97+.044*sin(2.65*t))
     light(q,.118,dual?amber:trail.length===1?rose:mint)
     if(dual)light(coords(q,hero.yaw,.14,-.22,.21+.044*sin(2.2*t)),.085,azure)
     if(trail.length===4)ribbon(add(q,up,-.13),.043,.18,white,.3*sin(3*t))
   }
   for(const site of sites){
     const {id,p:o,yaw}=site
     if(flat(p,o)>26)continue
     if(id==='glow'){
       // The departing lamp has one companion. The return brings an arch
       // of light above the entrance, shaped by the tea room decision.
       const twin=trail.length>1?paired:trail[0].choice===1
       for(const side of [-1,1]){
         const count=complete?5:trail.length===4?3:1
         for(let k=0;k<count;k++){
           const c=twin?(side>0?azure:amber):ferry?mint:amber
           const q=coords(o,yaw,1.08+k*.87,side*(2.04-.24*k),1.95+k*.22+.072*sin(t+k+side))
           light(q,.153,c)
           if(complete)ribbon(add(q,up,-.19),.044,.27,c,.36*sin(t*2.1+k))
         }
       }
     }
     if(id==='river'&&trail.length>1){
       const n=paired?6:5
       for(let k=0;k<n;k++){
         const lane=paired?(k%2?1:-1):0,row=paired?Math.floor(k/2):k
         const q=[o[0]+.44+row*1.12+.29*sin(.62*t-row),o[1]-2.38+lane*.42+.19*sin(t+row),
           .165+.019*sin(t*2.4+k)]
         boat(q,lane>0?azure:lane<0?amber:mint,.142)
         ring(add(q,up,-.102),[.32,0,0],[0,.205,0],.006,mint,.62,20)
       }
       if(ferry)for(let k=0;k<6;k++){
         const a=.9*k
         light([o[0]+1.24+k*.96,o[1]-3.66+.2*sin(t+a),.58+.23*sin(.94*t+a)],.105,k%2?rose:amber)
       }
     }
     if(id==='chime'&&trail.length>=2&&event?.spot.id!=='chime'){
       const top=coords(o,yaw,1.78,0,2.43)
       line(coords(top,yaw,0,-1.78),coords(top,yaw,0,1.78),.012,ink)
       for(let k=0;k<3;k++){
         const hit=echo?.ring===k?echo.flash/.48:0
         const q=coords(top,yaw,0,(k-1)*1.16)
         const c=tones[k],v=add(q,up,-.34)
         chime(q,sin(3*t+k)*(.14+hit*.74),c)
         if(hit>0){
           const r=.23+(1-hit)*.38
           const along=coords([0,0,0],yaw,0,r)
           ring(v,along,[0,0,r],.019,c,hit,32)
           glow(v,.68,white,hit*1.6)
         }
         if(hit||trail.length>=3)kernels.push([v,.114+hit*.14,c])
       }
     }
   }
   if(flowers&&flat(p,seat)<20&&trail.length>=4){
     if(!ferry){
       for(const side of [-1,1]){
         const q=[81.28+side*1.11,12.9,2.56+.027*cos(1.7*t+side)]
         line(q,add(q,up,.81),.009,ink)
         light(q,.208,paired&&side===1?azure:amber)
         ribbon(add(q,up,-.26),.06,.28,rose,.16*sin(t*2+side))
       }
     }else{
       for(let i=0;i<(paired?2:3);i++){
         const q=[82.35+i*.73,12.32,2.49+.22*(i%2)+.049*sin(t*2+i)]
         ferryLamp(q,paired?(i?azure:amber):mint,paired?.96:.76)
       }
     }
   }
   flush(1)
   if(!mirror)for(const [q,r,c] of kernels){
     glow(q,r*3.14,c,.34+.057*sin(3.4*t+q[1]))
     for(let j=0;j<3;j++){
       const a=t*1.3+j*2*PI/3+q[0],b=t*.56+j*.33+q[1]
       glow(add(q,[cos(a)*1.22,sin(a)*1.22,2.6*(b-Math.floor(b))-.51],r),.053,c,.77)
     }
   }
   flush(2)
 }
}
