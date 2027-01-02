// Each rod catch is an individual. A paper-net goldfish still belongs to the
// original ledger, even if it is resting in a spare bowl during a tank swap.
import {spendBait} from './collection.js'
import {species,distribution,baits,roofIds,characteristics} from './catalog.js'
import {bySky} from '../atmosphere/weather.js'
import {bySeason} from '../atmosphere/seasons.js'

export const kinds=Object.freeze({
 petal:{name:'花瓣旋鲤',spot:'花瓣下',min:16,range:10,thanks:32,mark:'雪花'},
 lantern:{name:'红提灯锦鲤',spot:'灯影边',min:27,range:15,thanks:48,mark:'金星'}
})
export const basketSize=6
const valid=(kind,seed)=>typeof kind==='string'&&Object.hasOwn(species,kind)&&Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff
// Reconstruct every attribute from the roll and the original conditions.
// Old v1 fish have no source and keep their original length and markings.
function readSource(kind,value){
 if(value===undefined)return Object.hasOwn(kinds,kind)?undefined:null
 if(!value||typeof value!=='object')return null
 const {mode,site,z=0,weather,season,snow=false,wind=false,bait='dango'}=value
 if(![mode,site,weather,season,bait].every(v=>typeof v==='string')||
   !Object.hasOwn(bySky,weather)||!Object.hasOwn(bySeason,season)||!Object.hasOwn(baits,bait)||
   !Number.isFinite(z)||z<0||z>88||typeof snow!=='boolean'||typeof wind!=='boolean'||
   mode==='net'&&site!=='sky'&&!roofIds.includes(site))return null
 const source={mode,site,z,weather,season,snow,wind,bait}
 return distribution(source).some(c=>c.kind===kind)?source:null
}
export function makeFish(n,kind,seed,source){
 const c=species[kind]
 const f={id:'line-'+n,kind,seed,species:kind,name:c.name,...characteristics(kind,seed,source),
   mark:1+seed%3,where:'creel',called:false,echo:0}
 if(source)f.source=source
 return f
}
const counters={樱花:'朵',雪花:'朵',霜花:'朵',樱瓣:'片',云团:'朵',风铃:'枚',弦月:'弯',丝光:'道',水珠:'滴',雨点:'滴',星云:'团',虹纹:'道',枫火:'簇',狐火:'簇',幽焰:'簇'}
export const pattern=f=>['','一','两','三'][f.mark]+(counters[species[f.kind].mark]||'颗')+species[f.kind].mark
export const label=f=>f.name+' · '+f.cm+' cm · '+pattern(f)
export const quote=f=>kinds[f.kind]?.thanks??species[f.kind].coins
const list=p=>p.angling?.fish||[]
export const byId=(p,id)=>list(p).find(f=>f.id===id)
export const creel=p=>list(p).filter(f=>f.where==='creel')
export const cups=p=>list(p).filter(f=>f.where==='cup')
export const cup=p=>list(p).find(f=>f.where==='cup')
export const residents=p=>list(p).filter(f=>f.where==='tank')
export const atHome=f=>f?.where==='tank'||f?.where==='cup'
export const atGlass=p=>list(p).filter(atHome)
export function releasedLine(p){
 const fish=list(p).filter(f=>f.where==='river')
 // A fish that lived in the tea house may be older than the others.
 const i=fish.findIndex(f=>f.id===p.angling?.lastRelease)
 if(i>=0&&i!==fish.length-1)fish.push(...fish.splice(i,1))
 return fish
}
export function latestRelease(p){
 const id=p.angling?.lastRelease
 if(id)return byId(p,id)||p.river.find(f=>f.id===id)
 return list(p).findLast(f=>f.where==='river')||p.river.at(-1)
}
export const aquarium=p=>p.angling?[...p.tank,...residents(p)]:p.tank
export const totalCaught=p=>p.seq+list(p).length
export function scenePond(p){
 if(!p.angling)return p
 const rod=releasedLine(p),paper=p.river
 const river=latestRelease(p)?.kind?[...paper,...rod]:[...rod,...paper]
 return {...p,tank:aquarium(p),cup:cup(p),...(p.display>=3?{stars:cups(p)}:{}),river}
}
export function nextSeed(p,kind,seed){
 const last=list(p).findLast(q=>q.kind===kind)
 return last?.mark===seed%3+1?seed%3===2||seed===0xffffffff?seed-1:seed+1:seed
}
export function checkLine(raw,readLegacy,open,slots,river,maxSky=1,maxWater=4){
 const fail=()=>{throw Error('垂钓记录或鱼篓有误，已保留当前世界')}
 if(!raw||raw.v!==1||!Array.isArray(raw.fish)||!raw.fish.length||
    !Array.isArray(raw.spare)||raw.spare.length>maxWater||(!open&&raw.spare.length))fail()
 const spare=Array.from(raw.spare,readLegacy)
 let count=0,cups=0
 const fish=Array.from(raw.fish,(f,i)=>{
   if(!f||!valid(f.kind,f.seed)||f.id!=='line-'+(i+1)||!['creel','river','tank','cup','sold'].includes(f.where)||
     typeof f.called!=='boolean'||f.called&&f.where!=='river'||!Number.isInteger(f.echo)||f.echo<0||f.echo>3||
     !open&&(f.where==='tank'||f.where==='cup'||f.echo))fail()
   const source=readSource(f.kind,f.source)
   if(source===null||f.where==='cup'&&(species[f.kind].realm!=='sky'||++cups>maxSky)||
      f.where==='tank'&&species[f.kind].realm!=='water')fail()
   if(f.where==='tank'&&--slots<0||f.where==='creel'&&++count>basketSize)fail()
   return {...makeFish(i+1,f.kind,f.seed,source),where:f.where,called:f.called,echo:f.echo}
 })
 const ledger={v:1,fish,spare}
 if(raw.lastRelease!==undefined){
   if(!fish.some(q=>q.id===raw.lastRelease&&q.where==='river')&&river.at(-1)?.id!==raw.lastRelease)fail()
   ledger.lastRelease=raw.lastRelease
 }
 return ledger
}
export function stepLine(p,ev,open,capacity,maxSky=1){
 const {op,id,seq,kind,seed,replace,taps}=ev
 const a=p.angling||{v:1,fish:[],spare:[]}
 const next=(fish,fields={})=>({...p,angling:{...a,fish},...fields})
 if(op==='land'){
   if(seq!==a.fish.length||!valid(kind,seed)||creel(p).length>=basketSize)return p
   const source=readSource(kind,ev.source)
   if(source===null)return p
   if(source?.wind&&!p.tackle?.wind||source?.snow&&!p.tackle?.snow)return p
   const paid=spendBait(p,source?.bait)
   if(!paid)return p
   return next([...a.fish,makeFish(seq+1,kind,nextSeed(p,kind,seed),source)],paid===p?{}:{tackle:paid.tackle})
 }
 if(op==='recover'){
   const bag=a.spare.find(f=>f.id===id)
   if(!open||!bag||p.bag)return p
   return {...p,bag,angling:{...a,spare:a.spare.filter(f=>f!==bag)}}
 }
 const f=byId(p,id)
 if(!f)return p
 const update=fields=>next(a.fish.map(q=>q===f?{...f,...fields}:q))
 if(op==='recall')return f.where==='river'&&!f.called?update({called:true}):p
 if(op==='sell')return f.where==='creel'?update({where:'sold'}):p
 if(op==='letGo'){
   if(f.where!=='creel')return p
   const result=update({where:'river'})
   result.angling.lastRelease=id
   return result
 }
 if(!open)return p
 const housed=atHome(f)
 if(op==='knock')return housed&&Number.isInteger(taps)&&taps>0&&taps<=3&&f.echo!==taps?update({echo:taps}):p
 if(op==='basket')return housed&&creel(p).length<basketSize?update({where:'creel'}):p
 if(f.where!=='creel')return p
 if(op==='cup'&&f.realm==='sky'){
   const stars=cups(p)
   if(stars.length<maxSky)return replace?p:update({where:'cup'})
   const old=stars.find(f=>f.id===replace)
   if(!old)return p
   return next(a.fish.map(q=>q===f?{...q,where:'cup'}:q===old?{...q,where:'creel'}:q))
 }
 if(op!=='stock'||f.realm!=='water')return p
 const current=aquarium(p)
 if(current.length<capacity)return replace?p:update({where:'tank'})
 const old=current.find(q=>q.id===replace)
 if(!old)return p
 const result=next(a.fish.map(q=>q===f?{...q,where:'tank'}:q===old?{...q,where:'creel'}:q))
 if(!old.kind){
   if(p.bag&&a.spare.length>=capacity)return p
   result.tank=p.tank.filter(q=>q!==old)
   if(!p.bag)result.bag=old
   else result.angling.spare=[...a.spare,old]
 }
 return result
}
