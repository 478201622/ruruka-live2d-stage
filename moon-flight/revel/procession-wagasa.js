// Hinged wagasa. All measurements are in metres, +Y is the direction of travel.
import {add,sub,unit,blend,smooth,clamp} from '../sim.js'
import {cross,scale,Y,Z} from './choreo.js'
import {space,tau} from './stagecraft.js'

const {cos,sin,sqrt,min,hypot}=Math
const bamboo=[.49,.212,.079],lacquer=[.084,.023,.021],leaf=[1.65,.79,.149]
const dyes=[
  {paper:[1.15,.077,.031],fold:[.775,.025,.036],hem:[.34,.019,.047],
    flare:[2.83,.67,.19],band:[1.65,.478,.149],petal:[2.02,1.39,1.055],bud:[1.466,.48,.47]},
  {paper:[1.31,1.6,1.64],fold:[.631,1.04,1.27],hem:[.016,.068,.223],
    flare:[.296,1.685,3.218],band:[.046,.454,.836],petal:[.036,.148,.428],bud:[.056,.567,.785]},
  {paper:[.119,.049,.242],fold:[.05,.023,.128],hem:[.031,.014,.079],
    flare:[1.626,.47,2.846],band:[.487,.24,.757],petal:[1.54,.926,2.03],bud:[.705,.303,1.352]}
]

// The short strut meets the long rib at the same joint throughout folding.
// Solve the axial reach of the strut to slide its collar along the handle.
export function wagasaFrame({paw,tip,open}){
  const axis=unit(sub(tip,paw)),x=unit(cross(Y,axis)),y=cross(axis,x)
  const radius=.414*clamp(open,.09,1),drop=sqrt(.431**2-radius**2),depth=.046+drop
  const hub=add(tip,axis,-.046),center=add(tip,axis,-depth),joint=.54
  const runner=add(hub,axis,-joint*drop-sqrt(.257**2-(joint*radius)**2))
  const rim=t=>add(add(center,x,radius*cos(t)),y,radius*sin(t))
  return {axis,x,y,radius,depth,hub,center,joint,runner,rim}
}

function shaft(g,k,paw,tip,hub,runner,axis,x,y,gold){
  const n=[4,4,6,8][k],end=add(paw,axis,-.093),ring=add(tip,axis,-.025)
  const foot=add(end,axis,-.01),crown=add(hub,axis,.009),base=add(hub,axis,-.006)
  if(!k){
    g.line(end,paw,.014,lacquer)
    g.line(paw,hub,.01,bamboo)
  }
  let u=x
  for(let i=1;i<=n;i++){
    const t=i*tau/n,v=add(scale(x,cos(t)),y,sin(t))
    function band(a,b,r,R,tint){
      g.quad(add(a,u,r),add(b,u,R),add(b,v,R),add(a,v,r),scale(tint,.817+.172*cos(t)))
    }
    if(k){
      band(paw,hub,.011,.007,bamboo)
      band(end,add(paw,axis,.067),.015,.014,lacquer)
      band(runner,add(runner,axis,-.036),.019,.014,gold)
      if(k>1){
        band(foot,end,.011,.017,gold)
        band(add(paw,axis,.063),add(paw,axis,.073),.016,.015,gold)
        g.tri(foot,add(foot,u,.011),add(foot,v,.011),leaf)
      }
    }
    // The highest vertex is exactly the animation's fire landing point.
    const a=add(ring,u,.017),b=add(ring,v,.017)
    g.tri(tip,a,b,i%2?gold:leaf)
    if(k){
      band(ring,crown,.017,.014,lacquer)
      band(crown,base,.014,.024,gold)
      g.tri(base,add(base,u,.024),add(base,v,.024),leaf)
    }else g.tri(a,b,base,leaf)
    u=v
  }
}

function sakura(g,P,c,gold,near){
  for(let j=0;j<5;j++){
    const t=j*tau/5,at=(w,h)=>P(cos(t)*w-sin(t)*h,sin(t)*w+cos(t)*h)
    const root=at(0,.066),notch=at(0,.774)
    for(const s of [-1,1]){
      const rim=at(.187*s,.953)
      if(near)g.quad(root,at(.38*s,.645),rim,notch,s<0?c.petal:c.bud)
      else g.tri(root,at(.43*s,.682),notch,c.petal)
    }
    g.tri(P(0,0),at(-.093,.17),at(.093,.17),gold)
  }
}

function waves(g,P,c,gold,near){
  const n=near?7:5
  for(const r of near?[1,.66,.32]:[1,.53]){
    const arc=(i,d)=>P(cos(tau*.5*i/n)*d,.82-1.71*sin(tau*.5*i/n)*d)
    for(let i=0;i<n;i++){
      g.quad(arc(i,r),arc(i+1,r),arc(i+1,r-.169),arc(i,r-.169),r===1?c.petal:r>.6?c.bud:gold)
    }
  }
}

function wisteria(g,P,c,gold,near){
  g.quad(P(-.074,-1.88),P(.028,-1.88),P(.059,.847),P(-.044,.847),gold)
  const n=near?4:3
  for(let j=0;j<n;j++){
    const u=j/n,t=2.45*u-1.54,r=.946-.448*u
    for(const s of [-1,1]){
      const h=t+.194*s
      g.quad(P(.092*s,h),P(.723*s*r,h+.008),P(s*r,h+.48),P(.37*s*r,h+.36),
        (j+(s>0))%2?c.bud:c.petal)
    }
  }
  g.quad(P(.067,.855),P(.323,1.234),P(.038,1.634),P(-.242,1.237),c.petal)
}
const motifs=[sakura,waves,wisteria]

// Build each colour band from the previous one's actual edge. Only the
// printing sits proud of the folds, following the changing panel normal.
function panel(g,k,i,hub,a,b,c,gold,variant,shine){
  let l=hub,r=hub
  function strip(u,v,tint){
    const p=u===1?a:blend(hub,a,u),q=v===1?b:blend(hub,b,v)
    if(l===hub)g.tri(hub,p,q,tint)
    else g.quad(l,p,q,r,tint)
    l=p;r=q
  }
  const dye=scale(i%2?c.fold:c.paper,shine)
  if(!k){
    strip(.733,.733,dye)
    strip(.921,.921,c.hem)
    strip(1,1,gold)
    return
  }
  const [lo,hi]=i%2?[.168,.329]:[.329,.168]
  strip(lo,hi,c.crown)
  if(k>1)strip(lo+.027,hi+.027,gold)
  strip(.754,.754,dye)
  if(k>1)strip(.781,.781,gold)
  strip(.85,.85,c.band)
  strip(.964,.964,c.hem)
  strip(1,1,gold)

  const normal=unit(cross(sub(a,hub),sub(b,hub)))
  if(k===3)g.line(add(hub,normal,.0028),add(blend(hub,a,.989),normal,.0028),.00158,leaf)
  if(i%(k===3?3:4)===0){
    const ink=offset=>(x,y)=>add(blend(hub,blend(a,b,.5+(k===3?.453:.316)*x),.575+.09*y),normal,offset)
    const P=ink(.0024)
    if(k>1){
      motifs[variant](g,P,c,gold,k===3)
      if(k===3)motifs[variant](g,ink(-.0024),c.back,leaf,false)
    }else g.quad(P(0,-1.33),P(.585,0),P(0,1.33),P(-.585,0),gold)
  }else if(k===3){
    const p=(x,y)=>add(blend(hub,blend(a,b,x),y),normal,.0024)
    g.quad(p(.51,.382),p(.68,.496),p(.51,.547),p(.319,.496),i%3===1?gold:c.band)
  }
}

// On closing, the cords sweep out from the ribs just before passing the ears.
// The trailing silk follows gravity instead of rotating with the tilted shaft.
function tassel(g,k,a,pose,edge,center,c,gold,i){
  const r=unit([edge[0]-center[0],edge[1]-center[1],0]),t=cross(Z,r)
  const reach=hypot(edge[0]-a.p[0],edge[1]-a.p[1])
  const sweep=1.52*smooth((pose.open-.277)/.189)*(1-smooth((pose.open-.817)/.161))*smooth((.422-reach)/.14)
  const inward=.016*smooth((reach-.35)/.09)
  const swing=a.calm?0:(.014+.013*(a.dance||0))*sin((a.time||0)*4.2+i*1.71)
    -.046*(pose.hold||1)*(a.spin||0)
  const at=(u,w=0)=>add(add(add(edge,Z,-.099*cos(sweep)*u-.006*u*u),
    r,(.075*sin(sweep)-inward)*u-.015*u*u),t,w+swing*u*u)
  const knot=at(.35),bell=at(.546)
  g.line(edge,knot,.0027,gold)
  if(k<2){
    g.line(knot,bell,.0086,gold)
    g.tri(bell,at(1,-.011),at(1,.011),c.band)
    return
  }
  const stem=unit(sub(bell,knot)),x=unit(cross(stem,t)),y=cross(stem,x),mid=at(.468)
  const ring=[add(mid,x,.013),add(mid,y,.013),add(mid,x,-.013),add(mid,y,-.013)]
  for(let j=0;j<4;j++){
    const u=ring[j],v=ring[(j+1)%4]
    g.tri(knot,u,v,j%2?gold:leaf)
    g.tri(bell,u,v,j%2?bamboo:c.band)
  }
  for(const s of [-1,1]){
    g.quad(bell,at(.735,.014*s),at(s<0?1:.934,.014*s),at(.72),s<0?c.band:c.bud)
  }
}

export function drawWagasa(g,a,pose){
  const k=min(a.tier??3,g.view.mirror||a.far?0:a.light?2:3),n=[8,12,16,24][k]
  const f=wagasaFrame(pose),world=space(a),variant=a.variant??0,d=dyes[variant]
  const paw=world(...pose.paw),tip=world(...pose.tip),axis=world.dir(...f.axis)
  const hub=world(...f.hub),runner=world(...f.runner),center=world(...f.center)
  const catchLight=(a.catch||0)*(a.calm?.49:1),gold=blend(leaf,[3.84,2.57,1.084],catchLight)
  const c={...d,crown:blend(d.hem,d.flare,catchLight),band:blend(d.band,gold,.46*catchLight),
    back:{petal:blend(d.petal,d.fold,.358),bud:blend(d.bud,d.fold,.358)}}
  const x=world.dir(...f.x),y=world.dir(...f.y)
  shaft(g,k,paw,tip,hub,runner,axis,x,y,gold)
  const rim=i=>world(...f.rim(pose.spin+i*tau/n))
  const start=rim(0)
  let edge=start
  for(let i=0;i<n;i++){
    const next=i+1===n?start:rim(i+1)
    const turn=cos(tau*i/n+pose.spin-.76),shine=.91+.086*turn+catchLight*(.468+.117*turn)
    panel(g,k,i,hub,edge,next,c,gold,variant,shine)
    if(k){
      const eyelet=blend(hub,edge,.988)
      g.line(add(hub,axis,-.004),add(eyelet,axis,-.004),.0029,bamboo)
      if(k===3||i%2===0){
        const hinge=blend(hub,edge,f.joint)
        g.line(runner,hinge,.0022,bamboo)
        if(k===3)g.line(add(hinge,axis,-.004),add(blend(hub,next,f.joint),axis,-.004),.0017,leaf)
      }
      if(i%(n/4)===0)tassel(g,k,a,pose,eyelet,center,c,gold,4*i/n)
    }
    edge=next
  }
  g.flush(0)
}
