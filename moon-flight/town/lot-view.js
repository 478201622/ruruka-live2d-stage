import {charm} from '../trinkets/art.js'
import {bySeason} from '../atmosphere/seasons.js'
import {catalog,byId,slots,canUse,outfitHint,machine,remaining,dyes} from '../trinkets/catalog.js'
import {dailySign,missingVeil,signCost,CAPSULE_COST,bonus,signs} from '../stalls/omikuji.js'
import {handOrder,obscuringHand} from './track-hand.js'

const labels={fortune:'おみくじ処',capsule:'星軌ガチャ',snack:'甘味屋台・月見亭'}
const rank=s=>s.id==='gentle'?'ゆる吉':s.rank
const effects={
 great:'落樱 · 稀有动作频率 +25%',
 lucky_fair:'摊位与放生谢礼 +20%',
 lucky_photo:'风物志抓拍分数 +10%',
 medium:'滑翔更轻 · 铃圈 +20%',
 small:'免费小吃券 ×1',
 gentle:'喂鱼或小憩 +15 星币'
}
const stamp=(id)=>`<i class="lotSymbol" aria-hidden="true">${charm(id)}</i>`
export const lotButton=(key,label,kind='',off=false)=>`<button type="button" class="lotBtn ${kind}" data-lot="${key}"${off?' disabled':''}>${label}</button>`
const tag=(id,label,heading)=>`<span class="lotStat">${stamp(id)}<span>${label}</span><b>${heading}</b></span>`
const status=(s,p)=>s.id==='gentle'&&p.lot.tipped?'喂鱼或小憩谢礼已收下，+15 星币':s.detail
const book=(label='配饰图鉴')=>lotButton('book',label,'lotPlain')
const price=p=>p.capsule?'扭蛋券 ×'+p.capsule:CAPSULE_COST+' 星币'
const fee=p=>signCost(p)?'再求一签 · '+signCost(p)+' 星币':'今日首签免费'
export const milestones=p=>{
 const missing=missingVeil(p)
 return missing?'再抽 '+missing+' 次内必得暗纱星纹眼饰':'黑衣眼饰已收录'
}
const rule='未集齐前，优先获得未收藏的配饰。'
export function marketTiles(p){
 return ['fortune','capsule','snack'].map(k=>{
  const quote=k==='fortune'?fee(p):k==='capsule'?price(p):p.snack?'小吃券 ×'+p.snack:'18 星币起'
  const desc=k==='fortune'?'摇一支签，看看今晚的运势。':k==='capsule'?'转动手柄，开出新配饰。':'买一份边走边吃，再带一份送人。'
  return `<button type="button" class="gameTile lotTile" data-lot="go:${k}">
    ${stamp(k)}<div><small>${quote}　›</small><strong>${labels[k]}</strong><span>${desc}</span></div></button>`
 }).join('')
}
export function mapLinks(p){
 return `<div class="marketMap">${['fortune','capsule','snack'].map(k=>lotButton('go:'+k,
   stamp(k)+labels[k]+(k==='fortune'&&!signCost(p)?' · 免费':k==='capsule'&&p.capsule?' · 有券':k==='snack'&&p.snack?' · 有券':''),'lotPlace')).join('')}</div>`
}
export function ticketRow(p,air=false){
 const s=dailySign(p),spin=p.capsule?'兑扭蛋 ×'+p.capsule:'去扭蛋',eat=p.snack?'兑小吃 ×'+p.snack:'买小吃'
 const route=air?'go:':'walk:'
 return `<div class="lotTickets">${lotButton(route+'fortune',s?rank(s)+' · '+s.title:'今日免费签','lotTrip')}
    ${lotButton(route+'capsule',spin,'lotTrip')}${lotButton(route+'snack',eat,'lotTrip')}
    ${book('配饰图鉴 '+catalog.filter(t=>p.owned.includes(t.id)).length+'/18')}${lotButton('trail','风铃道','lotTrip')}</div>`
}
function slip(s,p){
 return `<div class="lotPaper">
   <div class="lotRank"><span lang="ja">${rank(s)}</span><b>${s.title}</b></div>
   <p>「${s.line}」</p><small>${status(s,p)}</small>
   <i>${p.lot.day.replaceAll('-',' · ')}　夜签</i>
 </div>`
}
function signPage(p,won){
 const s=dailySign(p),cost=signCost(p),short=p.coins<cost
 const welcome=`<div class="lotFigure">${stamp('fortune')}</div>
   <h3>今夜，抽支什么签？</h3>
   <p>点一下眼前的签筒，或按 <kbd>E</kbd> 摇签。</p>
   <div class="lotOdds">${signs.map(t=>`<span><b>${t.weight}%</b>${rank(t)} · ${t.title}<small>${effects[t.id]}</small></span>`).join('')}</div>`
 const note=s?'每天首签免费，重抽会替换今天的运势。':'六种好签，运势持续到本地午夜。'
 const side=s?.id==='medium'?lotButton('trail','去飞风铃道'):s?.id==='lucky_photo'?lotButton('wild','打开风物志'):
   s?.id==='lucky_fair'?lotButton('range','去射靶赚星币'):s?.id==='small'?lotButton('walk:snack','步行去兑小吃'):s?.id==='gentle'&&!p.lot.tipped?lotButton('tank','去风月间'):s?.id==='great'?book('查看落樱脚印'):lotButton('walk:capsule','去扭蛋机')
 return `<section class="lotBody${won?' lotUnfold':''}">${s?slip(s,p):welcome}
   <small class="lotRule">${short?'星币不足，明天首签仍免费。':note}</small>
   <div class="lotActions">${short?lotButton('pond','放生金鱼赚星币','lotPrimary'):lotButton('sign',cost?fee(p):'摇签 · 免费','lotPrimary')}
    ${won?lotButton('leave','收好 <kbd>E</kbd>'):side}</div>
   ${won?side:''}</section>`
}
function wheel(p){
 const missing=remaining(p),n=machine.length-missing.length
 const season=bySeason[p.season],featured=missing.find(t=>t.id===season?.prize)
 const hint=featured&&missingVeil(p)!==1?season.name+' · '+featured.name+'权重翻倍':'点机身或转动手柄，抽一枚扭蛋。'
 const marks=machine.map(t=>`<i class="${p.owned.includes(t.id)?'lit':''}"></i>`).join('')
 return `<div class="lotFigure">${stamp('capsule')}</div>
   <h3>${missing.length?'转动星轨，遇见新饰品':'星轨系列已集齐'}</h3>
   <p>${missing.length?hint:'再转一圈，获得染色贴纸、小吃券或星币袋。'}</p>
   <div class="lotTrack">${marks}</div>
   <div class="lotStatus"><span>扭蛋收藏 <b>${n} / ${machine.length}</b></span>${book('查看奖池')}</div>
   <small class="lotRule">${missing.length?milestones(p)+'。'+rule:'集齐后不再发放重复饰品。'}</small>`
}
function unveil(p,form){
 const id=p.lot.last,item=byId[id],ink=dyes[id]
 const name=item?.name||ink&&ink+'染色贴纸'||(id==='coins'?'星币礼袋':'小吃免费券')
 const info=item?.desc||ink&&'为已装备饰品的细节点上新颜色。'||(id==='coins'?'收下了 '+(50+bonus(p,50))+' 枚星币。':'到祭典小吃摊，任选一份。')
 const kind=item?slots[item.slot]+' · '+outfitHint(item):'星轨珍藏'
 const action=item?lotButton('wear:'+id,canUse(item,form)?'立即穿戴':'换装并穿戴','lotPrimary'):
   ink?lotButton('dye:'+id,'换上新颜色','lotPrimary'):id==='snack'?lotButton('walk:snack','步行去小吃摊','lotPrimary'):book()
 return `<div class="lotUnfold"><div class="lotFigure celebrate">${stamp(id==='snack'?'snack':id)}</div>
   <div class="lotKind">✦　${kind}　✦</div><h3>${name}</h3><p>${info}</p>
   <div class="lotActions">${action}${lotButton('leave','收好 <kbd>E</kbd>')}</div></div>`
}
function spinPage(p,won,form){
 if(won)return `<section class="lotBody">${unveil(p,form)}
   <div class="lotStatus lotAgain">${book()}${lotButton('again','回到扭蛋机','lotPlain')}</div></section>`
 const ticket=!!p.capsule,can=p.coins>=CAPSULE_COST
 return `<section class="lotBody">${wheel(p)}
    <div class="lotActions">${ticket?lotButton('spin:capsule','用扭蛋券 ×1','lotPrimary'):''}
      ${ticket||can?lotButton('spin:coins','投 '+CAPSULE_COST+' 星币',ticket?'':'lotPrimary',!can):lotButton('range','去射靶赢扭蛋券','lotPrimary')}</div>
    <small class="lotRule">${ticket?'点击机身默认用券，不扣星币。':'射靶上排左侧的代用币可以换一抽。'}</small></section>`
}
export function lotPanel(k,p,phase,form,warning){
 const waiting=phase==='opening',won=phase==='won'
 const words=k==='fortune'?['摇签中','请等签枝落下。']:['扭蛋出仓','星星滚下来了，看看里面是什么。']
 return `<header><span>星願夜市 · ${k==='fortune'?'今日运势签':'配饰扭蛋机'}</span><h2 lang="ja">${labels[k]}</h2>${lotButton('leave','离开 <kbd>Esc</kbd>','lotPlain')}</header>
   <div class="lotBalance">${tag('coins','星币',p.coins)}${k==='capsule'?tag('capsule','扭蛋券',p.capsule):tag('fortune','今日求签',dailySign(p)?p.lot.today:0)}</div>
   ${waiting?`<div class="lotBody lotWaiting"><div class="lotOrbit"></div><h3>${words[0]}</h3><p>${words[1]}</p></div>`:
     k==='fortune'?signPage(p,won):spinPage(p,won,form)}
   <small class="lotNote" role="status">${warning?'进度仅本页保留，请记得导出。':''}</small>`
}
export function revealHand(m,id){
 const {tea,sky,env,data:p}=m,{wardrobe,water}=sky,t=byId[id]
 if(t?.slot!=='hand'||id!==p.hand||!p.owned.includes(id)||id==='mint_cone'||!canUse(t,wardrobe.id))return
 if(tea.busy||wardrobe.pending||sky.rod?.active||sky.snacking||m.out?.range?.active)
   return m.tell('等手上的动作完成，再展示配饰。')
 water.stow()
 wardrobe.showHand(id)
 m.leave()
 env.close()
 const land=env.inAir()&&id!=='glow_pinwheel'
 env.say(land?'已选中'+t.name+'，按 B 落地展示。':'已展示'+t.name+' · 按 P 取景。',3100)
}
export function collectionPage(tea,current='head'){
 const p=tea.world.data.purse,form=tea.env.sky.wardrobe.id
 const group=Object.hasOwn(slots,current)||current==='pool'?current:'head'
 const part=group==='pool'?machine:catalog.filter(t=>t.slot===group)
 const counts=part.filter(t=>p.owned.includes(t.id)).length
 const tabs=Object.entries({...slots,pool:'扭蛋池'}).map(([id,name])=>lotButton('page:'+id,name,id===group?'lotPrimary':'')).join('')
 const cards=part.map(t=>{
  const {id,name,slot}=t,got=p.owned.includes(id),worn=p[slot]===id,cone=id==='mint_cone'
  const from=[t.capsule?'扭蛋':'',t.from].filter(Boolean).join(' · ')
  const blocked=worn&&slot==='hand'&&obscuringHand(tea)
  const land=slot==='hand'&&id!=='glow_pinwheel'&&tea.env.inAir?.()
  const hint=worn?(!canUse(t,form)?'换回对应造型可见':blocked?'暂被「'+blocked+'」遮挡':land?'已装备 · 按 B 落地展示':'已装备'):got?outfitHint(t):from
  const control=cone?lotButton('go:snack','买一份'):blocked?
   lotButton('reveal:'+id,land?'收起后落地看':'收起并展示','lotPrimary'):got?lotButton('wear:'+id,worn?'收起':canUse(t,form)?'装备':'换装并戴上',worn?'':'lotPrimary'):
   t.capsule?lotButton('go:capsule','去抽取','lotPlain'):id==='gold_bell_note'?lotButton('trail','去穿铃','lotPlain'):
     id==='instant_cam'?lotButton('cards','去寻景','lotPlain'):id==='sparkler_stick'?lotButton('go:snack','送小吃','lotPlain'):
     id==='sakura_step'?lotButton('go:fortune','去求签','lotPlain'):t.slot==='aura'?lotButton('wild','看风物','lotPlain'):''
  return `<li data-charm="${id}" class="${got?'found':''}${worn?' worn':''}">${stamp(id)}<div><b>${name}</b>
    <small>${hint}</small>${group!=='pool'?' <p>'+t.desc+'</p>':''}</div>${control}</li>`
 }).join('')
 const palette=p.lot.dyes.map(id=>lotButton('dye:'+id,(p.lot.dye===id?'✓ ':'')+dyes[id])).join('')
 return `<section class="lotCollection">
  <nav>${tabs}<b>${counts} / ${part.length}</b></nav>
  ${group==='hand'||group==='pool'?`<div class="handOrder">展示顺序　${handOrder}　<span>暂时收起会保留小吃和鱼袋。</span></div>`:''}
  <ul data-tab="${group}">${cards}</ul>
  <footer>${palette?`<span>染色贴纸</span>${lotButton('dye:','原色')}${palette}`:`<span>${milestones(p)} · 集齐扭蛋池后可抽染色贴纸</span>`}
   ${lotButton('go:capsule','去扭蛋机','lotPrimary')}</footer></section>`
}
