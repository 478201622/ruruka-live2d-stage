import {add,blend,coords,rad,smooth} from '../sim.js'
import {playerPose} from './choreo.js'
import {drawPlayer} from './players.js'
import {drawScenery,drawAudienceCues} from './scenery.js'
import {accents} from './touch.js'
import {crane} from './origami.js'
import {drawTroupe} from './troupe.js'
import {drawBells} from './bells.js'
import {drawWhale} from './whale.js'
import {drawPromenade} from './promenade.js'
import {drawTideplay} from './tideplay.js'
import {drawTrail} from './procession-afterglow.js'
import {drawProcessions} from './procession-scene.js'
import {drawCrowd} from './crowd.js'
import {drawLion} from './lion.js'
import {drawScreen} from './theatre.js'
import {drawBoats} from './boats.js'
import {drawOrrery} from './orrery.js'
import {drawDragon} from './dragon.js'
import {drawCaravan} from './caravan.js'
import {drawVisitors} from './koi-visit.js'
import {drawPond} from './pond-draw.js'
import {drawTide} from './tide-draw.js'
import {drawRange} from './range-draw.js'
import {drawMarket} from './market-draw.js'
import {drawSetpieces} from '../scene/setpieces.js'
import {drawVignettes} from './vignette-draw.js'
import {drawFriendMarks} from './friend-marks.js'
import {giftStories} from '../stalls/snack-stories.js'
import {drawFrames} from '../fugetsu/wall-wood.js'
import {drawRiverBoats} from '../social/boats-draw.js'
import {drawSights} from './sight-draw.js'
import {drawFountain,jetPositions} from './fountain.js'
import {drawSkywrite} from './skywrite.js'
import {drawHanabi} from './hanabi.js'
import {kotoStrokes,piece,hanabiBeats,fountainJets} from './score.js'
import {bellKeys} from './audio/city-score.js'

const strokes=kotoStrokes(),jets=fountainJets()
const glass=piece('bells').notes.filter(n=>n.voice==='glass').map(n=>({beat:n.beat,index:bellKeys.indexOf(n.midi)}))
const features={caravan:drawCaravan,skywrite:drawSkywrite,dragon:drawDragon,fountain:drawFountain,lion:drawLion,screen:drawScreen,boats:drawBoats,orrery:drawOrrery,bells:drawBells,whale:drawWhale,hanabi:drawHanabi}
const cast=['umbrella','koto','poi']
const {sin,cos,PI,floor}=Math
const tau=2*PI, Z=[0,0,1]
const honey=[2.8,1.45,.36],foam=[1.6,2.4,2.71],azure=[.21,1.43,2.74],pink=[2.8,.69,1.04]

function local(stage){
  const c=cos(stage.yaw*rad),s=sin(stage.yaw*rad),[x,y,z]=stage.p
  return ([a,b,h])=>[x+c*a+s*b,y-s*a+c*b,z+h]
}
function follow(g,stage,clock){
  if(!clock.playing||clock.far||g.view.mirror)return
  const {beat,energy,age,bpm}=clock,k=clock.calm?.32:1
  const xf=local(stage),points=playerPose(stage.id,clock).anchors
  if(stage.id==='drum'){
    const n=floor(beat),f=beat-n
    if(f>.62)return
    for(let j=0;j<2;j++){
      if(j!==n%2&&n%8!==0&&n!==47)continue
      const origin=xf(points[j]),a=(1-smooth(f/.62))*k
      g.glow(origin,.37,honey,2.2*a)
      for(let i=0;i<(clock.light?6:14);i++){
        const theta=tau*i*.382+n*4.01
        const d=1.12*f*(.3+.25*sin(11*i))
        const o=add(origin,[d*cos(theta),d*sin(theta),.017+f*(.8+.33*cos(i*7)-f*1.19)])
        g.glow(o,.061,foam,a)
      }
    }
  }else if(stage.id==='fan'){
    const steps=clock.light||clock.calm?3:7
    let prev=points
    for(let i=1;i<=steps;i++){
      const ago=i*.35/steps
      if(age<ago)break
      const earlier=playerPose('fan',{...clock,age:age-ago,beat:beat-ago*bpm/60}).anchors
      for(let j=0;j<2;j++){
        const t=(i-1)/steps,c=j?pink:honey
        const a=xf(prev[j]),b=xf(earlier[j])
        g.line(a,b,.009*(1-.75*t),c,.6*k*(1-t))
        g.glow(a,i===1?.154:.058,c,k*(1-t)*.67)
      }
      prev=earlier
    }
  }else if(stage.id==='flute'){
    const tip=xf(points[0])
    const glow=k*energy*(.54+.35*sin(2*PI*beat))
    g.glow(tip,.21,foam,glow)
    for(let i=0;i<14;i++){
      const t=(i/14+age*.55)%1
      const q=add(tip,[sin(1.7*t)*.6,sin(i)*t,t*.79+.06*sin(t*13)])
      g.glow(q,.034+.018*sin(i),azure,glow*(1-t))
    }
  }
  g.flush(2)
}

// These stages perform above and beyond the viewing platform. Place audience
// gestures in the same airspace and scale them against the actual composition.
export function cueStage(s,fish){
  if(fish&&s.id==='caravan'){
    const yaw=fish.yaw+109
    return {...s,p:coords(fish.p,yaw,-5.61,0,-5.36),yaw,cueScale:3.1}
  }
  const u=s.id==='skywrite'?3.12:s.id==='dragon'?1.87:0
  if(!u)return s
  const p=coords(s.p,s.yaw,(s.offset||0)-1.38*u,0,s.aim-2.15*u)
  return {...s,p,cueScale:u}
}
function blessing(g,s,c){
  const a=c.encore.age
  const f=smooth(a*1.72)*(1-smooth((a-5)*.59))
  if(!f)return
  const xf=local(s),motion=c.calm?.56:1,u=s.cueScale||1
  const path=(t,side)=>xf([u*side*(1.87*cos(t*.92)+.12*sin(3*t)),u*(.75+sin(t*2)*.58),
    u*(.37+Math.max(0,t)*.484+.15*cos(t*3)*motion)])
  for(const side of [-1,1]){
    const o=path(a,side)
    crane(g,o,s.yaw+side*(43+109*cos(a*.9)),.335*f*u,sin(7*a+side)*motion,side===1?foam:pink)
  }
  g.flush(0)
  for(const side of [-1,1]){
    let last=path(a,side)
    for(let i=1;i<=(c.light?14:31);i++){
      const t=i/(c.light?14:31),q=path(a-t*1.5,side)
      const color=side===1?honey:pink
      g.line(last,q,.009*u,color,(1-t)*f)
      g.glow(add(q,Z,.05*u*sin(i*63)),.084*u,color,(1-t)*f*.6);last=q
    }
  }
  g.flush(2)
}

export function street(g,frame,t){
  if(frame.walk&&frame.street)for(const q of frame.street.cues){
    if(q.secret)blessing(g,q.spot,{encore:q,calm:frame.calm,light:frame.light||g.view.mirror})
  }
  drawPromenade(g,frame,t)
  drawProcessions(g,frame)
  drawCrowd(g,frame,t)
  drawTrail(g,frame)
  drawTideplay(g,frame,t)
  drawVisitors(g,frame)
  if(frame.tide)drawTide(g,frame)
  if(frame.pond)drawPond(g,frame,t)
  if(frame.range)drawRange(g,frame,t)
  if(frame.market)drawMarket(g,frame,t)
  if(frame.sights)drawSights(g,frame)
  drawRiverBoats(g,frame,t)
  drawFrames(g,frame,t)
  if(frame.friendMarks)drawFriendMarks(g,frame,t,giftStories)
  if(frame.adventure)drawSetpieces(g,frame,t)
  if(frame.vignettes?.length)drawVignettes(g,frame,t)
}
export function scoreFrame(s,c,interactive=false){
  if(s.id==='koto')c.strokes=strokes
  if(s.id==='hanabi')c.hanabiBeats=hanabiBeats
  if(s.id==='bells')c.glass=glass
  if(s.id==='fountain'){
    c.jets=jets
    if(interactive)c.keys=jetPositions(s,c)
  }
  return c
}
export function stage(g,s,c,frame){
  scoreFrame(s,c)
  const feature=features[s.id]
  if(feature){
    feature(g,s,c,frame)
    if(!c.far&&s.id!=='hanabi'&&c.cues?.length)drawAudienceCues(g,cueStage(s,frame.fish),c)
  }else if(c.far){
    const age=c.time
    for(const sign of [-1,1]){
      const o=coords(s.p,s.yaw,.18,sign*1.4,1.77+sin(age)*.11)
      g.lantern(o,.225,honey,.2*age)
    }
    g.flush(0)
    for(let j=0;j<9;j++)g.glow(coords(s.p,s.yaw,.1,(j-4)*.38,.45+.6*(1+cos(.56*j+age*2.8))),.42,honey,.73)
    g.flush(2)
    return
  }else if(cast.includes(s.id)){
    drawScenery(g,s,c)
    drawTroupe(g,s,c)
  }else if(['drum','fan','flute'].includes(s.id)){
    drawScenery(g,s,c)
    drawPlayer(g,s,c)
    follow(g,s,c)
  }
  if(!feature)accents(g,s,c)
  if(c.encore&&!c.far)blessing(g,cueStage(s,frame.fish),c)
}
