import {rate,tau,frames,hz,ease,mode} from './pcm.js'
import {kotoKeys} from './city-score.js'
import {skin,strings} from './synthesis.js'
import {jet,pearl} from './parade-instruments.js'
import {northStreet} from './north-instruments.js'

// Duration, target RMS, player. Variants are addressed in physical order.
// The street mixer applies pan, master volume and shared room reflections.
export const streetInstruments={
  kotoTap:[kotoKeys.map((_,i)=>2.19-.044*i),kotoKeys.map((_,i)=>.076-.0015*i),pluck],
  drumTap:[[1.13,.41,1.31],[.078,.058,.106],drum],
  wind:[1.61,.027,pinwheel],candy:[1.41,.041,candy],magic:[1.22,.045,trick],
  bubble:[1.11,.046,bubbles],snow:[2.03,.032,crystals],
  box:[[4.39,4.54],.053,musicBox],purr:[2.13,.048,purr],
  birds:[1.49,.036,birds],clink:[.89,.045,porcelain],
  jet:[1.67,.063,jet],pearl:[1.83,.062,pearl],
  ...northStreet,
}

function pluck(data,i,rand,rustle) {
  const f=hz(kotoKeys[i])
  strings(data,f,'koto',rand)
  // The nail releases a taut string. A brighter mode falls away quickly
  // before the body of the note settles on the bridge's tuning.
  mode(data,f*1.022,.38,.031)
  mode(data,f*3.032,.21,.044)
  mode(data,1421+67*rand(),.33,.018)
  rustle(data,0,.059,.61,.53,rand)
  // Energy sent through the wooden bridge wakes the nearest open strings.
  const board=data.subarray(frames(.017))
  for (const note of kotoKeys) {
    const other=hz(note)
    if(other!==f)mode(board,other,.019/(1+Math.abs(other/f-1)),.36,rand())
  }
  mode(board,182+rand()*4,.083,.069)
  mode(board,326+rand()*3,.049,.084)
}

function drum(data,i,rand) {
  if(i===1){
    skin(data,hz(72),'rim',rand)
    mode(data,hz(38),.113,.093)
    return
  }
  function strike(at,midi,level){
    const dst=data.subarray(frames(at)),src=new Float32Array(dst.length+frames(.017))
    skin(src,hz(midi),'taiko',rand)
    let pos=0,drop=.41
    for(let n=0;n<dst.length;n++){
      const j=Math.floor(pos)
      dst[n]+=level*(src[j]+(src[j+1]-src[j])*(pos-j))*ease(n/16)
      pos+=1+drop
      drop*=.99795
    }
  }
  strike(0,38,1)
  if(i===2)strike(.028,42.9,.89)
}

function pinwheel(data,i,rand,rustle) {
  let phase=0,low=0,breeze=0,warm=0
  for(let j=0;j<data.length;j++){
    const t=j/rate
    const gust=ease(t/.29)*ease((1.55-t)/.91)
    const speed=2.7+9.7*gust+.45*Math.sin(4.1*t)
    const n=rand()
    breeze+=(.123+gust*.056)*(n-breeze)
    low+=.042*(breeze-low)
    warm+=.011*(low-warm)
    // Four paper vanes accelerate, catch and then coast to rest.
    phase+=speed/rate
    if(phase>=1){
      phase--
      rustle(data,t,.047,.038+.062*gust,.24,rand)
      mode(data.subarray(j),339+rand()*29,.022,.016)
    }
    const sweep=.87+.13*Math.sin(tau*phase)
    data[j]+=(.24*breeze+.92*(low-warm))*sweep*(.17+.83*gust)*ease(t/.084)*ease((1.58-t)/.25)
  }
}

function candy(data,i,rand,rustle) {
  rustle(data,0,.23,.37,.77,rand)
  const pitches=[76,79,81,83,86,88,91,93]
  for(let j=0;j<16;j++){
    let t=.009+.036*j+.009*rand(),strength=1-.028*j
    const f=hz(pitches[(j*5+Math.floor(j/4))%pitches.length])*(1+.012*rand())
    let gap=.111+.047*rand()
    for(let k=0;k<4;k++){
      const hit=data.subarray(frames(t))
      mode(hit,f,strength*.37,.031)
      mode(hit,f*1.93,strength*.18,.024)
      mode(hit,f*3.68,strength*.041,.009)
      mode(hit,417+rand()*92,strength*.26,.044)
      rustle(data,t,.027,.23*strength,.76,rand)
      t+=gap
      gap*=.71
      strength*=.59
    }
  }
  for(const [at,key] of [[.572,86],[.729,91],[.902,95]])mode(data.subarray(frames(at)),hz(key),.19,.122)
}

function trick(data,i,rand,rustle) {
  rustle(data,0,.12,.24,.44,rand)
  for(const [j,midi] of [69,73,76,78,81,85,88].entries()){
    const note=data.subarray(frames(.005+.055*j-.0027*j*j))
    mode(note,hz(midi),.37,.082)
    mode(note,hz(midi)*2.019,.082,.051)
  }
  const open=data.subarray(frames(.298))
  for(const key of [57,64,69,73,83,88,90]){
    const f=hz(key)
    mode(open,f,.43,.219)
    mode(open,f*2.733,.079,.114)
  }
  rustle(data,.297,.39,.76,.67,rand)
  for(let j=0;j<17;j++) {
    const t=.339+.47*Math.abs(rand())
    mode(data.subarray(frames(t)),hz(90+Math.round(rand()*8)),.077,.108,.3)
  }
}

function bubbles(data,i,rand,rustle) {
  for(const [at,start,seconds,weight] of [
    [.005,455,.092,.66],[.173,736,.067,.54],[.238,951,.05,.43],
    [.401,304,.164,1],[.689,451,.123,.78],[.836,815,.069,.58],[.921,1267,.051,.44]
  ]){
    const offset=frames(at),length=frames(seconds)
    let phase=0
    for(let j=0;j<length;j++){
      const u=j/length
      phase+=tau*start*(.87+.74*u+.8*u**4)/rate
      const pressure=ease(u*9)*ease((1-u)*4)
      data[offset+j]+=weight*pressure*(Math.sin(phase)+.17*Math.sin(phase*2.045))
    }
    rustle(data,at+seconds*.71,.059,.45*weight,.81,rand)
  }
}

function crystals(data,i,rand) {
  for(const [j,midi] of [76,83,90,95].entries()){
    const note=data.subarray(frames(.013*j))
    mode(note,hz(midi),.17,.665)
    mode(note,hz(midi)*1.0028,.097,.771,.77)
  }
  for(let j=0;j<frames(.403);j++)data[j]*=ease(j/frames(.403))
  for(const [j,key] of [95,90,100,107,102,95,90,95,88].entries()){
    const t=j===0?.011:.07+j*.171+.082*rand()
    const f=hz(key),level=.119+.049*rand(),note=data.subarray(frames(t))
    mode(note,f,level,.18+.053*rand())
    mode(note,f*2.68,level*.14,.079)
  }
}

// Two independent combs. The faster second waltz has a slightly uneven
// winding spring. The case resonates below the steel tines and ratchet.
const boxes=[
  [[0,81],[.26,85],[.51,86],[.79,88],[1.23,85],[1.53,83],[1.75,81],[2.01,78],
   [2.41,76],[2.63,78],[2.92,81],[3.31,85],[3.57,86]],
  [[0,83],[.32,79],[.5,76],[.89,88],[1.16,86],[1.38,83],[1.67,81],[1.97,86],
   [2.14,83],[2.38,79],[2.71,78],[3.06,79],[3.29,83],[3.74,76]]
]
function musicBox(data,i,rand,rustle) {
  const bass=i ? [[0,64],[.85,71],[1.66,62],[2.38,67],[3.02,71],[3.62,64]] :
    [[0,62],[.77,69],[1.49,67],[2,66],[2.9,69],[3.51,62]]
  for(const line of [boxes[i],bass]){
    for(const [at,midi] of line){
      const t=at+.002*(1+rand())+(line===bass?.016:0)
      const note=data.subarray(frames(t))
      const level=(line===bass?.39:.82)*(.93+.062*rand()),f=hz(midi)
      mode(note,f,level,.329)
      mode(note,f*1.0033,.21*level,.214,.7)
      mode(note,f*2.027,.19*level,.113)
      mode(note,f*3.621,.077*level,.054)
      mode(note,381+31*rand(),.084,.026,rand())
      rustle(data,Math.max(0,t-.0015),.028,.31,.88,rand)
    }
  }
  for(let t=.031;t<3.77;t+=.106+.009*rand()){
    mode(data.subarray(frames(t)),608+rand()*109,.041,.012)
    rustle(data,t,.021,.077,.72,rand)
  }
}

function purr(data,i,rand) {
  let pressure=0,phase=0,throat=0,breath=0,shift=0
  for(let j=0;j<data.length;j++){
    const t=j/rate,n=rand()
    shift+=.004*(n-shift)
    breath+=.172*(n-breath)
    throat+=.043*(n-throat)
    const cycle=.5+.5*Math.cos(tau*(t*.84-.28))
    const strength=.26+.74*cycle
    phase+=tau*(22.8+3.41*cycle+.92*Math.sin(8*t)+6*shift)/rate
    const air=.5+.5*Math.sin(phase)
    const flutter=air**3
    const voice=.5*Math.sin(phase*2)+.64*Math.sin(phase*3)+.47*Math.sin(phase*4)+.21*Math.sin(phase*6)
    const rasp=(2.69*throat+1.37*breath)*(.21+flutter)
    pressure+=.068*(voice*(.31+flutter)+rasp-pressure)
    data[j]=strength*pressure*ease(t/.182)*ease((2.09-t)/.43)
  }
}

function birds(data,i,rand) {
  // Two answering birds with opposite pitch curves and a little breath.
  for(const [at,start,peak,end,length,amp] of [
    [.001,1643,2448,2198,.121,.92],[.158,2238,2661,1678,.195,.77],
    [.416,1806,2041,1591,.063,.49],[.588,2717,1933,2221,.138,.71],
    [.743,2486,2066,1831,.14,.77],[1.032,1555,2114,2037,.081,.64],
    [1.136,1682,2489,1664,.206,.67]
  ]){
    let phase=0,air=0
    const offset=frames(at),n=frames(length)
    for(let j=0;j<n;j++){
      air+=.16*(rand()-air)
      const f=j/n,vibrato=32*Math.sin(tau*42*j/rate)
      const pitch=start+(peak-start)*ease(f/.43)+(end-peak)*ease((f-.43)/.57)
      phase+=tau*(pitch+vibrato+56*air)/rate
      data[offset+j]+=amp*ease(f/.21)*ease((1-f)/.53)*
        (Math.sin(phase)+.087*Math.sin(phase*2)+.052*air)
    }
  }
}

function porcelain(data,i,rand,rustle) {
  for(const [at,f,g] of [[0,1261,.86],[.095,1384,1],[.176,1378,.23]]){
    const hit=data.subarray(frames(at))
    mode(hit,f,g,.156)
    mode(hit,f*1.008,g*.47,.103,.5)
    mode(hit,f*2.678,g*.38,.076)
    mode(hit,f*4.817,g*.12,.025)
    mode(hit,491,.59*g,.039)
    rustle(data,at,.051,.49*g,.65,rand)
  }
  mode(data.subarray(frames(.208)),278,.44,.051)
}
