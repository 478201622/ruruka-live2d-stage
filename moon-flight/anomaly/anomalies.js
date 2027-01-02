// Journal order is persistent. y is measured from the first threshold, in metres.
export const anomalies=Object.freeze([
  ['an_wink_lantern','眨眼纸灯笼','灯火',8.6,'left','从巷口往里数，左边第三盏纸灯笼眯起眼睛，对你眨了眨。'],
  ['an_umbrella_no_ref','倒影忘带伞','倒影',15,'left','左边的姑娘撑着红和伞，脚下水里的她却两手空空。'],
  ['an_reverse_pinwheel','倒转纸风车','道具',18,'right','右边的大风车逆时针飞转，旁边两只小风车还在顺时针转。'],
  ['an_head_turn_mask','偷看狐面具','视线',20.5,'left','面具摊的白狐狸一直看着你，走过它身旁时还会转头。'],
  ['an_lion_dango','贪吃石狮子','雕塑',23.5,'right','右边石狮子偷偷叼住了一串粉、白、绿三色团子。'],
  ['an_pink_double_moon','粉色双满月','天象',26,'sky','沿街往前抬头看，白月亮变成了一大一小两轮粉月亮。'],
  ['an_big_cat','三倍大胖猫','生物',26.8,'left','左边打盹的橘猫长成了大毛团，耳朵比旁边的石灯笼还高。'],
  ['an_float_fish','过街小金鱼','生物',29.6,'street','几尾金鱼亮着小肚皮，排成一队从眼前游过街。'],
  ['an_mirror_sign','写反的招牌','文字',10.6,'right','右边木牌上的「花灯街」三个字全都左右写反了。'],
  ['an_tall_passer','飘浮纸伞群','空间',34.5,'right','右侧挂着的花伞一起离开屋檐，浮在半空中轻轻晃。'],
  ['an_all_lantern_blue','幽蓝祭典灯','色彩',8.6,'street','沿街两排橙红色的纸灯笼全都变成了冰蓝色。'],
  ['an_walk_backwards','倒走的路人','动作',34,'left','左边走动的旅人朝着一边迈步，身子却往另一边退。'],
  ['an_extra_fox','第 N+1 只狐灯','数量',41,'left','左边那排狐灯柱平时只有四盏，今晚却能数出五盏。'],
  ['an_sakura_up','倒飞樱花雨','粒子',24,'street','粉色的花瓣离开石板路，一路往屋檐上飘。'],
  ['an_wrong_shadow','反方向的影子','光影',48,'street','看看大家的脚边，影子全从街尾那一侧转到了巷口这边。'],
  ['an_drum_beat','敲错拍的风铃','声音',43,'right','太鼓上方的风铃长出了猫耳朵，铃声倒着响，还夹着一声猫叫。'],
  ['an_torii_tiny','迷你鸟居','比例',60,'ahead','巷尾的红鸟居缩水了，横梁只到腰间。'],
  ['an_smiling_crowd','齐刷刷挥手','动作',48,'street','街道两旁聊天的旅人全都转过身来，举起手向你打招呼。'],
  ['an_lantern_queue','排队逛街灯','趣味',52,'street','三只小纸灯笼落到石板路上，一摇一摆地排队逛街。'],
  ['an_gold_puddle','金色星星水洼','地面',35,'street','街心的水洼变成了金色的小星河，水面上有星星一闪一闪。'],
  ['an_long_cat_tail','挥舞的云尾巴','天象',60,'sky','鸟居后面伸出一条蓬松的大狐尾巴，在天上慢慢摇。'],
  ['an_no_bgm','突然安静','声音',12,'street','远处的乐声和人声都停了，只剩木屐声，石板上泛起一串脚印。'],
  ['an_tea_steam_heart','爱心茶烟','细节',6,'right','巷口右边的茶摊上，一颗颗爱心从茶碗里冒了出来。'],
  ['an_ruruka_twin','镜中另一个你','彩蛋',56,'right','街尾右边多了一个戴紫狐面具的你，学着你的样子转身挥手。']
].map(([id,name,category,y,side,hint])=>Object.freeze({id,name,category,y,side,hint})))

const ids=anomalies.map(a=>a.id)
export function shuffle(last,random=Math.random){
  const deck=ids.slice()
  for(let i=deck.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  if(deck[0]===last){
    const j=1+Math.floor(random()*(deck.length-1))
    ;[deck[0],deck[j]]=[deck[j],deck[0]]
  }
  return deck
}

// Nested previews may be dismissed in either order, even with identical IDs.
// Keep ownership outside the save data. Rendering only needs the current id.
const active=new WeakMap()
export function apply(state,id){
  if(id!==null&&!ids.includes(id))throw new RangeError('未知的异变编号')
  const previous=active.get(state)
  const entry={id,prior:state.id??null,parent:previous?.id===state.id?previous:null}
  active.set(state,entry)
  state.id=id
  return ()=>{
    if(entry.closed)return
    entry.closed=true
    if(active.get(state)!==entry)return
    active.delete(state)
    if(state.id!==id)return
    let current=entry
    while(current.parent?.closed)current=current.parent
    state.id=current.prior
    if(current.parent)active.set(state,current.parent)
  }
}
