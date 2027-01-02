// Reputation is a lifetime record. Renovation spends coins only.
export const renovations=[
 ['暖灯初开',0,0,'首次开席，水鱼从 4 尾扩至 6 尾。'],
 ['底层大水缸',180,20,'水鱼从 6 尾扩至 12 尾，每住进一尾，缸沿就点亮一颗星。'],
 ['悬空星鱼水球',380,60,'小星盏浮成水球，能住 4 尾天鱼。'],
 ['临水露台',620,120,'两席临水座，每晚可多招待 2 位旅人。'],
 ['夜樱新灯串',900,200,'花灯街和太鼓桥，往后每晚都亮起粉金星灯。'],
 ['屋顶观星茶台',1350,320,'直达自家屋顶，坐下喝茶，把星漂抛向夜空。']
].map(([name,cost,rep,detail],i)=>({level:i+1,name,cost,rep,detail}))
export const upgradeCost=level=>renovations[level]||null
// Preserve the order of the display catalog, also used by issued receipts.
const keepsake=([id,name,goal,line])=>({id,name,goal,line})
export const alleyOrnaments=[
 ['wink_lantern','眨眼小灯笼','点亮八之灯','那盏灯刚冲我眨眼了。它也想点一杯吗？'],
 ['lion_dango','吃团子石狮','收录 12 种异变','石狮子那一串，怎么吃了一晚也没少？'],
 ['double_moon','粉色迷你双月灯','收录全部 24 种异变','大小两轮月亮，正好一人一轮。']
].map(keepsake)
export const ornaments=[...alleyOrnaments,...[
 ['paired_carp','水天双鲤','各钓获一种水鱼和天鱼','蓝色这尾的鳞片里，居然有两颗星星。它是从天上来的吗？'],
 ['star_bell','流星风铃','茶寮升到 Lv.3','听，风铃轻轻响的时候，水球里的星星也亮了。']
].map(keepsake)]
export function earned(w){
 const a=w.alley,fish=w.pond?.angling?.fish
 const tests=[a?.clears,a?.seen.length>=12,a?.seen.length>=24,
   fish?.some(q=>q.realm==='water')&&fish.some(q=>q.realm==='sky'),w.teahouse?.level>=3]
 return ornaments.filter((q,i)=>tests[i]).map(q=>q.id)
}
