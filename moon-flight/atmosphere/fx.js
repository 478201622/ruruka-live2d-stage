// Weather is a guest of the existing HDR view and its reflection. Changing
// the sky never edits daylight, the tide, collision data, inventory or save.
import {skyCurtain,blueTears,auroraWater} from './horizon.js'
import {risingLanterns,sunShower} from './particles.js'
import {dustPath,starDust} from './star-dust.js'
import {wetStone} from './wet-stone.js'

const types=new Set(['clear','tears','aurora','fox_rain','lantern_rain'])
// Reject wires and single lanterns overhead. A full roof covers several
// adjacent samples. The door to Fugetsu opens without exposing the room.
export function sheltered(city,p){
 if(!p)return false
 const [x,y,z]=p
 if(Math.abs(x-81.28)<4.45&&y>4.06&&y<13.18&&z<4.06)return true
 if(!city?.solid||z>58)return false
 let covered=0
 for(const [u,v] of [[0,0],[.57,0],[-.57,0],[0,.57],[0,-.57]]){
   for(let h=.75;h<=9.4;h+=.125){
     if(city.solid(x+u,y+v,z+h)){
       if(++covered>=3)return true
       break
     }
   }
 }
 return false
}

export function weatherClock(city){
 let choice='clear',elapsed=0
 return {
   id:'clear',time:0,covered:false,
   select(id){choice=types.has(id)?id:'clear'},
   prepare(f,dt){
     const {hero,walk,free,photo,cam}=f
     const outside=(walk||free)&&!f.watchTank&&!walk?.audition&&!f.trial
     this.id=outside?choice:'clear'
     this.covered=false
     if(this.id==='clear')return
     if(!photo&&Number.isFinite(dt)&&dt>0)elapsed+=dt
     this.time=elapsed+(photo?.drift||0)
     this.p=hero.p
     if(this.id==='fox_rain')this.covered=sheltered(city,hero.p)||sheltered(city,cam.p)
   }
 }
}

export function weatherFx(g,city,shore,bay){
 const clock=weatherClock(city)
 let sky,tide,rain,lanterns,water,dust,path,track,paving
 function prepare(f,dt){
   clock.prepare(f,dt)
   path=clock.id==='aurora'&&dustPath(f,track)
   if(path)track=path.track
 }
 function draw(s,light){
   const {id,time,p,covered}=clock
   if(id==='clear')return
   g.bindVertexArray(null);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL)
   g.disable(g.CULL_FACE);g.depthMask(false)
   g.enable(g.BLEND);g.blendEquation(g.FUNC_ADD)
   g.blendFunc(g.ONE,g.ONE)
   sky??=skyCurtain(g)
   sky(s,time,id)
   if(id==='tears'&&!s.mirror&&s.eye[2]>.05){
     tide??=blueTears(g,shore,bay.src.oceanVert)
     tide(s,time,p)
   }else if(id==='aurora'&&!s.mirror){
     if(s.eye[2]>.05){
       water??=auroraWater(g,shore,bay.src.oceanVert)
       water(s,time)
     }
     if(path){
       dust??=starDust(g)
       dust(s,time,path,light)
     }
   }else if(id==='fox_rain'&&!s.mirror&&!covered){
     if(bay?.bounce){
       paving??=wetStone(g,city,bay)
       paving(s,time,light)
     }
     rain??=sunShower(g)
     rain(s,time,p,light)
   }else if(id==='lantern_rain'){
     lanterns??=risingLanterns(g)
     lanterns(s,time,p)
   }
   g.bindVertexArray(null);g.depthMask(true);g.disable(g.BLEND)
 }
 return {select:clock.select,prepare,draw}
}
