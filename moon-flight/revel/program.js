// Local to this visit. Nothing here reads or writes flight / outing state.
import {clamp,coords,flat,smooth} from '../sim.js'

export const shows=[
  {id:'drum',name:'潮焰',place:'海上舞殿',act:'赤狐太鼓',tag:'鼓',ink:'#ffab79',
    p:[0,-83.3,1.79],yaw:0,seat:[0,-86.24],bpm:112,span:4.9,
    line:'鼓槌落下时，向海上放一束花火。'},
  {id:'fan',name:'花吹雪',place:'霞樱汀',act:'白鹤双扇舞',tag:'舞',ink:'#ffaed4',
    p:[76.04,37.28,.975],yaw:0,seat:[76.04,34.1],bpm:96,span:4.85,
    line:'等双扇展开，让花瓣落在袖口。'},
  {id:'flute',name:'水镜',place:'月读川床',act:'青鲤横笛',tag:'笛',ink:'#74e7e6',
    p:[57.77,-18.3,.29],yaw:165,seat:[56.17,-11.2],bpm:80,span:5.12,
    line:'隔着回廊，听笛声落进水里。'},
  {id:'umbrella',name:'伞上春',place:'花灯街',act:'转伞杂耍',tag:'伞',ink:'#ffd690',
    p:[0,31,5.91],yaw:180,bpm:116,span:5.35,aim:1.51,close:1.71,keepOut:1.17,
    line:'点伞边，送出一串彩球。'},
  {id:'koto',name:'竹露',place:'月白庭',act:'花窗筝曲',tag:'筝',ink:'#a3f0be',
    p:[-47.8,159.32,5.965],yaw:270,bpm:76,span:4.28,aim:.83,close:.98,keepOut:1.03,
    line:'指尖划过筝弦，唤醒萤火。'},
  {id:'poi',name:'流火',place:'不夜京',act:'双流星火舞',tag:'火',ink:'#ff9f6d',
    p:[0,105,6.12],yaw:0,bpm:128,span:5.69,aim:1.26,keepOut:1.54,
    line:'点火轮的两侧，点燃一道焰弧。'},
  {id:'whale',name:'星海鲸游',place:'流灯浅湖',act:'水幕光影',tag:'鲸',ink:'#92e4ff',
    p:[-16,-42,.04],yaw:142,seat:[-19.7,-37.3],bpm:84,span:9.4,aim:1.85,close:2.18,fov:43,
    large:true,keepOut:0,tip:'点水面呼唤鱼群 · E 开演',line:'点水面，看看什么会跃出来。'},
  {id:'screen',name:'镜中星',place:'月影座',act:'光幕演唱',tag:'映',ink:'#ffc0df',
    p:[10.54,159.75,5.96],yaw:90,seat:[8,159.75],bpm:114,span:4.58,aim:1.15,
    line:'点光幕，点亮台下的应援灯。'},
  {id:'bells',name:'风织铃',place:'风铃长廊',act:'五音风铃',tag:'铃',ink:'#9eeae1',
    p:[0,233.8,5.94],yaw:0,bpm:100,span:4.7,aim:1.26,close:1.43,
    tip:'点五只风铃试音 · E 合奏',line:'点风铃或按 4 至 8，和风一起演奏。'},
  {id:'orrery',name:'云上星仪',place:'望月楼',act:'天球仪舞',tag:'星',ink:'#ffd999',
    p:[92.11,153.54,24.22],yaw:90,bpm:92,span:5.19,aim:1.46,close:1.66,keepOut:1.29,
    tip:'点星球改换轨道 · E 开演',line:'点行星，星轨就会开始变换。'},
  {id:'lion',name:'狮踏月',place:'太鼓桥',act:'醒狮戏球',tag:'狮',ink:'#ff917c',
    p:[46.3,29.82,7.89],yaw:270,bpm:136,span:4.75,aim:1.04,close:1.29,keepOut:1.18,
    tip:'点醒狮开演 · 拖动环绕',line:'点桥面抛球，请小狮子追上来。'},
  {id:'boats',name:'莲灯渡',place:'汐见亭',act:'水上灯阵',tag:'舟',ink:'#ffc2e2',
    p:[-115.3,108,.046],yaw:245,seat:[-106.38,106.89],bpm:88,span:7.45,aim:.99,close:.89,elev:10.5,
    large:true,keepOut:0,tip:'点水面放莲灯 · E 开演',line:'点水面，放一盏自己的莲灯。'},
  {id:'dragon',name:'游龙逐珠',place:'望月台',act:'灯龙巡空',tag:'龙',ink:'#ffbc73',
    p:[-89.31,224.25,5.862],yaw:186.5,seat:[-81.47,232.12],bpm:120,span:16.95,aim:7.62,elev:-19.2,fov:49,close:7.86,
    large:true,keepOut:0,tip:'点天空抛龙珠 · E 开演',line:'把龙珠抛向月亮，等它回身来接。'},
  {id:'fountain',name:'潮汐管风琴',place:'东汀',act:'七音水舞',tag:'泉',ink:'#a6f2ef',
    p:[23,-53,.046],yaw:160,seat:[19.4,-43.12],bpm:96,span:13.53,aim:3.41,elev:-4.1,fov:50.1,close:2.41,
    large:true,keepOut:0,tip:'点水柱试音 · E 合奏',line:'从左到右划过七道水柱，奏一架水琴。'},
  {id:'skywrite',name:'星绘长空',place:'北海堤',act:'流萤灯阵',tag:'绘',ink:'#94e2ff',
    p:[-25.1,241.78,5.86],yaw:0,seat:[-25.31,231.98],bpm:108,span:30.23,aim:16.42,elev:-25.45,fov:36.7,close:16.42,offset:24,
    large:true,keepOut:0,tip:'在天空画一笔 · E 开演',line:'按住拖动，在天际线上画一道自己的光。'},
  {id:'caravan',name:'鱼灯巡城',place:'渡船夜市',act:'云上灯会',tag:'鲤',ink:'#ffc287',
    p:[-63.63,78.84,5.84],yaw:180,seat:[-63.63,81.82],bpm:80,span:33,aim:1.32,close:1.56,elev:6.8,fov:38,
    large:true,keepOut:.67,tip:'点夜空放天灯 · E 随灯巡城',line:'点夜空，送一盏天灯跟着锦鲤越过屋脊。'},
  {id:'hanabi',name:'万华焰',place:'西汀',act:'花火大会',tag:'焰',ink:'#ffba82',
    p:[-31,-69,.052],yaw:167,seat:[-32.7,-63.3],bpm:108,span:21.9,aim:5.62,elev:-8.7,fov:47.5,close:6.85,
    large:true,keepOut:0,tip:'点天空放烟火 · E 开演',line:'点天空决定烟火的位置，试试左右连发。'}
]
export const response={drum:'击鼓',fan:'开扇',flute:'唤水花',umbrella:'抛彩球',koto:'拨弦',poi:'点火轮',whale:'唤鱼群',screen:'应援',bells:'摇铃',orrery:'拨星仪',lion:'抛绣球',boats:'放莲灯',caravan:'放天灯',hanabi:'放烟火',skywrite:'绘星图',dragon:'抛龙珠',fountain:'弹水柱'}
export const duration=stage=>(stage.beats||48)*60/stage.bpm
export const seatAt=s=>s.seat||coords(s.p,s.yaw,-3.4).slice(0,2)
export function stageAt(p,limit=12,eligible){
  let found=null
  for(const stage of shows){
    const d=flat(p,stage.p)
    if(Math.abs((p[2]??stage.p[2])-stage.p[2])<4 && d<limit&&(!eligible||eligible(stage))){
      limit=d;found=stage
    }
  }
  return found
}
export const effects=['bloom','wave','sky']
export const mass=(b,n=48)=>smooth(b/4)*smooth((n-b)*.25)*(.48+.22*smooth((b-8)/16)+.3*smooth((b-n+12)/4))
export class Concert{
  constructor(stage){
    this.time=0
    this.loop=false
    this.serial=0
    this.select(stage)
  }
  select(stage){
    this.stage=stage
    this.stop()
    this.cues=[]
    this.sequence=[]
    this.touches=[]
    this.encore=null
  }
  stop(){
    this.running=false
    this.ended=this.paused=false
    this.age=0
  }
  start(){
    this.stop()
    this.running=true
    this.serial++
  }
  toggle(){
    if(!this.running)this.start()
    else this.paused=!this.paused
  }
  seek(fraction){
    if(!Number.isFinite(fraction))return
    if(!this.running)this.start()
    this.age=clamp(fraction,0,.99995)*duration(this.stage)
  }
  touch(kind,data={}){
    const item={...data,kind,age:0,seed:++this.serial}
    this.touches.push(item)
    if(this.touches.length>14)this.touches.shift()
    return item
  }
  cue(kind){
    if(!effects.includes(kind))return false
    this.cues=this.cues.filter(c=>c.kind!==kind||c.age>.32)
    this.cues.push({kind,age:0,seed:++this.serial})
    if(this.cues.length>6)this.cues.shift()
    this.sequence=this.sequence.filter(c=>this.time-c.at<4)
    this.sequence.push({kind,at:this.time})
    if(this.sequence.length>3)this.sequence.shift()
    if(this.sequence.length===3 && new Set(this.sequence.map(c=>c.kind)).size===3){
      this.encore={age:0,seed:this.serial}
      this.sequence=[]
    }
    return true
  }
  tick(dt){
    if(!Number.isFinite(dt)||dt<=0||this.paused)return
    this.time+=dt
    for(const touch of this.touches)touch.age+=dt
    if(this.touches[0]?.age>9)this.touches=this.touches.filter(t=>t.age<=9)
    for(const cue of this.cues)cue.age+=dt
    if(this.cues[0]?.age>6)this.cues=this.cues.filter(q=>q.age<=6)
    if(this.encore && (this.encore.age+=dt)>7)this.encore=null
    if(!this.running)return
    const span=duration(this.stage)
    this.age+=dt
    if(this.age>=span){
      if(this.loop){this.age%=span;this.serial++}
      else{this.stop();this.ended=true}
    }
  }
  read(){
    const {time,age,paused,serial,stage,cues,running,encore}=this
    const bpm=stage.bpm,beat=age*bpm/60
    return {time,age,beat,bpm,serial,paused,loop:this.loop,touches:this.touches,playing:running,energy:mass(beat,stage.beats),cues,encore}
  }
}
export function ambientClock(stage,time,index){
  // Offset open rehearsals around the town, so neighbouring halls have their own tempo.
  const span=duration(stage),at=(time+index*17.137)%(span+11)
  const playing=at<span,age=playing?at:0,bpm=stage.bpm,beat=age*bpm/60
  return {time,age,bpm,beat,playing,paused:false,energy:mass(beat,stage.beats),cues:[],touches:[],encore:null}
}
