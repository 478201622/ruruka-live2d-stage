import {expressions,samples,stances} from './postures.js'
import {liveGestures as responses} from '../gestures.js'

const names={mint_cone:'チョコミントアイス',sparkler_stick:'線香花火',paper_umbrella:'和傘・星紋',festival_fan:'折扇'}
const once=['peace','cheek','wave','clap']
export function poseButtons(air=false){
 const attr=air?'data-air':'data-night'
 const btn=(kind,id,title,hint=title)=>`<button type="button" ${attr}="${kind}/${id}" title="${hint}">${title}</button>`
 const group=(title,hint,body)=>`<div class="poseTitle"><strong>${title}</strong><small>${hint}</small></div><div class="poseChoice">${body}</div>`
 const poses=Object.entries(stances).filter(([id])=>id==='stand'||(id==='hover_sit')===air)
 const actions=air?responses.filter(([id])=>once.includes(id)):responses
 return group('持续姿态',air?'移动或升降恢复飞行':'移动或空格起身',
   poses.map(([id,v])=>btn('stance',id,air&&id==='stand'?'自由悬停':v.label,id==='sit_ledge'?'面向屋檐、水边或桥栏，在边缘坐下':v.name)).join(''))+
   group('表情','再次点选恢复自然',Object.entries(expressions).map(([id,n])=>btn('faceMood',id,n)).join(''))+
   group('单次手势','保留当前姿态',actions.map(([id,n,,,note])=>btn('gesture',id,n,note)).join(''))+
   group('道具试摆','仅展示 · 不计入背包',Object.entries(samples).map(([id,n])=>btn('preview',id,n,names[id]+' · 再点一次收起')).join(''))+
   `<div class="poseFoot">${btn('stance','clear','恢复自然')}${air?'':`<button type="button" data-night="skyDraw">手绘烟花 · X</button>`}</div>`
}

export function syncPoses(root,motion){
 const selected={stance:motion.id,faceMood:motion.face,preview:motion.preview}
 for(const b of root.querySelectorAll('button')){
   const [key,id]=(b.dataset.night||b.dataset.air||'').split('/')
   if(key==='stance'&&id!=='clear'&&id!=='stand')b.disabled=!!motion.roof?.standOnly
   if(Object.hasOwn(selected,key)&&id!=='clear')b.setAttribute('aria-pressed',String(selected[key]===id))
 }
}

// Only the current performance changes. A new preview does not toggle
// wardrobe state or unlock a prize. Close the tray separately from reset.
export function choosePose(track,kind,id,sky){
 if(kind==='stance'&&id==='clear'){
   track.release()
   return '已恢复自然姿态'
 }
 if(sky.seating?.active)return '先按 E 离开固定坐席，再选择姿态'
 if(sky.rod?.active||sky.snacking)return '等手中的动作完成，再切换姿态'
 if(sky.water?.active)sky.water.stow()
 if(kind==='stance'){
   const changed=id==='hover_sit'&&track.air?track.actor.rest():track.set(id)
   if(changed)return track.pendingSeat?'落稳后在檐边坐下':track.name
   if(id==='sit_ledge')return '请靠近屋檐或桥栏，面向边缘后再坐下'
   return '着陆或起飞后再切换姿态'
 }
 if(kind==='gesture'){
   if(track.gesture(id))return responses.find(v=>v[0]===id)[1]
   return ''
 }
 if(kind==='preview'){
   if(track.overlay('preview',id))return track.preview?'道具试摆 · '+names[id]:'已结束试摆'
 }else if(track.overlay('face',id))return expressions[track.face]||'自然表情'
 return ''
}
