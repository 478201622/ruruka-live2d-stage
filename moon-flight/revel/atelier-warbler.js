// A clockwork aviary. A pair of visible 15:10 wheels meshes on each side.
// The upper case unfolds into a graduated fan of enamel and brass vanes.
import {star,tau} from './stagecraft.js'
import {lathe,offset} from './pavilions.js'
import {ink,ebony,walnut,cedar,copper,brass,gold,ivory,wine,red,pink,jade,teal,
  mint,navy,blue,sky,sides,front,polar,ellipse,ring,pin,petal,floret,feet} from './atelier-craft.js'
import {singingBirds} from './atelier-bird.js'
const {sin,cos,PI,atan2}=Math
const dial=[0,-.21,.969]
const porcelain=[2.086,1.49,.824]
const enamels=[
  [[.012,.084,.094],jade,teal,mint],
  [[.169,.012,.038],wine,red,pink],
  [navy,[.034,.116,.414],blue,sky]
]
function body(s){
  const [dark,cloth,bright]=s.dye
  feet(s,.414,.133)
  const rows=[[.192,.584],[.245,.563],[.319,.441],[.616,.391],
    [.742,.458],[1.163,.451],[1.347,.326],[1.586,.32],[1.788,.274],[1.862,.137],[1.91,0]]
  const at=(j,e,b)=>[e*rows[j][1],b?.236:-.102,rows[j][0]]
  for(let j=0;j<rows.length-1;j++){
    const a=at(j,-1),b=at(j,1),c=at(j+1,1),d=at(j+1,-1)
    s.quad(a,b,c,d,j<2?walnut:dark)
    s.quad(at(j,-1,true),at(j,1,true),at(j+1,1,true),at(j+1,-1,true),walnut)
    for(const e of sides){
      s.quad(at(j,e),at(j+1,e),at(j+1,e,true),at(j,e,true),e===1?ebony:walnut)
      if(!s.far)s.line(at(j,e),at(j+1,e),.016,brass)
    }
  }
  if(s.far)return
  for(const e of sides){
    const y=-.12
    s.line([e*.262,y,1.297],[e*.262,y,1.638],.016,brass)
    if(s.simple)continue
    for(let i=0;i<6;i++){
      const x=e*(.246+.024*sin(i*1.329))
      const p=[x,y,1.32+.056*i]
      petal(s,p,offset(p,e*(i%2?.056:-.058),0,.081),.021,i%2?gold:bright)
    }
    lathe(s,e*.363,.136,[[.047,.318,brass],[.063,.404,cedar],[.037,.49,ebony],
      [.037,1.132,cedar],[.064,1.224,brass],[.041,1.338]],7,brass)
  }
  // Hand-wound cabinet. Keep its key below the depth of the rear feet.
  const center=[0,.243,.966]
  ellipse(s,center,.313,.313,ebony,s.simple?12:24)
  ring(s,[0,.25,.966],.267,.014,brass,s.simple?11:21)
  if(!s.simple){
    for(let i=0;i<12;i++){
      const a=i*tau/12
      star(s,polar([0,.255,.966],a,.217),.032,i%2?bright:gold,1,a,.482)
    }
    for(const e of sides){
      const a=e*.452
      for(let i=0;i<3;i++){
        const z=.764+i*.119
        s.line([a,-.093,z],[a,.206,z+.121],.012,brass)
        s.line([a,-.093,z+.121],[a,.206,z],.012,copper)
      }
    }
  }
  const key=[0,.299,.966]
  s.line(center,key,.039,brass)
  for(const e of sides){
    const handle=polar(key,s.roll*.5+.411,e*.072)
    ring(s,handle,.072,.018,gold,s.simple?8:13)
  }
  const top=[0,-.123,1.628]
  ring(s,top,.274,.021,brass,s.simple?11:20,0,PI)
  ring(s,front(top,.004),.244,.011,bright,s.simple?11:20,0,PI)
  if(!s.simple){
    for(let i=0;i<11;i++){
      const a=PI*(i+.5)/11
      star(s,polar(top,a,.22),.021,i%2?cloth:gold,1,a,.571)
    }
  }
}

function wheel(s,o,r,n,angle){
  const at=(t,ratio,d=0)=>polar(front(o,d),angle+tau*t/n,r*ratio)
  for(let i=0;i<n;i++){
    const a=at(i-.26,.896),b=at(i-.19,1.064),c=at(i+.19,1.064),d=at(i+.26,.896)
    const tint=i%2?brass:copper
    s.quad(a,b,c,d,tint)
    if(!s.simple){
      s.quad(b,c,at(i+.19,1.064,-.03),at(i-.19,1.064,-.03),gold)
      s.quad(a,b,at(i-.19,1.064,-.03),at(i-.26,.896,-.03),walnut)
      s.quad(c,d,at(i+.26,.896,-.03),at(i+.19,1.064,-.03),copper)
    }
  }
  ring(s,o,r*.919,r*.224,brass,s.simple?n:n*2)
  if(!s.simple)ring(s,front(o,.003),r*.834,r*.061,gold,n*2)
  for(let i=0;i<5;i++){
    const a=n*i/5
    s.quad(at(a-.714,.196),at(a-.283,.727),at(a+.283,.727),at(a+.714,.196),copper)
    if(!s.simple)s.line(at(a,.198,.003),at(a,.811,.003),.004,gold)
  }
  ellipse(s,front(o,.004),r*.314,r*.314,brass,s.simple?6:11)
  pin(s,front(o,.01),r*.199,s.dye[2])
}
function mechanism(s){
  const angle=s.wind*.504+s.roll
  const bob=s.move*.263*sin(s.wind*3.181+s.roll*.5)
  const root=[0,-.17,.873]
  const pendulum=offset(root,.509*sin(bob),0,-.509*cos(bob))
  s.line(root,pendulum,.018,brass)
  ellipse(s,pendulum,.108,.108,gold,s.far?7:s.simple?11:20)
  if(s.far)return
  ellipse(s,front(pendulum,.006),.086,.086,s.dye[1],18)
  star(s,front(pendulum,.009),.079,ivory,1,bob,.335,8)
  pin(s,front(pendulum,.018),.026)
  s.halo(front(pendulum,.021),.169,gold,.116+.214*s.open)
  for(const e of sides){
    const large=[e*.465,-.151,.617],small=[e*.351,-.15,.39]
    const contact=atan2(small[2]-large[2],small[0]-large[0])
    const turn=angle*e
    wheel(s,large,.1515,15,contact+turn)
    wheel(s,small,.101,10,contact+PI+PI/10-turn*1.5)
    if(!s.simple){
      const support=[.459*e,-.117,.395]
      s.line(large,support,.023,ebony)
      s.line(small,support,.022,ebony)
      s.line(support,[.459*e,-.118,.258],.027,walnut)
      pin(s,support,.023)
    }
  }
}
// Enamel plaque. The twelve hour glyphs and minute marks share the exact
// polar coordinates of the minute hand, including the rotated Roman digits.
const hours=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
function numbers(s,o){
  const n=s.simple?12:60
  for(let i=0;i<n;i++){
    const angle=PI*.5-tau*i/n
    const major=s.simple||i%5===0
    const a=polar(o,angle,.363),b=polar(o,angle,major?.326:.348)
    s.line(a,b,major?.007:.003,major?ink:copper)
    if(!major)continue
    if(s.simple){
      star(s,polar(o,angle,.287),.016,ink,1,angle,.772)
      continue
    }
    const word=hours[i/5]
    const turn=angle<-.01&&angle>-PI+.01?-1:1
    const center=polar(o,angle,.283)
    const point=(u,v)=>offset(center,turn*(u*sin(angle)+v*cos(angle)),0,turn*(-u*cos(angle)+v*sin(angle)))
    const widths=[...word].map(c=>c==='I'?.014:.029)
    let left=-widths.reduce((l,r)=>l+r,0)/2
    const hi=.025,lo=-.025
    for(let j=0;j<word.length;j++){
      const a=left+.003,b=left+widths[j]-.003,x=(a+b)/2
      const mark=(u,v,w,z)=>s.line(point(u,v),point(w,z),.0038,ink)
      if(word[j]==='I')mark(x,hi,x,lo)
      if(word[j]==='V'){mark(a,hi,x,lo);mark(x,lo,b,hi)}
      if(word[j]==='X'){mark(a,hi,b,lo);mark(b,hi,a,lo)}
      left+=widths[j]
    }
  }
}
function face(s){
  const [dark,cloth,bright,light]=s.dye
  const n=s.far?14:s.simple?22:42
  const o=dial
  ellipse(s,o,.466,.466,ebony,n)
  ellipse(s,front(o,.014),.384,.384,porcelain,n)
  if(!s.far){
    for(let i=0;i<n;i++){
      const a=tau*i/n,b=tau*(i+1)/n
      const at=(angle,r,d)=>polar(front(o,d),angle,r)
      const edge=(r,u,d,v,col)=>s.quad(at(a,r,d),at(b,r,d),at(b,u,v),at(a,u,v),col)
      edge(.466,.466,-.103,0,walnut)
      edge(.466,.443,0,.02,i%2?brass:gold)
      edge(.443,.391,.02,.018,cloth)
      edge(.391,.378,.018,.014,gold)
      if(!s.simple){
        const p=at((a+b)/2,.416,.022)
        star(s,p,.018,i%2?gold:light,1,a,.416)
      }
    }
    numbers(s,front(o,.018))
    if(!s.simple){
      const center=front(o,.023)
      ring(s,center,.238,.004,brass,32)
      ring(s,center,.213,.003,copper,32)
      for(let i=0;i<12;i++){
        const a=PI*i/6
        petal(s,center,polar(center,a,.198),.019,i%2?brass:gold)
      }
      ellipse(s,front(center,.004),.109,.109,dark,21)
      ring(s,front(center,.006),.093,.005,gold,21)
      const moon=offset(center,0,-.012,.006)
      ellipse(s,moon,.064,.064,ivory,20)
      ellipse(s,offset(moon,.022,-.002,.019),.058,.058,dark,20)
      star(s,offset(moon,.041,-.004,.039),.019,light,1,.17,.352)
    }
  }
  const hand=(a,h,w,d,color)=>{
    const p=front(o,d),tip=polar(p,a,h),end=polar(p,a+PI,.084)
    const base=polar(p,a,h*.589),l=polar(base,a-PI*.5,w),r=polar(base,a+PI*.5,w)
    s.quad(end,l,tip,r,color)
    s.line(end,tip,.007,color)
    if(!s.simple)star(s,front(base,.002),w*.72,ivory,1,a,.41)
  }
  const phase=s.wind*.188
  hand(2.511-phase/12,.197,.024,.054,ink)
  hand(.637-phase-s.roll*.5,.31,.016,.061,ink)
  if(!s.far){
    const a=PI/2-Math.floor(s.wind)*tau/60-s.roll
    s.line(polar(front(o,.066),a+PI,.093),polar(front(o,.066),a,.355),.0045,red)
    ellipse(s,polar(front(o,.067),a+PI,.083),.018,.018,red,7)
  }
  pin(s,front(o,.07),.034,bright)
}

function fan(s,e){
  const [dark,cloth,bright,light]=s.dye
  const o=[e*.263,-.134,1.307]
  const n=s.far?3:5
  const vane=(j,u,v,d=0)=>{
    const f=j/(n-1)
    const a=1.47-.397*f-s.open*(.122+1.205*f)
    const l=.532-.018*f+.043*sin(f*PI)
    const r=l*u,w=v*(.042+.048*s.open)*sin(PI*u)**.66
    return offset(o,e*(r*cos(a)-w*sin(a)),.017*j-d,r*sin(a)+w*cos(a))
  }
  for(let j=n-1;j>=0;j--){
    const tone=j%2?cloth:bright
    const m=s.far?2:s.simple?4:8
    for(let i=0;i<m;i++){
      const a=i/m,b=(i+1)/m,p=(f,v,d=0)=>vane(j,f,v,d)
      s.quad(p(a,-1),p(a,1),p(b,1),p(b,-1),brass)
      if(s.far)continue
      s.quad(p(a,-.832,.005),p(a,.832,.005),p(b,.832,.005),p(b,-.832,.005),tone)
      if(!s.simple)s.line(p(a,0,.008),p(b,0,.008),.005,gold)
    }
    if(s.far)continue
    const eye=vane(j,.776,0,.014)
    const r=.028+.018*s.open
    ellipse(s,eye,r,r,dark,9)
    star(s,front(eye,.004),r*.848,light,1,.351,.478,6)
    if(!s.simple)pin(s,front(eye,.008),r*.31)
  }
  if(s.far)return
  const hook=vane(n-1,.921,0)
  const bob=.019*sin(s.wind*2.74+e*.443)*s.move+.018*e*s.open
  const bell=offset(hook,bob,-.012,-.216)
  s.line(hook,bell,.006,brass)
  const [x,y,z]=bell
  const lip=[x,y,z-.065]
  lathe(s,x,y,[[.076,z-.066,brass],[.08,z-.053,bright],[.058,z-.036,copper],
    [.048,z+.03,brass],[.017,z+.061]],s.simple?6:10,gold)
  const ball=offset(lip,bob*.341,0,-.022)
  s.line(lip,ball,.011,ink)
  pin(s,ball,.025)
  s.halo(front(ball,.023),.147,light,.259+.541*s.sing)
  if(!s.simple){
    const tail=offset(ball,bob*.651,0,-.158)
    s.line(ball,tail,.009,bright)
    floret(s,front(tail,.009),.031,light)
  }
}

function perch(s){
  const z=1.428+.466*s.lift-.226*s.air
  const y=-.182
  const h=z-1.339
  const spread=.177-.102*s.lift
  for(const e of sides){
    const f=d=>[e*spread*(d%2?-1:1),y+.019*e,1.339+d*h*.5]
    for(let j=0;j<2;j++){
      s.line(f(j),f(j+1),.012,brass)
      if(!s.simple)pin(s,front(f(j),.008),.018)
    }
  }
  const center=[0,y,z]
  const width=.303+.165*s.duet
  for(const e of sides){
    const end=offset(center,e*width,0,.023)
    s.line(center,end,.019,brass)
    if(!s.far){
      pin(s,end,.024)
      petal(s,offset(center,e*.172,0,.012),offset(end,e*.061,0,.054),.028,s.dye[2])
    }
  }
  if(!s.far)floret(s,front(center,.043),.054,s.dye[2])
}

export function warbler(s){
  s.dye=enamels[s.variation-1]
  body(s)
  mechanism(s)
  for(const e of sides)fan(s,e)
  face(s)
  perch(s)
  singingBirds(s)
}
