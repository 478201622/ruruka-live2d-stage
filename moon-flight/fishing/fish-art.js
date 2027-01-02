// A local vector plate, shared by the catch, the field guide and the PNG.
// Each mark is stamped separately on the flank, as it is on the live mesh.
import {species} from './catalog.js'
import {pattern} from './records.js'

const flower='M0 -1 Q-5 -8 -3 -1 Q-9 0 -3 2 Q-4 7 0 3 Q4 7 3 2 Q9 0 3 -1 Q5 -8 0 -1'
const star='M0 -5 Q.7 -.5 4.5 0 Q.7 .6 0 5 Q-.8 .5 -4.5 0 Q-.7 -.6 0 -5'
const crescent='M2 -4.5 A4.6 4.6 0 1 0 4 3 Q-2 2 -1 -2 Q0 -4 2 -4.5'
const ink='#172240',silk='#ffefbf',pearl='#fff9ea'
export function fishPlate(f,draw){
 const c=species[f.kind],{shape}=c
 const color=f.shiny?'#ffcb67':c.color,ray=shape==='ray',whale=shape==='whale'
 const edge=c.realm==='water'?'#e4fbff':silk,dark='#513257',thin=shape==='eel'||shape==='slim'
 const path=(d,fill,stroke=edge,width=.72,alpha=1,x=0,y=0,s=1)=>draw({d,fill,stroke,width,alpha,x,y,s})
 const eye=(x,y)=>{
   path('M-3.5 0A3.5 3.5 0 1 1 3.5 0A3.5 3.5 0 1 1 -3.5 0',ink,pearl,.83,1,x,y)
   path('M-2 -1 A1.22 1.22 0 1 0 .4 -1 A1.22 1.22 0 1 0 -2 -1',pearl,null,0,1,x,y)
 }
 const marks=(x,y,s=1)=>{
   const kind=c.id==='s_crescent_carp'?crescent:[1,8,10,15,16].includes(c.no)?flower:star
   for(let i=0;i<f.mark;i++){
     const left=x+(i-(f.mark-1)/2)*9*s
     path(kind,pearl,'#9e5276',.35,1,left,y,s)
   }
 }
 if(shape==='jelly'){
   for(let i=0;i<5;i++){
     const x=i*7+29,y=i%2?47:53
     path('M'+x+' 25q-3 7 3 12t-1 '+(y-37),null,i%2?color:silk,i%2?2.1:1.1)
   }
   path('M17 30C18 -3 69 -4 72 30Q67 35 61 30Q56 35 50 30Q45 36 39 30Q33 35 28 30Q22 35 17 30Z',color)
   path('M19 25Q45 15 70 25Q46 11 19 25M26 23Q29 9 41 8Q34 10 26 23',edge)
   path('M38 6Q45 4 52 6L45 1Z',silk)
   eye(35,26);eye(54,26);marks(45,14,.68)
   return
 }
 if(ray){
   path('M10 27C28 21 30 3 54 3Q52 19 64 26Q81 31 86 18Q82 35 62 30Q51 40 56 53C28 48 28 35 10 32Z',color)
   path('M13 28Q31 18 49 8L30 27L51 48Q32 40 13 31',dark,null,0,.25)
   marks(46,28);eye(22,25)
   return
 }
 if(shape==='paper'){
   path('M5 28 33 6 61 23 83 10 78 28 85 46 61 33 34 48Z',color)
   path('M5 28 40 23 33 6 61 23 37 45 42 29 5 28 M61 23 78 28 61 33Z',dark,silk,.55,.43)
   path('M5 28 34 48 42 29Z',pearl,null,0,.54)
   eye(21,26);marks(44,27,.82)
   return
 }
 if(shape==='fan'){
   path('M50 24C63 21 67 3 82 3Q88 9 83 15Q92 21 85 28Q91 37 82 41Q83 48 76 53Q57 40 50 34Z',color)
   path('M54 29Q71 16 80 6M54 29 83 18M54 29 84 29M54 29 81 39M54 29Q66 37 76 50',null,silk)
 }else if(whale){
   path('M51 26Q66 26 70 17Q65 4 53 3Q66 2 73 8Q79 2 88 2Q84 9 78 13Q74 35 55 37Z',color)
 }else if(shape!=='eel'){
   path('M49 28C62 25 67 7 86 8Q79 24 70 27Q83 32 85 49Q70 47 49 31Z',color)
   path('M57 28Q77 17 85 9Q80 22 69 27Q80 33 85 48Q75 37 57 28',dark,null,0,.31)
   path('M58 29 79 14M59 29 79 41',null,edge,.44)
 }
 const rounded=shape==='puff'||shape==='round'
 if(!whale){
   path(thin?'M18 28Q26 3 50 17L57 23':'M16 24Q30 0 43 8Q56 18 59 25M23 36Q36 54 51 46L44 35',color)
   path('M20 23Q31 9 42 10L46 22M29 40Q40 49 46 46L43 38',dark,null,0,.31)
 }
 const outlines={
   puff:'M10 27C12 0 55 -4 58 27C60 55 14 59 10 27Z',
   round:'M9 28C12 9 39 6 53 22L63 26 63 31 48 40C32 52 11 44 9 28Z',
   slim:'M5 28C15 17 31 18 49 24L63 27 63 30C42 31 20 46 5 28Z',
   whale:'M5 25C8 9 26 3 45 15Q58 28 70 20Q72 44 29 46Q2 44 5 25Z',
   eel:'M6 29C23 10 43 18 58 29Q73 38 86 20C80 43 63 42 51 36C35 28 16 46 6 29Z'
 }
 path(outlines[shape]||'M9 29C13 12 37 11 51 23Q59 27 63 26L63 31Q53 32 43 39C30 47 13 40 9 29Z',color)
 path(whale?'M5 29Q24 45 62 34Q15 60 5 29':thin?'M8 30Q20 37 47 28Q21 41 8 30':rounded?'M12 32Q33 48 54 34Q38 53 12 32':'M11 32Q23 46 48 34Q26 49 11 32',pearl,null,0,.76)
 if(!thin){
   path(whale?'M36 35Q59 42 62 52Q43 50 36 35':'M25 31Q30 34 30 43Q37 41 34 34Z',color)
   path('M27 33 31 39',null,edge,.65)
 }
 path(thin?'M13 25Q20 20 31 22':'M15 23Q21 14 35 15',null,pearl,1.2,.83)
 eye(19,28);marks(40,thin?26.8:26,thin?.74:1)
 if(c.no===21){
   path('M21 18Q27 3 12 4Q20 3 22 9Q22 1 32 2Q22 4 21 18Z',silk)
   path('M13 33Q7 44 2 39M13 34Q12 43 18 45',null,silk,.58)
 }
}
export function fishIcon(f){
 const paths=[]
 fishPlate(f,({d,fill,stroke,width,alpha,x,y,s})=>paths.push(
    '<path d="'+d+'" fill="'+(fill||'none')+'" stroke="'+(stroke||'none')+'" stroke-width="'+width+'" opacity="'+alpha+'" transform="translate('+x+' '+y+')scale('+s+')"/>'))
 return '<svg class="lineFish" viewBox="0 0 90 56" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="'+f.name+'，'+pattern(f)+'">'+paths.join('')+'</svg>'
}
