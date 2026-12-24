// The field guide and the harbour refer to the same eight walking stops.
// A star count describes rarity, not a score for a particular photograph.
export const sights=[
 ['torii_tanuki','鸟居打盹狸猫','gate','抬头看看鸟居的横梁，等它垂下尾巴。',2,'打盹瞬间','尾巴都垂下来了，别吵醒它。'],
 ['glow_sparrow','提灯小麻雀','glow','看参道边的灯杆，等小雀歪头。',1,'歪头好奇','像在数参道上有多少盏灯。'],
 ['stage_crane','试舞白纸鹤','fireworks','看舞殿栏杆边，等纸鹤举起一边翅膀。',2,'单翼停驻','它在偷学今晚的开场舞步。'],
 ['parasol_cat','伞下团子猫','parasol','从伞荫下找一只蜷成团的猫。',2,'缩成一团','最懂挑遮风又好看的角落。'],
 ['wish_lantern_imp','猜拳灯笼精','wish','仰望街边屋檐，等一对小灯笼一起出拳。',2,'屋檐决胜','左边的总是爱先出剪刀。'],
 ['chime_moth','听铃月光蛾','chime','看桥畔悬铃，留意扇翅时洒落的微光。',1,'翅带微粉','风铃一响，它就拍一下翅膀。'],
 ['sakura_finch','衔瓣樱雀','sakura','抬头找樱枝间衔花瓣的小雀。',2,'花间穿梭','翅膀尖儿都沾成浅粉了。'],
 ['river_frog','荷叶小雨蛙','river','低头看看水边的荷叶，等它鼓起腮帮。',1,'守望水面','像个认真巡河的小班长。'],
 ['bridge_chord_bells','共鸣三重铃影','chime','飞过太鼓桥桥顶，回望金色涟漪。',4,'三铃共鸣','三道光圈刚好合在一起了。',true],
 ['sakura_tea_thief','偷吃樱饼纸鹤','sakura','手持一份祭典小吃，在樱树下站定 3 秒。',3,'叼花偷看','它啄的是花瓣，点心还在呢。',true],
 ['tear_jellyfish','浅滩蓝眼泪水母','gate','蓝眼泪退潮时，看看鸟居旁的水面。',5,'水影相接','快看，水里还藏着另一只。',true],
 ['shadow_star_butterflies','蓝紫星蝶群','sakura','换上黑色礼装靠近霞樱汀，看看裙摆旁。',4,'星蝶绕裙','星星也会停在花瓣上呀。',true],
 ['fox_wedding_line','狐狸嫁女巡灯队','glow','太阳雨时从表参道望向海上鸟居，找一顶红伞。',5,'红伞迎亲','小狐狸们都为新娘提着灯。',true],
 ['aurora_whale','极光天空之鲸','fireworks','极光下从鸟居广场升到檐顶，望向舞殿左后方。',5,'星纱鲸尾','它把这一片星光都带上了。',true],
 ['sky_lantern_dragon','孔明灯流光长龙','chime','孔明灯雨里，从太鼓桥向城中上空望。',5,'灯火腾龙','看，风把每一盏灯都串起来了。',true],
 ['gate_owl','苏醒守门猫头鹰','gate','在海上鸟居挥动白杖，看看横梁上的眼睛。',4,'展翼行礼','我只照了一下，就看见两轮小月亮。',true],
 ['rainbow_sprayer','街角彩虹水雾','parasol','在和伞参道用水枪喷水，抬头找台阶上的彩虹。',3,'水雾折光','水珠把所有颜色都借来了。',true],
 ['wish_peace_imp','比 V 的害羞小妖','wish','在花灯街挥挥手，等小妖举起两根爪子。',3,'偷偷比 V','原来它也想一起拍照。',true],
 ['crane_chase','追飞机纸鹤群','glow','穿日常装在表参道乘纸翼起飞，抬头看灯海。',4,'三鹤追风','它们也学会排着队起飞了。',true],
 ['stage_firework_fox','鼓点跃焰小狐','fireworks','在海上舞殿应援或鼓掌，看左边灯架上的鼓槌。',4,'焰火鼓点','小鼓槌也能敲出一朵花火！',true],
 ['river_heart_whales','心形小鲸灯队','river','在月读川床挥手，看看廊桥左边的水面。',4,'鲸灯比心','五盏小灯一起，刚好画了颗心。',true],
 ['shadow_moon_deer','影界月鹿剪影','chime','满月秋灯季穿黑衣登太鼓桥，向西北看桥上的月光。',5,'凌空踏月','刚才那一脚，好像踩亮了半座桥。',true],
 ['tana_wish_koi','银河双星锦鲤','river','星河七夕季去月读川床，往廊桥右边看一金一蓝的尾迹。',4,'双星并游','金色的和蓝色的，终于游到一起了。',true],
 ['rare_guest_nap','茶室蜷眠小光狐','sakura','在风月间鱼缸养星斑，摆好甜点盘，再看鱼缸右边的窗台。',5,'梦里动耳','连睡着了，耳朵还记得听茶壶响。',true]
].map(([id,name,spot,hint,stars,action,line,rare=false])=>({id,name,spot,hint,stars,action,line,rare}))
