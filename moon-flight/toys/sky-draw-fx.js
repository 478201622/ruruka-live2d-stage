import {add,angle,blend,clamp,dist,mix,smooth,wrap} from '../sim.js'

export const launch=.32, peak=1.06, applause=3.5
const {sin,cos,min,max}=Math
const up=[0,0,1]
const frost=[2.6,3.14,4.6],gold=[4.6,2.28,.51],plum=[4.5,.51,1.28]
const violet=[2.13,.45,5.6],aqua=[.28,2.3,4.97],pearl=[3.13,2.56,4.85]
const coral=[4.68,.58,.23],honey=[4.8,1.56,.18],rice=[4.35,3.03,1.39]
export const inks={
 white:{name:'月白流星',line:'#ffdb9a',plume:gold,colors:[frost,gold,plum,gold]},
 shadow:{name:'双星夜紫',line:'#c9bdff',plume:violet,colors:[aqua,violet,pearl,violet]},
 daily:{name:'金柳花火',line:'#ffb885',plume:honey,colors:[coral,honey,rice,honey]}
}

// A single simulation time is sampled before the HDR pass. Paint it unchanged
// for the bay reflection, each camera exposure and the main colour buffer.
export function paintBloom(q,{spark,ribbon},calm=false){
 const {age,center,source,points,right,form,shape}=q
 const {plume,colors}=inks[form]||inks.white
 const t=age-launch,ghost=form==='shadow',willow=form==='daily'
 const size=clamp(q.width*.094,.35,1.24)
 if(t<.16&&!calm){
   const start=add(source,up,1.82)
   const path=k=>{
     const p=blend(start,center,k)
     p[2]+=sin(k*Math.PI)*1.21
     return p
   }
   const r=min(1,age/launch),fade=smooth((.16-t)/.16)
   const from=max(0,r-.57)
   ribbon(1,12,x=>path(mix(from,r,x)),x=>.015+.064*x,plume,x=>fade*x)
   spark(path(r),.46,plume,fade)
   for(let i=1;i<9;i++){
     const v=r-i*.056
     if(v<=0)break
     spark(add(path(v),right,.087*sin(3.04*i)),.14,colors[i%4],fade*(1-i/9))
   }
 }
 if(t<0||t>=3.36)return
 const fade=smooth((3.36-t)/1.24)
 const phase=smooth(t/.135),fall=max(0,t-1.12)
 const growth=u=>calm?1:1-(1-clamp(u/.48,0,1))**3
 const expand=growth(t)
 const flash=calm?0:smooth((.45-t)/.32)
 if(flash>0)spark(center,1.86*size,colors[2],flash)
 // Use the pen's original corners for the faint thread between the 36
 // equally spaced bursts. Never join endpoints of an open path.
 const special=shape!=='free'
 const edge=smooth((t-.17)/.32)*smooth((2.55-t)/1.07)
 if(edge>0){
   const line=q.outline.map(p=>add(blend(center,p,expand),up,-.47*fall*fall))
   const thick=(special?.085:.054)*size
   const point=(_,x)=>line[Math.round(x*(line.length-1))]
   ribbon(1,line.length-1,point,thick,plume,(special?.82:.46)*edge)
   if(special)ribbon(1,line.length-1,point,thick*2.63,colors[0],.164*edge)
 }
 const drop=willow?.78:.54
 for(let i=0;i<points.length;i++){
   const target=points[i],a=i*2.39996
   const s=.5+.5*sin(a*4.46)
   const c=colors[i%4]
   const position=u=>{
     const k=max(0,u-1.12)
     const p=blend(center,target,growth(u)+k*k*(.011+.016*s))
     p[2]-=drop*k*k*(.8+.48*s)
     return add(p,right,(sin(a*2)*.22+.23)*k*k)
   }
   const p=position(t)
   const fire=phase*fade*(calm?.83:.79+.21*cos(t*(8.22+1.42*s)+a))
   const scale=(special?.88:.74)*(.67+s*.5)*size
   spark(p,scale,c,fire)
   if(i%3===1)spark(p,scale*.56,colors[(i+1)%4],fire*.88)
   if(calm)continue
   const scatter=smooth((.67-t)/.32)
   if(scatter>0)ribbon(1,4,k=>position(max(0,t-(1-k)*.17)),k=>size*(.013+.038*k),c,k=>k*fire*.68*scatter)
   // Two orbiting hues for the shadow dress, fine drooping golden willow
   // for daily wear, a short silvery shower on the white dress.
   const amount=fire*smooth((t-.22)/.56)
   if(amount<.004)continue
   const tail=(willow?1.68:ghost?.69:1.04)*size*(.48+s*.68)*min(1,t)
   const curl=ghost?.39:.17
   const fleck=k=>add(add(p,up,-tail*k),right,curl*k*sin((ghost?4:1.7)*t+a+k*2.51))
   const hue=willow?honey:ghost?(i%2?aqua:violet):rice
   if(willow||i%2===0)ribbon(1,5,fleck,k=>.038*size*(1-.87*k),hue,k=>(1-k)*amount*.59)
   for(let j=0;j<(willow?3:2);j++){
     const v=(.674*t+.3*s+.421*j)%1
     spark(fleck(v),(.14+.17*s)*size,hue,amount*(1-v)*.96)
   }
 }
}

// Only the transient pose passed to drawGuest is changed. The walker keeps
// their route, carried objects and parade identity in street.people.
export function reactSky(v,q,calm=false){
 if(!q||q.age<=launch||q.age>=launch+applause)return v
 if(v.relay?.raise||v.greeting?.age<2.53)return v
 const d=dist(v.p,q.source)
 if(d>18)return v
 const t=q.age-launch,delay=.024*(v.seed%7)
 const a=smooth((t-delay)/.41)*smooth((applause-t)/.66)
 if(!a)return v
 const lift=clamp(Math.atan2(q.center[2]-v.p[2]-1.42,Math.hypot(q.center[0]-v.p[0],q.center[1]-v.p[1])),.22,.57)
 const heading=wrap(angle(v.p,q.center)-v.yaw)
 const swivel=clamp(heading*.72,-101,101)*(1-v.amount*.89)
 const power=a*(calm?.56:1)
 return {...v,watching:v.watching||'sky-draw',
   yaw:v.yaw+swivel*power,look:mix(v.look,clamp(heading-swivel,-61,61),power),
   gaze:mix(v.gaze,lift,power),hello:v.hello*(1-a),
   cheer:max(v.cheer,power*.84),interest:max(v.interest,a),
   applause:max(v.applause,power),marchBeat:v.watching?v.marchBeat:t*1.43}
}
