// Small cut-paper portraits of the three tea companions.
const path=(d,c,edge='#512f3a',w=3)=>'<path d="'+d+'" fill="'+c+'" stroke="'+edge+'" stroke-width="'+w+'"/>'
const dot=(x,y,rx,ry,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'"/>'
const flip=body=>body+'<g transform="translate(300 0) scale(-1 1)">'+body+'</g>'
const glint=(x,y,r)=>'<path transform="translate('+x+' '+y+') scale('+r+')" d="M0 -8Q2 -1 7 0Q1 1 0 8Q-2 1 -7 0Q-2 -2 0 -8" fill="#fff8b5"/>'
const pin=(x,y)=>'<g transform="translate('+x+' '+y+')">'+Array.from({length:6},(_,i)=>'<g transform="rotate('+60*i+')">'+dot(0,-13,7,10,'#bd624e')+dot(0,-13,6,8.5,'#fff8d6')+'</g>').join('')+dot(0,0,7,7,'#ffb42d')+'</g>'
function eye(color){
 return path('M90 122Q108 107 127 124Q110 118 93 128L83 118Z','#4a2737')+
 dot(109,139,15,21,'#fff')+dot(110,137,12.5,20,'#4f303b')+
 dot(110,140,10,15,color)+dot(110,133,7.6,13,'#3a2b43')+
 dot(106,127,5,6,'white')+dot(115,138,2,2.4,'#fff')+glint(113,149,.65)
}
export function portrait(id){
 const whale=id==='ds',sailor=id==='kirishima-mio'
 const hair=whale?'#b9eced':sailor?'#453f72':'#ff9868'
 const shade=whale?'#62aebd':sailor?'#28274f':'#ca5544'
 const light=whale?'#f3fff8':sailor?'#8874ad':'#ffd08e'
 const cloth=whale?'#3d90ad':sailor?'#303858':'#36887f'
 const head=whale?path('M55 135Q2 52 54 55Q38 26 56 18Q84 28 82 53Q145 -11 225 44Q264 70 253 144L228 180L56 169Z','#4695af')+
 path('M37 125Q42 13 147 23Q242 14 263 120L247 139L50 144Z','#397caa')+
 flip(dot(76,65,6,9,'#223653')+dot(74,62,2,3,'#fff')+dot(69,80,10,5,'#f59598'))+
 path('M123 46Q150 59 177 46','none')+path('M143 24Q105 -1 131 0Q147 3 151 19Q161 -7 174 4Q177 13 154 25','#8cdcf3')+
 path('M52 112Q147 5 249 113Q152 72 52 136Z','#f5f6db'):
 path('M50 121C30 60 75 16 148 18Q231 13 251 106Q201 64 143 62Q77 81 50 121Z',hair)
 const hairpin=sailor?
 path('M102 35Q123 1 164 9Q198 6 220 34L213 53Q150 29 102 50Z','#fff1d5')+
 path('M101 45Q150 25 218 46L213 58Q147 37 104 56Z','#36456d')+
 path('M225 75Q258 47 267 65L251 95L232 91L249 116L218 106Z','#eaeaf9')+glint(232,78,1.45):
 whale?glint(208,51,1.2)+glint(195,39,.65):
 path('M207 80Q226 31 251 41Q262 56 242 89L214 94L247 123L208 120Z','#418e74')+pin(225,80)+pin(244,103)
 const blush=flip(dot(85,161,18,9,'#ffada2')+
 path('M75 162L78 157M82 163L85 158M89 162L92 157','none','#da736e',1.9))
 const sides=flip(path('M73 67Q54 141 82 160L82 139Q85 165 101 177Q93 161 97 153Q67 122 85 70Z',hair))
 const cheeks=path('M66 100C47 167 90 196 149 200Q254 194 235 98L180 45H100Z','#ffdeb7')+
 dot(150,142,78,53,'#ffe7c9')+blush
 const fringe=path('M63 111Q49 78 102 55Q133 37 159 58Q224 39 238 122Q206 115 187 82Q190 100 207 111Q159 112 146 75Q134 109 111 117L115 94Q94 113 63 111Z',hair)+
 path('M77 88Q90 66 121 62L110 69L129 64Q101 74 92 89L94 81ZM155 67Q185 66 199 78L181 73L184 78Z',light,'none')+
 path('M141 73Q140 88 134 94M180 92Q185 102 193 104','none',shade,2)
 const back=flip(path('M148 24Q53 9 44 98Q17 151 52 180L32 174Q54 223 119 198L124 46Z',shade)+
 path('M62 96Q37 144 65 179L57 152Q67 174 86 181Q61 143 86 108Z',hair))
 const mantle=path('M89 269Q72 212 124 192H176Q226 207 216 270Z',cloth)+
 flip(path('M120 189L86 209L135 242L150 223Z','#fff6d8')+
 path('M103 209L134 231L146 220','none',cloth,3))+
 dot(151,227,11,11,'#ffca62')+glint(151,226,.8)
 const hands=flip(path('M66 243Q60 224 76 215Q89 203 103 219L119 243Z',cloth)+
 path('M75 224Q62 210 79 207Q78 194 89 201Q94 194 101 202Q111 198 111 215Q103 229 75 224Z','#ffe0bb')+
 path('M82 205L83 211M91 204L92 211M101 205L100 211','none','#d7977e',1.9))
 const tail=whale?path('M62 223Q29 213 26 185Q5 182 8 161Q24 153 34 169Q36 150 56 149Q60 174 40 185Q39 201 66 191Z','#5db9d5'):''
 return '<svg class="portrait" aria-hidden="true" viewBox="0 0 300 233" stroke-linecap="round" stroke-linejoin="round">'+
 tail+back+mantle+'<g class="head">'+cheeks+head+sides+fringe+
 '<g class="eyes">'+flip(eye(whale?'#43b7c8':sailor?'#98a7f1':'#68c8a5'))+'</g>'+
 '<g class="joy">'+flip(path('M94 143Q108 125 124 143','none','#572f42',5))+blush+'</g>'+
 '<g class="little">'+path('M140 165Q150 174 160 165','none','#963e48',3)+'</g>'+
 '<g class="happy">'+path('M137 164Q150 170 163 164Q150 193 137 164Z','#c94654','#953345',2)+dot(150,175,5,2,'#ff9f91')+'</g>'+
 hairpin+'</g><g class="paws">'+hands+'</g></svg>'
}
export function grip(){
 return '<svg viewBox="0 0 300 80" class="grip" aria-hidden="true">'+flip(
 path('M107 -10Q49 -22 18 25L35 50L70 37Q77 8 108 12Z','currentColor')+path('M33 51Q27 36 39 36Q43 24 50 33Q59 27 60 36Q71 31 67 43Q81 46 72 58Q51 70 33 51','#ffdfbb')+
 path('M43 37L46 45M52 36L55 43M62 39L63 45','none','#cc7d59',2))+'</svg>'
}
