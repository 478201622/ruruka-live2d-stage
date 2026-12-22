export const labels={
 cake:'草莓蛋糕',pudding:'焦糖布丁',dango:'三色团子',
 dorayaki:'铜锣烧',macaron:'马卡龙',matcha:'抹茶卷'
}
// The first three flavors are the guest's priorities. A menu is three
// trays of four flavor indexes. Adjacent menus replace exactly one tray.
// Index order is persisted. Add new menus without reordering these.
export const guests=[
 {id:'xiaoman',name:'小满',flavors:['cake','matcha','macaron','pudding','dango','dorayaki'],mine:'345',
  menus:['0341/2031/1540','0342/2031/1540','0351/2031/1540','0351/3152/1540','0352/3152/1540','0352/2031/1540']},
 {id:'kirishima-mio',name:'雾岛澪',flavors:['matcha','dango','dorayaki','cake','macaron','pudding'],mine:'134',
  menus:['0341/4053/1320','1342/4053/1320','1342/4153/1320','1452/4153/1320','1452/4053/1320','0451/4053/1320']},
 {id:'ds',name:'大肥鱼',flavors:['pudding','dorayaki','macaron','dango','cake','matcha'],mine:'024',
  menus:['0342/4053/1420','0231/4053/1420','0352/4053/1420','0452/4053/1420','0452/4253/1420','0342/4253/1420']},
]
