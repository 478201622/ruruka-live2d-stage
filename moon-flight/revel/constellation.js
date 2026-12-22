// A written score for points of light. Curves are sampled by arc length,
// so a long, straight stroke reads with the same spacing as a curled wing.
import {mix,clamp,smooth} from '../sim.js'
import {tau,gold,milk,sea,ice,lilac,sakura} from './stagecraft.js'
const {sin,cos,abs,pow,hypot,PI,max,floor}=Math
export const lightCount=640
const amber=[3.82,.74,.103],coral=[3.46,.19,.37],green=[.47,2.72,1.07],pale=[1.15,2.26,3.38]
const blue=[.12,.41,3.52],haze=[.73,.31,2.28],rose=[3.5,.73,1.74]
const cycle=[gold,milk,ice,sea,green,lilac,rose,amber]
const lerp3=(p,q,t)=>[mix(p[0],q[0],t),mix(p[1],q[1],t),mix(p[2],q[2],t)]

function curve(n,fn){
  return Array.from({length:n+1},(_,i)=>fn(i/n))
}
function arc(cx,z,xr,zr,start=0,end=tau){
  return curve(50,u=>[cx+xr*cos(mix(start,end,u)),z+zr*sin(mix(start,end,u))])
}
function bezier(a,b,c,d){
  return curve(35,t=>{
    const s=1-t
    return [0,1].map(i=>a[i]*s*s*s+3*b[i]*s*s*t+3*c[i]*s*t*t+d[i]*t*t*t)
  })
}
function pen(){
  const paths=[]
  const draw=(pts,col=gold,y=0,bone='',weight=1)=>{
    const points=pts.map(([x,z,d])=>[x,d??y,z])
    const steps=[0]
    for(let i=1;i<points.length;i++){
      const [x,y,z]=points[i],[a,b,c]=points[i-1]
      steps.push(steps[i-1]+hypot(a-x,b-y,c-z))
    }
    const length=steps.at(-1)
    if(length>.001)paths.push({points,steps,col,length,weight,bone})
  }
  function distribute(){
    const total=paths.reduce((s,p)=>s+p.length*p.weight,0)
    const res=[]
    let offset=0
    for(const path of paths){
      const {points,steps,col,length,weight,bone}=path
      offset+=length*weight/total
      const n=Math.round(offset*lightCount)-res.length
      let k=1
      for(let i=0;i<n;i++){
        const ratio=(i+.16)/n,d=length*ratio
        while(k<steps.length-1&&steps[k]<d)k++
        const t=(d-steps[k-1])/(steps[k]-steps[k-1]||1)
        const p=lerp3(points[k-1],points[k],t)
        const color=typeof col==='function'?col(ratio):col
        res.push({p,color,bone,size:clamp(.68+weight*.32,.65,1.25)})
      }
    }
    return res
  }
  return {draw,distribute}
}
function strokeStar(cx,z,size,points=5){
  return curve(points*2,t=>{
    const a=PI/2+t*tau,r=size*(Math.round(t*points*2)%2?.415:1)
    return [cx+cos(a)*r,z+sin(a)*r]
  })
}

// I. A moon in a windblown nest of stars. The two orbits intersect
// visually but pass each other at different depths.
function moon(){
  const {draw,distribute}=pen()
  draw(arc(0,0,4.97,4.97,1.27,5.14),gold,-.34,'',1.65)
  draw(bezier([1.47,4.75],[-3.18,2.75],[-2.4,-3.42],[2.06,-4.53]),milk,-.34,'',1.48)
  draw(bezier([-.01,4.76],[-5.78,2.11],[-4.56,-3.22],[.69,-4.63]),amber,-.38)
  for(let j=0;j<2;j++){
    draw(curve(100,t=>{
      const a=tau*t,x=cos(a)*(j?11.24:10.6)
      return [x,1.57*sin(a)+x*(j?-.19:.253),3.24*sin(a)]
    }),j?sea:ice,0,'orbit',.68)
  }
  for(const [x,z,r] of [[2.59,1.1,2.41],[5.57,-1.73,1.11],[.99,-2.08,.69],[-7.52,4,.93],[8,3.34,.55],[-8.9,-3.8,.73]]){
    draw(strokeStar(x,z,r),r>2?milk:r>1?rose:gold,-1.28,'shimmer',1.21)
  }
  return distribute()
}

// II. A crane banking overhead. The flight feathers follow the shoulder
// with a delay toward the tips, on both the upstroke and the downstroke.
function flight(){
  const {draw,distribute}=pen()
  for(const sign of [-1,1]){
    const wing=(p,c=milk,y=0,k=1)=>draw(p.map(([x,z])=>[sign*x,z]),c,y,'wing',k)
    wing(bezier([.51,.41],[3.7,4.12],[7.26,1.59],[11.63,4.2]),milk,-.13,1.63)
    wing(bezier([1.02,.02],[4.35,3.14],[7.55,1.21],[11.29,4.03]),ice,.081,1.31)
    for(let i=0;i<7;i++){
      const q=i/6,x=11.6-q*7.8,z=3.99-3.22*Math.sqrt(q)
      const a=1+q*1.21,b=3.02+q*4.09
      wing(bezier([x,z],[x-.53,z-1.7],[b+1.1,-.57-q*1.02],[a,-.68-q*.45]),i%2===0?pale:ice,.5*sin(i*1.4)+.66,1)
    }
    wing(bezier([.52,-.62],[1.48,-1.95],[3.41,-2.8],[4.39,-4.08]),gold,.11,1.04)
    wing(bezier([.33,-1.36],[1.08,-2.36],[2.18,-3.05],[2.93,-4.74]),pale,0,.88)
    draw(bezier([sign*.15,1.3],[sign*.63,.15],[sign*1.37,.31],[0,-2.45]),milk,-1.12,'',1.2)
    draw(bezier([sign*.17,-1.79],[sign*.6,-2.91],[sign*1.06,-3.55],[sign*.69,-5.01]),coral,.58)
  }
  draw(bezier([0,1.15],[0,2.76],[-.38,3.23],[.75,3.65]),milk,-1.37,'',1.8)
  draw(arc(.94,3.55,.49,.39),coral,-1.37,'',1.36)
  draw([[1.18,3.69],[2.61,3.35],[1.12,3.36]],gold,-1.44)
  for(const [x,z,k] of [[-9,4,.67],[-7.4,5,.44],[9.08,-2.32,.93],[6.94,-3.36,.68]]){
    draw([[x-k,z+.35*k],[x,z],[x+.72*k,z+.56*k]],gold,2.22,'far')
  }
  return distribute()
}

// III. A scarlet junk and a full moon mirrored in the bay.
function sail(){
  const {draw,distribute}=pen()
  draw(arc(5.3,2.3,2.84,2.84),gold,1.8,'',1.4)
  draw(arc(5.3,2.3,2.53,2.53,-.3,3.51),milk,1.87)
  const ship=(p,c,y=0,k=1)=>draw(p,c,y,'boat',k)
  ship([[-8.17,-.05],[-6.71,-2],[-4.11,-2.8],[1.2,-2.8],[4.31,-2.13],[5.19,-1.08],[.84,-1.71],[-5.51,-1.03],[-8.17,-.05]],amber,-.86,1.4)
  ship([[-7.5,-.86],[-5.39,-1.9],[.27,-2.42],[4.49,-1.67]],gold,-.91)
  for(const [x,h,w] of [[-5.41,2.56,2.14],[-1.78,5.04,3.91],[1.91,2.3,1.89]]){
    ship([[x,-1.55],[x,h+.12]],milk,-.4)
    ship([[x,h+.12],[x+1.36,h+.35],[x+1.06,h+.04],[x+.24,h-.23]],gold,-.31,.85)
    ship(bezier([x-.07,h-.35],[x-w*.76,h-.78],[x-w,h*.34],[x-w,-.31]),rose,-.24,1.46)
    for(let j=0;j<6;j++){
      const a=j/5,z=h-.43-a*(h+.47)
      ship([[x,z],[x-w*(.26+.71*Math.sqrt(a)),z-.36*(1-a)]],j%2?amber:coral,-.3+.31*sin(a*PI))
    }
  }
  for(let i=0;i<5;i++){
    const x=(i%2?6:-6)+sin(i*8.7)*1.7
    draw(curve(50,t=>[x+(t-.5)*(12-i*1.25),-3.1-i*.5+.149*sin(t*16+i)]),i%2?sea:ice,-i*.43,'water',.83)
  }
  for(const [x,z] of [[-9.5,3.89],[8.98,.38],[10.35,1.53]]){
    draw([[x-.73,z+.27],[x,z],[x+.64,z+.47]],milk,.77,'far')
  }
  return distribute()
}

// IV. Stacked eaves, moon gates, windows on the tower blocks.
function towers(){
  const {draw,distribute}=pen()
  for(let j=0;j<4;j++){
    const z=-1.56+1.43*j,r=3.43-.56*j
    for(const k of [-1,1]){
      draw(bezier([0,z+1.24],[k*r*.41,z+.64],[k*r*.74,z+.12],[k*r,z+.57]),gold,-.36,'',1.28)
      draw([[k*r,z+.57],[k*r*.75,z],[0,z]],coral,-.36)
      draw([[k*r*.65,z],[k*r*.65,z-(j?.91:1.78)]],amber,-.22)
    }
  }
  draw([[0,4.02],[0,5.81]],milk)
  draw(strokeStar(0,5.09,.82,4),gold,-.52,'shimmer')
  draw(arc(0,-3.21,1.01,1.49,0,PI),milk,-.68)
  for(const side of [-1,1]){
    for(let j=0;j<4;j++){
      const x=side*(4.38+j*1.95),h=(side>0?[.38,2.22,4.49,1.05]:[1.32,3.07,1.66,2.76])[j]
      draw([[x-.7,-3.03],[x-.7,h],[x+.7,h],[x+.7,-3.03]],j%2?sea:ice,2.31-j*.13,'',.82)
      const rows=1+floor(h*.91)
      for(let k=0;k<rows;k++){
        const z=h-.51-.68*k
        draw([[x-.33,z],[x+.43,z]],k%3===1?gold:pale,2.2-j*.13,'shimmer',.81)
      }
    }
    for(let j=0;j<2;j++)draw(arc(side*6.45,-3.36,3.03+j*.47,1.46+j*.51,0,PI),j?gold:amber,-1.27)
  }
  draw([[-11.94,-3.31],[11.94,-3.31]],lilac,-1.28)
  for(let j=-5;j<=5;j++){
    draw([[2.07*j,-3.75],[2.07*j,-4.74-.74*cos(j*3.76)]],Math.abs(j)<2?amber:ice,-.86,'water',.74)
  }
  return distribute()
}

// V–VI. The blossom opens in layers, then lifts into a wheel of light.
function flower(last){
  const {draw,distribute}=pen()
  for(let layer=0;layer<3;layer++){
    const count=layer?10:5
    const radius=(last?[2.62,4.69,6.36]:[2.43,4.49,5.67])[layer]
    for(let i=0;i<count;i++){
      const a=tau*(i+layer*.53)/count+PI/2
      const color=(last?[milk,gold,amber]:[gold,rose,lilac])[layer]
      draw(curve(34,t=>{
        const d=sin(PI*t),r=radius*(.215+.785*d)
        const phi=a+(.28+.31*(1-layer/2))*cos(PI*t)*d
        return [r*cos(phi),r*sin(phi),1.28*layer-1.25-.84*d]
      }),i%3===1&&layer===2?(last?coral:ice):color,0,last?'crown':'petal',1.26-.19*layer)
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      draw(bezier([side*3.94,-4.17+i*.42],[side*9.04,-6.1+i],[side*7.61,2.16+i],[side*(12-i*.83),2.94+i*.85]),cycle[i+(last?4:1)],-.8+.64*i,'shimmer',.76)
    }
    draw(strokeStar(side*8.47,2.2,1.04,4),gold,-1.46,'shimmer')
    draw(strokeStar(side*10.16,-1.61,.57,4),milk,-1.16,'shimmer')
  }
  return distribute()
}

// Successive formations pair nearby lights once at load. Four local passes
// remove long crossings that would otherwise read as cuts in the skyline.
function distance(a,b){
  return (a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2
}
function pair(a,b){
  const r=b.slice(),n=r.length
  for(let k=0;k<4;k++){
    for(let j=0;j<n-1;j++){
      const p=a[j].p
      let cost=distance(p,r[j].p),best=j
      for(let l=j+1;l<n;l++){
        const next=distance(p,r[l].p)
        if(k===0){
          if(next<cost){cost=next;best=l}
        }else{
          const saved=cost+distance(a[l].p,r[l].p)-next-distance(a[l].p,r[j].p)
          if(saved>.001){
            const change=r[j];r[j]=r[l];r[l]=change
            cost=next
          }
        }
      }
      if(best!==j){const change=r[j];r[j]=r[best];r[best]=change}
    }
  }
  return r
}
let table
function score(){
  if(table)return table
  table=[moon()]
  for(const form of [flight(),sail(),towers(),flower(false),flower(true)])table.push(pair(table.at(-1),form))
  return table
}
function move(dot,t,beat,calm){
  let [x,y,z]=dot.p
  const q=calm?.19:1
  switch(dot.bone){
    case 'wing':{
      const w=abs(x)/12
      const lift=1.56*cos(t*3.12-.98*w)*w*q
      z+=lift;y+=w*1.81*lift
      break
    }
    case 'orbit':{
      const f=.16*sin(.76*t)*q
      const a=x*cos(f)-y*sin(f)
      y=x*sin(f)+y*cos(f);x=a
      break
    }
    case 'boat':
      z+=.071*x*sin(1.9*t)*q+.25*cos(1.87*t)*q
      break
    case 'far':
      x+=.88*sin(t)*q;z+=.33*sin(t*1.78+.5*x)*q
      break
    case 'water':
      z+=.158*cos(x*1.26+t*3.04)*q
      x+=.29*sin(3.2*z+t*1.71)*q
      break
    case 'petal':
    case 'crown':{
      const last=dot.bone==='crown'
      const a=(beat-32)*(last?.21:.15)*q
      const r=1+q*(.068*cos(PI*beat-y)+.011*sin(t*2.64))
      const nx=(x*cos(a)-z*sin(a))*r
      z=(x*sin(a)+z*cos(a))*r
      x=nx
      y+=.61*sin(t*2.2+z*.28)*q
      if(last)z+=1.19*q*smooth((beat-43.1)/3.31)
      break
    }
    case 'shimmer':
      z+=.19*cos(t*1.91+x*.37)*q
  }
  return [x,y,z]
}

// Blend the world-space paths, with a different lane in depth on each trip.
export function fleet(c){
  const all=score(),beat=c.playing?clamp(c.beat,0,48):0
  const page=clamp(floor((beat+1.34)/8),0,5)
  const u=page?smooth((beat+1.34-page*8)/3.12):1
  const a=all[max(0,page-1)],b=all[page]
  const time=c.playing?c.age:c.time
  const hush=c.calm?.17:1
  const finish=smooth((beat-46.23)/1.77)
  return b.map((d,i)=>{
    let p=move(d,time,beat,c.calm),color=d.color,size=d.size
    if(u<1){
      const from=a[i],v=clamp(u+.058*sin(i*8.37)*4*u*(1-u),0,1)
      const rise=4*v*(1-v)
      p=lerp3(move(from,time,beat,c.calm),p,v)
      p[1]+=rise*1.11*cos(i*1.97)*hush;p[2]+=rise*(.88+.56*sin(i*7.65))*hush
      color=lerp3(from.color,color,v)
      size=mix(from.size,size,v)
    }
    if(finish>0){
      const home=all[0][i]
      p=lerp3(p,move(home,c.time,0,c.calm),finish)
      color=lerp3(color,home.color,finish)
      size=mix(size,home.size,finish)
    }
    // Keep fixed identities for every member, including at page boundaries.
    const drift=.092*hush
    p[0]+=drift*sin(c.time*1.83+i*7.87)
    p[1]+=drift*1.5*cos(c.time*2.21+i*13.14)
    p[2]+=drift*sin(c.time*2.08+i*5.48)
    return {p,color,size}
  })
}
