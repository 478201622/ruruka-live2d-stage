// One playable encounter per landmark. Choice order is part of the save format.
// Each choice has a button, a response, a memory, a player gesture and a sound.
import {hosts,defaultKeeper} from './npc.js'
import {coords,flat} from './sim.js'
import {preset} from './routines.js'
export const stories={
 glow:{
   model:'arch',title:'兜帽里的星',at:[1.36,-1.46],mode:'greet',
   first:'嘘，我把兜帽上的星星接到了灯芯上。只要拍两下手，整条参道都会听你的。试试？',
   choices:[
     ['点起一列暖灯','第一盏认得回家的路。瞧，后面的灯在排队了。','那列引路灯','clap','launch'],
     ['放飞双子灯','蓝色这盏归我，金色那盏归你。跑得再快也别松开呀！','一金一蓝的双子灯','peace','pair']]
 },
 gate:{
   model:'kirishima-mio',title:'潮汐尺',at:[1.48,-1.39],mode:'patrol',
   first:'领巾被海风吹歪了吧？我在量潮水。顺着鸟居底下那缕亮光，帮我描一笔月亮。',
   choices:[
     ['描上弦月','就到这里。月尖朝上，正好能载一叶小舟。','托住小船的弯月','point','magnet'],
     ['合一轮满月','合上了！从岸上看，像是海面也睁开了一只眼睛。','海上的满月','promise','finish']]
 },
 fireworks:{
   model:'star_lan',title:'为星河开场',at:[1.27,-1.58],mode:'wander',
   first:'我把裙摆的亮片借给了今晚的花火。你来起拍吧，想看哪一场？',
   choices:[
     ['银蓝流星雨','数到三，抬头。银线落到水面以前，正好够许一个愿。','那场银蓝星雨','point','finish'],
     ['玫瑰金焰火','这次你是领舞。花火每开一朵，我们就往前跳一步。','玫瑰金的开场舞','rally','pair']]
 },
 parasol:{
   model:'star_lan',title:'伞骨上的星图',at:[.82,-1.46],mode:'still',
   first:'伞骨是我画星图用的线。伞一转，星座就会跟着换位置。你喜欢哪片天空？',
   choices:[
     ['撑起夜空','慢慢转。看见伞边的七颗星了吗？它们在给夜路指方向。','缀着七颗星的伞','think','magnet'],
     ['旋出朝霞','反过来转，红伞就像一朵花。我的裙边都染上了金色。','旋开的朝霞','peace','spring']]
 },
 wish:{
   model:'arch',title:'晚风收信处',at:[1.26,-1.52],mode:'wander',
   first:'兜帽里最后一枚星星，还有一小串铃。选一样做信物吧，愿望写在背面，我保证不偷看。',
   choices:[
     ['挂一枚星签','我把星签别在最上面。再晚来，也能一眼找到它。','花灯下的星签','promise','pin'],
     ['系一串小铃','风一读到这里，铃就会响一下。听，已经收到啦。','晚风的回信铃','wave','bell']]
 },
 chime:{
   model:'kirishima-mio',title:'三声风信',at:[1.47,-1.16],mode:'still',
   first:'在船上，听铃就知道风往哪边吹。桥上这三只音色不同，想听出港，还是归航？',
   choices:[
     ['敲响出港曲','从低到高，一、二、三。拉紧帆，今晚的风是顺的。','向上扬的出港曲','point','bell'],
     ['听一段归航','第三声要等一等，给远处的船留出回答的时间。','慢慢落下的归航曲','wave','bell']]
 },
 sakura:{
   model:'tml',title:'围裙里的春天',at:[1.14,1.48],mode:'greet',
   first:'我这条围裙有两个口袋。一边放雏菊，另一边刚好能收几片夜樱。陪我接一点花吧。',
   choices:[
     ['摇落夜樱','接住了！我给你挑了一枝含苞的。带去风月间，插在窗边能多开两天。','给茶室挑的樱枝','wave','spring'],
     ['撒一把雏菊','白花落在粉色的花瓣里，像不像一碟刚撒了糖霜的点心？','围裙里的小雏菊','clap','pair']]
 },
 river:{
   model:'ds',title:'小鲸领航',at:[2.24,-.45],mode:'escort',
   first:'看我的尾巴，往左摆一下，灯就跟上来一盏。今天换你当领航员，我们怎么过河？',
   choices:[
     ['排成小鲸队','一盏接一盏。最后那只小家伙游得慢，我们等等它。','排队的小鲸灯','thumb','ready'],
     ['让两盏灯并游','这边是海盐，那边是奶霜。哎呀，一不小心给它们起了甜点的名字。','海盐和奶霜','promise','pair']]
 }
}
export const residentStride=model=>({
 'hiakari-inori':'quiet',star_lan:'spring',ds:'spring',tml:'quiet'
})[model]||'natural'
export const performer=(id,keeper)=>stories[id].model===keeper?defaultKeeper:stories[id].model
// Each arrival is placed from the committed chapter. Existing conversations
// keep their anchor until departure, even when the player makes a choice.
export function meeting(site,journey){
 const trail=journey?.trail
 if(!trail?.length)return stories[site]
 const paired=trail[1]?.choice
 if(site==='glow'&&trail.length>=4)return {at:[1.13,paired?1.52:-1.7],mode:'still'}
 if(site==='river'&&trail.length>=2)return {at:paired?[1.88,-.54]:[2.28,-.59],mode:paired?'greet':'escort'}
 if(site==='chime'&&trail.length>=2)return {at:paired?[1.5,1.38]:[1.59,-1.33],mode:'still'}
 if(site==='sakura'&&trail.length>=3)return {at:[1.39,1.54],mode:'greet'}
 return stories[site]
}
export function residentsAt(city,sites,point,keeper,journey){
 const closest=new Map()
 for(const site of sites){
   const model=performer(site.id,keeper),prior=closest.get(model)
   if(!prior||flat(site.p,point)<flat(prior.p,point))closest.set(model,site)
 }
 return [...closest].map(([model,site])=>{
   const {at,mode}=meeting(site.id,journey)
   // A performance may now occupy one side of an old meeting point.
   // Keep the companion and visitor on the same open strip of pavement.
   const [ahead,side]=at,options=[at,[ahead,-side],[1.72,0],[.57,1.52],[.57,-1.52],[.12,1.32],[.12,-1.32]]
   const candidates=options.map(q=>coords(site.p,site.yaw,...q))
   const [x,y]=candidates.find(p=>(!city.line||city.line(site.p,p))&&Math.abs(city.height(...p)-site.p[2])<.95)||candidates[0]
   const movement=preset(mode)
   movement.radius=site.id==='river'?.53:.73
   return {id:'resident.'+model,model,name:hosts[model][0],role:'resident',site:site.id,
     x,y,z:city.height(x,y),yaw:null,stride:residentStride(model),size:model==='ds'?1.43:model==='tml'?1.54:1.68,behavior:movement}
 })
}
