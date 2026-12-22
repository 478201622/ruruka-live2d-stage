// Festival props use the same depth pass and instancing buffers as the
// actors. No second world, DOM sprites or new point lights are required.
import {paint} from './water3d-mesh.js'
import {markers,within} from './water3d-stages.js'
import {distance} from './water3d-path.js'
import {clamp,weapon,nextHand,xyz} from './water3d-guns.js'
const {aqua,gold,ivory,ink,wood}=paint
const {min,max,cos,sin,PI,hypot}=Math
const warm=[2.17,1.22,.22],hot=[2.91,.17,.29],lilac=[.74,.43,2.52]
const hue=team=>team==null?warm:team?hot:aqua
const tau=2*PI
function lamp(d,g,x,y,z,c,k,t){
 const r=k*.182
 // Silk paper, brass ribs, eaves, suspension loop, tassel and a soft halo.
 d.ball(x,y,z,r,r,r*1.35,c,5)
 for(const j of [-1,1]){
  d.tube(x,y,z+j*r*1.17,r*.72,.05*k,ink)
  d.ring(x,y,z+j*r*1.09,r*.71,.012*k,gold,3,14)
 }
 for(let i=0;i<6;i++){
  const a=i*tau/6+t*.33,dx=r*cos(a),dy=r*sin(a)
  for(const j of [-1,1])d.rod([x+dx,y+dy,z],[x+.66*dx,y+.66*dy,z+j*1.08*r],.008*k,gold)
 }
 d.tube(x,y,z+r*1.38,r*.41,.07*k,gold,3)
 d.rod([x,y,z-r*1.3],[x+.034*sin(5*t),y,z-r*2.31],.024*k,[.7,.04,.1])
 d.ball(x,y,z-r*1.5,.035*k,.035*k,.035*k,warm,3)
 g.ball(x,y,z,r*1.38,r*1.38,r*1.63,[...c,.13],0)
}
function boundary(g,s,m,c,t){
 const {x,y,r,z}=m
 let prev
 for(let i=0;i<=40;i++){
  const a=i*tau/40,u=x+r*cos(a),v=y+r*sin(a)
  const q={x:u,y:v,z:s.area.height({x:u,y:v})}
  const point=xyz(q)
  point[2]+=.097
  if(prev&&hypot(...point.map((n,j)=>n-prev[j]))<.62)
   g.rod(prev,point,.027,[...c,.72+.18*sin(t*3+a*3)],0)
  prev=s.area.nav.valid(q)&&q.z>=m.low&&q.z<=m.high?point:null
 }
}
function path(d,s,t){
 const a=s.players[0],line=s.trail?.plan?.route
 const escort=s.trial?.id==='lantern'
 const course=escort?s.trial.line.slice(s.trial.index):null
 if(!line&&!course)return
 let p=line?a:s.trial.light,walk=0
 for(const q of line||course){
  const len=distance(p,q)
  if(len<.01)continue
  const x=(q.x-p.x)/len,y=(q.y-p.y)/len
  for(let k=.26;k<len;k+=.61){
   const u=p.x+x*k,v=p.y+y*k,z=s.area.height({x:u,y:v})+.118
   const c=sin((walk+k)*4-t*6)>0?warm:ivory
   for(const i of [-1,1])d.rod([u-y*i*.09,v+x*i*.09,z],[u+x*.125,v+y*.125,z],.014,c,0)
   if(walk+k>6.7)return
  }
  p=q;walk+=len
 }
}
function missionProps(d,g,s,t){
 const tr=s.trial
 const player=s.players[0]
 if(!tr||s.winner!==null)return
 for(const m of markers(s)){
  const {x,y,z}=m,c=hue(m.done?0:m.owner)
  if(m.light){
   const color=tr.stopper?hot:tr.here?aqua:warm
   lamp(d,g,x,y,z+1.23+.104*sin(t*3),color,1.42,t)
   g.ring(x,y,z+.16,.52,.026,[...color,.79])
   for(let j=0;j<10;j++)d.drop(x+.47*cos(j+t),y+.47*sin(j+t),z+.24+.42*((j*.31+t*.6)%1),.03,color)
  }else if(m.well){
   const u=z+1.07+.075*sin(2.7*t+x)
   lamp(d,g,x,y,u,c,.84,t)
   g.ring(x,y,z+.154,m.r+.149,.022,[...c,.74])
   if(tr.owners)for(let i=0;i<10;i++){
    const a=i*tau*.1,dot=i<tr.round/3.6*10
    d.drop(x+.27*sin(a),y+.27*cos(a),u-.44,dot?.036:.022,dot?c:ink)
   }
  }else{
   if(!m.done)boundary(g,s,m,c,t)
   const height=within(player,m)?2.45:1.91
   lamp(d,g,x,y,z+height+.083*sin(2.6*t),c,m.done?.41:.82,t)
   if(!m.done)for(let j=0;j<7;j++){
    const k=(j*.143+t*.56)%1,a=j*tau/7+t*.7
    g.drop(x+m.r*.8*cos(a),y+m.r*.8*sin(a),z+.22+k,.046,[...c,1-k])
   }
  }
 }
}
export function waterScreen(d,g,w,t){
 const {x,y,z,r,dx,dy}=w,c=hue(w.team)
 const at=(i,k=1)=>[x+dy*r*k*sin(i*tau/16),y-dx*r*k*sin(i*tau/16),z+r*k*cos(i*tau/16)]
 g.add('ball',[x,y,z],[dy*r,-dx*r,0],[.027*dx,.027*dy,0],[0,0,r],[...c,.29],4)
 for(let j=0;j<16;j++){
  const p=at(j)
  d.rod(p,at(j+1),.022,gold,3)
  if(!(j%2))g.rod([x,y,z],p,.019,[...ivory,.47])
  const u=at(j,(.0625*j+t*.56)%1)
  d.drop(...u,.028,c)
 }
 d.ball(x,y,z,.093,.093,.093,gold)
 for(let i=0;i<w.hp;i++)d.ball(x+dy*(i-1)*.17,y-dx*(i-1)*.17,z+r+.093,.062,.062,.062,c)
}
export function waterExtras(d,g,a,t,held){
 const {x,y,z}=a,c=hue(a.team)
 if(a.boost){
  const speed=max(.5,hypot(a.vx,a.vy))
  for(let j=0;j<11;j++){
   const u=(j*.091+t*2)%1
   d.drop(x-a.vx/speed*u*1.77+sin(j*3)*.24,y-a.vy/speed*u*1.77,z+.097+.26*sin(PI*u),.081*(1-u),aqua)
  }
 }
 if(a.snare)for(let j=0;j<14;j++){
  const v=t*2+j*2.4,r=.075+.035*cos(t*4+j)
  g.ball(x+.281*sin(v),y+.281*cos(v),z+.1+.024*j,r,r,r,[...lilac,.77],6)
 }
 if(a.primed||a.ladle||a.fill?.duration<1){
  const gun=held||weapon(a,nextHand(a),0,a.raise)
  const q=gun.outlet(0)
  if(a.primed)for(let j=0;j<7;j++){
   const k=j*tau/7+6*t
   d.drop(q.x+.104*cos(k),q.y+.104*sin(k),q.z+.05*cos(3*k),.041,lilac,4)
  }
  if(a.ladle||a.fill?.duration<1){
   const p=gun.point(-.16,.03,.16)
   d.rod(xyz(p),xyz(gun.point(.23,.027,.16)),.018,wood)
   d.tube(p.x,p.y,p.z,.078,.086,gold)
   d.tube(p.x,p.y,p.z+.043,.065,.01,aqua)
  }
 }
 if(a.pulse>0){
  const u=clamp(1-a.pulse/.77)
  const radius=a.item?.id==='flash'?9:a.item?.id==='chime'?7:1.3
  g.ring(x,y,z+.77+.49*u,.18+radius*u,.029,[...c,.81*(1-u)])
  if(a.item?.id==='flash')for(let i=0;i<26;i++){
   const theta=i*2.4,r=u*(3+.082*i)
   d.drop(x+r*cos(theta),y+r*sin(theta),z+.3+1.6*sin(i+u)**2,.056*(1-u),warm)
  }
 }
}
export function festivalProps(d,g,s,t){
 if(s.roam)return
 path(d,s,t);missionProps(d,g,s,t)
 for(const w of s.screens)if(w.hp>0)waterScreen(d,g,w,t)
 for(const a of s.players)waterExtras(d,g,a,t)
}
