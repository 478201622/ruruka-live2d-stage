import {smooth} from '../sim.js'

// Every visitor, the mixer and the reflected image agree on the instant
// the lion catches the ball or the mechanical bird stretches its wings.
export function ovation(m){
  const kind=m.route.group
  const highPoint=kind==='float'?8:kind==='lion'?7.9:kind==='lamps'?6.1:8
  const answer=kind==='lion'?2.31:kind==='band'?.99:1.23
  const solo=(m.soloBeat-highPoint)*60/m.route.bpm
  const extra=m.combo?m.age-answer:-1
  const age=extra>=0&&extra<2.75?extra:solo
  const weight=smooth(age/.29)*smooth((2.48-age)/.84)
  return {age,weight}
}

// A missed frame may contain several steps. Play the one we can see now.
export function onStreet(previous,m){
  const step=Math.floor(m.distance/.59+.025),cue=ovation(m)
  const elapsed=previous?.id===m.id?m.time-previous.time:0
  const recent=elapsed>0&&elapsed<.37
  const clap=recent&&cue.age>=0&&cue.age<elapsed+1e-5&&m.time-previous.last>2.69
  const foot=recent&&step!==previous.step&&m.speed>.35
  return {id:m.id,time:m.time,last:clap?m.time:previous?.id===m.id?previous.last:-100,step,foot,clap}
}
