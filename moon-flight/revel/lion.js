// 狮踏月 · two people under a single brocade coat, on an embroidered bridge mat.
import {PI,add,sub,unit,blend,mix} from '../sim.js'
import {geometry} from './players.js'
import {X,Y,Z,at,frame,axis,cross,scale} from './choreo.js'
import {blossom,ribbon} from './costume.js'
import {drawLionHead} from './lion-head.js'
import {lionPose,landings} from './lion-motion.js'
export {lionPose}

const {sin,cos,min,max,abs}=Math
const wine=[.256,.012,.02],ruby=[.647,.013,.027],red=[1.167,.056,.028],salmon=[1.19,.197,.114]
const ink=[.023,.014,.027],jade=[.023,.422,.382],lagoon=[.078,.908,.747],navy=[.033,.097,.135]
const gold=[1.74,.781,.136],yellow=[1.903,1.24,.359],brass=[.763,.295,.059]
const cream=[1.209,.966,.729],milk=[1.458,1.282,1.146]

function dais(g){
  // A short plinth follows the bridge's crown. The playing surface is z = 0.
  const halfX=1.736,halfY=1.319
  const rim=(d,z)=>{
    const x=halfX-d,y=halfY-d,r=.096
    return [[-x+r,-y,z],[x-r,-y,z],[x,-y+r,z],[x,y-r,z],
      [x-r,y,z],[-x+r,y,z],[-x,y-r,z],[-x,-y+r,z]]
  }
  const band=(a,b,color)=>{
    for(let i=0;i<8;i++){
      const k=(i+1)%8
      g.quad(a[i],a[k],b[k],b[i],i%2?scale(color,.797):color)
    }
  }
  band(rim(.028,-.271),rim(.028,-.026),wine)
  band(rim(.028,-.046),rim(0,-.031),brass)
  band(rim(0,-.031),rim(.005,0),gold)
  band(rim(.005,0),rim(.065,0),navy)
  band(rim(.065,0),rim(.074,0),brass)
  const mat=[.263,.022,.045],thread=[.579,.118,.049]
  const points=rim(.074,0)
  for(let i=0;i<8;i++)g.tri(points[i],points[(i+1)%8],[0,0,0],mat)
  if(!g.mid)return
  band(rim(.025,-.127),rim(.025,-.115),brass)
  band(rim(.104,.001),rim(.111,.001),thread)
  for(const s of [-1,1])for(const t of [-1,1]){
    const tip=(x,y)=>[s*(halfX-.307-x),t*(halfY-.298-y),.002]
    blossom(g,tip,.103,brass,.22)
    for(let i=0;i<2;i++){
      const d=.109+.047*i
      g.quad(tip(-d,-d),tip(-d,.287),tip(-d+.009,.267),tip(-d+.009,-d),thread)
      g.quad(tip(-d,-d),tip(.217,-d),tip(.197,-d+.009),tip(-d,-d+.009),thread)
    }
  }
  for(const r of [.723,.759]){
    ribbon(g,(u,v)=>[(r+v)*cos(2*PI*u),(r+v)*sin(2*PI*u),.001],-.005,.005,thread,40)
  }
  if(g.full)for(let i=0;i<28;i++){
    const a=i*PI/14
    const pt=(r,u)=>[r*cos(a+u),r*sin(a+u),.002]
    g.quad(pt(.557,0),pt(.661,.053),pt(.703,0),pt(.661,-.053),thread)
    g.tri(pt(.777,.067),pt(.856,.112),pt(.777,.158),thread)
    const x=(i-13.5)*.114
    g.gem([x,-halfY+.026,-.081],.019,brass)
  }
}

function paw(g,f){
  const h=frame(f.ankle,f.yaw),n=g.full?10:g.mid?7:5
  const ring=(x,y,z,d)=>[at(h,0,d,z),scale(h.x,x),scale(h.y,y)]
  g.shell([ring(.105,.159,-.074,-.032),ring(.112,.164,-.061,-.033),
    ring(.115,.163,-.044,-.034),ring(.114,.147,.019,-.036),
    ring(.106,.116,.053,-.022),ring(.089,.081,.083,0)],j=>[ink,gold,ruby,red,red][j],n)
  if(g.mid)for(let i=-1;i<=1;i++){
    const c=at(h,.067*i,-.179+.021*abs(i),-.009)
    g.ellipsoid(c,scale(h.x,.04),scale(h.y,.058),scale(h.z,.036),gold,g.full?7:5,3)
    if(g.full)g.rod(add(c,h.y,-.023),add(c,axis(h.y,Z,-.069,-.023)),.022,yellow,.005,5,false)
  }
  const section=(o,w)=>[o,scale(h.x,w),scale(h.y,w*.962)]
  const calf=(u,w)=>section(blend(f.ankle,f.knee,u),w)
  const thigh=(u,w)=>section(blend(f.knee,f.hip,u),w)
  const rows=g.mid?[
    [calf(.04,.116),cream],[calf(.16,.133),milk],[calf(.26,.126),gold],
    [calf(.319,.114),ruby],[calf(.551,.117),red],[calf(.653,.139),gold],
    [calf(.701,.137),jade],[calf(.764,.148),cream],[calf(.856,.135),ruby],
    [section(f.knee,.148),red],[thigh(.269,.149),gold],[thigh(.331,.136),cream],
    [thigh(.427,.14),ruby],[thigh(.671,.125),wine],[thigh(1,.134),wine]
  ]:[[calf(.07,.13),cream],[calf(.24,.14),red],[calf(.64,.145),gold],
    [section(f.knee,.136),ruby],[thigh(1,.128),wine]]
  g.shell(rows.map(a=>a[0]),(j,i)=>i%3===1?scale(rows[j][1],.86):rows[j][1],n)
  if(g.full)for(let i=0;i<7;i++){
    const a=PI*(i-3)/6
    const o=add(blend(f.ankle,f.knee,.13),axis(h.x,h.y,sin(a),-cos(a)),.119)
    g.rod(add(o,Z,.039),add(o,axis(h.y,Z,-.016,-.064)),.031,milk,.008,5,false)
  }
}

function coat(g,p){
  const {front,back,head:h,amp,t}=p
  const a=front.hip.p,b=back.hip.p
  const x=unit(cross(sub(b,a),Z)),y=cross(Z,x)
  const start=add(a,y,-.178),end=add(b,y,.255)
  const topFront=h.p[2]+.114,topBack=b[2]+.453+.067*amp*sin(3.937*t)
  const bottom=(u)=>mix(a[2],b[2],u)-.251
  const wave=(u)=>amp*sin(6.771*t-6*u)
  // Both flank panels share a moving seam from the head to the hips.
  // Each band follows the same scalloped wave, including the gold outlines.
  const foldAt=u=>{
    const point=blend(start,end,u)
    const crest=mix(topFront,topBack,u)+.076*sin(PI*u)+.039*wave(u)
    const scallop=(.081+.019*wave(u))*sin(5*PI*u)**2
    const width=.272+.071*sin(PI*u)**.5-.105*u**10
    const base=width+.012*cos(16*PI*u),sway=.026*wave(u)
    const bow=amp*.042*sin(5.3*t-u*3.5)*sin(PI*u)
    const hem=bottom(u)
    return (s,v,offset=0)=>{
      const lateral=bow+s*(sin(v*1.949)*(base+sway*v)+offset)
      const drape=v**1.356-.074*sin(PI*v)
      const height=mix(crest,hem,drape)-scallop*(v**.731)
      return add([point[0],point[1],height],x,lateral)
    }
  }
  const surface=(s,u,v,offset)=>foldAt(u)(s,v,offset)
  const levels=g.mid?[
    [0,red],[.155,gold],[.201,ruby],[.281,red],[.387,milk],
    [.468,cream],[.49,gold],[.529,ruby],[.661,red],[.738,brass],
    [.758,yellow],[.789,jade],[.829,ruby],[.875,gold],[.903,cream],[.943,milk],[1,milk]
  ]:[[0,red],[.36,cream],[.502,ruby],[.721,gold],[.855,red],[.904,milk],[1,milk]]
  const n=g.full?30:g.mid?15:8
  const panel=(n,column,tone)=>{
    let prev=column(0)
    for(let i=1;i<=n;i++){
      const next=column(i),shade=tone(i/n)
      for(let j=1;j<levels.length;j++){
        g.quad(prev[j-1],prev[j],next[j],next[j-1],scale(levels[j-1][1],shade))
      }
      prev=next
    }
  }
  const folds=Array.from({length:n+1},(_,i)=>foldAt(i/n))
  for(const s of [-1,1]){
    panel(n,i=>levels.map(([v])=>folds[i](s,v)),
      u=>(s<0?1.061:.91)*(.891+.092*wave(u)+.079*cos(16*PI*u)))
    if(g.mid)for(let i=0;i<5;i++){
      const k=(i+.5)/5
      if(g.full){
        const patch=(w,v)=>surface(s,k+w,.614+v,.008)
        blossom(g,patch,.057,yellow,i)
        const tail=(u,v)=>surface(s,k+.085*(2*u-1),.329+.046*cos(2*PI*u)+v,.006)
        ribbon(g,tail,-.009,.009,gold,8)
      }
      for(let j=0;j<(g.full?4:2);j++){
        const u=k+(g.full?j*.044-.066:j*.076-.038)
        const o=surface(s,u,.94)
        const q=add(add(surface(s,u,1),x,s*.025),Z,-.066-.026*wave(u))
        g.rod(o,q,g.full?.043:.055,j%2?cream:milk,.006,4,false)
      }
    }
  }
  // Round the chest and rump into the flank panels. These hanging ends
  // swing out above the knees and continue the pattern across both seams.
  for(const u of [0,1]){
    const path=(w,v)=>{
      const edge=folds[u*n],l=edge(-1,v),r=edge(1,v)
      const curve=sin(PI*w)
      const billow=(u?.183:-.154)*curve*sin(1.93*v)
      return add(blend(l,r,w),axis(y,Z,billow,-v*(.076*curve+.037*sin(2*PI*w)**2)))
    }
    const count=g.full?8:g.mid?4:2
    panel(count,i=>levels.map(([v])=>path(i/count,v)),w=>.76+.24*sin(PI*w))
    if(g.mid)for(let i=0;i<7;i++){
      const w=(i+.5)/7
      g.rod(path(w,.94),add(path(w,1),Z,-.054),.042,milk,.006,4,false)
    }
  }
  if(g.mid)for(let i=0;i<7;i++){
    const u=.147+.115*i
    const row=(v,z,w)=>[add(surface(1,min(1,u+v),0),Z,z),
      scale(x,w),scale(Z,w*.812)]
    g.shell([row(0,-.023,.078),row(.051,.037,.085),row(.119,.044,.06),
      row(.178,.049+.036*wave(u),.011)],j=>j?milk:cream,g.full?7:5,false)
  }
  // The curled tail is sewn to the rear frame. Its tuft trails the rear hip.
  const root=add(end,Z,.258),tip=add(root,axis(x,y,.237*p.tail,.207))
  const tail=(a,w)=>[add(blend(root,tip,a),Z,.468*a*a-.048*sin(a*PI)),
    scale(x,w),scale(axis(Z,y,-cos(PI*a*.5),sin(PI*a*.5)),w)]
  g.shell([tail(0,.122),tail(.269,.126),tail(.429,.103),tail(.673,.099),
    tail(.719,.107),tail(.86,.082),tail(1,.074)],j=>[ruby,gold,red,brass,milk,ruby][j],g.sides,false)
  const tuft=tail(1,.069)[0]
  g.ellipsoid(tuft,scale(x,.139),scale(y,.115),scale(Z,.158),milk)
  if(g.mid)for(let i=-2;i<=2;i++){
    const q=add(tuft,axis(x,Z,.046*i,.096-.012*abs(i)))
    g.rod(q,add(add(q,x,.041*i+.089*p.tail),axis(y,Z,-.059,.093-.024*abs(i))),.047,milk,.004,5,false)
  }
}


function brocade(g,q,detailed){
  const {center:o,radius:r,spin:a,seed}=q
  if(r<.002)return
  const x=axis(X,Z,cos(a),-sin(a)),up=cross(x,Y)
  const y=axis(Y,up,.935,.354),z=cross(x,y)
  const n=detailed&&g.full?16:g.mid&&detailed?12:8,m=detailed?8:4
  const rows=[]
  for(let i=0;i<=m;i++){
    const pitch=PI*(i/m-.5)*.963,w=cos(pitch)*r
    rows.push([add(o,z,sin(pitch)*r),scale(x,w),scale(y,w)])
  }
  const silk=[red,gold,jade,red,yellow,ruby,lagoon,ruby]
  g.shell(rows,(j,i)=>j===0||j===m-1?gold:silk[Math.floor(8*i/n)],n)
  if(!detailed||!g.mid)return
  const surface=(u,v,k=1.015)=>{
    const w=r*cos(v)*k,d=r*sin(v)*k
    const q=add(add(o,z,d),axis(x,y,w*cos(u),w*sin(u)))
    q[2]=max(0,q[2])
    return q
  }
  for(const v of [0,.553,-.553]){
    ribbon(g,(u,w)=>surface(PI*2*u,w),v-.05,v+.05,v?yellow:milk,n)
  }
  for(let i=0;i<8;i++){
    const u=PI*i/4
    ribbon(g,(v,w)=>surface(u+w,PI*(v-.5)),-.045,.045,gold,m)
    if(g.full){
      const jewel=surface(u+.396,0)
      g.gem(jewel,min(.112*r,jewel[2]),i%2?salmon:yellow)
    }
  }
  for(const s of [-1,1]){
    const hook=add(o,z,.954*r*s)
    const dir=axis(x,y,sin(a*2+seed),cos(a*2+seed))
    const strand=(u,w)=>{
      const bend=.623*u*u
      const tip=add(add(hook,z,s*r*(u-bend*.67)),dir,r*(w+.271*u+.41*bend))
      tip[2]=max(.011,tip[2]-.229*r*u)
      return tip
    }
    g.gem(hook,min(.177*r,hook[2]),gold)
    ribbon(g,strand,-.089,.089,s>0?red:lagoon,4)
  }
}

function shadows(g,p){
  const a=p.front.hip.p,b=p.back.hip.p
  const yaw=Math.atan2(b[1]-a[1],b[0]-a[0])
  for(const foot of p.feet){
    g.shadow(foot.ankle,.216,.283,foot.yaw,.75/(1+foot.lift*8.44))
  }
  g.shadow(blend(a,b,.42),1.163,.534,yaw,.53/(1+p.front.jump*3.981))
  for(const ball of [p.orb,...p.balls]){
    const {center,radius:r}=ball
    const spread=1.693+.556*center[2]
    if(r>.006)g.shadow(center,spread*r,spread*r*.862,0,.688/(1+3.48*(center[2]-r)))
  }
}

function accents(gfx,g,p,c){
  const light=(o,r,col,k)=>gfx.glow(g.world(o),r,col,k)
  const circle=(center,age,s)=>{
    if(age<0 || age>.348)return
    const u=age/.348,r=s*(.103+.391*u)
    const o=g.world([center[0],center[1],.009])
    const x=sub(g.world([r,0,0]),g.world([0,0,0]))
    const y=sub(g.world([0,r,0]),g.world([0,0,0]))
    gfx.ring(o,x,y,.009,gold,.661*(1-u)**2,28)
  }
  if(!c.calm){
    for(const t of landings){
      const age=(p.b-t)*p.seconds
      for(const f of p.front.feet)circle(f.ankle,age,.906)
    }
    for(const q of p.balls.slice(-3)){
      circle(q.center,q.age-.86,.69)
      circle(q.center,q.age-1.28,.37)
    }
  }
  light(at(p.head,0,-.276,.319),.135,yellow,.126)
  light(p.orb.center,.267,salmon,.158)
  for(const q of p.balls.slice(-4))light(q.center,q.radius*1.9,yellow,.14)
}

export function drawLion(gfx,stage,c){
  const g=geometry(gfx,stage,c.light||c.far),p=lionPose(c)
  if(c.far){g.full=g.mid=false;g.sides=5}
  dais(g)
  for(const f of p.feet)paw(g,f)
  coat(g,p)
  drawLionHead(g,p)
  brocade(g,p.orb,true)
  for(const [i,q] of p.balls.entries())brocade(g,q,!c.far && i===p.balls.length-1)
  gfx.flush(0)
  if(c.far||gfx.view.mirror)return
  shadows(g,p)
  gfx.flush(1)
  accents(gfx,g,p,c)
  gfx.flush(2)
}
