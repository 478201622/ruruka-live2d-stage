import {heading} from '../nightui.js'
import {flat} from '../sim.js'
import {timeLabel} from '../album.js'
import {seasons} from '../atmosphere/seasons.js'
import {wallSpot,hitWall,stillInfo} from './photo-wall.js'
import {roster} from '../social/souvenirs.js'

const button=(cmd,label,primary=false)=>`<button type="button" class="${primary?'smallGold':'smallBtn'}" data-wall="${cmd}">${label}</button>`
const pageSize=9
export class WallMenu{
 constructor(out,photos){
   this.out=out
   this.env=out.env
   this.tea=out.tea
   this.w=out.trip
   this.photos=photos
   this.serial=0
   this.urls=[]
   this.dialog=document.getElementById('nightPage')
   this.env.sky.wall.mount(photos)
   this.env.root.addEventListener('click',e=>{
     const b=e.target.closest('button[data-wall]')
     if(!b||b.disabled||this.busy||this.tea.busy)return
     b.blur();e.stopPropagation()
     this.command(b.dataset.wall).catch(err=>this.tea.error(err.message))
   })
 }
 get ids(){return this.tea.world.data.wallPhotos}
 get active(){return this.dialog.open&&this.dialog.dataset.tab==='wall'}
 near(){
   const p=this.w.p
   if(!this.tea.open||this.tea.editing||this.w.actor.aboard||Math.abs(p[2]-wallSpot.p[2])>.8)return null
   if(p[0]>85.96||p[1]<4.15||p[1]>6.94||p[0]<82.5)return null
   return wallSpot
 }
 hit(eye,ray,depth){
   if(this.tea.editing||!this.tea.open||flat(this.w.p,wallSpot.p)>5.6)return false
   const i=hitWall(eye,ray,depth)
   if(i<0)return false
   if(!this.near())this.arrive()
   if(i>=6){
     this.tea.friends.companion.desk.shelf(roster[i-6])
     return true
   }
   return this.act(i)
 }
 arrive(){
   const {env,w,out,tea}=this
   if(env.inAir())env.enterWalk()
   env.close();tea.dismiss();out.hideTray()
   env.sky.seating.cancel()
   w.place([83.23,6.79],76)
   w.landing=null;w.pitch=-21;w.range=2.45;w.watchFrom=w.p.slice()
   out.seal.hidden=true
   tea.greeted=tea.host
   out.show()
   env.say('点相框挂照片，点下方的信物回看同行故事。',3300)
 }
 act(i){
   if(!this.near()||this.w.destination)return false
   if(this.busy||this.tea.busy)return true
   this.tea.dismiss();this.out.hideTray()
   this.command(Number.isInteger(i)?'pick:'+i:'wall').catch(e=>this.tea.error(e.message))
   return true
 }
 release(){
   this.serial++
   for(const u of this.urls)URL.revokeObjectURL(u)
   this.urls=[]
   this.selection=null
 }
 mount(body){
   this.release()
   this.env.page('wall',heading('風月間 · 留影','close','照片墙与祭典日历')+`<section class="wallDesk">${body}</section><p class="fuError" role="status"></p>`)
   return this.serial
 }
 frame(node,e,prefix,tag){
   if(e){
     const url=URL.createObjectURL(e.thumb)
     this.urls.push(url)
     const img=new Image()
     img.alt=e.where||'相册中的照片'
     img.src=url
     node.append(img)
   }
   const text=document.createElement('span')
   text.textContent=prefix
   node.append(text)
   if(tag)node.title=tag
 }
 async wall(note=''){
   const {outdoor,season}=this.tea.world.data.purse
   const ids=this.ids
   const stamp=this.mount(`<div class="wallTop"><div><h3>把喜欢的瞬间带回茶室</h3>
    <p>选一个相框，从相册挂上照片。选已上墙的照片可交换位置。</p></div>${button('shoot','去拍照')}</div>
    <div class="wallGrid">${ids.map((_,i)=>`<button type="button" data-wall="pick:${i}"></button>`).join('')}</div>
    <div class="wallAlmanac"><b>祭典日历</b>${seasons.map(q=>`<button type="button" class="smallBtn" data-wall="season:${q.id}" aria-pressed="${q.id===season}" title="${q.note}">${q.name}</button>`).join('')}</div>
    <p>${seasons.find(q=>q.id===season).note} 免费换季，已有藏品保留。</p>
    <div class="wallBottom"><span>${outdoor.bottles?'架上的星砂瓶 · 已收集 '+outdoor.bottles+' 瓶':'在东岸拾齐五枚星砂，瓶子会摆上木架。'}</span>
    <button type="button" class="lotBtn" data-play="shore">去东岸</button></div>
    <p class="wallTip" role="status">${note||'相框只引用本机相册。取下会保留原片，删除原片后可重新选图。'}</p>`)
   const entries=await Promise.all(ids.map(id=>id?this.photos.get(id).catch(()=>null):null))
   if(stamp!==this.serial||!this.active)return
   this.dialog.querySelectorAll('.wallGrid button').forEach((b,i)=>{
     const e=stillInfo(entries[i])?entries[i]:null
     this.frame(b,e,'0'+(i+1)+'　'+(e?e.where||'月读漫步':ids[i]?'原片已移除':'＋ 选一张照片'),e?timeLabel(e):'从相册选择')
   })
 }
 async pick(i,start=0){
   if(!Number.isInteger(i)||i<0||i>=6)return
   const ids=this.ids,before=ids[i]
   const stamp=this.mount(`<div class="wallTop"><div><h3>相框 0${i+1} · 从相册选择</h3>
    <p>支持横拍和竖拍。录像与临时照片留在相册里。</p></div>${before?button('take','取下'):''}${button('wall','返回照片墙')}</div>
    <div class="wallGrid wallPicker"></div><div class="wallBottom" role="status">正在翻相册…</div>`)
   const {items,failed}=await this.photos.all()
   if(stamp!==this.serial||!this.active)return
   const all=items.filter(e=>stillInfo(e))
   const photos=all.slice(start,start+pageSize)
   this.selection={i,before,photos,start}
   const grid=this.dialog.querySelector('.wallGrid')
   photos.forEach((e,n)=>{
     const b=document.createElement('button'),loc=ids.indexOf(e.id)
     b.dataset.wall='hang:'+n
     b.disabled=loc===i
     const caption=loc===i?'已挂在这里':loc<0?e.where||'月读漫步':(before?'对调':'移来')+' · 相框 0'+(loc+1)
     this.frame(b,e,caption,timeLabel(e)+' · '+e.w+' × '+e.h)
     grid.append(b)
   })
   const nav=this.dialog.querySelector('.wallBottom')
   nav.innerHTML=all.length?(start>0?button('prev','上一页'):'')+
    `<span>${1+Math.floor(start/pageSize)} / ${Math.ceil(all.length/pageSize)} 页　·　共 ${all.length} 张</span>`+
    (start+photos.length<all.length?button('next','下一页'):''):
    `<span>${failed?'暂时打不开本地相册。':'还没有可上墙的照片。按 P 取景，快门拍下一张。'}</span>${button('shoot','去拍照',true)}`
 }
 async command(code){
   const [action,arg]=code.split(':')
   if(!this.tea.open)return this.tea.run('home')
   if(action==='jump')return this.arrive()
   if(!this.near())return
   if(action==='wall')return this.wall()
   if(action==='pick')return this.pick(Number(arg))
   if(action==='shoot'){
     this.env.close()
     return this.env.shoot()
   }
   const choice=this.selection
   if(action==='prev'||action==='next'){
     if(choice)return this.pick(choice.i,Math.max(0,choice.start+(action==='prev'?-pageSize:pageSize)))
     return
   }
   this.busy=true
   try{
     if(action==='season'){
       if(!seasons.some(s=>s.id===arg)||this.tea.world.data.purse.season===arg)return
       if(await this.tea.commit({type:'purse',op:'season',id:arg})&&this.active)return this.wall('已翻到'+seasons.find(q=>q.id===arg).name+'，夜市与风物也跟着变了。')
       return
     }
     if(!choice||!['hang','take'].includes(action))return
     const {i,before,photos}=choice,id=action==='take'?'':photos[Number(arg)]?.id
     if(action==='hang'&&(!id||!stillInfo(await this.photos.get(id))))return this.wall('相册有变化，请重新选一张。')
     if(!this.active||choice!==this.selection)return
     const saved=await this.tea.commit({type:'wall',index:i,before,photoId:id})
     if(saved)this.env.sound.play('pin')
     if(this.active)return this.wall(!saved?'照片墙已有变化，请再选一次。':id?'已挂好。关掉相册就能在东墙看到这张照片。':'已取下，照片仍在相册里。')
   }finally{this.busy=false}
 }
}
