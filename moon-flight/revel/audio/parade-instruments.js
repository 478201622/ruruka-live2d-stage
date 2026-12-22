import {rate,tau,frames,mode,ease,hz} from './pcm.js'
import {fountainKeys} from './parade-score.js'

export const paradeVoices={
  organ:[.552,.104,.26,pipes],crystal:[.358,.0028,.148,crystal],spray:[.23,.016,.14,spray],
  yangqin:[.425,.0013,.089,dulcimer],clapper:[.401,.001,.024,clapper]
}

// Breath through an open flue. The two upper pipes fill more slowly than
// the pedal. A quiet fifth and octave come from the same wind chest.
function pipes(data,f,voice,rand) {
  const pedal=f<145
  const pitch=f*(1+rand()*.0011)
  for(const [ratio,amp,life] of [[1,.78,12],[2,.43,7],[3,.159,6],[4,.076,5],[5,.036,4]]){
    mode(data,pitch*ratio,amp,life,rand()*.21)
    mode(data,pitch*ratio*1.0036,amp*.27,life*.91,1.14+rand()*.4)
  }
  if(pedal)mode(data,pitch*.5,.23,7)
  mode(data,pitch*3.012,.074,.127,.83)
  const breathing=.57+.14*rand(),offset=rand()*tau
  let air=0,dust=0
  for(let j=0;j<data.length;j++){
    const t=j/rate,u=j/data.length,n=rand()
    air+=.071*(n-air)
    dust+=.39*(n-dust)
    const flow=.71+.241*Math.sin(Math.PI*u)+.053*Math.sin(offset+tau*breathing*t)
    const chiff=(dust-air)*(.023+.14*(1-ease(t/.147)))
    data[j]=flow*data[j]+chiff
  }
}

// A glass bar carries a pitched body and a separate, quickly dying edge.
// Both the visible fountain score and manual nozzles excite this same bar.
function crystal(data,f,voice,rand) {
  for(const [ratio,level,life] of [[1,.89,.61],[1.0026,.42,.513],[2.003,.239,.381],
      [3.985,.102,.171],[5.433,.169,.126],[8.121,.081,.069]]){
    mode(data,f*ratio,level,life,.13*rand())
  }
  mode(data,1451+rand()*92,.041,.021)
}

function spray(data,f,voice,rand) {
  let upper=0,body=0,deep=0
  for(let j=0;j<data.length;j++){
    const u=j/data.length,n=rand()
    const rise=ease(u*3.6)*ease((1-u)*1.85)
    upper+=(.253+.13*rise)*(n-upper)
    body+=.124*(n-body)
    deep+=.034*(body-deep)
    data[j]+=rise*(.46*(upper-body)+.33*body+.74*deep)
  }
}

function dulcimer(data,f,voice,rand) {
  // Three steel courses struck together with a light bamboo beater.
  for(const [ratio,weight] of [[1,.87],[1.004,.34],[.9968,.25]]){
    for(let n=1;n<=8;n++){
      const strength=weight*Math.sin(1.23*n)/(n**1.26)
      mode(data,f*ratio*n*Math.sqrt(1+.00032*n*n),strength,.49/(1+.087*n*n),rand()*.49)
    }
  }
  mode(data,918+rand()*71,.17,.018)
}

function clapper(data,f,voice,rand) {
  for(const [ratio,gain,life] of [[.68,.42,.038],[1,.79,.029],[1.87,.52,.016],[4.19,.24,.009]])
    mode(data,f*ratio*(1+.009*rand()),gain,life)
  for(let j=0;j<Math.min(frames(.021),data.length);j++)data[j]+=.27*rand()*(1-j/frames(.021))
}

// The seven manual nozzles play exactly the pitches of the automatic curtain.
export function jet(data,i,rand,rustle) {
  const f=hz(fountainKeys[i])
  crystal(data,f,'crystal',rand)
  rustle(data,.001,.24,.21,.42,rand)
  const water=new Float32Array(frames(.97))
  spray(water,f,'spray',rand)
  for(let n=0;n<water.length;n++)data[n]+=water[n]*.47
  for(let j=0;j<12;j++){
    const at=.36+.059*j+.037*rand()
    mode(data.subarray(frames(at)),f*(j%2?2:3),.035,.039)
  }
}

export function pearl(data,i,rand,rustle) {
  const courses=[
    [[0,69],[.113,73],[.229,76],[.315,81],[.408,85],[.86,88],[1.4,81]],
    [[0,81],[.064,76],[.18,73],[.28,69],[.86,76],[1.4,69]],
    [[0,76],[.125,78],[.25,81],[.374,85],[.5,81],[.63,78],[.755,76],
      [.86,83],[.988,81],[1.11,78],[1.242,76],[1.4,81]]
  ]
  for(const [t,key] of courses[i]){
    const f=hz(key),tone=data.subarray(frames(t)),accent=t===.86||t===1.4
    mode(tone,f,accent?.67:.53,.144)
    mode(tone,f*2.008,.17,.101)
    mode(tone,f*3.614,.069,.068)
    if(accent)mode(tone,f*.5,.35,.157)
  }
  if(i===1){
    mode(data,110,.91,.144)
    mode(data,166,.49,.121)
    mode(data,338,.36,.041)
    rustle(data,0,.098,.86,.57,rand)
  }
  let air=0,low=0
  for(let j=0;j<frames(1.56);j++){
    const t=j/rate,n=rand()
    air+=.43*(n-air)
    low+=.068*(n-low)
    const strength=i===2?.61+.39*Math.sin(tau*t*2.8):ease(t/.85)
    data[j]+=(air-low)*.116*strength*ease((1.56-t)/.77)
  }
}
