// Portraits and hair ornaments use the head frame, including during a bow.
// Mouth depth and the transverse flute share the same 13 cm reference.
import {add,blend,mix,PI} from '../sim.js'
import {scale,at,Z} from './choreo.js'

const {sin,cos,max,abs,sqrt}=Math,tau=2*PI,sides=[-1,1]
const ink=[.014,.007,.021],black=[.006,.003,.009],white=[1.618,1.547,1.478]
const plum=[.443,.035,.059],peach=[1.262,.233,.227],honey=[.837,.332,.041]

// The eye corners, jaw and smile are grouped as a profile rather than
// randomised per feature. The lip always stays accessible to a flute.
const faces=[
  {chin:.82,cheek:1.017,space:.054,wide:1,high:1.23,tilt:-.003,brow:.008,mouth:.018,iris:[.561,.219,.083]},
  {chin:1.15,cheek:1.04,space:.051,wide:.98,high:.87,tilt:.008,brow:.012,mouth:.026,iris:[.028,.279,.26]},
  {chin:.77,cheek:.978,space:.049,wide:.94,high:1.15,tilt:.004,brow:.006,mouth:.019,iris:[.266,.092,.498]},
  {chin:1.18,cheek:1.006,space:.057,wide:1.12,high:.79,tilt:.003,brow:.004,mouth:.028,iris:[.618,.246,.039]},
  {chin:.91,cheek:1.032,space:.053,wide:1.13,high:1.13,tilt:-.005,brow:.01,mouth:.023,iris:[.037,.294,.531]},
  {chin:.862,cheek:.968,space:.051,wide:.963,high:1,tilt:.009,brow:.007,mouth:.021,iris:[.517,.081,.113]}
]

function eyes(g,p,d,k,H){
  const f=faces[d.face],silk=d.silk
  const blink=max(0,1-abs(((p.t+p.index*.449+d.face*.195)%3.58)-3.422)/.099)
  const smile=p.answer*(.76+.24*cos(p.t*4.3+d.face*.57))
  const wink=p.combo>.63&&d.face%2===0&&p.role!=='flute'
  const squint=smile>.868&&p.role!=='flute'
  const brow=scale(d.locks,.419),blush=blend(d.skin,peach,.573)
  for(const s of sides){
    const eye=(u,v,h=0)=>{
      const x=f.space+u*f.wide
      // Interpolate the same two cheek rings as the shell. The ink needs
      // only a fraction of a millimetre between layers, even in profile.
      const z=v-.016,t=z<-.029?(z+.029)/.04:(z+.029)/.07
      const w=t<0?(.13+.014*t)*f.cheek:mix(.13*f.cheek,.135,t)
      const y=t<0?.005-.007*t:.005-.005*t
      const r=(.128+(t<0?.012:.003)*t)*sqrt(max(.22,1-(x/w)**2))
      return H(s*x,y+r+.001+.174*h,z)
    }
    if(k<2){
      g.paint(eye(0,.011),eye(0,-.019),.012,ink)
      g.paint(H(0,.134,-.073),H(.019*s,.134,-.065+.009*smile),.0037,plum)
      if(k)g.paint(eye(-.004,.009,.02),eye(-.004,.002,.02),.004,white)
      continue
    }
    const browAt=(x,z)=>eye(x,z+.005*smile+.004*(wink?s*p.side:0),.001)
    const a=browAt(-.023,.034-f.tilt*.45),b=browAt(.006,.035+f.brow)
    const c=browAt(.03,.032+f.tilt*.64)
    g.paint(a,b,d.face%2?.0042:.0027,brow)
    g.paint(b,c,.0026,brow)
    if(k===3)g.tri(a,browAt(.004,.033+f.brow),browAt(-.016,.029-f.tilt*.4),brow)
    const outer=eye(.027,f.tilt,.004)
    if(blink>.65||(wink?s===p.side:squint)){
      const arch=eye(.002,.008,.007)
      g.paint(eye(-.021,-.006,.004),arch,.0041,ink)
      g.paint(arch,eye(.027,-.005,.004),.0046,ink)
      if(k===3)g.paint(eye(.021,-.002,.005),eye(.032,.002,.003),.0022,ink)
    }else{
      const high=.017*f.high-.014*blink-.004*smile,low=-.016*f.high
      const inner=eye(-.025,-.001,.004),upper=eye(.001,high,.005)
      const lower=eye(.001,low,.005)
      g.quad(inner,upper,outer,lower,white)
      const glance=p.answer*.004*p.side*s
      const I=(u,v,w=.011)=>eye(u+glance,v,w)
      const r=.0132*sqrt(f.high)
      // A pair of curved panels keeps the far iris on the cheek when
      // viewed down a street. Camera-facing strips can float in profile.
      const iris=(radius,top,bottom,hue,depth)=>{
        for(const v of sides)g.quad(I(0,top,depth),I(v*radius,top-.003,depth),
          I(v*radius,bottom+.004,depth),I(0,bottom,depth),hue)
      }
      iris(r,high,low,ink,.011)
      iris(r*.829,-.002,low+.001,f.iris,.015)
      iris(r*.55,.006,-.008,black,.018)
      g.paint(inner,eye(.001,high,.014),.0033,ink)
      g.paint(eye(.001,high,.014),eye(.028,f.tilt+.004,.008),.0042,black)
      g.paint(I(-.005,high*.73,.021),I(-.005,high*.29,.021),.0044,white)
      if(k===3){
        g.tri(eye(.012,high*.72,.014),eye(.035,f.tilt+.012,.007),outer,ink)
        if(silk)g.paint(eye(.021,f.tilt+.008,.009),eye(.027,f.tilt+.016,.008),.002,ink)
        g.paint(I(.007,low*.48,.021),I(.007,low*.734,.021),.00268,d.pearl)
        g.paint(eye(-.01,low-.001,.008),eye(.012,low-.001,.008),.00165,brow)
        g.paint(eye(.012,low-.001,.008),outer,.00178,brow)
      }
    }
    g.paint(eye(.004,-.029),eye(.028,-.026),.005,blush)
    if(k===3){
      if(d.id==='ruby'||d.id==='ivory'){
        for(const v of [0,1]){
          const h=-.026-.01*v
          g.tri(eye(.004,h,.007),eye(.034,h+.008,.006),eye(.022,h-.005,.007),d.lacquer)
        }
      }else if(d.face===0||d.face===3){
        for(const [x,z] of [[.008,-.03],[.022,-.027],[.016,-.035]])
          g.paint(eye(x,z,.006),eye(x,z-.004,.006),.0023,honey)
      }else if(d.face===4||d.id==='moth'){
        const A=(x,z)=>eye(.022+x,-.03+z,.006)
        g.quad(A(-.006,0),A(0,.009),A(.006,0),A(0,-.009),d.accent)
      }else for(const j of [0,1,2]){
        const x=.011+.008*j
        g.paint(eye(x,-.025,.006),eye(x-.005,-.034,.005),.0017,silk?peach:d.lacquer)
      }
    }
    const lip=p.role==='flute'?.009:f.mouth+.005*smile
    const curve=.005+.01*smile+.003*(d.face%2)
    const corner=H(s*lip,.129,-.072+curve)
    const mouth=H(s*.51*lip,.129,-.072+curve*.111)
    g.paint(H(0,.13,-.072),mouth,.00276,plum)
    g.paint(mouth,corner,.00256,plum)
    if(silk)g.paint(H(0,.129,-.077),H(s*.011,.129,-.075+.005*smile),.0021,peach)
    if(p.role!=='flute'&&smile>.28){
      const low=H(0,.128,-.072-.019*(smile-.28))
      g.quad(H(0,.13,-.072),mouth,corner,low,plum)
      g.tri(low,H(0,.13,-.072-.008*(smile-.28)),H(.009*s,.13,-.074),peach)
    }
  }
  if(k>1){
    const tip=H(0,.145,-.044)
    g.tri(H(-.008,.129,-.046),tip,H(.008,.129,-.046),scale(d.skin,.67))
    g.tri(H(-.007,.131,-.045),tip,H(0,.136,-.024),scale(d.skin,1.05))
    g.tri(H(.007,.131,-.045),tip,H(0,.136,-.024),scale(d.skin,.91))
  }
}

function face(g,p,d,k,H,row,n){
  const f=faces[d.face],h=p.head
  const skin=d.skin
  const front=k>=2?[
    row(-.141,.033*f.chin,.048,.048),row(-.124,.07*f.chin,.083,.028),
    row(-.098,.095*mix(f.chin,f.cheek,.42),.106,.016),row(-.069,.116*f.cheek,.116,.012),
    row(-.029,.13*f.cheek,.128,.005),row(.041,.135,.131),row(.092,.124,.116),
    row(.116,.094,.079)
  ]:[row(-.139,.055*f.chin,.077,.035),row(-.036,.135*f.cheek,.132),row(.084,.124,.124)]
  g.shell(front,skin,n)
  if(k===3)for(const s of sides){
    g.ellipsoid(H(s*.123,0,-.043),scale(h.x,.018),scale(h.y,.024),scale(h.z,.036),skin,6,3)
    if(d.silk||d.style===4){
      g.gem(H(s*.132,.011,-.079),.012,d.gold)
      g.paint(H(s*.132,.011,-.079),H(s*.139,.01,-.106),.003,honey)
      g.gem(H(s*.139,.01,-.108),.011,d.accent)
    }
  }
  eyes(g,p,d,k,H)
}

// Bobs, high knot, double buns, short sweep, long ponytail and braids.
// The wind only moves the hanging portions, leaving the hairpin attached.
function coiffure(g,p,d,k,H,n){
  const {style,locks}=d,h=p.head
  const bright=scale(locks,1.68),dark=scale(locks,.56)
  const bob=style===0,short=style===3
  const back=bob?-.145:short?-.068:style===5?-.119:-.092
  const high=[.169,.19,.182,.18,.19,.171][style]
  const hairZ=a=>cos(a)>.61?.063:cos(a)>.28?-.011:back
  const cap=(a,r,z)=>H(r*sin(a),r*cos(a)-.011,z)
  const part=[.007,.142,-.094,.236,-.189,.04][style]
  for(let j=0;j<n;j++){
    const a=tau*j/n,b=a+tau/n,m=(a+b)*.5
    const x=cap(a,.151,.098),y=cap(b,.151,.098)
    const lo=cap(a,bob?.165:.149,hairZ(a)),hi=cap(b,bob?.165:.149,hairZ(b))
    const u=cap(a,.116,high*.824),v=cap(b,.116,high*.824)
    const streak=scale(locks,.84+.263*sin(4.17*j+style))
    g.quad(lo,hi,y,x,streak)
    g.quad(x,y,v,u,j%2?locks:bright)
    g.tri(u,v,H(part*.114,-.035,high),bright)
    if(k&&cos(m)>.565){
      const cut=bob?.031:style===2?.052:.043+.018*sin(j*1.76+style)
      const tip=cap(m+part,.16,cut)
      if(bob)g.quad(x,y,cap(b-.035,.163,cut),cap(a,.163,cut-.001),streak)
      else g.tri(x,y,tip,j%2?locks:dark)
      if(k===3)g.tri(cap(a,.162,.073),tip,cap(a+.065,.164,.07),bright)
    }else if(k>=2&&cos(m)<.124){
      const point=cap(m,bob?.152:short?.172:.134,back-(short?.016:.033))
      g.tri(lo,hi,point,dark)
      if(k===3)g.paint(cap(a,.155,.039),cap(m,bob?.166:.153,back+.032),.002,bright)
    }
    if(short&&cos(m)<.746){
      const spike=cap(m+.219,.192,.106+.031*sin(j*4.52))
      g.tri(x,u,spike,bright)
      g.tri(y,u,spike,dark)
    }
  }
  if(!k)return
  if(style===1||style===2){
    const twin=style===2
    for(const s of twin?sides:[0]){
      const size=twin?.78:1
      const R=(z,w)=>[H(s*.132,-.105,z),scale(h.x,w*size),scale(h.y,w*size)]
      const knot=[R(.064,.04),R(.111,.079),R(.173,.098),R(.221,.074),R(.239,.031)]
      g.shell(k===1?[knot[0],knot[2],knot[4]]:knot,i=>i===0?d.accent:i>1?bright:locks,
        k===3?10:6)
      if(k===3){
        const x=s*.132
        g.paint(H(x-.105,-.141,.144),H(x+.127,-.114,.19),.0054,d.gold)
        g.gem(H(x+.126,-.112,.19),.014,d.pale)
        if(twin)g.paint(H(x-.069,-.133,.218),H(x+.061,-.141,.203),.008,d.accent)
      }
    }
  }else if(style===4||style===5){
    const twin=style===5
    const wind=.038*p.live*sin(3.72*p.t+p.index)
    for(const s of twin?sides:[0]){
      const at=(t,r)=>{
        const x=twin?s*(.144+.061*sin(PI*t)):wind*1.07*t
        const y=twin?-.04-.046*t:-.143-.153*t-.059*sin(t*PI)
        const z=twin?-.025-.236*t:.157-.367*t
        return [H(x+wind*t,y-.067*p.walk*t,z+.029*t*p.gait),scale(h.x,r),scale(h.y,r*.879)]
      }
      const m=twin?.053:.087
      const tail=[at(0,m*.61),at(.142,m*.89),at(.287,m),at(.766,m*.703),at(.94,m*.474),at(1,.007)]
      g.shell(k===1?[tail[0],tail[2],tail[5]]:tail,(j,i)=>j===0||j===3?d.accent:
        i%3===0?bright:locks,k===3?9:5)
      if(k===3){
        for(const v of sides){
          const a=at(.15,0)[0],b=at(.39,0)[0],c=at(.758,0)[0]
          g.paint(add(a,h.x,v*m*.84),add(b,h.x,v*m),.0032,bright)
          g.paint(add(b,h.x,v*m),add(c,h.x,v*m*.764),.0024,bright)
          if(twin)g.gem(add(c,h.x,v*m*.742),.012,d.gold)
        }
      }
    }
  }
  if(k>1)for(const s of sides){
    const end=bob?-.135:short?-.041:style===1?-.118:style===5?-.077:-.095
    const a=H(.098*s,.116,.062),tip=H(s*(short?.133:.118),.067,end)
    const side=H(s*.137,.088,.044)
    g.quad(a,side,tip,H(s*.116,.09,-.014),dark)
    g.tri(a,H(.131*s,.109,.034),tip,locks)
    if(bob){
      g.quad(a,H(.13*s,.109,.039),H(.127*s,.098,end+.013),H(.111*s,.097,end),locks)
      g.tri(H(.111*s,.097,end),a,H(.09*s,.107,.047),bright)
    }
    if((short||style===4)&&s===(short?1:-1)){
      g.tri(H(-s*.058,.153,.067),H(s*.051,.15,.065),H(s*.003,.142,.011),locks)
      g.tri(H(s*.044,.142,.072),H(s*.119,.123,.052),H(s*.115,.088,-.056),bright)
    }
    if(k===3){
      g.tri(H(.118*s,.105,.04),H(.132*s,.094,.031),tip,bright)
      g.paint(H(s*.146,.018,.053),H(s*.137,.036,-.061),.004,bright)
    }
  }
}

function hachimaki(g,p,d,k,H,row,n){
  const {shade,accent,pale}=d
  const scarf=d.silk||d.id==='hare'||d.id==='ivory'?shade:pale
  if(!k){
    g.shell([row(.061,.158,.164),row(.098,.157,.164)],scarf,6,false)
    return
  }
  const h=p.head
  const bands=[row(.058,.155,.162,-.008),row(.066,.159,.166,-.008),
    row(.096,.158,.165,-.008),row(.106,.147,.157,-.008)]
  g.shell(bands,j=>j===1?scarf:d.coat,n,false)
  if(k>=2){
    g.gem(H(0,.165,.083),.021,scarf===pale?shade:d.gold)
    if(k===3)for(const s of sides){
      g.paint(H(.029*s,.157,.081),H(.071*s,.142,.081),.0034,scarf===pale?d.lacquer:accent)
      g.gem(H(.081*s,.136,.081),.008,d.gold)
    }
    const knot=H(0,-.165,d.silk?.05:.089)
    g.gem(knot,.029,d.silk?accent:pale)
    for(const s of sides){
      const flutter=.062*p.live*sin(p.t*3.04+p.index+s)
      const end=H(.091*s+flutter,-.192-.077*p.walk,-.184+.03*s)
      const v=scale(h.x,s*.042)
      g.quad(knot,add(knot,h.x,.047*s),add(end,v),end,d.odd?d.coat:accent)
      g.paint(end,add(end,v),.008,pale)
      if(k===3)g.paint(knot,end,.0031,d.gold)
    }
  }
}

// Folded paper and enamel on the plaited band. Keep the main silhouette
// even on the reflection pass. The hinge follows the head while beads
// hang vertically and sway independently.
function ornament(g,p,d,k,H){
  const {id,gold,pearl,accent,pale,shade}=d
  const s=p.role==='flute'?-1:d.odd?1:-1
  const wind=p.live*(.113*sin(p.b*PI+.431*p.index)+.063*p.gait)
  const leader=p.index===0
  const size=leader?1:p.role==='fan'?1.08:p.index%3===1?.812:.917
  const A=(x,z,y=0)=>H(s*(.129+x*size),.087-.51*x*size+y,.084+z*size)
  const gem=(P,r,h,c)=>{
    const n=k===3?12:k===2?8:5
    for(let j=0;j<n;j++){
      const edge=i=>P(r*sin(i*tau/n),h*cos(i*tau/n))
      g.tri(P(0,0),edge(j),edge(j+1),c)
    }
  }
  if(id==='hare'){
    for(const v of sides){
      const fold=!leader&&v===s
      const up=size*(.159+.011*v*s)
      const L=(x,t,y=0)=>H(v*(.073+x+t*(.038+v*.112*wind)+(fold?.092:.018*s)*t*t),
        .077+.018*sin(t*PI)-.061*t*t+y,.113+t*up-(fold?.096*t*t*t:0))
      g.quad(L(-.021,0),L(.023,0),L(.036,.61),L(-.033,.61),pale)
      g.quad(L(-.033,.61),L(.036,.61),L(.017,.958),L(-.011,1),pale)
      if(k){
        g.quad(L(0,.093,.009),L(.022,.564,.01),L(0,.871,.009),L(-.018,.506,.01),accent)
        g.tri(L(-.033,.61),L(-.021,0),L(0,.61,-.023),pearl)
        g.tri(L(.036,.61),L(.023,0),L(0,.61,-.023),d.coat)
      }
      if(k>1){
        g.tri(L(.036,.61),L(.017,.958),L(0,.61,-.023),d.coat)
        g.tri(L(-.033,.61),L(-.011,1),L(0,.61,-.023),pearl)
        g.quad(L(-.011,1),L(.017,.958),L(.036,.61),L(-.033,.61),pearl)
        g.gem(L(0,.04,.014),.021,gold)
      }
    }
  }else if(id==='moth'){
    const flutter=.33*p.live*sin(p.b*PI*.5+.4)+.36*p.answer
    const P=(x,z,t=0)=>A(x*cos(flutter),z,t+x*(.38+sin(flutter)))
    for(const v of sides){
      const top=v>0,w=top?.113:.085,h=top?.117:-.074
      const T=(u,z,y)=>P(u*w,z*h,y)
      g.quad(T(0,0),T(.321,.827),T(1,1),T(.782,.156),top?pale:accent)
      if(k)g.quad(T(.14,.14,.005),T(.42,.705,.005),T(.84,.847,.005),T(.659,.228,.005),
        top?d.coat:shade)
      if(k>1){
        g.paint(T(.14,.14,.009),T(.67,.676,.009),.0027,gold)
        g.gem(T(.645,.62,.008),.014,top?accent:pale)
      }
    }
    g.paint(A(0,-.024,.006),A(.025,.061,.009),.006,gold)
  }else if(id==='crane'){
    for(let i=0;i<4;i++){
      const P=(u,v,y=0)=>A((.124-.031*i)*u-.022*v,(.035+.033*i)*u+.017*v,.021*u+y)
      g.tri(P(0,0),P(.57,1),P(1,0),pale)
      g.tri(P(0,0),P(.54,-.84),P(1,0),i%2?pearl:accent)
      if(k>1)g.paint(P(.03,0,.002),P(.89,0,.002),.0026,gold)
    }
    const neck=A(.002,.068,.041)
    g.paint(A(0,0,.012),neck,.013,pale)
    g.tri(neck,A(.003,.042,.034),A(-.051,.034,.058),gold)
    if(k)g.gem(neck,.018,d.coat)
  }else if(id==='peacock'){
    const count=leader?3:p.role==='fan'?4:2
    for(let i=0;i<count;i++){
      const a=i*1.157/(count-1)+.127+wind
      const P=(x,z,t=0)=>A(sin(a)*z+cos(a)*x,cos(a)*z-sin(a)*x,t+.021*z)
      const r=i===1?.155:.143
      g.paint(P(0,0),P(0,r-.028),.0045,gold)
      g.quad(P(0,r),P(.035,r-.044),P(0,r-.119),P(-.035,r-.044),accent)
      if(k)g.quad(P(0,r-.017,.006),P(.022,r-.044,.006),P(0,r-.091,.006),P(-.022,r-.044,.006),gold)
      if(k>=2)gem((x,z)=>P(x,r-.051+z,.011),.014,.022,shade)
      if(k===3)g.gem(P(.003,r-.049,.015),.009,pale)
    }
  }else if(id==='ruby'||id==='ivory'){
    const red=id==='ruby'
    for(const v of sides){
      const E=(x,z,y=0)=>H(v*((red?.134:.117)+x+.27*z),.042-.48*x+y,.124+z)
      gem(E,.059,.056,red?d.coat:pale)
      if(k)gem((x,z)=>E(x,z,.005),.045,.042,red?gold:d.belt)
      if(k>1)gem((x,z)=>E(x,z,.009),.028,.026,shade)
      if(k===3)g.gem(E(0,0,.022),.017,red?d.coat:gold)
    }
    for(const v of red&&leader?sides:[0]){
      const x=v*.063
      const foot=H(x,.128,.106),tip=H(1.46*x,.088,leader?(red?.188:.233):.174)
      if(k){
        g.rod(foot,tip,red?.03:.041,gold,.004,6)
        if(k===3)g.rod(blend(foot,tip,.29),blend(foot,tip,.419),red?.024:.034,pearl,red?.021:.028,7,false)
      }else g.paint(foot,tip,.022,gold)
    }
    if(k>=2)g.gem(H(0,.151,.105),.033,accent)
  }else if(id==='tide'){
    // The sun sinks between the two breaking waves.
    const central=leader||p.role==='drum'
    const m=leader?1:central?.758:.527
    const P=(x,z,y=0)=>central?H(x*m,.158-.408*m*abs(x)+y,m*z+.123):
      A(x*m,z*m+.026,y+.021)
    gem(P,.069,.069,gold)
    if(k)gem((x,z)=>P(x,z,.008),.053,.052,d.coat)
    for(const v of sides){
      const wave=(x,z,y=0)=>P(v*x,z,.017+y)
      g.quad(wave(0,-.035),wave(.11,.021),wave(.151,-.009),wave(.044,-.059),shade)
      g.tri(wave(.091,.008),wave(.137,.057),wave(.155,-.012),accent)
      if(k){
        g.paint(wave(.012,-.037,.008),wave(.106,.007,.008),.006,accent)
        g.paint(wave(.105,.007,.008),wave(.135,-.005,.008),.005,pale)
      }
      if(k===3)g.gem(wave(.143,.068),m*.011,pearl)
    }
  }else{
    for(let i=0;i<2;i++){
      const a=(leader?.31:d.odd?.068:.52)+i*.582+wind*.61
      const P=(x,z,y=0)=>A(cos(a)*x+sin(a)*z,cos(a)*z-sin(a)*x,y)
      const h=i===0?.167:.134
      g.quad(P(0,0),P(.028,h*.43),P(.01,h),P(-.026,h*.62),i?accent:pale)
      if(k)g.tri(P(0,0,.003),P(.028,h*.43,.003),P(.01,h,.003),i?d.coat:accent)
      if(k>1)g.paint(P(0,0,.008),P(.008,h*.91,.007),.003,gold)
      if(k===3)for(const v of [.28,.44,.6])
        g.paint(P(.004,v*h,.007),P(-.014,(v+.125)*h,.007),.0019,d.shade)
    }
    if(k)g.paint(A(0,0),A(.115,.013,.032),.004,gold)
  }
  if(k){
    const pivot=A(.012,.002,.021)
    g.gem(pivot,.021,gold)
    if(k>1){
      g.gem(A(.012,.002,.035),.015,accent)
      const count=k===3&&(id==='moth'||id==='crane')?3:1
      for(let i=0;i<count;i++){
        const start=A(.012+.016*i,.018*i,.027-.02*i)
        const end=add(start,[.021*s,.036*p.live*sin(4*p.t+p.index+i*.62),-.139+.011*i])
        g.paint(start,end,.003,gold)
        g.gem(end,.015,pale)
        if(k===3){
          g.paint(end,add(end,Z,-.039),.0065,accent)
          for(const t of [.441,.677])g.gem(blend(start,end,t),.009,i%2?pale:accent)
        }
      }
    }
  }
}

export function head(g,p,d,k){
  const h=p.head,H=(x,y,z)=>at(h,x,y,z),n=[6,8,10,18][k]
  const row=(z,x,y,v=0)=>[H(0,v,z),scale(h.x,x),scale(h.y,y)]
  face(g,p,d,k,H,row,n)
  coiffure(g,p,d,k,H,n)
  hachimaki(g,p,d,k,H,row,n)
  ornament(g,p,d,k,H)
}
