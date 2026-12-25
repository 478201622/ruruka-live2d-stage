// Input coordinates always refer to the *canvas*, including a portrait
// viewfinder. Distances are measured in units of canvas height.
export const inkLimit=96, sparkCount=36, skyDistance=28
const {min,max,hypot,abs,cos,sin,PI}=Math
const gap=(a,b,aspect)=>hypot((a[0]-b[0])*aspect,a[1]-b[1])
const clip=u=>min(1,max(0,u))
export function canvasPoint({left,top,width,height},x,y){
 return [clip((x-left)/width),clip((y-top)/height)]
}

// Look through the centre and two rings on the writing surface once on
// entry. Only turn away from a familiar landmark if its eaves obstruct
// the pen. The real depth buffer still decides visibility on release.
export function clearHeading(city,cam){
 const rad=PI/180,[x,y,z]=cam.p
 const scale=2*Math.tan(max(56,cam.fov)*rad/2)
 let best=-1,choice={turn:0,pitch:23}
 for(const turn of [0,-22,22,-42,42,-65,65,-90,90,-122,122,-157,157,180]){
   const a=(cam.yaw+turn)*rad
   for(const pitch of [23,37,51,13,62]){
     const penalty=abs(turn)*.017+abs(pitch-23)*.036
     if(13-penalty<=best)continue
     let score=13-penalty
     const p=pitch*rad
     for(let j=0;j<13&&score>best;j++){
       const r=j<8?.236:j<12?.13:0,t=j*PI/4
       const dx=scale*r*sin(t),dy=scale*(.13+r*cos(t))
       const f=cos(p)-dy*sin(p)
       const u=f*sin(a)+dx*cos(a),v=f*cos(a)-dx*sin(a),w=sin(p)+dy*cos(p)
       for(let i=.29;i<skyDistance;i+=.147){
         if(city.solid(x+i*u,y+i*v,z+i*w)){score--;break}
       }
     }
     if(score>best){best=score;choice={turn,pitch}}
   }
 }
 return choice
}

// Keep both endpoints. Compact the least perceptible turn rather than
// truncating a long flourish or concentrating detail at the end of the line.
export function sampleInk(path,[u,v],aspect=1){
 if(!Number.isFinite(u+v))return
 const p=[clip(u),clip(v)]
 if(path.length&&gap(path.at(-1),p,aspect)<.0015)return
 if(path.length>=inkLimit){
   let index=1,least=Infinity
   for(let i=1;i<path.length;i++){
     const a=path[i-1],b=path[i],c=path[i+1]||p
     const x=(b[0]-a[0])*aspect,y=b[1]-a[1],w=(c[0]-b[0])*aspect,h=c[1]-b[1]
     // A sharp retrace is a genuine tip even when the triangle area is zero.
     const cost=.045*(x*x+y*y+w*w+h*h)+abs(x*h-y*w)+max(0,-x*w-y*h)
     if(cost<least){least=cost;index=i}
   }
   path.splice(index,1)
 }
 path.push(p)
}

function measure(path,aspect){
 let total=0
 const stops=[0]
 for(let i=1;i<path.length;i++){
   total+=gap(path[i],path[i-1],aspect);stops.push(total)
 }
 return {total,stops}
}
export function resampleInk(path,aspect=1,count=sparkCount,loop=false){
 if(path.length<2)return []
 const {total,stops}=measure(path,aspect)
 if(total<1e-8)return []
 const step=total/(loop?count:count-1)
 let i=1
 return Array.from({length:count},(_,n)=>{
   const s=min(total,n*step)
   while(i<path.length-1&&stops[i]<s)i++
   const t=(s-stops[i-1])/(stops[i]-stops[i-1]||1)
   return path[i].map((x,k)=>path[i-1][k]+(x-path[i-1][k])*t)
 })
}

function bounds(path){
 const u=path.map(q=>q[0]),v=path.map(q=>q[1])
 const x=min(...u),y=min(...v)
 return {x,y,w:max(...u)-x,h:max(...v)-y}
}
// Shape recognition affects only the sparkle intensity and caption. The
// visible outline always uses the actual pen samples, never a template.
const samples=64
function contour(path){
 const {x,y,w,h}=bounds(path)
 const normalized=path.map(([u,v])=>[(u-x)/w,(v-y)/h])
 normalized.push(normalized[0])
 const curve=resampleInk(normalized,1,samples,true)
 const cx=curve.reduce((a,p)=>a+p[0],0)/samples
 const cy=curve.reduce((a,p)=>a+p[1],0)/samples
 return curve.map(([u,v])=>[u-cx,v-cy])
}
function guide(n,fn){return contour(Array.from({length:n},(_,i)=>fn(i*2*PI/n,i)))}
const guides=[
 guide(10,(t,i)=>[sin(t)*(i%2?.42:1),-cos(t)*(i%2?.42:1)]),
 guide(5,t=>[sin(t*2),-cos(t*2)]),
 guide(96,t=>[16*sin(t)**3,-13*cos(t)+5*cos(2*t)+2*cos(3*t)+cos(4*t)])
]
// Compare closed contours independent of stroke direction and first point.
// The optimal in-plane rotation comes from dot and cross sums. Keep the
// heart upright enough that an upside-down arch isn't labelled as a heart.
function difference(curve,model,heart){
 let best=Infinity
 const power=curve.reduce((a,[x,y],i)=>a+x*x+y*y+model[i][0]**2+model[i][1]**2,0)
 for(const sign of [-1,1])for(let j=0;j<samples;j++){
   let dot=0,cross=0
   for(let i=0;i<samples;i++){
     const [x,y]=curve[i],[u,v]=model[(samples+j+i*sign)%samples]
     dot+=x*u+y*v;cross+=x*v-y*u
   }
   if(heart&&dot<abs(cross)*1.22)continue
   best=min(best,(power-2*hypot(dot,cross))/samples)
 }
 return Math.sqrt(max(0,best))
}
export function recognizeInk(path,aspect=1){
 if(path.length<5)return 'free'
 const {x,y,w,h}=bounds(path),width=w*aspect
 if(h<.025||width<h*.45||width>2.12*h||gap(path[0],path.at(-1),aspect)>.32*max(width,h))return 'free'
 const curve=contour(path)
 if(difference(curve,guides[0])<.087||difference(curve,guides[1])<.096)return 'star'
 const upper=resampleInk(path,aspect,128).filter(([u])=>abs((u-x)/w-.5)<.07)
 const notch=min(...upper.map(p=>(p[1]-y)/h))
 return notch>.04&&notch<.42&&difference(curve,guides[2],true)<.086?'heart':'free'
}

// Project onto one plane normal to the launch camera, not a unit sphere.
// This gives a constant 28 m of forward depth and preserves every drawn
// angle under perspective, even near the edge of an ultrawide screen.
export function skyPoint({eye,F,R,U,invl},[u,v]){
 const x=(2*u-1)*invl[0],y=(1-2*v)*invl[1]
 return [0,1,2].map(i=>eye[i]+skyDistance*(F[i]+x*R[i]+y*U[i]))
}
export function planBloom(path,view,source,form='white'){
 if(!view||path.length<2)return null
 const aspect=view.invl[0]/view.invl[1]
 const {total}=measure(path,aspect),{w,h}=bounds(path)
 if(total<.054||max(w*aspect,h)<.034)return null
 const uv=resampleInk(path,aspect,sparkCount,gap(path[0],path.at(-1),aspect)<.005*total)
 const shape=recognizeInk(path,aspect)
 const outline=path.map(q=>skyPoint(view,q))
 const points=uv.map(q=>skyPoint(view,q))
 const center=[0,1,2].map(i=>points.reduce((a,p)=>a+p[i],0)/points.length)
 return {uv,points,outline,center,shape,source:source.slice(),form,
   width:max(w*aspect,h)*view.invl[1]*2*skyDistance,
   right:Array.from(view.R),age:0}
}
