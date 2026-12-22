// Two original street costumes. The mask wings and embroidery are painted
// directly on a curved surface, with a smaller cut of the same outfit at 10 m.
import {PI,add,sub,unit,blend,mix} from '../sim.js'
import {at,axis,frame,scale,cross} from './choreo.js'
import {ribbon,blossom} from './costume.js'
const {sin,cos,abs}=Math
const ink=[.021,.011,.026],night=[.034,.026,.073],velvet=[.119,.024,.069]
const wax=[1.287,1.036,.802],milk=[1.426,1.263,1.14],white=[2.02,1.869,1.71]
const red=[1.112,.034,.049],wine=[.319,.014,.038],coral=[1.22,.151,.097]
const skin=[1.163,.673,.474],lip=[.726,.059,.085],blush=[1.23,.334,.277]
const gold=[1.764,.818,.145],yellow=[2.045,1.267,.344],bronze=[.647,.204,.054]
const ocean=[.028,.174,.291],jade=[.021,.497,.468],ice=[.421,1.16,1.086]
const plum=[.131,.039,.204],grape=[.405,.126,.474],pink=[1.29,.239,.449]
const row=(f,z,w,d,y=0)=>[at(f,0,y,z),scale(f.x,w),scale(f.y,d)]
const sides=[-1,1]
export function palette(p){
  const k=.5+.5*sin(p.seed*1.816),ruby=blend(red,[.937,.047,.223],k)
  if(p.magic)return {main:ruby,coat:night,shade:wine,edge:velvet,thread:gold,
    shine:blend([1.429,.136,.294],[1.307,.469,.034],k),
    inner:blend([.134,.026,.305],[.021,.306,.426],k),hair:ink}
  return {main:blend([.035,.897,.716],[.089,.568,.964],k),coat:jade,shade:ocean,
    edge:blend(pink,grape,k),thread:yellow,shine:blend(coral,pink,k),
    inner:blend(ice,[.476,.727,1.208],k),hair:plum}
}

function trousers(g,p,f,c){
  const h=frame(f.ankle,f.yaw)
  const sole=(z,w,d,y)=>row(h,z,w,d,y)
  const boot=p.magic?ink:c.shade
  const foot=g.full?[
    [sole(-.074,.054,.124,-.039),ink],[sole(-.051,.059,.128,-.041),bronze],
    [sole(-.044,.059,.129,-.042),boot],[sole(-.022,.058,.118,-.038),boot],
    [sole(.024,.042,.061,-.008),boot],[sole(.071,.046,.053,0),boot]
  ]:[[sole(-.074,.053,.122,-.039),ink],[sole(-.032,.064,.127,-.038),boot],[sole(.048,.043,.06,0),boot]]
  const n=g.full?10:6
  g.shell(foot.map(q=>q[0]),j=>foot[j][1],n)
  const leg=(u,w)=>{
    const q=u<.5?blend(f.ankle,f.knee,2*u):blend(f.knee,f.hip,2*u-1)
    return [q,scale(h.x,w),scale(h.y,w*.982)]
  }
  const cloth=p.magic?night:wax
  const lower=g.full?[
    [0,.042,boot],[.108,.053,boot],[.174,.056,bronze],[.192,.058,cloth],
    [.25,.063,cloth],[.381,.059,cloth],[.445,.061,cloth],[.506,.066,cloth],
    [.575,.079,cloth],[.866,.096,cloth],[1.064,.093,cloth]
  ]:[[0,.044,boot],[.166,.059,cloth],[.486,.064,cloth],[1.049,.104,cloth]]
  g.shell(lower.map(([u,w])=>leg(u,w)),(j,i)=>i%3?lower[j][2]:scale(lower[j][2],.856),n)
  if(!g.full)return
  if(p.magic){
    for(const v of [.047,.092,.122])g.shell([leg(v,.056),leg(v+.012,.057)],
      v===.092?velvet:bronze,8,false)
  }
  const clip=at(h,0,-.11,-.007)
  for(const s of sides){
    g.rod(at(h,s*.05,-.045,.001),clip,.008,p.magic?bronze:c.main,.007,5,false)
    if(!p.magic){
      const braid=(u,v)=>{
        const a=s*(u*PI*2.17+.23)
        const radius=.06+.006*sin(u*PI)
        const center=blend(f.ankle,f.knee,.124+u*.582+v)
        return add(center,axis(h.x,h.y,radius*sin(a),-radius*cos(a)))
      }
      ribbon(g,braid,-.012,.012,c.edge,12)
    }
  }
  g.gem(clip,.015,gold)
}

function cape(g,p,c){
  const w=p.waist
  const flutter=p.amp*(.514+.486*sin(p.t*2.19))
  const open=.142+.093*p.hat.transfer
  const drape=(u,v)=>{
    const a=(u-.5)*PI,bend=sin(a),back=cos(a)
    const corrugation=.017*sin(12*PI*u+.45*v)+.01*cos(18*PI*u)
    const lift=v*v*p.amp*sin(2.783*p.t-7*u+v*2)
    const x=(.184+open*v+.046*lift)*bend+.024*sin(v*PI*2+p.t)*p.amp*v
    const y=.011+.074*back+v*(.205*back-.053)+.038*lift+corrugation
    const z=.448-v*(.874+.121*back-.027*cos(8*PI*u))+.056*lift+.051*flutter*v
    return at(w,x,y,z)
  }
  const rows=g.full?[0,.102,.213,.337,.456,.602,.74,.87,.932,.953,.987,1]:[0,.337,.681,.929,1]
  const n=g.full?24:10
  let prev=rows.map(v=>drape(0,v))
  for(let i=1;i<=n;i++){
    const next=rows.map(v=>drape(i/n,v))
    for(let j=1;j<rows.length;j++){
      const v=rows[j]
      const tint=v===1||v===.953?gold:v>.953?wine:blend(c.shine,c.inner,v**.862)
      g.quad(prev[j-1],next[j-1],next[j],prev[j],scale(tint,i%2?.683:1))
    }
    prev=next
  }
  // Split coat tails overlap the trousers, with a gold facing beside each hip.
  for(const s of sides){
    const panel=(u,v)=>{
      const a=.342+v*.83+u*(PI-.342-v*.83)
      const edge=u*(1-u)*.19
      return at(w,s*(.149+.092*v)*sin(a),-(.12+.053*v)*cos(a),
        .078-v*(.291+.127*u+edge)+.039*v*sin(5.681*u+p.t*2.48)*p.amp)
    }
    const n=g.full?9:4
    ribbon(g,panel,0,.54,night,n)
    ribbon(g,panel,.54,.953,ink,n)
    ribbon(g,panel,.953,1,gold,n)
    if(g.full)ribbon(g,(u,v)=>panel(v,u),-.018,.026,c.main,8)
  }
  if(!g.full)return
  for(const side of [0,1]){
    ribbon(g,(v,u)=>drape(side+u,v),-.019,.013,c.main,12)
    ribbon(g,(v,u)=>drape(side+u,v),-.021,-.013,gold,12)
  }
  // Four-point gold-leaf stars across the lining and down both edges.
  for(let i=0;i<19;i++){
    const u=(.21+.38197*i)%1,v=.164+.733*((i*.732)%1)
    const pt=(x,z)=>add(drape(u+x,v+z),w.y,.005)
    g.quad(pt(0,-.028),pt(.008,0),pt(0,.028),pt(-.008,0),gold)
    g.quad(pt(-.021,0),pt(0,-.008),pt(.021,0),pt(0,.008),yellow)
  }
}

function skirt(g,p,c){
  const {waist:w,t,amp}=p
  const rows=g.full?[0,.159,.35,.55,.647,.703,.803,.892,.938,.956,.982,1]:[0,.361,.731,.892,.942,1]
  const n=g.full?32:14
  const knee=blend(p.feet[0].knee,p.feet[1].knee,.5)
  const bend=[knee[0]-w.p[0],knee[1]-w.p[1],0]
  const point=(u,v,layer=0)=>{
    const a=2*PI*u,b=sin(PI*v)
    const turn=amp*(.097*sin(t*2.19-1.36*v)+.216*w.x[1])*v*v
    const wave=.042*amp*sin(5*a+2.936*t)*v*v
    const pleat=.019*cos(12*a)*v
    const width=.141+.189*v+.042*b+pleat+.037*layer*v
    const depth=.11+.161*v+.045*b+pleat+.029*layer*v
    const z=.118-(.541-.143*layer)*v+wave+.034*v*sin(a*6)**2
    const q=at(w,width*sin(a+turn),-depth*cos(a+turn),z)
    // Keep the front panel outside both knees, even during the final bow.
    const follow=v*v*(1-.29*layer)
    q[1]+=w.z[1]*.439*follow
    return add(q,bend,follow*.649)
  }
  const tiers=g.full?[0,1]:[0]
  for(const k of tiers){
    let prev=rows.map(v=>point(0,v,k))
    for(let i=1;i<=n;i++){
      const next=rows.map(v=>point(i/n,v,k))
      for(let j=1;j<rows.length;j++){
        const v=rows[j]
        const hue=k?blend(c.main,c.inner,v):blend(c.shade,c.edge,v*v)
        const col=v===1||v===.956?yellow:v>.938?milk:v===.892?c.edge:hue
        g.quad(prev[j-1],next[j-1],next[j],prev[j],scale(col,i%3===0?.719:.967))
      }
      prev=next
    }
  }
  if(!g.full)return
  for(let i=0;i<9;i++){
    const u=i/9,d=axis(w.x,w.y,sin(2*PI*u),-cos(2*PI*u))
    const patch=(x,z)=>add(point(u+x*.579,.696+z*2.192,1),d,.011)
    blossom(g,patch,.034,i%2?milk:c.shine,i)
  }
}

function jacket(g,p,c){
  const w=p.waist,n=g.full?16:8
  const profile=[[-.027,.156,.111],[.051,.154,.101],[.111,.136,.091],[.163,.131,.09],
    [.229,.146,.102],[.324,.171,.119],[.374,.177,.113],[.428,.167,.097],[.476,.064,.065]]
  const fabric=p.magic?c.main:c.coat
  g.shell(profile.map(([z,x,y])=>row(w,z,x,y)),(j,i,n)=>{
    const a=sin(PI*2*(i+.5)/n)
    return j===0?c.coat:j===1?c.edge:j===2?c.thread:a<-.814?fabric:c.coat
  },n)
  g.rod(at(w,0,0,.431),at(p.head,0,.014,-.036),.055,skin,.052,g.full?9:6,false)
  const lapel=(s,u,v)=>{
    const x=s*(.118*(1-u)-.011*u+v)
    return at(w,x,-.136+.062*(x/.146)**2+.031*abs(u-.43),.441-.285*u)
  }
  for(const s of sides){
    ribbon(g,(u,v)=>lapel(s,u,v),-.025,.014,p.magic?ink:c.inner,g.full?10:5)
    ribbon(g,(u,v)=>lapel(s,u,v),.014,.023,gold,g.full?10:5)
  }
  const collar=at(w,0,-.119,.427)
  for(const s of sides){
    const tip=at(w,s*.065,-.121,.433)
    g.tri(collar,add(tip,w.z,.03),add(tip,w.z,-.027),c.shine)
    if(g.full){
      const knot=add(collar,w.y,-.012)
      const upper=add(tip,w.z,.034),lower=add(tip,w.z,-.026)
      g.tri(knot,upper,tip,c.main)
      g.tri(knot,tip,lower,c.edge)
      const ridge=(u,v)=>at(w,s*(.123+.033*sin(PI*u)+v),-.073+.159*u,.418+.062*sin(u*PI))
      ribbon(g,ridge,-.025,.03,p.magic?c.main:c.inner,8)
      ribbon(g,ridge,.03,.036,gold,8)
      g.gem(ridge(.138,0),.017,gold)
    }
  }
  g.gem(add(collar,w.y,-.025),.022,gold)
  const clasp=at(w,0,-.118,.128)
  g.gem(clasp,.036,gold)
  g.gem(add(clasp,w.y,-.024),.025,p.magic?c.inner:c.shine)
  if(!g.full)return
  for(let i=0;i<4;i++)g.gem(at(w,0,-.137,.213+.045*i),.01,gold)
  for(const s of sides){
    const edge=(u,v)=>{
      const a=.186+1.426*u
      return at(w,s*.151*sin(a),-.126*cos(a),.139+.016*u-.047*sin(PI*u)+v)
    }
    ribbon(g,edge,-.003,.003,yellow,10)
    for(let i=0;i<7;i++)g.gem(edge(i/7,0),.008,i%2?wax:gold)
  }
  if(!p.magic)for(const s of sides){
    const sash=(u,v)=>at(w,s*(.111+.099*u+v+.094*sin(3.88*u-p.t*2.717)*u*p.amp),
      .122+u*.177,.12-u*(.592+.069*s)+.084*sin(u*4+p.t)*u*p.amp)
    ribbon(g,sash,-.042,.042,u=>blend(c.shine,c.inner,u),13)
    ribbon(g,sash,.042,.048,gold,13)
  }
}

function arm(g,p,a,c){
  const {side:s,shoulder,elbow,wrist}=a,w=p.waist
  const upper=unit(sub(elbow,shoulder)),r=unit(cross(w.y,upper)),z=cross(upper,r)
  const base=p.magic?night:c.inner
  const bands=g.full?[
    [-.228,.038,base],[-.122,.064,base],[.021,.077,base],[.237,p.magic?.073:.089,c.main],
    [.342,.076,gold],[.381,.071,base],[.551,.062,base],[.786,.057,base],[1,.058,base]
  ]:[[-.113,.055,base],[.131,.078,c.main],[.348,.076,base],[1,.061,base]]
  g.shell(bands.map(([u,k])=>[blend(shoulder,elbow,u),scale(r,k),scale(z,k)]),j=>bands[j][2],g.full?9:6)
  const lower=unit(sub(wrist,elbow)),x=unit(cross(w.z,lower)),y=cross(lower,x)
  const cloth=p.magic?night:skin
  const cuff=g.full?[
    [-.082,.047,cloth],[.103,.058,cloth],[.321,.054,cloth],[.724,.045,c.main],
    [.774,.054,c.main],[.815,.054,gold],[.851,.053,p.magic?milk:c.shade],[.974,.046,skin]
  ]:[[0,.059,cloth],[.733,.045,c.main],[.932,.048,cloth]]
  g.shell(cuff.map(([u,k])=>[blend(elbow,wrist,u),scale(x,k),scale(y,k)]),j=>cuff[j][2],g.full?8:5)
  if(g.full){
    g.gem(add(blend(elbow,wrist,.786),w.x,.052*s),.014,gold)
    if(!p.magic)g.fringe(add(blend(shoulder,elbow,.362),w.x,.067*s),.133,c.shine,3*p.t+s)
  }
}

function hand(g,p,a,c){
  const {side:s,wrist,grip,dir}=a
  const color=p.magic?milk:skin
  if(!g.full){
    g.rod(wrist,grip,.032,color,.043,5)
    return
  }
  // Offset finger joints around the handle instead of drawing through it.
  const palm=unit(sub(grip,wrist))
  const axisU=unit(cross(palm,dir))
  const across=cross(axisU,palm)
  const section=(u,w,d)=>[blend(wrist,grip,u),scale(axisU,w),scale(across,d)]
  g.shell([section(-.176,.024,.031),section(.307,.028,.043),section(.795,.027,.044),
    section(1.051,.022,.031)],color,8)
  const open=a.open||0
  for(let i=0;i<4;i++){
    const gap=(1.5-i)*.017
    const root=add(add(grip,dir,gap),axisU,.019*s)
    const knuckle=add(add(root,palm,.025-.003*abs(i-1)),axisU,s*(.006-open*.006))
    const end=add(add(knuckle,axisU,-.033*s*(1-open)),palm,.042*open-.009)
    g.rod(root,knuckle,.01,color,.009,5,false)
    g.rod(knuckle,end,.009,color,.008,5)
  }
  const thumb=add(add(wrist,palm,.022),axisU,-.027*s)
  const tip=add(add(grip,dir,.026),axisU,-.013*s)
  g.rod(thumb,tip,.014,color,.011,6)
  if(p.magic)g.gem(add(blend(wrist,grip,.374),axisU,s*.026),.008,c.thread)
}

function coiffure(g,p,c){
  const h=p.head
  const rows=[[-.121,.031,.034,-.042],[-.101,.065,.069,-.026],[-.058,.094,.089,-.019],
    [.007,.113,.11,-.004],[.069,.11,.101,.006],[.116,.086,.074,.009],[.134,.041,.042,.007]]
  g.shell(rows.map(([z,w,d,y])=>row(h,z,w,d,y)),j=>j>=4?c.hair:skin,g.full?16:9)
  g.ellipsoid(at(h,0,.041,.037),scale(h.x,.127),scale(h.y,.111),scale(h.z,.119),c.hair,g.full?14:7,g.full?6:3)
  for(const s of sides){
    if(!p.magic){
      const bun=at(h,s*.097,.068,.119)
      g.ellipsoid(bun,scale(h.x,.081),scale(h.y,.077),scale(h.z,.083),plum,g.full?10:6,g.full?5:3)
      if(g.full){
        for(let i=0;i<7;i++){
          const a=PI*i/6
          g.gem(at(h,s*(.093+.061*cos(a)),.029,.122+.052*sin(a)),.014,i%2?c.inner:gold)
        }
        const pin=at(h,s*.147,.026,.148)
        g.rod(pin,at(h,s*.201,.063,.221),.004,gold,.005)
        g.gem(at(h,s*.201,.063,.221),.019,c.shine)
        const tail=(u,v)=>at(h,s*(.115+.068*u+.029*sin(p.t*3.591+5*u)*p.amp*u+v),
          .091+.149*u,.117-u*(.283+.127*s)+.021*sin(p.t*2.616+6*u))
        ribbon(g,tail,-.021,.021,c.edge,10)
        ribbon(g,tail,-.023,-.017,gold,10)
      }
    }
    if(!g.full)continue
    for(let i=0;i<4;i++){
      const x=.099+i*.006,u=i/3
      const lock=(v,z,w,y)=>[at(h,s*(x+v),y+.053*u,z),scale(h.x,w),scale(h.y,w*1.59)]
      const end=p.magic?-.042-.04*u:-.125-.137*u
      const wind=.024*p.amp*sin(3.28*p.t+s+u)
      g.shell([lock(-.021,.112,.029,-.021),lock(.005,.052,.027,-.029),
        lock(.018,-.016,.023,-.037),lock(.007+wind*.33,end*.729,.019,-.037),
        lock(.012+wind,end,.003,-.069)],i%2?c.hair:blend(c.hair,c.inner,.089),6)
    }
    const pendant=at(h,s*.121,-.046,-.023)
    g.gem(pendant,.014,gold)
    g.fringe(pendant,p.magic?.066:.132,p.magic?c.main:c.inner,p.t*3.44+s)
  }
}

function mask(g,p,c){
  const h=p.head
  const pt=(x,z,d=0)=>at(h,x,-.137+.057*(x/.14)**2+.021*(z/.124)**2-d,z)
  const eyeShade=p.magic?ink:plum
  for(const s of sides){
    const patch=(x,z,d=0)=>pt(s*x,z,d)
    const pane=(vertices,col,d=0)=>{
      const points=vertices.map(([x,z])=>patch(x,z,d))
      const center=vertices.reduce(([x,z],[u,v])=>[x+u/vertices.length,z+v/vertices.length],[0,0])
      const middle=patch(...center,d)
      points.forEach((q,i)=>g.tri(q,points[(i+1)%points.length],middle,col))
    }
    if(p.magic){
      pane([[0,.051],[.038,.069],[.089,.062],[.127,.083],[.113,.012],[.065,-.021],[.024,-.016],[0,-.042]],wax)
      pane([[.006,.042],[.066,.059],[.121,.079],[.104,.022],[.057,-.003],[.02,.002]],eyeShade,.007)
      if(g.full){
        pane([[.078,.056],[.121,.078],[.092,.043],[.073,.039]],c.main,.011)
        ribbon(g,(u,v)=>patch(.015+.102*u,.057+.016*sin(3*u)+v,.007),-.001,.004,gold,9)
        pane([[.061,-.004],[.078,-.017],[.069,-.042],[.054,-.021]],c.main,.006)
        g.gem(patch(.071,-.018,.012),.008,gold)
      }
    }else{
      // Four scalloped butterfly wings with a second, inset layer of enamel.
      const top=[[.009,.033],[.064,.079],[.16,.126],[.177,.096],
        [.165,.066],[.174,.041],[.133,.013],[.081,.007]]
      const bottom=[[.015,.021],[.115,.041],[.152,.001],[.123,-.021],
        [.126,-.042],[.092,-.064],[.058,-.028],[.024,-.023]]
      for(const [i,wing] of [top,bottom].entries()){
        pane(wing,plum)
        const inset=wing.map(([x,z])=>[mix(.057,x,.871),mix(.021,z,.827)])
        pane(inset,i?c.edge:c.main,.006)
        if(g.full){
          for(const j of [1,2,4,6]){
            const [x,z]=inset[j]
            g.paint(patch(.057,.021,.018),patch(x,z,.013),.0028,gold)
          }
          for(let j=2;j<=5;j++){
            const [x,z]=wing[j]
            g.gem(patch(x,z,.012),.0091,j%2?milk:c.thread)
          }
        }
      }
      pane([[.001,.048],[.066,.064],[.118,.035],[.103,.004],[.051,-.012],[.009,.003]],plum,.018)
      if(g.full){
        const stem=(u,v)=>patch(.014+u*(.014+.034*u)+v,.048+.082*u,.013)
        ribbon(g,stem,-.003,.003,gold,7)
        g.gem(stem(1,0),.009,c.shine)
      }
    }
    const eye=(u,v)=>patch(.017+.077*u,.013+.015*u+sin(u*PI)*v*p.blink,.027)
    ribbon(g,eye,-.012,.014,milk,g.full?10:5)
    const look=p.magic?-.079*p.hat.transfer:.053*sin(p.t*2.391)
    const iris=eye(.511+s*look,0)
    const lens=(dx,dy,d,w,color)=>{
      const q=(u,v)=>add(iris,axis(h.x,h.z,dx+w*cos(PI*u),(dy+w*sin(PI*u)*v)*p.blink))
      ribbon(g,(u,v)=>add(q(u,v),h.y,-d),-1,1,color,g.full?9:5)
    }
    lens(0,0,.009,.0127,p.magic?wine:jade)
    if(g.full){
      lens(0,0,.011,.0088,ink)
      lens(-.004,.004,.014,.0037,white)
      lens(.004,-.005,.014,.0018,ice)
      ribbon(g,eye,.012,.018,gold,10)
      if(p.blink<.7)ribbon(g,(u,v)=>add(eye(u,0),h.z,v),-.002,.002,gold,8)
      const rouge=(u,v)=>at(h,s*(.032+.039*u),-.107+.025*u,-.039+v*sin(PI*u))
      ribbon(g,rouge,-.006,.006,blush,6)
    }
  }
  g.gem(pt(0,.048,.022),.018,gold)
  if(g.full)g.gem(pt(0,.048,.033),.012,c.shine)
  const nose=at(h,0,-.128,-.035)
  g.tri(at(h,-.015,-.106,-.039),nose,at(h,0,-.107,-.019),wax)
  g.tri(at(h,.015,-.106,-.039),nose,at(h,0,-.107,-.019),skin)
  const breath=p.breath||0
  const lipPoint=(u,v)=>at(h,(u-.5)*(.059-.032*breath),-.112-.01*breath,
    -.059-.009*(1-breath)*sin(PI*u)+v*sin(PI*u))
  ribbon(g,lipPoint,-.006-.006*breath,.006+.006*breath,lip,8)
  if(breath>.5)ribbon(g,(u,v)=>add(lipPoint(u,v),h.y,-.002),-.005,.005,ink,8)
}
export function dress(g,p,c){
  for(const f of p.feet)trousers(g,p,f,c)
  if(p.magic)cape(g,p,c)
  else skirt(g,p,c)
  jacket(g,p,c)
  for(const a of p.arms){
    arm(g,p,a,c)
    hand(g,p,a,c)
  }
  coiffure(g,p,c)
  mask(g,p,c)
}

// Tiny cut for distant lanes and reflections. Even here, the silhouette
// lifts the hat or raises the bubble wand in time with the high-detail pose.
export function distant(g,p,c){
  const w=p.waist,h=p.head
  for(const f of p.feet){
    const shoe=frame(f.ankle,f.yaw)
    g.rod(at(shoe,0,.051,-.011),at(shoe,0,-.116,-.011),.059,ink,.054,4)
    g.rod(f.ankle,f.hip,.053,p.magic?night:wax,.082,4,false)
  }
  g.shell([row(w,-.021,.164,.102),row(w,.183,.132,.099),row(w,.394,.197,.118),
    row(w,.476,.077,.064)],j=>[c.edge,c.main,c.coat][j],6)
  if(p.magic){
    g.quad(at(w,-.187,.061,.427),at(w,.187,.061,.427),at(w,.27,.255,-.364),at(w,-.27,.255,-.364),c.inner)
    const a=p.hat
    g.shell([row(a,0,.177,.151),row(a,.018,.107,.107),row(a,.066,.111,.107),row(a,.193,.121,.113)],
      j=>[gold,c.main,night][j],7)
  }else{
    g.shell([row(w,-.354,.317,.24),row(w,-.312,.304,.239),row(w,.092,.147,.131)],j=>j?c.main:c.edge,7)
    const ring=p.ring
    let prev=at(ring,.092,0,0)
    for(let i=1;i<=7;i++){
      const q=at(ring,.092*cos(i*2*PI/7),0,.092*sin(i*2*PI/7))
      g.paint(prev,q,.011,gold)
      prev=q
    }
  }
  g.shell([row(h,-.106,.06,.074),row(h,0,.123,.123),
    row(h,.072,.132,.122),row(h,p.magic?.132:.194,.074,.084)],
    j=>[skin,p.magic?milk:c.edge,c.hair][j],7)
  for(const a of p.arms){
    g.rod(a.shoulder,a.elbow,.067,c.coat,.064,4,false)
    g.rod(a.elbow,a.grip,.059,c.main,.036,4,false)
    g.gem(a.grip,.043,wax)
  }
  g.paint(p.wand.grip,p.wand.tip,.011,gold)
}
