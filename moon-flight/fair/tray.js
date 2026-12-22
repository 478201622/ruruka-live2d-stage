// Share exactly the player's plate from the last fully validated meal.
// Geometry is rendered with the tea room, including its depth and reflections.
import {readLastTreats,readBook,saveKey} from '../treats-record.js'
import {labels} from '../treats-data.js'
import {flat} from '../sim.js'
import {seat} from '../teahouse.js'

export function meal(access=()=>localStorage){
 let raw
 try{raw=access().getItem(saveKey)}catch{}
 const service=readBook(raw)
 return {last:readLastTreats(raw),count:Object.keys(service.guests).length}
}
export {saveKey as mealKey}

const copper=[1.88,.88,.16],edge=[2.46,1.47,.48],lacquer=[.52,.044,.042],dark=[.087,.017,.022]
const porcelain=[1.58,1.67,1.65],blue=[.072,.33,.43],cream=[2.19,1.76,1.34],egg=[2.12,1.14,.36]
const pink=[2.08,.48,.72],berry=[1.86,.041,.086],green=[.49,.97,.21],brown=[.69,.145,.033],baked=[1.34,.56,.083]
const point=city=>[83.12,10.54,city.height(...seat)]
export function trayHit(tea,last,project,x,y,z){
 if(!last)return false
 const {sky}=tea.env
 const o=point(sky.city)
 if(flat(o,tea.w.p)>4.5)return false
 o[2]+=.505
 const q=project(sky.view,o)
 if(!q||q.d<.3||q.d>z+.52)return false
 const r=Math.max(20,innerHeight*.242/(q.d*sky.view.invl[1]))
 if(Math.hypot((x-q.x)/r,(y-q.y)/(.6*r))>1)return false
 tea.dismiss()
 tea.env.sound.play('pick')
 tea.env.say(last.playerPlate.map(k=>labels[k]).join('和')+'　·　'+last.guestName+'说「'+last.comment+'」',4800)
 return true
}
export function servePlate(last,{walk,city,quad,disk,line,flush}){
 if(!last||!walk.flowers||walk.audition||flat(walk.p,seat)>15)return
 const [x,y,z]=point(city)
 const {sin,cos,PI}=Math
 // Turned porcelain, lacquer and baked edges share a small surface of revolution.
 function profile(x,y,z,rows,n=18,aspect=1){
   let prev
   for(const [h,r,c] of rows){
     const row=[]
     for(let i=0;i<=n;i++){
       const a=2*PI*i/n
       row.push([x+r*cos(a),y+aspect*r*sin(a),z+h])
       if(prev&&i){
         const light=.8+.21*cos(a+1)+.055*sin(3*a)
         quad(prev[i-1],prev[i],row[i],row[i-1],c.map(v=>v*light))
       }
     }
     prev=row
   }
 }
 function bead(x,y,z,r,c){
   profile(x,y,z,[[-r,0],[-.7*r,.72*r,c],[0,r,c],[.65*r,.75*r,c],[.94*r,.39*r,c],[r,0,c]],12)
 }
 disk([x,y,z+.016],[.58,0,0],[0,.44,0],[.011,.002,.009],.75)
 flush(1)
 profile(x,y,z,[[0,.26],[.025,.28,dark],[.045,.27,copper],[.063,.25,lacquer],[.127,.15,lacquer],
   [.26,.14,dark],[.28,.15,edge],[.31,.19,lacquer],[.344,.407,dark],[.372,.437,lacquer],[.387,.441,copper],
   [.402,.439,dark],[.378,.401,berry],[.378,0,lacquer]],36,.71)
 const top=z+.413
 for(const [i,id] of last.playerPlate.entries()){
   const a=x+(i?1:-1)*.186,b=y+(i?.028:-.028)
   profile(a,b,z,[[.379,.086],[.388,.093,blue],[.419,.174,porcelain],[.426,.175,copper],
     [.428,.168,porcelain],[.415,.14,porcelain],[.413,.13,blue],[.413,0,porcelain]],24)
   if(id==='cake'){
     profile(a,b,top,[[0,.116],[.046,.117,egg],[.063,.117,cream],[.082,.117,berry],[.104,.117,cream],
       [.149,.117,egg],[.169,.12,cream],[.177,.109,cream],[.177,0,cream]])
     for(let j=0;j<7;j++)bead(a+.081*cos(2*PI*j/7),b+.081*sin(2*PI*j/7),top+.183,.025,cream)
     bead(a,b,top+.207,.052,berry)
     bead(a-.015,b-.038,top+.235,.01,porcelain)
   }else if(id==='dango'){
     line([a-.12,b,top+.015],[a+.1,b,top+.21],.01,baked)
     for(const [j,col] of [green,cream,pink].entries())bead(a-.054+j*.061,b,top+.048+j*.058,.051,col)
   }else if(id==='matcha'){
     // A sliced swiss roll with the spiral facing the doorway.
     const spiral=(r,t,d)=>[a+r*cos(t),b+d,top+.104+r*sin(t)]
     for(let j=1;j<=22;j++){
       const u=2*PI*(j-1)/22,v=2*PI*j/22
       quad(spiral(.104,u,-.086),spiral(.104,v,-.086),spiral(.104,v,.086),spiral(.104,u,.086),j>10?[.18,.4,.079]:green)
       for(const d of [-.086,.086]){
         quad(spiral(.104,u,d),spiral(.104,v,d),spiral(.083,v,d),spiral(.083,u,d),green)
         quad(spiral(.083,u,d),spiral(.083,v,d),spiral(0,v,d),spiral(0,u,d),cream)
       }
     }
     for(let j=1;j<38;j++){
       const p=i=>spiral(i*.0022,i*.31,-.089)
       line(p(j-1),p(j),.008,[.23,.46,.052])
     }
   }else if(id==='pudding'){
     profile(a,b,top,[[0,.119],[.018,.115,brown],[.145,.082,egg],[.158,.079,brown],[.163,0,brown]])
     bead(a-.021,b,top+.169,.037,cream)
     bead(a+.01,b,top+.192,.026,berry)
   }else{
     const shell=id==='macaron'?pink:baked,fill=id==='macaron'?cream:dark
     profile(a,b,top,[[0,.069],[.021,.119,shell],[.058,.125,shell],[.064,.113,brown],
       [.087,.115,fill],[.091,.124,fill],[.122,.122,shell],[.149,.08,shell],[.158,0,shell]],22)
   }
 }
 flush(0)
}
