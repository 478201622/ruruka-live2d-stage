// A self-contained entry into the existing bay renderer. No race, outing,
// album, help or save interfaces are mounted by the concert page.
import {Harbor} from '../js/scene.js'
import {beginTransfer,warm} from '../js/stream.js'
import {City,Pilot,locationTitle} from '../js/world.js'
import {Life} from '../js/life.js'
import {priority,firstSheets,selectPages,reclaim} from '../js/paging.js'
import {readPilot,bodyMatrix} from '../pilot.js'
import {forms} from '../fair/forms.js'
import {prepareForm,wardrobe} from '../wardrobe.js'
import {visitorPose} from '../stance.js'
import {clamp,dist} from '../sim.js'
import {venues} from './venues.js'

export async function openWorld(canvas,stage,progress,draw){
  const city=new City(),bay=new Harbor(canvas),g=bay.g
  bay.ferry=city.ferry
  const needed=firstSheets(stage.p)
  const meter=beginTransfer(bay,needed,(n,total)=>progress(.91*n/total))
  const start=bay.setup()
  warm(['world/life.bin','world/chorus.bin','world/drift.bin','world/tide.bin'])
  const live=start.then(async()=>{
    city.hull=bay.tide.hull
    const life=new Life(bay)
    await life.setup()
    city.tideLamps=life.current
    bay.life=life
  })
  prepareForm(forms)
  const [actor]=await Promise.all([readPilot(document.body.dataset.pilot),live,city.ground(),city.air(),...needed.map(([key])=>bay.page(key))])
  meter.stop();progress(.96)
  const closet=wardrobe(g,actor,forms,bay.small),theatre=venues(bay,city,draw)
  await theatre.prepare(stage.p)
  bay.exposure=-.285;bay.bloom=.83
  let view=null,frame=null,light=bay.small,last=-1,streaming=false,full=false
  function resize(low=light){
    light=low
    const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
    const k=Math.min(devicePixelRatio||1,Math.sqrt((low?1000000:bay.small?1500000:3380000)/(w*h)),low?.87:1.5)
    bay.displayAspect=w/h
    bay.quality=low?.65:.93
    bay.size(Math.max(2,Math.round(w*k)),Math.max(2,Math.round(h*k)),low?.35:.56)
  }
  resize()
  async function stream(cam,t){
    if(full||streaming||t-last<.17)return
    last=t;streaming=true
    try{
      const order=priority(cam.p,[0,0],cam.yaw,bay.pages)
      const want=selectPages(order,bay.small)
      reclaim(bay,order,want)
      const pending=want.filter(([key])=>!bay.pages.has(key))
      if(!bay.small&&!pending.length)full=true
      await Promise.all(pending.slice(0,2).map(([key])=>bay.page(key)))
    }finally{streaming=false}
  }
  async function prepare(p,yaw){
    // Load the next neighbourhood before moving the camera. Even a long jump
    // between districts should never reveal an empty platform.
    const order=priority(p,[0,0],yaw,bay.pages)
    const need=selectPages(order,bay.small)
    reclaim(bay,order,need)
    const keys=need.filter(([key,,distance],i)=>i<4||distance<9||(distance<20&&key.startsWith('main-')))
    await Promise.all([theatre.prepare(p),...keys.map(([key])=>bay.page(key))])
    bay.prior=null;bay.acc=0;bay.emptySea=null
  }
  bay.flightPass=(s,t)=>{
    if(!frame)return
    if(!s.mirror)view=s
    const {hero,cam,walk}=frame
    g.enable(g.DEPTH_TEST);g.depthMask(true);g.depthFunc(g.LEQUAL);g.disable(g.BLEND);g.disable(g.CULL_FACE)
    const showHero=hero&&dist(s.eye,hero.p)>.72&&!frame.hideVisitor
    if(showHero){
      closet.draw(s,bodyMatrix(hero.p,hero.yaw,hero.size||1),{
        time:walk.gait.time,lensEye:cam.p,recital:visitorPose(hero,closet.id,closet.grip),linear:true,cel:!s.mirror,sky:0,
        flight:0,bank:0,outline:s.mirror?0:clamp(dist(s.eye,hero.p)*.00084,.00123,.0032),
        sun:[.74,-.29,.64]
      })
    }
    theatre.paint(s,frame,t,showHero)
  }
  function render(f,t){
    frame=f
    theatre.update(frame,t)
    bay.draw(f.cam,t)
    stream(f.cam,performance.now()*.001)
  }
  function photograph(f,t){
    const photo=document.createElement('canvas'),ratio=canvas.clientWidth/canvas.clientHeight
    const side=bay.small?1440:Math.max(1920,Math.min(2560,Math.max(canvas.width,canvas.height)))
    photo.width=Math.round(side*Math.min(1,ratio))
    photo.height=Math.round(side*Math.min(1,1/ratio))
    try{
      frame={...f,photo:true};bay.capture=true;bay.prior=null;bay.acc=0;bay.quality=1
      bay.size(photo.width,photo.height,bay.small?.4:.6)
      bay.shotCount=bay.ext?(bay.small?3:6):1
      for(bay.shotIndex=0;bay.shotIndex<bay.shotCount;bay.shotIndex++)bay.draw(f.cam,t)
      photo.getContext('2d',{alpha:false}).drawImage(canvas,0,0)
      if(g.isContextLost())throw Error('显存不足，请改用流畅画质')
    }finally{
      bay.capture=false;bay.shotIndex=0;bay.shotCount=1;bay.prior=null;bay.acc=0
      frame=f;resize();bay.draw(f.cam,t)
    }
    return new Promise((resolve,reject)=>photo.toBlob(b=>b?resolve(b):reject(Error('保存失败，请重试')),'image/png'))
  }
  return {city,closet,walker:()=>new Pilot(city),locationTitle,resize,prepare,render,photograph,
    distanceAt:(x,y)=>bay.distanceAt(x,y),get view(){return view},get light(){return light},
    dispose:()=>{theatre.dispose();bay.dispose()}}
}
