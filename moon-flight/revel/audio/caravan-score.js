import {noise} from './pcm.js'

// 《鱼灯巡城》降 B 宫。个人天灯和巡游共用五声，烟火拍号指开花。
export const wishKeys=Object.freeze([70,72,74,77,79])
export const caravanBursts=Object.freeze([40,42,44,46])
export const caravan={
  bpm:80,tonic:58,write:procession,dynamics:[.76,.9,.95,.75,.965,1],room:[.175,.831]
}

function procession(note,phrase) {
  // 鱼跃八音，先由扬琴点亮，再由高笛接过。短短长、短短长、舒展收尾。
  const leap=[
    [0,70,.36],[.39,74,.29,.83],[.72,77,.57],
    [1.31,79,.19,.75],[1.52,77,.39,.89],[1.95,74,.54],
    [2.56,72,.4,.86],[3,70,.83]
  ]
  const lowLeap=leap.map(([t,key,d,a])=>[t,key-12,d,a])
  phrase('yangqin',0,.87,-.17,leap.map(([t,key,,a])=>[t,key,1.28,a]))
  phrase('bamboo',0,.68,.15,[
    [.69,65,1.18],[1.99,62,.52],[2.56,60,.4,.78],[3,58,.81],
    [4,67,.8],[4.88,70,.29,.73],[5.21,74,.23,.8],[5.46,72,.49],
    [6,65,.63],[6.7,67,.22,.76],[6.96,65,.7]
  ])
  phrase('yangqin',4,.71,-.19,[[0,79,1.42],[1.49,72,.94],[2.02,65,1.1],[3.25,67,.83,.74],[3.63,70,.73,.82]])
  for(const t of [0,4]){
    note('drop',t+.086,82,.81,.49,-.61)
    note('drop',t+.274,89,.61,.32,.58)
  }

  // 穿城，前排领笛与后排弦乐隔街应答，短笛的倚音略早于鼓点。
  phrase('matsuri',8,.89,.085,leap)
  phrase('matsuri',12,.88,.085,[
    [0,67,.44],[.51,70,.18,.72],[.71,72,.47],[1.27,74,.23,.74],
    [1.51,72,.32,.89],[1.84,74,.13,.69],[2,77,.83],
    [2.95,74,.22,.87],[3.19,72,.53,.84]
  ])
  phrase('erhu',10,.63,-.33,[
    [.54,53,.41,.86],[1,58,.81],[2,60,1.39],[3.53,58,.42],[4,57,1.62],
    [6,62,.61],[6.66,65,.29,.84],[7,67,.73],[7.85,65,.37,.84],
    [8.28,62,.22,.74],[8.54,58,.39,.85],[9,60,.4,.8],[9.47,62,.42]
  ])
  phrase('matsuri',16,.86,.21,[
    [0,82,.66],[.75,79,.2,.73],[1,77,.6],[1.71,79,.25,.71],[2,74,1.14],
    [3.24,72,.24,.77],[3.51,74,.41,.84],[4,79,.68],[4.75,77,.18,.73],
    [5,74,.31],[5.35,72,.2,.74],[5.58,70,.38],[6,72,.95],[7.05,65,.44,.79]
  ])
  phrase('yangqin',17,.56,.44,[
    [0,67,.81],[.47,70,.61,.8],[1,74,.8],[1.51,77,.94],[2.01,74,.63,.78],
    [3,67,1.07],[4.5,70,.69],[5,72,1.03],[5.99,67,.77,.87],[6.41,65,.62,.77]
  ])

  // 回旋，二胡低八度倒奏“鱼跃”，两次筝扫分别向右、向左绕过观众。
  const reversed=lowLeap.map(([t,,duration,a],i)=>[t,lowLeap[lowLeap.length-1-i][1],duration,a])
  phrase('erhu',24,.89,-.075,reversed)
  phrase('erhu',28,.88,-.075,[
    [0,55,.55,.87],[.63,58,.31],[1,60,.77],[1.83,62,.14,.69],
    [2,65,.95],[3,67,.33],[3.37,65,.44,.82]
  ])
  const scales=[58,60,62,65,67,70,72,74,77,79,82]
  for(const [pass,t] of [24,28].entries()){
    scales.forEach((key,j)=>{
      const i=pass ? scales.length-1-j : j,pan=-.72+.144*j
      note('koto',t+.12+i*(.214-.006*i),key,1.28,.39-Math.abs(j-5)*.027,pan)
      if(i%2===0)note('starlit',t+1.82+i*.178,key+12,.85,.36-.018*i,pan)
    })
  }
  phrase('bamboo',26,.61,.33,[
    [.53,77,.37],[1,74,.85],[2,72,1.43],[3.5,70,.38],[4,72,.88],[5.04,77,.72]
  ])

  // 抬头再跃，旋律在低音唢呐与高笛间接力，接出双鼓加速的长滚奏。
  phrase('suona',32,.62,-.21,lowLeap)
  phrase('matsuri',32,.8,.13,[
    [0,77,.73],[.76,82,.62],[1.51,79,.39],[2,77,.86],[3.03,74,.79],
    [4,70,.43],[4.54,72,.4,.85],[5,74,.23,.86],[5.25,77,.6],
    [5.93,79,.56],[6.56,77,.19,.75],[6.79,79,.21,.8],[7.02,82,.68]
  ])
  phrase('suona',36,.59,-.21,[[0,67,.81],[1,65,.31],[1.32,67,.54],[2,60,.66],[2.72,62,.25],[3,65,.59]])
  phrase('yangqin',36,.51,.42,[[0,67,1.12],[.52,70,.9],[1,74,.79],[1.56,77,.85],[2,79,1.41],[3,82,1.2]])

  // 万灯齐放，原调重现。最后一响落在主音，留下水滴和散开的金丝。
  phrase('matsuri',40,.96,.085,leap)
  phrase('erhu',40,.73,-.21,lowLeap)
  phrase('matsuri',44,.93,.085,[[0,79,.64],[.71,77,.25,.84],[1,74,.68],[1.74,72,.21,.74],[2,70,1.28]])
  phrase('erhu',44,.69,-.21,[[0,67,.79],[.85,65,.61],[1.51,60,.4,.81],[2,58,1.45]])
  phrase('yangqin',44,.59,.45,[[0,67,.62],[.32,70,.88],[.68,74,.87],[1,77,1.1],[2,70,1.92]])
  phrase('bell',46,.55,-.37,[[.05,70,1.92],[.49,77,1.44,.73],[.81,82,1.13,.69]])
  phrase('drop',47,.31,.58,[[.06,82,.8],[.35,89,.58,.65]])

  strings(note)
  marchingDrums(note)
  fireworks(note)
}

function strings(note) {
  // Two-beat changes. The plucked bass keeps the walking pulse under the
  // long sheng chords, and the brighter strings answer on the offbeat.
  const bb=[46,53,58,62],eb=[39,46,55,58],f=[41,48,57,60],gm=[43,50,58,62],cm=[36,43,55,60]
  const changes=[bb,bb,eb,f, bb,bb,cm,f, gm,gm,eb,f, gm,gm,cm,f, bb,bb,eb,f, bb,bb,eb,bb]
  changes.forEach((chord,i)=>{
    const t=2*i,[root,fifth,low,high]=chord
    const march=(t>=8&&t<24)||(t>=32&&t<46)
    note('silk',t,root,2.28,.78,-.15)
    note('silk',t+.53,fifth,1.44,.45,.39)
    if(changes[i-1]!==chord){
      const hold=changes[i+1]===chord ? 4.16 : 2.16
      note('sho',t,low,hold,.32,.41)
      note('sho',t+.042,high,hold,.235,-.51)
      if((t>=16&&t<24)||t>=32)note('arco',t,root,hold,.42,-.12)
    }
    if(march){
      note('shamisen',t+.51,high,.68,.52,-.54)
      note('shamisen',t+1.02,fifth,.64,.41,.51)
      note('shamisen',t+1.54,low,.52,.46,-.46)
      if(i%2)note('shamisen',t+1.77,high,.49,.35,.51)
    }else if(t<46){
      note('silk',t+1.28,high,1.61,.42,-.5)
    }
  })
}

function marchingDrums(note) {
  for(let t=0;t<48;t+=4){
    const march=(t>=8&&t<24)||t>=32
    note('taiko',t,39,1.43,march ? .81 : .51,-.081)
    if(!march)continue
    note('taiko',t+2,42,1.27,t<40 ? .54 : .81,.105)
    if(t===44)continue
    for(const [j,u] of [.5,1.5,2.5,3.5].entries()){
      const pan=j%2 ? -.56 : .6
      note('clapper',t+u,72+j,.26,j%2 ? .54 : .39,pan)
      if(j%2)note('clap',t+u+.012,65,.27,.37,-pan)
    }
    for(const [u,a] of [[.75,.43],[1,.7],[1.76,.39],[2.77,.45],[3,.59]]){
      if(t===36&&u>=2)continue
      note('shime',t+u,52,.49,a,.34)
    }
  }
  for(const t of [7,15,23,31]){
    for(const [i,u] of [0,.31,.52,.77].entries())note('shime',t+u,i%2 ? 55 : 51,.43,.28+i*.135,i%2 ? .4 : -.44)
  }
  for(const [i,t] of [38,38.27,38.52,38.76,39,39.21,39.4,39.56,39.7,39.82,39.92].entries()){
    note('shime',t,i%2 ? 55 : 51,.34,.24+.041*i,i%2 ? .36 : -.39)
  }
  for(const t of [8,16,32,40,46])note('crash',t,76,1.46,t===40 ? .55 : .37,.31)
}

function fireworks(note) {
  const scatter=noise(20261220),lift=.94*caravan.bpm/60
  caravanBursts.forEach((t,i)=>{
    const pan=[-.62,.64,-.34,.28][i]
    note('fuse',t-lift,72+i*2,lift-.018,.35,pan)
    note('cannon',t,[32,35,30,29][i],1.91,.51+i*.038,pan*.55)
    for(let j=0;j<12+4*i;j++){
      const delay=Math.abs(scatter())**1.36
      note('spark',t+.08+delay*1.42,79,.135,(.24-.15*delay)*(1+.27*scatter()),.88*scatter())
    }
  })
}
