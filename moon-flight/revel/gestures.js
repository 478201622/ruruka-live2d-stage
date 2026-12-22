import {clamp} from '../sim.js'

export function jetPress(reel,index){
  index=clamp(Math.round(index),0,6)
  const last=reel.touches.filter(q=>q.kind==='jet'&&q.age<5.2).slice(-6)
  const notes=[...last.map(q=>q.index),index]
  const secret=notes.length===7&&(notes.every((v,j)=>v===j)||notes.every((v,j)=>v===6-j))
  return reel.touch('jet',{index,secret})
}
export function pearlChase(reel,p){
  const x=clamp(p.x||0,-7,7),z=clamp(p.z??7,3.5,12)
  const last=reel.touches.filter(q=>q.kind==='pearl'&&q.age<3.3).slice(-2)
  const secret=last.length===2&&Math.abs(x-last[1].x)>4.1&&Math.abs(last[0].x-last[1].x)>4.1
  return reel.touch('pearl',{x,z,secret,chord:0})
}
// Keep sound events attached to the same playhead as the dragon. A new
// pearl supersedes the previous one, including any unplayed replies.
export function followUp(reel,music){
  const q=reel.touches.at(-1)
  if(reel.paused)return
  if(q?.kind==='wish'&&q.secret&&!q.answered&&q.age>=.9){
    q.answered=true
    if(q.age<1.13)music.cue('encore')
  }
  if(q?.kind!=='pearl')return
  for(const [key,time] of [[1,.86],[2,1.4]]){
    if(q.chord>=key||q.age<time)continue
    q.chord=key
    if(q.age-time<.24)music.touch('pearl',key,q.x/9)
  }
}

export function arpeggio(a,b){
  if(!b)return []
  if(!a||a.kind!==b.kind)return [b]
  const d=b.index-a.index
  if(!d)return []
  const keys=[]
  for(let i=1;i<Math.abs(d);i++){
    const index=a.index+Math.sign(d)*i
    const key={kind:b.kind,index}
    if(b.kind==='string'){
      key.x=a.x+(b.x-a.x)*(i/Math.abs(d))
      key.y=-.254+.278*index/12
    }
    keys.push(key)
  }
  keys.push(b)
  return keys
}
