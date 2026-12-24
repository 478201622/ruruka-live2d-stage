// Positions are surveyed against the walkable city mesh. We query the
// ground at runtime so the same prop follows the actual terrace height.
import {add,flat,dist,clamp,coords} from '../sim.js'
export const market=['pinwheel','wagasa','candy','kite']
export const mimes=['magic','bubble']
export const animals=['cat','rabbit']
export const definitions=[
  ['starfall','海上鸟居','星河落海','放星雨',-2.67,-66,270],
  ['cat','表参道','小判猫','招招手',-1.9,-27,270],
  ['fanlight','表参道','流光绘扇','开扇',1.86,-11.5,90],
  ['wagasa','和伞参道','伞花满径','旋伞',-4.45,13,270],
  ['candy','花见茶屋','桃色糖坊','抽花糖',-4.94,38.05,225],
  ['rabbit','花灯街','花见三团子','分团子',5.5,40,90],
  ['crane','月夜见中门','千羽祈风','折纸鹤',-1.94,51.71,270],
  ['magic','八千代之间','帽子里的月亮','看魔术',-55.56,30.18,270],
  ['cat','御殿外廊','藏花猫','招招手',-33.67,27,0],
  ['pinwheel','花灯街','海风小车','起风',4.32,45.99,90],
  ['kite','渡船夜市','风筝埠','放纸鸢',-32.81,68.47,90],
  ['fish','渡船夜市','萤鳞湾','唤鱼群',-36.5,46.9,270],
  ['starfall','月夜见中门','极光天幕','唤极光',0.25,73.57,0],
  ['fanlight','星见鼓楼','绯灯戏扇','开扇',10.1,94.61,90],
  ['lantern','月灯堂','游灯百盏','放灯',-10.6,123.89,270],
  ['wagasa','花和伞铺','伞上锦','旋伞',11.6,123.11,90],
  ['snow','雪灯楼','初雪记','落雪',-9.6,130.82,270],
  ['crane','花灯楼','绯云纸鹤','折纸鹤',10.6,131,90],
  ['rabbit','樱茶寮','月兔茶会','分团子',-10.9,147.6,270],
  ['stars','星图书房','袖珍银河','拨星盘',11,146.75,90],
  ['music','宵音阁','八音匣','转发条',-11.32,158.75,270],
  ['pinwheel','灯市北街','听风小摊','起风',-3.8,173.58,270],
  ['bubble','灯市北街','一梦浮光','吹泡泡',6.73,179.29,90],
  ['candy','锦灯市','彩云糖摊','抽花糖',43.11,161,45],
  ['magic','锦灯市','锦灯戏法','看魔术',31.34,158,180],
  ['fish','花筏池','莲心锦鲤','唤鱼群',-96.4,107.8,0],
  ['snow','樱渡北阶','樱雪相逢','落雪',-79,118.75,0],
  ['kite','樱渡南阶','风里的燕','放纸鸢',-80,93.13,180],
  ['lantern','灯影长廊','月色流萤','放灯',24.3,-10.386,270],
  ['music','听雨间','雨夜留声','转发条',42.67,-9.44,90],
  ['fish','镜水间','红鲤漫游','唤鱼群',41.74,8.47,0],
  ['bubble','花汀','泡影花环','吹泡泡',57.82,9.19,180],
  // The blind end of the waterside balcony leaves the tea seat and its window clear.
  ['kite','风月间南廊','听海纸鸢','放纸鸢',83.45,2.94,270],
  ['rabbit','水月阁','白玉汤圆','分团子',84.11,-14.39,90],
  ['snow','樱雪间','季节颠倒','落雪',79.39,-34.09,180],
  ['stars','观池间','银河小匣','拨星盘',41.8,-28.25,270],
  ['cat','月舟间','月牙与鱼','招招手',44.12,-45.4,180],
  ['cat','两人席','春宵小狸','招招手',69.68,-8.46,45],
  ['pinwheel','东岸石阶','樱风车','起风',60.06,31.38,0],
  ['crane','登云南廊','金羽过桥','折纸鹤',88.83,60.75,45],
  ['stars','登云南阶','启明星','拨星盘',87.71,86.01,225],
  ['starfall','天渡栈桥','流星天河','放星雨',105.19,153.83,90],
  ['lantern','登云北阶','云端灯会','放灯',87.96,220.32,0],
  ['fanlight','风铃长廊','彩绘风纹','开扇',43.42,233.6,0],
  ['fish','风铃长廊','云海锦鲤','唤鱼群',-41,234.6,0],
  ['candy','不夜京','金平糖屋','抽花糖',-6.09,112.03,270],
  ['cat','月白庭','翠竹懒猫','招招手',-31.4,159.3,0],
  ['rabbit','花灯街','团团','分团子',13.8,30.1,0],
  ['shadow','北廊西巷','狐踏流萤','开幕',-52.24,212.07,180],
  ['shadow','锦灯东巷','玉兔逐月','开幕',63.03,175.45,270],
  ['shadow','雪灯西巷','鹿过梅梢','开幕',-39.28,132.17,0],
  ['warbler','北廊东巷','青羽报时','上发条',54.14,214.21,0],
  ['warbler','灯市西巷','朱冠小曲','上发条',-44.21,179.21,0],
  ['warbler','花灯东巷','蓝尾夜歌','上发条',29.9,128.31,180],
  ['flower','北街西铺','蝶栖木兰','开花',-18.83,197.28,270],
  ['flower','北街东铺','萤火绣球','开花',31.1,201.38,0],
  ['flower','月白西庭','月下双莲','开花',-73.34,157.48,90],
  ['steps','灯市北街','星花舞道','奏一曲',0,209.52,0],
  ['steps','北海堤','海风七弦','奏一曲',-67.38,233.62,90],
  ['steps','锦灯横街','锦绣琴阶','奏一曲',65.07,129.07,90],
  ['carousel','西市绫巷','樱驹旋灯','拧发条',-42.5,93.5,270],
  ['carousel','东市北铺','月影木马','拧发条',53.5,94,0],
  ['carousel','西市檐下','琉璃驹','拧发条',-14,89.5,0],
  ['skywheel','西北城楼','金兔抱月','摇花火台',-79.5,190,270],
  ['skywheel','东桥头','绯霞折扇','摇花火台',34.5,64.25,97],
  ['skywheel','东南汀','金鱼游夜','摇花火台',25.5,-77,228],
  ['glade','西侧水榭','溪月引萤','引萤',-24.25,6.25,270],
  ['glade','东市南横街','花影蝶灯','引萤',47.75,81,270],
  ['glade','东北高廊','紫藤夜光','引萤',78.5,199.5,90]
]
const tones={carousel:'#ffd0af',skywheel:'#ffae81',glade:'#99efdb',shadow:'#ffb572',warbler:'#8ceadd',steps:'#aeb2ff',flower:'#ff99bb',starfall:'#a4dafe',cat:'#f5be93',rabbit:'#ffcae7',kite:'#a6ecf1',fanlight:'#ffafa8',
  snow:'#c7edff',stars:'#92bffe',music:'#a8f4cf',lantern:'#ffd295',crane:'#fde7be',fish:'#79e5ea',magic:'#ceb5ff',bubble:'#fbbce3'}
export function sites(city){
  const count={}
  return definitions.map(([kind,place,name,verb,x,y,yaw],i)=>{
    const n=count[kind]=(count[kind]||0)+1
    const id=kind+n,stall=market.includes(kind),actor=mimes.includes(kind)
    const animal=animals.includes(kind)
    const rail=id==='lantern2',floor=kind==='steps',atelier=kind==='shadow'||kind==='warbler'
    const z=rail?1.282:city.height(x,y)+.032
    const model={carousel:[.758,2.23],skywheel:[.7,1.71],glade:[.752,2.26]}[kind]
    const p=[x,y,z],radius=model?model[0]:stall?.884:actor?.48:animal?.431:rail?.097:atelier?.855:kind==='flower'?.593:floor?0:.386
    let aim=coords(p,yaw,-(model?2.8:floor?3.77:atelier||kind==='flower'?2.45:stall?2.89:actor?2.76:2.34)).slice(0,2)
    if(rail)aim=[26.6,-11.18]
    if(city.cell(...aim)>>10<9)aim=city.nearest(...aim,3.08)
    if(!aim)throw Error(place+'没有可用的落脚点')
    const seat=[...aim,city.height(...aim)]
    return {kind,id,place,name,verb,p,yaw,seat,radius,seed:19*i+1,variation:n,
      stall,actor,animal,rail,floor,atelier,device:!!model,tone:tones[kind]||'#ffce96',height:model?model[1]:floor?.44:atelier?2.04:stall?2.44:actor?1.95:animal?1.18:1.53}
  })
}
