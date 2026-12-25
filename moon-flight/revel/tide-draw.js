import {coords,dist,flat,smooth} from '../sim.js'
import {star,inView,tau} from './stagecraft.js'
import {scale} from './pavilions.js'
import {shop,gold,cream,pink,ice,paper,ink} from './market-craft.js'
import {tideSite,tideWorld,tideLocal,tidePoint,tideFloor,sandHeight,slopeStart,slopeEnd} from './tide-sites.js'
import {drawSand} from './tide-surface.js'
import {drawGangway} from './tide-bridge.js'

const {cos,sin,PI,abs,max}=Math
const seaward={origin:[0,-72,0],yaw:-9}
const seaGlass=[.097,1.737,1.494],moon=[.469,1.331,2.246],violet=[.917,.597,2.238]
const colours=[ice,pink,violet,seaGlass,moon]
const edge=[.204,.821,1.143],pearl=[1.347,1.516,2.129]
const centre=tideWorld(31.44,.85,.12),landing=tideWorld(21.76,0,1.17)
const shells=tideSite.shells.map((shell,i)=>({...shell,n:i,local:tideLocal(shell.p)}))

// Each fan has two concave porcelain valves and a bright sand crystal
// inside. The central landmark and the pick point share the same height.
function scallop(s,q,taken,eye,open){
 const [u,v,ground]=q.local,i=q.n,c=colours[i]
 const show=smooth((open-.103-.026*i)/.511)
 if(show<.096)return
 const h=ground-.59*(1-show)
 const dir=Math.atan2(v,u-25)+.152*sin(i*3.68),a=cos(dir),b=sin(dir)
 const p=(x,y,z)=>[u+y*a-x*b,v+x*a+y*b,h+z]
 const t=s.t+i*1.694
 const age=taken?.age??0,amount=taken?1-smooth(age/.389):1
 const edgeCount=s.low?10:30
 if(amount>.03)for(const lid of [false,true]){
   const out=lid?.37:.437
   const swing=lid?1.286+.092*sin(t*1.931):.06
   const petal=(j,r)=>{
     const theta=(j/edgeCount-.5)*2.014,z=cos(theta)
     const ray=out*r*amount*(.997-.017*cos(j*tau*7/edgeCount))
     const y=.133-ray*z*cos(swing)
     const ripple=.008*amount*r*cos(j*tau*7/edgeCount)
     return p(.917*ray*sin(theta),y,.025+ray*z*sin(swing)+ripple+.041*r*r)
   }
   for(let j=0;j<edgeCount;j++){
     const k=.74+.137*sin(j*tau*7/edgeCount)
     const base=petal(j,0),l=petal(j,.58),r=petal(j+1,.58),x=petal(j,1),y=petal(j+1,1)
     s.tri(base,l,r,scale(lid?c:edge,k*.644))
     const f=petal(j,.89),g=petal(j+1,.89)
     s.quad(l,r,g,f,scale(lid?pearl:c,k))
     s.quad(f,g,y,x,scale(lid?c:pearl,k))
     s.line(x,y,.006,cream)
     if(!s.low&&j%3===1)s.line(base,x,.003,j%2?gold:paper)
   }
 }
 const spin=.17*sin(t*1.594),z=.217+.023*sin(t*2.543)+.87*smooth(age/.833)
 const o=p(0,-.116,z),r=.15*(1+.079*sin(t*3.13))*(1-smooth(age/1.059))
 if(r<.001)return
 const azimuth=Math.atan2(eye[1]-o[1],eye[0]-o[0])+.173*sin(1.712*t)
 const pitch=Math.atan2(eye[2]-o[2],flat(o,eye))+.131*sin(.817*t)
 const jewel=(x,y,z)=>[o[0]-x*sin(azimuth)+cos(azimuth)*(y*cos(pitch)-z*sin(pitch)),
   o[1]+x*cos(azimuth)+sin(azimuth)*(y*cos(pitch)-z*sin(pitch)),o[2]+y*sin(pitch)+z*cos(pitch)]
 const tip=jewel(0,.054,0),back=jewel(0,-.061,0)
 const outer=j=>{
   const angle=spin+j*tau/10+PI*.5
   const d=j%2?r*.45:r
   return jewel(d*cos(angle),0,d*sin(angle))
 }
 for(let j=0;j<10;j++){
   const x=outer(j),y=outer(j+1)
   s.tri(tip,x,y,j%2?gold:cream)
   s.tri(back,x,y,j%2?paper:gold)
   if(!s.low)s.line(x,y,.006,gold)
 }
 s.glow(o,3.946*r,c,.476*show)
 s.glow(tip,2.31*r,gold,.583*show)
 if(s.far)return
 for(let j=0;j<(s.low?5:12);j++){
   const f=(s.t*.477+j*.347)%1
   const spin=j*1.748+2.92*f-t*.623
   const pt=p(.262*cos(spin),.211*sin(spin),.062+.673*f+.42*age)
   const size=(.023+.021*(j%3===0))*sin(PI*f)*(1-age*.74)*show
   if(size<.002)continue
   star(s,pt,size,j%3?cream:c,1,.3*sin(t+j),.261,4,[[0,1,0],[0,0,1]])
   s.glow(pt,size*3.621,c,.429)
 }
 s.flush(0)
 for(let j=0;j<28;j++){
   const rim=t=>{
     const k=.431+.041*cos(1.681*s.t+i)+.079*age
     const x=u+k*cos(t),y=v+k*sin(t)
     return [x,y,sandHeight(x,y)+.018]
   }
   if(j%7<2)continue
   const a=s.t*.447+j*tau/28
   s.line(rim(a),rim(a+.22),.009,c,.71*amount*show)
 }
 s.flush(2)
 s.disk([u,v,h+.019],[.304,0,0],[0,.366,0],ink,.58*amount)
 s.flush(1)
}

// Low rocks mark the outside of the foam. Nothing rises within the walking
// limit, or on the existing path to the red wheel south of the sand.
function littoral(s,tide){
 const colour=[.034,.071,.119]
 for(let i=0;i<9;i++){
   const a=i*.691+.34
   if(abs(a-PI)<.54)continue
   const [x,y]=tidePoint(a,1.032)
   const lift=.213*(1-tide.open)
   const r=.176+.091*cos(18.31*i)
   s.ball([x,y,.031-lift],[r,.814*r,.61*r],colour,7)
   if(!s.low){
     s.ball([x-.199,y+.138,.023-lift],[r*.73,r*.701,.046],colour,6)
     s.ball([x-.102,y-.161,.06-lift],[.101,.094,.081],scale(colour,1.42),6)
   }
 }
 if(s.far)return
 for(let i=0;i<(s.low?23:68);i++){
   const a=2.39996*i+.032*sin(s.t*.529+i*2.94)
   const u=(.481*s.t+.618*i)%1
   const [x,y]=tidePoint(a,.851+.128*u+.032*cos(a*7-s.t))
   const z=max(sandHeight(x,y),.041)+.083*sin(PI*u)**3
   const q=[x,y,z],h=.021*sin(PI*u)*tide.open
   if(h>.001){
     star(s,q,h,moon,1,a)
     s.glow(q,.111,ice,.66*sin(PI*u))
   }
 }
}

// Trail markers in the common venues layer use the untouched city. Lift the
// local segment to follow this temporary surface while the tide is out.
function tideTrail(s,path){
 if(!path?.length)return
 let walked=0
 for(let i=1;i<path.length&&walked<14;i++){
   const a=tideLocal(path[i-1]),b=tideLocal(path[i]),d=flat(a,b)
   for(let f=.47;f<d&&f+walked<14;f+=.7){
     const u=a[0]+(b[0]-a[0])*f/d,v=a[1]+(b[1]-a[1])*f/d
     const deck=u>=slopeStart&&u<slopeEnd&&abs(v)<.91
     if(!deck&&(u<24||u>39||abs(v)>9.1))continue
     const z=deck?tideFloor(u,v):sandHeight(u,v)
     if(z<.087)continue
     s.disk([u,v,z+.043],[.121,0,0],[0,.121,0],[1.6,1.1,.41],.573+.174*cos(s.t*4-f*2))
   }
   walked+=d
 }
 s.flush(2)
}

function shadows(s,frame){
 const w=frame.walk
 if(!w||frame.hideVisitor||frame.photo?.landscape)return
 const [u,v,h]=tideLocal(w.p)
 const onBridge=u>slopeStart-.021&&u<slopeEnd&&abs(v)<.921
 if(!onBridge&&(u<24||u>39||abs(v)>9||abs(h-sandHeight(u,v))>.043))return
 const floor=onBridge?tideFloor:sandHeight
 const shade=([x,y],a,b,alpha)=>{
   const dx=(floor(x+a,y)-floor(x-a,y))*.5,dy=(floor(x,y+b)-floor(x,y-b))*.5
   s.disk([x,y,floor(x,y)+.023],[a,0,dx],[0,b,dy],ink,alpha)
 }
 shade([u,v],.442,.367,.58)
 for(const k of w.steps||[])if(!k.u){
   const foot=tideLocal(coords(w.p,w.yaw,k.forward,-k.lateral))
   shade(foot,.134,.102,.69)
 }
 s.flush(1)
}

export function drawTide(g,frame){
 const {tide,calm,light}=frame
 if(!tide)return
 const v=g.view,d=dist(v.eye,centre)
 const sand=d<(v.mirror?19:66)&&inView(v,centre,10.16)
 const ramp=dist(v.eye,landing)<(v.mirror?22:61)&&inView(v,landing,6.21)
 if(!sand&&!ramp)return
 if(sand)drawSand(v,frame)
 const far=v.mirror||d>25
 const s=shop(g,seaward,tide.time*(calm?.313:1),far||d>14||light&&!frame.photo,far,calm)
 if(ramp)drawGangway(s)
 if(sand){
   littoral(s,tide)
   for(const q of shells){
     const taken=tide.picked.find(e=>e.shell.id===q.id)
     if(!taken&&!tide.shells.some(e=>e.id===q.id))continue
     if(inView(v,q.aim,1.251))scallop(s,q,taken,tideLocal(v.eye),tide.open)
   }
 }
 s.flush(0)
 if(!v.mirror)shadows(s,frame)
 if(!v.mirror&&!frame.photo)tideTrail(s,frame.walk?.path)
 s.finish()
}
