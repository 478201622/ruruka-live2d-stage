import {floorKeys,starlitKeys} from './north-score.js'

export const fireflyKeys=Object.freeze([76,78,80,83,85])
export const pipeKeys=Object.freeze([71,73,75,76,78,80,81,83,85])
export const rocketFlight=.94

// The walk polls the same score on each frame. Compile the eighteen short
// arrangements once, in seconds, with one tuple per call to music.touch.
function arrange(write,variation,repeat) {
  const events=[]
  const play=(ms,kind,index,volume)=>events.push(Object.freeze([ms/1000,kind,index,volume]))
  write(play,variation,repeat)
  return Object.freeze(events.sort((a,b)=>a[0]-b[0]))
}

// A 3/4 organ waltz. Each row is a hoofbeat, pipe, and two glints above
// the saddle, written as MIDI pitches so the three registers read together.
function carousel(play,variation,repeat) {
  const bars=[
    [[64,76,80,78],[71,80,83,88],[61,85,83,80],[71,78,76,71],
     [61,80,83,85],[71,75,78,83],[null,76,88]],
    [[64,71,76,80],[64,83,80,76],[66,81,78,85],[71,78,83,78],
     [61,76,80,85],[71,75,78,71],[null,76,83]],
    [[61,73,76,80],[64,80,83,76],[66,78,85,78],[71,83,78,83],
     [64,80,83,88],[71,78,76,71],[null,76,88]]
  ][variation]
  play(40,'ratchet',0,.86)
  play(420,'starlit',0,.73)
  for(const [bar,[bass,pipe,bell,answer]] of bars.entries()){
    const ms=(bar+1)*720
    if(bass)play(ms,'floorKey',floorKeys.indexOf(bass),.53)
    else play(ms,'starlit',2,.56)
    play(ms,'bellows',pipeKeys.indexOf(pipe),bar%2 ? .93 : .85)
    play(ms+240,'starlit',starlitKeys.indexOf(bell),.76)
    if(answer)play(ms+480,'starlit',starlitKeys.indexOf(answer),.61)
    if(repeat&&bar%2)play(ms,'starlit',bar===3 ? 5 : 7,.81)
  }
  if(repeat){
    play(520,'paper',0,.25)
    play(5360,'paper',0,.19)
  }
  play(5540,'ratchet',1,.74)
}

function skywheel(play,variation,repeat) {
  // The launch, rising whistle and break share a single buffer. The smaller
  // side shots have the same flight time and independent crackling tails.
  play(0,'ratchet',0,.68)
  play(115,'starlit',0,.61)
  play(255,'starlit',2,.72)
  for(const [i,ms] of [380,1540,2780].entries()){
    play(ms,'pocketRocket',i,[.75,.83,.97][i])
    if(repeat&&i)play(ms,'pocketRocket',3,.54)
  }
  play(690,'floorKey',1,.53)
  play(985,'starlit',3,.54)
  play(1320,'starlit',4,.82)
  play(1720,'floorKey',4,.5)
  play(2040,'starlit',4,.64)
  play(2240,'starlit',5,.54)
  play(2480,'starlit',6,.79)
  play(3030,'starlit',2,.49)
  play(3240,'starlit',5,.61)
  play(3720,'floorKey',1,.62)
  // Two hops under the moon, a fan opening rib by rib, or a fish diving
  // through a string of bubbles. The last glint follows the falling embers.
  const shape=[
    [[3790,5],[4250,7],[4490,5],[4800,4],[4980,5],[5290,2]],
    [[3720,0],[3880,1],[4040,2],[4200,3],[4360,4],[4520,5],[4680,6],[4840,7],[5260,5]],
    [[3720,7],[3920,6],[4100,5],[4320,3],[4520,2],[4730,4],[4990,3],[5300,0]]
  ][variation]
  for(const [ms,key] of shape)play(ms,'starlit',key,ms<4800 ? .76 : .59)
  if(variation===0){
    play(3880,'warbler',2,.67)
    play(4440,'warbler',5,.61)
  }else if(variation===1)play(3720,'wind',0,.64)
  else play(3850,'bubble',0,.49)
  play(5500,'starlit',variation===0 ? 7 : 2,.49)
}

function glade(play,variation,repeat) {
  // Leave three voices for the player's continuous stroke above this line.
  const melody=[
    [0,0,1,2,3, 4,3,1,2, 4,3,2,1,3,0],
    [2,3,2,1,0, 1,3,4,3, 2,4,3,2,1,0],
    [3,2,0,1,2, 3,4,2,1, 0,2,4,3,1,0]
  ][variation]
  const times=[40,640,1040,1280,1520,2160,2520,2860,3080,3680,4080,4400,4860,5180,5520]
  for(const [ms,bass] of [[0,1],[1520,3],[3080,0],[4400,1]])play(ms,'floorKey',bass,.43)
  times.forEach((ms,i)=>play(ms,'firefly',melody[i],i===5||i===9 ? .89 : i>11 ? .56 : .71))
  if(repeat){
    play(470,'wind',0,.47)
    play(2160,'snow',0,.39)
    play(4780,'starlit',5,.33)
  }
}

const silent=Object.freeze([])
const scripts={}
for(const [name,write] of Object.entries({carousel,skywheel,glade})){
  scripts[name]=[0,1,2].map(i=>[arrange(write,i,false),arrange(write,i,true)])
}
export function alcoveScript(kind,variation=1,repeat=false) {
  if(!Object.hasOwn(scripts,kind))return silent
  const index=variation===2||variation===3 ? variation-1 : 0
  return scripts[kind][index][repeat ? 1 : 0]
}
