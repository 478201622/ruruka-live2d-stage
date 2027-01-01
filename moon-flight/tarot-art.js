// Original illustrations for the bay. Each engraving is an isolated SVG
// image. The same master is used in the small hand and in the large folio.
import {charm} from './trinkets/art.js'
const gild='url(#au)',pearl='url(#pearl)',glint='#ffedb4',gold='#ecc378',deep='#100e28',paper='#fff5d6'
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const mirror=html=>html+'<g transform="translate(240 0) scale(-1 1)">'+html+'</g>'
const group=(transform,html)=>'<g transform="'+transform+'">'+html+'</g>'
const at=(x,y,html)=>group('translate('+x+' '+y+')',html)
const round=x=>+x.toFixed(2)
const path=(d,ink=deep,stroke='none',w=1)=>'<path d="'+d+'" fill="'+ink+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'
const outline=(d,ink=gold,w=1)=>path(d,'none',ink,w)
const dot=(x,y,r,fill=glint,stroke='none',w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'
const oval=(x,y,rx,ry,fill,stroke='none',w=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>'
const ring=(x,y,r,ink=gold,w=1)=>dot(x,y,r,'none',ink,w)
const tint=(a,s)=>'<g opacity="'+a+'">'+s+'</g>'
const rays=(x,y,n,d,ink=gold,w=1,offset=0)=>at(x,y,outline(repeat(n,i=>{
 const a=(i/n*2+offset)*Math.PI,cs=Math.cos(a),sn=Math.sin(a)
 const [from,to]=d(i)
 return 'M'+round(sn*from)+' '+round(cs*from)+'L'+round(sn*to)+' '+round(cs*to)
}),ink,w))
const rotate=(n,f)=>repeat(n,i=>group('rotate('+round(i*360/n)+')',f(i)))
function star(x,y,r,ink=paper,turn=0){
 const t='translate('+x+' '+y+') rotate('+turn+') scale('+round(r/10)+')'
 return group(t,path('M0 -12Q1 -1 10 0Q1 1 0 12Q-1 1 -10 0Q-1 -1 0 -12',ink))
}
function jewel(x,y,size,ink='#763975'){
 return group('translate('+x+' '+y+') scale('+size/10+')',
   path('M0 -13 9 0 0 13 -9 0Z',gild,deep,1)+path('M0 -10 6 0 0 9 -6 0Z',ink)+path('M0 -9 0 0 -6 0Z',paper)+path('M0 0 5.8 0 0 9Z','#ffde97')+dot(.5,-2,1.8,'white'))
}
function sun(x,y,r,fill='url(#sun)'){
 return dot(x,y,r*1.82,'url(#halo)')+rays(x,y,56,i=>[r+3,r*(i%2?1.16:1.35)],gold,.96)+
   ring(x,y,r+3,glint,1)+dot(x,y,r,fill,paper,1.4)
}
function sky(seed){
 let t=seed*101+81
 const next=()=>((t=Math.imul(t,1664525)+1013904223>>>0)>>>8)/16777216
 return path('M0 0H240V300H0Z','url(#sky)')+
   tint(.6,repeat(51,()=>dot(Math.floor(next()*215+12),Math.floor(next()*195+22),round(.48+next()*1.36))))+
   repeat(9,()=>star(~~(next()*190+26),~~(next()*152+38),~~(next()*4+3),glint))
}
const city=(floor,ink)=>at(0,floor,
 path('M5 0l25 -16 7 3 19 -18 15 14 24 -14 31 15 39 -20 15 6 22 -19 50 35V72H5Z',ink)+
 repeat(13,i=>at(i*18,~~(Math.sin(i*15)*8-13),path('M0 26V0L-3 -1L8 -6L19 -1L16 0V26',ink)+tint(.66,outline('M4 3v2M8 3v2M12 3v2M4 9v2M8 9v2',gold,1.7)))))
const cloud=(x,y,s,fill,line=gold)=>group('translate('+x+' '+y+') scale('+s+')',
 path('M-2 17H81C102 15 104 4 95 2C88 0 83 9 91 10C81 13 82 2 74 5C82 -6 67 -18 57 -6C46 -14 35 -5 36 1C20 -4 18 11 12 10H-2',fill,line,1.3)+
 outline('M0 14H45Q50 12 47 10Q40 9 42 5Q46 -2 54 1T67 0Q69 -4 65 -4M27 7H39M59 14h15Q84 14 78 9Q76 7 72 10H69',line,1))
const flower=(x,y,r,ink)=>group('translate('+x+' '+y+') scale('+r/10+')',
 rotate(5,()=>path('M0 0Q-8 -7 -2 -10L0 -8L2 -10Q8 -7 0 0Z',ink,'#ffdfa1',.5))+dot(0,0,2,gold)+rays(0,0,5,()=>[1,5],deep,.6))
const vista='M13 71Q20 70 21 61V43Q55 40 66 21Q94 27 120 12Q146 27 174 21Q185 40 219 43V61Q220 70 227 71V198Q221 217 198 224L120 246L42 224Q19 217 13 198Z'
function frameDefs(high,mid,low,flash){
 const grad=(id,colors,extra='x2="0" y2="1"')=>'<linearGradient id="'+id+'" '+extra+'>'+colors.map((col,i)=>'<stop offset="'+round(i/(colors.length-1))+'" stop-color="'+col+'"/>').join('')+'</linearGradient>'
 return '<defs>'+
 grad('au',['#ce9554','#ffec9b','#fffae2','#dea365','#f6d68c','#ffefb8','#a46545','#ffdea1'],'x2=".34" y2="1"')+
 grad('pearl',['#fffdf3','#ffeab4','#c9e9ef','#fffdea'],'x2=".6" y2=".86"')+
 grad('sky',[high,mid,low])+grad('sun',['#ffffdc','#ffdc75','#ec885c'])+
 grad('jewel',[flash,mid,high])+grad('base',['#2b2448','#14122d','#120e29','#292047'])+
 '<radialGradient id="halo"><stop stop-color="#ffeda4"/><stop offset=".42" stop-color="#ffca64" stop-opacity=".46"/><stop offset="1" stop-color="#ffb357" stop-opacity="0"/></radialGradient>'+
 '<clipPath id="vista"><path d="'+vista+'"/></clipPath></defs>'
}
// Inlaid compass on the reverse. The fine marks are drawn as paths to
// keep the facsimile sharp even in the large view.
function brassDome(x,y,r){
 return ring(x,y,r,gild,1.6)+ring(x,y,r+6,gold,.8)+
  rays(x,y,72,i=>[r+1,r+(i%6?i%3?4:6:10)],glint,1.2)+
  at(x,y,rotate(12,i=>i%3?dot(0,-r-6,1.8,gold,deep,.5):jewel(0,-r-7,4)))
}


// A straight rectangular rim encloses the scalloped window. The two
// ranks are independent of the keyboard slots assigned by the hand.
function border(num,ink,reverse){
 const rim='<rect x="2" y="2" width="236" height="436" rx="4" fill="none" stroke="url(#au)" stroke-width="4"/>'+
   '<rect x="6" y="6" width="228" height="428" rx="1" fill="none" stroke="#deaf73" stroke-width="1.3"/>'
 const corner=mirror(
  path('M9 44V9H43Q36 15 29 17Q14 17 9 44Z',gild)+
  path('M9 10H27Q15 11 10 24Z',deep)+
  outline('M10 61Q11 27 26 23Q44 22 46 10H120M13 54Q23 46 33 44Q47 41 50 30Q38 32 39 37M15 43Q19 27 31 27Q33 36 27 35M17 44Q24 40 25 38',gild,1.6)+
  path('M18 49Q42 39 50 47Q53 50 50 53Q48 43 18 49M35 26Q41 22 51 21Q41 27 35 26Z',gild)+
  dot(24,32,1.4,glint)+star(38,21,3,glint))
 const edge=rim+corner+group('translate(240 440) rotate(180)',corner)+mirror(
   outline('M9 63V375M12 86V267M12 296V344',gild,.96)+
   at(9,183,path('M0 -54L5 0 0 54 -4 0Z',gild)+path('M0 -16L2 0 0 16 -2 0Z',deep))+
   star(10,72,4)+star(10,279,4)+star(10,362,4))
 if(reverse)return edge
 const vault=mirror(
   path('M12 62Q20 49 42 51Q67 56 83 38Q79 51 54 63Q42 67 22 67V78H12Z',deep)+
   outline('M12 82V63Q23 49 38 51Q76 55 78 32Q78 13 62 19Q50 23 58 34Q65 42 70 33Q72 25 64 28M13 71Q21 65 27 66Q34 66 35 60Q35 55 29 57M60 13Q87 8 88 28T120 64M81 14Q100 15 120 15',gild,1.75)+
   path('M36 50Q52 45 48 32Q61 45 36 50ZM67 43Q78 38 74 22Q83 39 67 43M78 15Q94 11 98 22Q95 30 95 35Q86 20 78 15',gild)+
   star(63,31,6,ink)+jewel(19,65,5,ink)+star(50,56,3)+dot(48,19,1.6))
 const lower=mirror(
   outline('M15 255Q16 273 32 284Q16 260 43 272Q27 276 44 286Q49 282 47 277Q51 270 70 276Q92 280 100 286M16 294Q32 308 20 325Q33 312 32 300M16 380Q41 382 58 372Q54 385 42 387Q64 387 75 379M18 371Q19 359 29 356Q22 370 36 372',gild,1.8)+
   path('M16 261Q27 273 37 263Q24 265 16 261M16 307Q22 317 16 335Q12 318 16 307M20 339Q34 350 20 364Q26 346 20 339M43 391L62 389L82 400L54 397ZM39 375Q50 368 57 372Z',gild)+
   star(28,332,6,gild)+star(43,291,4,ink)+dot(24,282,2)+dot(36,317,1.4)+dot(19,353,1.3)+
   outline('M67 388H78L86 394H103L120 390M58 402H75L83 411H102L120 428M54 406H72L81 414H98M74 419L106 426',gild,1.45)+
   path('M48 411L73 415L53 418ZM75 397Q92 396 99 400L90 406Z',gild)+star(64,425,3,ink))
 const ornament=mirror(outline('M13 181Q16 224 65 222Q82 223 112 238M15 210Q15 235 62 236L82 245Q90 249 105 245M17 217Q30 243 52 242Q81 246 84 255',deep,4)+
   outline('M13 181Q16 224 65 222Q82 223 112 238M15 210Q15 235 62 236L82 245Q90 249 105 245M17 217Q30 243 52 242Q81 246 84 255',gild,1.6)+
   path('M51 230Q82 221 103 241Q80 231 51 230M61 236Q83 235 91 245Z',gild)+star(48,228,4,glint))
 const title='<text x="120" y="42" font-family="Georgia,Times New Roman,serif" font-weight="bold" font-size="22" text-anchor="middle" fill="'+glint+'">'+num+'</text>'
 return edge+vault+at(0,32,outline(vista,deep,4)+outline(vista,gild,2)+ornament+jewel(120,241,12,ink))+
   path('M84 13Q89 32 93 43Q100 55 120 62Q140 55 147 43Q151 32 156 13Q120 18 84 13Z',deep,gild,1.8)+
   mirror(path('M76 18L87 24L93 41L84 35L85 32Z',gild)+star(84,45,3)+outline('M98 53Q108 64 120 69',gild,1.2))+
   title+star(120,64,5)+lower+star(120,408,11,ink)
}
function reverse(){
 const half=mirror(
   outline('M12 67Q48 57 66 20Q70 37 86 46L116 59Q62 73 43 133Q26 111 12 116M17 75Q51 58 60 43Q65 65 87 62M21 80Q58 64 62 51M13 147Q55 144 68 93M34 128Q33 111 19 104Q37 109 35 100Q40 78 55 75',gild,1.4)+
   path('M18 90Q47 67 46 75Q37 100 18 90M42 109Q45 83 55 82Q65 80 42 109M17 121Q27 121 28 132Q17 130 17 121M86 14L101 28L80 25Z',gild)+
   star(35,68,5)+star(55,44,4)+star(62,29,3)+jewel(78,63,5)+dot(102,26,3,gold)+
   at(120,220,outline('M0 -200Q-7 -165 -52 -132Q-95 -101 -98 -52M0 -171Q-52 -139 -63 -116M0 -124L-70 -98L-97 -48',gold,1.45)+
    path('M0 -156Q-38 -131 -37 -111L0 -140Z',gild)))+
   ring(120,96,34,glint,1.3)+ring(120,96,29,gold)+dot(120,96,26,deep,gold)+
   path('M124 74A22 22 0 1 0 142 99A20 20 0 0 1 124 74Z',gild)+star(129,88,9)+jewel(120,32,11)
 const dial=at(120,220,rotate(12,i=>
   path('M0 -82Q-14 -47 0 -22Q14 -47 0 -82Z',i%2?'#27204d':'#542f65',gold,1.1)+
   path('M0 -77L5 -48L0 -28L-5 -48Z',gild)+star(0,-55,4,deep)))+
   brassDome(120,220,90)+ring(120,220,84,glint)+ring(120,220,45,gold)+
   dot(120,220,34,deep,glint,1.55)+at(120,220,rotate(8,i=>
    path('M0 -'+(i%2?31:59)+'L9 -9L0 0L-9 -9Z',gild,deep,1.2)+
    path('M0 -'+(i%2?30:54)+'L8 -9L0 0Z','#bf694e')))+
   dot(120,220,12,'url(#jewel)',glint,2)+star(120,220,8)
 return half+group('rotate(180 120 220)',half)+dial
}

// I. The crane, a gold sky reflected in the ripples under its wing.
function feather(){
 let feathers=''
 for(let i=0;i<8;i++){
   const x=53+i*8,y=32+i*6
   const end=96+i*4
   feathers+=path('M145 147Q'+(x+37)+' '+(y+41)+' '+x+' '+y+' Q'+(x-5)+' '+(y+51)+' '+end+' 130L138 157Z',i<3?'#153350':i<5?'#417987':pearl,'#bdcfb5',1.15)
 }
 return sun(105,100,46)+tint(.6,cloud(122,102,1.24,'#438888'))+
  city(211,'#135063')+cloud(-5,168,1.09,'#174664')+cloud(150,179,1.25,'#286578')+
  outline('M19 189Q47 202 116 188T236 177M-8 219Q8 211 60 206T162 194M64 192h42M126 216h64',glint,1.2)+
  path('M120 148Q144 116 142 67Q161 92 157 123Q169 103 168 82Q180 113 145 144L131 151Z','#bceadf','#214965',2)+
  outline('M143 143Q160 122 154 99M151 132Q171 122 171 103','#507875',1.5)+
  outline('M112 155L21 185M110 147L20 176M39 179l-11 8M45 169 25 178',deep,3.5)+
  outline('M112 154L21 184M110 146L20 175','#ffb586',1.6)+
  path('M82 149L44 144L63 155L40 162L83 162Q118 174 138 150Q158 142 172 110Q177 98 186 99L191 105L206 100L195 90Q179 80 168 100L137 131Q119 142 82 149Z',pearl,'#17334a',2.7)+
  path('M130 145Q148 137 167 102Q175 91 190 98Q170 85 154 107Q140 127 117 133Z','#122439')+
  path('M189 95L227 100L193 102Z',gold,deep,1.8)+path('M174 93Q188 79 198 95L189 92L184 96Z','#df4541')+dot(188,96,2,deep)+
  feathers+path('M149 146Q139 100 102 67Q113 93 103 84Q91 66 81 64Q89 93 76 84Q69 81 64 78Q72 103 95 117Q91 116 78 112Q90 128 109 135Q101 134 96 133Q117 160 149 146Z',pearl,'#659fa6',1.55)+
  outline('M89 85Q102 115 138 139M75 92Q88 111 125 132M105 90Q118 121 138 130M58 47Q57 79 88 110M70 130Q85 150 120 148','#54939b',1.8)+
  path('M51 149L84 144L113 155L78 151L87 154L51 156L75 150Z','#305475')+
  path('M22 78Q28 145 70 143Q23 156 22 78M219 118Q208 171 140 172Q209 164 219 118',gild)+
  star(44,119,10)+star(186,160,12)+star(154,191,7)+star(29,102,5)
}
// II. A stairway vanishing through the moon door.
function rise(){
 const tower=at(60,0,
   path('M-21 191L-12 169V87H-16L-5 72L0 47L5 72L16 87H12V169L21 191Z','#231d56',gold,1.7)+
   path('M-16 86L0 63L16 86L0 81Z',gild)+
   outline('M-12 92H13M-8 98V168M8 98V168M-12 157H12M-15 163H15M0 62V47',glint,1.6)+
   path('M-4 138V110L0 100L4 110V138L0 149Z','url(#sun)')+star(0,60,6))
 let stairs=''
 for(let i=0;i<10;i++){
   const w=12+Math.pow(i,1.72)*1.36,y=137+3.52*i+i*i*.78
   stairs+=at(120,round(y),path('M-'+round(w)+' 0 h'+round(w*2)+'v20H-'+round(w)+'Z',i%2?'#50457e':'#42306b','#ac87b0',.8)+
    outline('M-'+round(w)+' 0 h'+round(w*2),i%3?glint:'white',2.15)+
    path('M-6 0H6L11 16H-11Z','#eabaad'))
 }
 return brassDome(120,124,83)+tint(.54,rays(120,114,48,i=>[10,i%2?74:90],glint,1))+
   path('M68 169V107Q68 82 120 55Q172 82 172 107V169Z','#211b51',gold,2.6)+
   path('M79 166V115Q79 90 120 67Q161 90 161 115V166Z','url(#sky)',glint,2)+
   outline('M72 161V113Q72 86 120 60Q168 86 168 113V161',glint,1.3)+
   path('M120 83L124 102L137 95L131 108L151 118L130 121L137 131L124 126L120 151L116 126L103 131L110 121L89 118L109 108L103 95L116 102Z',gild)+
   circleGlow(120,118,31)+mirror(tower)+
   cloud(-16,151,1.25,'#917eb2')+cloud(134,149,1.31,'#7865a0')+stairs+
   cloud(-39,177,1.26,'#433772')+cloud(164,184,1,'#453d87')+
   cloud(-12,207,.72,'#282859')+cloud(183,207,.92,'#242147')+
   star(120,112,20,'white')+star(87,95,5)+star(155,103,6)+jewel(120,69,6)
}
function circleGlow(x,y,r){return dot(x,y,r,'url(#halo)')+star(x,y,r/2,'white')}
// III. Whitecaps, a breaching whale, and the sinking sun.
function tide(){
 return sun(148,99,41)+
  outline('M22 86Q78 37 180 65M23 91Q75 41 176 65M31 95Q60 68 92 66',glint,1.4)+
  cloud(-5,111,.9,'#496ca2')+cloud(158,122,1.05,'#6792ae')+
  path('M0 195Q49 138 95 167Q138 188 193 146Q226 118 250 176V265H0Z','#146394',gold,1.2)+
  path('M40 130Q39 111 57 97Q75 86 98 88Q139 89 165 128Q168 107 193 107Q197 120 184 131Q202 126 215 142Q192 158 169 137Q146 124 127 144Q96 171 61 159Q39 151 40 130Z','#184574',glint,2.7)+
  path('M45 124Q78 78 126 103Q150 114 159 128Q140 120 123 126L90 137L60 131Z','#357da6')+
  path('M42 125Q66 143 99 139Q113 138 129 131Q110 161 77 161Q42 160 42 125Z',pearl,'#0f3561',1.3)+
  outline('M45 131Q61 145 97 145M51 143Q66 151 103 150M60 152Q73 156 88 155M176 131Q189 133 207 141','#5582a1',1.6)+
  path('M104 133Q120 141 129 171Q108 175 92 139Z','#4396b3',glint,1.8)+
  dot(79,125,5,deep,glint,1)+dot(78,124,1.8,'white')+
  outline('M60 109Q77 92 112 99M128 107Q144 114 150 121M81 87Q76 72 59 70M85 88Q85 69 91 63',paper,1.8)+
  path('M-4 159Q38 188 87 190Q130 193 167 166Q192 143 212 154Q185 153 186 168Q216 152 240 184V260H0Z','#154777',glint,2)+
  path('M0 191Q54 240 117 194Q177 140 201 172Q173 164 175 185Q197 162 222 180Q199 178 202 190Q223 183 244 206V250H0Z','#6cd2ce',glint,1.5)+
  path('M0 212Q65 252 136 197Q145 189 170 187Q139 194 155 202Q206 166 240 214V265H0Z','#132857',paper,2)+
  outline('M22 178Q103 211 156 172M112 232Q145 211 175 209M131 229Q172 205 205 206M35 188Q88 214 141 188','#8bdfec',1.55)+
  repeat(11,i=>dot(32+i*16,Math.round(176+Math.sin(-.6+i/4)*12),i%3+1.3,pearl))+
  star(40,102,8)+star(118,76,10)+star(179,186,8)+star(144,91,6)
}

function torii(x,y,scale){
 return group('translate('+x+' '+y+') scale('+scale+')',
 mirror(path('M67 168L77 57H98L93 168Z','#962f41',gold,2)+
 path('M75 101L80 86V61H85L78 151Z',gild)+path('M69 131H94L93 141H68Z',deep,gold)+
 path('M42 45Q79 54 120 54V70Q79 70 47 60Z','#af3a42',gold,1.8)+
 path('M30 37Q74 46 120 46V57Q47 56 38 50Z',deep,gold,1.5)+
 path('M48 76H120V87H48Z','#8f3240',gold)+
 outline('M92 87Q100 110 120 110M97 101v8M106 107v7M116 111v10',glint,1.6))+
 path('M110 61H130L128 87H112Z',gild,deep)+jewel(120,73,6))
}
// IV. A comet flashes through the shrine gates.
function comet(){
 const flare=group('translate(152 103) rotate(30)',rays(0,0,32,i=>[20,i%4?i%2?39:56:73],glint,1)+
   ring(0,0,38,glint)+ring(0,0,43,gold,.85)+
   rotate(8,i=>path('M0 0L-8 -14L0 -'+(i%2?37:60)+'L8 -14Z',gild,'#863c37',1.3))+
   rotate(8,i=>path('M0 0L7 -14L0 -'+(i%2?36:55)+'Z','#c8723e'))+
   dot(0,0,17,deep,gold,2)+star(0,0,19,glint)+ring(0,0,26,paper,1.5))
 return tint(.44,brassDome(120,132,97))+circleGlow(149,104,88)+
  city(215,'#451f39')+cloud(-9,140,1.05,'#b4634d')+cloud(163,170,1.1,'#763447')+
  torii(75,125,.57)+
  path('M-5 222Q59 126 151 99Q80 136 33 226Z','url(#sun)')+
  path('M17 223Q57 148 149 103Q64 162 40 224Z',paper)+
  outline('M6 207Q52 119 154 96M4 194Q56 108 146 91M46 224Q77 162 156 104M66 226Q102 163 172 134M8 152Q45 112 107 91',glint,1.7)+
  path('M28 126Q51 97 99 94Q59 101 28 126M63 182Q80 151 129 137Q89 152 63 182Z',gild)+
  flare+star(59,98,10)+star(43,180,7)+star(172,70,6)+star(96,185,8)+star(86,69,4)
}
// V. The curve of a moonlit orbit describes the route.
function curl(){
 const moon=path('M139 52A72 72 0 1 0 184 162C114 192 78 84 139 52Z','url(#sun)',paper,2.4)+
  path('M120 60Q66 131 158 168Q103 182 77 129Q75 77 120 60Z','#fff1c9')+
  outline('M97 82Q77 121 106 146M86 86Q61 135 112 162M105 158Q124 170 148 169','#c17457',1.65)+
  star(91,127,9,'#ae6253')+star(104,145,5,'#ae6253')+star(89,104,4,'#ae6253')+
  dot(92,114,2.8,'#b88255')
 const orbit=(back)=>group('translate(123 128) rotate(-27)',back?
  oval(0,0,108,29,'none',glint,1.85)+oval(0,0,112,34,'none',gold,.78):
  outline('M-108 0A108 29 0 0 0 108 0M-111 5A112 34 0 0 0 111 2',glint,1.5)+
   jewel(-81,20,8,'#ac4e7f')+dot(95,15,4,pearl))
 return brassDome(125,127,84)+dot(125,127,81,'#281943')+
   dot(128,126,85,'url(#halo)')+orbit(true)+moon+orbit(false)+
   cloud(1,184,.84,'#402653')+cloud(131,198,1.1,'#642e5c')+
   path('M40 226Q82 183 119 198T209 213L230 266H10Z','#321741',gold,1.7)+
   star(147,112,27,gild)+star(147,112,13,'white',45)+dot(147,112,4,deep)+
   star(177,95,7)+star(51,76,7)+star(143,76,7)+star(94,202,10)+star(164,140,4)+star(167,119,4)+
   outline('M120 195v27M114 200v13M126 200v13',gold,1.6)+jewel(120,212,5)
}
// VI. Two tiers of pearl petals unfurl from a sun wheel.
function lotus(){
 const foliage=mirror(
  path('M107 210Q52 202 34 165Q51 170 74 176Q80 186 107 210M119 211Q77 226 43 201Q86 190 119 211Z','#126171',gold,1.6)+
  outline('M59 180Q70 195 107 209M57 205L102 209M47 162Q24 144 33 105M36 120Q26 114 32 95Q47 110 36 120',gold,1.3)+
  dot(34,100,3,glint)+jewel(33,82,5))
 const water=outline('M15 209H56M20 215H90M148 215H228M173 208H219M102 221H137M114 226H126',paper,1.2)
 function petal(turn,h,ink,inner){
   const shape='M0 0C-31 -21 -24 -55 0 -'+h+'C24 -55 31 -21 0 0Z'
   return group('rotate('+turn+')',path(shape,ink,'#521f4b',2.8)+outline(shape,glint,1.2)+
   path('M0 -6Q16 -27 0 -'+(h-7)+'Q-8 -29 0 -6Z',inner)+
   outline('M0 -4V-'+(h-9)+'M-5 -15Q-18 -32 -9 -54M4 -15Q19 -32 9 -54','#ffe3bd',1.2))
 }
 return sun(120,108,53)+ring(120,118,84,glint)+
   tint(.54,at(120,121,rotate(12,()=>outline('M0 -44Q-16 -62 0 -87Q16 -62 0 -44Z',glint,1.7))))+
   path('M0 191H240V249H0Z','#251d49')+foliage+water+
   at(120,197,[-75,75,-49,49].map(a=>petal(a,85,'#bd4882','#e98599')).join('')+
    [-27,27].map(a=>petal(a,99,'#f487ae','#ffded3')).join('')+
    petal(0,109,pearl,'#ffa7b8')+
    [-65,65].map(a=>petal(a,77,'#ef82a5','#ffbfaa')).join('')+
    path('M-41 -18Q-17 -28 0 -10Q13 -27 41 -18Q26 0 0 6Q-24 0 -41 -18Z','#e77893',gild,2)+
    jewel(0,-10,10,'#912a61'))+
    star(120,76,14,paper)+star(61,112,7)+star(174,112,7)+star(203,142,9)+star(37,142,9)
}

// Souvenirs from the eight places on the night walk.
function bough(){
 return path('M-4 59Q54 52 77 83Q93 86 106 101Q72 76 60 88Q69 73 41 79L58 71Q34 60 0 82Z',deep,gold,1.5)+
   [[23,69,12],[46,66,15],[42,98,9],[61,83,13],[73,71,8],[84,88,9],[28,88,5],[46,51,7],[79,105,6]].map(([x,y,r],i)=>flower(x,y,r,i%3?'#ffb6c4':'#fff3dd')).join('')+
   path('M29 118Q37 125 44 112Q30 111 29 118M88 139Q97 142 96 129Q87 133 88 139M63 102Q63 109 51 111Q50 103 63 102M51 173Q51 188 64 186Q61 175 51 173','#ffb1c3')
}
function walk(){
 return sun(173,105,41)+city(219,'#402046')+dot(119,131,110,'url(#halo)')+
   mirror(outline('M13 94Q46 102 103 76M13 99Q46 108 103 79M32 96v37M47 96v18',glint,1.1)+
     repeat(3,i=>at(34+i*15,119+i*8,path('M-4 0Q-12 10 -4 21H4Q12 10 4 0Z','url(#sun)',gold,1.1)+outline('M-5 0H5M-4 21H4M0 21v5',deep,2))))+
   outline('M120 10V194',deep,6)+outline('M120 12V203',gold,2)+
   path('M116 208Q116 226 104 232L120 235L136 232Q124 223 124 208Z','#ac2137',gold,1.8)+
   jewel(120,204,8,'#e93352')+
   oval(120,130,57,60,'#922636',deep,4)+oval(120,130,50,60,'#ee4a3c',gold,2)+
   oval(120,130,36,59,'url(#sun)',glint,1.5)+oval(120,130,20,59,pearl,gold,1.6)+
   repeat(8,i=>outline('M'+(i<2||i>5?75:65)+' '+(95+i*10)+'Q120 '+(105+i*7.5)+' '+(i<2||i>5?165:175)+' '+(95+i*10),'#a53536',.86))+
   [62,181].map(y=>at(120,y,path('M-32 0H32L29 17Q0 13 -29 17Z',deep,gold,2)+outline('M-30 5H30M-29 12H29',gild,1.68))).join('')+
   dot(120,129,31,'#ad2e39',glint,2)+ring(120,129,27,gold,1.2)+flower(120,129,22,gild)+
   bough()+star(69,139,9)+star(177,94,10)+star(165,185,5)
}
function ride(){
 return city(213,'#394085')+sun(101,119,56)+cloud(-24,138,.84,'#8776b6')+cloud(169,104,.9,'#6b77b5')+
   outline('M-6 142C-13 213 75 256 124 194C152 158 95 154 75 196Q65 215 27 219M1 149C2 209 70 240 110 205M153 44Q202 32 237 99',glint,2.1)+
   path('M27 128L203 67L146 176L101 151L82 181L73 142Z',pearl,deep,3)+
   path('M74 142L201 70L101 151L82 181Z','#8066ac',deep,1.5)+
   path('M101 150L83 181L92 147L202 68Z','#f3b8bd',deep,1)+
   path('M30 127L202 69L74 141Z',paper,gold,1.3)+
   path('M96 149L202 69L146 176Z',pearl,gold,1.5)+
   outline('M48 127L192 74L71 138M110 148L146 166L188 92','#b46a5c',1.7)+
   jewel(139,142,11,'#a94968')+cloud(-10,188,.73,'#67689f')+cloud(161,159,.82,'#7760aa')+
   star(63,102,12)+star(177,138,9)+star(107,190,5)+star(159,79,7)
}
function burst(x,y,r,color){
 return group('translate('+x+' '+y+') scale('+r/50+')',dot(0,0,70,'url(#halo)')+rotate(20,i=>
   outline('M0 -7V-'+(i%2?33:41),i%2?glint:color,1.6)+dot(0,i%2?-41:-51,2.6,color)+dot(0,-25,2.5,glint)+star(0,i%2?-46:-59,3,glint)))+
   star(x,y,r*.4,glint)
}
function night(){
 return burst(164,105,47,'#ffb183')+burst(67,128,32,'#ff81a5')+burst(87,69,19,'#96edea')+city(212,'#211837')+
   dot(117,156,49,'url(#halo)')+outline('M119 158V95M114 157L101 111M126 158L140 123',glint,1.6)+
   mirror(path('M120 172Q76 146 29 157L22 213Q65 202 120 232Z','#9d3f5d',gold,2)+
     path('M120 165Q82 140 36 151L29 208Q58 203 120 228Z',gild,deep,2)+
     path('M120 165Q87 134 44 142L36 201Q79 192 120 222Z',pearl,deep,1.5)+
     repeat(5,i=>outline('M'+(53-i*2)+' '+(153+i*9)+'Q86 '+(151+i*9)+' 112 '+(169+i*9),'#b35c58',1.6))+
     outline('M41 207Q77 196 115 223M49 145Q79 140 99 154','#b76f4b'))+
   path('M120 174V208L131 221L139 211L127 199L125 171Z','#d1374d',gold,1.2)+
   star(120,121,24,gild)+star(103,133,9)+star(150,151,7)+star(185,180,8)
}
function koi(){
 return path('M-29 6Q-48 21 -59 3Q-46 2 -36 -16Q-30 -17 -20 -8M12 -22Q36 -6 40 -24Q34 -35 10 -37','#f77355',glint,1.3)+
  path('M28 -15Q46 2 65 -5Q50 -18 50 -25Q70 -31 66 -49Q44 -49 33 -23C-11 -73 -73 -39 -70 -11C-66 16 -31 7 -17 -13Q2 -36 28 -15Z',pearl,deep,2.4)+
  path('M-69 -6Q-67 -30 -45 -29Q-34 -17 -44 2Q-59 13 -69 -6ZM-40 -33Q-18 -51 -8 -38Q-8 -19 -29 -19Q-45 -20 -40 -33ZM2 -41Q22 -37 30 -24Q0 -21 2 -41Z','#e74840')+
  outline('M-34 -6Q-24 -33 17 -22M43 -23Q46 -39 59 -43M41 -17L54 -8M-72 -12Q-79 -22 -85 -15','#b2503f',1.25)+
  repeat(4,i=>at(-28+i*11,-29,outline('M0 -7q-8 6 0 12M6 -5q-8 6 0 12',gold,1.3)))+
  dot(-55,-12,4.8,deep,gold,1.64)+dot(-56,-13,1.7,'white')+star(32,-27,5)
}
// A paper net skims the tide. The overlaid seal and the sixth arcade card
// use the same woodcut, at different sizes.
function pond(){
 const net=group('translate(112 134) rotate(-31)',
   path('M-6 59L-5 120H5L6 59Z','#993e33',gold,2.6)+
   path('M-7 73H7V80H-7Z M-7 85H7V89H-7Z',gild)+
   dot(0,0,66,'#3d8888',gild,5.6)+ring(0,0,60,glint,1.25)+
   tint(.52,repeat(13,i=>{
     const y=(i-6)*9,x=round(Math.sqrt(58*58-y*y))
     return outline('M'+(-x)+' '+y+'H'+x+'M'+y+' '+(-x)+'V'+x,'#e4f2cb',.9)
   })))
 return dot(120,141,94,'#113459',gild,2)+ring(120,141,88,gold)+
   rays(120,141,64,i=>[95,i%4?98:101],glint,.9)+
   outline('M40 143q-4-54 50-75M164 73q53 36 29 91M50 180q13 20 52 34M175 201q19-11 24-28','#85dadb',2.7)+
   net+group('translate(116 146) rotate(18) scale(.97)',koi())+
   star(163,85,13,gild)+star(155,100,5,paper)+star(71,181,10)+
   flower(55,201,15,'#ffe3b9')+flower(184,94,9,'#f8b99a')+
   ring(53,115,5,paper,2)+ring(39,107,2.5,'#aaf0df',1.6)+dot(45,98,2.4)
}
// A split bamboo rod and a lacquered float hang beneath a crescent.
function angling(){
 return dot(120,141,94,'#132d51',gild,2)+ring(120,141,88,gold)+
   rays(120,141,64,i=>[95,i%4?98:101],glint,.9)+
   path('M104 63A34 34 0 1 0 117 125A32 32 0 0 1 104 63Z',gild)+
   star(113,92,10,paper)+star(98,104,4)+star(171,116,6,gild)+
   path('M31 178Q84 62 156 78Q87 69 41 183Z','#b96246',gild,2.4)+
   outline('M47 148l10 6M49 144l10 6M71 113l6 6M94 94l4 5',paper,2.5)+
   outline('M155 78Q138 97 142 130M142 154Q135 165 124 174',glint,1.7)+
   oval(142,154,43,8,'none','#8bd9db',2)+oval(142,154,24,4,'none',glint,1.5)+
   path('M142 122Q124 142 142 156Q160 142 142 122Z','#e45a48',gild,2)+
   outline('M135 139H149M142 121V111',paper,3)+
   group('translate(126 196) rotate(-9) scale(.75)',koi())+
   flower(61,185,10,'#ffcbba')+flower(189,153,9,'#ffe9c2')+
   ring(71,157,4,paper,1.5)+dot(64,149,2.5)+star(141,212,7)
}
export function pondSeal(line=false){
 return illuminated('<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 32 224 222" stroke-linejoin="round" stroke-linecap="round">'+
   frameDefs('#16283e','#226574','#e3ad84','#92e4e9')+(line?angling():pond())+'</svg>')
}
// The target is also the face of a festival drum. A stream bursts across
// its gold centre, leaving the lower band of the print free for the title.
function range(){
 const drop=(x,y,a,s)=>group(`translate(${x} ${y}) rotate(${a}) scale(${s})`,
   path('M0-23Q-5-13-11-6C-25 21 23 22 12-5Q6-14 0-23Z','#58c9e4',gild,2.5)+
   outline('M-7-2Q-10 7-3 8',paper,3))
 return dot(120,138,93,'#193255',gild,2.6)+ring(120,138,88,gold)+
   rays(120,138,52,i=>[79,i%4?83:89],glint,1.4)+
   dot(120,138,73,'#ae4342',gild,3.6)+ring(120,138,66,gold,1.65)+
   dot(120,138,52,'#f4dfb9',gold,2.6)+dot(120,138,37,'#8c2944',gild,3)+
   star(120,138,26,gild)+star(120,138,13,paper)+
   path('M16 193Q47 153 93 155Q114 153 120 138Q121 166 82 174Q62 180 48 216Q44 191 28 204Z','#279dbc',gild,2.4)+
   outline('M32 188Q53 163 88 164Q105 164 113 151','#b8fff4',4)+
   drop(69,137,-58,.78)+drop(151,92,39,1)+drop(184,123,67,.55)+
   star(50,89,9)+star(187,174,10)+flower(164,204,16,'#fcab8f')+flower(80,207,10,pearl)
}
function street(){
 return group('translate(120 141) rotate(-32)',
   dot(0,0,82,'#14446a',gold,2)+ring(0,0,87,glint,1)+rays(0,0,64,i=>[88,i%8?91:95],gold,1.1)+
   rotate(2,()=>at(0,-24,koi())+outline('M60 -34A66 66 0 0 1 23 63M55 -55Q109 19 29 68M-63 -56Q-45 -80 -10 -80','#98e7ed',1.3)+
    dot(-74,0,3.5,'none',glint)+dot(-71,11,1.8,glint)+star(-60,-52,7)))+
  flower(120,141,16,gild)+flower(187,194,9,'#ffdcb9')+star(72,204,7)+star(179,86,8)
}

function sakura(){
 return sun(155,84,50)+city(165,'#293c65')+
   torii(-8,24,.81)+path('M0 145H240V250H0Z','#216599',glint,2.4)+
   repeat(8,i=>outline('M'+(60+i*5)+' '+(150+i*8)+'h'+(118-i*13),'#ffdb8c',1.5))+
   path('M0 177Q60 212 99 165C138 119 136 80 184 83Q205 85 211 113Q179 86 177 116Q216 114 215 152Q198 136 184 142Q200 142 207 156Q150 145 138 210L100 240H0Z','#47a5c0',deep,2.6)+
   path('M30 204C165 187 116 69 184 83Q207 86 211 112Q190 96 183 108Q157 108 146 147Q147 121 150 115Q131 150 126 176L129 148Q104 201 30 204Z',pearl,glint,1.3)+
   path('M24 220Q125 211 136 167Q158 112 182 117Q211 117 215 152Q198 133 185 141Q149 136 141 202L110 259Z','#245b92',glint,2)+
   outline('M50 207Q97 209 123 185M115 221Q137 198 146 169M112 211Q132 194 141 164M153 144Q163 117 194 123','#bff5ec',1.7)+
   bough()+flower(107,185,17,'#ffa9be')+flower(152,158,9,'#ffe8eb')+flower(136,198,12,'#fd94b2')+
   star(159,97,10)+star(76,186,6)+star(198,137,7)
}
function chimes(){
 return sun(77,107,44)+cloud(-28,176,1.15,'#594883')+cloud(153,160,.84,'#654878')+
   outline('M117 8V36Q128 49 113 74M149 53Q176 57 200 42',gold,2.6)+
   group('rotate(-12 119 119)',jewel(120,63,12)+
     path('M117 150Q131 180 93 208Q133 218 138 238Q168 182 128 148Z',pearl,deep,2.1)+
     path('M120 164Q136 183 108 207L133 216Q158 185 126 153Z','#198d96',gold,1.3)+
     flower(131,193,10,'#ffb1cd')+star(133,178,4)+
     oval(120,134,52,20,'#403568',glint,2.6)+
     outline('M120 98V163',glint,2.5)+
     dot(120,148,11,'url(#sun)',deep,2)+dot(117,145,3,glint)+
     path('M66 134C55 101 87 70 112 67C156 60 183 109 174 134Q119 105 66 134Z','url(#jewel)',glint,3)+
     path('M69 126Q74 83 113 72Q84 87 83 121ZM154 118Q166 119 170 124Q168 103 151 88Q162 106 154 118Z',pearl)+
     outline('M65 135Q121 112 175 135M104 75Q120 70 140 78M85 139Q124 152 148 141',glint,2.5)+
     flower(121,96,19,'#fda0b5')+flower(97,108,7,paper)+flower(145,107,8,gold))+
   star(182,118,11)+star(70,138,7)+star(93,77,6)+flower(172,196,7,'#debdf0')+star(75,202,4)
}
function treats(){
 const ball=(x,y,color)=>at(x,y,
   dot(0,0,23,color,deep,2.4)+path('M-22 0Q-8 29 22 1Q12 42 -22 0','#a44756')+
   path('M-17 -4Q-16 -15 -6 -16Q-16 -6 -11 -2Z',paper)+
   outline('M-21 -8Q-15 -28 8 -20',glint,1.8)+dot(-5,-12,2,'white'))
 return sun(132,115,55)+bough()+cloud(143,116,1,'#805077')+
  path('M25 196L211 196Q203 210 152 220L145 238H93L87 220Q28 212 25 196Z',gild,deep,2)+
  oval(119,194,94,23,'#993749',glint,2)+oval(119,192,87,19,deep,gold,1.6)+
  group('rotate(32 154 119)',path('M151 42H157V202H151Z',gold,deep,1.5)+
    ball(154,76,'#ff95b3')+ball(154,118,pearl)+ball(154,159,'#a7cc7a')+flower(158,79,10,'#ffeebe'))+
  path('M37 134H120Q119 191 92 192H60Q38 186 37 134Z',pearl,deep,2.3)+
  oval(78,134,42,12,paper,deep,2)+oval(78,136,36,8,'#5e985d',gold,1.4)+
  path('M41 149Q89 162 117 145L108 179Q71 194 47 173Z','#1b6466',gold,1.2)+
  outline('M59 193H95M65 118C55 104 81 106 68 89M81 122C64 110 106 106 93 93',glint,2.5)+
  flower(75,166,14,gild)+flower(97,161,6,'#fdb99c')+flower(178,179,20,'#ff9d94')+
  flower(149,195,10,paper)+star(128,83,7)+star(170,125,8)
}
function revel(){
 const mask=mirror(
  path('M120 97C98 101 76 62 37 60Q33 103 61 133Q47 178 120 207',pearl,deep,3.8)+
  path('M46 70Q79 81 93 105Q68 102 63 122Q50 115 46 70Z','#b23337',gold,1.6)+
  path('M54 80Q63 103 77 98Q75 88 54 80Z',gild)+
  path('M59 132Q64 118 79 114Q66 131 81 140Q103 160 111 181Q98 164 83 165Q71 154 59 146Q65 158 60 160Z','#ef8b6f')+
  path('M70 126Q93 130 107 155Q68 156 70 126Z',deep,gold,1.9)+
  path('M78 136Q93 140 98 149Q75 146 78 136Z',gild)+
  path('M71 110Q87 107 101 122Q83 116 71 110M81 126Q96 124 104 143Z','#bc253d')+
  path('M59 148L87 163L64 161L91 169L75 177L81 175L110 186L90 189Q61 170 59 148Z','#b42443')+
  outline('M92 173Q97 177 102 177M76 160Q83 164 91 164M113 186L120 181M87 103Q102 109 105 121','#ad3341',2)+
  at(56,166,outline('M0 -19Q-20 -7 0 3T-9 14M-9 8l-12 23M-9 8l-4 23M-9 8v21','#cf4d55',3.1)+dot(-8,6,11,'url(#sun)',deep,1.8)+jewel(-8,7,5)))
 return sun(120,118,70)+rays(120,132,60,i=>[78,i%2?99:112],glint,1.5)+
  mask+path('M118 102H122V201H118Z',paper)+
  path('M110 169Q121 162 130 169Q120 184 110 169Z',deep)+
  path('M104 111Q118 112 120 135Q123 112 136 111Q126 122 120 140Q114 122 104 111Z','#b52b40')+
  jewel(120,102,12,'#be273e')+
  flower(173,99,17,'#ff8499')+flower(186,120,9,pearl)+
  star(54,98,7)+star(132,73,7)+star(146,196,6)
}

function stall(id,tint){
 const icon=charm(id).replace('<svg ','<svg width="156" height="156" x="42" y="58" ')
 return dot(120,136,98,tint,gild,2.3)+ring(120,136,93,gold)+
   rays(120,136,64,i=>[i%8?85:78,i%4?89:94],glint,1.3)+ring(120,136,82,gild,1.4)+
   group('rotate(-12 120 136)',outline('M33 136Q120 65 207 136Q120 207 33 136Z',gold,1.5))+
   icon+mirror(star(32,67,9,glint)+star(47,220,5,gild)+dot(30,215,2.3,glint))+
   star(120,231,8,glint)
}
const illustrations={
 fortune:[()=>stall('fortune','#57243b'),'#1d1634','#8d3348','#e87c66','#ffd29a'],
 capsule:[()=>stall('capsule','#182047'),'#141335','#33558a','#c68663','#abe7ed'],
 snack:[()=>stall('snack','#4e2643'),'#241936','#684161','#efa176','#ffdfaa'],
 walk:[walk,'#270f30','#912941','#fa9452','#ffad81'],
 ride:[ride,'#221844','#485c9e','#e78081','#a5e3ff'],
 night:[night,'#181936','#523e81','#ed6678','#ffd890'],
 street:[street,'#141b40','#2d7387','#9edcc1','#a7f5ed'],
 angling:[angling,'#172039','#215162','#da8a79','#f4d599'],
 pond:[pond,'#16283e','#226574','#e3ad84','#92e4e9'],
 range:[range,'#161637','#354566','#cc5c4a','#92e4e9'],
 sakura:[sakura,'#253767','#628ed3','#ffc3b5','#ffdeed'],
 chimes:[chimes,'#151b35','#315481','#a2dbc9','#bbf9f8'],
 treats:[treats,'#47153b','#b54356','#f5c076','#ffd793'],
 revel:[revel,'#2b1039','#8c2141','#ffae4f','#ffada8'],
 back:[reverse,'#1a1435','#69385c','#432959','#ff91b9'],
 feather:[feather,'#0a2e50','#127573','#ade8c5','#bcfff8'],
 rise:[rise,'#241640','#6353a6','#ffbfa2','#dbc5ff'],
 tide:[tide,'#171a4a','#26649c','#81daca','#acddff'],
 comet:[comet,'#381932','#a84645','#f4b743','#ffd894'],
 curl:[curl,'#241639','#562961','#df7690','#ffbcda'],
 lotus:[lotus,'#28194a','#773466','#ffc086','#ffcbfa']
}
const numbers=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII']
const images=new Map()
// The small hand and the full-size print share an indigo-to-champagne
// scale. Mix each original pigment into that scale once, when generating
// the SVG. No live filtering of the game scene or the character.
const inkScale=[
 [12,15,32],[28,32,52],[48,57,75],[78,89,98],[127,131,127],
 [185,160,123],[223,196,152],[245,225,189],[255,248,227]
]
function engrave(pigment){
 const samples=new Map()
 function ink(hex){
   if(!samples.has(hex)){
     const rgb=hex.slice(1).match(/../g).map(x=>parseInt(x,16))
     const tone=(rgb[0]*.27+rgb[1]*.61+rgb[2]*.12)/32
     const k=Math.floor(tone)
     const mapped=rgb.map((c,j)=>{
       const a=inkScale[k][j],b=inkScale[k+1][j]
       const shade=a+(b-a)*(tone-k)
       return Math.round(shade+(c-shade)*pigment).toString(16).padStart(2,'0')
     })
     samples.set(hex,'#'+mapped.join(''))
   }
   return samples.get(hex)
 }
 return svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace(/#[a-f0-9]{6}\b/gi,ink))
}
const pocket=engrave(.27),illuminated=engrave(.62)

export function plate(id,n=0,lit=false){
 const key=id+'-'+n+(lit?'-lit':'')
 if(!images.has(key)){
  const [draw,...palette]=illustrations[id]
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 440" stroke-linejoin="round" stroke-linecap="round">'+
   frameDefs(...palette)+'<rect x="1" y="1" width="238" height="438" rx="4" fill="url(#base)"/>'+
   (id==='back'?reverse():at(0,32,'<g clip-path="url(#vista)">'+sky(n+1)+draw()+'</g>'))+
   border(numbers[n],palette[3],id==='back')+'</svg>'
  const drawPrint=lit||id==='back'?illuminated:pocket
  images.set(key,drawPrint(svg))
 }
 return images.get(key)
}

// All uses share one cached drawing. The rotating part of the HUD is the
// small compass needle outside this seal, never the moon itself.
let seal
export function moonSeal(){
 if(!seal){
   const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" stroke-linejoin="round" stroke-linecap="round">'+
    frameDefs('#221938','#584376','#9b6791','#f3afff')+
    dot(120,120,98,'url(#base)',gild,3)+brassDome(120,120,86)+
    ring(120,120,77,gold,1.7)+ring(120,120,72,gold,.9)+
    at(120,120,rotate(4,()=>jewel(0,-99,14,'#d77664')+star(0,-71,6)))+
    path('M123 59A62 62 0 1 0 179 142A57 57 0 0 1 123 59Z',gild,glint,1.5)+
    outline('M78 87Q41 151 125 177','#9d5c57',1.5)+
    star(145,104,27,paper)+star(160,83,8,gold)+star(122,118,7,glint)+star(77,127,10,'#a46461')+
    dot(145,104,3.4,'#b57258')+'</svg>'
   seal='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
 }
 return seal
}
export const cornerFrame='<div class="tarotFrame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'

// A circular stamp cut from the very same artwork as the entrance ticket.
export function roomSeal(id){
 const key='seal-'+id
 if(!images.has(key)){
   const [draw,...palette]=illustrations[id]
   const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" stroke-linejoin="round" stroke-linecap="round">'+
     frameDefs(...palette)+
     '<clipPath id="seal"><circle cx="120" cy="120" r="95"/></clipPath>'+
     dot(120,120,111,'url(#base)',gild,4)+
     '<g clip-path="url(#seal)">'+at(0,-15,sky(3)+draw())+'</g>'+
     ring(120,120,95,gild,4)+brassDome(120,120,99)+
     at(120,120,rotate(4,()=>jewel(0,-106,10,palette[3])))+'</svg>'
   images.set(key,illuminated(svg))
 }
 return images.get(key)
}
