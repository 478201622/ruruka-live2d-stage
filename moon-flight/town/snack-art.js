// Small enamel menu illustrations. Distinct paint IDs allow a dish on the
// counter, in the parcel and on the action bar at the same time.
const star=(x,y,r,color='#ffed9e')=>`<path transform="translate(${x} ${y}) scale(${r/8})" d="M0-8 2-2 8 0 2 2 0 8-2 2-8 0-2-2Z" fill="${color}" stroke="none"/>`
const petal=(x,y,r,color)=>`<g transform="translate(${x} ${y}) scale(${r/9})" fill="${color}" stroke="none">${[0,72,144,216,288].map(a=>`<path transform="rotate(${a})" d="M0 1Q-6-5-2-9L0-7 2-9Q6-5 0 1Z"/>`).join('')}<circle r="2" fill="#ffe4a3"/></g>`
const paths={
 mint_cone:(a,b)=>`
  <path fill="${b}" d="M29 51Q45 54 66 50L51 88Q49 92 45 88Z"/>
  <path d="m34 58 19 22m-13-25 17 18m-9-18 12 11m-4-11 6 5M61 54 40 76m13-21L37 69m8-14L35 64m26 0L43 82m11-5-8 10" fill="none" stroke="#9b563a" stroke-width="1.6"/>
  <path d="M29 48 46 85" stroke="#fff3b0" stroke-width="2" fill="none"/>
  <path d="M26 45Q22 35 30 25T53 17Q72 21 71 41C80 50 69 56 62 53Q50 60 43 54C40 53 44 65 37 63S34 53 31 53C21 57 18 46 26 45Z" fill="#ffc2b3"/>
  <path d="M25 48Q29 51 32 46M36 48Q42 54 47 48M52 49Q55 53 63 49" stroke="#fff4d8" stroke-width="2.7" fill="none"/>
  <path d="M27 30C22 4 59-2 67 22C68 26 65 27 69 29C78 36 68 40 63 38C62 48 49 39 46 41C38 49 36 36 29 40C21 44 17 32 27 30Z" fill="${a}"/>
  <path d="M31 24Q34 14 45 13" stroke="#f4fff0" stroke-width="4" fill="none"/>
  <path d="m52 23 4 2m-14-1 2-3m-12 9 2 2m24-1 2-3m-12 6h3" stroke="#804746" stroke-width="3"/>
  <path d="M54 12Q62 1 69 10Q67 18 54 12Z" fill="#a1cd70"/>
  ${star(75,17,6)}${star(22,62,4)}`,
 sakura_taiyaki:(a,b)=>`
  <path d="M32 28Q34 15 53 13L56 21Q70 20 79 33L91 27Q90 43 79 50L88 66Q78 66 68 57Q49 78 23 69L11 61Q3 47 16 39Z" fill="#e99765"/>
  <path d="M10 55Q17 59 24 60Q46 69 72 48L82 57" stroke="#954252" fill="none" stroke-width="5"/>
  <path fill="${a}" d="M9 46C10 33 22 22 39 21L51 14 57 22Q69 22 76 33L91 24Q91 39 79 45Q87 49 88 60L73 53Q57 67 41 67L35 75 27 65Q12 64 8 53L14 50Z"/>
  <path d="M42 23Q51 41 34 64M48 27q13 5 0 11m1 1q12 5-2 11m-2 1q12 5-2 10m14-29q12 6 0 11m-2 1q12 5-3 11m11-17q11 5-3 11m12-6 14-11M75 46l8 7" fill="none" stroke="#ae5a3f"/>
  <path d="M48 45Q57 41 58 51L43 55Z" fill="${b}"/>
  <path d="M21 33Q26 27 36 27M17 54Q25 60 30 60" stroke="#fff3b3" stroke-width="3" fill="none"/>
  <circle cx="27" cy="41" r="7" fill="#ffe79f"/><circle cx="27" cy="41" r="3.7" stroke="none" fill="#66353b"/><circle cx="28" cy="40" r="1.6" fill="#fffce2" stroke="none"/>
  ${petal(66,64,10,'#ffb1bf')}${petal(75,72,5,'#fff0d9')}${star(23,17,5)}`,
 candied_apple:(a,b)=>`
  <path d="M42 51H51V86Q47 90 43 86Z" fill="${b}"/>
  <path d="M44 18Q48 11 45 6L51 6 49 20" fill="#915048"/>
  <path d="M49 15Q57 2 69 10Q64 18 49 15Z" fill="#a4cd76"/>
  <path d="M45 17C13 7 9 43 22 58Q23 65 29 64Q33 70 44 66Q55 69 64 64C70 66 73 64 72 57C85 37 77 15 58 15Q52 15 45 17Z" fill="${a}" stroke="#753140"/>
  <path d="M22 48Q40 73 70 50Q69 64 58 63Q55 64 44 62C36 65 25 59 22 48Z" fill="#ad3540" stroke="none"/>
  <path d="M30 56Q38 61 44 59M60 20Q67 21 71 30M22 42Q21 27 30 22" stroke="#ffcc80" stroke-width="2.6" fill="none"/>
  <path d="M28 36Q29 28 37 26" stroke="#fff4d1" stroke-width="5.4" fill="none"/>
  <path d="M39 70 55 67M54 67l-1 6-14-3" stroke="#f3c076" stroke-width="3.5"/>
  ${star(67,42,8)}${star(80,54,4)}${star(18,18,5)}`,
 seasalt_dango:(a,b)=>`
  <g transform="rotate(28 48 48)">
   <path d="M45 4H51V90L45 92Z" fill="${b}"/>
   <ellipse cx="48" cy="61" rx="17" ry="13" fill="#7eb2ad"/>
   <path d="M35 61Q43 69 59 63" fill="none" stroke="#659399" stroke-width="4"/>
   <ellipse cx="48" cy="42" rx="18" ry="14" fill="${a}"/>
   <path d="M35 45Q44 51 59 46" fill="none" stroke="#d6ae83" stroke-width="3"/>
   <ellipse cx="48" cy="22" rx="18" ry="14" fill="#ffd1c2"/>
   <path d="M33 27C29 18 35 10 45 9Q57 8 64 16C69 23 60 27 53 22Q48 18 46 27Q43 34 40 28Q39 24 33 27Z" fill="#fff6d9"/>
   <path d="M38 18Q41 14 46 14M36 41Q37 38 41 37M38 60Q40 57 43 57" stroke="#fffdf4" stroke-width="3.4" fill="none"/>
   <path d="M50 15h1m6 3h1m-11 5h1" stroke="#849ab6" stroke-width="2.7"/>
   <path fill="#fff4d9" d="M31 52Q47 58 63 52Q60 60 52 57C49 59 52 65 46 64Q44 64 43 59Q33 61 31 52Z"/>
  </g>
  ${star(18,45,5)}${star(74,56,6)}`,
 osmanthus_jelly:(a,b)=>`
  <ellipse cx="47" cy="74" rx="39" ry="11" fill="#bed4d8"/>
  <ellipse cx="47" cy="71" rx="38" ry="9" fill="#fff3d8"/>
  <path d="M21 31Q22 23 48 22Q72 22 74 31L67 65Q47 78 29 64Z" fill="${a}"/>
  <path d="M25 46Q39 51 49 49Q66 48 71 40L67 62Q46 74 30 62Z" fill="#a64a46" opacity=".65" stroke="none"/>
  <ellipse cx="47" cy="30" rx="26" ry="9.2" fill="${b}"/>
  <path d="M18 30Q22 20 47 20T76 30L68 66Q48 83 27 66Z" fill="#f8eed6" fill-opacity=".18" stroke="#f4e6d2" stroke-width="2.6"/>
  <path d="M27 37 32 60M69 39 65 56M26 29Q31 25 40 25" fill="none" stroke="#fff8de" stroke-width="3.2"/>
  <path d="M53 32 74 12Q81 5 85 10T79 19L56 34" fill="#e2bf99" stroke-width="1.3"/>
  <path d="M47 28Q32 10 46 7Q56 11 47 28M49 28Q52 11 64 16Q65 24 49 28" fill="#a9c477"/>
  ${petal(43,31,6,'#fff1b8')}${petal(52,29,4.5,'#ffedac')}${petal(52,56,5,'#ffd078')}${petal(41,49,4,'#ffda76')}${star(15,36,5)}`,
 star_shaved_ice:(a,b)=>`
  <path d="M57 41 78 12Q81 8 85 12Q88 15 83 19L61 44Z" fill="#f0c693"/>
  <path d="M11 51Q9 45 15 41Q13 35 21 31Q19 23 27 22Q30 14 37 15Q48 6 55 14Q65 11 68 22Q76 23 75 33Q84 36 81 42Q87 45 82 52Z" fill="${a}"/>
  <path d="M21 31Q18 24 26 22Q30 15 37 15Q48 6 55 14Q65 12 68 22Q74 21 75 32C67 39 64 27 60 33Q61 45 53 43C49 42 52 33 47 34Q39 37 38 31Q35 27 28 34Q22 38 21 31Z" fill="#fff3df" stroke="#c4acc4" stroke-width="1.3"/>
  <path d="M43 64H53V79L66 82Q47 88 30 82L43 78Z" fill="#adbbdd"/>
  <path d="M8 49Q45 57 87 49Q83 70 48 73Q14 70 8 49Z" fill="${b}"/>
  <path d="M11 51Q47 59 85 51M23 57Q27 64 39 66" fill="none" stroke="#fff4c8" stroke-width="2.8"/>
  ${star(43,22,11)}${star(68,40,7)}${star(57,61,5)}${star(15,18,6)}${star(24,43,4)}`
}
const inks={
 mint_cone:['#c6ffe6','#58b5ae','#f9c981','#c87942'],
 sakura_taiyaki:['#ffe49e','#da7440','#ffc579','#a54446'],
 candied_apple:['#ffad80','#c22d49','#ffe3a7','#c38160'],
 seasalt_dango:['#ffffe2','#edc886','#f7d49a','#b87850'],
 osmanthus_jelly:['#ffeb8b','#b34030','#ffd478','#ef8931'],
 star_shaved_ice:['#8ddfee','#6f71c2','#bcd9e4','#7865a4']
}
let serial=0
export function snackArt(id){
 if(!Object.hasOwn(paths,id))return ''
 const token='streetFood'+(++serial)
 const [a,b,c,d]=inks[id]
 const gradient=(k,x,y)=>`<linearGradient id="${token+k}" x2=".28" y2="1"><stop stop-color="${x}"/><stop offset="1" stop-color="${y}"/></linearGradient>`
 return `<svg class="snackArt" aria-hidden="true" viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg">
   <defs>${gradient(0,a,b)}${gradient(1,c,d)}</defs>
   <g stroke="#71384a" stroke-linejoin="round" stroke-linecap="round" stroke-width="2">${paths[id]('url(#'+token+'0)','url(#'+token+'1)')}</g>
 </svg>`
}
