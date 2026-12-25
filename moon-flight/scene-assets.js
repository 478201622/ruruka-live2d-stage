import {layerStride} from './scene-layers.js'
import {bindMesh,bindParameters,walkMap} from './scene-rig.js'
import {expression,hosts} from './npc.js'
// The file picker only reads referenced local data. Never run scripts from a model folder.
const fail=why=>{throw Error(why)}
const bitmap=/\.(png|jpe?g|webp)$/i
const norm=path=>{
 if(typeof path!=='string'||!path||path.length>240||/[:?#\0]/.test(path))fail('素材路径无效')
 const parts=path.replaceAll('\\','/').split('/').filter(s=>s!=='.')
 if(parts.some(s=>!s||s==='..'))fail('请使用模型文件夹内的相对路径')
 return parts.join('/')
}
const meta=async f=>{
 if(!f||f.blob.size>2*1024*1024)fail('模型配置缺失或过大')
 try{return JSON.parse((await f.blob.text()).replace(/^\uFEFF/,''))}catch{fail('无法读取模型配置')}
}
async function picture(blob){
 const a=new Uint8Array(await blob.slice(0,12).arrayBuffer())
 if(!(a[0]===137&&a[1]===80||a[0]===255&&a[1]===216||a[0]===82&&a[8]===87))fail('请使用 PNG、JPEG 或 WebP 图片')
 let b
 try{b=await createImageBitmap(blob)}catch{fail('无法解码图片，请检查文件')}
 if(Math.max(b.width,b.height)>4096||b.width*b.height>16777216){b.close();fail('单边最多 4096 像素')}
 return b
}
export async function readAsset(files,kind){
 const source=new Map(),keep=new Map()
 if(!files.length||files.length>2048)fail('请选择单个模型文件夹')
 for(const f of files){
   const path=norm(f.path)
   if(source.has(path))fail('素材中有重名文件')
   source.set(path,{path,blob:f.blob})
 }
 let total=0,pixels=0
 const add=path=>{
   const f=source.get(path)
   if(!f)fail('缺少文件 '+path)
   if(!keep.has(path)){
     total+=f.blob.size
     if(total>32*1024*1024||keep.size>=128)fail('单件素材上限为 32 MB、128 个文件')
     keep.set(path,f)
   }
   return f
 }
 if(kind==='image'){
   if(files.length!==1||!bitmap.test(files[0].path))fail('请选择一张 PNG、JPEG 或 WebP')
   add(norm(files[0].path))
 }else{
   const configs=[...source.keys()].filter(k=>/\.model3\.json$|(^|\/)rig_config\.json$/i.test(k))
   if(configs.length!==1)fail('请选择含一份 .model3.json 或 rig_config.json 的模型目录')
   const path=configs[0],base=path.slice(0,path.lastIndexOf('/')+1)
   const cfg=await meta(add(path))
   const include=(p,re)=>{
     if(typeof p!=='string'||!re.test(p))fail('模型配置引用了不支持的文件类型')
     return add(base+norm(p))
   }
   if(/\.model3\.json$/i.test(path)){
     kind='cubism'
     const refs=cfg?.FileReferences
     if(!refs||!Array.isArray(refs.Textures)||!refs.Textures.length)fail('模型缺少纹理清单')
     const moc=include(refs.Moc,/\.moc3$/i)
     if(await moc.blob.slice(0,4).text()!=='MOC3')fail('无效的 moc3 模型')
     for(const t of refs.Textures)include(t,bitmap)
     const mapping=base+'npc.walk.json'
     if(source.has(mapping))walkMap(await meta(add(mapping)))
     for(const key of ['Physics','DisplayInfo','Pose','UserData'])if(refs[key])include(refs[key],/\.json$/i)
     for(const group of [refs.Expressions||[],...Object.values(refs.Motions||{})]){
       if(!Array.isArray(group))fail('动作列表无效')
       for(const a of group)include(a.File,/\.json$/i)
     }
   }else{
     kind='rig'
     if(cfg?.rigVersion!==2||!Array.isArray(cfg.v2Layers)||!cfg.v2Layers.length||cfg.v2Layers.length>64||
       ![cfg.width,cfg.height].every(n=>Number.isInteger(n)&&n>0&&n<=4096))fail('支持带 v2Layers 的星幕 v2 分层立绘')
     for(const l of cfg.v2Layers){
       if(typeof l?.group!=='string')fail('分层分组无效')
       include(l.file,bitmap)
     }
   }
 }
 for(const {path,blob} of keep.values())if(bitmap.test(path)){
   const b=await picture(blob)
   pixels+=b.width*b.height;b.close()
   if(pixels>3*4096*4096)fail('纹理总像素过大，请使用较低分辨率')
 }
 return {kind,files:[...keep.values()]}
}
export async function castAsset(key){
 if(key==='arch')return example()
 if(!Object.hasOwn(hosts,key))fail('没有这个店主模型')
 const catalog=await (await fetch('./guests/models.json')).json()
 const names=Object.keys(catalog[key].files)
 return readAsset(await Promise.all(names.map(async path=>{
   const r=await fetch('./guests/'+key+'/'+norm(path))
   if(!r.ok)fail('店主文件缺失，请检查本地素材')
   return {path,blob:await r.blob()}
 })),'model')
}
export async function example(){
 const names=['arch chan model0.model3.json','Arch Chan Model0.moc3','Arch Chan Model0.2048/texture_00.png',
  'Arch Chan Model0.physics3.json','Arch Chan Model0.cdi3.json','Mouse.exp3.json']
 return readAsset(await Promise.all(names.map(async path=>{
   const r=await fetch('./arch/'+path)
   if(!r.ok)fail('本地示例不完整')
   return {path,blob:await r.blob()}
 })))
}
// v2 stand layers share a full-size canvas. Apply independent idle transforms
// around the neck, eyelids and hair roots. No substitution for Cubism meshes.
async function layers(files){
 const cfg=await meta(files[0]),base=files[0].path.slice(0,files[0].path.lastIndexOf('/')+1)
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 const w=cfg.width,h=cfg.height,s=Math.min(1,1024/Math.max(w,h))
 canvas.width=Math.round(w*s);canvas.height=Math.round(h*s)
 const parts=[]
 for(const l of cfg.v2Layers)parts.push({...l,img:await picture(files.find(f=>f.path===base+norm(l.file)).blob)})
 let skin
 return {canvas,bind(rest){skin=layerStride(cfg,parts,rest);return skin.profile},
   dispose(){for(const p of parts)p.img.close()},draw(t,face=expression(t),walk){
   ctx.setTransform(s,0,0,s,0,0);ctx.clearRect(0,0,w,h)
   const blink=Math.max(.05,Math.min(face.left,face.right))
   for(const part of parts){
     const {group,img}=part
     if(walk&&skin?.profile.legs&&part.leg){skin.drawLeg(ctx,part,walk);continue}
     if(group==='mouth_open'&&face.mouth<.28||group==='mouth_closed'&&face.mouth>=.28)continue
     ctx.save()
     if(walk)skin?.transform(ctx,part,walk)
     if(!['leg','skirt'].includes(group)){
       ctx.translate(face.bodyX*.53,1.8*Math.sin(t*2)-face.bodyY*.97)
       if(!['arm','body_stand','staff','neck'].includes(group)){
         ctx.translate(w/2,h*.27);ctx.rotate(face.z*.009);ctx.translate(-w/2,-h*.27)
       }
     }
     if(group.startsWith('eye_')){
       const y=Number(cfg.pivots?.blinkLineY)||h*.18
       ctx.translate(0,y);ctx.scale(1,blink);ctx.translate(0,-y)
     }
     if(group==='blush')ctx.globalAlpha=.22+face.blush*.77
     ctx.drawImage(img,0,0,w,h);ctx.restore()
   }
 }}
}
// Bounds include a little clear padding. Calibrate each sole separately
// from its visible edge so that even asymmetric shoes meet the walking plane.
function soles(src,[l,t,r,b],stance){
 const h=(b-t)*src.height,mid=(l+r)*src.width/2,bottom=b*src.height
 const strip=document.createElement('canvas')
 strip.width=src.width;strip.height=Math.ceil(h*.03)
 const ctx=strip.getContext('2d'),top=Math.round(bottom)-strip.height
 ctx.drawImage(src,0,-top)
 const data=ctx.getImageData(0,0,strip.width,strip.height).data
 const gap=mid+h*(stance[0]+stance[1])/2
 return stance.map((dx,k)=>{
   const start=Math.max(0,Math.round(mid+h*(dx-.041)),k?0:Math.ceil(gap))
   const end=Math.min(strip.width,Math.round(mid+h*(dx+.041)),k?Math.floor(gap):strip.width)
   for(let y=strip.height-1;y>=0;y--)for(let x=start;x<end;x++){
     if(data[(y*strip.width+x)*4+3]>100)return (bottom-top-y-1)/h
   }
   return 0
 })
}
// One shared WebGL2 surface. Each actor owns its view, textures and clock.
// Its frame is copied to the scene texture before rendering the next actor.
let surface
export function figureSheet(){
 if(surface)return surface
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 if(!canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true}))fail('设备无法创建模型画布')
 return surface=canvas
}
export function actors(){
 return async asset=>{
   if(asset.kind==='image'){
     const b=await picture(asset.files[0].blob)
     return {canvas:b,dispose:()=>b.close()}
   }
   if(asset.kind==='rig')return layers(asset.files)
   const {MochiView}=await import('./vendor/mochi2d.js')
   const canvas=figureSheet()
   // Measure the height at rest, but leave room on the texture for high gestures.
   const cfg=await meta(asset.files.find(f=>/\.model3\.json$/i.test(f.path)))
   const adjacent=asset.files.find(f=>/(^|\/)npc\.walk\.json$/.test(f.path))
   const mapping=adjacent?walkMap(await meta(adjacent)):null
   const high=Object.keys(cfg.FileReferences.Motions||{}).some(k=>/^(wave|cheer|welcome)$/i.test(k))
   const fit=high?.72:.82
   const view=new MochiView(canvas,{autoStart:false,autoResize:false,textureBudget:32,fit,look:'off'})
   const input={files:new Map(asset.files.map(f=>[f.path,f.blob]))}
   let model,last=null
   try{model=await view.load(input)}
   catch{view.dispose();fail('Live2D 模型加载失败，请检查 .moc3 文件、纹理和配置')}
   const params={
     AngleX:'x',AngleY:'y',AngleZ:'z',EyeLOpen:'left',EyeROpen:'right',
     EyeLSmile:'smile',EyeRSmile:'smile',BrowLY:'brow',BrowRY:'brow',EyeBallX:'gaze',
     BodyAngleX:'bodyX',BodyAngleY:'bodyY',BodyAngleZ:'bodyZ',
     MouthForm:'smile',MouthOpenY:'mouth',Cheek:'blush',Breath:'breath'
   }
   const driven=Object.entries(params).map(([id,key])=>['Param'+id,key])
      .filter(([id])=>model.parameters.some(p=>p.id===id))
   for(const [id] of driven)model.setIdleWeight(id,0)
   let native
   try{native=bindParameters(model,mapping)}
   catch(e){view.dispose();throw e}
   let skin,frame,posed=false
   const {live,runtime}=model
   const framing=()=>live.framing(canvas.width,canvas.height)
   return {canvas,dispose(){view.dispose()},bind([l,t,r,b]){
     if(live?.renderer?.update&&runtime?.model?.meshes&&runtime.instance?.drawableVertices){
       const {k}=framing()
       const [center,base]=live.toModel(canvas.width*(l+r)/2,canvas.height*b,canvas.width,canvas.height)
       frame={height:canvas.height*(b-t)/k,base,center}
       skin=bindMesh(runtime.model.meshes,runtime.instance,frame,native,mapping)
       if(skin.legs)skin.align(soles(canvas,[l,t,r,b],skin.stance))
     }
     return {legs:skin?.legs?(skin.partial?'lower':'mesh'):native.legs?'native':null,
       arms:native.arms?'native':skin?.arms?'mesh':null,stance:skin?.stance}
   },settlePortrait(){
     // Do this once, before freezing a joint portrait. The previous scripted
     // wave must release the sleeve to the posed arm. Idle motion and the
     // next dialogue continue to use the normal drawing path.
     model.stopMotions()
   },motion(type){
     // Imported folders may include sound references. Only play the local
     // movement. The scene owns audio and still drives the face if a cue fails.
     const options={hello:['HeadTilt','Greeting'],gift:['Shy','Nod','Bow'],return:['Wave','Cheer','Welcome']}
     const groups=model.motionGroups.filter(m=>m.count)
     const group=options[type]?.map(k=>groups.find(m=>m.name.toLowerCase()===k.toLowerCase())).find(Boolean)
     // Priority 3 lets the latest click fade out a gesture already in progress.
     if(group)model.startMotion(group.name,0,{sound:false,priority:3,fadeIn:.16,fadeOut:.22}).catch(()=>{})
   },draw(t,face=expression(t),walk){
     for(const [id,key] of driven)model.setParameter(id,face[key])
     native.apply(walk,skin)
     const dt=last===null?.04:Math.min(.08,Math.max(.001,t-last))
     last=t
     if(posed||walk&&(skin?.legs||skin?.arms&&!native.arms)){
       // Run the animator, expressions and physics once, then send the
       // articulated vertex view to the same renderer and mask pipeline.
       view.advance(dt,{draw:false})
       const camera=framing()
       if(walk&&skin.legs){
         camera.centerX-=walk.weight*.012*frame.height
         camera.centerY-=walk.rise*frame.height
       }
       live.renderer.update(walk?skin.pose(walk):runtime.instance)
       live.renderer.draw({framing:camera,target:null,tints:runtime.activeTints})
       posed=!!walk
       return true
     }
     view.advance(dt)
     // A static model may skip a frame. Keep its prior texture in that case.
     return !view.stage?.idle
   }}
 }
}
