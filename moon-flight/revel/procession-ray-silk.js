// Hand-bound silk panels. Each pair of fins shares its frame along the
// spine. Embroidery follows the tilted paper even on an inverted turn.
import {add,blend,smooth} from '../sim.js'
import {times} from '../ornaments.js'
import {wingFrame} from './procession-ray-frame.js'

const {sin,cos,PI,min,max}=Math
export const gold=[2.37,1.151,.226],light=[3.25,2.14,.861],white=[2.42,2.47,2.03]
export const ink=[.007,.019,.053],brass=[.67,.294,.062]
const porcelain=[1.62,1.97,2.11],shell=[.289,.85,1.25]
const palettes=[
  {reef:[.011,.071,.252],blue:[.014,.336,.826],tide:[.025,1.139,1.226],dew:[.291,2.221,2.823],petal:[.881,.386,1.754]},
  {reef:[.079,.041,.243],blue:[.285,.146,.822],tide:[1.123,.267,.847],dew:[2.46,.874,1.53],petal:[.617,.681,2.213]},
  {reef:[.013,.118,.191],blue:[.016,.48,.587],tide:[.02,1.235,.812],dew:[.549,2.254,1.52],petal:[.176,.542,1.944]}
]

function panels(g,q,w){
  const {tier,scale,u,phase,live,paint,greet,bloom,pulse,stop}=q
  const {reef,blue,tide,dew,petal}=paint
  const {top,base,ix,width}=w
  const n=width.length-1
  for(let i=1;i<ix.length;i++){
    const k=(w.span(i)+w.span(i-1))/3.746
    const t=top[i-1],T=top[i],b=base[i-1],B=base[i]
    const side=ix[i]%2===0?1:.83
    for(let j=1;j<=n;j++){
      const v=(width[j]+width[j-1])/2
      const glow=.5+.5*cos(7.6*k+4.4*v-1.28*phase)
      const shine=.762+.136*side+.098*live*glow+.079*greet+.066*stop*pulse
      // An indigo shoulder gives way to a shimmering blue-green outer sail.
      const wave=smooth((k+.186*cos(v*5.64-.249)-.23)*1.54)
      const halo=smooth((v-.674)*3.84)*.61
      const mid=blend(blend(blue,tide,wave),petal,halo+.136*glow)
      const border=max(.49*smooth((.21-v)*5.5),.84*smooth((v-.78)*5.9))
      const dark=max(border,.78*(1-smooth(k*3.42)))
      const col=times(blend(mid,reef,dark),shine*(.762+.238*side))
      const belly=blend(porcelain,blend(shell,tide,.32),min(1,.21+wave*.38+border*.51))
      const underside=times(belly,.795+.114*side+.087*glow+.108*bloom)
      g.quad(t[j-1],T[j-1],T[j],t[j],col)
      g.quad(b[j-1],B[j-1],B[j],b[j],underside)
      if(tier>=2&&(ix[i]%2===0||tier===3&&i<5)){
        g.line(T[j-1],T[j],scale*(i<4?.0042:.0057),i<4?blue:reef)
        if(tier===3&&i%2===0)g.line(B[j-1],B[j],.0039*scale,times(tide,.52))
      }
    }
    g.quad(t[0],T[0],B[0],b[0],k<.31?times(dew,.38):gold)
    if(tier){
      g.line(t[0],T[0],scale*.013,k<.245?light:gold)
      g.line(t[n],T[n],scale*.012,gold)
      if(k<.35)g.line(b[0],B[0],scale*.009,white)
    }
    if(tier>1){
      // Silk diamonds between paired trailing cords.
      g.line(t[n-1],T[n-1],scale*.0054,dew)
      g.line(t[1],T[1],scale*.0049,k<.17?gold:dew)
      if(tier>2&&i>2){
        const m=blend(t[n-1],T[n-1],.51),end=add(m,u,.005)
        g.tri(add(t[n],u,.005),add(T[n],u,.005),end,ix[i]%2?brass:light)
      }
    }
  }
  // The tip is a tight, closed fold of gold leaf.
  const t=top.at(-1),b=base.at(-1)
  for(let j=1;j<=n;j++){
    g.quad(t[j-1],t[j],b[j],b[j-1],gold)
  }
}

// The lead wears an eight-point compass, the small lanterns a blossom and
// a crescent. Their seals are visible from the bridge and from the bank.
function seal(g,q,wings,side){
  const {tier,scale,variant,paint,bloom}=q
  const {reef,tide,dew}=paint
  const seal=side>0?variant:0
  const accent=side>0?gold:tide
  const radius=side>0?.282:.204
  const at=(x,y,h=.014)=>wings[x>0?1:0].skin(Math.abs(x)*radius,.46-y*radius*.56,side,h*.6)
  const o=at(0,0)
  const last=seal===1?20:16
  const loop=(i,r,h)=>at(r*sin(i*2*PI/last),r*cos(i*2*PI/last),h)
  const fill=side>0?reef:porcelain
  let prev=loop(0,.986)
  for(let i=1;i<=last;i++){
    const edge=loop(i,.986)
    g.tri(o,prev,edge,fill)
    g.line(prev,edge,.0078*scale,accent)
    if(tier===3&&side>0&&i%2===0){
      g.line(loop(i,1.015),loop(i,1.242),.009*scale,dew)
      g.line(loop(i-1,1.125),loop(i,1.125),.0048*scale,dew)
    }
    prev=edge
  }
  if(seal===2){
    let l,m
    for(let i=0;i<=14;i++){
      const a=PI*(i/14-.5)
      const outer=at(-.792*cos(a),.81*sin(a),.029),inner=at(-.205*cos(a),.81*sin(a),.029)
      if(i)g.quad(l,outer,inner,m,i<7?light:gold)
      l=outer;m=inner
    }
    const star=at(.285,0,.038)
    const ray=i=>{
      const a=i*PI/4,r=i%2?.121:.374
      return at(.285+.83*r*cos(a),r*sin(a),.034)
    }
    for(let i=0;i<8;i++)g.tri(star,ray(i),ray(i+1),i%2?white:light)
  }else{
    const centre=at(0,0,.036)
    const point=i=>loop(i,seal===1?[.332,.693,.831,.693][i%4]:[.922,.292,.613,.292][i%4],.029)
    for(let i=0;i<last;i++){
      const col=seal===1?(i%4<2?dew:white):i%2?accent:side>0?light:reef
      g.tri(centre,point(i),point(i+1),col)
    }
    if(seal===1)for(let i=0;i<5;i++)g.tri(centre,loop(i*4,.282,.039),loop((i+1)*4,.282,.039),gold)
  }
  q.spark(at(0,0,.049),.254,side>0?light:dew,.276+.34*bloom)
}

function stars(g,q,w){
  const {paint,tier,scale,phase,live,bloom,greet}=q
  const {dew,reef}=paint
  const star=(x,v,r,color)=>{
    const o=w.skin(x,v,1,.016)
    const tip=i=>{
      const d=r*(i%2?.29:1),a=i*PI/4
      return w.skin(x+d*cos(a),v+d*sin(a)/max(.343,1.91-.95*x),1,.013)
    }
    for(let j=0;j<8;j++)g.tri(o,tip(j),tip(j+1),color)
    q.spark(o,.12+r*1.1,color,.228+.19*live*sin(phase-x*5.6)+.28*greet)
  }
  // Two staggered rows of little star knots set between sweep lines.
  const knots=[[.414,.682,.058],[.606,.562,.081],[.826,.43,.044],
    [1.042,.325,.067],[1.274,.352,.034],[1.449,.539,.055],[1.662,.635,.027]]
  let prev
  for(const [i,[x,v,r]] of knots.entries()){
    if(tier===1&&i%2===0)continue
    const p=w.skin(x,v,1,.013)
    if(prev&&tier>1)g.line(prev,p,.0051*scale,dew)
    prev=p
    star(x,v,r,i%2?light:white)
    if(tier>=2&&i%2===1){
      const a=w.skin(x,v,1,.011)
      for(let j=0;j<8;j++){
        const rim=z=>w.skin(x+cos(z*PI/4)*r*1.46,v+sin(z*PI/4)*r*1.21,1,.011)
        g.tri(a,rim(j),rim(j+1),reef)
      }
    }
  }
  if(tier===1){
    for(let i=0;i<3;i++){
      const v=.18+.061*i
      g.line(w.skin(.141,v,-1,.011),w.skin(.309,v+.016,-1,.011),scale*.011,reef)
    }
    return
  }
  for(let i=0;i<(tier===3?20:10);i++){
    const k=(i+.5)/(tier===3?20:10),x=.302+1.471*k
    const v=.748+.046*sin(k*8.67)
    const p=w.skin(x,v,1,.017),r=(i%3?.014:.021)
    g.line(p,w.skin(x+.013,v+.007,1,.019),scale*r,dew)
    if(i%2===0)q.spark(p,.073,white,.31+.172*bloom)
  }
  // Short curved gill slits, set into the illuminated underside.
  for(let i=0;i<4;i++){
    let point
    for(let j=0;j<=4;j++){
      const t=j/4,x=.137+t*.219+i*.015
      const p=w.skin(x,.173+.049*i+.026*sin(t*PI),-1,.012)
      if(j)g.line(point,p,scale*(.005+.006*sin(t*PI)),reef)
      point=p
    }
  }
}
export function raySilk(g,q){
  q.paint=palettes[q.variant]
  const wings=[wingFrame(q,-1),wingFrame(q,1)]
  for(const w of wings)panels(g,q,w)
  if(!q.tier)return
  seal(g,q,wings,1)
  seal(g,q,wings,-1)
  for(const w of wings)stars(g,q,w)
}
