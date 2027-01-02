import {add,blend,dist,smooth} from '../sim.js'
import {diving,glide,throughWater,wake} from './pond-swim.js'
import {fish} from './whale.js'
import {inView,wave,gold,ice,milk,sea,star,tau,Z} from './stagecraft.js'
import {coatFor,drawGoldfish,drawFriend} from './pond-fish.js'
import {lanternPose} from './pond-scene.js'
import {drawScoopStall} from './pond-stall.js'
import {shoalLights} from '../fishing/sky-lights.js'
import {drawTank} from './pond-tank.js'
import {drawShore} from '../fishing/shore.js'
const {cos,sin,PI}=Math
const water=[.025,.314,.407],peach=[2.62,.419,.233]
const current=(bank,x,y,z=0)=>add(bank.aim,[x,y,z])

// The pier ends at y=63.75. The water between it and the rocks is free
// through y=69.5. Hold even the tips of the longest fins inside that cove.
const entryTime=1.03
const entryPoint=bank=>[bank.aim[0]+.316,64.919,0]
export function riverPose(bank,i,count,t,near,release,tempo=1){
  const path=u=>{
    const time=t+u*tempo,angle=time*.446+tau*i/count+.123*sin(.61*time+i)
    const far=[1.476*sin(angle),.359+1.192*cos(angle),0]
    const close=[1.291*sin(angle),-.462+.62*cos(angle),0]
    const approach=release?near*(1-smooth((release.age+u-1.06)/2.5)):near
    const p=current(bank,...blend(far,close,approach))
    const surface=diving(time/(6.93+.122*i),i*.371+.094)
    p[2]=-.196-(.496-.117*approach)*(1-surface)
    if(!release)return p
    // One continuous throw, then drag slows the fish below the ripples.
    // It turns under the surface before swimming up to join the school.
    const age=release.age+u,after=age-entryTime
    const start=[bank.p[0]+.54,63.677,bank.p[2]+.236]
    const travel=after<0?after:.437*(1-Math.exp(-after/.437))
    const drop=blend(start,entryPoint(bank),1+travel/entryTime)
    const speed=start[2]/entryTime+.921
    drop[2]=after<0?start[2]*(1-age/entryTime)+.921*age*(1-age/entryTime)
      :-.736*(1-Math.exp(-speed*after/.736))
    return blend(drop,p,smooth((age-1.56)/2.31))
  }
  const plunge=release?1-smooth((release.age-1.26)/.61):0
  const q=glide(path,.433+.548*plunge,.168,.232,release&&{age:release.age,step:.4})
  return {...q,wash:.061+.921*smooth((.137-q.p[2])/.954)}
}

function lotus(g,o,r,t,c){
  const p=(a,s,h)=>add(o,[r*s*cos(a),r*s*sin(a),r*h])
  for(let i=0;i<8;i++){
    const a=t+.125*tau*i
    const left=p(a-.499,.601,.114),right=p(a+.499,.601,.114)
    const tip=p(a,1,.633),heart=p(a,.382,.366)
    g.tri(o,left,tip,c);g.tri(o,tip,right,milk)
    g.tri(left,tip,heart,c);g.tri(right,tip,heart,blend(c,milk,.376))
  }
  g.lantern(add(o,Z,r*.53),r*.244,gold,0,true)
}

// The two folded lights float at the edges of the gallery's fishing view.
const stallLamps=[[-40.18,44.26,.061],[-41.64,48.42,.061]]
function drawScoopLamps(g,t){
  for(const [i,p] of stallLamps.entries()){
    if(dist(g.view.eye,p)>18||!inView(g.view,p,.57))continue
    const a=t*.57+3.09*i,hue=i?sea:peach
    const o=add(p,[.023*cos(a),.027*sin(a),.009*sin(t*2+i)])
    lotus(g,o,.178,.31*sin(a*.537)+i,hue)
    g.flush(0)
    g.glow(add(o,Z,.124),.362,gold,.516)
    g.disk(p,[.442,0,0],[0,.442,0],hue,.051)
    wave(g,p,.231+.031*sin(a*2),.0045,hue,.243,26)
    for(let j=0;j<5;j++){
      const u=(j/5+t*.168)%1
      const spark=add(o,[.258*cos(j*4+a),.237*sin(j*4+a),.164*u+.032])
      g.glow(spark,.058,j%2?hue:gold,.752*sin(PI*u))
    }
    g.flush(2)
  }
}

function drawBank(g,frame,t,low){
  const {pond,release,sites:{bank}}=frame.pond
  const interest=pond.bag?1:release?1-smooth((release.age-1.06)/2.5):0
  const proximity=smooth((6.1-dist(frame.walk.p,bank.p))/4.431)
  const near=interest*proximity
  const shoal=[]
  // The original small bay fish lead the visitor to the water, even on
  // their first catch. They are dimmer and smaller than a released fish.
  for(let j=0;j<(low?4:7);j++){
    const a=t*.817+j*2.183,x=.483*sin(a*.358)+.28*sin(a)
    const o=current(bank,x+(j%2?-.73:.24),1.91-near*2.583+.42*cos(a),.013)
    fish(g,o,[cos(a),-sin(a),.01],.178,j%2?sea:milk,sin(t*7+j))
    shoal.push(o)
  }
  const friends=[],project=throughWater(g.view.eye)
  // Show only two recent rod catches here. Older individuals can still be
  // called by ID at the parade. Keep the just-released one in the shot.
  const visitors=pond.river.filter(f=>f.kind&&f.id!==release?.fish.id).slice(release?.fish.kind?-1:-2)
  if(release?.fish.kind)visitors.push(release.fish)
  const river=visitors.length?[...pond.river.filter(f=>!f.kind),...visitors]:pond.river
  for(const [i,f] of river.entries()){
    const recent=f.id===release?.fish.id?release:null
    const q=riverPose(bank,i,river.length,t,recent?proximity:near,recent,frame.calm?.425:1)
    q.mark=f.mark
    // Only the brief airborne portion casts a reflection. The underwater
    // fish are seen through the main surface, never duplicated below it.
    if(g.view.mirror&&q.p[2]<.073)continue
    if(!g.view.mirror)q.project=project
    drawGoldfish(g,q.p,q.dir,f.cm?.33+f.cm*.007:.515,f.species,t+i,low,q)
    friends.push({...q,hue:coatFor(f.species).glaze})
  }
  for(const e of [-1,1]){
    const o=current(bank,e*1.997,-.318,.031+.017*sin(t*2+e))
    lotus(g,o,.251,t*.082+e,e>0?peach:sea)
    lotus(g,current(bank,e*1.68,1.532,.044),.158,-t*.136,e>0?sea:peach)
  }
  g.flush(0)
  for(const o of shoal)g.glow(o,.138,sea,.346)
  for(const e of [-1,1]){
    const p=current(bank,e*1.997,-.318,.183)
    g.glow(p,.448,gold,.78)
    g.glow(current(bank,e*1.68,1.532,.123),.24,milk,.687)
    wave(g,current(bank,e*1.997,-.318),.31+.094*sin(t*2.15),.0085,sea,.36,22)
    for(let j=0;j<6;j++){
      const u=(j/6+t*.21)%1
      g.glow(add(p,[.27*sin(t*1.91+j),.075*cos(t*1.49+j),.654*u]),.083,
        j%2?gold:sea,.819*sin(u*PI))
    }
  }
  for(const [i,q] of friends.entries()){
    if(g.view.mirror)continue
    const {p,hue}=q,light=1-q.wash
    const o=project(p)
    if(p[2]<0){
      g.disk(o,[.454,0,0],[0,.318,0],hue,.048*light)
      wake(g,q,t+i*.382,.515,0,project)
    }
    g.glow(add(o,Z,.026),.211,hue,.174*light)
  }
  for(let j=0;j<4;j++){
    const u=(t*.357+j*.25)%1
    wave(g,current(bank,.79*sin(11*j),-.58+sin(j*5)*.627),.512*u,.005,water,(1-u)*.788,19)
  }
  if(release){
    const u=release.age-entryTime,p=add(entryPoint(bank),Z,.083)
    if(u>=0&&u<2.9){
      for(let i=0;i<3;i++){
        const v=(u-i*.222)/2.30
        if(v>0&&v<1)wave(g,p,.151+1.024*smooth(v),.018,i===1?gold:sea,1-v,29)
      }
      for(let j=0;j<(low?10:24);j++){
        const v=u/(1.11+.23*sin(j*31)),a=j*2.414
        if(v>=1)continue
        const o=add(p,[.826*v*sin(a),.826*v*cos(a),2.76*v*(1-v)*(.592+.38*sin(j*3))])
        g.glow(o,.163,j%2?gold:ice,.874*(1-v))
        if(j%3===0)star(g,o,.044,milk,1-v,t+v*1.86)
      }
    }
  }
  g.flush(2)
}

function reunion(g,call,calm,low){
  const q=lanternPose(call,calm)
  if(q.scale<.002||dist(g.view.eye,q.p)>35||!inView(g.view,q.p,2))return
  drawFriend(g,q,call.fish,low?0:2)
  if(g.view.mirror)return
  const hue=coatFor(call.fish.species).glaze
  const scale=q.scale/.052
  const t=call.age
  for(let i=0;i<(low?7:19);i++){
    const u=(.426*t+i*.1268)%1
    const p=lanternPose({...call,age:Math.max(0,t-u*.67)},calm).p
    const o=add(p,[.49*sin(i*27+t),.396*cos(i*2.77+t),.654*u-.189])
    const k=sin(PI*u)*scale
    g.glow(o,.118,i%2?gold:hue,.627*k)
    if(i%4===0)star(g,o,.04*k,milk,k,t+i*.725)
  }
  g.flush(2)
}

export function drawPond(g,frame,t){
  drawShore(g,frame,t)
  const {sites,call}=frame.pond
  const v=g.view,low=frame.light||v.mirror
  const time=frame.calm?t*.425:t
  shoalLights(g,frame.shoal,low)
  drawScoopLamps(g,time)
  for(const key of ['stall','bank','tank']){
    const aim=sites[key].aim,r=key==='bank'?3.72:1.96,d=dist(aim,v.eye)
    if(d>(v.mirror?15:key==='bank'?32:24)||!inView(v,aim,r))continue
    const simple=low||d>9
    if(key==='stall')drawScoopStall(g,add(aim,Z,-.72),time,simple)
    if(key==='bank')drawBank(g,frame,time,simple)
    if(key==='tank')drawTank(g,frame.pond,time,simple,frame.calm?.425:1,frame.range?.bell)
  }
  if(call)reunion(g,call,frame.calm,low)
}
