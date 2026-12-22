import {line,oval,box,path,star} from './splash-ink.js'
import {blockArt} from './splash-scenery.js'
import {stages,itemById,landmarks,starts} from './splash-stages.js'
import {objective} from './splash-quest.js'

const blue='#73faff',gold='#ffe597',ink='#172e4a',tau=Math.PI*2
function ellipse(c,x,y,rx,ry,rot,color){
 c.save();c.translate(x,y);c.rotate(rot);oval(c,0,0,rx,ry,color);c.restore()
}
function glow(c,x,y,r,color){
 const fill=c.createRadialGradient(x,y,0,x,y,r)
 fill.addColorStop(0,color+'8c');fill.addColorStop(1,color+'00')
 oval(c,x,y,r,r,fill)
}
function bulb(c,x,y,scale,lit){
 const a=lit?blue:gold
 c.save();c.translate(x,y);c.scale(scale,scale)
 glow(c,0,0,52,lit?'#34f3ff':'#ffad32')
 line(c,0,9,0,30,'#9d4b40',5)
 box(c,-5,22,10,10,4,'#ff8861',ink,2)
 for(let i=-1;i<=1;i++)line(c,i*3,29,i*5,36,'#fff1b3',2)
 box(c,-10,-23,20,42,4,'#e2753f',ink,3)
 oval(c,0,-2,20,20,lit?'#23bed8':'#ff843f',ink,3)
 oval(c,0,-2,13,19,lit?'#65eeff':'#ffcd5e',a,2)
 oval(c,0,-2,7,17,lit?'#b5ffff':'#fff2aa')
 box(c,-10,-23,20,5,2,ink)
 star(c,-10,-13,11,'#fffef3')
 c.restore()
}
function crossNet(c,x,y,r,col){
 c.save();c.translate(x,y);c.beginPath();c.arc(0,0,r,0,tau);c.clip()
 for(let j=-r*2;j<=r*2;j+=r*.39){
  line(c,-r,-r+j,r,r+j,col,Math.min(r*.067,3))
  line(c,-r,r+j,r,-r+j,col,Math.min(r*.067,3))
 }
 c.restore()
 oval(c,x,y,r,r,null,col,3.2)
}
// The wheel sockets stay on the ground while the paper carp bobs and
// its tail moves. The route itself is independent of screen orientation.
function fishCart(c,x,y,time,still,scale=1){
 c.save();c.translate(x,y);c.scale(scale,scale)
 oval(c,1,8,46,12,'#09183462')
 for(const dx of [-22,22]){
  oval(c,dx,7,10,10,'#8c3a39',ink,3)
  oval(c,dx,7,7,7,'#f6bd60','#fff4a2',2)
  for(let i=0;i<3;i++){
   const a=i*tau/3+(still?0:time*6)
   line(c,dx,7,dx+Math.cos(a)*7,7+Math.sin(a)*7,'#b34d40',2.3)
  }
 }
 box(c,-34,-10,68,15,5,'#bc5343',ink,3)
 box(c,-34,-9,68,5,3,gold)
 c.translate(0,-22+Math.sin(time*5)*2)
 c.save();c.translate(-20,2);c.rotate(Math.sin(time*6)*.26)
 path(c,'M2 -2Q-12 -28 -29 -18Q-17 -7 -27 14Q-9 18 5 5Z','#fd8559',ink,3)
 path(c,'M-3 1Q-11 -8 -19 -10M-4 4L-18 8',null,gold,3)
 c.restore()
 path(c,'M-15 -8Q-9 -27 12 -20L9 -11Z','#ffbd51',ink,3)
 oval(c,4,0,32,17,'#ff7954',ink,3)
 path(c,'M-25 2Q-1 23 34 3Q28 15 12 15Q-9 19 -25 2Z','#ffedb5')
 oval(c,19,-4,8,8,'#fff7d8')
 oval(c,21,-4,4.8,5.6,ink)
 oval(c,23,-6,1.6,2,'#fff')
 path(c,'M25 5Q29 10 33 5M10 -12Q4 -1 9 6',null,'#a64343',2.3)
 for(let i=0;i<3;i++)path(c,'M'+(-12+i*7)+' -8q-6 5 1 8',null,'#fff1a3',2.3)
 ellipse(c,-6,7,11,5,-.45,'#ffbb45')
 star(c,35,-19,8,gold)
 c.restore()
}

export function iconArt(canvas,id){
 const c=canvas.getContext('2d'),color=itemById[id].color
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height)
 c.save();c.translate(canvas.width/2,canvas.height/2);c.scale(canvas.width/60,canvas.height/60)
 c.lineJoin=c.lineCap='round'
 const draw=(d,fill)=>path(c,d,fill,ink,2.5)
 if(id==='boots'){
  draw('M-8 -18L9 -18L7 -3Q29 2 21 13Q4 20 -10 15L-14 4Z',color)
  draw('M-11 -15Q-27 -23 -27 -17Q-23 -6 -11 -5M-11 -6Q-23 -10 -21 -4Q-18 3 -11 4','#fff7dd')
  draw('M-11 10Q5 15 23 7L22 15Q4 23 -11 16Z','#ffbd64')
  line(c,-5,-8,5,-7,'#fff',3)
 }else if(id==='parasol'){
  c.rotate(-.34)
  path(c,'M-1 -24V17Q1 26 10 18',null,ink,6)
  path(c,'M-1 -24V17Q1 26 10 18',null,gold,2.4)
  draw('M-25 1Q-20 -20 0 -20Q21 -20 25 1Q17 -4 12 2Q0 -3 -11 2Q-18 -4 -25 1Z','#ff746c')
  draw('M-11 1Q-9 -16 0 -20Q9 -14 12 1Q-1 -3 -11 1',color)
 }else if(id==='bell'){
  oval(c,0,-14,8,9,'#e86669',ink,3)
  draw('M-12 0Q-12 -16 0 -16Q13 -16 14 0L21 8Q0 16 -21 8Z',color)
  oval(c,0,10,18,4,'#ba6335',ink,2)
  oval(c,0,14,6,6,'#ffae61',ink,2.2)
  line(c,-7,-6,-4,-10,'#fff',3.4)
 }else if(id==='net'){
  line(c,-6,5,-22,23,ink,8);line(c,-6,5,-22,23,'#ffc164',3)
  oval(c,4,-3,19,19,'#7848b1',ink,5)
  crossNet(c,4,-3,18,color)
 }else if(id==='knot'){
  for(const s of [-1,1]){
   draw('M0 -4Q'+s*20+' -26 '+s*22+' -8Q'+s*24+' 5 0 0L'+s*17+' 13L'+s*7+' 20Z',color)
   oval(c,s*12,-6,4,4,'#e66084')
  }
  oval(c,0,-2,8,8,gold,ink,2.5)
 }else{
  c.rotate(-.6)
  draw('M-15 -12H13V12H-15Z',color)
  draw('M-21 -8L-13 -14V14L-21 8ZM8 -12L18 -16V16L8 12Z','#ffc468')
  box(c,-8,-4,13,8,3,'#3c6cab')
  for(const y of [-9,0,9])line(c,21,y*.84,26,y,'#76fcff',3.2)
 }
 star(c,17,-18,8,'#fff8b9')
 c.restore()
}
const paints=[['#32889e','#15536d'],['#785681','#453c68'],['#417b78','#23556a'],['#446d91','#244866'],['#a8695a','#773d51'],['#584a86','#1d3765']]
export function miniature(canvas,index,tide=false){
 const s=stages[index],c=canvas.getContext('2d')
 c.save();c.setTransform(canvas.width/1000,0,0,canvas.height/560,0,0)
 const grad=c.createLinearGradient(0,0,840,560)
 grad.addColorStop(0,paints[index][0]);grad.addColorStop(1,paints[index][1])
 box(c,0,0,1000,560,0,grad)
 c.lineJoin=c.lineCap='round'
 for(let i=0;i<12;i++)line(c,0,i*48,1000,i*48,'#1028442f',6)
 box(c,20,22,960,516,22,null,'#ffd59379',9)
 if(index===5){
  oval(c,775,164,120,120,'#ffeeb5bd')
  glow(c,775,164,240,'#fffcc9')
 }
 for(let i=0;i<11;i++)star(c,(134*i+455)%960+20,(217*i+296)%500+30,9+i%4*5,i%3?'#fff6b9':'#9cfaff')
 for(const b of s.cover)blockArt(c,b)
 const knots=index===0?[tide?{x:716,y:408}:{x:350,y:167}]:landmarks(index,tide).slice(0,index===3?3:undefined)
 const spawn=starts(index,tide)
 let last=spawn[0]
 c.setLineDash([16,27])
 for(const p of knots){line(c,last.x,last.y,p.x,p.y,'#ffe590dc',10);last=p}
 c.setLineDash([])
 if(index===0){
  c.save();if(tide)c.translate(366,241)
  glow(c,350,167,140,tide?'#ffe88a':'#84fbff')
  path(c,'M350 74Q246 190 350 212Q446 190 350 74','#3cecfc','#ffffef',11)
  star(c,366,148,27,'white');c.restore()
 }else if(index===2){
  crossNet(c,457,140,85,gold)
  bulb(c,460,141,2,true)
 }else if(index===4||index===5)fishCart(c,index===4?527:706,index===4?195:391,0,true,3.1)
 else for(const p of knots)bulb(c,p.x,p.y,1.9,false)
 for(const [j,a] of spawn.entries()){
  if(index===2&&j===1)continue
  oval(c,a.x,a.y,28,28,j<(index<2?1:2)?blue:'#ff826e','#fff6cb',7)
 }
 c.restore()
}

function ring(c,p,r,status,time,z,second=false){
 const {fraction,hot,lit}=status
 const color=hot?'#ff947c':lit?blue:gold
 oval(c,p.x,p.y,r,r,color+'21','#112a47ae',7)
 oval(c,p.x,p.y,r,r,null,color,3.5)
 c.save()
 c.setLineDash([8,13]);c.lineDashOffset=time*-24
 oval(c,p.x,p.y,r-9,r-9,null,color+'ae',2.5)
 c.restore()
 if(fraction>0){
  c.beginPath();c.arc(p.x,p.y,r-3,-tau/4,tau*(fraction-.25))
  c.strokeStyle=blue;c.lineWidth=7;c.stroke()
 }
 for(let i=0;i<4;i++){
  const a=i*tau/4
  star(c,p.x+Math.sin(a)*r,p.y+Math.cos(a)*r,7+Math.sin(i+time*5)*2,color)
 }
 if(second)return
 const dy=Math.sin(time*4)*4,u=Math.min(1.5,Math.max(1,1/z))
 c.save();c.translate(p.x,p.y-r+dy-6);c.scale(u,u)
 path(c,'M-10 -10L0 -4L10 -10L0 4Z',color,ink,2)
 c.restore()
}
export function stageGround(c,g,time,project,z){
 const q=g.quest,list=landmarks(q.index,q.tide),obj=objective(g)
 if(q.escort){
  let prev=project(q.escort)
  for(const p of list.slice(q.leg+1)){
   const next=project(p)
   line(c,prev.x,prev.y,next.x,next.y,'#583a5266',16)
   c.save();c.setLineDash([13,12]);c.lineDashOffset=-time*22
   line(c,prev.x,prev.y,next.x,next.y,'#ffeda7cc',4);c.restore()
   oval(c,next.x,next.y,10,10,gold,ink,2)
   prev=next
  }
  const end=project(list[list.length-1])
  oval(c,end.x,end.y,45,28,'#ffce5c2a',gold,3)
  bulb(c,end.x,end.y-25,.92,true)
 }
 if(obj.point){
  const status={fraction:obj.fraction,lit:q.pushing,hot:q.stalled}
  const p=project(obj.point)
  if(obj.point.rail){
   const [a,b]=obj.point.rail.map(x=>project({x,y:obj.point.y}))
   line(c,a.x,a.y,b.x,b.y,'#3b324b82',11)
   line(c,a.x,a.y,b.x,b.y,gold,4)
   star(c,a.x,a.y,14,gold);star(c,b.x,b.y,14,gold)
  }
  ring(c,p,obj.radius,status,time,z)
  if(obj.extra)ring(c,project(obj.extra),obj.radius,status,time,z,true)
  if(q.task==='zone'||q.task==='flank'){
   bulb(c,p.x,p.y-16+Math.sin(time*4)*3,1,q.lit)
   if(obj.extra){
    const b=project(obj.extra);bulb(c,b.x,b.y-16,1,false)
   }
  }else if(q.task==='cover'){
   c.save();c.translate(p.x,p.y)
   path(c,'M0 -22Q10 -14 24 -16Q25 10 0 24Q-25 10 -24 -16Q-9 -14 0 -22Z','#173852c9',gold,3)
   star(c,0,0,14,gold);c.restore()
  }
 }
 if(q.escort){
  const p=project(q.escort)
  const to=project(list[Math.min(q.leg+1,list.length-1)])
  c.save();c.translate(p.x,p.y)
  if(to.x<p.x||to.x===p.x&&q.index===4&&q.tide)c.scale(-1,1)
  fishCart(c,0,0,time,!q.pushing)
  c.restore()
 }
 if(q.effects.net){
  const a=project(q.placed.net)
  oval(c,a.x,a.y,127,127,'#b78dfb30')
  crossNet(c,a.x,a.y,127,'#edc5ff7d')
 }
 if(q.effects.bell){
  const p=project(q.placed.bell)
  const d=20+32*((time*1.8)%1)
  oval(c,p.x,p.y,d,d*.6,null,gold,2.4)
  bulb(c,p.x,p.y-18,.85,false)
 }
 if(q.effects.knot){
  const a=project(g.players[0]),b=project(g.players.find(p=>p.id&&!p.team))
  c.save();c.setLineDash([4,10]);line(c,a.x,a.y,b.x,b.y,'#ffa7bc',4);c.restore()
 }
}
export function adorn(c,g,a,time,project){
 const q=g.quest,r=project(a),x=r.x,y=r.y
 if(a.bound){
  crossNet(c,x,y-22,33,'#fff0a8c5')
  bulb(c,x+29,y-42,.44,false)
 }
 if(a.id)return
 if(q.effects.parasol){
  c.save();c.translate(x,y-20)
  oval(c,0,0,47,47,'#ffd7ab21',gold,3)
  path(c,'M-39 -27Q-12 -66 33 -38L42 -24Q33 -28 21 -22Q6 -27 -5 -22Q-19 -27 -26 -22Z','#ff756b',ink,2)
  path(c,'M-26 -22Q-12 -51 0 -48Q15 -49 21 -22Q6 -27 -5 -22Z','#ffe4a6',ink,2)
  c.restore()
 }
 if(q.effects.surge||q.effects.boots){
  const hue=q.effects.surge?'#c0faff':gold
  for(let i=0;i<6;i++)star(c,x+Math.cos(time*5+i)*40,y-8+Math.sin(time*5+i)*16,6,hue)
 }
}
