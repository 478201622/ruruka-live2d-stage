// Each rod catch is an individual. A paper-net goldfish still belongs to the
// original ledger, even if it is resting in a spare bowl during a tank swap.
export const kinds=Object.freeze({
 petal:{name:'花瓣旋鲤',spot:'花瓣下',min:16,range:10,thanks:32,mark:'雪花'},
 lantern:{name:'红提灯锦鲤',spot:'灯影边',min:27,range:15,thanks:48,mark:'金星'}
})
export const basketSize=6
const valid=(kind,seed)=>typeof kind==='string'&&Object.hasOwn(kinds,kind)&&Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff
export function makeFish(n,kind,seed){
 const c=kinds[kind]
 return {id:'line-'+n,kind,seed,species:kind,name:c.name,cm:c.min+Math.floor(seed/3)%c.range,
   mark:1+seed%3,where:'creel',called:false,echo:0}
}
export const pattern=f=>['','一','两','三'][f.mark]+(f.kind==='lantern'?'颗':'朵')+kinds[f.kind].mark
export const label=f=>f.name+' · '+f.cm+' cm · '+pattern(f)
export const quote=f=>kinds[f.kind].thanks
const list=p=>p.angling?.fish||[]
export const byId=(p,id)=>list(p).find(f=>f.id===id)
export const creel=p=>list(p).filter(f=>f.where==='creel')
export const residents=p=>list(p).filter(f=>f.where==='tank')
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
 return {...p,tank:aquarium(p),river}
}
export function nextSeed(p,kind,seed){
 const last=list(p).findLast(q=>q.kind===kind)
 return last?.mark===seed%3+1?seed===0xffffffff?seed-1:seed+1:seed
}
export function checkLine(raw,readLegacy,open,slots,river){
 const fail=()=>{throw Error('垂钓记录或鱼篓有误，已保留当前世界')}
 if(!raw||raw.v!==1||!Array.isArray(raw.fish)||!raw.fish.length||
    !Array.isArray(raw.spare)||raw.spare.length>4||(!open&&raw.spare.length))fail()
 const spare=Array.from(raw.spare,readLegacy)
 let count=0
 const fish=Array.from(raw.fish,(f,i)=>{
   if(!f||!valid(f.kind,f.seed)||f.id!=='line-'+(i+1)||!['creel','river','tank'].includes(f.where)||
     typeof f.called!=='boolean'||f.called&&f.where!=='river'||!Number.isInteger(f.echo)||f.echo<0||f.echo>3||
     !open&&(f.where==='tank'||f.echo))fail()
   if(f.where==='tank'&&--slots<0||f.where==='creel'&&++count>basketSize)fail()
   return {...makeFish(i+1,f.kind,f.seed),where:f.where,called:f.called,echo:f.echo}
 })
 const ledger={v:1,fish,spare}
 if(raw.lastRelease!==undefined){
   if(!fish.some(q=>q.id===raw.lastRelease&&q.where==='river')&&river.at(-1)?.id!==raw.lastRelease)fail()
   ledger.lastRelease=raw.lastRelease
 }
 return ledger
}
export function stepLine(p,ev,open,capacity){
 const {op,id,seq,kind,seed,replace,taps}=ev
 const a=p.angling||{v:1,fish:[],spare:[]}
 const next=(fish,fields={})=>({...p,angling:{...a,fish},...fields})
 if(op==='land'){
   if(seq!==a.fish.length||!valid(kind,seed)||creel(p).length>=basketSize)return p
   return next([...a.fish,makeFish(seq+1,kind,nextSeed(p,kind,seed))])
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
 if(op==='letGo'){
   if(f.where!=='creel')return p
   const result=update({where:'river'})
   result.angling.lastRelease=id
   return result
 }
 if(!open)return p
 if(op==='knock')return f.where==='tank'&&Number.isInteger(taps)&&taps>0&&taps<=3&&f.echo!==taps?update({echo:taps}):p
 if(op==='basket')return f.where==='tank'&&creel(p).length<basketSize?update({where:'creel'}):p
 if(op!=='stock'||f.where!=='creel')return p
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
