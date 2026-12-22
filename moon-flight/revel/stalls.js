// Four portable festival workshops. Their solids are built in stall metres;
// the stage transform is applied only where a primitive meets the renderer.
import {add,blend,smooth} from '../sim.js'
import {space,gate,pearl,star,tau,X,Z} from './stagecraft.js'
import {box,lathe,wood,scale,offset} from './pavilions.js'
import {drawKite} from './stall-kites.js'
const {PI,cos,sin,abs,floor,sqrt}=Math
const ink=[.033,.013,.028],cedar=[.268,.073,.029],copper=[.734,.247,.047],gold=[1.932,.912,.179]
const paper=[1.719,1.184,.758],ivory=[1.793,1.557,1.28],rice=[2.731,1.716,.657]
const red=[1.249,.041,.034],melon=[1.941,.234,.479],cherry=[.446,.019,.122],orange=[1.942,.359,.061]
const cyan=[.038,.977,.871],jade=[.015,.291,.238],indigo=[.028,.058,.184],azure=[.099,.389,1.067]
const lilac=[.852,.337,1.47],rose=[1.975,.652,1.027],ice=[.414,1.826,1.923]
const wheelColors=[red,gold,cyan,paper,melon,azure,orange,lilac]
const frac=t=>t-floor(t)
const noise=i=>frac(1356.726*sin(31.5*i+357.71))
const ease=(x,a,b)=>smooth((x-a)/(b-a))
const polar=(o,r,a,d=0)=>offset(o,r*cos(a),d,r*sin(a))
const up=(o,d)=>add(o,Z,d)
function context(g,spot,c){
  const at=space(spot),age=c.active&&c.age>0&&c.age<5.1?c.age:0
  const wind=c.time*(c.calm?.286:1)+spot.seed*.733
  const pulse=gate(age,0,.584,3.793,4.932),serial=c.serial||0
  const simple=!!(c.light||c.far||g.view.mirror)
  return {
    seed:spot.seed,indoor:spot.id==='wagasa2',serial,age,wind,pulse,calm:c.calm,simple,far:!!c.far,mirror:g.view.mirror,
    sign:serial%2?1:-1,move:c.calm?.588:1,
    view:{R:X,U:Z},lights:[],trails:[],
    tri:(a,b,d,color,k)=>g.tri(at(...a),at(...b),at(...d),color,k),
    quad:(a,b,d,e,color,k)=>g.quad(at(...a),at(...b),at(...d),at(...e),color,k),
    line:(a,b,w,color,k)=>g.line(at(...a),at(...b),w,color,k),
    halo:(o,r,color,k)=>g.glow(at(...o),r,color,k),
    shadow:(o,w,h,k)=>g.disk(at(...o),at.dir(w,0,0),at.dir(0,h,0),[.006,.003,.018],k)
  }
}
function stem(s,x,y,h,r=.037){
  box(s,x,y,-.064,r,r,h+.064,cedar)
  if(!s.simple){
    box(s,x,y,-.056,r*1.39,r*1.39,.199,ink)
    for(const z of [.138,h-.063])box(s,x,y,z,r*1.127,r*1.127,.037,gold)
  }
}
function bench(s,color){
  for(const d of [-1,1])for(const e of [-1,1])stem(s,d*.659,e*.253,.646,.043)
  box(s,0,0,.516,.696,.281,.126,color)
  box(s,0,0,.642,.79,.352,.057,cedar)
  box(s,0,0,.699,.813,.371,.018,copper)
  if(s.simple)return
  for(let j=0;j<8;j++){
    const x=(j-3.5)*.181
    s.line([x,-.351,.718],[x,.351,.718],.003,ink)
  }
  for(const e of [-1,1])wood(s,[.651*e,.25,.29],[.369*e,.25,.542],.027,.026,cedar)
}
function noren(s,center,width,h,palette,n,crest=false){
  const [x,y,z]=center,w=width/n
  for(let j=0;j<n;j++){
    const q=x-width/2+j*w,col=palette[j%palette.length]
    const curve=.044*sin(s.wind*1.31+j*.647)+s.pulse*.038*s.move*sin(11*s.age*s.move+.71*j)
    const at=(u,v,d=0)=>[q+w*(.02+.96*u)+curve*v*.268,y-.021*sin(PI*u)+curve*v-d,z-h*v+.018*v*sin(PI*u)]
    const parts=s.simple?1:4
    for(let i=0;i<parts;i++){
      const u=i/parts,t=(i+1)/parts
      s.quad(at(u,0),at(t,0),at(t,1),at(u,1),scale(col,i%2?.872:1))
      s.line(at(u,.912,.005),at(t,.912,.005),.007,gold)
    }
    if(!s.simple&&crest){
      const c=at(.5,.494,.024)
      star(s,c,.294*w,ivory,1,PI/2,.532,5)
      star(s,offset(c,0,-.009,0),.133*w,red,1,PI/2,.699,5)
    }
  }
}
function lantern(s,o,r,color,k){
  const [x,y,z]=o,n=s.simple?6:10
  lathe(s,x,y,[[r*.537,z-1.286*r,ink],[r*.567,z-r,color],[r*.967,z-r*.619,color],
    [r,z+r*.543,color],[r*.589,z+r,ink],[r*.53,z+1.277*r]],n,copper)
  if(!s.simple){
    for(let i=0;i<n;i++)for(const h of [-.556,.494]){
      const p=j=>offset(o,r*cos(tau*j/n),r*sin(tau*j/n),r*h)
      s.line(p(i),p(i+1),.0045,ink)
    }
    star(s,offset(o,0,-r*1.017,0),.468*r,gold,1,PI/2,.496,5)
    s.line(up(o,-r*1.243),offset(o,.03*sin(s.wind+x),0,-r*1.898),.013,red)
  }
  s.lights.push([offset(o,0,-.813*r,0),r*2.327,rice,.244+.495*k])
}

// A folded square becomes four scooped blades. The creases catch separate
// highlights and the reverse faces tuck beneath the neighbouring blade.
function wheel(s,o,r,spin,index,large=false){
  const count=large?8:4
  for(let j=0;j<count;j++){
    const tint=wheelColors[(index+j+(j>1?1:0))%wheelColors.length]
    const at=(u,v,h)=>polar(o,u*r,spin+(j+v)*tau/count,h*r)
    const a=at(1,.032,.057),b=at(.719,.528,-.178),c=at(.704,.942,.153)
    s.tri(o,a,b,tint)
    s.tri(a,c,b,scale(tint,.558))
    if(s.far)continue
    s.tri(o,b,at(.424,.686,-.154),j%2?paper:gold)
    if(!s.simple){
      s.line(b,a,.014*r,gold)
      const l=blend(b,a,.667),p=blend(a,o,.234)
      s.line(l,p,.021*r,ivory)
      if(large)star(s,offset(blend(o,b,.722),0,-.027,0),.067*r,ivory,1,spin,.566,5)
    }
  }
  if(s.far)return
  const tip=offset(o,0,-r*.244,0)
  if(!s.simple)pearl(s,tip,[r*.119,r*.11,r*.122],gold,6,null,4)
  else s.line(tip,up(tip,.112*r),r*.088,gold)
  s.lights.push([tip,r*.628,rice,.28+.461*s.pulse])
}
function windWall(s){
  bench(s,jade)
  noren(s,[0,-.341,.628],1.425,.341,[indigo,jade],5,true)
  for(const e of [-1,1]){
    stem(s,e*.724,.261,2.233,.039)
    wood(s,[e*.741,.228,2.188],[e*.904,.22,2.304],.043,.029,copper)
    const swing=.016*sin(s.wind+e)+.022*s.pulse*sin(s.age*8*s.move)
    const o=[e*.816+swing,.088,2.024]
    s.line([e*.816,.198,2.236],o,.006,ink)
    lantern(s,o,.056,rice,s.pulse)
    const slip=(u,v)=>offset(o,.021*u+swing*v,0,-.118-.189*v)
    s.quad(slip(-1,0),slip(1,0),slip(1,1),slip(-1,1),e>0?melon:cyan)
  }
  box(s,0,.245,2.167,.833,.079,.082,indigo)
  box(s,0,.233,2.249,.863,.111,.029,gold)
  if(!s.simple)for(let j=-4;j<=4;j++)star(s,[j*.171,.161,2.204],.033,j%2?gold:ice,1,0,.357)
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.363
    s.line([x,.23,.713],[x,.23,2.165],.015,cedar)
  }
  windShow(s)
}
function windShow(s){
  const {age:t,wind,move}=s
  const burst=tau*(s.calm?1:4)*ease(t,.114,4.604)
  for(let j=0;j<3;j++){
    const z=1.173+.372*j
    s.line([-.733,.21,z],[.733,.21,z],.021,cedar)
    for(let i=0;i<4;i++){
      const a=j*4+i,x=(i-1.5)*.363
      const spin=wind*(.874+.154*cos(a))+a*1.328+burst*(a%2?1:-1)
      const hub=[x,.097,z]
      s.line([x,.228,z],hub,.016,brassPin)
      const corner=(i===0||i===3)&&(j===0||j===2)
      const f=corner?gate(t-.027*a,.084,1.428,3.374,4.483):0
      const orbit=s.sign*(t*2.185*move)+Math.atan2(j-1,i-1.5)
      const target=[.724*cos(orbit),.157*sin(orbit),2.739+.638*sin(orbit)]
      const o=blend(hub,target,f)
      o[1]-=.389*sin(PI*f)
      wheel(s,o,.168+f*.067,spin,s.seed+2*a)
    }
  }
  for(let i=0;i<5;i++){
    const x=(i-2)*.271,h=.888+.024*cos(i*1.587)
    const o=[x,-.213,h]
    s.line([x,-.179,.719],o,.009,copper)
    wheel(s,o,.112,wind*.696+i+burst*(s.calm?1:.5),s.seed+i+3)
  }
  const lift=gate(t,.742,1.73,3.254,4.379)
  if(lift>.017){
    const o=[0,-.077,2.129+.565*lift]
    wheel(s,o,.535*lift,wind+.418*s.serial+s.sign*burst,s.seed+s.serial,true)
    if(!s.simple)for(let i=0;i<12;i++){
      const a=t*3.732*move+i*tau/12
      const p=polar(o,lift*(.523+.132*sin(i)),a)
      const q=polar(o,lift*(.527+.148*sin(i)),a+.178)
      s.trails.push([p,q,.012,i%2?ice:rice,.497*lift])
    }
  }
}
const brassPin=[.63,.291,.083]

// The shaft, the spokes and the gold edging all use the same rotating basis.
// As the hinge angle narrows the radius contracts without shortening the ribs.
function parasol(s,top,r,slant,tilt,spin,open,cloth,trim){
  const u=[cos(slant),sin(slant),0]
  const v=[-sin(slant)*sin(tilt),cos(slant)*sin(tilt),cos(tilt)]
  const w=[sin(slant)*cos(tilt),-cos(slant)*cos(tilt),sin(tilt)]
  const depth=sqrt(1.147-open*open)
  const p=(a,f,d=0)=>add(add(add(top,u,r*f*open*cos(a)),v,r*f*open*sin(a)),w,r*(d-f*depth))
  const n=s.far?10:s.simple?16:r>.46?32:24
  const butt=add(top,w,-r*1.024),tip=add(top,w,r*.118)
  s.line(butt,tip,.014,cedar)
  s.line(butt,add(butt,w,r*.274),.021,ink)
  for(let i=0;i<n;i++){
    const a=spin+tau*i/n,b=spin+tau*(i+1)/n
    const mark=(lo,hi,color)=>s.quad(p(a,lo),p(a,hi),p(b,hi),p(b,lo),color)
    const tint=scale(cloth,.829+.095*sin(a)+.117*(i%2))
    s.tri(top,p(a,.741),p(b,.741),tint)
    if(s.far){mark(.741,1,trim);continue}
    mark(.741,.885,trim)
    mark(.885,1,tint)
    s.line(p(a,0,.006),p(a,1.012,.006),.0036,copper)
    if(s.simple)continue
    for(const f of [.741,.885,.997])s.line(p(a,f,.008),p(b,f,.008),.0043,gold)
    s.line(p(a,.523),add(top,w,-r*.446),.0043,cedar)
    const start=i%2?.217:.297
    s.tri(p(a,start,.01),p(b,start,.01),p((a+b)*.5,.696,.011),scale(trim,.727))
    if(i%4===1){
      const o=p(a,.811,.023)
      star(s,o,.073*r,ivory,1,a,.556,5,[u,v])
      star(s,add(o,w,.009),.036*r,red,1,a,.675,5,[u,v])
    }
  }
  star(s,add(top,w,.009),r*.165*open,ink,1,spin,.789,8,[u,v])
  s.line(top,tip,.024,gold)
  s.lights.push([tip,r*.484,rice,.32+s.pulse*.277])
}
function parasolStand(s){
  const n=s.simple?12:24
  const rows=[[.852,-.054,ink],[.928,.123,gold],[.899,.158,jade],[1,.581,ink],[1,.638,copper],[1.012,.696]]
  const at=(i,j)=>[.824*rows[j][0]*cos(tau*i/n),.451*rows[j][0]*sin(tau*i/n),rows[j][1]]
  for(let i=0;i<n;i++){
    for(let j=0;j<rows.length-1;j++){
      const k=.72-.235*sin(tau*i/n)+(i%2)*.05
      s.quad(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),scale(rows[j][2],k))
    }
    s.tri(at(i,5),at(i+1,5),[0,0,.696],cedar)
    if(s.simple||i<n/2)continue
    const a=blend(at(i,2),at(i,3),.48),b=blend(at(i+1,2),at(i+1,3),.48)
    const mid=offset(blend(a,b,.5),0,-.008,0)
    s.tri(offset(a,0,-.006,0),up(mid,.136),up(mid,-.136),copper)
    s.tri(offset(b,0,-.006,0),up(mid,.136),up(mid,-.136),gold)
  }
  // Lacquered bamboo stands hold groups of furled umbrellas.
  for(const e of [-1,1]){
    const x=.639*e
    lathe(s,x,.068,[[.123,.696,ink],[.147,.908,gold],[.144,.944]],8,ink)
    for(let j=-1;j<=1;j++){
      const a=[x+j*.059,.074,.917],b=offset(a,j*.059,0,.479+.074*j*e)
      wood(s,a,b,.022,.049,j>0?red:j<0?jade:indigo)
      s.line(b,offset(b,.032*j,0,.153),.012,copper)
      s.line(blend(a,b,.617),blend(a,b,.678),.039,gold)
    }
  }
  stem(s,0,.294,1.871,.043)
  wood(s,[-.536,.108,1.181],[.536,.108,1.181],.021,.021,cedar)
  for(const e of [-1,1]){
    wood(s,[0,.264,.793],[e*.458,.114,1.168],.022,.017,cedar)
    s.line([e*.45,.11,1.181],[e*.45,-.197,1.181],.016,copper)
  }
  const side=s.seed%2?1:-1
  stem(s,.732*side,.154,2.104,.024)
  s.line([.575*side,.133,2.074],[.855*side,.133,2.074],.019,ink)
  const bulb=[side*.725+.031*sin(s.wind),-.082,1.841]
  s.line([side*.728,.133,2.074],bulb,.011,copper)
  lantern(s,bulb,.109,rice,s.pulse)
  parasolShow(s)
}
function parasolShow(s){
  for(let j=0;j<3;j++){
    const e=[0,1,-1][j],t=s.age-j*.238
    const lift=gate(t,.146,1.354,3.27,4.421)
    const open=1-.708*gate(t,0,.267,.33,.97)-.339*gate(t,3.662,4.037,4.069,4.48)
    const phase=s.wind*.687+j*1.399
    const dx=.419*sin(t*2.018*s.move)*s.sign
    const base=[e*.448,e?-.319:-.054,e?1.165:1.827]
    const flight=[e*1.032+dx,-.122+.144*sin(phase),e?2.534+.219*sin(phase):3.122+.117*cos(phase)]
    if(s.indoor){flight[0]*=.72;flight[2]=e?1.79+.125*sin(phase):2.134+.053*cos(phase)}
      const o=blend(base,flight,lift)
    const turn=lift*s.move*.421
    const spin=j+.114*sin(phase)+s.sign*(s.calm?.371*lift:tau*ease(t,.427,4.255))
    const variant=(j+s.seed+1)%3
    const pigment=variant===0?red:variant===1?jade:indigo
    const trim=variant===0?ivory:variant===1?cyan:rose
    parasol(s,o,e?.361:.579,-e*.136+turn*cos(phase),.151+turn*(.875+sin(phase)),spin,open,pigment,trim)
    if(lift>0&&!s.simple){
      for(let i=0;i<9;i++){
        const f=frac(t*.754+i*.176)
        const p=offset(o,(.201+.398*f)*sin(i*17+phase),.111*sin(i),-.368-f*.673)
        const q=offset(p,.046*sin(5*f+i),0,-.064)
        s.trails.push([p,q,.012,i%2?rice:rose,lift*sin(f*PI)*.633])
      }
    }
  }
}

function candyAwning(s){
  const n=s.far?2:s.simple?4:8
  for(let j=0;j<8;j++){
    const x=(j-4)*.219,col=(j+s.seed)%2?melon:paper
    const p=(u,v)=>[x+u*.219,.445-.911*v,1.948+.213*sin(PI*v)+.021*sin(PI*u)]
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n
      s.quad(p(0,a),p(1,a),p(1,b),p(0,b),scale(col,.648+.467*a))
      if(!s.simple)s.line(p(0,a),p(0,b),.007,ivory)
      const hem=u=>up(p(u,1),-.082-.089*sin(PI*u)+.011*sin(s.wind+j))
      s.quad(p(a,1),p(b,1),hem(b),hem(a),scale(col,.826))
      if(!s.far)s.line(hem(a),hem(b),.006,gold)
    }
  }
}
function lollipop(s,o,r,spin,color){
  const n=s.simple?12:24
  const front=offset(o,0,-r*.247,0),back=offset(o,0,r*.247,0)
  for(let i=0;i<n;i++){
    const p=(p,j)=>polar(p,r,j*tau/n)
    s.tri(front,p(front,i),p(front,i+1),color)
    s.tri(back,p(back,i),p(back,i+1),color)
    s.quad(p(front,i),p(front,i+1),p(back,i+1),p(back,i),scale(color,.675+.234*sin(tau*i/n)))
    s.line(p(front,i),p(front,i+1),r*.044,gold)
  }
  const m=2*n,at=j=>polar(front,r*(j+.6)/m*.852,spin+tau*j/m*2.31,-.004)
  for(let j=0;j<m;j++)s.line(at(j),at(j+1),.103*r,ivory)
}
// Twelve flutes of spun sugar, capped with a painted smile. The same mould
// fits the cotton candy sticks and the big cloud rising out of the ridge.
function sugarCloud(s,o,r,color,face){
  const n=s.simple?14:face?30:18,m=s.simple?5:face?9:6
  let last
  for(let i=0;i<=m;i++){
    const a=PI*i/m,t=sin(a),row=[]
    for(let j=0;j<n;j++){
      const b=tau*j/n,f=r*t*(.945+.097*cos(6*b+.684*cos(2*a))+.051*sin(5*a))
      row.push(offset(o,f*cos(b),-.786*r*cos(a),f*sin(b)))
    }
    if(last)for(let j=0;j<n;j++){
      const k=(j+1)%n
      const shade=.763+.143*cos(a)+.244*t*sin(tau*j/n)-.074*cos(6*tau*j/n)
      s.quad(last[j],last[k],row[k],row[j],scale(color,shade))
    }
    last=row
  }
  if(!face)return
  const p=(x,z,d=-.786)=>offset(o,x*r,d*r,z*r)
  for(const e of [-1,1]){
    const eye=p(.319*e,.08)
    s.line(eye,p(.319*e,.197),r*.053,ink)
    s.line(p(e*.448,-.091,-.736),p(e*.591,-.082,-.691),r*.054,red)
    if(!s.simple)star(s,p(.61*e,.467,-.57),r*.146,ivory,1,.22,.253)
  }
  for(let i=0;i<6;i++){
    const mouth=j=>p(.147*cos(PI*j/6),-.048-.104*sin(PI*j/6),-.819)
    s.line(mouth(i),mouth(i+1),r*.027,ink)
  }
  s.lights.push([up(o,.416*r),r*1.31,color,.225])
}
function sweet(s,o,r,a,color){
  const w=[cos(a),0,sin(a)],u=[-sin(a),0,cos(a)]
  const p=(x,y,z)=>add(add(offset(o,0,y*r,0),w,r*x),u,r*z)
  pearl(s,o,[r,r*.689,r*.811],color,s.simple?4:6,[w,[0,1,0],u],s.simple?2:3)
  for(const e of [-1,1]){
    const waist=p(e*.756,0,0),tip=p(e*1.658,-.314,.083)
    s.tri(waist,p(1.728*e,.025,-.661),tip,paper)
    s.tri(waist,p(1.728*e,.025,.661),tip,color)
  }
  s.line(p(-.323,-.691,.34),p(.135,-.704,.422),r*.079,ivory)
}
function candyRain(s){
  const t=s.age,f=gate(t,.063,1.403,2.007,2.517)
  const size=1-gate(t,2.085,2.462,3.613,4.792)
  const o=[.119*f*sin(t*3.632)*s.sign,-.045,2.239+.628*f+.021*sin(s.wind)]
  const r=size*(.199+f*(.315+.027*sin(16*t*s.move)))
  if(s.far&&r>.003)star(s,o,r,rose,1,.129,.799,7)
  else if(r>.003)sugarCloud(s,o,r,rose,true)
  if(t<1.654||t>4.885)return
  for(let j=0;j<(s.simple?10:26);j++){
    const h=s.seed+s.serial*9+j*11
    const u=(t-1.654-.767*noise(h))/(1.689+.739*noise(h+3))
    if(u<=0||u>=1)continue
    const v=gate(u,0,.155,.781,1)
    const x=(j%2?1:-1)*(.318+1.219*noise(h+4))*sin(u*PI*.724)
    const z=2.819+(.277+.479*noise(h+2))*sin(PI*u)-1.988*u*u
    const p=[x,-.224-.344*sin(PI*u)+.141*sin(j+u*3.514),z]
    const c=wheelColors[(j+s.seed+s.serial)%8]
    if(s.far)star(s,p,.084*v,c,1,j,.648)
    else sweet(s,p,(.048+.037*noise(h+1))*v,s.sign*tau*u*s.move+j,c)
    s.lights.push([p,.176,c,.476*v])
    if(!s.simple){
      const q=offset(p,-.076*x,0,.147*u)
      s.trails.push([p,q,.014,ivory,.481*v])
    }
  }
}
function candyStall(s){
  bench(s,cherry)
  noren(s,[0,-.354,.656],1.461,.416,[cherry,red,cherry,melon],4,true)
  for(const e of [-1,1]){
    stem(s,e*.72,.257,2.061)
    stem(s,e*.72,-.252,2.021,.022)
    wood(s,[e*.72,-.251,1.976],[e*.72,.254,2.051],.034,.034,ink)
    const o=[e*.582+.019*sin(s.wind+e),-.207,1.641]
    s.line([e*.582,-.207,2.024],o,.007,gold)
    lantern(s,o,.098,e>0?orange:melon,s.pulse)
  }
  candyAwning(s)
  box(s,0,.151,.719,.578,.077,.101,cherry)
  for(let j=-2;j<=2;j++){
    const x=.236*j,h=j===0?1.457:abs(j)===1?1.241:1.089
    const o=[x+.024*sin(s.wind+j),.124,h]
    s.line([x,.149,.798],o,.013,paper)
    if(j===0)sugarCloud(s,o,.192,rose,true)
    else if(abs(j)===1)lollipop(s,o,.147,s.wind*.316+j+s.pulse*s.age*s.move,j>0?cyan:melon)
    else sugarCloud(s,o,.122,j>0?lilac:ice,false)
  }
  for(const e of [-1,1]){
    const x=e*.468
    box(s,x,-.159,.718,.174,.097,.068,copper)
    for(let j=-1;j<=1;j++){
      const b=[x+.094*j,-.159,.784],tip=offset(b,.049*j,0,.236+.047*cos(j*PI))
      s.line(b,tip,.007,paper)
      for(let i=0;i<3;i++){
        const p=blend(b,tip,.224+.281*i),r=.045-i*.003
        pearl(s,p,[r,r,r],(j*s.seed+i+e)%4?red:gold,s.simple?4:7,null,s.simple?2:4)
        if(!s.simple)s.line(offset(p,-.017,-.036,.018),offset(p,.007,-.038,.015),.005,ivory)
      }
    }
  }
  lathe(s,0,-.171,[[.131,.718,ink],[.203,.807,gold],[.203,.829]],12,paper)
  for(let i=0;i<6;i++){
    const a=i*tau/6,r=i>3?.125:.089
    sweet(s,[r*cos(a),-.172+r*sin(a),.863+i*.016],.047,i*.678,wheelColors[(s.seed+i)%8])
  }
  candyRain(s)
}
function farCandy(s){
  candyAwning(s)
  for(let j=-1;j<=1;j++){
    const o=[j*.376,0,1.382-.226*abs(j)]
    s.line([j*.376,0,.71],o,.021,paper)
    star(s,o,.221,j===0?rose:j>0?ice:melon,1,s.wind*.428,.761,7)
  }
  candyRain(s)
}

function spokeWheel(s,o,r,roll,thread=false){
  const n=s.simple?10:20
  for(let i=0;i<n;i++){
    const p=(j,f,d=0)=>polar(o,r*f,roll+tau*j/n,r*d)
    const a=p(i,1),b=p(i+1,1)
    s.quad(a,b,p(i+1,.816),p(i,.816),thread?gold:cedar)
    s.quad(a,b,p(i+1,1,.243),p(i,1,.243),i%2?copper:cedar)
    s.line(a,b,r*.043,thread?copper:ink)
    if(i%2===0)s.line(o,p(i,.826),r*.057,thread?ink:copper)
    if(thread){
      s.tri(offset(o,0,.023,0),p(i,.923,.174),p(i+1,.923,.174),paper)
      if(!s.simple)s.line(p(i,.633,.021),p(i+1,.633,.021),.004,copper)
    }
  }
  if(!s.simple)pearl(s,o,[r*.192,r*.166,r*.192],gold,7,null,4)
  else star(s,offset(o,0,-.007,0),.205*r,gold,1,roll,.83,4)
  if(thread){
    const b=polar(o,.544*r,roll)
    s.line(o,b,.013,red)
    s.line(b,offset(b,0,-.076,0),.022,ink)
  }
}
function kiteCart(s){
  for(const e of [-1,1]){
    const x=e*.493
    for(const d of [-1,1])spokeWheel(s,[x,d*.344,.247],.284,.44*e)
    s.line([x,-.381,.247],[x,.371,.247],.017,ink)
    for(const d of [-1,1])wood(s,[x,d*.281,.246],[x,d*.281,.572],.032,.048,cedar)
    box(s,e*.746,.152,.717,.022,.022,.481,cedar)
    const o=[e*.749+.021*sin(s.wind+e),-.086,.978]
    s.line([e*.746,.149,1.173],o,.016,copper)
    lantern(s,o,.105,e===1?orange:rice,s.pulse)
  }
  box(s,0,0,.497,.768,.293,.178,indigo)
  box(s,0,0,.654,.824,.319,.067,copper)
  noren(s,[0,-.327,.65],.619,.283,[red,cherry],3,true)
  wood(s,[0,.189,.718],[0,.189,1.971],.038,.018,cedar)
  for(const e of [-1,1]){
    wood(s,[.149*e,.187,.718],[.498*e,.189,1.406],.026,.016,copper)
    s.line([.489*e,.189,1.387],[.489*e,-.046,1.387],.014,gold)
  }
  kiteShow(s)
}
function kiteShow(s){
  for(let j=0;j<3;j++){
    const e=[0,-1,1][j],t=s.age-.251*j
    const air=gate(t,.034,1.553,3.017,4.451)
    const phase=s.wind*1.493+j*1.965
    const reel=[e*.415,-.22,e?.851:.911]
    const spin=phase*.11+s.sign*air*tau*(s.calm?.81:3.2)
    if(s.far)star(s,reel,.132,paper,1,spin,.736,5)
    else spokeWheel(s,reel,e?.128:.176,spin,true)
    const base=[e*.467,e?-.081:.091,e?1.381:1.899]
    const tx=e*1.172+s.sign*(.185+.248*cos(phase))*s.move
    const o=blend(base,[tx,-.142+.171*sin(phase),e?2.653+.179*cos(phase):3.201+.112*cos(phase)],air)
    const roll=e*.195+.067*sin(phase)+air*.393*s.move*cos(phase*.741)
    drawKite(s,j,o,[.476,.351,.349][j],roll,air)
    const n=s.far?2:s.simple?5:14
    let a=reel
    for(let i=1;i<=n;i++){
      const u=i/n,arc=air*sin(PI*u)
      const b=offset(blend(reel,o,u),arc*.243*sin(phase+.7*u),-.187*arc+.053*u,-.128*arc)
      s.line(a,b,.0047,paper)
      if(!s.simple&&i%3===1&&air>0)s.lights.push([b,.071,ice,.456*air])
      a=b
    }
  }
}

// Keep the flight clocks and positions identical when crossing a LOD boundary.
function distant(s,kind){
  if(kind==='kite'){
    for(const e of [-1,1])star(s,[e*.487,-.32,.252],.267,cedar,1,0,.942,6)
    box(s,0,0,.49,.782,.316,.213,indigo)
    kiteShow(s)
  }else if(kind==='wagasa'){
    box(s,0,0,-.061,.728,.372,.738,jade)
    s.line([0,.206,.675],[0,.206,1.878],.045,cedar)
    parasolShow(s)
  }else{
    for(const e of [-1,1])s.line([e*.709,.211,-.054],[e*.709,.211,kind==='candy'?2:2.198],.039,cedar)
    box(s,0,0,.355,.728,.318,.351,kind==='candy'?melon:jade)
    if(kind==='pinwheel'){
      box(s,0,.167,2.161,.866,.088,.105,indigo)
      windShow(s)
    }else farCandy(s)
  }
  s.lights.push([[0,.12,1.525],.79,rice,.197+.335*s.pulse])
}
const workshops={pinwheel:windWall,wagasa:parasolStand,candy:candyStall,kite:kiteCart}
export function drawStall(g,spot,clock){
  const s=context(g,spot,clock),work=workshops[spot.kind]
  if(!work)return
  if(s.far)distant(s,spot.kind)
  else work(s)
  g.flush(0)
  if(!s.far&&!s.mirror)s.shadow([0,0,-.015],1.06,.569,.58)
  g.flush(1)
  for(const a of s.lights)s.halo(...a)
  for(const a of s.trails)s.line(...a)
  g.flush(2)
}
