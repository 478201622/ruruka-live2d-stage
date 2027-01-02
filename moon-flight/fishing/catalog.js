// The guide, silhouettes, map and catch rules share stable species ids.
// 'petal' and 'lantern' are the two original world-save keys.
import {rooftops} from '../rooftops.js'

export const waters=['angling','bay','river','torii']
export const roofIds=rooftops.map(r=>r.id)
export const baits=Object.freeze({
 dango:{name:'团子饵',price:0,note:'不限次数，收竿不扣饵'},
 sakura:{name:'夜樱香饵',price:15,note:'更容易遇到稀有鱼与花瓣鱼'},
 stardust:{name:'星尘饵',price:40,note:'更容易遇到珍稀鱼和巨型鱼'},
 hyakki:{name:'百鬼夜行饵',price:null,note:'八番街赠礼 · 引来狐面或宵影'}
})
export const curios=[
 ['paper_crane_bottle','旧纸鹤漂流瓶','打开纸条'],
 ['dango_stick','湿漉漉的旧团子签','换 25 星币'],
 ['umbrella_pin','褪色和伞徽章','收在手记'],
 ['glass_bead','闪光小玻璃弹珠','点亮窗台']
].map(([id,name,action])=>({id,name,action}))

const rows=[
 ['w_sakura_gold','樱斑小金鱼','N',18,1,'萤鳞湾 · 花影',9,7,'樱花','fa8fa4','round'],
 ['w_calico','墨云琉金','N',22,1,'萤鳞湾或月读川床',13,9,'墨斑','96a9d8','round'],
 ['w_amber_dace','灯影小鲦','N',20,1,'海上鸟居南汀 · 灯下',10,8,'橙星','ffba68','slim'],
 ['w_glass_minnow','琉璃溪鱼','N',25,2,'霞樱汀 · 晴夜',11,7,'水珠','7cdce6','slim'],
 ['w_jade_loach','翠鳞溪鳅','R',42,3,'月读川床 · 狐狸嫁女',17,12,'翠斑','4fd6bc','eel'],
 ['w_lantern_carp','红提灯锦鲤','R',48,3,'萤鳞湾或霞樱汀 · 灯影',27,15,'金星','ff8649','koi','lantern'],
 ['w_mist_bream','朝雾银鲷','R',52,3,'鸟居南汀 · 蓝眼泪退潮',22,12,'银环','c5d7fa','round'],
 ['w_petal_koi','花瓣旋鲤','R',55,4,'霞樱汀 · 花瓣下',16,10,'雪花','f798ac','koi','petal'],
 ['w_rain_moon','雨幕星鳞鲤','SR',95,6,'四处水边 · 狐狸嫁女',31,13,'雨星','718cf7','koi'],
 ['w_snow_crystal','霜花玻璃鲫','SR',110,7,'触发初雪记后 · 川床或鸟居南汀',20,8,'霜花','a4f5ff','round'],
 ['w_aurora_ray','极光羽鳐','SSR',220,12,'鸟居南汀 · 极光之夜',38,16,'虹纹','9cf0d3','ray'],
 ['w_fox_koi','狐面神使锦鲤','SSR',260,14,'水边 · 百鬼夜行饵',37,12,'狐火','ff7866','koi'],
 ['s_paper_minnow','折纸小星鱼','N',24,2,'屋顶或低空 · 12–28 米',10,9,'纸星','ffe09d','paper'],
 ['s_spark_tetra','萤火灯鱼','N',26,2,'花灯街上空 · 灯海',12,8,'萤光','b6ec89','slim'],
 ['s_petal_guppy','樱吹雪孔雀','N',30,2,'霞樱汀上空 · 落樱夜市',13,7,'樱瓣','ffa2c2','fan'],
 ['s_cloud_puff','云朵河豚','N',32,3,'晴夜 · 28–45 米云层',16,6,'云团','e6e7ff','puff'],
 ['s_chime_jelly','风铃水母','R',58,4,'转动海风小车后 · 太鼓桥上空',18,11,'风铃','9bf7e7','jelly'],
 ['s_ribbon_eel','流光丝带鳗','R',64,4,'月夜见中门上空 · 或高空星流',38,19,'丝光','bfadff','eel'],
 ['s_lantern_moth','灯笼蝶鱼','R',68,5,'锦灯市望楼上空',18,8,'灯火','ff9369','fan'],
 ['s_rain_umbrella','伞影浮水母','R',72,5,'花灯街上空 · 狐狸嫁女',19,13,'雨点','bfabf7','jelly'],
 ['s_crescent_carp','弦月天灯鲤','SR',135,8,'風月間或海上鸟居屋顶 · 晴夜',29,14,'弦月','ffd475','koi'],
 ['s_maple_dragon','枫火羽龙鱼','SR',150,9,'屋顶或高空 · 满月秋灯会',35,19,'枫火','ff785a','fan'],
 ['s_glass_whale','玻璃星鲸（幼）','SSR',300,16,'极光之夜 · 飞至 40 米以上',52,21,'星云','76d9ff','whale'],
 ['s_ghost_lantern','宵影幽灯鱼','SSR',320,18,'锦灯市望楼屋顶 · 百鬼夜行饵',31,16,'幽焰','c6a1ff','fan']
]
export const catalog=Object.freeze(rows.map(([id,name,rank,coins,style,hint,min,range,mark,color,shape,kind=id],i)=>
 Object.freeze({id,kind,name,rank,coins,style,hint,min,range,mark,color:'#'+color,shape,no:i+1,
   realm:id.startsWith('s_')?'sky':'water'})))
export const species=Object.freeze(Object.fromEntries(catalog.map(c=>[c.kind,c])))
export const byId=Object.freeze(Object.fromEntries(catalog.map(c=>[c.id,c])))

// A roof aims at the cloud band, regardless of how far the eaves are above ground.
function targets({mode,site,z,weather,season,snow,wind,bait='dango'}){
 const roof=mode==='roof',wet=mode==='water',net=mode==='net'
 if(!Object.hasOwn(baits,bait)||net&&bait!=='dango')return []
 if(wet?!waters.includes(site):roof?!roofIds.includes(site):!net||!Number.isFinite(z)||z<12||z>56)return []
 if(bait==='hyakki')return wet?[12]:roof&&site==='market'?[24]:[]
 const rain=weather==='fox_rain',clear=weather==='clear',gate=site==='torii'
 if(wet){
   const base={angling:[8,6,clear&&4],bay:[1,2,6],river:[2,rain&&5],torii:[3,weather==='tears'&&7]}[site]
   return [...base,rain&&9,snow&&(gate||site==='river')&&10,gate&&weather==='aurora'&&11].filter(Boolean)
 }
 const lamp=site==='hat',alt=roof?Math.max(19,(z||0)+10):z
 const band=[(roof||z<=28)&&13,lamp&&14,site==='sakura'&&season==='sakura'&&15,
    alt>=28&&alt<=45&&clear&&16,site==='bridge'&&wind&&17,site==='gate'&&18,
    site==='market'&&19,lamp&&rain&&20,roof&&clear&&(site==='tea'||gate)&&21,
    season==='autumn'&&22,net&&alt>40&&weather==='aurora'&&23].filter(Boolean)
 if(net&&alt>28&&!band.some(n=>n<=19))band.unshift(18)
 return band
}

// Independent deterministic channels keep a catch identical in the live
// model, archive, keepsake and after importing a world.
export function roll(seed,salt=0){
 let x=(seed+Math.imul(salt,0x9e3779b9))>>>0
 x=Math.imul(x^(x>>>16),0x7feb352d)
 x=Math.imul(x^(x>>>15),0x846ca68b)
 return ((x^(x>>>16))>>>0)/4294967296
}
export function characteristics(kind,seed,source){
 // Adjacent seeds in the same group of three differ only in markings.
 // Avoiding a repeat mark must never reroll treasure or the catch price.
 const variant=Math.floor(seed/3)
 const c=species[kind],weight=roll(variant,3),dust=source?.bait==='stardust'
 const size=!source?'标准':weight<(dust?.29:.09)?'巨型':weight>.82?'袖珍':'标准'
 const shiny=!!source&&roll(variant,1)<.08
 const length=c.min+Math.floor(seed/3)%c.range
 const cm=Math.round(length*(size==='袖珍'?.8:size==='巨型'?1.5:1))
 const grams=Math.max(6,Math.round(cm**3*(c.shape==='eel'?.004:c.shape==='puff'?.029:.014)))
 const blessing=source?.weather==='aurora'?'极光':source?.weather==='fox_rain'?'细雨':kind==='w_snow_crystal'?'初雪':''
 const find=source&&source.mode!=='net'&&roll(variant,4)<.082?curios[Math.floor(roll(variant,5)*4)].id:''
 return {realm:c.realm,rank:c.rank,weight:grams,size,shiny,cm,blessing,find}
}
export const price=f=>species[f.kind].coins*(f.shiny?2:1)*(f.size==='巨型'?2:1)

export function distribution(rules){
 const options=targets(rules).map(n=>catalog[n-1])
 const cherry=rules.bait==='sakura',dust=rules.bait==='stardust'
 const weights=options.map(c=>{
   const base=(dust?{N:22,R:19,SR:34,SSR:24}:{N:60,R:27,SR:9,SSR:4})[c.rank]
   return cherry&&[1,8,15].includes(c.no)?base*2:base
 })
 const sum=weights.reduce((a,b)=>a+b,0)
 const rare=weights.reduce((s,w,i)=>options[i].rank==='R'?s+w:s,0)
 return options.map((c,i)=>{
   const w=weights[i],r=c.rank==='R'
   const chance=cherry&&rare&&rare<sum?(r?.45*w/rare:.55*w/(sum-rare)):w/sum
   return {...c,chance}
 })
}
