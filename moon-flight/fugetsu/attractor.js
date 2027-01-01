import {aquarium} from '../fishing/records.js'
import {hosts,pos} from '../npc.js'
import {flat,angle,wrap,coords} from '../sim.js'
import {pairPortrait} from '../social/companion-photo.js'
import {landing} from '../social/companion-walk.js'

// A visit uses existing cast keys. Only the reward, not a second copy of the
// resident or a replacement for a custom keeper, belongs in the town ledger.
const guests=[
 ['light_fox',null,'蜷眠小光狐','耳朵动了一下。它把尾巴往身边又拢了一点。',
   '它睡着的时候，星斑的光刚好落到鼻尖上。','轻轻靠近','窗边小憩','now',{sight:'rare_guest_nap'}],
 ['ds_peeking','ds','数金鱼的大肥鱼','一、二……等一下！刚才那条又游回来了。你替我盯住它的尾巴。',
   '数清楚啦。要是每条鱼都戴一顶小帽子，就不会数重了。','帮忙数鱼','数到第三尾','point',{coins:25,snack:'seasalt_dango'}],
 ['mio_tea','kirishima-mio','躲风的雾岛澪','照片里的海上鸟居，连风向都拍下来了。先喝口热茶，等杯口的雾散了再看。',
   '听，杯沿一碰，和那天船头的铃声好像。','听澪说海风','碰杯','stand',{pose:'toast'}],
 ['arch_sketch','arch','写生的 Arch-chan','刚好借你的照片画到一半。猜猜我故意空出来的这个位置，要画谁？',
   '当然是你！等我给你的影子也点一盏小灯。','看看画册','画中留影','peace',{capsule:1}],
 ['tml_vase','tml','插花的 TML','这枝樱花弯得真好，正好朝着鱼缸。你看，小鱼把花瓣当成点心了。',
   '下回去喂樱花斑，替我数数它吐了几串泡泡吧。','一起修剪花枝','拈花回眸','promise',{bubble:'sakura'}],
 ['star_chime','star_lan','哼歌的 Star Lan','刚才飞过屋檐的是你吧？北门的风把那八声铃响都带过来了。',
   '再听一次最后那声长铃，等它落下，我们就去看加演的花火。','听听加演预告','余音与花火','rally',{coins:40,preview:'fireworks'}]
]
export const guestProfiles=Object.freeze(Object.fromEntries(guests.map(([id,model,name,line,reply,button,pose,cue,gift])=>
 [id,Object.freeze({id,model,name,line,reply,button,pose,cue,gift:Object.freeze(gift)})])))

// Caller may inject a roll for repeatable local previews. A room with no
// qualifying display stays empty. The window fox is an existing sight quest.
export function chooseGuest({fox=false,tank=[],wall=[],season,sakura=false,owned=[],blocked=[]},roll=Math.random()){
 if(fox)return 'light_fox'
 const pool=[]
 const add=(id,ok,weight=1)=>{
   if(ok&&!blocked.includes(guestProfiles[id].model))pool.push([id,weight])
 }
 add('ds_peeking',tank.length>=2,tank.some(f=>f.species==='moon')?2:1)
 add('mio_tea',wall.some(e=>e?.site==='gate'))
 add('arch_sketch',wall.some(e=>e?.site==='wish'||e?.weather==='fox_rain'))
 add('tml_vase',season==='sakura'&&sakura)
 add('star_chime',owned.includes('gold_bell_note'))
 let key=roll*pool.reduce((n,[,weight])=>n+weight,0)
 return pool.find(([,weight])=>(key-=weight)<0)?.[0]||''
}

// Alternative marks keep a newly placed decoration, the storekeeper and
// both existing cushions out of a guest's feet. The north passage stays open.
const marks={
 ds_peeking:[[84.48,9.88],[84.28,8.84],[84.01,10.67]],
 mio_tea:[[82.59,9.35],[80.12,9.32],[79.35,8.73]],
 arch_sketch:[[78.32,11.57],[78.68,10.69],[79.14,9.02]],
 tml_vase:[[82.28,11.23],[82.14,9.63],[78.43,11.09]],
 star_chime:[[78.17,11.31],[82.21,12.32],[83.23,11.63]]
}
const nearTable=[81.28,8.68,.48]
const fixed=[[77.56,9.64],[80.98,6.58],[83.12,10.54],[85.17,9.51]]
function station(w,id,others){
 for(const [x,y] of marks[id]){
   const p=landing(w.city,nearTable,[x,y,.48],others,.88)
   if(!p||flat(w.p,p)<.71||fixed.some(s=>flat(s,p)<.73))continue
   return p
 }
}
function inside(p,staying){
 const a=staying?.18:0
 return p[0]>76.93-a&&p[0]<85.82+a&&p[1]>5.18-a&&p[1]<12.98+a&&Math.abs(p[2]-.48)<.89
}

// Do not let the keeper appear to grow out of the nearer sitter's shoulder.
// Test the angular widths of both silhouettes before choosing the orbit.
function overlap(view,first,second,others){
 const bearing=p=>angle(view.p,p)
 const radius=p=>Math.atan2(.43,flat(view.p,p))*180/Math.PI
 let cost=0
 for(const i of others){
   const q=pos(i)
   if(Math.abs(first[2]-q[2])>2||flat(view.p,q)>9||i.companion)continue
   for(const p of [first,second]){
     const gap=Math.abs(wrap(bearing(p)-bearing(q)))
     cost+=Math.max(0,radius(p)+radius(q)-gap)*1.6
   }
 }
 return cost
}

export class TeaAttractor{
 constructor(world,{company,ready,welcome,release,roll=Math.random}){
   this.world=world
   this.company=company;this.loaded=ready;this.welcome=welcome;this.release=release
   this.roll=roll;this.id='';this.actor=null;this.entered=false
 }
 get current(){return guestProfiles[this.id]||null}
 get ready(){return this.id==='light_fox'||!!this.actor&&this.loaded(this.actor)}
 clear(){
   const old=this.actor
   this.id='';this.actor=null;this.w=null;this.request=false;this.entered=false
   if(old)this.release(old.id)
 }
 observe(w,{open,wall=[],fox=false,sakura=false}={}){
   if(!open||w.actor?.aboard||!inside(w.p,this.entered)){
     if(this.entered)this.clear()
     return ''
   }
   this.w=w
   if(this.entered&&!!fox===(this.id==='light_fox')){
     if(this.actor&&this.company().some(a=>a.model===this.actor.model)){
       // A newly invited companion keeps priority. Never replace the guest
       // with a fresh draw in the middle of this visit.
       this.clear();this.entered=true
     }
     return this.id
   }
   if(this.entered){this.clear();this.w=w}
   this.entered=true
   const {purse,pond}=this.world.data,others=this.company()
   const blocked=others.map(i=>i.model).filter(Boolean)
   const id=chooseGuest({fox,sakura,wall,tank:aquarium(pond),season:purse.season,owned:purse.owned,blocked},this.roll())
   if(!id||id==='light_fox')return this.id=id
   const point=station(w,id,others)
   if(!point)return ''
   this.id=id
   const {model,name,line}=this.current,[x,y,z]=point
   const actor=this.actor={id:'tea.'+id,role:'guest',rareGuest:id,model,x,y,z,yaw:null,
     name:hosts[model][0],label:name,line,size:model==='ds'?1.43:model==='tml'?1.54:1.68}
   if(id==='arch_sketch')actor.rain=wall.some(e=>e?.weather==='fox_rain')
   this.welcome(actor)
   return id
 }
 photo(tea){
   const {env,out,w}=tea
   if(!this.actor||tea.busy||tea.editing||env.inAir()||!this.ready)return false
   if(env.sky.water.active||env.sky.rod.active||env.sky.snacking||env.sky.seating?.active){
     env.say('先起身、收好水枪或等动作结束，再一起拍照。',2900)
     return false
   }
   env.close();tea.dismiss();w.stop(true);out.show()
   if(!this.actor)return false
   this.request=true
   try{
     document.querySelector('#walkHud [data-night="photo"]').click()
     return !!this.composed
   }finally{this.request=false;this.composed=false}
 }
 compose(finder){
   const {actor,w,current}=this
   if(!this.request||!actor)return
   const side=wrap(angle(w.p,pos(actor))-w.viewYaw)<0?-1:1
   const reach=this.id==='mio_tea'?.94:1.12
   const guest=pairPortrait({actor,w,side,reach,overlap,request:true,special:()=>true,profile:{pose:current.cue}},finder)
   if(guest){
     const d=wrap(angle(w.p,pos(guest))-finder.base.cam.yaw)
     guest.photoSide=d<0?-1:1
     if(this.id==='mio_tea'){
       const {cam,walk}=finder.base
       // At a 57° turn the pilot's cup is 33 cm to the side, 16 cm
       // closer to the camera. Add the visitor's reach and both rims.
       const others=walk.figures.filter(i=>i.id!==guest.id&&!i.companion)
       const mark=coords(w.p,cam.yaw,-.163,.764*guest.photoSide)
       const p=landing(w.city,w.p,mark,others,.71)
       if(p&&Math.abs(p[2]-w.p[2])<.012){
         ;[guest.x,guest.y,guest.z]=p
         walk.companionPortrait=p
       }
       guest.toastYaw=wrap(cam.yaw+180-guest.photoSide*57)
       if(cam.fov===43&&cam.span>3.2&&['16:9','3:2'].includes(finder.format)){
         cam.fov=finder.fov=39
       }
     }
     this.composed=true
   }
   return guest
 }
}
