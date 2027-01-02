import {angle,blend,coords,clamp,rad,tilt} from '../sim.js'
import {rooftops,probeRoof} from '../rooftops.js'

import {distribution,roll,species} from './catalog.js'
import {tackle} from './collection.js'
import {makeFish,nextSeed} from './records.js'

export const bank=[75.15,28.54]
export const lanes={petal:[74.22,25.16,.062],lantern:[71.66,25.79,.062]}
export const anglingSite=city=>({p:[...bank,city.height(...bank)],yaw:201,pitch:27,range:3.6,aim:[73.34,25.42,.12]})

const shore=(name,seal,x,y,yaw,left,right,camera,near,labels)=>({
 name,seal,p:[x,y],yaw,targets:{petal:left,lantern:right},camera,near,labels
})
export const docks={
 angling:shore('霞樱汀 · 樱汀桥畔','汀',75.15,28.54,201,lanes.petal,lanes.lantern,
   [74.47,30.72,3.23],[74.28,27.48,.055],['花瓣下','灯影边']),
 bay:shore('萤鳞湾 · 渡船回廊','萤',-36.56,43.6,289,[-45.22,43.92,.062],[-43.56,48.51,.062],
   [-35.18,43.49,9.82],[-40,44.34,.06],['碎萤间','灯影边']),
 river:shore('月读川床 · 亲水石阶','川',54,-11.52,202,[54.12,-19.86,.062],[50.19,-19.06,.062],
   [54.06,-10.22,2.59],[53.24,-14.01,.06],['阶下涟漪','河灯旁']),
 torii:shore('海上鸟居 · 南汀','海',-18.47,-75.04,259,[-22.74,-77.42,.062],[-23.12,-74.11,.062],
   [-17.19,-74.59,3.79],[-20.06,-75.49,.06],['潮汐间','海萤边'])
}
export function pier(site,city){
 if(site==='angling')return anglingSite(city)
 const {p,yaw,targets}=docks[site]
 return {p:[...p,city.height(...p)],yaw,pitch:21,range:3.6,aim:blend(targets.petal,targets.lantern,.5)}
}
export const roofNames={tea:'茶寮・風月間',torii:'海上鸟居',hat:'花灯街',bridge:'太鼓桥',stage:'海上舞殿',apron:'舞殿露台',
 gate:'月夜见中门',book:'星图书房',lamp:'月灯堂',sakura:'霞樱汀',ferry:'渡船夜市',market:'锦灯市望楼'}
export const titleOf=({mode,site})=>mode==='net'?'自由飞行 · 星海':mode==='roof'?roofNames[site]+' · 云钓':docks[site].name
export function eaves(city,id){
 const r=rooftops.find(s=>s.id===id)
 if(!r)return
 const result=probeRoof(city,[r.p[0],r.p[1],r.z+1.86])
 return result?.id===id?result:null
}
export function conditions(owner,mode,site,bait='dango',height=0){
 const {weather,data}=owner.out.market,kit=tackle(owner.data)
 return {mode,site,z:height,weather,season:data.season,wind:kit.wind,snow:kit.snow,bait}
}

const sites=['bay','bay','torii','angling','river','bay','torii','angling','river','river','torii','angling',
  'tea','hat','sakura','book','bridge','gate','market','hat','tea','book','sky','market']
// Use the same catch table as the cast, including its actual roof height.
// A grey page must explain how to meet the fish before offering a trip.
export function routeFor(c,{weather,season,snow=false,wind=false,hyakki=0}){
 const site=sites[c.no-1],mode=c.realm==='water'?'water':site==='sky'?'net':'roof'
 const special=c.no===12||c.no===24
 const z=mode==='net'?46:mode==='roof'?rooftops.find(q=>q.id===site).z:0
 const rules={site,mode,z,weather,season,snow,wind,bait:special?'hyakki':'dango'}
 const clue=c.no===17&&!wind?'wind':c.no===10&&!snow?'snow':''
 let reason=''
 if(special&&!hyakki)reason='去八番街点亮八之灯，获得 3 份百鬼夜行饵。'
 else if(!clue&&!distribution(rules).some(q=>q.id===c.id)){
   reason=c.no===15||c.no===22?'在首页「换天象」里选择对应的祭典季。':'可在首页「换天象」选择上面的天象。'
 }
 return {rules,clue,reason,ready:!clue&&!reason}
}

export function pick(options,value){
 let sum=0
 for(const v of options)if((sum+=v.chance)>value)return v
 return options.at(-1)
}

// The two visible silhouettes are rolled before aiming. Anglers choose
// where to cast, and the hooked fish keeps its markings on the way back.
export function schoolFor(p,source,seed){
 const opts=distribution(source),{mode,site,bait}=source
 if(!opts.length)return null
 const roof=mode==='roof',first=!(p.angling?.fish.some(f=>f.realm==='sky'))
 // Stratify the two lanes on one wheel. Sampling without replacement
 // made the rare fish certain at a two-species site, regardless of bait.
 const spin=roll(seed,2)
 let left=pick(opts,spin),right=opts.length>1?pick(opts,(spin+.5)%1):null
 if(right&&left.coins>right.coins)[left,right]=[right,left]
 const firstHint=opts.find(c=>['s_chime_jelly','w_snow_crystal'].includes(c.kind)&&
   !p.angling?.fish.some(f=>f.kind===c.kind))
 if(firstHint){
   if(left.kind===firstHint.kind)left=opts.find(c=>c.kind!==firstHint.kind)
   right=firstHint
 }
 if(bait==='dango'&&site==='angling'&&mode==='water'&&(!p.angling?.fish.length||!p.angling.fish.some(f=>f.kind==='lantern'))){
   left=species.petal;right=species.lantern
 }
 if(roof&&first&&site==='tea'&&bait==='dango'){
   left=species.s_paper_minnow
   right=opts.find(c=>c.id==='s_crescent_carp')||species.s_paper_minnow
 }
 const n=(p.angling?.fish.length||0)+1
 const fish=(c,s)=>makeFish(n,c.kind,nextSeed(p,c.kind,s>>>0),source)
 const school={petal:fish(left,seed)}
 if(right||bait!=='hyakki')school.lantern=fish(right||left,seed^0x2dae06b9)
 return school
}
export function poolNames(school,source){
 const {mode,site,bait}=source
 if(bait==='hyakki')return ['狐灯亮了']
 if(mode==='roof')return ['云隙','星辉']
 return docks[site].labels
}

// Construct sky targets on rays in the player's actual view, without
// ever overwriting the saved camera angles, the roof contact or stance.
export function skyLanes(cam,ratio){
 const {p,yaw,pitch,fov}=cam,d=clamp((cam.span||4)+3.45,4.65,9.72)
 const h=Math.tan(fov*rad/2)*d
 const point=(x,y)=>{
   const a=pitch*rad,dy=h*y
   return coords(p,yaw,d*Math.cos(a)-dy*Math.sin(a),x*h*Math.min(ratio,1.96),d*Math.sin(a)+dy*Math.cos(a))
 }
 const edge=clamp(.66*ratio/1.55,.4,.66)
 return {petal:point(-edge,.213),lantern:point(.41,.325)}
}
export function pierView(dock,target,tight,lift,high,ratio){
 const eye=dock.camera
 const focus=blend(blend(dock.targets.petal,dock.targets.lantern,.5),target,tight*.32)
 focus[2]+=.36
 const near=blend(eye,coords(high,dock.yaw,-2.57,-.71,1.04),lift)
 const goal=blend(focus,coords(high,dock.yaw,.08,.61,-.12),lift)
 return {p:near,yaw:angle(near,goal),pitch:tilt(near,goal),
   fov:clamp((49-2.4*tight-7*lift)*Math.max(1,1.26/ratio),42,86),roll:0}
}
