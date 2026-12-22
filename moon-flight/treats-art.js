// Original illustrated sweets. Symbols are shared by the large tray,
// miniature wish slips, the next basket and the actual closing plates.
const o=(x,y,r,h,fill)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+h+'" fill="'+fill+'"/>'
const p=(d,c,s='none',w=1.7)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const g=(t,b)=>'<g transform="'+t+'">'+b+'</g>'
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const gradient=(name,colors,h=false)=>'<linearGradient id="ink-'+name+'" '+(h?'x2="1" y2="0"':'x2="0" y2="1"')+'>'+
 colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>'
const color=n=>'url(#ink-'+n+')'
const ink='#783c32'
const hull=(d,c)=>p(d,c,ink,2.7)
const leaf=p('M0 0Q-8 -16 -31 -14Q-17 7 0 0','#5aa275','#3c6b43')+p('M-4 -1L-21 -10','none','#b1d986')
const gloss=p('M0 0Q3 -8 12 -8','none','#fff9dc',4)+o(16,-8,2,1.8,'#fffbe6')
const fruit=hull('M-16 -2Q-17 -16 -6 -15Q-1 -16 0 -13Q19 -19 16 -2Q13 13 0 16Q-12 12 -16 -2',color('berry'))+
 p('M-10 -11L-14 -17L-4 -15L0 -21L4 -15L14 -16L9 -10L1 -12Z','#78ac4d','#456837')+
 rep(7,k=>o([-10,-4,4,10,-6,1,6][k],[-5,-6,-5,-6,2,6,2][k],1,1.7,'#ffdd83'))+o(-8,-8,3.4,1.7,'#ffb6a3')
const shine=o(-8,-11,5,2.6,'#fff8e5')+o(-15,-6,1.8,1.8,'#fff8e5')
const cream=hull('M-15 3Q-17 -4 -9 -10Q-5 -14 -6 -21Q4 -20 11 -12Q23 1 12 8Q-3 15 -15 3',color('cream'))+
 p('M-9 6Q1 1 0 -11Q9 -1 -3 8M6 6Q12 0 8 -6Q15 1 6 6','#ebbb88')
const cake=hull('M19 46L91 27L139 49V96L57 120L19 94Z',color('sponge'))+
 p('M19 61L57 83L139 61V81L57 103L19 81Z','#fff6db')+
 rep(3,i=>g('translate('+(68+i*26)+' '+(87-i*7)+') skewY(-15)',p('M-10 10Q-9 -7 0 -6Q9 -5 10 10Z','#e4534d')+p('M-4 10Q-3 1 0 0Q5 4 4 10','#ffa984')))+
 p('M20 78L57 101L138 80','none','#ef9775',3)+p('M57 62V118L19 94V48Z','#b165512e')+
 p('M19 44L57 62L139 44V59L56 79L19 60Z','#fff1cf',ink,2)+
 hull('M19 44L99 23Q125 26 139 44L57 66Z',color('cream'))+
 p('M58 69L137 48L137 53L58 74Z','#fffdf3')+p('M58 104L135 84','none','#ffe7bf',3)+
 g('translate(50 45) scale(.77)',cream)+g('translate(106 36) scale(.85)',cream)+
 g('translate(84 33) rotate(7) scale(1.16)',fruit)+g('translate(99 26) scale(-.76 .76)',leaf)+
 rep(8,i=>o(65+i*9,107-i*2.5+(i%3)*2,1.3,1,'#db8c51'))
const pudding=hull('M38 41C28 52 25 81 23 88C21 121 139 121 137 88L122 41Z',color('custard'))+
 p('M38 57L31 87Q31 94 39 95L48 60Z','#fff5b1')+
 p('M109 60L122 93Q134 89 131 82L121 54Z','#dc762a55')+
 p('M28 96Q80 123 134 96Q115 111 80 112Q44 112 28 96','#d47a36')+
 hull('M35 41C34 21 119 21 124 40L127 55Q116 58 109 55Q107 74 99 66L97 58Q72 66 60 56L57 68Q53 78 48 68L47 55L34 53Z',color('syrup'))+
 o(80,40,42,13,'#be5227')+o(79,38,37,10,'#ec8434')+
 p('M44 40Q52 28 78 31Q54 35 48 42','#ffe0a5')+
 g('translate(80 32) scale(.92)',cream)+g('translate(96 26) rotate(22) scale(-.7 .7)',leaf)+
 o(72,18,11.5,10.5,ink)+o(72,17,10,9,color('berry'))+o(68,14,3,2,'#fff4db')+
 p('M39 76L37 84M53 79L52 85','none','#fffbd5',4)
const dango=g('rotate(-33 80 72)',
 hull('M-4 68H160V76H-4Q-10 72 -4 68',color('sponge'))+
 ['moss','cream','pink'].map((n,i)=>g('translate('+(40+i*41)+' 69)',
 hull('M-26 3Q-28 -21 -4 -26Q24 -28 26 -2Q29 24 3 26Q-21 26 -26 3',color(n))+
 p('M-22 10Q0 30 23 6Q7 38 -16 20','#8a33221e')+g('translate(-18 -3)',gloss)+
 rep(7,j=>o(-15+((j*11)%31),9-(j*7%18),1,1,'#fffad074')))).join('')+
 g('translate(122 51) rotate(-9) scale(.63)',leaf))
const dorayaki=g('rotate(-9 80 72)',
 hull('M15 76C10 118 141 123 146 76L133 65L27 63Z',color('bun'))+
 hull('M18 67Q17 58 30 59Q65 48 122 59Q139 55 143 74Q138 87 126 86Q113 96 106 90Q78 105 53 93Q31 96 18 80Z','#713443')+
 rep(12,i=>o(29+i*9,76-5*Math.cos(i*.54)+i%3*2,3.8,2.8,i%2?'#a45450':'#cd7661'))+
 hull('M13 58C17 17 128 8 147 56C159 94 5 93 13 58',color('bun'))+
 o(80,51,61,25,color('toast'))+
 p('M28 47Q39 24 77 28Q43 33 33 49','#ffd378')+
 rep(22,i=>o(28+(i*37%101),43+(i*11%17)+Math.sin(i)*8,1.4,1.1,'#ac533d66'))+
 g('translate(86 52) scale(1 .58)',rep(5,i=>g('rotate('+i*72+')',o(0,-11,6,10,'#974529')))+o(0,0,5,5,'#ffbe5a')))
function cookie(n){
 return hull('M-48 5C-47 -36 48 -36 48 5Q44 29 0 29Q-48 27 -48 5',color(n))+
  p('M-44 2Q-1 38 46 3Q41 24 0 25Q-34 23 -44 2','#76375233')+
  rep(13,i=>o(-42+i*7,10+11*Math.sin(Math.PI*i/12),4.3,3.8,color(n)))+
  p('M-32 -6Q-12 -20 2 -14','none','#fff9d8',3)+o(9,-13,2,2,'#fff9d8')
}
const macaron=g('translate(80 60) rotate(-11) scale(1.18 1.05)',
 g('translate(0 19)',cookie('pink'))+hull('M-46 12Q0 -13 46 12V20Q0 51 -46 19Z',color('cream'))+
 rep(10,i=>o(-39+i*8.8,20+8*Math.sin(Math.PI*i/9),4.7,4,'#fff7da'))+
 g('translate(0 -9)',cookie('pink'))+rep(15,i=>o(-32+i*5%69,Math.sin(i*2)*8-8,1,1.6,'#f6a255'))+
 g('translate(18 -27) scale(.6)',leaf)+g('translate(19 -28) scale(-.7 .7)',leaf)+o(16,-28,6,5,'#ffe296'))
const matcha=g('rotate(-7 80 70)',
 hull('M21 74C20 45 36 31 65 24Q104 15 126 35Q149 55 137 91L102 108L46 115Z',color('roll'))+
 p('M84 40L113 30Q126 30 131 50L96 62Z','#d9e89080')+
 o(63,75,46,44,ink)+o(63,75,43,41,color('moss'))+
 o(62,75,34,32,'#fdf6d5')+
 p('M97 77C93 38 39 42 37 73C34 105 81 106 82 79C83 62 55 57 53 74Q52 84 62 83','none','#699049',7)+
 o(63,80,6,5,'#873b3e')+o(79,88,4,4,'#9d5149')+
 g('translate(88 34) scale(.94)',cream)+g('translate(79 26) rotate(27) scale(.78)',leaf)+
 g('translate(94 23) rotate(25) scale(-.58 .58)',leaf)+o(88,22,7,5,'#ec8b55'))
const foods={cake,pudding,dango,dorayaki,macaron,matcha}

function stamp(){
 return rep(5,i=>g('rotate('+i*72+')',p('M0 -2Q-12 -10 -6 -18L0 -16L6 -18Q13 -10 0 -2','currentColor')))+o(0,0,3.3,3.3,'#ffdf8b')
}
const sprig=rep(8,i=>g('translate('+(8*i)+' '+(-5+Math.sin(i*3)*8)+') rotate('+(-11+i*25)+') scale(.38)',stamp()))
function plate(petal){
 const rim=petal?'#cd6668':'#348b94', glaze=petal?'#f8dcd0':'#c2e2d8'
 const motif=petal?stamp():p('M9 -18A20 20 0 1 0 18 11A17 17 0 0 1 9 -18','currentColor')
 return '<g transform="translate(180 91)" color="'+rim+'">'+
 o(0,9,169,74,'#34111260')+o(0,5,174,74,rim)+o(0,0,176,74,'#663628')+
 o(0,-2,174,73,'#f3bd68')+o(0,-2,171,71,color('porcelain'))+
 o(0,-2,165,68,rim)+o(0,-2,162,66,glaze)+
 rep(38,i=>{const a=i*Math.PI/19;return g('translate('+157*Math.cos(a)+' '+(-2+62*Math.sin(a))+') scale(.95 .67)',o(0,0,2.6,2.6,rim))})+
 o(0,-2,148,59,rim)+o(0,-2,146,57,'#eab866')+o(0,-2,143,55,color('inside'))+
 '<g opacity=".13">'+g('translate(0 -5) scale(2 1.5)',motif)+'</g>'+
 g('translate(-157 -2) scale(.58)',motif)+g('translate(157 -2) scale(.58)',motif)+
 p('M-109 -54Q0 -86 105 -54','none','#fffdf0',3)+'</g>'
}
export function definitions(){
 const palettes={
  berry:['#ff8875','#eb4140','#aa233c'],pink:['#ffe1ea','#ff9fb0','#de567d'],
  moss:['#e5f7bb','#9cc366','#5c954f'],cream:['#fffef4','#fff3d5','#edc499'],
  sponge:['#ffedb1','#ffc172','#e79447'],syrup:['#a63d24','#d95e2a','#90401d'],
  bun:['#e67a29','#ffc96c','#d86f25'],toast:['#ffbe57','#de7228','#b75421'],
  roll:['#9cb253','#648647','#386045'],porcelain:['#fffdee','#fff4ce','#f3cd9f'],
  inside:['#dba67b','#f5d8b0','#fff2d2','#fff9ec'],sky:['#14264c','#375d84','#a585a2'],
  brass:['#8d4623','#ffe0a0','#d28740','#fff4ba','#9b552e'],tray:['#e79c51','#cc6e33','#853b23']
 }
 return '<svg width="0" height="0" class="library" aria-hidden="true"><defs>'+
 Object.entries(palettes).map(([k,v])=>gradient(k,v)).join('')+
 gradient('custard',['#eea034','#ffe597','#fff5a9','#ffc23a','#e18724'],true)+
 '<symbol id="blossom" viewBox="-22 -22 44 44">'+stamp()+'</symbol>'+
 Object.entries(foods).map(([id,art])=>'<symbol id="bite-'+id+'" viewBox="0 0 160 130" stroke-linecap="round" stroke-linejoin="round">'+
 o(81,109,60,11,'#6e271f24')+o(81,108,51,8,'#651e1828')+art+'</symbol>').join('')+
 ['flower','moon'].map(k=>'<symbol id="dish-'+k+'" viewBox="0 0 360 175">'+plate(k==='flower')+'</symbol>').join('')+
 '</defs></svg>'
}
export function use(name,cl=''){
 return '<svg class="'+cl+'" aria-hidden="true"><use href="#'+name+'"/></svg>'
}
export function sweet(id){return use('bite-'+id,'sweet')}

// Lattice, willow branches, peach blossom and two silk lanterns.
export function teaRoom(){
 const lantern=
  '<path d="M0 -140V-55M0 55V121" stroke="#ffcc7e" stroke-width="2"/>'+
  '<circle r="105" fill="#ffbd5620"/><circle r="73" fill="#ffaa6330"/>'+
  '<rect x="-41" y="-53" rx="32" width="82" height="106" fill="url(#ink-pink)" stroke="#804436" stroke-width="4"/>'+
  o(0,0,38,50,'#ffa257')+o(0,0,34,48,'#ffd585')+o(0,0,23,46,'#fff0b2')+
  rep(11,i=>p('M'+(-40+Math.abs(5-i)*2)+' '+(i*9-45)+'q'+(40-Math.abs(5-i)*2)+' 5 '+(80-4*Math.abs(5-i))+' 0','none','#d05a3859',1.2))+
  '<g color="#ca5540">'+g('scale(1.25)',stamp())+'</g>'+
  rep(2,i=>'<rect x="-21" y="'+(100*i-55)+'" width="42" height="11" rx="4" fill="#682e2b" stroke="#feb472" stroke-width="2"/>')+
  o(0,68,7,7,'#ffdd9d')+p('M-4 78L-9 125L8 125L4 78Z','#bd423c')+p('M-3 80L-6 119M0 83L1 125','none','#f0844f')
 const lattice='<rect width="296" height="365" fill="#7338386e"/>'+
 rep(10,i=>'<rect x="'+(i*33)+'" width="8" height="365" fill="#48283b" stroke="#251e37" stroke-width="2"/>')+
 rep(6,i=>'<rect y="'+(i*63)+'" width="300" height="8" fill="#432638" stroke="#211833" stroke-width="2"/>')+
 '<rect x="284" width="25" height="360" fill="#351d2c" stroke="#8d4433" stroke-width="4"/>'+
 p('M0 25Q229 31 356 234L0 19','#5c263e','#bc7557',4)
 const branches=p('M-22 6Q144 8 280 95L192 28L148 26Q268 25 396 100Q290 46 253 47Q365 124 443 131Q350 135 271 104Q201 57 141 55Z','#361f37')+
 '<g color="#ed94a2">'+rep(9,i=>g('translate('+(50+i*43)+' '+(27+i*11+Math.cos(i*5)*19)+') scale('+(i%3===1?.69:1)+') rotate('+i*51+')',sprig))+'</g>'
 const one=lattice+branches+g('translate(175 142)',lantern)
 return '<svg aria-hidden="true" viewBox="0 0 1600 320" preserveAspectRatio="xMidYMax slice">'+
 '<rect width="1600" height="320" fill="url(#ink-sky)"/>'+
 o(1108,128,137,137,'#ffda8922')+o(1108,128,94,94,'#fff4b52e')+o(1108,128,68,68,'#fff4cd')+
 rep(70,i=>o(180+(137*i)%1250,(i*59)%252,1+i%2*.7,1+i%2*.7,'#fff0b0a6'))+
 p('M0 309L334 180L506 251L660 180L923 227L1102 205L1253 119L1600 304V330H0','#384564')+
 p('M0 310L407 228L480 262L621 175L960 272L1105 194L1166 197L1355 143L1600 301V330H0','#202d4b')+
 rep(55,i=>o(250+(i*87)%1090,223+i*63%89,2.4,1.7,'#ffc57eac'))+
 rep(16,i=>'<g color="#db92ab">'+g('translate('+(300+i*70)+' '+(185+Math.sin(i*7)*45)+') rotate('+i*43+') scale(.4)',stamp())+'</g>')+
 '<path d="M0 305H1600M0 280H1600" stroke="#382137" stroke-width="15"/>'+
 one+g('translate(1600 0) scale(-1 1)',one)+'</svg>'
}
