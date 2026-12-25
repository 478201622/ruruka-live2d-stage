import {setpieceRewards,goldCrane} from '../play/chase-book.js'

// One record supplies the friend's invitation, route card, three voice cues
// and the return note. Only known ids can be used as asset names or actions.
export const invitations=[
 {id:'hat',npc:'arch',friend:'Arch-chan',name:'风卷蓝帽',place:'花灯街牌楼',
  plan:'翻越三段瓦檐，穿两道光环截住蓝帽',verb:'跟上蓝帽',reward:'小吃券 ×1',after:'屋脊竞速计时',
  ask:'哇啊，我的帽子！刚才还挂在手上，一转眼就飞到牌楼上了！',
  answer:'接住了！你从屋顶跳下来时，简直像电影主角！一起去吃りんご飴吧。'},
 {id:'crane',npc:'tml',friend:'TML',name:'偷吃鲷鱼烧的纸鹤',place:'霞樱汀 → 太鼓桥',
  plan:'贴水钻桥洞，追上叼走鲷鱼烧的纸鹤',verb:'起身追纸鹤',reward:'纸鹤抓拍重演',after:'28 秒内可获金章',
  ask:'诶，等等！那只白纸鹤叼着半条夜桜たい焼き飞过河面啦！',
  answer:'太好了，连糖边都没碎！分你一小块，剩下的就赏给这只馋嘴的小家伙吧。'},
 {id:'owl',npc:'kirishima-mio',friend:'雾岛澪',name:'潮起登门',place:'海上鸟居',
  plan:'攀白绳登顶，用白杖点灯、黑杖散雾',verb:'去点灯',reward:'鸟居顶观海席',after:'守门枭的行礼',
  ask:'今晚潮汐有点急，鸟居顶梁那盏导航星灯还没亮。看，侧面绑着白绳，能攀上去！',
  answer:'干得漂亮！瞧，它在向你行礼。从那里看满月，是不是像伸手就能摸到一样？'},
 {id:'koi',npc:'star_lan',friend:'Star Lan',name:'跃上锦鲤花车',place:'海上舞殿',
  plan:'跳上移动花车，空中夺回烟花引信',verb:'去追灯笼精',reward:'点播汽水蓝烟花',after:'星糖汽水蓝开场',
  ask:'糟啦！汽水蓝烟花的引信被三只暗影灯笼精偷走，躲到正在游行的花车顶上啦！',
  answer:'哇，比排练时亮一百倍！你从花车上跳起来那一下，简直是夜祭最闪亮的主角！'},
 {id:'whale',npc:'ds',friend:'大肥鱼',name:'桥洞潜航',place:'太鼓桥 → 灯籠流し桟橋',
  plan:'下到桥墩驱雾，领小鲸穿过五道莲花门',verb:'去找海盐',reward:'海塩クリーム団子券 ×1',after:'鲸群爱心灯阵',
  ask:'「海盐」游得太慢，被雾泡困在桥洞里了！桥下水路窄，能带它回到大家身边吗？',
  answer:'「海盐」和「奶霜」终于并排游起来啦！大家还绕成了一颗心，快把这一刻拍下来！'},
 {id:'tea',npc:'hiakari-inori',friend:'绯灯祈',name:'满月屋顶茶会',place:'茶寮・風月間',
  plan:'借樱枝翻上屋顶，点亮三塔，再回来喝茶',verb:'赴屋顶茶会',reward:'屋顶双人赏月席',after:'月下品茶',
  ask:'今夜的月亮难得这么圆。北门的木格窗连着那根粗樱枝，敢不敢上屋顶陪我喝杯茶？',
  answer:'辛苦了，我的小侦探。以后不管跑多远，只要抬头看见屋顶那盏灯，就回来歇一会儿吧。'}
].map((q,i)=>Object.freeze({...q,index:i+1,coins:setpieceRewards[q.id].coins}))
export const invitation=id=>invitations.find(a=>a.id===id)
export const forFriend=npc=>invitations.find(a=>a.npc===npc)
export const voiceOf=(a,part)=>'nightAct'+String((a.index-1)*3+part).padStart(2,'0')
export const timeText=ms=>((ms||0)/1000).toFixed(2)+' 秒'
export function bestText(a,m){
 if(!m)return '初次赴约'
 return (a.id==='crane'&&goldCrane(m.best)?'金章 · ':'最佳 ')+timeText(m.best)
}
export function middleCue(run){
 switch(run.id){
 case 'hat':return run.step===run.climb.length
 case 'crane':return run.bridge||run.nextRing>=2
 case 'owl':return run.phase==='fog'
 case 'koi':return run.hits.length>=1
 case 'whale':return run.phase==='escort'
 case 'tea':return run.phase==='return'||run.phase==='sit'
 }
 return false
}
export function scenePhase(run,mode){
 if(mode==='intro'||mode==='done')return mode
 switch(run.phase){
 case 'launch':return run.id==='koi'?'ride':'takeoff'
 case 'board':return 'ride'
 case 'lamp':case 'fog':case 'shadows':case 'fuse':case 'stars':return 'target'
 case 'sit':return 'return'
 default:return run.phase
 }
}
export const hasRoute=run=>!!run?.air&&['chase','escort','stars','return'].includes(run.phase)
export const showpiece=id=>({owl:'守门枭行礼',crane:'纸鹤抓拍',whale:'鲸群灯阵',koi:'星糖汽水蓝开场',tea:'月下同席'})[id]
export const seatLabel=id=>id==='owl'?'13　鸟居顶观海':'14　屋顶双人茶会'
export const subjects={owl:'gate_owl',crane:'sakura_tea_thief',whale:'river_heart_whales'}
export function friendButton(npc,prior){
 const a=forFriend(npc)
 return a?'<button type="button" class="smallBtn" data-fu="adventure/'+a.id+'">'+(prior?'再赴约':'一起冒险')+' · '+a.name+'</button>':''
}
