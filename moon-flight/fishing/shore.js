import {add,blend,dist,smooth,sub,unit} from '../sim.js'
import {drawGoldfish} from '../revel/pond-fish.js'
import {glide,throughWater,wake} from '../revel/pond-swim.js'
import {inView,rod,pearl,star,wave,tau,Z,milk,gold,sakura,sea} from '../revel/stagecraft.js'
import {lanes} from './sites.js'
import {skyFloat} from './clouds.js'

const {cos,sin,PI}=Math
const mahogany=[.37,.083,.024],lacquer=[.056,.044,.092],red=[2.14,.068,.041]
const ivory=[1.36,1.058,.645],brass=[1.164,.593,.125],rose=[2.55,1.279,1.53]
const lamps=[[70.69,25.04,.06],[71.32,24.65,.06]]
function lantern(g,p,k){
  const at=h=>add(p,Z,k*h)
  for(const [z,a,b,d,c] of [[0,.173,.173,.031,mahogany],[.031,.174,.137,.029,brass],
      [.06,.139,.14,.241,[2.4,1.13,.366]],[.301,.17,.17,.012,mahogany],[.313,.151,.048,.077,red]]){
    rod(g,at(z),at(z+d),a*k,b*k,c,6)
  }
  for(let j=0;j<6;j++){
    const a=j*PI/3,v=[k*.141*cos(a),k*.141*sin(a),0]
    rod(g,add(at(.041),v),add(at(.312),v),.008*k,.008*k,mahogany,4)
  }
  pearl(g,at(.395),[.024*k,.024*k,.031*k],gold,6)
}
function blossom(g,p,t,k){
  for(let j=0;j<5;j++){
    const a=t+j*tau/5,c=cos(a),s=sin(a)
    const at=(x,y,z)=>add(p,[c*x-s*y,s*x+c*y,z],k)
    const l=at(.061,-.042,.012),r=at(.061,.042,.012)
    const tip=at(.095,0,.028)
    g.tri(p,l,r,sakura);g.quad(l,at(.112,-.016,.036),tip,p,rose)
    g.quad(r,at(.112,.016,.036),tip,p,rose)
  }
  pearl(g,add(p,Z,.024*k),[.022*k,.022*k,.015*k],gold,6)
}
// A small cord lags behind the cast, then settles into a slow swing.
function pendant(g,d,root,m,t,axis){
  const angle=.18*sin(t*2.85)+.94*m.swing-.28*m.lift
  const eye=add(root,axis,.067)
  g.line(root,eye,.005,brass)
  pearl(g,eye,[.01,.01,.01],gold,6)
  const sway=.149*sin(angle)
  const tip=add(add(eye,axis,.024*sin(t*2.2)),[axis[1]*sway,-axis[0]*sway,-.149*cos(angle)])
  const at=(x,z)=>add(add(tip,axis,x),Z,z)
  g.line(eye,at(0,.048),.005,brass)
  pearl(g,at(0,.058),[.014,.014,.014],gold,6)
  if(d.id==='tea'){
    for(let j=0;j<5;j++){
      const a=j*tau/5+t*.17
      pearl(g,at(.029*cos(a),.029*sin(a)),[.021,.011,.022],d.gem,7)
    }
    pearl(g,tip,[.018,.013,.018],gold,7)
  }else if(d.id==='duet'){
    star(g,tip,.069,d.tip,1,t*.42,.32,4,[axis,Z])
    pearl(g,tip,[.021,.014,.021],gold,7)
  }else{
    pearl(g,tip,[.046,.026,.034],d.tip,9)
    for(const h of [-1,1]){
      g.tri(at(h*.042,.005),at(h*.054,.061),at(h*.016,.023),d.grip)
      for(const y of [-.023,.023])g.line(add(at(h*.032,.01),[0,y,0]),add(at(h*.008,-.004),[0,y,0]),.004,d.grip)
      g.line(at(h*.009,-.031),at(h*.021,-.079),.007,d.gem)
    }
    pearl(g,at(0,-.03),[.012,.015,.012],red,6)
  }
}
function tackle(g,state,t){
  const {s,spline,tip,float,m,origin,crank}=state
  const d=s.finish,accent=d?.gem||red
  if(d)pendant(g,d,spline(.765),m,t,state.rodRight)
  const radius=u=>(.017-.013*u)*(d?1.19:1)
  for(const [u,v,r,R,c] of [[-.147,-.135,.025,.023,brass],[-.135,.046,.023,.019,d?.grip||mahogany],
    [.046,.061,.022,.021,brass],[.061,.074,.019,.018,accent]]){
    rod(g,spline(u),spline(v),r,R,c)
  }
  for(let i=0;i<16;i++){
    const a=.074+.926*i/16,b=a+.926/16
    const pigment=d?blend(d.grip,d.tip,smooth((a-.285)/.43)):s.roof?i<7?lacquer:[.24,.54,.94]:i<5?lacquer:mahogany
    rod(g,spline(a),spline(b),radius(a),radius(b),pigment)
    if(i%4===2||i===15){
      const r=d?radius(b)+.003:.019-.012*b
      rod(g,spline(b-.018),spline(b),r,r,brass)
      rod(g,spline(b-.027),spline(b-.018),r,r,accent)
    }
  }
  const spool=add(origin,[0,.035,-.068]),axle=[1,0,0]
  rod(g,origin,spool,.013,.016,mahogany)
  rod(g,add(spool,axle,-.046),add(spool,axle,.04),.038,.038,d?.tip||ivory,12)
  for(const side of [-1,1])rod(g,add(spool,axle,.04*side),add(spool,axle,.053*side),.052,.052,brass,12)
  const side=add(spool,axle,.059),handle=add(side,[0,.054*cos(crank),.054*sin(crank)])
  rod(g,side,handle,.008,.009,brass)
  rod(g,handle,add(handle,axle,.046),.011,.011,mahogany)
  const at=h=>add(float,Z,h+.225*m.lift)
  const end=at(.268)
  const line=u=>{
    const p=blend(tip,end,u)
    p[2]-=sin(u*PI)*(.018+.089*(1-s.tension)*m.flight)
    return p
  }
  for(let j=0;j<15;j++)g.line(line(j/15),line((j+1)/15),.0035,d?.tip||(s.roof?milk:ivory))
  if(m.lift>0)g.line(float,at(0),.00225,ivory)
  if(s.roof||float[2]<-.284)return
  rod(g,at(-.03),at(.288),.009,.006,mahogany)
  pearl(g,at(.07),[.052,.052,.084],accent)
  rod(g,at(.054),at(.085),.053,.053,ivory,11)
  rod(g,at(.194),at(.228),.012,.012,d?.gem||rose)
  pearl(g,at(.268),[.017,.017,.021],gold,6)
}

function swimmer(kind,t,active){
 const o=active?.targets[kind]||lanes[kind],e=kind==='petal'?1:-1,held=active?.s.kind===kind
 const s=held?active.s:null,stage=s?.phase
 const fish=active?.school[kind],mark=fish?.mark||2
 const size=kind==='petal'?.586:.763
 const lift=held?active.m.lift:0
 const path=u=>{
   const time=t+u,a=e*time*.73+(e<0?1.6:.27)
   const p=add(o,[.53*sin(a),.421*cos(a),-.29+.092*sin(a*2)])
   if(!held||stage==='aim'||stage==='cast')return p
   if(stage==='lost'){
     const escape=blend(o,active.dock.near,s.progress*.944)
     escape[2]=-.152-.162*sin(PI*smooth((s.age+u)/.885))
     return blend(escape,p,smooth((s.age+u)/.887))
   }
   const near=stage==='tease'?s.retry?1-.71*sin(PI*smooth((s.age+u)/s.tease)):smooth((s.age+u)/s.tease):1
   const close=add(active.float,[.189*e+.05*sin(time*4.19),.114*cos(time*3.78),-.152+.036*sin(time*5)])
   if(stage==='bite')close[2]=-.12
   if(stage==='tease')close[2]=-.171-.035*sin(time*5)
   if(stage==='reel'){
     close[0]+=.076*sin(time*7);close[2]=-.132-.064*sin(time*3.9)
   }
   return blend(p,close,near)
 }
 const q=glide(path,.43,.11,.2)
 if(stage==='bite'||stage==='reel'){
   const to=sub(active.float,q.p)
   to[2]=stage==='bite'?-.039:.055
   q.dir=unit(blend(q.dir,unit(to),stage==='bite'?smooth(s.age/.27):1))
 }
 if(lift>0){
   const along=unit([.893,.25,.428+.12*sin(t*4)])
   q.dir=unit(blend(q.dir,along,lift))
   q.p=blend(q.p,add(active.float,along,-.369*size),lift)
   q.tail=q.dir[2]-.19*lift
 }
 const length=size*(.97+.004*((fish?.cm||25)-23))
 return {...q,length,size:length,mark,wash:(1-lift)*(.038+.32*smooth((-q.p[2]-.084)*3.6))}
}

// The same world vertices are used for the cast, water and lantern reflections.
export function drawShore(g,frame,t){
 const state=frame.angling,eye=g.view.eye
 if(!state&&(dist(eye,lanes.petal)>18||!inView(g.view,lanes.petal,4.9)))return
 if(state)t=state.s.time
 if(state?.s.roof){
   tackle(g,state,t)
   skyFloat(g,state,t)
   return
 }
 const spots=state?.targets||lanes
 const low=g.view.mirror||frame.light||!state&&dist(eye,lanes.petal)>9
 const lights=state?.dock&&spots.petal!==lanes.petal?[add(spots.lantern,[-.74,.51,0])]:lamps
 const boats=lights.map((o,i)=>add(o,[.068*cos(t*.81+i),.046*sin(t+i),.014*sin(t*2+i)]))
 boats.forEach((o,i)=>lantern(g,o,i?.62:.81))
 for(let j=0;j<7;j++){
   const a=j*2.32+t*.138,r=.64+.11*(j%4)
   const p=add(spots.petal,[r*cos(a),r*.83*sin(a),.004*sin(t*2+j)])
   blossom(g,p,a+.22*sin(t+j),j%2?.59:.94)
 }
 if(state)tackle(g,state,t)
 const project=throughWater(eye),swimmers=[]
 for(const kind of Object.keys(state?.school||lanes)){
    const q=swimmer(kind,t,state)
    if(g.view.mirror&&q.p[2]<.1)continue
    if(!g.view.mirror)q.project=project
    const resident=state?.school[kind]
    q.shiny=resident?.shiny
    drawGoldfish(g,q.p,q.dir,q.length,resident?.species||kind,t+1,low,q)
    swimmers.push(q)
 }
 g.flush(0)
 if(g.view.mirror)return
 for(const q of swimmers)if(q.p[2]<0){
   wake(g,q,t,q.length,0,project)
   g.glow(project(q.p),.292,sea,.15)
 }
 for(const [i,o] of boats.entries()){
   g.glow(add(o,Z,.126),i?.394:.52,gold,.56)
   wave(g,o,.275+.041*sin(t*2.5+i),.005,gold,.296,28)
 }
 const p=state?.float,phase=state?.s.phase
 if(p&&p[2]<.144&&phase!=='lift'){
   const bite=phase==='bite',reel=phase==='reel',ripple=state.m.tug
   const o=[p[0],p[1],.072]
   for(let j=0;j<2;j++){
     const u=(t*(bite?1.68:reel?1.292:.829)+j*.5)%1
     wave(g,o,.096+u*(bite?.68:.346+.23*ripple),bite?.021:.009,bite?gold:sea,(1-u)*.831,36)
   }
   if(bite||reel){
     const a=state.s.age
     if(bite)wave(g,o,.128+.38*(1-smooth(a/.42)),.023,gold,.98)
     g.glow(add(o,Z,.112),.27,bite?gold:milk,bite?.81:.31)
     for(let i=0;i<12;i++){
       const u=(i/12+a*1.4)%1,v=i*2.41
       const dot=add(o,[u*.373*cos(v),u*.373*sin(v),.43*(1-u)*u*(2+sin(i))])
       if(i%3===1)star(g,dot,.06,gold,1-u,v+a)
       else g.glow(dot,.044,sea,1-u)
     }
   }
 }
 if(phase==='lift'||phase==='caught'){
   const c=state.s.kind==='petal'?rose:gold
   for(let i=0;i<14;i++){
     const u=(t*.71+i*.318)%1
     const point=add(p,[.48*cos(i*2.41)-.15,.23*sin(i),u*.83-.61])
     star(g,point,.018+.031*sin(PI*u),c,.86*sin(PI*u),i+t)
   }
 }
 g.flush(2)
}
