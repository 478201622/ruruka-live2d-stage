// Shore anchors are on the walkable side of the rail. Aim points are in
// open water, separate from the returning-lantern trail and the ferry market.
import {random,dist,rad,smooth} from '../sim.js'
import {inView,space,tau} from '../revel/stagecraft.js'
import {riverNotes} from './boats.js'

const moorings=[
 ['river','月读川床',50.64,-11.6,198,51.48,-15.22,170],
 ['glow','表参道',4.31,-21.89,153,7.36,-23.65,125],
 ['river','川床东岸',63.89,-8.5,-36,61.21,-6.95,-60]
]
export function riverBoats(city,seed,season){
 const rng=random(seed),pool=[...riverNotes]
 const count=season==='tanabata'||rng()<.48?3:2
 return moorings.slice(0,count).map(([shore,place,x,y,yaw,u,v,facing],i)=>({
   id:'letter.'+i,shore,place,p:[x,y,city.height(x,y)],yaw,aim:[u,v,1.42],facing,
   phase:rng()*tau,note:pool.splice(Math.floor(rng()*pool.length),1)[0],
   name:'河畔纸船',verb:'读漂流纸船'
 }))
}

const {sin,cos,PI}=Math
const paper=[1.78,1.275,.79],silk=[2.14,1.866,1.33],fold=[.901,.577,.382]
const plum=[.454,.051,.087],lacquer=[1.376,.082,.066],gold=[2.43,1.218,.343],rim=[3.17,2.101,.857]
const shade=[.041,.167,.199],teal=[.065,.445,.436],mist=[.36,1.51,1.384]
export function boatPose(site,t,calm=false,flight=0){
 const s=site.phase,m=calm?0:1,h=site.facing*rad,a=t*.77+s
 const travel=flight*2.58,drift=m*.181*sin(a)+.21*sin(flight*PI)
 const d=m*.103*cos(a*.86)+travel
 const x=site.aim[0]+drift*cos(h)+d*sin(h),y=site.aim[1]-drift*sin(h)+d*cos(h)
 const z=.048+m*.021*sin(a*2.86)
 return {p:[x,y,z],yaw:site.facing+11*sin(s)+m*8.7*sin(a*.72)+flight*43,
   pitch:calm?0:.044*sin(a*1.84),roll:calm?0:.062*cos(a*2.69),aim:[x,y,z+.264]}
}

// Four folded flanks, a raised centre crease and an actual open well on
// either side. All facets share the same rocking frame, also in reflections.
function paperHull(g,at,reply,far){
 const inside=reply?plum:shade,edge=reply?lacquer:teal
 const peak=at(0,0,.592)
 for(const side of [-1,1]){
   const end=a=>at(a*.74,0,.371)
   const mid=at(0,side*.298,.214),low=at(0,side*.122,-.053)
   const gutter=at(0,side*.126,.053)
   for(const k of [-1,1]){
     const tip=end(k),elbow=at(k*.446,side*.084,.022)
     const wing=at(k*.262,side*.178,.103)
     const base=at(k*.42,0,.063)
     g.tri(gutter,peak,base,k===side?paper:silk)
     g.tri(wing,elbow,tip,fold)
     g.tri(wing,mid,tip,k===side?paper:silk)
     g.tri(wing,low,mid,k===side?silk:paper)
     g.tri(wing,low,elbow,fold)
     g.tri(gutter,low,elbow,inside)
     g.tri(base,tip,elbow,edge)
     g.tri(gutter,base,elbow,inside)
     g.line(tip,mid,.013,gold)
     g.line(tip,elbow,.008,inside)
     if(!far){
       g.line(peak,base,.006,rim)
       g.line(wing,mid,.006,fold)
       g.line(wing,tip,.006,edge)
       g.line(elbow,low,.01,inside)
       g.line(mid,low,.009,edge)
     }
   }
   const seal=(x,z)=>at(x,side*(.128-.233*(z-.053)),z)
   // The gold rim of the wax seal catches the light above the hull.
   const diamond=(r,c)=>g.quad(seal(0,.349+r),seal(r,.349),seal(0,.349-r),seal(-r,.349),c)
   diamond(.102,gold)
   if(!far){
     const mark=(x,z)=>at(x,side*(.136-.233*(z-.053)),z)
     g.quad(mark(0,.429),mark(.078,.349),mark(0,.269),mark(-.078,.349),edge)
     g.line(mark(-.042,.349),mark(.042,.349),.01,rim)
     g.line(mark(0,.295),mark(0,.402),.01,rim)
   }
 }
 g.flush(0)
}

function sparkle(g,p,scale,tint,alpha,far){
 g.glow(p,scale*2.67,tint,.33*alpha)
 if(far)return
 const tip=(u,v)=>p.map((q,i)=>q+scale*(u*g.view.R[i]+v*g.view.U[i]))
 for(const sign of [-1,1]){
   g.tri(tip(0,sign*1.19),tip(-.151,0),tip(.151,0),tint,alpha)
   g.tri(tip(sign*.8,0),tip(0,-.137),tip(0,.137),tint,alpha)
 }
}
function boat(g,site,t,frame,ready,flight=null){
 const sending=flight!==null,v=g.view
 const pose=boatPose(site,t,frame.calm,flight??0)
 const d=dist(v.eye,pose.p)
 if(d>(v.mirror?15:32)||!inView(v,pose.p,1.3,.35))return
 const far=d>13||v.mirror
 const scale=sending?.54*(1-smooth((flight-.74)/.26)):1
 const body=space(pose),at=(x,y,z)=>body(x*scale,y*scale,(z+pose.pitch*x+pose.roll*y)*scale)
 paperHull(g,at,ready,far)
 if(v.mirror)return
 const phase=site.phase+(frame.calm?0:t)
 const tint=ready?gold:mist
 const f=space({p:[...pose.p.slice(0,2),.039],yaw:pose.yaw})
 const n=far?10:28
 // Broken, expanding wakes retain the shape of the water reflections.
 if(!far&&!frame.light)for(let i=0;i<2;i++){
   const k=(phase*.51+i*.5)%1,r=(.58+k*.62)*scale
   const edge=a=>f(cos(a)*r,sin(a)*r*.72,.008*sin(5*a+phase))
   for(let j=0;j<n;j++){
     const a=j*tau/n
     if(cos(a*3+phase)<-.42)continue
     g.line(edge(a),edge(a+tau/n),.008,tint,(1-k)*.52)
   }
 }
 g.glow(at(0,0,.326),.82*scale,tint,.184)
 g.glow(at(0,0,.537),.413*scale,rim,.38)
 if(!sending){
   const lift=.85+.045*sin(phase*2.38)
   if(ready){
     const front=(x,z)=>at(x,0,lift+z)
     const a=front(-.156,.103),b=front(.156,.103),c=front(.156,-.103),q=front(-.156,-.103)
     g.quad(a,b,c,q,gold,.67)
     g.line(a,front(0,-.014),.012,rim)
     g.line(b,front(0,-.014),.012,rim)
   }else sparkle(g,at(0,0,lift),.132,rim,.91,far)
   if(!far)for(let i=0;i<5;i++){
     const a=phase*.96+i*2.4,b=(phase*.46+i*.33)%1
     sparkle(g,at(cos(a)*.52,sin(a)*.33,.21+.65*b),i%2?.031:.045,i%2?tint:gold,sin(PI*b)*.77,false)
   }
 }
 g.flush(2)
}
export function drawRiverBoats(g,frame,t){
 const post=frame.street?.riverPost
 if(!post)return
 const launch=post.launch,age=launch?(t-launch.start)/3:-1
 for(const site of post.sites){
   boat(g,site,t,frame,site===post.reply)
   if(launch?.site===site&&age>=0&&age<1)boat(g,site,t,frame,true,age)
 }
}
