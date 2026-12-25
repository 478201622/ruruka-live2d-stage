import {dist,flat} from '../sim.js'
import {bySky} from '../atmosphere/weather.js'
import {bySeason} from '../atmosphere/seasons.js'
import {requirement} from '../photo/viewfinder.js'
import {subjectRange} from '../photo/grader.js'
import {sights} from '../photo/sights.js'
import {responses} from '../gestures.js'

const targets=new Map(sights.map(s=>[s.id,s]))
const weatherFor={
 tear_jellyfish:'tears',fox_wedding_line:'fox_rain',
 aurora_whale:'aurora',sky_lantern_dragon:'lantern_rain'
}
const seasonFor={shadow_moon_deer:'autumn',tana_wish_koi:'tanabata'}
const gestures={wish_peace_imp:'wave',river_heart_whales:'wave',stage_firework_fox:'clap'}
export const gestureFor=id=>responses.findIndex(([key])=>key===gestures[id])
const names={rare_guest_nap:'風月間 · 窗台',aurora_whale:'海上鸟居上空',bridge_chord_bells:'太鼓桥上空'}

// The whale is catalogued with the stage, but the actual take-off point
// is at the gate. The sleeping fox lives inside, not at the garden pin.
export function viewpoint(field,id){
 if(id==='aurora_whale')return {p:[0,-76,14.58],yaw:118,pitch:-12,air:true}
 if(id==='bridge_chord_bells')return {p:[46.3,29.82,12.2],yaw:-90,pitch:8,air:true}
 if(id==='rare_guest_nap')return field.tea.points.room
 return field.w.list.find(s=>s.id===targets.get(id)?.spot)
}
const near=(a,b,r,h)=>flat(a,b)<r&&Math.abs(a[2]-b[2])<h
const wait=(text,back=false)=>({tone:'wait',text,back})
const ready=(text,tone='ready')=>({tone,text,back:false})
const scene=(text,back=false)=>({tone:'scene',text,back})

// Report the next achievable action. A live sighting outranks its trigger:
// e.g. the owl can still be photographed after putting away the wand.
function progress(field,s,p,air,point,entry){
 const {sky,market,tea,data}=field,{wardrobe,water}=sky,{id}=s
 if(entry&&dist(entry.p,p)<=subjectRange){
   const special=entry.actionState==='special'
   return ready(special?s.action+' · 正是好时机':'已出现 · 等待「'+s.action+'」',special?'special':'ready')
 }
 const weather=weatherFor[id],season=seasonFor[id]
 if(weather&&market.weather!==weather){
   const skyName=bySky[weather].name.split(' · ').at(-1)
   const known=data.weather.seen.includes(weather)
   return wait('等待'+skyName+' · '+(known?'到北门祈愿铃锁定':'按 I 查看天象'))
 }
 if(season&&data.season!==season)return wait('去風月間切换到「'+bySeason[season].name+'」')
 if(id==='rare_guest_nap'){
   if(!tea.open)return wait('送出樱枝，先打开北门')
   if(!tea.world.data.pond.tank.some(f=>f.species==='star'))return wait('在窗边鱼缸养一尾夜光星斑')
   if(!market.hasGuest)return wait('在茶席摆好甜点盘，再看鱼缸右边')
 }
 if((id==='shadow_star_butterflies'||id==='shadow_moon_deer')&&wardrobe.id!=='shadow')
   return wait('按 Y 切换黑色礼装')
 if(id==='crane_chase'&&wardrobe.id!=='daily')return wait('按 Y 切换日常装')
 if(id==='sakura_tea_thief'&&!data.food.held)return wait('去甘味屋台买一份「自己吃」的小吃')
 const returning=()=>scene('离取景点 '+Math.ceil(dist(p,point.p))+' 米 · 返回后继续',true)
 if(!near(p,point.p,point.air?12:9.6,point.air?12:9.6))return returning()
 if(point.air&&!air)return scene('回到上空，'+(id==='aurora_whale'?'朝舞殿左后方看':'低飞掠过桥顶'),true)
 if(id==='sakura_tea_thief'){
   if(air)return scene('按 B 落地，在樱树下站定',true)
   if(water.active||wardrobe.grip!=='free'||wardrobe.showing?.(data.hand))return wait('点小吃旁的「拿出来」，再站定 3 秒')
   if(!near(p,point.p,8.1,5))return returning()
   return scene('拿好小吃，留在樱树下静止 3 秒')
 }
 if(id==='crane_chase')return air?scene('回表参道，穿日常装重新起飞',true):scene('按 B 乘纸翼起飞，留意上方的纸鹤')
 if(gestures[id]){
   const i=gestureFor(id),name=responses[i][1]
   if(air)return scene('按 B 落地，再做「'+name+'」',true)
   const key=(field.out.next||0)%responses.length===i?'按 G ':'打开动作，选'
   return scene(key+'「'+name+'」引它出来')
 }
 if(id==='rainbow_sprayer')return scene((water.active?'':'按 U 取出水枪，再')+'按 K 喷水')
 if(id==='gate_owl'){
   if(water.active)return wait('按 U 收起水枪，再用白杖')
   if(wardrobe.id==='daily')return wait('按 Y 换成礼装，再用白杖')
   if(wardrobe.accessory!=='white')return wait('按 J 在手持栏选择白杖')
   return scene(sky.rod?.active?.id==='shine'?'等星耀照亮鸟居的横梁':'按 K 施放白杖星耀')
 }
 if(id==='shadow_star_butterflies')return near(p,point.p,8.1,5)?scene('黑衣已就绪 · 留意裙摆旁的星蝶'):returning()
 if(id==='bridge_chord_bells'&&!near(p,point.p,6.81,10))return returning()
 return scene(s.hint)
}

export function trackStatus(field,p,air,finder){
 const card=field.post.current
 if(card){
   const place=field.post.place(card),issue=requirement(card,field.post.state)
   const far=place.air!==air||dist(p,place.p)>4.5
   const q=issue?wait(issue):far?scene('回到明信片上的取景点',true):ready(card.hint)
   return {name:card.title,place:card.where,card:true,...q}
 }
 const s=targets.get(field.request)
 if(!s)return
 const point=viewpoint(field,s.id)
 if(!point)return
 const entry=field.sky.town.sightings().find(e=>e.id===s.id)
 const status=progress(field,s,p,air,point,entry)
 if(finder){
   if(status.tone!=='ready'&&status.tone!=='special')status.text='目标尚未出现 · '+status.text
   else if(field.guide.finder===finder&&!field.guide.inFrame?.some(e=>e.id===s.id)){
     status.tone='aim'
     status.text=field.guide.target?.id===s.id?'点左上「对准」将目标移入画面':'点左上「换一个」选回追拍目标'
   }
 }
 return {name:s.name,place:names[s.id]||point.name,...status}
}

export class TrackBar{
 constructor(field){
   this.field=field
   this.next=0
 }
 mount(){
   const node=this.node=document.createElement('aside')
   node.id='nightTrack'
   node.setAttribute('aria-label','追拍提示')
   node.innerHTML=`<i aria-hidden="true"></i><div><b></b><small></small><p aria-live="polite"></p></div>
     <button type="button" data-track="return">回取景点</button>
     <span><kbd>P</kbd> 取景</span><button type="button" data-track="close" title="结束追拍" aria-label="结束追拍">×</button>`
   this.field.env.stage.append(node)
   this.title=node.querySelector('b')
   this.place=node.querySelector('small')
   this.status=node.querySelector('p')
   this.back=node.querySelector('[data-track=return]')
   this.key=node.querySelector('span')
   node.addEventListener('click',e=>{
     const b=e.target.closest('button[data-track]')
     if(!b||!this.field.tracking)return
     b.blur();e.stopPropagation()
     const {field}=this
     if(b.dataset.track==='close')return field.untrack()
     if(field.tea.busy||field.camera.view)return
     if(field.request)return field.visit(field.request)
     field.post.command('go',field.post.selected).catch(error=>field.tea.error(error.message))
   })
 }
 hide(){
   this.next=0
   if(this.node&&this.node.dataset.on==='1')this.node.dataset.on='0'
 }
 update(p,air,finder){
   const f=this.field,id=f.tracking
   // In photo mode the existing postcard controls already cover alignment,
   // closing and the shutter. Keep the regular sight target pinned separately.
   if(!id||finder&&(finder.minimal||f.camera.recording)||
     f.market.active||f.out.range.active||f.tea.editing||f.out.pond.active)return this.hide()
   const now=performance.now()
   if(id===this.id&&this.finder===finder&&now<this.next)return
   this.next=now+160
   this.id=id;this.finder=finder
   const status=trackStatus(f,p,air,finder)
   if(!status)return this.hide()
   if(!this.node)this.mount()
   const {name,place,tone,text,back}=status
   const key=finder?(tone==='ready'||tone==='special'?'空格':'Esc'):'P'
   const content=[name,place,tone,text,back,key].join('|')
   if(this.node.dataset.on!=='1')this.node.dataset.on='1'
   if(content===this.content)return
   this.content=content
   this.node.dataset.tone=tone
   this.title.textContent=name
   this.place.textContent=place
   this.status.textContent=text
   this.back.hidden=!back||!!finder
   this.key.hidden=!this.back.hidden||tone==='aim'
   this.key.innerHTML='<kbd>'+key+'</kbd> '+(finder?key==='Esc'?'返回':'拍摄':'取景')
 }
}
