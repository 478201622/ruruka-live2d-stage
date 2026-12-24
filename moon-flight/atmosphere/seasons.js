// Fixed booths never lose their stock. The calendar changes the odds of
// seasonal jewellery and adds short swimming lanes between the usual shoals.
export const seasons=Object.freeze([
 ['sakura','落樱夜市','樱花斑更常见，夜樱发夹抽取权重翻倍。','sakura',2.4,'sakura_pin'],
 ['goldfish','金鱼纳凉祭','流金数量翻倍，金鱼琉璃发饰抽取权重翻倍。','gold',3,'goldfish_clip'],
 ['tanabata','星河七夕','月光琉金更常见，月读川床有一对银河锦鲤。','moon',1.4],
 ['autumn','满月秋灯会','锦鲤纹数量翻倍，黑色礼装可以引来影界月鹿。','koi',1]
].map(([id,name,note,fish,extra,prize=''])=>Object.freeze({id,name,note,fish,extra,prize})))
export const bySeason=Object.freeze(Object.fromEntries(seasons.map(s=>[s.id,s])))
export const defaultSeason=seasons[0].id
export function checkSeason(id=defaultSeason){
 if(typeof id!=='string'||!Object.hasOwn(bySeason,id))throw Error('无法识别祭典日历，已保留当前世界')
 return id
}
export function setSeason(p,id){
 if(typeof id!=='string'||!Object.hasOwn(bySeason,id)||id===p.season)return p
 return {...p,season:id}
}
