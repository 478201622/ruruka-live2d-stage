// One transient batch for all adventure actors, transformed into the same
// world as the harbour. Lamps here are coloured paper and emissive sprites;
// no light slots, textures, event handlers, clocks or physics are allocated.
import {add,dist,blend} from '../sim.js'
import {inView,rod,star,tau} from '../revel/stagecraft.js'
import {shop,blossom,night,red,paper,cream,brass,gold,wine,ink} from '../revel/market-craft.js'
import {lathe,box,scale} from '../revel/pavilions.js'
const {sin,cos}=Math
export const plum=[.106,.037,.114],slate=[.064,.117,.223],stone=[.348,.326,.361]
export const rose=[2.29,.428,.75],foam=[.219,2.087,2.99],soda=[.017,.298,1.28]
export const ivory=[1.742,1.424,.94],rope=[1.09,.803,.472],cedar=[.421,.13,.056]
export const orange=[1.721,.47,.061],vermilion=[.793,.042,.026]
export const up=[0,0,1]

export function theatre(g,frame,t){
 const v=g.view,mirror=v.mirror
 const clock=Number.isFinite(t)?t:0
 const local=(p,yaw,r,fn,limit=64)=>{
   const d=dist(v.eye,p)
   if(d>(mirror?Math.min(31,limit):limit)+r||!inView(v,p,r))return
   const far=mirror||d>23+r*.53
   const low=far||d>(frame.light&&!frame.photo?7.5:12.6)+r*.44
   const s=shop(g,{origin:p,yaw},clock,low,far,frame.calm)
   fn(s)
   s.finish()
 }
 return {g,v,local,t:clock,mirror,frame}
}

// Two-sided labels and illuminated seam replace flat UI arrows on the
// actual climbing surface. Keep this projection out of the photo pass.
export function cue(ctx,p,dye=gold,r=.195){
 const {v,g,t,frame}=ctx
 if(v.mirror||frame.photo||frame.clean||!inView(v,p,1)||dist(v.eye,p)>25)return
 const o=add(p,up,.051*sin(t*3.1))
 const at=(x,z)=>add(add(o,v.R,r*x),v.U,r*z)
 const crest=[at(0,1.2),at(.88,.04),at(0,-1.18),at(-.88,.04)]
 g.quad(...crest,night)
 for(let j=0;j<4;j++)g.line(crest[j],crest[(j+1)%4],.075*r,dye)
 star(g,blend(o,v.eye,.003),r*.661,cream)
 g.flush(0)
 g.glow(o,r*1.84,dye,.48);g.flush(2)
}

export function beam(s,a,b,w,tint=cedar){
 if(s.far)s.line(a,b,w,tint)
 else rod(s,a,b,w,w,tint,s.low?4:7)
}

export function hanging(s,x,y,z,r,tint=orange){
 const n=s.low?6:11
 const rim=(u,v,c)=>[u*r,z+v*r,c]
 lathe(s,x,y,[rim(.58,-1.24,ink),rim(.61,-1.05,tint),rim(.96,-.65,tint),
   rim(.99,.65,tint),rim(.62,1.04,wine),rim(.6,1.23)],n,brass)
 if(!s.low){
   for(const h of [-.662,0,.654])s.ring([x,y,z+h*r],[r,0,0],[0,r,0],r*.023,brass,1,n)
   blossom(s,x,y-r*1.006,z,.47*r,cream,.33)
 }
 s.line([x,y,z-r*1.21],[x+.13*r*sin(s.t*2.4),y,z-r*2.01],r*.113,red)
 s.glow([x,y-r*.74,z],r*3.04,tint,.51)
}

export function lanternPost(s,x,y,z,h=.941,dye=orange){
 const w=.139
 box(s,x,y,z,.081,.081,h-.23,wine)
 box(s,x,y,z+.097,.093,.093,.05,brass)
 box(s,x,y,z+h-.311,.154,.154,.079,ink)
 box(s,x,y,z+h-.241,w,w,.293,dye)
 for(const e of [-1,1])for(const j of [-1,1])box(s,x+w*e,y+w*j,z+h-.244,.012,.012,.315,cedar)
 box(s,x,y,z+h+.046,.174,.174,.053,brass)
 lathe(s,x,y,[[.265,z+h+.092,slate],[.054,z+h+.199]],4,gold)
 s.glow([x,y-.156,z+h-.069],.499,dye,.71)
}

export function deck(s,x,y,z,w,d,tint=cedar){
 box(s,x,y,z-.188,w-.035,d-.025,.127,wine)
 box(s,x,y,z-.097,w+.005,d+.005,.032,brass)
 box(s,x,y,z-.067,w,d,.067,tint)
 s.quad([x-w,y-d,z-.187],[x+w,y-d,z-.187],[x+w,y+d,z-.187],[x-w,y+d,z-.187],wine)
 if(!s.low){
   for(let i=-w+.214;i<w;i+=.226)
     s.line([x+i,y-d,z+.003],[x+i,y+d,z+.003],.005,scale(tint,.438))
   for(const e of [-1,1]){
     box(s,x+e*(w-.062),y,z-.191,.066,d+.009,.179,vermilion)
     for(const j of [-1,1]){
       box(s,x+e*(w-.062),y+j*(d-.064),z-.204,.072,.071,.185,brass)
       star(s,[x+e*(w-.062),y+j*(d+.019),z-.101],.041,cream)
     }
   }
 }
}

export function glitter(s,p,c=paper,number=8,r=.83){
 if(s.far)return
 for(let i=0;i<(s.low?3:number);i++){
   const f=(.536*s.t+i*.717)%1,a=tau*i*.389+f*1.86
   const o=add(p,[cos(a)*r*(.54+.39*f),sin(a)*r*.624,r*(1.24*f-.53)])
   const bright=sin(f*Math.PI)
   star(s,o,r*.059*bright,i%3?c:cream,1,.475*i)
   if(i%2)s.glow(o,r*.176,c,.58*bright)
 }
}
