import {dishBy} from './menu.js'
const pale='#ffefcd',ink='#71473b',wood='#d09e62',leaf='#5ca991'
const oval=(x,y,rx,ry,fill,v='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${v}/>`
const path=(d,fill,stroke='none',w=1.5)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`
const star=(x,y,r=1,c=pale)=>`<path fill="${c}" transform="translate(${x} ${y})scale(${r})" d="M0 -6Q1 -1 5 0Q1 1 0 6Q-1 1 -5 0Q-1 -1 0 -6Z"/>`
const mochi=(x,y,r,c)=>oval(x,y,r,r*.95,c,'stroke="#ac7057" stroke-width=".8"')+oval(x-r*.26,y-r*.4,r*.33,r*.18,'#ffffffb5')+path('M'+(x-r*.6)+' '+(y+r*.6)+'q'+(r*.72)+' '+(r*.6)+' '+(r*1.37)+' -1','none','#77352144',2)
const sprig=(x,y)=>path('M'+x+' '+y+'q-12 -1 -12 -10q11 -1 12 10q3 -15 14 -12q0 11 -14 12',leaf,'#275765',.8)
const flower=(x,y)=>Array.from({length:5},(_,i)=>oval(x,y-4,3,5,'#ff9ab4',`transform="rotate(${72*i} ${x} ${y})"`)).join('')+oval(x,y,2,2,pale)
export function dishArt(id){
 const a=dishBy[id],c=a.color
 let q=oval(47,69,34,6,'#080d2180')+oval(47,66,33,6,'#ae754d')+oval(47,64,33,6,pale)+oval(47,64,28,4,'#b3aaaa')
 if(id==='dango_sakura'||id==='seasalt_dango'){
   q+=oval(46,57,30,9,'#467379')+oval(46,55,32,8,'#93c3bc')
   for(let j=0;j<2;j++){
     const x=24+j*10,y=48+j*8
     q+=path(`M${x-12} ${y+8}l54 -34`,'none',wood,3)
     for(let i=0;i<3;i++)q+=mochi(x+i*14,y-i*9,10,i===1?pale:c)
     q+=path(`M${x-6} ${y-6}q12 -1 12 -6t12 -6q6 -5 13 -5`,'none',id==='seasalt_dango'?'#ffffff':'#e49844',3)
   }
   q+=id==='dango_sakura'?flower(65,46):sprig(63,48)
 }else if(id==='chestnut'||id==='rain_hojicha'){
   q+=path('M65 39C88 30 81 58 61 54','none',pale,5)
   q+=path('M19 32Q22 65 41 64L50 64Q66 63 69 32Z','#83adb1','#ebd8b3')
   q+=path('M23 39Q32 64 48 61L51 61Q49 50 53 39Z','#b1d8d5')+oval(44,32,25,8,pale)+oval(44,33,21,5,'#a95637')
   q+=path('M35 33Q43 25 51 32Q46 36 43 37Z','#fae1ad')+star(45,51,.96,'#fff0ac')
   q+=path('M38 24C47 15 31 17 39 6M52 20Q47 16 53 10','none','#ffdfc7a6',2)
   if(id==='chestnut')q+=path('M58 58Q56 49 68 43Q85 55 71 61Q63 63 58 58','#ac522d',ink)+oval(67,58,9,3,c)
 }else if(id==='aurora'){
   q+=path('M14 40Q20 65 45 66Q70 65 78 40Z','#356774','#bda7de')+oval(46,40,32,10,pale)+oval(46,40,29,8,c)
   q+=path('M19 41Q43 53 66 35Q56 51 19 41','#69ddd0')+mochi(52,32,13,'#ffd373')+path('M48 22Q41 39 61 39Q45 48 40 31Q41 23 48 22',pale)
   q+=star(25,20,1,c)+star(69,23,.75)+star(46,57,.71)
 }else{
   const mint=id==='choco_mint',starry=id==='star_soda'
   q+=path('M41 51L49 51L50 61L59 64Q45 69 31 64L40 61Z','#b6dee2',pale,1)
   q+=path('M25 22L65 22L59 49Q54 61 32 51Z',c,pale,1.5)+oval(45,22,20,5,'#fcf4d9')
   q+=path('M31 26L35 47Q44 55 54 50L56 36Q46 42 31 26',mint?'#825448':'#fcffff58')
   if(mint){
     q+=mochi(38,21,11,pale)+mochi(52,19,12,c)+mochi(45,35,8,c)
     for(const [x,y] of [[52,23],[40,31],[55,14],[44,39],[32,18]])q+=path(`M${x} ${y}l3 1l-1 3l-4 -1Z`,ink)
     q+=sprig(43,14)
   }else{
     q+=path('M52 35L60 9L71 5','none',c,3)
     for(let i=0;i<6;i++)q+=oval(33+i*4,26+i*7%17,2,2,'#ffffffa6')
     q+=starry?star(43,35,1.6)+star(49,46,.81)+star(32,13,.95):path('M50 38Q43 25 34 36Q40 47 50 38L57 43L56 31Z','#dd452d',pale,.7)+oval(38,35,1,1,ink)
   }
   q+=path('M28 26L33 48','none','#ffffffcc',2)
 }
 return '<svg class="teaArt" viewBox="0 0 92 79" aria-hidden="true">'+q+star(16,23,.57)+star(76,17,.71,c)+'</svg>'
}
