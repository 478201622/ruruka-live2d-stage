// Transparent cutouts for the shelf, the bag and the score slip.
// Keep every SVG self-contained, including when the same prize appears twice.
const reflect=left=>left+'<g transform="translate(96 0) scale(-1 1)">'+left+'</g>'
const glint=(x,y,r=5)=>`<path transform="translate(${x} ${y}) scale(${r/5})" d="M0-6Q.8-1 5 0Q1 1 0 6Q-1 1-5 0Q-1-1 0-6" fill="#fff4b0"/>`
const flower=(x,y,r)=>`<g transform="translate(${x} ${y}) scale(${r/10})">
 ${[0,72,144,216,288].map(a=>`<path transform="rotate(${a})" d="M0 1Q-7-6-2-10L0-8L2-10Q7-6 0 1" fill="#ffdfd9"/>`).join('')}
 <circle r="2.6" fill="#ef6a63"/><circle r="1.2" fill="#ffdc7d"/></g>`
const star=`<path d="M0-11L3-3.5L11-3L5 2L7 10L0 6L-7 10L-5 2L-11-3L-3-3.5Z"/>`

const crane=`
 <path d="M37 21C31 18 11 4 22 4Q33 4 46 20Q58 4 69 5C84 7 60 21 56 22" fill="none" stroke="#f27766" stroke-width="4"/>
 <path d="M16 35L29 18H64L78 33L76 83Q50 91 18 85Z" fill="#297f96" stroke="#ffe3a9" stroke-width="2"/>
 <path d="M23 35L33 23H61L72 35L69 76Q46 84 24 78Z" fill="#49bfc0"/>
 <path d="M20 37H75M21 78Q44 84 73 77" fill="none" stroke="#ffe79d" stroke-width="2" stroke-dasharray="4 3"/>
 <path d="M16 36L38 29H57L78 35" fill="none" stroke="#ffac76" stroke-width="4"/>
 <path d="M46 16L57 25L46 34L35 25Z" fill="#d55457" stroke="#fff0bc" stroke-width="2"/>
 <path d="M24 43L44 54L51 47L55 54L70 40L62 62L39 74L28 59L24 61L30 53L40 59Z" fill="#f9e5cd"/>
 <path d="M24 43L46 65L40 59ZM39 74L46 65L62 62ZM51 47L55 54L46 65Z" fill="#f39a88"/>
 <path d="M24 43L44 54L46 65ZM70 40L62 62L46 65Z" fill="#fffdf2"/>
 <path d="M30 53L40 59L39 74L28 59Z" fill="#ffd37f"/>
 ${glint(60,70,4)}${glint(83,27,5)}`

const candy=`
 <path d="M27 18L40 57M63 22L55 58M47 39V54" fill="none" stroke="#fff4c7" stroke-width="4"/>
 <circle cx="26" cy="21" r="13" fill="#51cabb" stroke="#fff2bf" stroke-width="2"/>
 <path d="M16 26Q20 13 34 14M20 31Q24 21 38 21" fill="none" stroke="#d7ffea" stroke-width="4"/>
 <path d="M57 28L60 14L68 9L79 19L76 30L64 35Z" fill="#ffae49" stroke="#ffe6a1" stroke-width="2"/>
 <path d="M60 14L69 21L79 19L76 30L69 21L64 35" fill="#f57949"/>
 <circle cx="45" cy="29" r="14" fill="#f65976" stroke="#ffddcb" stroke-width="2"/>
 <path d="M45 30C41 25 51 24 51 30C51 37 39 40 36 30C33 17 52 16 56 25" stroke="#fff3d0" stroke-width="4" fill="none"/>
 <path d="M12 46Q46 52 84 46L74 84Q47 90 22 84Z" fill="#bd425d" stroke="#ffcd89" stroke-width="2"/>
 <path d="M27 49H69L65 85L32 85Z" fill="#f57069"/>
 <path d="M12 46Q47 52 84 46L82 55Q50 61 14 55Z" fill="#ffe4a7"/>
 <path d="M18 61L25 69L29 61M67 62L71 70L78 62" stroke="#ffad91" stroke-width="2" fill="none"/>
 ${flower(48,68,14)}${glint(83,40,4)}${glint(9,36,5)}`

const pouch=`
 <path d="M28 8Q37 3 44 10L54 5L70 10L60 30C83 45 94 73 71 83Q46 93 21 82C3 74 12 45 34 29Z" fill="#744599" stroke="#ffda88" stroke-width="2"/>
 <path d="M28 8L42 16L50 9L47 24H36ZM17 60C17 48 32 34 38 33Q24 52 29 72Q16 75 17 60" fill="#ac76c9"/>
 <path d="M34 32Q8 30 13 43Q19 51 34 32H62Q85 17 83 32Q80 43 62 32" fill="none" stroke="#f58a5a" stroke-width="4"/>
 <path d="M31 26Q46 31 64 25M31 32Q47 36 64 31" fill="none" stroke="#ffdc86" stroke-width="4"/>
 <circle cx="42" cy="59" r="21" fill="#dd7a3a" stroke="#ffdc88" stroke-width="2"/>
 <circle cx="42" cy="57" r="17" fill="#ffcc52" stroke="#fff1a2" stroke-width="2"/>
 <g transform="translate(42 57) scale(1.1)" fill="#fff6bd" stroke="#ce6d37" stroke-width="1.5">${star}</g>
 <g transform="translate(62 29) rotate(-18)">
  <path d="M0 0V13" stroke="#ffd490" stroke-width="2"/>
  <path d="M0 6L8 11V44L0 40L-8 44V11Z" fill="#fff0be" stroke="#e99c5c" stroke-width="1.6"/>
  <circle cy="13" r="2" fill="#983953"/>
  <path d="M0 17L4 23L0 29L-4 23Z" fill="#ea5651"/>
  <path d="M-3 33H3M-2 36H2" stroke="#c05c45" stroke-width="2"/>
 </g>
 ${glint(14,63,4)}${glint(79,12,6)}`

const maskCord=`
 <path d="M14 43C-1 63 22 72 35 74M84 44Q94 56 83 67" fill="none" stroke="#ee8054" stroke-width="3"/>
 <path d="M82 64Q75 74 77 83L89 80L85 65" fill="#eb5348"/>
 <circle cx="83" cy="65" r="4" fill="#ffdb81"/>`

const fox=`${maskCord}
 <path d="M14 36Q10 21 16 7Q31 10 38 23Q48 19 58 23Q65 10 80 7Q86 21 82 36C94 59 67 78 48 87C29 78 2 59 14 36Z" fill="#fff1d8" stroke="#ffc67e" stroke-width="2"/>
 <path d="M48 22Q70 26 79 46C82 64 63 72 48 84Q27 72 16 56Q33 71 48 66Z" fill="#ffe1c0"/>
 ${reflect(`
  <path d="M19 34Q16 23 19 14L32 25L24 24ZM13 39Q26 26 36 32Q27 32 20 43Z" fill="#dc4143"/>
  <path d="M18 43Q31 42 41 54Q27 58 18 43" fill="#402345"/>
  <path d="M20 44Q33 49 37 52L29 51Z" fill="#ffb54d"/>
  <path d="M15 54L34 58L19 60ZM22 63L36 62L28 67Z" fill="#ed544a"/>
  <path d="M26 39L32 36L38 43" fill="none" stroke="#ee764d" stroke-width="2.5"/>
 `)}
 <path d="M48 25L57 34L48 49L39 34Z" fill="#df4542"/><path d="M48 29L52 35L48 42L44 35Z" fill="#ffda6e"/>
 <path d="M41 63Q48 60 55 63Q53 69 48 69Q43 69 41 63" fill="#513046"/>
 <path d="M38 70Q44 76 48 69Q52 76 58 70" fill="none" stroke="#ce4344" stroke-width="2.3"/>
 ${glint(8,28,4)}${glint(73,71,5)}`

const fan=`
 <path d="M48 72Q37 87 23 80" fill="none" stroke="#f06a5a" stroke-width="2.5"/>
 <path d="M26 77Q15 76 8 88L20 90L26 82Z" fill="#e96958"/>
 <circle cx="25" cy="80" r="3.5" fill="#ffd06c"/>
 <path d="M6 37L15 26L28 18L41 14L55 14L68 18L81 26L90 37L48 77Z" fill="#36748c" stroke="#ffcf7c" stroke-width="2"/>
 <path d="M12 37Q48 1 84 37L79 43Q52 33 26 56Z" fill="#55b7bb"/>
 <circle cx="58" cy="31" r="9.4" fill="#ffdf87"/>
 <path d="M17 41Q28 41 34 33T57 24M36 31L30 24" fill="none" stroke="#543952" stroke-width="2"/>
 ${flower(28,35,6)}${flower(43,27,5)}${flower(35,23,3.5)}
 <path d="M41 46Q54 34 66 41Q75 45 81 37M36 51Q49 39 63 46Q71 50 76 44" fill="none" stroke="#c6ffe7" stroke-width="2"/>
 <path d="M25 54Q46 38 71 54L48 77Z" fill="#973b48"/>
 <path d="M48 77L6 37M48 77L15 26M48 77L28 18M48 77L41 14M48 77L55 14M48 77L68 18M48 77L81 26M48 77L90 37" fill="none" stroke="#ffefad" stroke-opacity=".58" stroke-width="1.6"/>
 <path d="M23 52Q47 36 73 52M6 37L48 77L90 37" fill="none" stroke="#ffb85f" stroke-width="4"/>
 <path d="M27 54L48 77L69 54M35 49L48 77L61 49M44 47L48 77L52 47" fill="none" stroke="#ffdc84" stroke-width="2"/>
 <circle cx="48" cy="77" r="5" fill="#b45148" stroke="#ffcc7e" stroke-width="2"/>
 <circle cx="48" cy="77" r="2" fill="#fff8b7"/>
 ${glint(13,16,5)}${glint(77,60,5)}`

const token=`
 <circle cx="48" cy="51" r="37" fill="#b96442" stroke="#ffcd75" stroke-width="2"/>
 <path d="M21 71V76M27 76V80M35 79V85M43 80V86M52 80V86M60 78V84M68 75V80M75 69V75" stroke="#ffb44c" stroke-width="3"/>
 <circle cx="48" cy="44" r="37" fill="#ffbf48" stroke="#ffec98" stroke-width="2.5"/>
 <circle cx="48" cy="44" r="30" fill="#447284" stroke="#b86d3f" stroke-width="2"/>
 <circle cx="48" cy="44" r="28" fill="#254866" stroke="#fff2af" stroke-width="1.6"/>
 <g transform="translate(48 44) rotate(-27)">
  <circle r="21" fill="#f05260" stroke="#ffecd2" stroke-width="1.6"/>
  <path d="M-21 0A21 21 0 0 1 21 0Z" fill="#a4ece7" fill-opacity=".9"/>
  <path d="M-14-10Q-6-18 2-16" fill="none" stroke="white" stroke-width="3.5"/>
  <path d="M-21 0H21" stroke="#ffefc4" stroke-width="4"/>
  <circle r="6" fill="#f8aa4d" stroke="#fff0a9" stroke-width="2"/>
 </g>
 <path d="M19 30Q29 10 51 11" stroke="#fff3b8" stroke-width="3" fill="none"/>
 ${glint(75,18,9)}${glint(16,61,5)}`

const blue=`
 <path d="M78 41Q92 51 82 69" stroke="#94efff" stroke-width="3" fill="none"/>
 <path d="M83 64Q73 75 82 84Q92 77 83 64" fill="#55cbec" stroke="#aceeff" stroke-width="1.5"/>
 <path d="M13 38Q9 29 12 10L33 26Q48 19 63 26L84 10Q87 29 83 38Q92 52 74 71L61 63L48 77L35 63L22 71Q4 52 13 38Z" fill="#4655ac" stroke="#bfefff" stroke-width="2"/>
 <path d="M14 43Q30 36 48 57Q68 35 82 43L78 50L62 60L48 74L31 59L16 51Z" fill="#2a3476"/>
 ${reflect(`
  <path d="M17 35L15 17L28 28L21 27ZM16 42Q26 23 40 44Q27 34 16 42Z" fill="#7fe1ff"/>
  <path d="M17 45Q31 43 41 55Q25 59 17 45Z" fill="#151a44" stroke="#baf4ff" stroke-width="1.7"/>
  <path d="M15 54L33 59L20 62Z" fill="#82deff"/>
  <path d="M25 63L28 66L24 69L21 66Z" fill="#fef1bd"/>
 `)}
 <path d="M39 29Q46 43 57 29C55 43 40 44 39 29" fill="#fff5be"/>
 <path d="M48 43L53 51L48 65L43 51Z" fill="#74d7ff"/>
 <path d="M48 47L50 51L48 56L46 51Z" fill="#f4ffff"/>
 ${glint(31,21,4)}${glint(69,73,6)}`

const bear=`
 ${reflect(`<circle cx="25" cy="20" r="13" fill="#e7a052" stroke="#ffde88" stroke-width="2"/>
 <circle cx="25" cy="20" r="7.5" fill="#a75342"/>`)}
 <path d="M28 51C5 52 5 79 23 75C27 85 60 91 73 75C91 78 90 52 68 51Z" fill="#d8904d" stroke="#ffdc8f" stroke-width="2"/>
 <path d="M22 56Q48 45 74 56L68 80Q47 88 28 80Z" fill="#27446e"/>
 ${reflect(`<ellipse cx="24" cy="77" rx="12" ry="11" fill="#efab5c" stroke="#ffdb87" stroke-width="2"/>
 <ellipse cx="23" cy="78" rx="7" ry="6" fill="#ffdf9a"/>`)}
 <path d="M20 57Q47 45 76 57L63 65H33Z" fill="#d83a4a" stroke="#ffb260" stroke-width="2"/>
 <path d="M17 40C17 2 79 2 79 40C79 67 17 67 17 40" fill="#eda354" stroke="#ffdf90" stroke-width="2"/>
 <ellipse cx="48" cy="33" rx="27" ry="19" fill="#faba6d"/>
 <ellipse cx="48" cy="45" rx="14" ry="10.5" fill="#ffeaca"/>
 ${reflect(`<circle cx="34" cy="35" r="4.5" fill="#472438"/><circle cx="33" cy="33.7" r="1.6" fill="#fff"/>
 <ellipse cx="28" cy="43" rx="5" ry="3" fill="#ec7853"/>`)}
 <path d="M43 41Q48 38 53 41Q49 49 43 41" fill="#542c3a"/>
 <path d="M41 46Q44 51 48 45Q52 51 55 46" fill="none" stroke="#713d3d" stroke-width="2"/>
 <circle cx="48" cy="71" r="13" fill="#f3ad23" stroke="#fff19b" stroke-width="2"/>
 <path d="M35 69Q49 65 61 69" fill="none" stroke="#fffabb" stroke-width="3"/>
 <circle cx="48" cy="75" r="3.2" fill="#873746"/>
 <path d="M48 75V83" stroke="#873746" stroke-width="2.5"/>
 ${flower(66,17,8)}${glint(43,66,4)}${glint(10,44,5)}${glint(86,32,5)}`

const prizes=[crane,candy,pouch,fox,fan,token,blue,bear]
export function prizeArt(slot){
 if(!Number.isInteger(slot)||slot<1||slot>prizes.length)return ''
 return `<svg class="rangePrize" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
  <ellipse cx="48" cy="86" rx="32" ry="5" fill="#110f2b" opacity=".26"/>${prizes[slot-1]}</svg>`
}
