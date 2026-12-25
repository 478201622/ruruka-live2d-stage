// Handheld priorities are visual only. Ownership, bites and the fish bag stay
// in their own ledgers when the player briefly puts them away for a photo.
export const handOrder='水枪 / 法杖 ＞ 小吃 / 鱼袋 ＞ 折扇 / 风车 / 伞'

export function obscuringHand(tea){
 const {purse,pond}=tea.world.data,{wardrobe,water,snacking}=tea.env.sky
 if(water?.active)return '水枪'
 if(wardrobe.grip!=='free')return ({shadow:'黑杖',white:'白杖',daily:'折伞'})[wardrobe.accessory]||'法杖'
 if(snacking)return '小吃'
 if(wardrobe.showing?.(purse.hand))return ''
 return purse.food.held?'小吃':pond?.bag?'鱼袋':''
}
