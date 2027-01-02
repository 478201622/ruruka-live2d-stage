export const stages=[
 {id:'fox_taiko',name:'海上舞殿 · 赤狐太鼓',duration:70,meter:4,bars:28,seal:'鼓'},
 {id:'sakura_fan',name:'霞樱汀 · 夜樱扇舞',duration:65,meter:3,bars:39,seal:'扇'},
 {id:'street_band',name:'花灯街 · 乐师合奏',duration:60,meter:4,bars:28,seal:'乐'},
 {id:'star_duet',name:'舞殿压轴 · Star Lan 双人舞',duration:80,meter:4,bars:36,seal:'星'}
]
export const levels={sightsee:'观光',festival:'祭典',orbit:'星轨',encore:'返场'}
export const cheerStamps=3,encoreStamps=6

// Each position is an eighth note. Lower case holds for three eighths.
// X plays both outer lanes, O the inner pair. A dot leaves room to breathe.
const phrases={
 fox_taiko:{
  sightsee:'D...D... D...D... D....... D...D.D.',
  festival:'D.F.J.K. k...J.D. F..JK.D. d...F.J. F.K.j... J.D.F.K. D.F.KJ.. D..Kf...',
  orbit:'X.F.J.K. D.FJK.O. K.F.O.D. X..JK.F. O.K.D.F. D.JFK.D. K.F.X.J. FJDKO.K.'
 },
 sakura_fan:{
  sightsee:'D..... D...D. D..... D...D.',
  festival:'D.F.J. k...J. F.J.K. J..FD. f...K. J.F.D. K.J.F. d...F.',
  orbit:'X.F.J. K.JFD. O..DK. FJK.J. O.D.K. J.FKD. X..FJ. KDJ.F.'
 },
 street_band:{
  sightsee:'D...D... D.D.D... D...D... D...D.D.',
  festival:'F..JK.D. J.D..FK. d...K.F. J..FD.K. F.J..KD. K..Fj... D.K.F.J. k...D.F.',
  orbit:'O..KJ.F. D.J.KDO. X.JK..F. O.KD.JK. F.K.JD.. K..FD.O. D.J.K.J. X.FDJ.K.'
 },
 star_duet:{
  sightsee:'D...D... D...D... D.D.D... D...D.D.',
  festival:'D.F.K.J. K.J.D.F. f...J.K. j...F.D. D.J.F.K. K.F.J.D. D.F.j... K.J.f...',
  orbit:'X.F.K.J. O.K.F.D. D.FJK.O. K.JFD.X. O.D.X.K. X.J.O.F. DFK.J.O. KJD.F.X.',
  encore:'X.FKJ.O. O.KJDFK. DFKJX.F. KJFDO.K. X.O.KDJ. O.X.JFK. DJFKO.X. KFDJX.O.'
 }
}

// In the last four bars the two fastest arrangements break into a short
// answering roll. The last downbeat rings out unobstructed on all levels.
const rolls={
 3:['DFJKD.','KJFDK.','DJFKO.'],
 4:['DFJKDJF.','KJFDKFJ.','DJFKO.X.']
}
const lanes={D:[0],F:[1],J:[2],K:[3],O:[1,2],X:[0,3]}
export function chart(stage,level){
 const info=stages.find(s=>s.id===stage)
 if(!info||typeof level!=='string'||!Object.hasOwn(phrases[stage],level))return null
 const {meter,duration}=info,fast=level==='orbit'||level==='encore'
 const bars=info.bars+(fast?Math.round(info.bars*(level==='encore'?.16:.08)):0)
 const bpm=bars*meter*60/duration,notes=[],patterns=phrases[stage][level].split(' ')
 for(let bar=0;bar<bars;bar++){
  const left=bars-bar
  const line=left===1?(fast?'X':'D'):fast&&left<=4?rolls[meter][4-left]:patterns[bar%patterns.length]
  const mirror=level!=='sightsee'&&Math.floor(bar/patterns.length)%2===1
  for(let i=0;i<line.length;i++){
   if(line[i]==='.')continue
   const key=line[i].toUpperCase(),beat=bar*meter+i/2
   const group=lanes[key]
   for(const index of group){
    const lane=mirror&&group.length===1?3-index:index
    notes.push({beat,time:beat*60/bpm,lane,hold:line[i]===key?0:90/bpm})
   }
  }
 }
 return {stage,level,bpm,meter,bars,duration,notes}
}
