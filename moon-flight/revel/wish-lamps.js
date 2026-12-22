// Sky lanterns for 鱼灯巡城. Metres, Z up. The paper writes depth first;
// flames, reflected light and the short-lived gold dust share one light pass.
import {add,sub,blend,smooth,unit} from '../sim.js'
import {times} from '../ornaments.js'
import {inView,tau,Z} from './stagecraft.js'
import {wishFlight} from './wish-flight.js'

const {sin,cos,min,PI,sqrt}=Math
const flame=[3.47,1.65,.28],honey=[2.83,1.08,.16],pearl=[3.41,2.51,1.03]
const lacquer=[.438,.019,.01],silk=[1.61,.061,.017],rose=[2.41,.23,.188]
const shades=[
  [[.76,.018,.006],[1.75,.066,.015],[2.7,.38,.043],[3.14,1.28,.23]],
  [[1.23,.047,.008],[2.28,.203,.013],[2.96,.692,.087],[3.36,1.81,.51]],
  [[.91,.052,.02],[2.24,.577,.071],[2.94,1.37,.371],[3.38,2.41,1.06]]
]
const profiles=[
  null,
  [[-1,.55,2],[-.51,.85,3],[.77,.97,1],[1.07,.67,0]],
  [[-1.04,.53,0],[-.888,.61,3],[-.49,.82,3],[.5,1,1],[.92,.89,1],[1.13,.56,0]],
  [[-1.04,.53,0],[-.933,.587,2],[-.69,.73,3],[-.45,.82,3],
    [.41,.984,1],[.773,.978,1],[.984,.853,0],[1.13,.55,0]]
]

function clearView(state,p,personal){
  const {eye,planes}=state.g.view
  if(planes?.length&&!inView(state.g.view,p,personal?4.5:2.4))return 0
  if(!eye)return 1
  const [x,y,z]=sub(p,eye),d2=x*x+y*y+z*z
  let k=smooth((sqrt(d2)-3.2)/6.1)
  if(personal||k===0)return k
  // Soften only foreground lamps crossing the silhouette. A distant lamp is
  // already hidden by the koi's own depth, and remains in its original lane.
  for(const [a,b,h,r] of state.guard){
    const f=(a*x+b*y+h*z)/d2
    if(f<.9)continue
    const d=sqrt((a-x*f)**2+(b-y*f)**2+(h-z*f)**2)
    k=min(k,1-smooth((f-.9)*5)*(1-smooth((d-r)/(r*.64))))
  }
  return k
}

// Vertical colour stops carry the heat of the open wick up through the
// translucent paper. All shaded faces use the renderer's ordinary triangle list.
function panel(g,a,b,c,d,lo,hi){
  if(!g.point){g.quad(a,b,c,d,blend(lo,hi,.5));return}
  g.point(a,lo);g.point(b,lo);g.point(c,hi)
  g.point(c,hi);g.point(d,hi);g.point(a,lo)
}

function blossom(g,at,a,tone){
  // A plum woodcut on the four large panels. Follow the actual slope and
  // tangent of each facet so the print cannot float away on a glancing shot.
  const X=cos(a),Y=sin(a)
  function ink(x,z,d=.012){
    const r=(.82+.1907*(z+.45))*cos(PI/12)+d
    return at(r*X-x*Y,r*Y+x*X,z)
  }
  const o=ink(0,-.049),color=tone===2?lacquer:pearl
  let prev=ink(0,.216)
  for(let j=1;j<=20;j++){
    const b=tau*j/20,r=j%4===2?.106:j%2?.224:.265
    const q=ink(.87*r*sin(b),r*cos(b)-.049)
    g.tri(o,prev,q,color)
    prev=q
  }
  g.quad(ink(0,.027,.022),ink(.068,-.049,.022),ink(0,-.129,.022),ink(-.068,-.049,.022),tone===2?pearl:silk)
}

function streamers(state,q,r,at,theta,detail){
  const {g,scene,open,motion}=state
  const strength=.31+open*motion*.9
  const back=scene.dir(0,-1),right=scene.dir(1,0)
  const count=detail===3?6:2
  for(const side of [-1,1]){
    const root=at(side*.402,0,-1.016)
    let l,h
    for(let i=0;i<=count;i++){
      const t=i/count,w=r*(.127-.039*t),a=theta+side*.55-t*3.21
      const x=t*(side*.49+.29*sin(a)*motion)
      const y=t*t*(1.24*strength+.21*cos(a)*motion)
      const z=t*(1.37+.17*side-.32*strength+.11*sin(a))
      const p=add(add(add(root,right,x*r),back,y*r),Z,-z*r)
      const v=[w*cos(a),w*sin(a),w*.23*sin(2*a)]
      const u=add(p,v),b=sub(p,v)
      if(i){
        g.quad(l,h,b,u,i===count?honey:side===1&&q.player?pearl:silk)
        if(detail===3)g.line(l,u,.014*r,honey)
      }
      l=u;h=b
    }
  }
}

function lantern(state,q,detail){
  const {g,wind,motion,open}=state
  const {p,seed,tone,heat,player}=q
  const r=q.r*clearView(state,p,player)
  if(r<.014)return
  const palette=shades[tone]
  if(detail===0){
    g.line(add(p,Z,-r*.79),add(p,Z,r*.81),.56*r,times(palette[2],heat))
    if(!state.mirror)state.lights.push([p,r*3.4,honey,.33*heat])
    return
  }
  const n=[0,5,8,12][detail],rows=profiles[detail]
  const theta=wind*1.64+seed*1.913,spin=wind*.19+.14*sin(theta*.52)+seed*2.41
  const lean=state.scene.dir(.094*sin(theta*.72)*motion,.11*open*motion-.046*cos(theta))
  const c=cos(spin),s=sin(spin)
  const at=(x,y,z)=>[p[0]+r*(c*x-s*y+lean[0]*z),p[1]+r*(s*x+c*y+lean[1]*z),p[2]+r*z]
  const base=at(0,0,-1.037),top=at(0,0,1.181)
  const samples=[]
  for(let i=0;i<n;i++){
    const a=tau*(i-.5)/n,x=cos(a),y=sin(a)
    samples.push(rows.map(([z,d])=>at(x*d,y*d,z)))
  }
  for(let i=0;i<n;i++){
    const a=samples[i],b=samples[(i+1)%n]
    const k=heat*(.92+.082*cos(spin+tau*i/n-.1)+.043*sin(i*2.76))
    const colors=palette.map(shade=>times(shade,k))
    for(let j=1;j<rows.length;j++){
      panel(g,a[j-1],b[j-1],b[j],a[j],colors[rows[j-1][2]],colors[rows[j][2]])
      if(detail===3&&i%3===2)g.line(a[j-1],a[j],r*.014,lacquer)
    }
    g.tri(a.at(-1),b.at(-1),top,colors[0])
    if(detail>=2)g.line(a[0],b[0],r*.047,lacquer)
    if(detail===3){
      g.line(a[1],b[1],r*.023,honey)
      g.line(a[5],b[5],r*.021,honey)
      g.line(a[6],b[6],r*.031,lacquer)
      if(i%3===0)blossom(g,at,tau*i/n,tone)
    }
  }
  if(detail===3){
    for(let i=0;i<2;i++)g.line(samples[i*3][0],samples[i*3+6][0],r*.014,lacquer)
    const wick=at(0,0,-1.119),tip=at(.056*sin(theta*2.21),0,-.44-.054*sin(theta))
    g.line(wick,base,r*.094,lacquer)
    for(let i=0;i<5;i++){
      const edge=a=>at(.121*cos(a),.121*sin(a),-.923)
      g.tri(edge(tau*i/5),edge(tau*(i+1)/5),tip,i%2?pearl:flame)
    }
  }
  if(detail>=2)streamers(state,q,r,at,theta,detail)
  else g.line(base,at(.21*sin(theta),.22,-1.81),r*.067,silk)
  if(state.mirror)return
  state.lights.push([base,r*(player?2.71:2.26),honey,heat*(player?.54:.28)])
  if(detail>=2){
    const front=g.view.eye?unit(sub(g.view.eye,p)):[0,-1,0]
    state.aureoles.push([add(at(0,0,-.44),front,r*.86),r,heat*(player?.21:.102)])
    state.lights.push([at(0,0,-1.11),r*.417,pearl,heat*.69])
  }
}

// A paired plum pattern opens from the wish at the answering chime. The
// little lamps untie themselves from the five tips and continue their ascent.
function doublePlum(state,q){
  const {light,motion}=state
  const a=q.age-.9
  if(a<=0||a>=4.35)return
  const unfold=smooth(a/.91),loose=smooth((a-1.76)/2.59)
  const alpha=(1-loose)*unfold
  const radius=unfold*(1.48+.24*loose)*(.64+.36*motion)
  for(const side of [-1,1]){
    const x=side*(radius*1.48+loose*.49)
    const center=add(add(q.p,q.right,x),Z,unfold*(.7+.51*side)+loose*1.87)
    const turn=side*(q.seed*.467+a*.51*motion)
    function petal(angle,r){
      const h=turn+angle
      const point=add(add(center,q.right,cos(h)*r),Z,sin(h)*r)
      return add(point,q.front,.26*sin(h*2)*unfold)
    }
    for(let i=0;i<6;i++){
      const p=i===5?center:petal(i*tau/5,radius)
      p[2]+=loose*(1.36+.9*cos(i*3.11))
      lantern(state,{p,rank:1,r:(i===5?.238:.179)*alpha,player:true,
        seed:q.seed+side*i,tone:i===5?2:side>0?1:0,heat:1.2},light?0:1)
    }
    const count=light?30:60
    let prev=petal(0,radius)
    for(let i=1;i<=count;i++){
      const a=tau*i/count
      const p=petal(a,radius*(.68+.32*cos(5*a)))
      state.threads.push([prev,p,.02,side===1?pearl:rose,.69*alpha*(1-loose)])
      if(i%3===0)state.lights.push([p,.138,honey,alpha*.58])
      prev=p
    }
  }
}

function lift(state,q,rank){
  const {light,far,motion,mirror}=state
  const {p,seed,age:a,open}=q
  lantern(state,q,rank)
  if(mirror||far)return
  const spark=(1-smooth(a/.97))*motion
  if(spark>0)state.lights.push([p,1.36,pearl,spark*.84])
  const n=light?6:14
  for(let i=0;i<n;i++){
    const u=(a*.672+.786*i)%1
    if(u>a*.75)continue
    const phase=i*2.4+seed*1.82+a*.61*motion
    const r=(.16+.82*open)*(.57+.56*u)
    const drop=add(add(add(p,q.right,cos(phase)*r),q.front,r*sin(phase)),Z,-u*1.57+.21*sin(2*phase))
    state.lights.push([drop,.147,u<.5?pearl:honey,q.exit*(1-smooth(u))*.95])
  }
  if(rank>=2&&a>=.86&&a<2.18){
    const u=(a-.86)/1.32
    for(let i=0;i<16;i++){
      const theta=tau*i/16,r=(.41+1.39*smooth(u))*motion
      const w=add(add(p,q.right,cos(theta)*r),Z,sin(theta)*r+u*.63)
      state.lights.push([w,.187,flame,sin(PI*u)*.94])
    }
  }
}

function embers(state){
  const {g,wind,open,turn,accent,lamps,light,far,motion}=state
  if(far)return
  const n=light?53:139
  for(let i=0;i<n;i++){
    const a=i*2.39996,u=(wind*(.17+.045*cos(a))+i*.618034)%1
    const q=lamps[(i*29)%lamps.length]
    const p=add(q.p,[sin(a+u*2.4),.72*cos(a+u*3.1),u*4.31-.31],.87+.36*cos(3*a))
    const k=sin(u*PI)**2*(.29+.48*open+.28*accent)
    g.glow(p,.13+.046*cos(a),i%4?honey:pearl,k)
  }
  if(turn<.01)return
  // The tail's two currents turn up into gilded dust at the rooftops.
  const count=light?25:81
  for(let i=0;i<count;i++){
    const u=(wind*.233+i*.618034)%1,side=i%2?1:-1
    const a=u*5.15+wind*.75
    const p=state.scene(side*(3.6+4.7*u*cos(a))*state.scale,
      -(13.5+16*u)*state.scale,(7.3*u*u+side*sin(a)*2.2+.51*sin(i*4.1))*state.scale)
    const k=sin(u*PI)**2*turn*motion
    g.glow(p,.221+.061*cos(3*i),i%3?flame:pearl,k)
  }
}

export function drawWishLamps(g,pose,c){
  const mirror=!!g.view.mirror,far=!!c.far||mirror,light=!!c.light||far
  const state=wishFlight(pose,c,far)
  const {scene,scale,wishes}=state
  const guard=g.view.eye?
    [[6,3.33],[2,4.28],[-3,3.94],[-7,2.97],[-11,3.78]].map(([y,r])=>
      [...sub(scene(0,y*scale,0),g.view.eye),r*scale]):[]
  Object.assign(state,{g,guard,mirror,far,light,lights:[],aureoles:[],threads:[]})
  for(const lamp of state.lamps){
    const detail=far?lamp.rank===3?1:0:light?lamp.rank-1:lamp.rank
    lantern(state,lamp,detail)
  }
  let petals=0
  for(let i=wishes.length-1;i>=0;i--){
    const q=wishes[i],order=wishes.length-1-i
    const rank=far?0:order<4?light?2:3:order<8&&!light?2:1
    lift(state,q,rank)
    if(!far&&q.secret&&q.age>.9&&q.age<5.25&&petals++<(light?1:2))doublePlum(state,q)
  }
  g.flush(0)
  if(mirror)return
  for(const [p,r,k] of state.aureoles){
    g.disk(p,times(g.view.R||[1,0,0],r*.82),times(g.view.U||Z,r*.745),flame,k)
  }
  for(const line of state.threads)g.line(...line)
  for(const shine of state.lights)g.glow(...shine)
  embers(state)
  g.flush(2)
}
