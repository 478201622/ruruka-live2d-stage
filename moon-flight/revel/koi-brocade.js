// The ivory paper is stretched over split bamboo. Each lacquer scale is a
// separate convex cap. Its curved lower edge carries two strips of gold leaf.
import {blend,mix} from '../sim.js'
import {times} from '../ornaments.js'
import {tau,sides,ease} from './koi-frame.js'
import {bamboo,brass,gold,lemon,cream,paper,flower,patch,gem} from './koi-craft.js'
const {sin,cos,PI,abs,sqrt,max}=Math
function pigment(s,d,a){
  const {dye,light,mid,pearl}=s.coat
  const h=cos(a),wave=.489*sin(3*a+.521)+.174*cos(a*5.972)
  // A cap on the brow and three irregular islands of white reserve. Keep
  // large colour shapes visible even when individual scales disappear.
  const belly=h<-.496+.082*sin(d*1.516)
  const white=belly||abs(d-1.28-.806*wave)<.744+.236*sin(2.66*a)
    ||abs(d+3.769+.616*cos(a*2.54))<.743-.276*sin(2.293*a)
    ||(d< -5.861+.211*wave&&h<.28)
  let c
  if(white)c=blend(pearl,paper,.178+.097*sin(1.97*d+3.14*a))
  else c=blend(blend(dye,mid,.174*(1-h)),light,.208+.142*sin(d*1.21+2.516*a))
  return c
}
// Warp one ring seam onto the red cap so its swept outline is smooth even
// on the lighter model. No red and white faces occupy the same surface.
export function capEdge(d){
  return (1.058+.236*ease(d,3.18,4.149)-.219*ease(d,4.271,5.923))
    *(1-.99*ease(d,5.996,7.37))
}
function shell(s){
  const n=s.full?36:s.mid?20:10
  const rings=s.full?[-8.14,-7.73,-7.13,-6.43,-5.54,-5.05,-4.56,-4.071,-3.57,-3.034,-2.471,
    -1.869,-1.26,-.637,0,.597,1.184,1.844,2.45,3.18,3.52,4.058,4.581,4.993,5.368,
    5.773,6.12,6.427,6.712,6.946,7.11,7.273,7.37,7.504,7.57]:
    s.mid?[-8.14,-7.12,-6.43,-5.54,-4.56,-3.57,-2.471,-1.26,0,1.184,2.45,3.18,3.52,
      4.581,5.368,6.12,6.712,7.11,7.37,7.57]:
      [-8.14,-6.91,-5.54,-4.56,-3.57,-2.19,-.294,1.178,2.418,3.53,4.581,5.791,6.72,7.36,7.57]
  const split=Math.round(n/6)
  const angle=(d,k)=>{
    if(d<=3.15)return k*tau/n
    const sign=k>n/2?-1:1,v=sign<0?n-k:k,a=capEdge(d)
    return sign*(v<split?v*a/split:mix(a,PI,(v-split)/(.5*n-split)))
  }
  let prev
  for(let i=0;i<rings.length;i++){
    const d=rings[i],row=[]
    for(let k=0;k<n;k++)row.push(s.surface(d,angle(d,k)))
    if(i){
      const u=(d+rings[i-1])*.5
      for(let k=0;k<n;k++){
        const j=(k+1)%n,a=tau*(k+.5)/n
        const side=a>PI?a-tau:a
        let color=pigment(s,u,side)
        if(u>3.16){
          const cap=(k<split||k>=n-split)&&u<7.37
          const theta=angle(u,k+.5)
          const cheek=cos(theta)
          color=cap?blend(s.coat.dye,s.coat.light,.218+.125*cos(3*theta)):
            blend(s.coat.pearl,paper,.241+.169*sin(3.721*u)+.223*cheek*cheek)
          if(!cap&&u>6.781)color=blend(color,s.coat.light,.098)
          if(cap&&(k===split-1||k===n-split))color=blend(color,s.coat.mid,.571)
        }
        const light=s.heat(u,a)*(.763+.122*cos(a)+.081*sin(3*a)+.063*(k%2))
        s.quad(row[k],row[j],prev[j],prev[k],times(color,light))
      }
    }
    if(i===0||i===rings.length-1){
      const p=blend(row[0],row[n/2],.5)
      for(let k=0;k<n;k++)s.tri(p,row[k],row[(k+1)%n],s.coat.mid)
    }
    prev=row
  }
}
function hoops(s){
  const n=s.full?36:s.mid?18:8
  const stations=s.mid?[-7.41,-6.588,-5.634,-4.684,-3.74,-2.785,-1.841,-.872,.069,1.026,
    1.989,2.944]:[-6.588,-4.684,-2.785,-.872,1.026,2.944]
  for(const [j,d] of stations.entries()){
    const end=d< -6.2||d>2.6
    const at=(i,x,r)=>s.surface(d+x,i*tau/n,r)
    const trim=times(s.coat.foil,s.heat(d)*.927)
    for(let i=0;i<n;i++){
      const visible=end||cos((i+.5)*tau/n)<-.522
      if(!s.full){
        if(!s.mid&&!end&&j%2)continue
        s.line(at(i,0,.031),at(i+1,0,.031),end?.044:.026,visible?trim:brass)
        continue
      }
      const width=end?.096:.044
      const h=visible?.049:.022
      s.quad(at(i,-width,h),at(i+1,-width,h),at(i+1,width,h),at(i,width,h),bamboo)
      if(visible){
        s.quad(at(i,-width*.611,h+.012),at(i+1,-width*.611,h+.012),
          at(i+1,width*.513,h+.012),at(i,width*.513,h+.012),trim)
      }
    }
  }
}
function embroidery(s){
  const n=s.full?8:4
  for(const side of sides)for(let row=0;row<6;row++){
    const a=side*(.183+.362*row)
    for(let j=0;j<10;j++){
      const d=2.928-.949*j-(row%2)*.418
      const h=s.heat(d,a)
      const base=pigment(s,d-.516,a)
      const tone=times(base,h*(.833+.179*sin(d*1.978+6*a)))
      const rim=times(s.coat.foil,h*.882)
      const w=.208+.024*ease(-d,3,6)
      const center=s.surface(d-.366,a,.163)
      const cut=(u,v,lift=0)=>{
        const z=2*u-1,bell=sqrt(max(0,1-z*z))
        const length=.487+.74*bell
        return s.surface(d-v*length,a+side*w*z,.059+.051*bell+lift)
      }
      let tip=cut(0,1),edge=cut(0,.884),inner=cut(0,.775)
      for(let i=1;i<=n;i++){
        const u=i/n
        const next=cut(u,1),band=cut(u,.884),under=cut(u,.775)
        if(s.full){
          s.tri(center,inner,under,times(tone,.624+.454*sin(u*PI)))
          s.quad(inner,edge,band,under,blend(times(tone,.524),s.coat.mid,.169))
          s.quad(edge,tip,next,band,i===n/2?times(lemon,h):rim)
        }else{
          s.tri(center,tip,next,tone)
          s.line(tip,next,.029,rim)
        }
        tip=next;edge=band;inner=under
      }
      // The straight leading edge is tucked under the preceding scale.
      const l=s.surface(d+.117,a-side*w,.053),r=s.surface(d+.117,a+side*w,.053)
      s.tri(center,l,r,tone)
      s.tri(center,l,cut(0,1),tone)
      s.tri(center,r,cut(1,1),tone)
      if(!s.full)continue
      const diamond=j%3===(row+1)%3
      if(diamond){
        if(row===3||row===1){
          const k=.5+.5*cos(s.phase*1.87+.626*d+row)
          s.halo(s.surface(d-.754,a,.191),.49,lemon,.118+.263*k**4+.463*s.flash)
        }
        s.quad(s.surface(d-.647,a,.173),s.surface(d-.754,a-.04,.163),
          s.surface(d-.926,a,.166),s.surface(d-.754,a+.04,.163),rim)
      }else{
        const glint=(u,v)=>s.surface(d-.898+.104*u,a+.055*side*v,.154)
        s.tri(glint(-1,0),glint(.425,-.873),glint(.354,.642),times(s.coat.pearl,h*.929))
      }
    }
  }
}
function belly(s){
  const n=s.full?62:27
  for(const e of sides){
    const point=(t,v)=>s.surface(2.949-9.585*t,e*(2.251+.057*sin(PI*20*t)+v),.099)
    for(let j=0;j<n;j++){
      const a=j/n,b=(j+1)/n
      s.quad(point(a,-.052),point(b,-.052),point(b,.061),point(a,.061),s.coat.mid)
      s.line(point(a,.069),point(b,.069),.031,gold)
      if(s.full)s.line(point(a,-.057),point(b,-.057),.023,lemon)
    }
  }
  if(!s.full)return
  for(let i=0;i<8;i++){
    const d=2.471-i*.951
    const at=(x,z,h=.084)=>s.surface(d+z,PI+x/(2.667-.398*ease(-d,.8,4.3)),h)
    const r=.327-.088*ease(-d,2,5)
    const lamp=times(s.coat.foil,s.heat(d))
    patch(s,(x,z)=>at(x*r*1.29,z*r*1.29),lamp,17)
    patch(s,(x,z)=>at(x*r*1.151,z*r*1.151,.101),i%2?s.coat.mid:s.coat.trim,17)
    flower(s,(x,z)=>at(x,z,.128),r,i%2?cream:lamp,i%2?gold:cream,tau*i/10)
    for(const e of sides){
      const curve=(u,v)=>at(e*(u+.512),.157*sin(4.751*u)+v,.103)
      const n=9
      for(let j=0;j<n;j++){
        const a=j/n,b=(j+1)/n
        s.quad(curve(a,0),curve(b,0),curve(b,.154*sin(PI*b)),curve(a,.154*sin(PI*a)),i%2?paper:brass)
      }
    }
  }
}
// Gilt bindings sit proud of the overlapping caps. Bring them back down
// to the paper at the ventral seam, where the raised scales terminate.
function bindings(s){
  const n=s.full?37:19
  for(const e of sides)for(const d of [1.155,-.744,-2.643,-4.542]){
    const at=(i,v=0)=>{
      const a=2.324*i/n
      const h=.177-.098*ease(a,2.014,2.258)
      return s.surface(d+v,e*a,h)
    }
    for(let i=0;i<n;i++){
      const a=at(i,-.037),b=at(i+1,-.037)
      if(s.full){
        s.quad(a,b,at(i+1,0),at(i,0),times(bamboo,.657))
        s.quad(at(i,0),at(i+1,0),at(i+1,.031),at(i,.031),brass)
        if(i%9===6)gem(s,at(i),.061,s.coat.foil,5)
      }else s.line(a,b,.019,brass)
    }
  }
}
export function brocade(s){
  shell(s)
  hoops(s)
  if(!s.mid)return
  embroidery(s)
  bindings(s)
  belly(s)
}
