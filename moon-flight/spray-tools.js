import {add,dist,rad} from './sim.js'
import {groundPivot} from './gait.js'
import {item,readGardenTool,screenHit} from './water3d-items.js'
import {waterScreen,waterExtras} from './water3d-festival.js'
import {nextHand,xyz} from './water3d-guns.js'
import {clearSight} from './revel/visibility.js'

const {sin,cos,max,min}=Math
const up=[0,0,1]
export const playful={
 screen:'在前方撑开水帘，接住三束水。',
 skates:'脚下踏浪，移动加快四成，持续 3 秒。',
 scoop:'用竹勺舀水，随后 4 秒加快连发。',
 chime:'摇响铃铛，给自己和附近演员套上泡泡。',
 froth:'5 秒内的下一发水弹落地时绽开彩泡。',
 flash:'点亮萤火，和附近的演出一起闪光。'
}

// Free play has no opposing team. Contact effects are local to this visit.
// A previous arena selection is a starting preference; never edit its save.
export function playTools(city,town,play){
 let choice=item(readGardenTool())||item('screen')
 const a={team:0,item:choice,boost:0,ladle:0,primed:0,pulse:0,guard:0,vx:0,vy:0}
 const state={screens:[]}
 let last=null,frame=null,cool=0,note='',bubbles=[]
 function reset(){
   state.screens=[];bubbles=[];last=frame=null
   for(const k of ['boost','ladle','primed','pulse','guard'])a[k]=0
   cool=0;note=''
 }
 function tick(dt,f){
   frame=f
   const p=f.hero.p
   if(last&&dt>0){a.vx=(p[0]-last[0])/dt;a.vy=(p[1]-last[1])/dt}
   last=p
   a.x=p[0];a.y=p[1];a.z=p[2]-groundPivot*(f.hero.size||1.07)
   a.yaw=f.cam.yaw*rad
   if(!dt)return
   cool=max(0,cool-dt)
   for(const k of ['boost','ladle','primed','pulse','guard'])a[k]=max(0,a[k]-dt)
   for(const b of bubbles)b.age+=dt
   bubbles=bubbles.filter(b=>b.age<2.6)
   for(const w of state.screens)w.left-=dt
   state.screens=state.screens.filter(w=>w.left>0&&w.hp>0)
 }
 function select(id){
   if(!item(id))return
   choice=item(id);cool=0;note=''
 }
 function use(){
   if(!frame||cool>0||frame.photo)return
   const {id}=choice
   const origin=frame.hero.p
   if(id==='screen'){
     const dx=sin(a.yaw),dy=cos(a.yaw)
     const w={x:a.x+dx*1.22,y:a.y+dy*1.22,z:a.z+1.09,dx,dy,left:4,hp:3,team:0,r:1.073}
     if(!clearSight(city,origin,xyz(w))){
       cool=1.3;note='前面空间太小，转个方向试试'
       return
     }
     state.screens=[w]
   }
   if(id==='skates')a.boost=3
   if(id==='chime')a.guard=1.6
   if(id==='scoop')a.ladle=4.7
   if(id==='froth')a.primed=5
   if(id==='flash'){
     const s=town.current
     if(s)town.join(s)
     else for(const q of town.street.spots){
       if(dist(q.p,origin)<9&&town.join(q))break
     }
   }
   a.item=choice;a.pulse=.77;cool=1.2
   note=playful[id];play(id==='scoop'?'draw':id==='skates'?'dash':'item',a)
 }
 function block(from,to){
   if(!state.screens.length)return
   const hit=screenHit(state,from,to)
   if(hit){hit.wall.hp--;return hit}
 }
 function prime(streams){
   if(a.primed<=0)return
   for(const p of streams)p.froth=true
   a.primed=0
 }
 function impact(hit){
   bubbles.push({...hit,age:0})
   if(bubbles.length>6)bubbles.shift()
 }
 function draw(d,g,t,rig,hero){
   for(const w of state.screens)waterScreen(d,g,w,t)
   if(rig){
     const gun=rig.guns[nextHand(hero)]||rig.guns[1]
     waterExtras(d,g,a,t,gun)
     if(a.ladle>4){
       for(let i=0;i<6;i++){
         const u=((4.7-a.ladle)*1.9+i/6)%1
         const q=gun.point(-.16+.14*u,.09+.073*sin(u*3.14159),.16*(1-u))
         d.drop(...xyz(q),.016,[.11,1.34,2.11],4)
       }
     }
     if(a.guard){
       const orb=(x,y,z,r)=>g.ball(x,y,z,r,r,r*1.47,[.14,1.32,2.05,min(.87,a.guard*2)],6)
       orb(a.x,a.y,a.z+1,.79)
       const center=[a.x,a.y,a.z+1]
       const shield=(p,r)=>{
         const head=add(p,up,.92)
         if(dist(center,head)<7&&clearSight(city,center,head))orb(...head,r)
       }
       for(const m of town.street.parades.teams)for(const q of m.members)shield(q.p,.62)
       for(const q of town.street.people)shield(q.p,.56)
       if(!town.reel.stage.large)shield(town.reel.stage.p,.83)
     }
   }
   for(const b of bubbles){
     for(let j=0;j<11;j++){
       const r=.078+.057*sin(7*j+t*4),theta=j*2.4+b.age
       const size=.15+.47*min(b.age,1)
       g.ball(b.x+size*cos(theta),b.y+size*sin(theta),b.z+.16+j*.065+b.age*.39,
         r,r,r,[.92+.6*sin(j),.73+.53*cos(j),2.65,min(.91,2.6-b.age)],6)
     }
   }
 }
 return {select,reset,tick,use,draw,prime,impact,block,
   get tool(){return choice},get boost(){return a.boost>0?1.4:1},
   get dip(){return a.ladle>4?sin((a.ladle-4)*Math.PI/.7)**2:0},
   get quick(){return a.ladle>0&&a.ladle<=4},get scoop(){return a.ladle>4},
   get tip(){return cool>0?note:''},get shields(){return state.screens},get bubbles(){return bubbles}}
}
