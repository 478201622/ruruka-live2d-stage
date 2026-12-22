import {rate,frames,mode,noise,hz,ease} from './pcm.js'
import {book} from './procession-soundbook.js'
import {circuits} from '../procession-roads.js'

// The first four hands form a complete phrase. Further neighbours can
// continue the tune up to the seventh hand. Degrees belong to the musicians
// on the road, so a relay can start over a march or a stationary solo.
const phrases={
  crane:  [3,5,6,8,7,6,5],
  ruby:   [5,8,4,5,3,4,5],
  tide:   [6,5,3,6,5,4,5],
  peacock:[4,5,7,6,8,7,5],
  reed:   [3,6,5,7,8,6,5],
  ivory:  [8,6,7,5,4,6,5],
  moth:   [7,6,4,5,3,2,5],
  hare:   [5,7,5,8,6,7,5]
}

// Each ember sputters for a few milliseconds. Stagger the grains and
// round both edges so even the loudest throw has no hard digital click.
function sparks(out,rand,amount){
  let time=.004
  for(let j=0;j<14;j++){
    const start=frames(time),n=frames(.0078+.0047*rand())
    const gain=amount*(.29+.15*rand())*(1-.047*j)
    let warm=0,low=0
    for(let i=0;i<n;i++){
      warm+=.63*(rand()-warm)
      low+=.24*(warm-low)
      const u=i/n
      out[start+i]+=gain*(warm-low)*ease(u*8)*(1-u)*(1-u)
    }
    time+=.009+.0021*j+.006*rand()
  }
}

// The two sides of a small cast bell ring a few hertz apart. The softer
// companion persists briefly after the brighter rim modes have died away.
function ring(out,f,life,metal,level,rand){
  const split=f+2.8+.67*rand()
  mode(out,f,level,life)
  mode(out,split,.245*level,life*.83,.18)
  mode(out,f*.5,.133*level,life*.51)
  mode(out,f*2.009,.154*level,life*.49)
  mode(out,f*2.683,metal*level,life*.71)
  mode(out,f*4.051,metal*.62*level,life*.37)
  mode(out,f*5.574,metal*.28*level,life*.23)
  mode(out,1760+53*rand(),.162*level,.016)
  sparks(out,rand,level)
  const rise=frames(.0036)
  for(let i=0;i<rise;i++)out[i]*=ease(i/rise)
}

function finish(out,target){
  // A short return from the eaves stays on this hand's side of the street.
  const tail=frames(.117)
  let wall=0,dc=0,power=0,peak=0
  for(let i=0;i<out.length;i++){
    const a=i>=457?out[i-457]:0,b=i>=911?out[i-911]:0
    wall+=.38*(.167*a-.109*b-wall)
    const x=out[i]+wall
    dc+=.006*(x-dc)
    const left=out.length-1-i
    const y=(x-dc)*(left<tail?ease(left/tail):1)
    out[i]=y
    peak=Math.max(peak,Math.abs(y))
    power+=y*y
  }
  const gain=Math.min(.209/peak,target/Math.sqrt(power/out.length))
  for(let i=0;i<out.length;i++)out[i]*=gain
  return {rate,channels:[out]}
}

export function sparkNote(id,index,finale=false){
  if(!Number.isInteger(index)||index<0||index>6||typeof finale!=='boolean')return null
  const c=circuits.find(q=>q.id===id)
  if(!c||!Object.hasOwn(phrases,id))return null
  const {tonic,scale}=book[id],d=phrases[id][index],beat=60/c.bpm
  const key=n=>hz(tonic+12*Math.floor(n/5)+scale[n%5])
  const metal=c.group==='lion'?.222:c.group==='lamps'?.134:.18
  const life=.063+.267*beat
  const out=new Float32Array(frames(.75*beat+.31+(finale?beat:0)))
  // Lay the reply down first. Its attack envelope must never gate the tail
  // of the preceding strike. Each strike has its own repeatable spark seed.
  const seed=170167+c.idx*7919+index*659
  if(finale){
    ring(out.subarray(frames(beat)),key(d===5?8:5),life*1.08,metal,.83,noise(seed+23))
  }
  ring(out,key(d),life,metal,1,noise(seed))
  return finish(out,finale?.041:.036)
}
