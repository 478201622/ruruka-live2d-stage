// Moon Bay uses metres with +Z up, 0° towards +Y. Flight coordinates are
// mid-body. All anchors, steps and returned contacts are at the surface.
import {tiles} from './motion/roof-tiles.js'
const rayStep=.06, slope=Math.tan(28*Math.PI/180), headroom=1.8
const footprint=[[1,0],[-1,0],[0,1],[0,-1],
 [.7071,.7071],[-.7071,.7071],[.7071,-.7071],[-.7071,-.7071]]
const inside=([x0,y0,x1,y1],x,y)=>x>=x0&&x<=x1&&y>=y0&&y<=y1
const valid=p=>p&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Number.isFinite(p[2])&&p[2]>0&&p[2]<88

// A solid voxel is 12.5 cm deep. Cast from the given height (never from
// above it), then refine the first air/solid crossing, including thin eaves.
function top(city,x,y,start,stop=0){
 if(city.solid(x,y,start))return null
 for(let hi=start;hi>stop;){
  let lo=Math.max(stop,hi-rayStep)
  if(city.solid(x,y,lo)){
   if(city.ferry?.touch?.(x,y,lo))return null
   for(let i=0;i<11;i++){
    const mid=(lo+hi)*.5
    if(city.solid(x,y,mid))lo=mid
    else hi=mid
   }
   return Math.round(hi*10000)/10000
  }
  hi=lo
 }
 return null
}

function open(city,x,y,lo,hi){
 for(let z=lo;z<hi;z+=rayStep)if(city.solid(x,y,z))return false
 return !city.solid(x,y,hi)
}

// The rendered tile skins sit below their 1/8 m collision shells. The
// profiles here follow the local eaves and the bridge arch in the city mesh.
// A missing support or a higher obstacle still vetoes any contact.
function region(id,name,box,xy,yaw,edge,surface){
 const z=surface(...xy),p=[...xy,z]
 // Exclude the evaluator from saved / cloned view snapshots.
 return Object.defineProperty({id,name,box,p,z,yaw,edgeLedge:true,ledge:edge},'surface',{value:surface})
}
const sq=x=>x*x
const bridgeZ=x=>7.746-.028*sq(x-45.9)
const stageZ=(x,y)=>7.966+.014*sq(x)+.163*sq(y+88.356)
export const rooftops=[
 region('tea','茶寮・風月間 南向瓦顶',[78,2.06,85.25,3.52],[83.5,2.38],180,[83.5,1.84,5.065],
  (x,y)=>5.105+.18*(y-2.36)+.039*sq(y-2.36)+.004*sq(x-81.4)),
 region('hat','花灯街主牌楼顶平台',[-5.12,9.97,5.12,10.39],[1.5,10.19],0,[1.5,10.65,14.109],()=>14.109),
 region('torii','海上鸟居朱红主横梁',[-4.75,-72.62,-1.44,-71.46],[-2.6,-72.07],180,[-2.6,-72.91,13.673],
  (x,y)=>14.054+.0025*sq(x)-Math.max(0,.515*Math.abs(y+72.012)-.059)),
 region('stage','海上舞殿二层南飞檐',[-2.65,-88.2,2.65,-87.25],[.236,-87.92],180,[.236,-88.51,7.987],stageZ),
 region('apron','海上舞殿一层北露台',[-2.53,-80.53,2.53,-79.41],[1.665,-79.56],0,[1.665,-78.65,2.823],()=>1.73),
 region('bridge','太鼓橋拱顶宽脊',[47.98,28.71,51.72,30.52],[49.36,28.93],180,[49.36,27.8,bridgeZ(49.36)+1.275],bridgeZ),
 region('gate','月夜见中门檐台',[-3.83,51.66,1.87,51.86],[.3,51.73],180,[.3,51.34,12.526],
  (x,y)=>12.68+.41*(y-51.73)+.098*sq(y-51.73)),
 region('book','星图书房瓦顶',[11.62,141.97,15.53,142.76],[12.8,142.12],180,[12.8,141.55,23.107],
  (x,y)=>Math.max(23.091,23.19+.335*(y-142.1)+.098*Math.max(0,y-142.4)+.009*sq(x-13.96))),
 region('lamp','月灯堂灯脊平台',[-9.33,125.38,-8.64,126.88],[-8.88,126.48],90,[-8.33,126.48,21.12],
  (x,y)=>Math.max(21.082,21.17-.265*(x+8.85)-.09*Math.min(0,x+9.21)+.012*sq(y-125.5))),
 region('sakura','霞樱汀临水高廊顶',[65.425,36.53,65.49,43.12],[65.45,36.59],180,[65.45,36.016,6.301],(x,y)=>6.184+.058*Math.max(0,1-Math.abs(y-36.985)*7)),
 region('ferry','渡舟夜店牌楼檐台',[-23.65,58.81,-19.5,59.42],[-21,59.08],180,[-21,58.42,11.61],
  (x,y)=>Math.max(11.6,11.749+.301*(y-59.1)+.004*sq(x+21.85))),
 region('market','锦灯市望楼平顶',[56.39,151.19,61.6,152.36],[58.5,152.13],0,[58.5,152.68,29.303],
  (x,y)=>Math.max(29.288,29.397-.352*(y-152.13)+.005*sq(x-58.45)))
]

export function rooftopAt(x,y,z){
 for(const r of rooftops)if(inside(r.box,x,y)&&Math.abs(r.surface(x,y)-z)<.22)return r
 return null
}

// Compare the measured tile profile with the live shell. Never extrapolate
// a calibrated plane over an absent tile or through a solid obstruction.
function supported(site,x,y,hit){
 if(hit==null)return null
 if(!site)return hit
 const z=site.surface(x,y)
 // Cross ties on the gallery flare out beyond the ridge cap. Their
 // voxel corners are 32 cm above the cap at the two outer probes.
 const tie=site.id==='sakura'&&Math.abs(x-65.45)>.067
 return hit>=z-.081&&hit<=z+(tie ? .326 : .229)?z:null
}

function support(city,x,y,hit,r){
 if(hit==null||hit<=0)return null
 const site=rooftopAt(x,y,hit)
 const z=supported(site,x,y,hit)
 if(z==null)return null
 // A private walking grid can close the deck for a stall, show or seat.
 // A roof above the same cell still has to work independently.
 if(!site&&hit<=(city.height?.(x,y)||0)+.2)return null
 if((site?.id==='apron'||site?.id==='bridge')&&city.cell&&(city.cell(x,y)>>10)<9)return null
 if(!open(city,x,y,hit+.001,z+headroom))return null
 const ridge=site?.id==='sakura'
 for(const [dx,dy] of footprint){
  // The high gallery has a narrow tied bamboo cap on steep thatch. Its
  // feet stay astride the actual ridge. Keep the full shoulder envelope.
  const a=x+dx*(ridge ? .098 : r),b=y+dy*r
  const floor=top(city,a,b,hit+.41,hit-.41)
  const h=supported(site,a,b,floor)
  if(h==null||Math.abs(h-z)>r*slope+.0001)return null
  if(!open(city,a,b,floor+.001,z+headroom))return null
  if(ridge&&dx&&!open(city,x+dx*r,b,z+.34,z+headroom))return null
  // A narrow post or a low beam may lie inside the outer ring.
  const innerX=x+dx*.172,innerY=y+dy*.172
  const low=site?site.surface(innerX,innerY)+(ridge ? .34 : .235):z+.134
  if(!open(city,innerX,innerY,low,z+headroom))return null
 }
 return {type:'rooftop',id:site?.id||'roof',name:site?.name||'屋顶',p:[x,y,z],z,
  yaw:site?.yaw,edgeLedge:true,site}
}

function narrowRidge(city,x,y,start,hit){
 // Catch a near miss only on a measured narrow ridge or lip. Never snap
 // across an air gap or to another storey. Flight still checks its sweep.
 for(const site of rooftops){
  const [l,b,w,t]=site.box
  if((w-l>.75&&t-b>.75)||x<l-.52||x>w+.52||y<b-.52||y>t+.52)continue
  const u=Math.max(l,Math.min(w,x)),v=Math.max(b,Math.min(t,y))
  const d=Math.hypot(x-u,y-v)
  if(d<.001||d>.52||Math.abs(site.surface(u,v)-hit)>.32)continue
  const q=support(city,u,v,top(city,u,v,start),.35)
  if(q?.site!==site)continue
  for(let s=.055;s<d;s+=.055){
   const a=x+(u-x)*s/d,c=y+(v-y)*s/d
   if(top(city,a,c,q.z+.38,q.z-.4)==null)return false
  }
  return q
 }
 return null
}

function joinedTiles(city,x,y,hit,a,b,z,d){
 for(let s=.1;s<d;s+=.1){
   const u=a+(x-a)*s/d,v=b+(y-b)*s/d,h=z+(hit-z)*s/d
   if(top(city,u,v,h+.3,h-.29)==null)return false
 }
 return true
}

// Only the tiles in the original bay have measured slopes. At a candidate
// check the live collision volume as well, including the full vertical return
// to flight. Do not cross a gap, change storeys or borrow a moving platform.
function tileLanding(city,x,y,start,hit){
 if(!city.block||!city.bits||hit<2.7)return null
 const cell=Math.floor((x+112)/4)+56*Math.floor((y+108)/4)
 let best=null,radius=1.48
 for(const step of [0,1,-1,56,-56,55,-55,57,-57]){
   const bin=tiles[cell+step]
   if(!bin)continue
   next:for(let i=0;i<bin.length;i+=5){
     const a=(bin[i]+.5)/8-112,b=(bin[i+1]+.5)/8-108,z=bin[i+2]/100
     const d=Math.hypot(x-a,y-b)
     if(d>=radius||start<z+.92||Math.abs(hit-z)>.28+d*.46||rooftopAt(a,b,z))continue
     const sx=bin[i+3]/100,sy=bin[i+4]/100
     const floor=top(city,a,b,z+.23,z-.07)
     if(floor==null||!open(city,a,b,floor+.001,z+5.12))continue
     // Resolve a tile inside the catch area of a narrow ridge exactly
     // as a second descent above those same feet would. Check the final
     // segment from the original approach, not a two-step sideways snap.
     const lip=narrowRidge(city,a,b,start,floor)
     if(lip===false)continue
     if(lip){
       const [u,v,h]=lip.p,r=Math.hypot(u-x,v-y)
       if(r>=radius||start<h+.92||Math.abs(hit-h)>.28+r*.46)continue
       if(!open(city,u,v,h+.34,h+5.12)||!joinedTiles(city,x,y,hit,u,v,h,r))continue
       best=lip
       radius=r
       continue
     }
     if(!joinedTiles(city,x,y,hit,a,b,z,d))continue
     for(const [u,v] of footprint){
       const m=a+u*.28,n=b+v*.28,h=z+.28*(sx*u+sy*v)
       const tile=top(city,m,n,h+.28,h-.13)
       if(tile==null||!open(city,m,n,tile+.001,z+5.12))continue next
       if(!open(city,a+u*.43,b+v*.43,z+.43,z+5.12))continue next
     }
     best={type:'rooftop',id:'tile',name:'瓦顶',p:[a,b,z],z,standOnly:true,slope:[sx,sy]}
     radius=d
   }
 }
 return best
}

// A bollard in the lagoon can support the standing footprint, but has
// no room for a step. On unmapped water, require the same continuous
// surface on both sides along at least one axis. Keep measured ledges
// and the surveyed tile/ridge contacts independent of this check.
function spansWater(city,x,y,z){
 axis:for(let i=0;i<footprint.length;i+=2){
   const [dx,dy]=footprint[i]
   for(const d of [-.7,-.52,.52,.7]){
     const h=top(city,x+d*dx,y+d*dy,z+.41,z-.41)
     if(h==null||Math.abs(h-z)>Math.abs(d)*slope)continue axis
   }
   return true
 }
 return false
}

export function probeRoof(city,p){
 if(!city?.solid||!valid(p))return null
 const [x,y,start]=p,hit=top(city,x,y,start)
 if(hit==null)return null
 let direct=support(city,x,y,hit,.35)
 if(direct?.site)return direct
 if(direct&&city.g&&(city.cell(x,y)&1023)<=1&&!spansWater(city,x,y,direct.z))direct=null
 const lip=narrowRidge(city,x,y,start,hit)
 if(lip===false)return direct
 if(lip)return lip
 return tileLanding(city,x,y,start,hit)||direct
}

// from = previous soles, (x,y) = absolute destination. Sweep the whole
// segment so that even a dropped frame cannot hop across a gap.
export function roofStep(city,from,x,y){
 if(!city?.solid||!valid(from)||!Number.isFinite(x)||!Number.isFinite(y))return null
 const [u,v,start]=from,d=Math.hypot(x-u,y-v)
 if(d>16)return null
 const n=Math.max(1,Math.ceil(d/rayStep)),origin=rooftopAt(u,v,start)
 let z=start,out
 for(let i=1;i<=n;i++){
  const a=i===n?x:u+(x-u)*i/n,b=i===n?y:v+(y-v)*i/n
  out=support(city,a,b,top(city,a,b,z+.36,z-.26),.25)
  if(!out||(origin&&out.site!==origin)||Math.abs(out.z-z)>.133)return null
  z=out.z
 }
 return out
}

// Rail gaps are measured between the pointed finials. Both banks are
// usable from the original bridge walk mesh as well as from a B landing.
function bridgeRail(x,y,z,dx,dy){
 if(x<43.28||x>51.51||y<28.2||y>31.41||Math.abs(z-bridgeZ(x))>.11||Math.abs(dy)<.9)return null
 const t=dy<0?27.8:31.84,d=(t-y)/dy
 if(d<.28||d>1.38)return null
 const s=x+d*dx
 if(![43.76,45.18,47.97,49.36,50.74].some(v=>Math.abs(s-v)<.235))return null
 return [s,t,bridgeZ(s)+1.275]
}

// Return a seat surface under the hips. Only recommend a heading. The
// caller always keeps the player's own body yaw.
export function roofLedge(city,feet,yaw){
 if(!city?.solid||!valid(feet)||!Number.isFinite(yaw))return null
 const [x,y,z]=feet,site=rooftopAt(x,y,z)
 const rad=yaw*Math.PI/180,dx=Math.sin(rad),dy=Math.cos(rad)
 let p=bridgeRail(x,y,z,dx,dy)
 const recommendedYaw=p?(dy<0?180:0):site?.yaw??yaw
 if(!p&&site){
  if(site.id==='bridge')return null
  const [a,b,h]=site.ledge
  const u=site.yaw*Math.PI/180,ux=Math.sin(u),uy=Math.cos(u),front=dx*ux+dy*uy
  if(front<.89)return null
  const d=((a-x)*ux+(b-y)*uy)/front
  if(d<-.035||d>1.25)return null
  let s=x+d*dx
  const t=y+d*dy
  if(site.id==='apron'){
   // Perch on a flat cap, above both adjacent rail segments.
   const cap=Math.abs(s)<1.96?1.665:2.256
   if(Math.abs(Math.abs(s)-cap)>.27)return null
   s=Math.sign(s)*cap
  }
  if(site.id==='sakura'&&Math.abs(s-65.45)>.068)return null
  p=[s,t,h+site.surface(s,t)-site.surface(a,b)]
 }else if(!p){
  let prev=z
  for(let d=0;d<=1.27;d+=.05){
   const h=top(city,x+d*dx,y+d*dy,prev+.18,prev-.18)
   if(h==null){
    if(d<.16||city.solid(x+d*dx,y+d*dy,prev+.18))return null
    p=[x+(d-.16)*dx,y+(d-.16)*dy,prev]
    break
   }
   prev=h
  }
 }
 if(!p)return null
 const [a,b,h]=p,d=Math.hypot(a-x,b-y)
 for(const side of [0,-.125,.125]){
  const u=a+dy*side,v=b-dx*side,below=top(city,u,v,h+.24,h-.09)
  if(below==null||!open(city,u,v,below+.001,h+1.22))return null
  for(const k of [.28,.36,.46]){
   if(!open(city,u+dx*k,v+dy*k,h-.54,h+.33))return null
  }
  // Reject a clear-looking seat behind a wall or under a low crossbar.
  for(let k=.07;k<d;k+=.07){
   const base=Math.max(h,z+(h-z)*k/d)
   if(!open(city,x+(a-x)*k/d+dy*side,y+(b-y)*k/d-dx*side,base+.31,base+1.28))return null
  }
 }
 return {p,yaw,recommendedYaw}
}
