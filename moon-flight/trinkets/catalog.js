// The cabinet shows the complete set. Only the twelve entries with the capsule
// stamp go in the machine. A real serving of mint ice cream occupies the hand.
export const slots={head:'头饰',hand:'手持',aura:'光效'}
const rows=[
 ['fox_mask_red','狐面・紅白','head','射靶中排','斜戴在发侧，系着一束朱红流苏。',1],
 ['fox_mask_blue','狐面・蒼','head','射靶上排','蓝釉映着灯，黑衣时泛出淡银光。',1],
 ['sakura_pin','夜樱发夹','head','落樱季更常见','跑起来，肩旁也会飘下小小的花瓣。',1],
 ['goldfish_clip','金鱼琉璃发饰','head','纳凉季更常见','半透明的小尾巴会随脚步摇动。',1],
 ['star_beret','星月贝雷帽','head','','帽檐缝着一枚金色星月徽章。',1,'light'],
 ['shadow_veil_eye','暗纱星纹眼饰','head','六抽保底','薄纱上绣着星星，眼眸仍然清晰。',1,'shadow'],
 ['mint_cone','チョコミントアイス','hand','小吃摊购买','上面是凉凉的薄荷，第三口吃掉脆筒。'],
 ['festival_fan','彩绘折扇','hand','射靶中排','慢下脚步，轻摇一扇花月。',1],
 ['sparkler_stick','線香花火','hand','送出偏爱小吃','小小的焰火，在手边画一道弧光。',1],
 ['glow_pinwheel','发光小风车','hand','','跑得越快，风车转得越快。',1],
 ['paper_umbrella','和傘・星紋','hand','','晴夜也能把星光撑在头顶。',1],
 ['instant_cam','复古拍立得相机','hand','明信片寻景 3 张','取景时，镜头也在看着你。'],
 ['sakura_step','落樱脚印','aura','御神签大吉','每走两步，脚下就落一小片樱花。',1],
 ['tear_ripple','蓝眼泪水纹','aura','蓝眼泪拍照或拾闪光贝','脚尖轻点，泛起一圈青蓝水纹。'],
 ['star_trail','星砂微拖尾','aura','','跑步或飞行时，金砂从身后飘落。',1],
 ['firefly_orbit','萤火随身灯','aura','风物志收录 8 种','一双小小的萤火虫会跟着你散步。'],
 ['moon_petal_halo','影界月屑环','aura','黑衣抓拍 3 种奇景','淡紫月屑围着裙摆轻轻旋转。',0,'shadow'],
 ['gold_bell_note','音阶微音符','aura','完整掠过一条铃道','越过灯火时，身后留下一点金色音符。']
]
export const catalog=Object.freeze(rows.map(([id,name,slot,from,desc,inPool=0,form='all'])=>
 Object.freeze({id,name,slot,from,desc,capsule:!!inPool,form})))
export const byId=Object.fromEntries(catalog.map(t=>[t.id,t]))
export const machine=catalog.filter(t=>t.capsule)
export const prizeSlots=Object.freeze({...Object.fromEntries(catalog.map(t=>[t.id,t.slot])),bell_charm:'tank'})
export const canUse=(t,form)=>t.form==='all'||(t.form==='shadow')===(form==='shadow')
export const outfitHint=t=>t.form==='shadow'?'仅黑衣':t.form==='light'?'日常与白衣':'全形态'
export const dyes={sakura:'粉樱',moon:'银月',dusk:'暮金'}
export const remaining=p=>machine.filter(t=>!p.owned.includes(t.id))
// A new item from outside the rack becomes part of the baseline for the
// *unfinished* ticket. Replaying that ticket must never erase it or pay twice.
export function collect(p,id){
 if(!Object.hasOwn(byId,id)||p.owned.includes(id))return p
 const ticket=p.ticket?{...p.ticket,before:[...p.ticket.before,id]}:null
 return {...p,owned:[...p.owned,id],ticket}
}
