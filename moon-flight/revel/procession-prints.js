import {smooth} from '../sim.js'
import {space,gold,milk,ice,sakura,sea,lilac,tau} from './stagecraft.js'

const {sin,cos,hypot,max,min,abs}=Math
const scarlet=[3.02,.134,.056],amber=[3.1,.617,.074],jade=[.117,2.04,.86]
const ivory=[2.17,2.27,2.29],azure=[.34,.81,3.18],lemon=[2.78,1.79,.325]
const papers=new Map(),both=[-1,1]

// The pattern is cut once, in centimetres, with +Y along the road. Leave
// the gaps open so the actual board grain and reflections show through.
function cut(id,ink,pattern){
  const make=full=>{
    const vertices=[],faces=[],numbers=new Map()
    function index([x,y]){
      const key=x+','+y
      if(!numbers.has(key)){
        numbers.set(key,vertices.length)
        vertices.push([x*.01,y*.01])
      }
      return numbers.get(key)
    }
    function pane(color,strength,...points){
      const [a,b,c,d]=points.map(index)
      const y=points.reduce((s,p)=>s+p[1],0)/points.length
      faces.push({a,b,c,d,color,strength,y:y*.01})
    }
    // A folded petal has a gold-lit side and a translucent return.
    function leaf(color,k,x,y,u,v,w,bend=0){
      const dx=u-x,dy=v-y,len=hypot(dx,dy)
      const edge=t=>[x+dx*.54-dy*t/len,y+dy*.54+dx*t/len]
      pane(color,k,[x,y],edge(bend+w),[u,v])
      pane(color,.57*k,[x,y],[u,v],edge(bend-w))
    }
    pattern({full,pane,leaf})
    // One slim, forward petal. It stays fixed to the paving on a bend.
    leaf(lemon,1,0,34,0,46,3.2)
    if(full)for(const s of both)leaf(milk,.76,5*s,34,10*s,40,1.57)
    return {vertices,faces}
  }
  papers.set(id,{ink,high:make(true),low:make(false)})
}

cut('crane',sakura,({full,pane,leaf})=>{
  // White paper crane opening over a lotus.
  for(const s of both){
    pane(ivory,.91,[0,1],[31*s,21],[19*s,3])
    pane(sakura,.84,[2*s,-1],[18*s,1],[11*s,-8])
    pane(sakura,.8,[2*s,-28],[6*s,-15],[23*s,-9],[13*s,-23])
    leaf(sakura,.88,3*s,-31,26*s,-23,3)
    if(full){
      pane(milk,.98,[7*s,8],[31*s,21],[24*s,20])
      leaf(gold,.93,7*s,-23,20*s,-12,1.41)
      leaf(milk,.93,1*s,-35,15*s,-32,1.46)
    }
  }
  pane(ivory,1,[-3,2],[-2,20],[2,23],[3,2])
  pane(scarlet,1,[-2,22],[2,29],[6,23])
  pane(gold,.94,[4,23],[14,25],[5,19])
  leaf(milk,.96,0,-26,0,-4,4.86)
})

cut('ruby',scarlet,({full,pane,leaf})=>{
  // The four toes have red pads and curled, gilt claws.
  for(const s of both){
    for(const [x,y] of [[8,14],[22,5]]){
      pane(scarlet,.95,[(x-6)*s,y],[(x-3)*s,y+8],[(x+5)*s,y+6],[(x+6)*s,y-3])
      pane(amber,.87,[(x-6)*s,y],[(x+6)*s,y-3],[x*s,y-8])
      if(full)leaf(lemon,1,(x+1)*s,y+8,(x+6)*s,y+16,2.14)
    }
    pane(scarlet,1,[0,2],[11*s,-2],[24*s,-15],[7*s,-10])
    pane(scarlet,.72,[7*s,-10],[24*s,-15],[18*s,-24],[5*s,-20])
    pane(amber,.9,[0,-19],[5*s,-21],[13*s,-28],[0,-25])
    if(full)leaf(gold,1,18*s,-26,29*s,-12,2.68)
  }
  leaf(lemon,1,0,-17,0,-4,4.52)
  leaf(gold,.94,0,-38,0,-28,3.46)
})

cut('tide',gold,({full,pane,leaf})=>{
  // A carp turns its split tail between two blue ripples.
  pane(gold,.94,[-4,24],[2,29],[11,29],[15,24])
  pane(gold,.95,[0,24],[10,24],[12,17],[-1,18])
  pane(gold,1,[-8,18],[16,17],[15,15],[-9,16])
  pane(amber,.91,[-9,15],[15,13],[6,-1],[-14,-4])
  pane(gold,.76,[-14,-4],[6,-1],[-5,-16],[-15,-21])
  leaf(amber,.86,-11,-19,-27,-32,6.36,-2.02)
  leaf(gold,1,-9,-19,10,-37,7.15,.69)
  leaf(gold,.93,-11,12,-26,0,5.85)
  leaf(gold,.84,11,9,23,-4,5.29)
  for(const s of both){
    const x=5+9*s
    leaf(milk,1,x-2,19,x+1,23,1.53)
    if(full){
      leaf(amber,.9,5+5*s,28,5+14*s,31,1.16,-1.12*s)
      leaf(ice,.91,25*s,11,30*s,23,1.91)
      leaf(sea,.78,17*s,-25,31*s,-8,2.25,1.03*s)
    }
  }
  if(full){
    pane(milk,.74,[-10,13],[5,12],[-3,9])
    pane(lemon,.92,[-12,7],[1,6],[-8,3])
    pane(milk,.88,[-12,-2],[-2,-2],[-10,-8])
  }
})

cut('peacock',sea,({full,pane,leaf})=>{
  // The shaft separates into barbs below an open, jade-coloured eye.
  for(const s of both){
    pane(jade,.92,[0,31],[16*s,19],[11*s,15],[0,25])
    pane(sea,1,[16*s,19],[19*s,4],[14*s,5],[11*s,15])
    pane(sea,.8,[19*s,4],[11*s,-9],[9*s,-4],[14*s,5])
    pane(gold,.91,[11*s,-9],[0,-14],[0,-7],[9*s,-4])
    leaf(sea,.84,3*s,-28,28*s,2,4.3,-2*s)
    leaf(jade,.79,3*s,-35,19*s,-21,2.73)
    if(full){
      leaf(jade,.92,22*s,0,20*s,19,2.81,-2.15*s)
      leaf(ice,.86,14*s,-17,31*s,-5,2.23)
    }
  }
  pane(azure,1,[0,20],[-9,7],[0,-3],[9,7])
  leaf(milk,.98,-5,7,-1,13,1.95)
  leaf(gold,1,0,-11,0,-41,1.75)
})

cut('reed',ice,({full,pane,leaf})=>{
  // A blue paper swallow. The white fold splits into two long tail streamers.
  for(const s of both){
    pane(ice,.98,[2*s,12],[21*s,10],[32*s,-7],[8*s,2])
    pane(azure,.95,[7*s,0],[24*s,-6],[17*s,-10])
    pane(ice,.89,[2*s,-8],[9*s,-14],[18*s,-38],[4*s,-24])
    if(full){
      leaf(milk,1,9*s,15,23*s,13,1.53)
      leaf(azure,.88,11*s,-30,5*s,-22,1.95)
      leaf(gold,.92,20*s,19,29*s,29,3.03)
    }
  }
  leaf(milk,1,0,-17,0,16,5.2)
  pane(azure,1,[-6,14],[0,24],[6,14],[0,11])
  pane(gold,1,[-3,24],[0,31],[3,24])
})

cut('ivory',ivory,({full,pane,leaf})=>{
  // Paired cut-outs form the lion's eyes. Two white teeth break the
  // vermilion jaw above a long red tassel.
  for(const s of both){
    if(full)leaf(ice,1,18*s,17,29*s,25,5.84)
    else pane(ice,1,[17*s,17],[29*s,25],[27*s,17])
    pane(milk,.93,[1*s,15],[9*s,24],[22*s,19],[14*s,16])
    const r=12*s,n=full?6:5
    const pt=(i,w)=>[r+s*w*cos(i*tau/n),7+w*sin(i*tau/n)]
    for(let j=0;j<n;j++)pane(j<3?ivory:ice,.93,pt(j,10),pt(j+1,10),pt(j+1,5.9),pt(j,5.9))
    pane(milk,.96,[5*s,-6],[25*s,-3],[17*s,-11],[8*s,-11])
    if(full){
      pane(gold,.97,[17*s,-4],[31*s,3],[28*s,-2])
      pane(ice,.98,[19*s,-11],[30*s,-8],[17*s,-16])
      pane(milk,.97,[9*s,10],[14*s,11],[11*s,7])
      pane(ivory,1,[6*s,-13],[12*s,-13],[8*s,-21])
    }
  }
  leaf(gold,1,0,17,0,32,5.03)
  pane(scarlet,.98,[-11,-5],[0,0],[11,-5],[0,-11])
  pane(scarlet,1,[0,-21],[18,-16],[0,-27],[-18,-16])
  leaf(gold,.98,0,-26,0,-39,3.65)
})

cut('moth',lilac,({full,pane,leaf})=>{
  for(const s of both){
    pane(lilac,1,[4*s,1],[17*s,22],[31*s,26],[22*s,12])
    pane(lilac,.79,[5*s,-2],[24*s,10],[29*s,3],[19*s,-5])
    pane(ice,.87,[4*s,-6],[20*s,-9],[23*s,-18],[10*s,-24])
    leaf(lilac,.96,10*s,-18,14*s,-37,2.74)
    leaf(gold,1,1*s,12,8*s,26,1.36)
    if(full){
      leaf(gold,.96,20*s,8,25*s,14,2.2)
      leaf(milk,.86,7*s,-8,15*s,-18,2.93)
      leaf(sakura,.92,6*s,26,10*s,30,2.17)
    }
  }
  leaf(milk,.88,0,-21,0,14,2.78)
})

cut('hare',ice,({full,pane,leaf})=>{
  for(const s of both){
    pane(milk,.96,[4*s,6],[4*s,23],[14*s,32],[13*s,18])
    pane(ice,.95,[4*s,6],[13*s,18],[10*s,3])
    pane(ice,.89,[0,5],[12*s,2],[17*s,-8],[5*s,-3])
    pane(ivory,.91,[17*s,-8],[12*s,-16],[0,-20],[5*s,-14])
    // A sliver of moon curves under the two cheeks.
    pane(gold,.99,[26*s,-19],[15*s,-24],[23*s,-13],[30*s,2])
    pane(lemon,.95,[0,-37],[0,-25],[15*s,-24],[26*s,-19])
    leaf(scarlet,.98,7*s,-9,7*s,-3,1.48)
    if(full){
      leaf(sakura,.93,7*s,10,11*s,26,2.2)
      leaf(sakura,.91,13*s,-11,9*s,-10,1.55)
    }
  }
  leaf(sakura,1,0,-14,0,-7,3.43)
  if(full)leaf(milk,.85,0,-40,0,-33,2.45)
})

// One additive batch for the whole street. The only travelling part is
// the light: the plates themselves never slide or spin under a walker.
export function drawPrint(g,q,calm=false,light=false){
  const paper=papers.get(q.id)
  if(!paper||!(q.alpha>0))return
  const {age,time,beat,seed}=q,{ink}=paper
  const {vertices,faces}=light?paper.low:paper.high
  const P=space(q),points=vertices.map(([x,y])=>P(x,y))
  const alpha=min(1,q.alpha)
  const pulse=calm?0:.057*cos(tau*beat-.39*seed)+.041*sin(time*2.06+seed)
  const hot=age>=0&&age<1.4?smooth((1.4-age)/.96)*(.56+.44*smooth(age/.12)):0
  const flash=hot*(calm?.49:1)
  const travel=flash&&!calm?smooth(age/.78):0
  const gain=.6+pulse+.31*flash
  g.disk(P(0,-.016),P.dir(.314),P.dir(0,.397),ink,alpha*(.055+.165*flash))
  for(const f of faces){
    const wave=flash&&!calm?max(0,1-abs(f.y+.327-.74*travel)*4.56):0
    const k=alpha*min(1,f.strength*(gain+.42*flash*wave))
    if(f.d==null)g.tri(points[f.a],points[f.b],points[f.c],f.color,k)
    else g.quad(points[f.a],points[f.b],points[f.c],points[f.d],f.color,k)
  }
  const top=alpha*(.245+pulse+.41*flash)
  g.disk(P(0,.397),P.dir(.057),P.dir(0,.069),milk,top)
  if(!flash||calm)return
  const y=-.317+.69*travel
  g.disk(P(0,y),P.dir(.194),P.dir(0,.103),milk,.47*alpha*flash)
  if(light)return
  for(const s of both){
    const x=s*(.247+.042*sin(travel*3.14))
    const h=.064*flash
    g.quad(P(x,y-h),P(x-.027,y),P(x,y+h),P(x+.027,y),lemon,.9*alpha*flash)
    g.disk(P(x,y),P.dir(.048),P.dir(0,.087),ink,.56*alpha*flash)
  }
}
