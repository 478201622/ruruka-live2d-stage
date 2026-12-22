import {cityBook,kotoKeys} from './audio/city-score.js'
import {paradeBook,fountainKeys} from './audio/parade-score.js'
import {skywrite} from './audio/north-score.js'
import {caravan} from './audio/caravan-score.js'
export {fountainKeys}
export {wishKeys,caravanBursts} from './audio/caravan-score.js'
export {floorKeys,starlitKeys,warblerKeys} from './audio/north-score.js'
export {hanabiBeats} from './audio/city-score.js'

// 月下巡演 · 原创总谱。时间单位为四分音符，0 是第一拍。
// phrase 中每项为 [相对拍, MIDI 音高, 时值, 力度比例, 尾部按弦升高半音数]。
// 同一曲内的强弱、装饰音和左右位置均写在谱上，重播不改变节奏。
// dynamics 为每两小节一组的乐句力度。笛声在水面的反射比台上更长。
const {hanabi,...cityActs}=cityBook
const book = {
  drum:  { bpm:112, tonic:62, write:tide,   dynamics:[.95,.98,.94,.85,.99,1] },
  fan:   { bpm:96,  tonic:69, write:petals, dynamics:[.72,.86,.88,.81,.92,1] },
  flute: { bpm:80,  tonic:67, write:mirror, dynamics:[.73,.88,.84,.9,.94,1], room:[.207,.856] },
  ...cityActs,
  ...paradeBook,
  skywrite,
  caravan,
  hanabi,
}
export const repertoire=Object.freeze(Object.keys(book))

export function fountainJets() {
  return piece('fountain').notes.filter(n=>n.voice==='crystal').map(({beat,midi,level,length})=>
    ({beat,index:fountainKeys.indexOf(midi),level,span:length}))
}

// Actor timing: ascending string numbers 0–12, ordered by attack time.
export function kotoStrokes() {
  return piece('koto').notes.filter(n=>n.voice==='koto').map(({beat,midi,level,bend})=>
    ({beat,midi,string:kotoKeys.indexOf(midi),level,bend}))
}

export function piece(id) {
  if (!Object.hasOwn(book,id)) return null
  const {bpm,tonic,write,dynamics,room} = book[id]
  const beats=dynamics.length*8, notes=[]
  function note(voice,beat,midi,length,level,pan=0,bend=0) {
    level*=dynamics[Math.floor(beat/8)]
    notes.push({voice,beat,midi,length:Math.min(length,beats-beat),level,pan,bend})
  }
  function phrase(voice,beat,level,pan,events) {
    for (const [t,key,dur,accent=1,bend] of events)
      note(voice,beat+t,key,dur,level*accent,pan,bend)
  }
  write(note,phrase)
  return {id,bpm,tonic,beats,room,notes:notes.sort((a,b)=>a.beat-b.beat)}
}

// 《潮焰》 赤狐面双槌落在整拍。边鼓、木拍和祭笛在缝隙里应答。
function tide(note,phrase) {
  const accents=[1,.56,.8,.52,.91,.63,.75,.59]
  for (let i=0;i<48;i++) {
    const both=i%8===0 || i===47
    const swell=i<8 ? .82 : i>=40 ? 1 : i>=24 && i<28 ? .66 : .93
    if (both || !(i%2)) note('taiko',i,38,1.75, both ? 1 : accents[i%8]*swell,-.2)
    if (both ||   i%2 ) note('taiko',i,42.9,1.47, both ? .81 : accents[i%8]*swell,.2)
    if (i<47 && (i%2 || (i>=8 && i<24) || i>=28))
      note('rim',i+.5,72,.24,i%2 ? .5 : .3,.51)
    if (i<47 && (i%4===3 || i>=40 || i===14 || i===30)) {
      note('shime',i+.25,52,.6,.39,-.38)
      note('shime',i+.75,54,.47,.64,-.31)
    }
    if (i%8===0 || i===47) note('bell',i,74,3.2,.47,.4)
  }
  for (const beat of [7.5,15.5,23.5,31.5,39.5,41.5,43.5,45.5,46.5])
    note('bell',beat,81,.63,.41,.61)
  const bass=[38,38,38,36,34,33,38,41,36,33,34,38]
  for (let bar=1;bar<12;bar++) {
    const beat=bar*4, root=bass[bar]
    const riff=bar===11 ? [0,1,1.5,2,2.5,3] : bar%2 ? [0,.75,1.5,2.5,3.5] : [0,1.5,2,2.75,3.5]
    riff.forEach((t,i)=>{
      const key=root+[12,19,24,19,12,24][i]
      note('shamisen',beat+t,key,.89,i===0 ? .68 : .46,-.33)
    })
    note('shamisen',beat,root,2.8,.73,.29)
    if (bar>=7) note('sho',beat,root+12,3.9,.25,.32)
  }
  const call=(beat,ns)=>phrase('matsuri',beat,.72,.08,ns)
  call(0,[[1.5,69,.42,.68],[2,74,1.61],[4.45,76,.17,.73],[4.62,77,.82],
          [5.5,76,.41,.85],[6,74,1.24]])
  call(8,[[0,81,.91],[1,77,.39,.8],[1.5,76,.38,.8],[2,74,.95],[3.5,69,.4,.7],
          [4,72,.67],[4.75,74,.18,.69],[5,76,.44],[5.5,77,.38],[6,76,1.41]])
  call(16,[[0,77,.65],[.75,79,.17,.6],[1,81,1.3],[2.5,77,.35],[3,74,.61],
           [4,76,.33],[4.5,77,.34],[5,76,.43],[5.5,72,.4,.85],[6,69,1.48]])
  call(24,[[1.5,69,.39,.65],[2,74,1.15,.89],[3.42,76,.12,.64],[3.55,77,.9],
           [4.5,81,.43],[5,84,1.31,.89],[6.5,81,.67]])
  call(32,[[0,81,.86],[1,77,.39],[1.5,76,.35],[2,74,.66],[2.75,76,.2,.76],[3,77,.6],
           [4,76,.5],[4.75,74,.17,.74],[5,72,.46],[5.5,69,.41],[6,76,1.5]])
  call(40,[[0,77,.89],[1,81,.43],[1.5,84,.4,.8],[2,86,1.28,.85],[3.5,84,.4,.83],
           [4,81,.4],[4.5,77,.4],[5,76,.9],[6,74,1.42]])
}

// 《花吹雪》 左手拨分解和弦，右手先在高音区描线，回旋时上下扫弦。
function petals(note,phrase) {
  const chords=[
    [45,52,57,60], [41,48,53,57], [45,52,57,60], [43,50,55,59],
    [41,48,53,57], [40,47,52,59], [48,55,60,64], [43,50,55,59],
    [41,48,53,57], [40,47,52,59], [41,48,53,57], [45,52,57,60]
  ]
  chords.forEach((keys,bar)=>{
    const beat=4*bar
    const pattern=bar===11 ? [0,.55,1,1.5,2] : bar%2 ? [0,.56,1.5,2,3.06] : [0,1,1.55,2.5,3]
    pattern.forEach((t,i)=>{
      const root=keys[[0,1,2,3,1][i]]
      note('silk',beat+t,root, i===0 ? 3.8 : 1.91, i===0 ? .79 : .46,-.42)
    })
    if (bar>=2) {
      note('sho',beat,keys[1],3.93,.3,.42)
      note('sho',beat,keys[3],3.95,.22,-.13)
    }
    if (bar<11) {
      note('brush',beat+1.5,75,.7,.37,-.5)
      note('brush',beat+3.5,75,.4,.34,.52)
    }
    if (bar%2===0) note('bell',beat+.07,keys[2]+24,3.16,bar===10 ? .61 : .42,.54)
  })
  const line=(beat,ns)=>phrase('koto',beat,.79,.18,ns)
  line(0,[[0,69,2.8,1,1],[1.58,71,.98,.78],[2,72,1.63],[3.5,76,1.64,.83],
          [4,77,2.02],[5,76,1.41],[5.5,72,1.15,.8],[6,69,2.45]])
  line(8,[[0,76,1.66],[.5,77,1.44,.68],[1.5,76,1.1],[2,72,1.27],[2.8,71,.52,.6],
          [3,69,1.41],[4,67,1.56],[4.54,71,1.09,.75],[5,74,1.49],[6,71,1.77,1,1]])
  line(16,[[0,72,1.27],[.56,69,1.65,.86],[1,65,2.06],[2,69,1.62],[3.05,72,1.46],
           [4,71,1.7,1,1],[5.5,69,1.05,.87],[6,64,1.9]])
  line(24,[[0,79,1.43],[.5,76,1.1,.74],[1,72,1.23],[2,76,1.51],[2.54,79,1.07,.85],
           [3,84,1.78,.77],[4,83,2.25,.87],[5.53,79,.95,.7],[6,74,1.63],[7,71,1.16,.76]])
  line(32,[[0,77,1.81],[.55,76,1.18,.78],[1.5,72,1.41],[2,69,1.61],[3,65,1.67,.86],
           [4,64,2.41],[5,69,1.08,.68],[5.5,71,1.46],[6,76,1.68]])
  line(40,[[0,81,2.46,.98,1],[1,77,1.44],[1.55,76,1.25,.82],[2,72,1.48],
           [3,69,.98],[4,72,1.48],[4.5,71,1.2,.84],[5,69,2.86]])
  for (const beat of [7.1,22.93,39.03,43.23]) {
    const keys=beat>42 ? [81,77,76,72,71,69] : [57,59,60,64,65,69,71,72]
    keys.forEach((midi,i)=>note('koto',beat+i*.105,midi,1.02,.25+i*.028,-.33+i*.09))
  }
  phrase('silk',45,.49,-.3,[[0,45,2.98],[.08,52,2.89],[.16,57,2.8]])
  phrase('bell',45,.53,-.4,[[.03,81,2.87],[.66,88,1.94,.64],[1.32,93,1.51,.52]])
  note('brush',46.82,72,.55,.83,.18)
}

// 《水镜》 竹笛每两小节留出换气，低弦与水滴轮流回答长音。
function mirror(note,phrase) {
  const roots=[43,39,43,41,39,38,46,41,36,38,39,43]
  roots.forEach((root,bar)=>{
    const beat=bar*4
    note('silk',beat,root,3.98,.85,-.29)
    note('silk',beat+1.56,root+7,2.84,.49,.33)
    if (bar!==11) note('silk',beat+3,root+12,2.1,.42,.45)
    note('sho',beat,root+12,4.18,.35,.49)
    if (bar>=2) note('sho',beat+.17,root+7,4,.26,-.58)
    if (bar%2===1 || bar===0) {
      note('drop',beat+.09,root+36,1.15,.58,-.61)
      note('drop',beat+.45,root+43,.76,.37,.53)
    }
  })
  const breath=(beat,ns)=>phrase('bamboo',beat,.84,.03,ns)
  breath(0,[[.4,62,1.1,.76],[1.5,65,.48,.7],[2,67,2.16],[4.46,70,.85,.8],
            [5.35,69,.46,.77],[5.82,67,1.61,.92]])
  breath(8,[[0,74,1.34],[1.38,72,.52,.83],[1.92,70,1.02],[3,67,.92,.82],
            [4,69,1.21],[5.24,67,.39,.7],[5.66,65,1.75,.91]])
  breath(16,[[0,67,1.45],[1.5,70,.54,.85],[2.1,74,1.64],[4,72,.52],
             [4.57,69,.78,.82],[5.37,65,.48,.8],[5.94,62,1.57,.88]])
  breath(24,[[0,65,.8,.73],[.9,67,.51,.77],[1.45,70,1.6],[3.15,74,.83,.85],
             [4,77,1.46],[5.5,74,.46,.82],[6,72,1.38,.91]])
  breath(32,[[0,70,.93],[1,67,1.74],[3,62,.47,.71],[3.54,65,.45,.76],
             [4,69,1.56],[5.62,72,.48,.74],[6.12,74,1.29]])
  breath(40,[[0,79,1.42,.95],[1.46,77,.53,.78],[2,74,1.14],[3.27,70,.74,.8],
             [4.04,69,.68,.74],[4.78,67,2.7]])
  for (const beat of [7.3,15.3,23.31,31.35,39.3,45.55])
    note('bell',beat,beat===15.3 ? 81 : 86,2.4,.25,-.36)
  phrase('silk',24,.38,-.53,[[.54,62,1.71],[1.1,65,2.1],[2.5,70,1.6],[5.54,65,1.9],[6,60,1.8]])
  phrase('silk',40,.46,.47,[[.54,58,1.87],[1,62,1.9],[2.52,67,2],[4.5,62,2],[5.1,55,2.8]])
  phrase('drop',45.91,.3,.61,[[0,86,.79],[.31,79,.8,.64],[.75,74,.8,.51]])
}
