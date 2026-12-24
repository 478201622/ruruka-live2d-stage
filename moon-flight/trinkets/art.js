import {prizeArt} from '../stalls/shooting-art.js'

// Cabinet miniatures share a warm metal contour. Plain paths instead of external
// sprites let the same drawings be engraved into the title's offline SVG decks.
const gold='#ffda8b',pale='#fff3cf',pink='#ffafb1',red='#c35159',blue='#4284a5',ink='#443047',jade='#96dfd0'
const circle=(x,y,r,fill,stroke='none',w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
const group=(x,y,s,rot,body)=>`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${body}</g>`
const path=(d,f,s='none',w=1.7)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
const star=(x,y,s,f=gold)=>group(x,y,s,0,path('M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10',f))
const moon=(x,y,s,rot=-22)=>group(x,y,s,rot,path('M7 -12 A14 14 0 1 0 12 7 A11.5 11.5 0 0 1 7 -12',gold,pale))
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const flower=(x,y,s=1)=>group(x,y,s,20,times(5,i=>group(0,0,1,i*72,
 path('M0 2 Q-14 -4 -6 -17 L-1 -15 L2 -19 Q14 -9 0 2',pink,pale,1.3)+path('M0 1 L-2 -11 L2 -4',red)))+circle(0,0,4,gold))
const pinwheel=times(5,i=>group(48,44,1,i*72,path('M0 0 L-13 -29 Q1 -42 22 -28 Q4 -19 0 0',i%2?blue:jade,gold)+
 path('M0 0 Q-17 -12 -13 -29 Z',i%2?pink:pale)))+circle(48,44,6,red,gold,2)
const petals=times(6,i=>group(49,49,1,i*60+15,path('M0 24 Q-10 28 0 42 Q10 28 0 24',pink,pale)))
const rod=path('M32 88 L48 40','none',gold,4)+path('M32 87 L36 76','none',red,4)
const firefly=(x,y)=>group(x,y,1,-25,circle(0,0,15,'#fff0a52a')+circle(0,1,6,gold,pale)+circle(0,-6,4,ink)+
 path('M-3 -4 Q-18 -17 -18 -8 Q-17 0 -3 -4 M3 -4 Q18 -17 18 -8 Q17 0 3 -4',jade,pale))
const art={
 fortune:()=>group(46,52,.99,-12,times(5,i=>group((i-2)*7,-19,1,(i-2)*8,
   path('M-2 4 V-24 H2 V4',i===4?red:gold,pale,1.2)))+
   path('M-25 -17 L0 -24 L25 -17 V27 L0 35 L-25 27Z',red,gold,2.4)+
   path('M0 -10 L25 -17 V27 L0 35', '#873747')+
   path('M-25 -17 L0 -10 L25 -17 M-25 -11 L0 -4 L25 -11 M-25 21 L0 29 L25 21','none',gold,2)+
   circle(-2,11,13,'#6e3549',gold)+flower(-2,11,.55)+path('M27 -11 H38 V23 L32 19 L27 23Z',pale,gold)+
   path('M32 -5 V9','none',red,2.8))+star(16,29,.8)+star(85,55,.56),
 capsule:()=>path('M19 83 L24 57 H72 L77 83 L68 89 H28 Z',red,gold,2)+
   circle(48,35,27,'#265581',pale,2.5)+circle(47,34,23,'#567b9c',gold)+
   times(6,i=>group([34,47,61,39,54,50][i],[39,45,37,28,29,16][i],.89,i*34,
    circle(0,0,9,[red,blue,jade,pink,red,blue][i],pale)+path('M-9 0 A9 9 0 0 0 9 0 Z',pale)))+
   path('M18 29 Q-4 50 29 45 Q84 36 88 17 Q88 10 72 13','none',gold,2.6)+
   path('M34 12 L38 5 H58 L63 12Z',gold,pale)+star(83,27,.8)+
   circle(48,73,15,'#323957',gold,2)+circle(48,73,10,blue,pale)+
   path('M42 78 L55 68','none',gold,6)+star(14,22,.7,pale),
 snack:()=>path('M21 40 H78 V83 H21 Z','#803647',gold,2)+path('M27 42 H72 V66 H27Z','#372f48',pale)+
   path('M12 36 Q20 26 27 13 H69 Q76 26 85 36Z','#914256',gold,2)+
   times(5,i=>group(20+i*14,36,1,0,path('M-7 0 H7 V4 A7 7 0 0 1 -7 4Z',i%2?red:pale,gold,1)))+
   path('M14 66 H82 V73 H14Z',red,gold)+times(3,i=>circle(33+i*14,59,7,[pink,pale,jade][i],gold))+
   moon(48,26,.53)+star(54,22,.45)+star(17,16,.6)+star(81,56,.72),
 sakura_pin:()=>path('M20 76 L65 29 M31 82 L71 39','none',gold,4)+flower(55,36,1.45)+flower(29,47,.74)+
   path('M70 54 Q75 68 70 77','none',pale)+circle(70,78,4,pink,gold),
 goldfish_clip:()=>group(48,46,1,-26,path('M-6 -6 Q-31 -33 -39 -14 Q-31 2 -39 16 Q-28 31 -6 6Z',pink,gold)+
   path('M1 -9 Q0 -35 20 -24 L26 -11 M1 10 Q-1 31 17 25 L21 13',red,gold)+
   circle(13,0,20,pale,gold,2)+path('M-6 0 Q10 -32 29 -12 Q15 -11 12 -2 Q7 6 -6 0',red)+
   circle(23,-1,4,ink)+circle(24,-2,1.4,pale))+star(21,22,.8)+star(73,73,.65),
 star_beret:()=>group(48,48,1,-12,path('M-29 15 Q-48 5 -35 -14 Q-18 -32 9 -26 Q44 -23 39 3 Q38 16 27 17Z',blue,gold,2.6)+
   path('M-31 11 Q0 22 30 12 L27 25 Q1 31 -28 24Z',ink,pale)+
   path('M-10 -26 L-12 -34','none',gold,5)+moon(12,0,.8)+star(18,-4,.82)),
 shadow_veil_eye:()=>path('M8 18 Q48 41 88 18 L81 60 Q67 56 63 71 Q48 61 35 72 Q25 59 16 62Z','#67538a',gold,2)+
   times(5,i=>path(`M${16+i*14} 31 l14 24 M${26+i*14} 30 l-12 24`,'none','#c3abea',1.1))+
   path('M17 37 Q29 30 39 46 Q28 52 17 37 M79 37 Q67 30 57 46 Q68 52 79 37',ink,pale)+star(48,29,1.3)+moon(47,72,.66),
 mint_cone:()=>path('M26 46 H70 L48 90Z','#ce8648',gold,2)+path('M34 57 L54 76 M46 51 L60 64 M59 50 L38 68 M64 57 L44 78','none',gold)+
   circle(48,44,21,pale,gold,2)+circle(48,26,19,jade,pale,2)+
   times(5,i=>circle(39+i*5,19+i%2*11,1.8,ink))+flower(66,36,.5),
 sparkler_stick:()=>rod+times(10,i=>group(49,36,1,i*36,path('M0 -15 V-25','none',i%2?pink:pale,2.2)+star(0,-30,.42)))+star(49,36,1.65),
 glow_pinwheel:()=>rod+pinwheel,
 paper_umbrella:()=>group(48,45,.91,22,path('M0 -36 V40 Q0 54 -10 44','none',gold,4)+
   path('M-44 10 Q-36 -24 0 -31 Q36 -24 44 10 Q22 0 0 12 Q-22 0 -44 10Z',red,gold,2.5)+
   path('M-23 6 Q-21 -21 0 -31 Q21 -21 23 6 M0 -31 V10','none',gold)+star(11,-4,.66,pale)+star(-12,-11,.4)),
 instant_cam:()=>path('M11 32 H25 L32 21 H63 L68 32 H84 V76 H11Z','#947053',gold,2.2)+
   path('M11 34 H84 V44 H11Z',pale)+circle(49,56,19,ink,pale,3)+circle(49,56,13,blue,gold,2)+star(54,51,.8,pale)+circle(73,50,3,red),
 sakura_step:()=>flower(58,27,1.13)+flower(32,56,1)+flower(62,77,.6)+star(15,23,.74)+star(79,54,.65),
 tear_ripple:()=>times(3,i=>group(48,69,1-i*.27,0,'<ellipse rx="39" ry="13" fill="none" stroke="#96dfd0" stroke-width="2.6"/>'))+
   path('M48 8 Q21 43 48 53 Q75 43 48 8Z',blue,pale,2)+star(49,37,.72)+star(20,51,.59),
 star_trail:()=>path('M14 81 Q27 30 74 25 Q34 44 14 81 M28 86 Q56 46 70 45 Q55 61 28 86',gold)+
   star(69,26,2.1,pale)+star(38,25,.66)+star(66,70,.84)+star(19,51,.65,pink),
 firefly_orbit:()=>group(48,49,1,-32,'<ellipse rx="42" ry="19" fill="none" stroke="#ffda8b" stroke-width="1.6" stroke-dasharray="3 5"/>')+
   firefly(31,64)+firefly(68,32)+star(24,22,.7)+star(71,71,.8),
 moon_petal_halo:()=>petals+moon(49,48,1.65)+star(57,43,1.1,'#ded4ff'),
 gold_bell_note:()=>path('M29 61 V24 L73 11 V54','none',gold,5)+path('M29 26 L72 14 V27 L29 39Z',gold)+
   circle(21,63,10,pink,gold,2)+circle(65,56,10,jade,gold,2)+star(46,71,1.05)+star(12,20,.7,pale),
 coins:()=>circle(48,48,30,'#bd7040',gold,4)+circle(48,48,23,'#874645',pale)+star(48,48,1.75),
}
const rack={fox_mask_red:4,fox_mask_blue:7,festival_fan:5,bell_charm:8}
const cache=new Map()
export function charm(id){
 if(Object.hasOwn(rack,id))return prizeArt(rack[id])
 if(!cache.has(id)){
   const shape=Object.hasOwn(art,id)?art[id]():flower(48,48,2)
   cache.set(id,`<svg viewBox="0 0 96 96" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${shape}</svg>`)
 }
 return cache.get(id)
}
