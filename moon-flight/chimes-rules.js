import {tables} from './chimes-tables.js'

export const width=1000
export const height=540
export const diameter=44
export const step=1/240
export const pull=156
const radius=diameter/2,tongue=21,drag=670
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export const saveKey='moon.chimes.v1'

export function createRound(index){
 const t=tables[index]
 if(!t)throw new RangeError('Unknown tea table')
 return {index,...t.start,angle:t.rotor?.angle||0,strokes:0,hit:[],notes:[]}
}
export function quantize(angle,power){
 const degrees=Math.round(angle*2)/2
 return {angle:((degrees%360)+540)%360-180,power:clamp(Math.round(power),0,100)}
}
export function finished(s){return s.hit.length===tables[s.index].bells.length}
export function resetToDish(s){
 const p=tables[s.index].start
 if(finished(s)||Math.hypot(s.x-p.x,s.y-p.y)<1)return null
 return {...s,...p,strokes:s.strokes+1}
}

// One fixed-step integrator feeds the dotted preview, the moving piece,
// the companion demonstration and the verifier. It never commits a round.
// At full strength the puck advances at most 7 board units per step.
export function trace(s,degrees,strength){
 if(finished(s)||!Number.isFinite(degrees)||!Number.isFinite(strength))return null
 const aim=quantize(degrees,strength)
 if(aim.power<4)return null
 const table=tables[s.index],rotor=table.rotor
 const f=aim.power/100,energy=1770*f*(.28+.72*f)
 const speed=Math.sqrt(2*drag*energy),rad=aim.angle*Math.PI/180
 let vx=Math.cos(rad)*speed,vy=Math.sin(rad)*speed
 let {x,y,angle}=s
 const next={...s,strokes:s.strokes+1,notes:[...s.notes],hit:[...s.hit]}
 const frames=[{x,y,angle}],events=[]
 let i=0
 function impact(kind,nx,ny,depth,bounce,ux=0,uy=0){
  x+=nx*depth;y+=ny*depth
  const incoming=(vx-ux)*nx+(vy-uy)*ny
  if(incoming>=0)return
  vx-=(1+bounce)*incoming*nx
  vy-=(1+bounce)*incoming*ny
  if(incoming<-30)events.push({kind,x:x-nx*radius,y:y-ny*radius,nx,ny,i,speed:-incoming})
 }
 function obstacle(kind,cx,cy,r,bounce,omega=0){
  const dx=x-cx,dy=y-cy,reach=radius+r
  if(dx*dx+dy*dy>=reach*reach)return
  const d=Math.hypot(dx,dy),nx=d?dx/d:0,ny=d?dy/d:1
  const ux=omega?-omega*(cy+ny*r-rotor.y):0
  const uy=omega? omega*(cx+nx*r-rotor.x):0
  impact(kind,nx,ny,reach-d,bounce,ux,uy)
 }
 // The last bell lifts like any other. Let the puck coast to its
 // physical resting place, even after the final note has sounded.
 while(true){
  const v=Math.hypot(vx,vy)
  if(v<2)break
  i++
  const remaining=Math.max(0,v-drag*step)
  const dist=(v+remaining)*.5*step
  x+=dist*vx/v;y+=dist*vy/v
  vx*=remaining/v;vy*=remaining/v
  if(x<radius)impact('rail',1,0,radius-x,.9)
  if(x>width-radius)impact('rail',-1,0,x-width+radius,.9)
  if(y<radius)impact('rail',0,1,radius-y,.9)
  if(y>height-radius)impact('rail',0,-1,y-height+radius,.9)
  for(const b of table.cups)obstacle('cup',b.x,b.y,b.r,.77)
  if(rotor){
   // A single spring drives the bridge for at most 1.7s per stroke.
   // Resolve velocity relative to the moving surface at the contact.
   const omega=i*step<=1.7?rotor.speed:0
   angle+=omega*step
   const u=Math.cos(angle),v=Math.sin(angle)
   const t=clamp((x-rotor.x)*u+(y-rotor.y)*v,-rotor.half,rotor.half)
   obstacle('gate',rotor.x+t*u,rotor.y+t*v,rotor.r,.86,omega)
  }
  for(const [j,b] of table.bells.entries()){
   if(next.hit.includes(j)||Math.hypot(x-b.x,y-b.y)>radius+tongue)continue
   // A loose glass chime lifts away. Its tongue takes a little momentum.
   next.hit.push(j);next.notes.push(b.note)
   events.push({kind:'note',i,j,note:b.note,x:b.x,y:b.y,nx:vx/v,ny:vy/v,speed:v})
   vx*=.93;vy*=.93
  }
  frames.push({x,y,angle})
 }
 Object.assign(next,{x,y,angle})
 return {aim,next,frames,events}
}

export function stars(t,n){return n<=t.guide.length?3:n<=t.guide.length+2?2:1}
export function detail(s){
 if(!finished(s))return null
 const table=tables[s.index]
 return {id:table.id,title:table.title,strokes:s.strokes,stars:stars(table,s.strokes),notes:[...s.notes]}
}

function validNotes(notes){
 return Array.isArray(notes)&&notes.length>0&&notes.length<=32&&
  notes.every(n=>Number.isInteger(n)&&n>=48&&n<=96)
}
const count=n=>Number.isSafeInteger(n)&&n>0
export function readBook(raw){
 const out={version:1,last:null,tables:{}}
 let data
 try{data=JSON.parse(raw)}catch{}
 if(data?.version!==1)return out
 for(const t of tables){
  const entry=data.tables?.[t.id]
  if(!count(entry?.strokes)||!validNotes(entry.notes))continue
  const strokes=entry.strokes
  const keep=count(entry.best)&&entry.best<strokes&&validNotes(entry.bestNotes)
  const best=keep?entry.best:strokes
  out.tables[t.id]={strokes,stars:stars(t,strokes),notes:[...entry.notes],best,
   bestStars:stars(t,best),bestNotes:[...(keep?entry.bestNotes:entry.notes)],
   plays:count(entry.plays)?entry.plays:1}
 }
 if(typeof data.last==='string'&&Object.hasOwn(out.tables,data.last))out.last=data.last
 return out
}
export function enterRecord(book,s){
 const win=detail(s)
 if(!win)return book
 const {id,strokes,stars,notes}=win,old=book.tables[id]
 const keep=old&&old.best<strokes
 const row={strokes,stars,notes,best:keep?old.best:strokes,bestStars:keep?old.bestStars:stars,
  bestNotes:[...(keep?old.bestNotes:notes)],plays:(old?.plays||0)+1}
 return {version:1,last:id,tables:{...book.tables,[id]:row}}
}
