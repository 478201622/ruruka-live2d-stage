// Timings match the existing events in festival.js. Use the selected
// photograph, never elapsed real time. Every instant can be revisited.
export const series='moon.postcards.v1'
export const scenes=[
 {id:'glow',title:'第一盏灯',wish:'等灯飞过我的头顶，帮我拍张照吧。',go:'走到灯边',object:'心愿灯',
   span:[.68,4.68],start:'点灯',end:'升空',caption:'看，灯比我飞得高了。'},
 {id:'gate',title:'月下留影',wish:'等我画完一轮圆月，再按快门。',go:'走到红鸟居下',object:'海上鸟居',
   span:[.38,2.38],start:'起笔',end:'合圆',caption:'把这一轮月亮也带回家。'},
 {id:'fireworks',pattern:4,burst:2,title:'樱色花火',wish:'想和粉色的那朵花火合张影。',go:'去舞殿看花火',object:'海上舞殿',
   span:[1.24,6.74],start:'第一朵',end:'最后一朵',caption:'像春天的樱花开在了夜空里。'}
]
export const returnScenes=[
 {...scenes[0],span:[.42,1.72],title:'初升',wish:'只拍一盏刚刚升起来的灯，好吗？',caption:'第一盏，许个愿吧。'},
 {...scenes[1],title:'半轮月',wish:'画到半圈的时候，给我拍一张吧。',caption:'留半个月亮，等你下次来。'},
 {...scenes[2],pattern:0,burst:4,title:'蓝色花火',wish:'帮我拍下头顶那朵蓝色的花火吧。',caption:'一抬头，好像摸到了星星。'}
].map(scene=>({...scene,again:true}))

export function moment(scene,value){
 const u=Number.isFinite(value)?Math.max(0,Math.min(100,value))/100:0
 const [start,end]=scene.span,age=start+(end-start)*u
 let ready,hint
 if(scene.id==='glow'){
   // Release every 0.46s. The first lantern rises from the actor's hand.
   const height=1.16+.56*(age-.21)+.056*Math.sin(age*.9)
   ready=scene.again?age>=.53&&age<.72:height>=2.1
   hint=scene.again?(ready?'第一盏灯刚亮':age<.53?'第一盏还没亮':'灯多了，再往前找找'):
     ready?'灯飞过头顶了':'灯还不够高，向右拖一拖'
 }else if(scene.id==='gate'){
   const fraction=(age-.3)/1.27
   ready=scene.again?Math.abs(fraction-.5)<=.085:fraction>=1
   hint=scene.again?(ready?'正好半圈':fraction<.5?'还没画到一半':'超过半圈了，往回看一点'):
     ready?'月亮合圆了':'月亮还缺一段，等它画完吧'
 }else{
   // Use the existing palette variations so the requested bloom clears the pillars.
   // Ignore both the rising rocket and its fading embers.
   const t=age-(1.05+scene.burst*1.134)
   ready=t>=.12&&t<=1.12
   hint=ready?'拍到了':t<.12?'那朵还没开，再往后找找':'那朵已经散了，往回看一点'
 }
 return {age,ready,hint}
}

// Only confirmed photos count. Deleting a photo in the shared album leaves
// a gap to retake, without deleting later shots or creating another save.
export function booklet(items){
 const all=items.filter(p=>p?.series===series&&p.photo&&p.thumb&&scenes.some(s=>s.id===p.spot))
 const current=all.reduce((a,b)=>a&&a.at>=b.at?a:b,null)
 const pages=[]
 for(const scene of scenes){
   let latest
   for(const item of all){
     if(item.roll!==current.roll||item.spot!==scene.id)continue
     if(!latest||item.at>latest.at)latest=item
   }
   if(!latest)break
   pages.push(latest)
 }
 return pages
}
