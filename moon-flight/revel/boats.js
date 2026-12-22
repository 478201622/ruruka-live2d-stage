// Lantern procession on the water outside Shiomi. Nothing advances between
// draws: player touches, musical time and the ambient breeze are separate.
import {add,blend,clamp,mix,smooth} from '../sim.js'
import {times} from '../ornaments.js'
import {space,tau,gate,wave,star,Z,milk,gold,sakura,sea} from './stagecraft.js'
import {sharePose} from './sight.js'
import {drawCraft} from './boats-craft.js'

const {sin,cos,PI,abs,min,max,exp}=Math
const phase=t=>t-Math.floor(t)
const ease=(t,a,b)=>smooth((t-a)/(b-a))
const pink=[1.932,.156,.471],teal=[.024,.751,.736],candle=[3.287,1.086,.142],moss=[.013,.209,.143]
const shades=[[pink,[2.24,1.09,1.41]],[teal,[.819,2.24,1.94]],[[1.741,.397,.063],[2.781,1.772,.616]],[[.677,.247,1.164],[1.897,1.106,2.471]]]
const water=(p,h=.034)=>[p[0],p[1],h]
function environment(g,stage,c){
  const b=c.playing?clamp(c.beat,0,48):0
  const calm=c.calm,wind=c.time*(calm?.318:1)
  const active=gate(b,0,2,46,48),playing=active*(calm?.491:1)
  const crest=gate(b,36,41,45,48)*(calm?.48:1)
  const pulse=delay=>active*(.324+.607*exp(-phase((b-delay)/2)*5.19))*(calm?.57:1)
  return {g,at:space(stage),datum:stage.p[2],beat:b,wind,active,playing,calm,crest,pulse,
    far:!!c.far,simple:!!(g.view.mirror||c.light||c.far),mirror:!!g.view.mirror,
    lights:[],splashes:[],crowns:[],ripples:[],fleet:[],pads:[]}
}

function procession(s){
  const {beat:b,wind,playing:p,crest}=s
  function place(rank,side,x,y,yaw,size){
    const t=wind*1.063+rank*.814+side
    // A long swell under the keel, a two-beat roll and a small triplet
    // response. No change of heading or waterline when the loop wraps.
    const roll=.024*cos(t)+p*.061*sin(b*PI+side)
    const pitch=.011*sin(t*1.342)+p*.015*cos(PI*b+rank)
    const bob=.013*sin(t*1.527)+p*(.019*sin(PI*b)+.005*sin(tau*3*b+side))
    const item={rank,side,x,y,roll,pitch,bob,yaw,scale:size,flip:side>0?-1:1}
    item.point=drawCraft(s,item)
    s.fleet.push(item)
  }
  // The flagship stays in the nearest channel. The two pavilion tenders
  // trade depth on alternate phrases; the far sails open out into a fan.
  const cross=gate(b,4,15,23,35),spread=gate(b,22,34,42,48)
  const swing=p*sin(tau*b/48)
  place(0,0,.066+.117*sin(.483*wind)+.683*swing,-.874+.084*cos(.834*wind)-.217*cross*p,
    -.028+.044*sin(wind*.465)+p*.107*cos(tau*b/24),1)
  for(const side of [-1,1]){
    const t=wind*.583+side*1.164
    const x=3.346+.164*sin(t)+p*(.382*cross-.451*spread+.216*sin(b*PI/8+side))
    const y=1.048+.14*cos(t)+p*(.433+.41*sin(PI*b/12+side)+.393*spread)-.173*crest
    place(1,side,side*x,y,-side*(.212+.103*sin(t)+p*.157*sin(PI*b/12)),.592)
    if(s.far)continue
    const farX=1.492+.168*cos(t)+p*(.931*cross+2.041*spread+.824*crest)
    const farY=2.817+.163*sin(t)+p*(.617*cross+.732*spread+.815*crest)
    place(2,side,side*farX,farY,side*(.266+.078*cos(t)+p*.258*sin(b*PI/16)),.414)
  }
}

// A pointed petal is folded about its midrib. Opening rotates the petal
// through a wider angle; the inner whorl stands steeper than the outer.
function lotus(s,o,r,tone,open,seed,pad=true,mini=false){
  if(r<.008)return
  const {g}=s,[base,light]=shades[tone]
  const thin=s.simple||mini,angle=s.wind*.194+seed*2.37
  const point=(u,a,h)=>add(o,s.at.dir(cos(a)*u,sin(a)*u,h),r)
  if(pad){
    s.pads.push([o,r])
    const n=thin?8:13
    for(let j=0;j<n;j++){
      const a=angle+j*6.068/n,b=angle+(j+1)*6.068/n
      const tip=t=>point(.975+.136*sin(3*t),t,.038+.014*cos(t))
      g.tri(o,tip(a),tip(b),times(moss,.734+.29*sin(a*2)))
      if(!thin&&j%2===0)g.line(point(.34,a,.015),tip(a),r*.011,teal)
    }
  }
  const n=thin?6:8,rows=thin?1:2,steps=thin?2:3
  for(let row=0;row<rows;row++)for(let j=0;j<n;j++){
    const a=angle+(j+row*.5)*tau/n
    const tilt=.253+(.994-.383*row)*open+.071*sin(a+seed)
    const p=(u,d)=>{
      const half=sin(u*PI)**.848,w=(thin?.498:.414)*half
      const l=.14+u*sin(tilt)*(.835-.146*row)+.056*half
      const z=.034+u*cos(tilt)*(.983-.095*row)+(.138-.086*abs(d))*half+.087*row
      return point(l,a+d*w,z)
    }
    for(let i=0;i<steps;i++){
      const u=i/steps,v=(i+1)/steps,c=blend(base,light,.196+.719*u+.059*row)
      const left=p(u,-1),right=p(u,1),nextLeft=p(v,-1),nextRight=p(v,1)
      const lo=p(u,0),hi=p(v,0)
      g.quad(lo,left,nextLeft,hi,c)
      g.quad(lo,right,nextRight,hi,times(c,.737))
    }
  }
  const tip=point(0,0,.713+.053*sin(1.72*s.wind+seed))
  g.line(point(0,0,.039),tip,r*.103,gold)
  s.lights.push([tip,r*1.074,candle,.494+.432*open])
  if(!thin)s.lights.push([add(o,Z,.161*r),r*1.329,light,.36])
}

function garden(s){
  for(const [o,r,tone,lit] of s.crowns)lotus(s,o,r,tone,.76+.208*lit,tone+4,false,r<.2)
  if(s.far)return
  for(const side of [-1,1]){
    const slots=[side<0?[-.918,-2.058]:[2.584,-1.302],[side*4.196,.133],[side*1.341,1.973]]
    for(let j=0;j<(s.simple?2:3);j++){
      const [x,y]=slots[j]
      const t=s.wind*.477+j*1.213+side
      const a=s.at(x+.094*cos(t),y+.073*sin(.988*t),0)
      const open=.388+.171*sin(t)+.247*s.pulse(.769*j+side)+.173*s.crest
      lotus(s,water(a,.027),j===0?.318:.289,(j+(side<0?0:1))%3,open,j+side,true,j===2)
    }
  }
}

// Select at most eight recent personal lanterns without changing the host's
// event list or making the cost of the geometry depend on how often one taps.
function visitors(s,touches){
  if(!touches?.length||s.far)return
  const cap=s.simple?4:8,chosen=[]
  for(let i=touches.length-1;i>=0&&chosen.length<cap;i--){
    const t=touches[i]
    if(t.kind==='lotus'&&t.age>=0&&t.age<8.67)chosen.push(t)
  }
  const chorus=chosen.length>=3&&chosen[2].age-chosen[0].age<1.42
  for(let i=0;i<chosen.length;i++){
    const {x=0,y=0,seed=0,age:t}=chosen[i],side=seed%2?1:-1
    const radius=(.396+.033*sin(seed))*gate(t,-.163,.487,7.12,8.67)
    const drift=ease(t,0,1.84)*(s.calm?.438:1),u=seed*2.793+t*.819
    const a=clamp(x+drift*(.39*cos(u)+.124*t),-5.693,5.919)
    let d=clamp(y+drift*(.278*sin(u)+.083*t),-3.084,3.629)
    for(const ship of s.fleet){
      const dx=(a-ship.x)/(ship.scale*2.247)
      const reach=max(0,1-abs(dx)**3)
      const half=(.621*ship.scale+radius)*reach
      const push=ease(half-abs(d-ship.y),-.21,.117)*ease(t,0,.583)
      const direction=y<(ship.rank===0?-.84:ship.rank===1?1.27:3.294)?-1:1
      d=mix(d,ship.y+direction*(half+.128),push)
    }
    const o=water(s.at(a,d,0),.03+.009*sin(u))
    lotus(s,o,radius,Math.abs(seed|0)%4,.109+.874*ease(t,.153,1.437),seed,true,i>3)
    const hit=s.at(x,y,0)
    if(t<1.817)s.ripples.push([hit,.103+t*.612,.014,sea,.77*(1-t/1.817)])
    if(t<2.78)s.ripples.push([o,.178+t*.308,.009,milk,.51*(1-t/2.78)])
    if(t<2.718){
      const h=gate(t,0,.22,1.68,2.718)
      for(let j=0;j<(s.simple?3:9);j++){
        const angle=seed+j*2.399+side*t*1.56
        const r=(.128+t*.212)*(.923+.159*sin(j))
        const p=add(o,s.at.dir(r*cos(angle),r*sin(angle),.104+t*(.305+.072*sin(j))))
        s.lights.push([p,.119,j%2?gold:milk,h*.774])
      }
    }
    // Three quick launches kindle a second, golden ring around the new blooms.
    if(chorus&&i<3){
      const f=chosen[0].age
      if(f<3.017)s.ripples.push([o,.177+f*.424,.018,gold,.762*gate(f,0,.35,1.18,3.017)])
    }
  }
}

function shadows(s){
  if(s.far||s.mirror)return
  const dark=[.006,.015,.039]
  for(const {x,y,yaw,scale} of s.fleet){
    const a=s.at.dir(cos(yaw),sin(yaw),0),b=s.at.dir(-sin(yaw),cos(yaw),0)
    s.g.disk(water(s.at(x,y,0),.023),times(a,1.962*scale),times(b,.781*scale),dark,.531)
  }
  if(s.simple)return
  for(const [o,r] of s.pads){
    const w=r*1.366
    s.g.disk(water(o,.016),s.at.dir(w,0,0),s.at.dir(0,w,0),dark,.466)
  }
}
function wakes(s){
  const {g,wind,playing}=s
  if(s.far)return
  for(const ship of s.fleet){
    const p=ship.point,n=s.simple?6:14
    for(const side of [-1,1]){
      const line=u=>{
        const r=.163+.354*sin(u*PI*.839)+.441*u+.043*cos(13*u+3*wind)
        return water(p(1.425-3.783*u,side*r,0),.035)
      }
      for(let j=0;j<n;j++){
        const u=j/n,v=(j+1)/n,k=sin(u*PI)*(.207+.333*playing)
        g.line(line(u),line(v),ship.scale*.016,sea,k)
        if(!s.simple&&ship.rank===0)g.glow(line(phase(wind*.361+u)),.071,milk,.176+.268*playing)
      }
    }
  }
  for(const [o,k] of s.splashes){
    const q=phase(wind*.614)
    wave(g,o,.086+.294*q,.012,sea,k*.584*(1-q),s.simple?12:22)
    for(let i=0;i<(s.simple?4:11);i++){
      const t=phase(q*3.189+i*.384),a=i*2.398
      const p=add(o,s.at.dir(.204*cos(a)*t,.214*sin(a)*t,.189*t*(1-t)*4))
      g.glow(p,.059,milk,k*(1-t)*.883)
    }
  }
  for(const args of s.ripples)wave(g,...args,s.simple?14:26)
}
function processionLights(s){
  const {g}=s
  for(const args of s.lights)g.glow(...args)
  if(s.far)return
  wakes(s)
  const beat=s.beat
  if(!s.active)return
  for(const side of [-1,1]){
    // The far banks answer one another on the three subdivisions of a beat.
    for(let i=0;i<(s.simple?5:14);i++){
      const u=i/(s.simple?4:13),t=phase((beat*3-i)/12)
      const x=side*(1.923+u*4.567),y=5.648+.578*sin(PI*u)
      const o=s.at(x,y,.047+.173*sin(PI*t))
      g.glow(o,.183,i%3?gold:sakura,.716*s.active*sin(PI*t))
    }
    if(!s.crest)continue
    for(let i=0;i<(s.simple?10:26);i++){
      const t=phase(s.wind*.309+i*.381966),a=side*tau*t
      const x=side*(1.949+t*1.927),y=1.157+.416*sin(a)
      const h=.133+sin(t*PI)*(1.416+.437*cos(i*2.399))
      const o=s.at(x,y,h)
      const k=.839*s.crest*sin(PI*t)
      g.glow(o,.151,i%2?gold:milk,k)
      if(i%4===0&&!s.simple)star(g,o,.047,milk,k,a)
    }
  }
}

export function drawBoats(gfx,stage,clock,frame){
  const s=environment(gfx,stage,clock)
  procession(s)
  sharePose(frame,gfx,stage,mark=>{
    for(const {point,rank,scale} of s.fleet){
      for(let j=-2;j<=2;j++)mark(point(.69*j,0,.39),.43*scale)
      if(rank===1)mark(point(0,0,1.05),.87*scale)
      else for(let j=0;j<3;j++)mark(point(-.44,.14,1.11+.58*j),.81*scale)
    }
  })
  garden(s)
  visitors(s,clock.touches)
  gfx.flush(0)
  shadows(s)
  gfx.flush(1)
  processionLights(s)
  gfx.flush(2)
}
