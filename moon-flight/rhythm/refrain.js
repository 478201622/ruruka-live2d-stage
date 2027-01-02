// A short unranked call and response between watching a stage and committing
// to a full score. All notes, lanterns and movement read the same audio beat.
import {chart} from './charts.js'
const pattern={
 fox_taiko:[0,1,3],sakura_fan:[0,2],street_band:[0,1.5,3],star_duet:[0,2,3]
}
export function refrain(stage,echo){
 const score=chart(stage,'sightsee')
 if(!score)return null
 const {meter,bpm}=score
 const fromGlass=stage==='star_duet'&&[1,2,3].includes(echo)
 const beats=fromGlass?[[0],[0,2],[0,1,2]][echo-1]:pattern[stage]
 const note=beat=>({beat,time:beat*60/bpm,lane:0,hold:0})
 return {...score,bars:4,duration:4*meter*60/bpm,beats,
   echo:fromGlass?echo:0,notes:beats.map(b=>note(b+meter)),
   accents:[0,1,2].flatMap(bar=>beats.map(b=>note(b+bar*meter)))}
}
export function phraseAt(song,time){
 if(!song.beats)return null
 const {beats,meter,bpm}=song,beat=time*bpm/60,bar=Math.floor(beat/meter)
 const count=beat-bar*meter,lead=bar<1,shared=bar===2
 let index=-1,age=Infinity
 if(bar>=0&&bar<3)for(let i=0;i<beats.length;i++){
   const dt=(count-beats[i])*60/bpm
   if(dt>=0){age=dt;index=i}
 }
 return {bar,lead,shared,age,index,count,beats,echo:song.echo}
}
