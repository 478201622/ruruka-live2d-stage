// Read-only view of the player's fish. Effects are dated against FestivalWalk
// so reflections and still-photo exposures never advance them or write a save.
import {add,coords,flat,blend,smooth} from '../sim.js'
import {pondSites,portrait} from './pond-sites.js'

const empty={bag:null,tank:[],river:[]}
const seconds={release:4,feed:5.4,home:3.7,call:17}
const housed=p=>p.stars?[...p.tank,...p.stars]:p.cup?[...p.tank,p.cup]:p.tank
const last=(list,fish)=>fish?list.find(f=>f.id===fish.id):list.at(-1)

export function pondScene(city,street){
  const sites=pondSites(city),effects={}
  let snapshot=empty,onCall=null,chooseFish=null
  function setPond(value){
    snapshot=value||empty
    for(const [key,q] of Object.entries(effects)){
      const fish=key==='call'||key==='release'?snapshot.river:housed(snapshot)
      if(!fish.some(f=>f.id===q.fish.id))delete effects[key]
    }
  }
  function pulse(kind,frame,fish,path,bubbles=''){
    if(!Object.hasOwn(seconds,kind)||frame?.photo)return null
    const group=kind==='release'||kind==='call'?snapshot.river:housed(snapshot)
    const target=kind==='call'&&!fish?group.findLast(f=>!f.called)||group.at(-1):last(group,fish)
    if(!target)return null
    const q={fish:target,start:street.time,bubbles}
    if(kind==='call'){
      // Anchor the encounter in the world on arrival. The player can orbit
      // the pair, including from the other side, without moving the lantern.
      const p=frame?.walk.p||sites.parade.p,yaw=frame?.cam.yaw??sites.parade.yaw
      const nearDock=flat(p,sites.parade.p)<5&&Math.abs(p[2]-sites.parade.p[2])<3
      const tall=portrait(),reach=tall?.31:1.426
      const eye=add(p,[0,0,tall?2.32:1.62])
      const side=coords(eye,yaw,.22,reach)
      q.end=city.airFree(...side)?side:coords(eye,yaw,.35,-reach)
      q.size=tall?.758:1
      q.from=path?.start||(nearDock?sites.parade.aim:coords(q.end,yaw,1.24,.42,1.5))
      q.yaw=yaw
      q.side=q.end===side?1:-1
    }
    if(kind==='feed')delete effects.home
    if(kind==='home')delete effects.feed
    effects[kind]=q
    return target
  }
  function meet(frame,path){
    const fish=pulse('call',frame,chooseFish?.(),path)
    if(fish)onCall?.(fish)
  }
  function sample(t){
    const state={sites,pond:snapshot}
    for(const [kind,q] of Object.entries(effects)){
      const age=t-q.start
      if(age>=0&&age<seconds[kind])state[kind]={...q,age}
    }
    return state
  }
  return {sites,setPond,pulse,meet,sample,onPondCall(fn,choose){onCall=fn;chooseFish=choose}}
}

export function lanternPose(call,calm){
  const {age:t,from,end,side,yaw}=call
  const enter=smooth(t/1.74),leave=smooth((t-14)/3)
  const wave=calm?.3:1
  const arc=Math.sin(Math.PI*enter)*wave
  const drift=Math.sin(t*1.61)*wave
  const glow=Math.sin(t*1.94)*.5+.5
  const echo=call.fish?.echo||0,answer=echo?Math.min(echo,Math.max(0,t-2)/1.35)*Math.PI*2:0
  const p=coords(blend(from,end,1-(1-enter)**2),yaw,
    .12*drift+.63*arc+2*leave+.22*wave*Math.sin(answer),side*(arc*.72+.147*Math.sin(1.29*t)*wave+leave),
    arc*.81+wave*(.118*Math.cos(t*1.83)+.166*(1-Math.cos(answer)))+leave*3.65)
  return {p,yaw:yaw-side*(110+22*drift+44*arc-58*leave),pitch:5*drift-18*arc+37*leave,
    roll:7*drift+12*wave*Math.sin(answer),scale:.052*(call.fish?.cm?.87+call.fish.cm*.004:1)*call.size*(.42+.58*enter)*(1-leave),flash:.085+.212*glow+.29*arc,
    time:t,beat:t*1.75,calm}
}
