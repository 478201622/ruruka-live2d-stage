import {circuits} from '../procession-roads.js'
import {book} from './procession-soundbook.js'
import {session} from './procession-sound.js'

const pitch=({tonic,scale})=>d=>tonic+12*Math.floor(d/5)+scale[(d%5+5)%5]
const drumTuning={crane:[.65,40],peacock:[.58,42],tide:[1.03,38],reed:[.71,42],ruby:[1.08,39],ivory:[.92,43]}

// The drummer's hands alternate on the beat and meet every fourth. The
// cymbal player's arms touch on odd beats and on every beat during a stop.
function drums(c,solo,count,note){
  if(!drumTuning[c.id])return
  const [volume,key]=drumTuning[c.id],lion=c.group==='lion'
  for(let i=0;i<count;i++){
    const both=i%4===0,odd=i%2===1,land=lion&&both&&solo
    const weight=volume*(both?1:odd?.61:.78)
    note('taiko',i,key+(odd?2.7:0),1.43,weight)
    if(both)note('shime',i+.016,key+11,.74,weight*.89)
    if(c.group!=='float'&&(odd||solo)){
      note('crash',i+.009,76,both?1.57:.97,weight*(land?.68:odd?.59:.43))
    }
    if(land){
      note('gong',i+.02,key+5,2.4,i%8===0?.71:.49)
      note('taiko',i+.044,key-5,1.34,.77)
    }
    if(lion||c.id==='tide'){
      if(i%4===1||i%4===3)note('clapper',i+.507,70,.33,.42)
      if(solo&&i%4===3){
        for(const [j,g] of [[.25,.22],[.49,.34],[.74,.47]]){
          note('rim',i+j,68+j*4,.32,g)
        }
      }
    }
  }
}

function arrange(c,solo,song,bar,index,note){
  const {lead,color}=song,key=pitch(song),[base,...melody]=bar,t=index*4
  let end=-1,last=0
  for(const [at,d,length] of melody){
    const linked=Math.abs(at-end)<.1?key(d)-key(last):0
    const accent=at%1===0?1:at%1<.1?.94:.83
    const level=lead==='block'?1.18:lead==='suona'?.57:.91
    note(lead,t+at,key(d),length,level*accent,linked)
    end=at+length
    last=d
  }
  // Lower plucked strings leave room in the middle of each measure so that
  // individual footfalls and the pickup of the next answer remain audible.
  note('lute',t+.026,key(base)-12,2.77,.72)
  note('lute',t+2.012,key(index%2?0:-2)-12,2.23,.48)
  const change=index%2,answer=change?0:3
  const reply=(at,d,duration,gain)=>note(color,t+at,key(d),duration,gain)
  if(c.group==='band'){
    reply(.12,base,1.27,.51)
    reply(1.54,change?1:-2,.36,.42)
    reply(2.18,change?-2:0,1.03,.45)
    reply(3.38,answer,.54,.43)
    if(solo)note('yangqin',t+2.47,key(answer+5),1.35,.35)
  }else if(c.group==='lion'){
    reply(.04,base,1.01,.64)
    reply(1.75,answer,.93,.61)
    reply(2.5,change?5:3,1.43,.46)
  }else if(c.id==='crane'){
    for(const [i,d] of [base,-2,0,answer,4,3].entries())reply(.19+i*.478,d,1.49,.43-i*.021)
    note('crystal',t+3.46,key(5),1.75,.32)
  }else if(c.id==='peacock'){
    reply(.28,base,1.73,.48)
    reply(2.28,change?0:3,1.59,.48)
  }else if(c.id==='moth'){
    for(const at of [.03,1.48,3.29]){
      reply(at,answer+5,1.47,.27)
      reply(at+.19,change?4:5,1.26,.26)
    }
    note('arco',t+.12,key(base),3.8,.56)
  }else{
    reply(.26,base,1.25,.53)
    reply(1.65,1,.38,.41)
    reply(2.13,change?0:3,1.68,.63)
    note('clapper',t+1.67,61,.33,.44)
  }
  if(solo&&(c.group==='float'||c.group==='lamps')){
    const fan=change?[6,5,4,3,1]:[1,3,4,5,6]
    for(const [i,d] of fan.entries())note('crystal',t+2.81+.205*i,key(d+2),1.43,.28+.023*i)
  }
}

// Beats are measured by the route clock. Use beat mod 16 for the march,
// then soloBeat from zero for the full 12- or 16-beat station arrangement.
export function marchLoop(id,solo=false){
  const c=circuits.find(q=>q.id===id)
  if(!c||!Object.hasOwn(book,id))return null
  const song=book[id],bars=solo?song.solo:song.march,beat=60/c.bpm
  const count=bars.length*4
  const {play,mix}=session(beat*count,81751171+c.idx*173+(solo?7:0),true)
  const note=(voice,t,midi,length,level,link)=>play(voice,t*beat,midi,length*beat,level,link)
  drums(c,solo,count,note)
  bars.forEach((bar,i)=>arrange(c,solo,song,bar,i,note))
  return mix(solo?.102:.085)
}

// The pearl rises on the tap, arrives at the jaws at .84 seconds and the
// blessing opens to its full width at 2.34 seconds after a second tap.
function pearl(play,key,combo,direction,pale){
  if(pale){
    for(const [i,d] of [0,3,5,7].entries())play('crystal',i*.107,key(d+direction),.517,.72-.06*i)
    play('glass',.438,key(5),.411,.57)
  }else{
    for(const [i,d] of [0,2,3,5,6].entries())play('yangqin',i*.079,key(d+direction),.37,.78-.073*i)
  }
  play('clapper',.84,71,.19,pale?.64:.82)
  play('taiko',.841,pale?42:39,.78,pale?.62:.83)
  play('crystal',.865,key(5),.95,pale?.67:.6)
  if(combo){
    play('gong',.848,48,1.44,.52)
    for(const [i,d] of [0,3,5,6,8].entries()){
      play('silk',1.53+.141*i,key(d),.92,.5)
    }
    play('glass',2.34,key(5),1.26,.87)
    play('silk',2.36,key(0),1.24,.81)
    play('crash',2.34,79,.84,.28)
  }
}

// The first response is immediate. Additional offbeats spring from the
// current route phase, including negative beats on the approach to stop one.
export function marchReply(id,combo=false,side=1,step=0){
  const c=circuits.find(q=>q.id===id)
  if(!c||!Object.hasOwn(book,id))return null
  if(!Number.isFinite(step))step=0
  const beat=60/c.bpm,song=book[id],key=pitch(song)
  const direction=side<0?-1:1,phase=step-Math.floor(step)
  const degree=(Math.floor(step)%4+4)%4
  const duration=c.group==='lion'?(combo?3.69:1.87):c.group==='band'?(combo?2.48:.991):
    combo?2.64:id==='hare'?.927:1.29
  const {play,mix}=session(duration,88131+c.idx*827+direction*53+degree*17+(combo?11:0),false)
  if(c.group==='lion'){
    pearl(play,key,combo,direction,id==='ivory')
  }else if(c.group==='band'){
    const sea=id==='tide'
    if(sea)play('taiko',0,side<0?40:43,.74,.73)
    else play('shime',0,side<0?52:56,.41,.88)
    play(song.lead,.034,key(2+degree),beat*.66,.61)
    play(song.lead,beat*.65,key(3+degree+direction),beat*.95,.58)
    if(combo){
      const bounce=(.5-phase+1)%1
      for(let i=0;i<4;i++)play('shime',(bounce+i)*beat,49+2*direction,.36,.65-.075*i)
      for(let i=0;i<3;i++)play('crash',((1-phase)%1+i)*beat,76,.44,.27)
      play(sea?'yangqin':'glass',beat*2,key(5+direction),1.3,.69)
    }
  }else{
    const first=c.id==='hare'?'block':c.id==='moth'?'glass':c.id==='peacock'?'yangqin':'silk'
    const notes=direction>0?[0,2,3,5]:[5,4,2,0]
    const taps=id==='hare'?[0,.07,.323,.419]:id==='moth'?[0,.131,.29,.421]:[0,.09,.202,.336]
    notes.forEach((d,i)=>play(first,taps[i],key(d+degree),.87,.79-i*.071))
    if(combo){
      const wing=direction>0?[3,5,6,8,9,6,5]:[8,6,5,3,2,3,5]
      wing.forEach((d,i)=>play(id==='hare'?'block':'crystal',.39+.142*i,key(d),1.16,.61-.032*i))
      play('silk',1.17,key(0),1.34,.61)
      play(id==='crane'?'xiao':'ocarina',1.22,key(5),.81,.47)
    }
  }
  return mix(combo?.063:.055)
}
