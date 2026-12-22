// One control signal per valve. The jets are evaluated directly from the
// score and press ages, so seeking, pausing and replay need no particle state.
import {smooth,blend,mix} from '../sim.js'
import {gate} from './stagecraft.js'
const {PI,cos,sin,min,max,abs,sqrt}=Math
export const gravity=9.81
export const moon=[1.865,2.894,3.359],brass=[1.638,.623,.129],peach=[2.93,.864,.413]
export const gold=[3.188,1.788,.604],lagoon=[.033,1.206,1.87],azure=[.177,.628,2.167]
export const turquoise=[.035,2.036,1.682],blush=[2.658,.377,1.126],violet=[1.157,.525,2.907]
export const colors=[azure,lagoon,turquoise,[.752,2.134,1.321],gold,peach,blush]
const nozzles=colors.map((_,i)=>[(i-3)*2.16,(i-3)**2*.1-.665,.191])
const edge=(t,a,b)=>smooth((t-a)/(b-a))

// Travel in real seconds between the nozzle and the pool. Vertical motion
// uses the same gravitational acceleration on both sides of the crest.
export function parabola(start,end,crest){
  const rise=sqrt(2*max(0,crest-start[2])/gravity)
  const fall=sqrt(2*max(0,crest-end[2])/gravity)
  const duration=rise+fall
  const path=t=>{
    const u=t/duration
    return [mix(start[0],end[0],u),mix(start[1],end[1],u),crest-gravity*(t-rise)**2*.5]
  }
  return {rise,duration,path}
}
function note(c,b,index){
  let level=0,flash=0,hit=0
  if(c.playing&&c.beat>=0&&c.beat<48)for(const v of c.jets||[]){
    if(v.index!==index||v.level<=0)continue
    const t=b-v.beat
    if(t<0||t>v.span)continue
    const rise=min(.522,.346*v.span)
    const pulse=gate(t,0,rise,rise+.163*(v.span-rise),v.span)
    level=max(level,v.level*pulse)
    flash=max(flash,v.level*(1-edge(t,.039,.437)))
  }
  for(const q of c.touches||[]){
    if(q.kind!=='jet'||q.index!==index||q.age<0||q.age>2.16)continue
    const t=q.age
    const f=gate(t,0,.358,.568,1.722)
    hit=max(hit,f)
    flash=max(flash,1-edge(t,.016,.281))
  }
  return {level,flash,hit}
}
export function arrangement(c){
  const playable=c.playing&&c.beat>=0&&c.beat<48
  const b=playable?c.beat:0
  const speed=c.calm?.581:1,t=c.time*speed
  const score=gate(b,0,1.63,46.26,48)
  const canon=gate(b,6.658,8.377,14.438,16.305)
  const bloom=gate(b,14.557,16.791,22.019,24.568)
  const nocturne=gate(b,22.752,25.312,30.377,32.947)
  const sweep=gate(b,30.754,32.574,34.517,36.243)
  const finale=gate(b,33.657,36.24,44.796,47.871)
  const high=gate(b,41.145,43.789,45.467,47.762)
  let secret=0
  for(const q of c.touches||[])if(q.kind==='jet'&&q.secret){
    secret=max(secret,gate(q.age,.048,1.393,2.958,4.679))
  }
  const base={
    b,t,speed,score,canon,bloom,nocturne,sweep,finale,high,secret,
    first:gate(b,0,1.791,6.371,8.778),rich:max(finale,secret)
  }
  const rows=nozzles.map((p,index)=>{
    const {level,flash,hit}=note(c,b,index),j=index-3
    const hum=.117*sin(1.273*t-.86*j)+.093*sin(2.284*t+1.24*j)
    const chord=score*(.226+.196*sin(PI*b*.5-.528*j))+.185*canon+.149*bloom+.516*finale
    const idle=1.347+.277*(3-abs(j))+.224*(index%2)+hum
    const touch=hit*(4.114+.287*cos(j))
    const lead=level*(3.676+finale*.637)
    const swell=secret*(2.683+.93*cos(2.23*t+.698*j))
    const height=min(7.647,idle+(.341+.659*speed)*(chord+max(lead,touch,swell)+.313*min(lead,touch)))
    const pressure=max(level,hit,.869*secret)
    const angle=.038*sin(2.518*t+j)+speed*(.071*bloom*j/3+.056*nocturne*sin(.932*b))
    const top=[p[0]+angle*height,p[1]+height*.035*sin(1.597*t+1.522*j),p[2]+height]
    const lamp=max(pressure,flash)
    const tint=blend(colors[index],moon,.116+.177*flash)
    const shade=blend(lagoon,colors[index],.512+.448*lamp)
    return {index,p,top,height,pressure,flash,hit,lamp,tint,shade}
  })
  return {...base,rows}
}

// The accompaniment consists of separate inclined pipes. The positions
// beneath a travelling stream remain fixed at water level until it lands.
export function accompaniment(m){
  const {b,t,first,canon,bloom,nocturne,sweep,finale,high,secret,speed}=m
  const arcs=[]
  let nozzle=0
  function arc(x,y,u,v,h,f,r,c){
    // Reserve a stable phase for every outlet, even while its valve is shut.
    const seed=nozzle++
    if(f<=.009)return
    const a=[x,y,.084],d=[mix(x,u,f),mix(y,v,f),.049]
    const crest=.119+h*f*(.629+.371*speed)
    arcs.push({a,d,f,r:r*(.491+.509*f),c,seed,...parabola(a,d,crest)})
  }
  // Small answering arches breathe between pairs of keys at rest.
  for(let j=0;j<6;j++){
    const x=(j-3)*2.16
    const v=.619+.179*sin(t*1.487+j*.956)
    const f=max(.963*(1-m.score),.864*first)
    arc(x,.493,x+2.16,.493,v+.534*first,f,.042,blend(colors[j],moon,.231))
  }
  for(const e of [-1,1]){
    const wash=e<0?turquoise:violet
    const stage=first
    for(let i=0;i<3;i++){
      const d=.063*sin(t*1.884+i)
      arc(e*(7.09+.293*i),1.377,e*(1.116+.834*i),1.296,2.776-.43*i+d,stage,.056,i===1?moon:wash)
    }
    // Eight-bar exchanges. Water from opposing banks crosses a metre apart.
    for(let i=0;i<3;i++){
      const k=.5+.5*sin(b*PI*.53+i*1.52)
      arc(e*(7.3-2.213*i),1.373+.553*e,e*(2.169-2.161*i),.934+.414*e,3.484+1.521*k,canon,.081,i===1?moon:wash)
      arc(e*(2.169-2.161*i),2.404+.534*e,e*(7.3-2.213*i),2.557,2.296+1.449*(1-k),canon,.049,colors[3+e*i])
    }
    // Broad flared fans, like the ribs of a seashell in profile.
    for(let i=0;i<6;i++){
      const h=6.574-i*.719+.266*cos(.534*b+i*.36)
      const f=max(bloom,sweep*.824)
      arc(e*(.239+.191*i),1.64,e*(3.432+.852*i),2.94-.46*i,h,f,.059,i%2?peach:blush)
    }
    // The slow section moves the crests through a row of tilted nozzles.
    for(let i=0;i<6;i++){
      const x=e*(.675+i*1.177)
      const theta=t*1.563-.636*i*e
      arc(x,2.884,x+.934*sin(theta),1.711,2.936+1.297*cos(theta),nocturne,.074,i%2?azure:turquoise)
    }
    // Crossed vaults clear the centre. Fold a second set outwards on the
    // last chord, then leave the final octave alone at the waterline.
    for(let i=0;i<3;i++){
      arc(e*(7.825-.265*i),2.563+.434*e,-e*(1.483+1.486*i),2.968-.464*e,
        6.84-.672*i+.154*sin(t*2.69+i),finale,.084,i===0?gold:i===1?wash:blush)
      arc(e*(4.186+.379*i),.352,e*(7.892-.09*i),.904-i*.563,3.78-.58*i,high,.064,i%2?peach:gold)
    }
  }
  // A live seven-note flourish raises a prismatic arcade. It also works
  // outside the concert, and repeated touches never multiply the geometry.
  for(let i=0;i<7;i++){
    const e=i%2?1:-1,x=7.442-i*.557
    arc(x*e,1.512+.282*i,-x*e,1.463+.313*i,7.279-.537*i,secret,.087,colors[6-i])
  }
  return arcs
}
