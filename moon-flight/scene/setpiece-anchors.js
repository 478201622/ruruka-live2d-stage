// Metres, Z up. start / friend / climb nodes / deck are soles. The flight
// routes and rings use the flight controller's centre, not the ground plane.
// The first point of each chase is a launch, not an additional checkpoint.
import {add,rad} from '../sim.js'

export function adventureSites(city){
 const feet=(x,y)=>[x,y,city.height(x,y)]
 const node=(kind,x,y,z,yaw)=>({kind,p:[x,y,z],yaw})
 const begin=(id,start,friend,yaw,climb=[])=>({id,start,friend,yaw,climb,route:[],rings:[],targets:[]})
 const up=p=>add(p,[0,0,1.286])
 const path=(s,points,indices=[])=>{
   s.route=points
   s.rings=indices.map(i=>points[i])
   s.end=points[points.length-1]
 }
 const top=s=>s.climb[s.climb.length-1].p

 // North face of the avenue's two-storey gallery. Descending the main
 // street, three separate tile runs skirt the old brass lintel.
 const hat=begin('hat',feet(4.48,12.46),feet(2.61,12.63),180,[
   node('ladder',4.48,12.46,9.01,180),
   node('ledge',4.48,11.55,10.14,180),
   node('ladder',4.48,11.55,13.51,180),
   node('ledge',4.48,10.16,14.51,180),
   node('roof',4.48,7.43,14.93,180),
   node('roof',4.48,4.28,14.81,180),
   node('roof',4.48,1.28,14.94,180)
 ])
 path(hat,[up(top(hat)),[4.44,6.56,18.67],[1.22,13.48,18.92],[-4.65,18.46,17.88],
   [-11.27,17.56,17.28],[-13.27,12.02,17.85],[-9.18,8.87,18.54],[-1.17,8.34,19.31]],[2,5])
 hat.chimes=[[3.41,10.33,15.74],[5.6,8.33,16.39],[3.38,6.17,16.27],[5.58,4.12,16.16],[3.39,1.63,16.23]]

 // Rise through the open section of the orchard before crossing its roof.
 // Gate 3 is under the centre of the actual drum bridge, clear of the piers.
 const crane=begin('crane',feet(69.72,41.9),feet(71.53,42.22),-80)
 path(crane,[up(crane.start),[68.84,42.16,6.72],[63.18,42.35,10.18],[57,41.87,8.63],
   [50.3,40.22,5.49],[46.75,36.23,3.72],[46.26,29.8,3.22],[46.24,24.5,2.27],
   [45.9,20.6,2.29],[43,17.7,3.63],[39,16.92,6.27],[32,16.83,11.4],[22,19.6,15.1],
   [14,23,17.7],[1.55,31.5,19.5]],[2,4,6,9,11,13])

 // The east auxiliary post has an existing small cap at 8.625 m. A white
 // rope runs outboard of the eaves before folding over the torii roof.
 const owl=begin('owl',feet(5.32,-66.16),feet(3.92,-66.01),180,[
   node('ladder',5.32,-66.16,4.33,180),
   node('ladder',5.32,-66.16,7.58,180),
   node('ledge',5.32,-67.29,8.84,180),
   node('ledge',4.38,-68.78,9.58,-135),
   node('ledge',4.38,-69.77,10.22,180),
   node('ladder',4.38,-69.77,13.21,180),
   node('ledge',4.38,-71.53,14.43,180),
   node('roof',1.82,-72.05,14.46,-101)
 ])
 owl.end=top(owl)
 owl.targets=[[-19.3,-89.8,3.15],[19.72,-89.06,3.41],[-3.17,-72,15.54]]
 owl.seat={p:[1.82,-73.12,14.51],yaw:180}
 owl.friendEnd=[3.48,-72.12,14.46]

 const koi=begin('koi',feet(7.88,-81.14),feet(7.98,-79.42),-90,[
   node('ladder',7.88,-81.14,3.18,-90),
   node('ledge',6.83,-81.14,4.13,-90),
   node('ladder',6.83,-81.14,6.89,-90),
   node('ledge',5.72,-81.14,8.41,-90),
   node('roof',6.78,-82.63,8.29,145)
 ])
 koi.loop={center:feet(10.71,-81.13),width:1.76,depth:2.31,height:5.31,speed:.417}
 koi.targets=[[15.64,-87.69,12.5],[10.25,-91.88,16.9],[2.91,-92.21,15.78],[-3.24,-90.4,21.94]]
 koi.end=[6.8,-84.54,16.1]

 // Step over the western parapet; descend the outside of the abutment.
 // Two turns after the arch lead through the wide water west of the arcade.
 const whale=begin('whale',feet(35.91,36.02),feet(35.72,37.82),90,[
   node('ledge',37.31,36.02,7.11,90),
   node('ledge',39.39,36.02,7.01,90),
   node('ladder',39.39,36.02,4.03,-90),
   node('ladder',39.39,36.02,.418,-90)
 ])
 whale.targets=[[43.75,32.06,2.28],[46.18,29.95,3.29],[48.93,30.76,2.67]]
 path(whale,[up(top(whale)),[41,38.5,1.91],[44.92,38.69,2.15],[46.35,35.92,2.31],
   [46.3,29.82,2.24],[46.11,24.35,2.1],[45.49,19.4,1.936],[44.17,17.94,2.07],
   [39.04,16.29,2.07],[33.11,15.44,2.08],[29.55,13.22,2.07],[28.28,5.74,2.19],
   [28.3,.119,2.16],[30,-3.82,2.09],[32.14,-6.27,2.17]],[4,6,9,11,13])
 whale.reunion=[33.44,-6.93,1.24]

 const tea=begin('tea',feet(84.5,14.57),feet(86.29,14.39),180,[
   node('ladder',84.5,14.57,1.271,180),
   node('branch',84.5,16.79,1.53,0),
   node('ladder',84.5,16.79,4.69,180),
   node('ledge',84.5,15.31,5.61,180),
   node('roof',83.21,13.55,6.11,-144),
   node('roof',82.1,11.56,6.67,-151)
 ])
 tea.end=top(tea)
 tea.seat={p:[82.11,12.63,6.77],yaw:0}
 tea.friendEnd=[80.27,12.59,6.67]
 tea.friendSeat={p:[80.27,12.59,6.77],yaw:0}
 tea.targets=[[0,10.06,17.67],[46.18,29.84,12.31],[0,-72.04,17.77]]
 return {hat,crane,owl,koi,whale,tea}
}

// The driver, camera, collision tests and wheel renderer all use the same
// clock. Supplying a future time also predicts the board point for a leap.
export function koiDeck(site,time){
 const {center,width,depth,height,speed}=site.loop,t=time*speed
 const x=Math.cos(t),y=Math.sin(t)
 const p=add(center,[-width*x,depth*y,height+.053*Math.sin(time*3.67)])
 return {p,yaw:Math.atan2(width*y,depth*x)/rad}
}
