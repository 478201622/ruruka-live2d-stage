import {Harbor} from './js/scene.js'
import {City} from './js/world.js'
import {readPilot,pilotDraw} from './pilot.js'
import {meshes} from './water3d-mesh.js'
import {surfaces} from './water3d-surface.js'
import {sakura,prepareArea} from './water3d-area.js'
import {follow} from './water3d-lens.js'
import {actor,readyModel} from './water3d-actors.js'
import {portraits} from './water3d-gun-art.js'
import {stalls,effects} from './water3d-effects.js'
const {min,max}=Math
// Keep baked illumination. Share six real nearby lights across every object
// and reflection. Favour the preceding choice to prevent rapid flickering.
function lighting(h){
 const lamps=h.waterLamps
 const nearby=new Float64Array(6),ids=new Float32Array(6).fill(-1)
 h.lampsA=ids.subarray(0,3);h.lampsB=ids.subarray(3)
 let x=Infinity,y=Infinity
 return p=>{
  if((p.x-x)**2+(p.y-y)**2<.09)return
  x=p.x;y=p.y
  const last=ids.slice()
  nearby.fill(0)
  for(let j=0;j<lamps.length;j+=12){
   const d2=(lamps[j]-x)**2+(lamps[j+1]-y)**2+(lamps[j+2]-p.z-1)**2
   const i=j/12,value=lamps[j+7]/(1.6+d2)
   if(value*1.17<=nearby[5])continue
   const light=value*(last.includes(i)?1.17:1)
   if(light<=nearby[5])continue
   let k=5
   for(;k&&nearby[k-1]<light;k--){nearby[k]=nearby[k-1];ids[k]=ids[k-1]}
   nearby[k]=light;ids[k]=i
  }
 }
}
export async function scene(canvas,progress,spec=sakura){
 const h=new Harbor(canvas),g=h.g,city=new City(),field=surfaces(spec)
 h.waterPage=field.collect
 const pages=Array.from(new Set([...spec.pages,'main-gate','main-steps','main-tea','main-river','main-court','main-flowers','main-wells'])).filter(p=>p!=='bay')
 let loaded=0,done=0
 const meter=()=>progress(.06+.61*done+.12*loaded/pages.length)
 const [model]=await Promise.all([readPilot(),h.setup(x=>{done=x;meter()}),city.ground(),city.air(),...pages.map(async k=>{
  await h.page(k);loaded++;meter()
 })])
 city.hull=h.tide.hull
 h.waterPage=null
 progress(.82)
 const area=prepareArea(city,field,spec),chooseLamps=lighting(h)
 const draw=pilotDraw(g,readyModel(model)),batch=meshes(g),cards=portraits(g,batch)
 const fixed=batch(),props=batch(),glass=batch(),camera=follow()
 stalls(fixed,area)
 let frame,view,cam,height,lastWidth,light=false,slow=0
 function resize(u){
  const w=innerWidth,scale=min(max(devicePixelRatio||1,1.12),1.5,Math.sqrt((light?960000:1750000)/(w*u)))
  height=u;lastWidth=w;canvas.style.height=u+'px'
  h.quality=h.small||light?.69:.886;h.displayAspect=w/u;h.exposure=-.32;h.bloom=.74
  h.size(Math.round(w*scale),Math.round(u*scale),.38)
 }
 h.waterMatch=(s,t)=>{
  if(s.mirror)return
  view=s
  fixed.draw(s,t,false,true)
  glass.clear();props.clear()
  const people=frame.state.players
  for(const a of people){
   const pose=actor(a,t,frame,props,glass)
   draw(s,pose.model,{recital:pose.recital,tint:pose.tint,gesture:pose.gesture,cel:true,linear:true,
    outline:!a.id?.00188:0,sun:[.61,-.52,.79]})
  }
  effects(props,glass,frame,t)
  props.draw(s,t)
  g.drawBuffers([g.COLOR_ATTACHMENT0,g.NONE])
  glass.draw(s,t,true)
  g.drawBuffers([g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1])
 }
 progress(.97)
 return {area,cards,
  render(f){
   if(!light&&f.elapsed>0){
    slow=f.elapsed>.038?slow+1:max(0,slow-1)
    if(slow>26){light=true;height=0}
   }
   if(height!==innerHeight||lastWidth!==innerWidth)resize(innerHeight)
   frame=f;cam=camera(f,innerWidth/height)
   chooseLamps(f.state.players[0])
   h.draw(cam,f.state.time)
  },
  project({x,y,z},above=1.84){
   const m=view.VP,at=k=>m[k]*x+m[k+4]*y+m[k+8]*(z+above)+m[k+12],d=at(3)
   return {x:(1+at(0)/d)*innerWidth/2,y:(1-at(1)/d)*height/2,d}
  }
 }
}
