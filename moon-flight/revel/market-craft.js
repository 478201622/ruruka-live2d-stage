// A common coordinate frame for the three shops and their small neighbours.
// +x across the frame, +y away, +z up. The harbour owns depth and reflections.
import {pearl,space,star,tau,X,Z} from './stagecraft.js'
import {lathe,box,scale} from './pavilions.js'

const {sin,cos}=Math
export const sides=[-1,1]
export const ink=[.016,.009,.027],wine=[.192,.014,.032],red=[1.13,.039,.054]
export const timber=[.293,.067,.033],brass=[.761,.263,.043],gold=[1.93,.897,.177]
export const paper=[1.64,1.227,.756],cream=[2.482,2.037,1.431],night=[.017,.053,.142]
export const jade=[.018,.337,.339],ice=[.19,1.451,2.404],pink=[1.98,.269,.479]
export function shop(g,site,t,low,far,calm){
 const at=space({p:site.origin,yaw:site.yaw}),p=a=>at(...a)
 const lights=[]
 const s={
   view:{R:X,U:Z,mirror:g.view.mirror},at,site,t,low,far,calm,
   tri:(a,b,c,color,k)=>g.tri(p(a),p(b),p(c),color,k),
   quad:(a,b,c,d,color,k)=>g.quad(p(a),p(b),p(c),p(d),color,k),
   line:(a,b,r,color,k)=>g.line(p(a),p(b),r,color,k),
   glow:(a,r,color,k=1)=>{if(!g.view.mirror)lights.push([p(a),r,color,k])},
   disk:(a,u,v,col,k,j)=>g.disk(p(a),at.dir(...u),at.dir(...v),col,k,j),
   ring:(a,u,v,r,col,k,n)=>g.ring(p(a),at.dir(...u),at.dir(...v),r,col,k,n),
   flush:mode=>g.flush(mode)
 }
 s.oval=(x,y,z,w,h,tint,n=16,k=1)=>{
   const q=j=>[x+w*cos(tau*j/n),y,z+h*sin(tau*j/n)]
   const o=[x,y,z]
   let a=q(0)
   for(let j=1;j<=n;j++){
     const b=q(j)
     s.tri(o,a,b,tint,k);a=b
   }
 }
 s.ball=(o,size,tint,n=9)=>pearl(s,o,size,tint,low?5:n,null,low?3:Math.max(4,n>>1))
 s.path=(pts,r,c,k=1)=>{
   for(let i=1;i<pts.length;i++)s.line(pts[i-1],pts[i],r,c,k)
 }
 s.finish=()=>{
   g.flush(0)
   if(g.view.mirror)return
   const {width,depth}=site
   if(width&&depth){
     g.disk(at(0,0,.026),at.dir(width*1.5),at.dir(0,depth*1.55),ink,.65)
     g.flush(1)
   }
   for(const [pt,r,c,k] of lights)g.glow(pt,r,c,k)
   g.flush(2)
 }
 return s
}

// A tilted or translated assembly keeps its real depth and silhouette.
export function mapped(g,map){
 return {view:g.view,low:g.low,far:g.far,
   tri:(a,b,c,t,k)=>g.tri(map(a),map(b),map(c),t,k),
   quad:(a,b,c,d,t,k)=>g.quad(map(a),map(b),map(c),map(d),t,k),
   line:(a,b,w,t,k)=>g.line(map(a),map(b),w,t,k)
 }
}

export function blossom(s,x,y,z,r,tint,rot=0){
 const p=(a,d)=>[x+cos(a)*d*r,y,z+sin(a)*d*r]
 for(let j=0;j<5;j++){
   const a=rot+j*tau/5
   s.quad(p(a,.04),p(a-.54,.68),p(a-.26,1),p(a,.837),tint)
   s.quad(p(a,.04),p(a,.837),p(a+.26,1),p(a+.54,.68),tint)
 }
 star(s,[x,y-.004,z],r*.43,gold,1,rot,.51,5)
}

export function lantern(s,x,y,z,r,color,spin){
 const {low,t}=s,dx=.016*sin(t*1.38+spin),v=x+dx
 const at=(a,h,b=1)=>[v+r*b*cos(a),y+r*b*sin(a),z+r*h]
 const n=low?7:14
 const rows=[[-1.17,.534],[-.98,.81],[-.59,.969],[.58,1],[1.021,.743],[1.151,.512]]
 s.line([x,y,z+r*2.8],[v,y,z],.009,timber)
 for(let j=0;j<n;j++){
   const a=j*tau/n,b=(j+1)*tau/n
   for(let i=1;i<rows.length;i++){
     const p=u=>at(u,...rows[i-1]),q=u=>at(u,...rows[i])
     const k=.797+.122*cos(3*a)+(i===3?.27:.05)
     s.quad(p(a),p(b),q(b),q(a),scale(color,k))
     if(!low)s.line(p(a),q(a),.0025,wine)
   }
 }
 if(!low)for(const h of [-.77,-.36,0,.36,.77])
   s.ring([v,y,z+h*r],[r*(Math.abs(h)>.62?.931:1),0,0],[0,r*(Math.abs(h)>.62?.931:1),0],.0033,brass,1,13)
 for(const e of sides){
   const h=z+e*r*1.139
   lathe(s,v,y,[[r*.583,h-r*.113,ink],[r*.583,h+r*.113]],n,brass)
   s.line([v-r*.518,y-r*.39,h],[v+r*.518,y-r*.39,h],.005,gold)
 }
 const knot=[v,y,z-r*1.3]
 s.line(knot,[v+dx*2,y,z-r*1.99],.12*r,red)
 if(!low)blossom(s,v,y-r*1.021,z,r*.586,cream,spin)
 s.glow([v,y-r*.881,z],r*3.04,[2.104,.713,.137],.389)
}

// All signage is in-world embroidery/paint. Marks are independent paths on
// a ten-unit square so the same ink can curve over a moving curtain or scroll.
const glyphs={
 '御':[[2,0,0,2.5],[2,3,0,5.8],[1.2,4.3,1.2,10],[3.8,.1,2.6,2.9],[3.4,1.4,6,1.4],[2.8,4.1,6.2,4.1],[4.8,1.6,4.8,8.4],[4.9,6.1,6.2,6.1],[3,5.5,3,8.8],[2.2,9.3,6.4,8],[7,10,7,1.1,9.5,1.1,9.5,7.6,8.2,7.3]],
 '神':[[1.5,.1,2.6,1.6],[0,2.5,3.6,2.5,2.1,5.1,0,7],[2,5,2,10],[2.1,4.9,3.8,6.3],[4.4,7.4,4.4,2,9.5,2,9.5,7.5],[4.4,4.6,9.5,4.6],[4.4,6.9,9.5,6.9],[6.9,0,6.9,10]],
 '签':[[1.9,0,0,2.7],[1.3,1.1,4.8,1.1],[2.6,1.1,3.3,2.8],[6.4,0,4.8,2.4],[6,1.1,10,1.1],[7.1,1.1,7.9,2.7],[5,2.7,2.9,4.5,0,5.7],[5,2.7,7.3,4.4,10,5.5],[2.6,5.5,7.4,5.5],[1.7,6.5,2.9,8.6],[4.3,6.4,5.1,8.2],[8.2,6.4,6.9,8.8],[.5,9.5,9.7,9.5]],
 '星':[[1.4,4,1.4,.3,8.7,.3,8.7,4],[1.4,2.1,8.6,2.1],[1.4,3.8,8.6,3.8],[2,4.5,.3,7],[1.5,5.8,9.4,5.8],[5.3,4.6,5.3,9.4],[1.7,7.7,8.7,7.7],[.1,9.6,9.9,9.6]],
 '轨':[[0,1.9,4.5,1.9],[2.3,0,.5,5.1,4.4,5.1],[2.9,3.4,2.9,10],[0,7.8,4.7,6.7],[6.4,.2,6.1,6.4,5.5,8.4,4.2,9.9],[4.6,2.8,8.4,2.8,8.4,8.9,8.8,9.5,9.7,9.5,10,7.6]],
 '扭':[[0,2.6,3.6,2.6],[2,.1,2,9.6,.6,9.1],[0,6.4,3.7,5.2],[4,1.3,8.8,1.3,8.8,9.1],[5.7,1.4,4.5,9.1],[3.9,5.3,9.5,5.3],[3.2,9.5,10,9.5]],
 '蛋':[[.4,.6,9.4,.6,8.6,2.3],[5,.7,5,3.6],[5.1,2.4,8,2.4],[2.1,1.5,1.5,3.6,.1,4.7],[1.8,2.7,4,3.6,9.8,4.3],[1.5,7.9,1.5,5.1,8.6,5.1,8.6,7.9],[1.5,7.4,8.6,7.4],[5,4.2,5,9.2],[.5,9.6,8.7,9],[8.1,8.2,9.7,10]],
 '祭':[[2.9,0,.2,3],[2,1,4.6,1,3,4.1,0,5.9],[1.5,2.2,3.6,3.5],[5.2,.4,7,3.5,9.8,5.8],[6.2,1,9.3,1,7.3,3.8],[3,4.7,7.2,4.7],[1.4,6.3,8.8,6.3],[5.2,6.3,5.2,9.8,3.6,9.3],[3,7.2,.5,9.4],[7,7.3,9.5,9.2]],
 '典':[[1.4,6.9,1.4,1.8,8.7,1.8,8.7,6.9],[3.9,0,3.9,6.8],[6.2,0,6.2,6.8],[1.5,4.2,8.7,4.2],[.1,6.9,9.9,6.9],[3.6,7.6,.7,9.9],[6.5,7.6,9.5,9.9]],
 '小':[[5.2,.2,5.2,9.6,3.2,9],[2.2,2.7,1.6,5.4,.2,7.5],[7.6,2.7,9.6,7]],
 '吃':[[.4,8,.4,1.7,3,1.7,3,7.9],[.6,7.3,3,7.3],[5.7,.1,4,3.3],[5,1.8,10,1.8],[4.6,4.2,8.7,4.2,5.7,7.1,5.1,8.6,5.6,9.3,8.9,9.3,9.7,8.9,10,7.2]],
 '吉':[[.3,2,9.7,2],[5,0,5,4.6],[1.3,4.6,8.7,4.6],[1.6,10,1.6,6.4,8.4,6.4,8.4,10],[1.7,9.6,8.4,9.6]],
 '大':[[.4,3.3,9.6,3.3],[5,0,4.8,4,3.7,6.8,2.3,8.4,0,9.7],[5.3,3.4,6.4,6.3,7.9,8.4,10,9.7]],
 '中':[[.7,7.4,.7,2.5,9.3,2.5,9.3,7.4],[.7,6.8,9.3,6.8],[5,0,5,10]],
 '慢':[[.6,2.5,.1,5],[1.6,.1,1.6,9.8],[2.2,2.4,2.8,4],[3.8,3.3,3.8,.4,8.9,.4,8.9,3.3,3.8,3.3],[3.8,1.8,8.9,1.8],[3.2,4.4,9.5,4.4,9.5,6,3.2,6,3.2,4.4],[5.3,4.4,5.3,6],[7.4,4.4,7.4,6],[3.4,7.1,8.9,7.1,6.7,8.7,3,10],[4.1,7.2,6,8.6,9.8,10]]
}
export function letter(s,ch,p,width,color){
 for(const path of glyphs[ch]){
   let prev=p(path[0],path[1])
   for(let j=2;j<path.length;j+=2){
     const next=p(path[j],path[j+1])
     s.line(prev,next,width,color)
     prev=next
   }
 }
}
export function crest(s,text,y,z,width,height,paint){
 const step=width/text.length
 box(s,0,y,z-height*.5,width*.5+.058,.062,height,timber)
 box(s,0,y-.067,z-height*.48,width*.5+.045,.017,height*.96,brass)
 box(s,0,y-.089,z-height*.435,width*.5+.021,.011,height*.87,paint)
 for(const [i,ch] of [...text].entries()){
   const x=(i+.5)*step-width*.5,h=height*.556
   letter(s,ch,(u,v)=>[x+(u-5)*step*.071,y-.11,z+(5-v)*h*.1],h*.034,cream)
 }
 if(!s.low)for(const e of sides)for(const k of sides){
   star(s,[e*width*.493,y-.11,z+k*height*.33],.026,paper,1,.011,.53,4)
 }
}
