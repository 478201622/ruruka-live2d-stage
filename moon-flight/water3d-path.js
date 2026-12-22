// The native City grid retains its 14 samples/metre, clearance and step rule.
// A sparse graph only chooses waypoints. All actual movement, including each
// dash and each shortcut, must pass City.line at its original resolution.
const {abs,min,max,hypot,floor,round}=Math
export const distance=(a,b)=>hypot(b.x-a.x,b.y-a.y)
const grid=14,hop=5/grid
function crosses(a,b,c){
 const dx=b.x-a.x,dy=b.y-a.y
 const k=max(0,min(1,((c.x-a.x)*dx+(c.y-a.y)*dy)/(dx*dx+dy*dy||1)))
 return (a.x+k*dx-c.x)**2+(a.y+k*dy-c.y)**2<c.r**2
}
export function footpaths(city,spec,obstacles){
 const [x0,y0,x1,y1]=spec.bounds
 const W=round((x1-x0)/hop),H=round((y1-y0)/hop),n=W*H
 const nodes=new Array(n),paths=[]
 function valid(p,roam=false){
  return spec.inside(p,roam)&&(city.cell(p.x,p.y)>>10)>=9&&
    !obstacles.some(c=>(p.x-c.x)**2+(p.y-c.y)**2<c.r**2)
 }
 function line(a,b,roam=false){
  return spec.inside(b,roam)&&!obstacles.some(c=>crosses(a,b,c))&&city.line([a.x,a.y],[b.x,b.y])
 }
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const id=i+j*W,a={x:x0+i*hop,y:y0+j*hop,id}
  if(!valid(a))continue
  nodes[id]=a;paths[id]=[]
  for(const off of [-1,-W-1,-W,-W+1]){
   const b=nodes[id+off]
   if(!b||abs(b.x-a.x)>hop+.001||!line(a,b))continue
   const cost=distance(a,b)
   paths[id].push([b.id,cost]);paths[b.id].push([id,cost])
  }
 }
 // Drop disconnected patches of rock or a separate quay across open water.
 const component=new Set()
 let seed
 for(const a of nodes)if(a&&(!seed||distance(a,spec.entry)<distance(seed,spec.entry)))seed=a
 component.add(seed.id)
 for(const id of component)for(const [j] of paths[id])component.add(j)
 for(let j=0;j<n;j++)if(!component.has(j))nodes[j]=undefined
 function near(p,limit=2,visible=false){
  const u=round((p.x-x0)/hop),v=round((p.y-y0)/hop)
  let best=null,cost=limit
  for(let r=0;r<=cost/hop+1;r++){
   for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i+=abs(j)===r?1:2*r){
    const a=nodes[u+i+(v+j)*W]
    if(!a)continue
    const d=distance(a,p)
    if(d<cost&&(!visible||line(p,a))){best=a;cost=d}
   }
  }
  return best
 }
 const g=new Float64Array(n),prev=new Int32Array(n)
 const heap=[],cost=[]
 function push(id,w){
  let i=heap.length
  while(i>0){
   const j=(i-1)>>1
   if(cost[j]<=w)break
   heap[i]=heap[j];cost[i]=cost[j];i=j
  }
  heap[i]=id;cost[i]=w
 }
 function pop(){
  const id=heap[0],last=heap.pop(),d=cost.pop()
  if(heap.length){
   let i=0
   while(i*2+1<heap.length){
    let j=i*2+1
    if(j+1<heap.length&&cost[j+1]<cost[j])j++
    if(cost[j]>=d)break
    heap[i]=heap[j];cost[i]=cost[j];i=j
   }
   heap[i]=last;cost[i]=d
  }
  return id
 }
 function route(a,b,avoid=[]){
  if(!valid(a)||!valid(b))return null
  const short=(p,q)=>line(p,q)&&!avoid.some(c=>!crosses(p,p,c)&&crosses(p,q,c))
  if(short(a,b))return [{x:b.x,y:b.y}]
  const from=near(a,1.5,true),to=near(b,1.5,true)
  if(!from||!to)return null
  g.fill(Infinity);heap.length=cost.length=0
  g[from.id]=0;push(from.id,0)
  while(heap.length){
   const i=pop()
   if(i===to.id)break
   for(const [j,d] of paths[i]){
    const q=nodes[j]
    let alt=g[i]+d
    if(alt>=g[j])continue
    for(const c of avoid)if((q.x-c.x)**2+(q.y-c.y)**2<c.r*c.r)alt+=1.5
    if(alt>=g[j])continue
    g[j]=alt;prev[j]=i
    push(j,alt+distance(q,to))
   }
  }
  if(!isFinite(g[to.id]))return null
  const reverse=[{x:b.x,y:b.y}]
  for(let j=to.id;j!==from.id;j=prev[j])reverse.push(nodes[j])
  reverse.push(from)
  const result=[]
  for(let i=reverse.length-1;i>=0;){
   const at=result.at(-1)||a
   let j=0
   while(j<i&&!short(at,reverse[j]))j++
   result.push(reverse[j]);i=j-1
  }
  return result
 }
 function move(a,dx,dy,roam=false){
  const r=hypot(dx,dy)
  if(r<1e-9)return
  const trial=(x,y)=>{
   if(!line(a,{x,y},roam))return false
   a.x=x;a.y=y;a.z=city.height(x,y);return true
  }
  if(trial(a.x+dx,a.y+dy))return
  // Slide tangentially along rocks and rounded corners of the water tubs.
  for(const k of [.52,-.52,1.04,-1.04]){
   const c=Math.cos(k),s=Math.sin(k)
   if(trial(a.x+(dx*c-dy*s)*c,a.y+(dx*s+dy*c)*c))return
  }
 }
 return {valid,line,route,near,move,count:component.size}
}
