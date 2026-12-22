// Coordinates are on the inset lacquer surface. Portrait view rotates
// the presentation by a quarter turn, leaving the physical shot unchanged.
const xy=([x,y])=>({x,y})
const design=t=>({...t,start:xy(t.start),
 bells:t.bells.map(([x,y,note,flower])=>({x,y,note,flower})),
 cups:t.cups.map(([x,y,r])=>({x,y,r}))})
export const tables=[
 design({
  id:'1',title:'初荷听雨',season:'荷',theme:0,
  tip:'轻弹留好位置，下一杆从停下的地方开始。',
  start:[205,270],cups:[],
  bells:[[475,270,72,0],[782,136,76,1],[782,402,79,2]],
  guide:[[0,53],[-90,77]]
 }),
 design({
  id:'2',title:'桂影回廊',season:'桂',theme:1,
  tip:'茶盏会挡路，往桌边弹，借反弹绕过去。',
  start:[178,270],cups:[[443,264,83],[734,248,52]],
  bells:[[331,425,69,2],[565,131,74,3],[834,118,81,1],[711,411,78,0]],
  guide:[[36,70],[-90,25],[178,35]]
 }),
 design({
  id:'3',title:'月下流桥',season:'月',theme:2,
  tip:'玻璃片滑动时木桥才会转。先看虚线，再借力。',
  start:[167,270],cups:[[293,394,49],[749,122,53]],
  rotor:{x:501,y:270,half:115,r:17,angle:-.72,speed:.96},
  bells:[[299,139,67,0],[453,454,72,1],[690,276,76,3],[835,407,79,2],[890,175,84,4]],
  guide:[[-44,30],[33,72],[-90,36],[146,56]]
 })
]
