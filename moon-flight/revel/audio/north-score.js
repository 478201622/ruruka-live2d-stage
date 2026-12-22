// E major pentatonic throughout the northern promenade. Numbers ascend with
// pen height, pavement position and the pitch of the little mechanical pipes.
export const starlitKeys=Object.freeze([71,73,76,78,80,83,85,88])
export const floorKeys=Object.freeze([61,64,66,68,71,73,76])
export const warblerKeys=Object.freeze([76,78,80,83,85,88,90,92])

export const skywrite={
  bpm:108,tonic:64,write:skyline,dynamics:[.77,.79,.87,.74,.94,1],room:[.204,.85]
}

// 《星绘长空》 Twelve measures. The opening rising fourth returns an octave
// below the strings when the flower turns. Pitches are absolute MIDI notes.
function skyline(note,phrase) {
  const piano=(start,level,events)=>phrase('felt',start,level,.14,events)
  const sing=(start,level,events)=>phrase('violin',start,level,-.09,events)
  const stars=(start,keys,gap,level,turn=1)=>{
    keys.forEach((key,i)=>{
      const u=i/(keys.length-1)
      note('starlit',start+i*gap,key,.92,level*(1-.31*u),turn*.76*Math.sin(Math.PI*(u-.5)))
    })
  }

  // Ring of light. Isolated points race around the lingering piano notes.
  piano(0,.94,[[0,71,1.49],[.74,76,1.84],[1.5,78,.87,.68],[2,80,1.82],
    [3.27,78,.84,.69],[3.72,76,.77,.66],[4,73,1.91],[5.01,71,1.24,.73],
    [5.56,68,.98,.68],[6,71,1.74,.84],[7.47,76,.82,.65]])
  stars(0,[83,88,90,92],.165,.51)
  stars(3.34,[92,88,83,80],.161,.39,-1)
  stars(6.44,[80,83,85,88],.187,.42)

  // Flock. Short answering pipes pan across a skipping right hand.
  piano(8,.89,[[0,80,.99],[.66,83,.7,.69],[1,85,.94],[1.66,83,.71,.74],
    [2,80,1.57],[3,76,1.51,.81],[4,78,.94],[4.67,76,.67,.76],[5,71,1.21],
    [6,75,1.12,.84],[6.79,78,.83,.66],[7.48,80,.61,.72]])
  for(const [start,keys,pan] of [[8.13,[88,92,90],-.71],[9.74,[85,83,80],.48],
    [11.18,[80,83,85,88],-.46],[13.25,[90,88,83],.62],[14.91,[83,85,90],-.61]]){
    keys.forEach((key,i)=>note('warbler',start+i*.238,key,.519,.38-.035*i,pan+.084*i))
  }
  stars(15.37,[78,83,90],.169,.46,-1)

  // Sails. The arpeggio changes to triplets. A single bow carries a long arc.
  sing(16,.77,[[0,76,1.57],[1.49,73,.61,.86],[2,71,1.14],[3,76,1.11,.87],
    [4,80,.86],[4.81,78,.73,.91],[5.48,76,1.21],[6.57,71,1.39,.88]])
  piano(16,.59,[[0,76,1.81],[1.5,73,1.34],[2,71,1.36],[3,76,1.41],
    [4,80,1.66],[5.5,76,1.37],[6.58,71,1.08]])
  stars(18.48,[85,88,92],.18,.36)
  stars(22.82,[83,80,78,76],.21,.39,-1)

  // Windows light up one at a time. A quiet lower-register echo, then a
  // double row of reflected points and a rising dominant into the crown.
  piano(24,.94,[[0,66,1.19],[.48,68,.76,.71],[1,69,1.61],[2,73,1.52,.88],
    [3,76,1.03],[3.6,73,.78,.62],[4,71,1.19],[4.75,73,.64,.66],[5,75,1.33],
    [6,78,1.16],[6.79,80,.83,.76],[7.28,83,1.07]])
  for(const [i,key] of [73,76,81,80,83,78,80,83,85,90,88,85].entries()){
    const t=[.29,1.32,2.47,3.12,4.14,4.77,5.08,5.64,6.21,6.58,7.14,7.62][i]
    note('starlit',24+t,key,.84,.37+.02*i,i%2?.64:-.63)
  }
  sing(28,.52,[[0,66,1.62,.63],[1.49,71,1.09,.74],[2.49,75,.76,.84],[3.18,78,.88]])

  // Rotating petals and lift. The last high E is answered in the middle
  // register while the pinpoints keep moving after the bow is released.
  sing(32,.88,[[0,71,.83],[.74,76,.91],[1.51,78,.57,.83],[2,80,1.39],
    [3.25,78,.57,.79],[3.7,76,.46,.76],[4,78,1.02],[4.87,83,1.19],[6,81,.62,.92],
    [6.55,80,.71,.83],[7.14,78,.96]])
  piano(32,.78,[[0,59,1.2],[.74,64,1.45],[1.51,66,.97,.77],[2,68,1.54],
    [3.27,66,.61,.74],[3.72,64,.66,.66],[4,66,1.27],[4.86,71,1.37],
    [6,69,.91],[6.55,68,.84],[7.17,66,1]])
  sing(40,.91,[[0,80,.82],[.74,83,.71],[1.36,85,.91],[2.13,83,.56,.93],
    [2.58,80,.57,.88],[3,78,1.18],[4,76,2.51]])
  piano(40,.87,[[0,68,1.17],[.75,71,1],[1.37,73,1.38],[2.13,71,.86,.84],
    [2.58,68,1.08],[3,66,1.2],[4,64,3.67],[4.08,71,3.27,.78],
    [4.16,76,3.12],[5.49,83,1.79,.53],[6.09,80,1.58,.56],[6.73,76,1.25,.55]])
  for(const [t,keys,pan] of [[32,[76,80,83,88,92],1],[33.95,[92,88,83,80],-1],
    [36,[78,83,87,90,93],-1],[38.53,[90,87,83,78],1],
    [40,[80,83,85,88,92,95],1],[41.97,[85,88,92,95],-1]]){
    stars(t,keys,.211,.61,pan)
  }
  stars(43.04,[71,75,78,83,87,90,95],.137,.72)
  stars(44,[88,92,95,100],.105,.67,-1)
  stars(46.14,[83,88,92,88],.316,.43)

  accompany(note)
}

function accompany(note) {
  // Bass, low fifth, middle voices and colour note. Keep the bass line
  // independent from the upper inversions as the tide settles under the sail.
  const harmony=[
    [40,47,56,59,66],[45,52,61,64,71],[37,44,52,59,64],[35,42,54,59,63],
    [45,52,61,64,71],[44,47,56,59,64],[42,49,57,61,64],[35,42,54,59,63],
    [45,52,61,64,71],[35,42,54,59,63],[37,44,52,59,64],[40,47,56,59,64]
  ]
  harmony.forEach(([bass,fifth,a,b,c],bar)=>{
    const t=bar*4,sail=bar===4||bar===5,crown=bar>=8&&bar<=10
    const low=bar===6?.6:crown?.91:.75
    note('felt',t,bass,bar===10?2.14:3.98,low,-.24)
    note('felt',t+.07,fifth,bar===10?1.93:3.25,low*.56,.31)
    if(bar===10){
      note('felt',42,45,1.21,.89,-.25)
      note('felt',43,35,1.02,.88,.26)
    }
    if(bar!==6){
      const depth=bar===0?.24:crown?.59:bar===11?.42:.39
      note('arco',t+.02,a-12,4.08,depth,-.46)
      note('arco',t+.15,b,3.84,.73*depth,.54)
      if(sail||crown||bar===11)note('arco',t+.08,fifth,3.91,.71*depth,.19)
    }
    if(bar===11){
      note('sho',44,64,3.83,.31,-.43)
      note('bell',44.11,88,3.36,.28,.56)
      return
    }
    const notes=[bass+12,fifth,a,b,c]
    const pattern=sail?[1,2,3,4,3,2,1,2,3,4,3,2]:
      crown?[1,2,3,4,2,3,1,2]:bar%2?[2,1,3,2,4,3]:[2,3,4,1,2,3]
    pattern.forEach((index,i)=>{
      const at=sail?i/3:crown?i*.5:[0,.52,1.29,2.04,2.57,3.46][i]
      let key=notes[index]
      if(bar===10&&at>=2)key=[61,64,54,63][i-4]
      note('silk',t+at+.019,key,sail?1.68:1.31,(i%3?.39:.54)*(crown?1.13:1),i%2?.59:-.58)
    })
    if(bar===2||bar===3||bar===7||crown){
      for(const beat of [0,1.5,3]){
        note('kick',t+beat,36,.61,crown?.33:.19,.02)
        note('brush',t+beat+.46,75,.31,crown?.46:.27,beat===1.5?.59:-.64)
      }
    }
  })
  for(const t of [15.32,31.14,35.47,39.38,43.16])note('brush',t,70,1.12,.69,.56)
  for(const t of [16,32,40,44])note('crash',t,77,1.69,t===44?.33:.22,-.47)
}
