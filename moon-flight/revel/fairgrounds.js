// Three street theatres. Stage geometry, translucent paper and light are
// submitted separately to the harbour's depth-sorted drawing passes.
import {add,blend,mix,smooth} from '../sim.js'
import {lathe,box,band,wood,offset,polar,scale} from './pavilions.js'
const {PI,abs,sin,cos,min,max,floor,exp}=Math,TAU=2*PI,Z=[0,0,1]
const ink=[.024,.012,.029],brass=[.73,.281,.047],gold=[1.83,.952,.218],ivory=[1.681,1.192,.729]
const flame=[2.178,.283,.029],red=[.963,.037,.021],ochre=[1.47,.313,.034],cedar=[.214,.043,.026]
const pine=[.012,.148,.139],leaf=[.018,.59,.416],aqua=[.206,1.93,1.655],warm=[3.264,1.747,.418]
const palette=[red,ivory,leaf,ochre]
const phase=t=>t-floor(t)
const noise=i=>phase(13911.84*sin(15.921*i+7.714))
const ease=(t,a,b)=>smooth((t-a)/(b-a))
const arc=(o,r,a,depth=0)=>offset(o,r*cos(a),depth,r*sin(a))

function circusFloor(s){
  const n=s.far?16:s.simple?32:64
  lathe(s,0,0,[[1.332,-.186,cedar],[1.332,-.111,red],[1.332,-.036,brass],[1.309,0]],n,[.269,.035,.025])
  band(s,1.279,.025,.003,gold,n)
  band(s,1.235,.174,.003,pine,n)
  band(s,1.029,.016,.003,ivory,n)
  for(let i=0;i<16;i++){
    const a=i*TAU/16,b=(i+1)*TAU/16,c=(a+b)*.5
    const p=polar(.182,c,.003),q=polar(.993,c,.003)
    for(const t of [a,b]){
      const v=polar(.543,t,.003)
      s.tri(p,q,v,i%2?[.441,.084,.034]:[.512,.049,.026])
      if(!s.simple)s.line(v,q,.006,brass)
    }
    const start=polar(1.148,a,.007),end=polar(1.148,b,.007)
    const tip=polar(1.217,c,.007),root=polar(1.085,c,.007)
    s.quad(start,tip,end,root,i%2?leaf:ochre)
    if(!s.simple){
      s.line(start,root,.005,ivory)
      s.line(tip,end,.005,gold)
      const u=polar(1.334,a,-.108),v=polar(1.334,c,-.108)
      s.quad(u,v,add(v,Z,.074),add(u,Z,.074),ivory)
    }
  }
}

// A woven paper lantern. The diamond stitching crosses the equator of the
// paper shell, and the tassel follows the swinging centre slightly late.
function temari(s,o,r,t,k,green){
  const n=s.far?6:s.simple?8:12,m=s.simple?4:7
  const at=(i,j,extra=0)=>{
    const a=t*.194+TAU*j/n,b=PI*(i/m-.5),l=r*(1+extra)
    return offset(o,l*cos(b)*cos(a),l*cos(b)*sin(a),l*sin(b))
  }
  const base=green?leaf:ochre,border=green?pine:red
  for(let j=0;j<n;j++){
    const a=t*.194+j*TAU/n
    for(let i=0;i<m;i++){
      const v=(i+.5)/m,shade=.73+.147*cos(a+1.88)+.184*sin(v*PI)
      const color=i===0||i===m-1?border:j%2===0?base:ivory
      const col=scale(blend(color,warm,k*.23),shade)
      s.quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),col)
    }
    if(s.simple)continue
    for(const d of [-1,1]){
      const a=at(m*.5,j,.036),b=at(m*(.5+d*.202),j+.5,.036)
      const c=at(m*.5,j+1,.036)
      s.line(a,b,r*.034,border)
      s.line(b,c,r*.034,border)
      s.line(at(m*(.5+d*.259),j,.019),at(m*(.5+d*.259),j+1,.019),r*.021,gold)
    }
  }
  const end=add(o,Z,-r),tip=offset(end,.047*sin(t-.45),0,-r*.518)
  s.line(end,tip,.012,brass)
  s.line(add(tip,Z,.044),tip,.039,gold)
  s.line(tip,offset(tip,.024*sin(t-.596),0,-r*.536),.027,red)
  s.lights.push([offset(o,0,-r*.76,0),r*1.84,green?aqua:warm,.117+.508*k])
}
function festivalKnot(s,o,k){
  // Four interlocked loops around a central bead.
  const n=s.simple?6:13
  const p=(i,a)=>arc(o,.186*sin(a*.5),i*PI*.5+.454*sin(a),-.043*sin(2*a))
  for(let i=0;i<4;i++)for(let j=0;j<n;j++){
    const a=j*TAU/n,b=(j+1)*TAU/n
    s.line(p(i,a),p(i,b),.015,i%2?gold:red)
  }
  const tip=add(o,Z,-.283)
  s.line(add(o,Z,-.142),tip,.012,red)
  s.line(tip,add(tip,Z,-.139),.023,ochre)
  s.lights.push([o,.184,warm,.42+.46*k])
}
function pinwheel(s,side,x,y,h,r,delay){
  const o=[side*x,y,h]
  if(!s.clear(o[0],o[1],r+.043))return
  const b=s.beat,turn=(b+.496*sin(PI*b*.5))*(s.calm?PI/12:PI/4)
  const a=side*(s.wind*.764+delay+turn),k=s.pulse(delay)
  box(s,o[0],y,-.177,.077,.113,.249,cedar)
  if(!s.mirror)s.shadows.push([[o[0],y,-.089],[.264,0,0],[0,.22,0],ink,.56])
  s.line(add(o,Z,-h),o,.022,brass)
  s.line(o,offset(o,0,-.126,0),.024,red)
  const p=(j,u,v,w)=>arc(o,r*u,a+(j+v)*PI*.5,-.091+r*w)
  for(let j=0;j<4;j++){
    const tip=p(j,1,.0,.03),root=p(j,0,0,0),fold=p(j,.723,.503,-.27)
    const far=p(j,.727,1,.264),inner=p(j,.418,.728,-.076)
    const c=palette[(j+(side<0?0:2))%4]
    s.tri(root,tip,fold,c)
    s.tri(tip,far,fold,scale(c,.659))
    s.tri(fold,inner,root,ivory)
    if(!s.simple)s.line(fold,tip,.008,gold)
  }
  s.line(offset(o,0,-.135,-.031),offset(o,0,-.135,.031),.047,gold)
  s.lights.push([offset(o,0,-.153,0),r*.525,warm,.356+.558*k])
}
function stall(s,side){
  const post=t=>[side*(1.562+1.451*t),1.576-.125*t,2.693+.267*t]
  const cord=t=>add(post(t),Z,-.17*sin(t*PI))
  for(const i of [0,1]){
    const [x,y,h]=post(i)
    box(s,x,y,-.174,.144,.173,.256,pine)
    box(s,x,y,.082,.119,.139,.069,brass)
    box(s,x,y,.151,.048,.048,h-.081,cedar)
    for(const z of [.337,h-.24,h-.028])box(s,x,y,z,.066,.066,.057,gold)
    const o=[x,y,h+.123]
    s.line(add(o,Z,-.048),add(o,Z,.082),.04,red)
    if(i===0)festivalKnot(s,[x,y-.114,1.151],s.pulse(side+1))
  }
  wood(s,post(-.117),post(1.114),.048,.051,pine)
  s.line(offset(post(-.117),0,-.057,.024),offset(post(1.114),0,-.057,.024),.009,gold)
  for(let j=0;j<6;j++){
    const a=cord(j/6),b=cord((j+1)/6),t=s.wind*1.58+j*.809+side
    const p=offset(blend(a,b,.5),.059*sin(t),.083*cos(t),-.218-.023*sin(t))
    s.line(a,b,.009,gold)
    s.tri(a,b,p,palette[(j+(side<0?0:1))%4])
    if(!s.simple)s.line(blend(a,p,.444),blend(b,p,.444),.009,ivory)
  }
  for(let j=0;j<3;j++){
    const t=s.wind*1.12+j*1.138+side
    const start=post(.5+(j-1)*.359),r=j===1?.349:.167
    const o=offset(start,.051*sin(t),-.056,-(j===1?.983:.688)-.091*side)
    s.line(start,add(o,Z,r),.008,brass)
    temari(s,o,r,t,s.pulse(j*.465+(side<0?0:1.347)),j!==1)
  }
  pinwheel(s,side,2.12,.386,.813,.411,1.8)
  if(!s.far)pinwheel(s,side,2.956,.087,.552,.242,.316)
}
function street(s){
  circusFloor(s)
  for(const side of [-1,1])if(s.clear(2.28*side,1.112,1.179))stall(s,side)
  // A procession of smaller paper lanterns recedes along both railings.
  for(const side of [-1,1])for(let j=0;j<(s.far?2:s.simple?3:6);j++){
    const t=s.wind*.542+j*1.046+side
    const y=3.408+1.671*j+.389*sin(t),x=side*(1.837+.092*j+.15*sin(t*.853))
    const h=.58+.106*sin(t*2.084)+s.strong*.314*s.pulse(j*.662)
    const k=s.pulse(j*.662)
    const o=[x,y,h]
    s.line(add(o,Z,-h-.155),o,.015,brass)
    const color=blend(j%2?leaf:ochre,warm,.46*k)
    lathe(s,x,y,[[.07,h-.183,red],[.162,h-.103,color],[.196,h,color],
      [.162,h+.103,brass],[.07,h+.183]],s.simple?5:8,gold)
    s.lights.push([offset(o,0,-.112,0),.329,j%2?aqua:warm,.161+.727*k])
  }
}
function confetti(s){
  if(!s.active)return
  // The performer catches the ball every four beats, then every two.
  for(let hit=4;hit<=46;hit+=hit<40?4:2){
    const t=s.beat-hit
    if(t<0||t>=3.26)continue
    const n=s.far?7:s.simple||s.calm?17:39
    for(let j=0;j<n;j++){
      const i=hit*53+j,u=(t-.2*noise(i))/3.05
      if(u<=0||u>=1)continue
      const side=j%2?1:-1,angle=TAU*noise(i+1)+u*9
      const x=side*(.683+u*(1.51+noise(i+4)))+.16*sin(angle)*u
      const y=.526+noise(i+17)*1.264-.74*u
      const z=2.221+(.694+.652*noise(i+2))*sin(PI*u)-1.9*u*u
      const p=[x,y,z],v=[.042*cos(angle),.032*sin(angle),.04*sin(angle*1.182)]
      const w=[-.019*sin(angle),.021*cos(angle),.035*cos(angle*1.2)]
      const k=sin(PI*u)**.51*s.active
      s.quad(add(p,v),add(p,w),add(p,v,-1),add(p,w,-1),palette[j%4],k)
      if(j%3===0)s.lights.push([p,.103,warm,k*.619])
    }
  }
}
const malachite=[.016,.151,.113],moss=[.069,.243,.097],stone=[.053,.091,.098]
const silk=[.575,1.539,1.193],tea=[.389,.311,.143],dew=[1.171,2.331,1.007]
function zitherFloor(s){
  box(s,0,0,-.154,1.244,.717,.094,ink)
  box(s,0,0,-.06,1.238,.712,.024,brass)
  box(s,0,0,-.036,1.233,.705,.036,malachite)
  if(!s.mirror)s.shadows.push([[0,0,-.108],[1.989,0,0],[0,1.143,0],ink,.69])
  // Two bordered tatami panels with a fine longitudinal weave.
  for(const side of [-1,1]){
    const x=side*.513
    box(s,x,0,.0,.498,.596,.003,[.212,.192,.096])
    if(!s.simple)for(let j=0;j<34;j++){
      const y=-.583+j*.035
      s.quad([x-.496,y,.004],[x+.496,y,.004],[x+.496,y+.008,.004],[x-.496,y+.008,.004],j%2?tea:[.273,.264,.145])
    }
    const a=1.167*side,b=.647*side
    s.line([a,-.645,.008],[a,.645,.008],.008,gold)
    s.line([-1.168,b,.008],[1.168,b,.008],.008,gold)
    for(let i=-3;i<=3;i++){
      const y=i*.166,mid=[side*1.089,y,.009]
      s.quad(offset(mid,-.05,0,0),offset(mid,0,-.071,0),offset(mid,.05,0,0),offset(mid,0,.071,0),i%2?brass:leaf)
    }
  }
}

function greenLeaf(s,p,delta,c){
  const end=add(p,delta),mid=blend(p,end,.448),bent=offset(mid,0,-.019,.042)
  const u=[-delta[2]*.139,0,delta[0]*.139]
  s.quad(p,add(mid,u),end,bent,c)
  s.quad(p,add(mid,u,-1),end,bent,scale(c,.612))
  if(!s.simple)s.line(p,bent,.0034,silk)
}
function bamboo(s,side,j,shiver){
  const tall=j===1,sections=tall?6:5
  const x=side*(1.533+j*.181),y=.781+(tall?.17:0),h=(tall?2.32:j===0?1.39:1.775)+side*.096
  const r=tall?.071:.049
  const t=s.wind*.892+j+.175*side,lean=(j-1)*.136+.024*sin(t)+shiver*.035
  const point=(v,i=0,w=0)=>[x+side*(lean*v+.036*sin(v*PI))+w*cos(i),y+w*sin(i),.095+h*v]
  const n=s.far?4:s.simple?5:8
  for(let k=0;k<sections;k++){
    const lo=k/sections,hi=(k+1)/sections
    for(let i=0;i<n;i++){
      const a=i*TAU/n,b=(i+1)*TAU/n
      const c=scale(tall?malachite:moss,.923+.638*cos(a+1.9))
      s.quad(point(lo,a,r),point(lo,b,r),point(hi,b,r),point(hi,a,r),c)
      if(!s.simple){
        const v=hi-.013
        s.quad(point(v,a,r*1.115),point(v,b,r*1.115),point(hi,b,r*1.093),point(hi,a,r*1.093),i%3?tea:brass)
        s.tri(point(hi,a,r),point(hi,b,r),point(hi),tea)
      }
    }
    if(k<2||s.simple&&k%2===0)continue
    const d=(k+j)%2?1:-1,origin=point(hi-.014)
    const bend=.134+shiver*.043+.046*sin(t*1.305+k)
    const twig=offset(origin,side*d*.227,-.071,bend)
    s.line(origin,twig,.009,malachite)
    for(let i=0;i<(s.simple?2:4);i++){
      const q=blend(origin,twig,.451+i*.175),a=-.95+.54*i+.103*sin(k+t)+.094*shiver
      const l=.216+.086*noise(i+2*k+j)
      greenLeaf(s,q,[side*d*cos(a)*l,-.037,l*sin(a)],i%2?moss:[.043,.341,.179])
    }
  }
}
function rock(s,o,r,h,seed){
  const n=s.simple?5:8
  const p=(j,t)=>add(o,polar(r*(1+.177*noise(seed+j%n))*(1-t*.389),TAU*j/n+seed+t*.148,h*t*(.87+.216*noise(j%n))))
  for(let i=0;i<n;i++){
    const c=scale(stone,.814+.276*cos(TAU*i/n+seed))
    s.quad(p(i,0),p(i+1,0),p(i+1,1),p(i,1),c)
    s.tri(p(i,1),p(i+1,1),offset(o,-r*.11,0,h*1.123),scale(c,1.676))
  }
}
function court(s){
  zitherFloor(s)
  // Player and musician share score events. The gentle fallback is used for
  // distant rehearsals whose music is not currently loaded by the host.
  const notes=s.strokes??[0,1].map(i=>({beat:floor(s.beat)-i,string:floor(s.beat-i)%9,level:.47}))
  s.notes=[]
  if(s.active)for(const note of notes){
    const age=s.beat-note.beat
    if(age<0||age>2.187||note.beat<0)continue
    s.notes.push({...note,age})
  }
  for(const side of [-1,1]){
    if(!s.clear(1.748*side,.828,.561))continue
    const x=1.753*side,y=.806
    let beat=0
    for(const note of s.notes){
      const d=note.string%2?1:-1
      if(d===side)beat+=note.level*sin(11*note.age)*exp(-note.age*2.617)
    }
    const gust=beat*s.active*(s.calm?.247:1)
    lathe(s,x,y,[[.334,-.184,ink],[.386,.012,brass],[.371,.068,stone],[.34,.105]],s.simple?8:14,tea)
    for(let j=0;j<3;j++)bamboo(s,side,j,gust)
    for(let i=0;i<4;i++){
      const p=offset([x,y,.062],side*(-.262+.163*i),-.224-.036*sin(2*i),0)
      rock(s,p,.134+.036*cos(i),.11+.183*noise(i+7),i+11)
    }
    const a=side*1.458,b=-.052
    lathe(s,a,b,[[.174,-.156,ink],[.164,.032,brass],[.122,.087,malachite],[.157,.166]],8,tea)
    const k=s.pulse(side>0?1:.2)
    const top=[a,b,.197]
    s.line(top,offset(top,.012*sin(s.wind*1.12),0,.084+.043*k),.033,warm)
    s.lights.push([add(top,Z,.076),.327,warm,.417+k*.391])
    for(let i=0;i<3;i++){
      const p=offset(top,.105*side,-.037*i,-.097)
      greenLeaf(s,p,[side*(.207+.043*i),.082,.119+.096*i],moss)
    }
  }
}
function gardenLights(s){
  // Fireflies hover between the stone lanterns and the bamboo. The strings
  // draw outward from the instrument ends without covering the hands.
  for(let i=0;i<(s.far?7:s.simple?18:53);i++){
    const side=i%2?1:-1,t=s.wind*(.545+.261*noise(i))+.767*i
    const o=[side*(1.126+.855*noise(i+6)+.19*cos(t)),.286+1.422*noise(i+54)+.197*sin(t*1.387),
      .205+1.722*noise(i+15)+.156*sin(t*1.791)]
    const k=.124+.612*(.5+.5*cos(2.362*t))**2
    s.glow(o,.052+.065*noise(i+23),i%3?dew:aqua,k)
  }
  if(!s.active)return
  for(const note of s.notes){
    const t=note.age/2.187,side=note.string%2?1:-1
    const u=note.string/12,weight=(1-t)*s.active*note.level
    const point=q=>[side*(.802+.992*q+.086*sin(PI*q)),.09+.647*q,
      .598+.149*u+q*(.31+.917*u)+(.183+.131*(note.bend||0))*sin(PI*q)]
    const n=s.simple?8:18
    let p=point(t)
    const c=note.bend?warm:note.string<5?aqua:silk
    s.glow(p,.183,c,weight)
    for(let i=1;i<=n;i++){
      const v=t-i/n*.724
      if(v<0)break
      const q=point(v)
      s.line(p,q,.009,c,weight*(1-i/(n+1)))
      p=q
    }
  }
  const k=ease(s.beat,6,25)*s.active
  if(!k)return
  // Trace the inside of the existing moon gate with petal-shaped lattice
  // strokes. Keep the centre clear so the original garden remains visible.
  const centre=[0,2.863,1.837],n=s.simple?6:14
  for(let j=0;j<8;j++){
    const a=j*PI/4,t=ease(s.beat,8+2.959*j,14+2.959*j)
    if(t<=0)continue
    const point=(u,depth)=>arc(centre,1.618-depth*sin(PI*u)**1.61,a+u*PI/4)
    const w=k*(.342+.162*sin(s.wind+j)+s.finale*.399)
    for(let i=0;i<n;i++){
      const lo=t*i/n,hi=t*(i+1)/n
      s.line(point(lo,.263),point(hi,.263),.011,silk,w)
      if(!s.simple)s.line(point(lo,.043),point(hi,.043),.008,gold,w)
    }
    s.glow(point(t,.263),.123,dew,w)
  }
}

const graphite=[.018,.014,.036],lapis=[.082,.039,.213],iris=[.427,.194,2.379]
const cobalt=[.166,.472,2.321],ember=[3.451,.327,.038],amber=[3.524,.963,.134]
function nightFloor(s){
  const n=12
  lathe(s,0,0,[[1.902,-.196,graphite],[1.902,-.113,iris],[1.902,-.078,lapis],
    [1.902,-.031,brass],[1.873,0]],n,[.039,.021,.073])
  band(s,1.821,.033,.004,iris,n)
  band(s,1.514,.027,.004,flame,n)
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n
    const p=(r,u,z=.004)=>polar(r,mix(a,b,u),z)
    const k=s.pulse(i/3)
    s.quad(p(1.576,.172),p(1.732,.071),p(1.732,.763),p(1.576,.862),
      blend(i%2?lapis:cedar,i%2?cobalt:amber,.225+.586*k))
    s.tri(p(.139,.21),p(1.41,.033),p(.855,1.104),i%2?[.066,.043,.138]:[.087,.032,.069])
    if(s.simple)continue
    for(let j=0;j<3;j++){
      const r=1.204+.082*j
      s.quad(p(r,.172,.007),p(r+.022,.149,.007),p(r+.022,.587,.007),p(r,.619,.007),j===1?brass:lapis)
    }
    for(let j=0;j<5;j++){
      const u=j/5,r=1.776
      const point=t=>blend(p(r,0,.005),p(r,1,.005),t)
      s.line(point(u),point(u+.126),.011,i%2?iris:flame)
    }
  }
}

function wheelPoint(side,a,r,d=0){
  return [side*(2.292+r*cos(a)*.972+d*.234),2.172-.234*r*cos(a)+d*.972,1.216+r*sin(a)]
}
function wheel(s,side){
  const n=s.far?16:s.simple?24:48
  const at=(a,r,d)=>wheelPoint(side,a,r,d)
  const [x,y]=at(0,0)
  box(s,x,y,-.192,.644,.23,.235,graphite)
  box(s,x,y,.043,.586,.213,.048,lapis)
  if(!s.mirror)s.shadows.push([[x,y,-.094],[.968,0,0],[0,.458,0],ink,.72])
  for(const e of [-1,1]){
    wood(s,[x+e*.495,y,.091],[x+e*.286,y,.494],.065,.046,graphite)
    s.line([x+e*.495,y-.067,.091],[x+e*.286,y-.067,.48],.018,iris)
  }
  // The inner opening is deliberately empty. Only the rim and two low
  // brackets are solid, so shop fronts remain visible through both wheels.
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n
    const panel=(r,l,e,d,c)=>s.quad(at(a,r,e),at(b,r,e),at(b,l,d),at(a,l,d),c)
    panel(.843,.843,-.06,.06,lapis)
    panel(.843,.728,-.06,-.06,i%3?graphite:lapis)
    panel(.728,.728,-.06,.06,brass)
    s.line(at(a,.804,-.068),at(b,.804,-.068),.011,side>0?iris:flame)
    if(!s.simple){
      s.line(at(a,.746,-.067),at(b,.746,-.067),.006,gold)
      if(i%4===0)s.line(at(a,.799,-.069),at(a,.739,-.069),.018,brass)
    }
  }
}
function night(s){
  nightFloor(s)
  for(const side of [-1,1]){
    if(s.clear(side*2.292,2.172,.964))wheel(s,side)
    // Banks of uplights on either side. Their low housings preserve the
    // long perspective along the boulevard even on the widest lens.
    for(let j=0;j<(s.far?4:8);j++){
      const u=j/7,x=side*(2.184+.971*u),y=.117+1.196*u
      const k=s.pulse(.32*j),h=.132+.366*u+.183*k
      const a=j%2?iris:ember,b=j%2?cobalt:amber
      const o=[x,y,h]
      box(s,x,y,-.176,.069,.114,.179,graphite)
      box(s,x,y,.003,.06,.089,h,lapis)
      s.line([x,y-.095,.012],[x,y-.095,h],.028,blend(a,b,k))
      s.lights.push([o,.238,b,.242+.583*k])
      if(!s.simple)for(let i=0;i<4;i++){
        const v=(i+.5)*h/4
        s.line([x-.059,y-.106,v],[x+.059,y-.106,v],.009,graphite)
      }
    }
  }
}
function fireWheels(s){
  const b=s.beat
  // Sixteen beats of counter-rotation, a breath, then the wheels accelerate
  // and open wide. The total angle closes exactly at beat 48 in either mode.
  const turns=b/8+6*ease(b,7,24)+6*ease(b,27,39)+6*ease(b,39,48)
  const theta=s.wind*.354+TAU*turns*(s.calm?1/3:1)
  const stretch=ease(b,31,39)*(1-ease(b,45,48))
  const hit=s.active*exp(-phase(b*.5)*9)
  const power=(.66*s.strong+.334*s.finale)*(s.calm?.51:1)
  for(const side of [-1,1]){
    if(!s.clear(side*2.292,2.172,.964))continue
    const heads=s.far?2:4,steps=s.far?5:s.simple?10:21
    for(let j=0;j<heads;j++){
      const start=theta+j*TAU/heads
      const hot=(j%2===0)===(side>0)
      const c=hot?ember:iris,d=hot?warm:cobalt
      const point=(u,edge)=>{
        const a=start-u*(.753+.964*power)
        const r=.795+stretch*.193+hit*.048+(.048+.139*power)*sin(u*PI*1.35)
        const w=(.019+.067*power)*(1-u)
        return wheelPoint(side,a,r+w*edge,-.119-.119*u)
      }
      s.glow(point(0,0),.143+power*.232,hot?warm:aqua,.608+.387*power)
      for(let i=0;i<steps;i++){
        const u=i/steps,v=(i+1)/steps,k=(1-u)*(.407+.568*power)
        s.quad(point(u,1),point(u,-1),point(v,-1),point(v,1),c,k)
        if(!s.simple)s.line(point(u,.38),point(v,.38),.013,d,k)
      }
      for(let i=0;i<(s.simple?4:13);i++){
        const t=phase(s.wind*.906+i*.382)
        const p=wheelPoint(side,start-t*1.194,.81+stretch*.236+(.245+.276*noise(i))*t,-.19-.064*sin(i))
        p[2]-=.407*t*t
        s.glow(p,.056+.041*noise(i+5),j%2?d:c,(.297+.58*power)*sin(PI*t))
      }
    }
    if(!s.active)continue
    // The mirror pair sends a travelling band of sparks along the street.
    for(let i=0;i<(s.simple?2:4);i++){
      const t=(b-2*i)%8/8
      if(t<0)continue
      const k=sin(PI*t)*power
      const o=[side*(2.209+t*1.789),2.96+t*8.51,.913+t*.559]
      const r=.411+t*.86,c=i%2?iris:amber
      const n=s.simple?7:17
      for(let j=0;j<n;j++){
        const p=u=>arc(o,r,theta*.32+u*PI*1.57)
        s.line(p(j/n),p((j+1)/n),.026,c,k*.627)
      }
      s.glow(arc(o,r,theta*.32),.249,c,k)
    }
  }
  if(!s.active)return
  for(let i=0;i<(s.simple?1:3);i++){
    const t=(b-i*.5)%1.5/1.5
    if(t<0)continue
    const r=1.214+.564*t,k=sin(PI*t)*power
    s.ring([0,0,.029],[r,0,0],[0,r,0],.016,i%2?iris:ember,k*.724,s.simple?16:40)
  }
}

export const fairgrounds={
  umbrella:{hue:warm,build:street,paper:confetti},
  koto:{hue:silk,build:court,light:gardenLights},
  poi:{hue:amber,build:night,light:fireWheels}
}
