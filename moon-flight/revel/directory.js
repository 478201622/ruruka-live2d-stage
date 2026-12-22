// Plain-text local search. Names, places and a small vocabulary of
// visible props work even when the visitor doesn't know the programme.
const tags={
  drum:'鼓手 狐狸 鼓点',fan:'扇子 舞蹈 扇舞 樱花',flute:'吹笛子 竹笛 鲤鱼',umbrella:'伞舞 抛球',
  koto:'琴 古筝 琴弦 弹奏',poi:'火轮 火舞',whale:'鲸鱼 巨鲸 水幕 光鲸 鲸跃',screen:'歌姬 演唱会 唱歌 动态立绘',
  bells:'铃铛 风铃 乐器 钟声',orrery:'天文 星空 星球 轨道',lion:'舞狮 小狮子 抛球',boats:'莲花 河灯 许愿',
  hanabi:'烟花 烟火 焰火 花火 礼花',dragon:'舞龙 灯龙 龙珠 巨龙 金龙',fountain:'音乐喷泉 水舞 水琴 水柱 乐器',
  caravan:'鱼灯 鲤鱼 锦鲤 天灯 放飞 巡游 巡城 屋顶 灯会',skywrite:'画画 写字 手绘 画图 灯光秀 星空灯阵 无人机',warbler:'机关鸟 鸟钟 鸣唱 发条',shadow:'皮影戏 影偶 木偶',
  carousel:'木马 旋转木马 走马灯 天马 发条 马灯',skywheel:'烟花 焰火 机关烟火 手摇花火台 升空 灯火',glade:'萤光庭 萤火虫 萤火 蝴蝶 手势 光蝶',
  steps:'地琴 钢琴 音阶 地灯 彩虹 琴键 乐器',flower:'花灯 蝴蝶 蝶舞 花园',cat:'猫咪 招财猫',rabbit:'兔子 月兔',
  bubble:'泡泡',magic:'魔术 帽子 戏法',pinwheel:'风车',wagasa:'和伞 纸伞',candy:'糖果',kite:'风筝',
  starfall:'极光 流星雨',fish:'锦鲤 金鱼',lantern:'放灯 祈愿',crane:'纸鹤',music:'音乐盒 八音盒',stars:'银河 星图',snow:'飘雪 雪景',fanlight:'折扇'
}
export const category=s=>!s.kind?'stage':s.actor||s.stall||s.atelier||s.kind==='carousel'?'fair':s.animal?'pet':'sight'
const norm=x=>x.normalize('NFKC').trim().toLowerCase()
export function matching(places,search='',section='all'){
  const parts=norm(search).split(/\s+/u).filter(Boolean)
  const hits=places.filter(s=>{
    if(section!=='all'&&category(s)!==section)return false
    if(!parts.length)return true
    const text=norm([s.name,s.place,s.act,s.id,s.verb,tags[s.kind||s.id]].join(' '))
    return parts.every(t=>text.includes(t))
  })
  // When a search covers both a headliner and local versions, keep the
  // headliner easy to start. Preserve distance order within both groups.
  if(parts.length&&section==='all')hits.sort((a,b)=>Number(!!a.kind)-Number(!!b.kind))
  return hits
}
