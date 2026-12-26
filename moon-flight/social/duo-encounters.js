// The action is a successful interaction, never a camera position or a menu open.
const story=(action,title,hint,first,last,ready=()=>true)=>({action,title,hint,lines:[first,last],ready})
export const encounters={
 anna:story('chime','风车三铃和鸣','桥上的风铃要是响三声，我的风车会不会也唱起来？',
   '听！风车也跟着桥上的铃声哼起来了。','这样，它就不会停下来了吧？'),
 ds:story('river','发光小鲸灯','要不要去川床放一盏灯，试试河水能把小鲸的名字带多远？',
   '你看，它追上我们放的河灯了！','顺着水流漂过去，别撞到桥墩哦。',e=>e.light==='night'),
 pixie:story('lift','双色夜樱旋风','等落樱夜市开了，摇一摇霞樱汀的树枝。我们跟着花瓣一起起飞！',
   '接住这片！今年春天的风吹得格外软。','再飞高一点，下面的屋顶像开了花。',e=>e.season==='sakura'),
 megan_fox:story('wish','影子捉迷藏','太阳雨里的花灯街，系愿笺时记得回头看。',
   '嘘，刚才我的影子是不是比我先回头了？','抓到了，原来是你的影子在偷看灯笼。',e=>e.weather==='fox_rain'),
 moongirl:story('gate','连星成图','晴夜或极光下，在鸟居下描一道弧。它刚好能托住七颗星。',
   '把最亮那颗挪半寸，正好落在鸟居上。','今晚的星图，允许你一起署名。',e=>['clear','aurora'].includes(e.weather)),
 'hiakari-inori':story('cup','茶烟映月','风月间北门开着的时候，来茶席陪我喝一杯吧。',
   '杯子先替我们把月亮留下了。','慢点喝，今晚还有很长的街可以走。'),
 star_lan:story('fireworks','双人花火节拍','等到晴夜，我们去舞殿试试刚才的拍子。数到三就一起拍手。',
   '一、二，看那边！刚刚好跟上我们的拍子。','下一朵也留给今晚吧。',e=>e.weather==='clear'),
 'kirishima-mio':story('salute','潮声敬礼','晚霞里到渡船夜市的码头向海面挥手，灯塔会回答你。',
   '刚刚好，像出港前一分钟的码头。','站稳了，潮声正在向我们打招呼。',e=>e.light==='dusk')
}
const welcome=story('custom','星光同行礼遇','一起走到喜欢的地方吧。',
 '谢谢你把我带进今晚的月读星轨。','这一张，算我们的专属纪念。')
export function encounterAt(id,action,env){
 if(id==null)return ['glow','gate','fireworks','parasol','wish','chime','sakura','river'].includes(action)?welcome:null
 const entry=Object.hasOwn(encounters,id)&&encounters[id]
 if(!entry||entry.action!==action||!entry.ready(env))return null
 if(id==='ds'&&['叫它小满月','叫它棉花糖'].includes(env.answer)){
   return {...entry,lines:['「'+env.answer.slice(2)+'」！你听，它认得你给它取的名字呢。',entry.lines[1]]}
 }
 return entry
}
