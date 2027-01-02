// Pigments for the river bobber, the sky spool and the workbench share
// one swatch. The timing and the gold hit ring always use their own colours.
const linear=hex=>hex.slice(1).match(/../g).map(b=>Math.pow(parseInt(b,16)/255,2.2)*2)
const designs=[
 ['reed','竹影',0,'初来月读','朱漆竹节，米白丝线。','竹',['#3e3545','#9c4e35','#fb634c'],()=>true],
 ['tea','樱吹雪',50,'打烊一次深夜茶席','樱粉竿梢，竿尾系一朵落樱。','樱',['#8d3755','#ffc1d4','#ff91b7'],w=>w.teahouse?.nights>0],
 ['duet','星桥',70,'获得一枚演出印章','深蓝漆竿，细银线上缀着舞台的星。','星',['#484994','#8fdbff','#a1b4ff'],w=>w.rhythm?.stamps>0],
 ['fox','狐火',90,'点亮八之灯','绯红竿节，紫藤色流苏下藏着狐灯。','狐',['#a5382e','#ffb161','#da92ff'],w=>w.alley?.clears>0]
]
export const finishes=designs.map(([id,name,cost,goal,note,seal,swatch,ready])=>{
 const [grip,tip,gem]=swatch.map(linear)
 return {id,name,cost,goal,note,seal,swatch,ready,grip,tip,gem}
})
export const rodDesign=id=>finishes.find(c=>c.id===id)
const base=Object.freeze({owned:Object.freeze([]),active:'reed',seq:0})
export const wardrobe=p=>p.tackle?.rods||base
export function checkRods(raw,fail){
 if(raw===undefined)return {}
 const {owned,active,seq}=raw||{}
 if(!Array.isArray(owned)||!owned.length||owned.length>=finishes.length||new Set(owned).size!==owned.length||
    owned.some(id=>!rodDesign(id)?.cost)||active!=='reed'&&!owned.includes(active)||
    !Number.isSafeInteger(seq)||seq<owned.length)fail()
 return {rods:{owned:owned.slice(),active,seq}}
}
export function stepRods(p,{op,id,seq}){
 const w=wardrobe(p),style=rodDesign(id)
 if(!style||w.seq!==seq||w.active===id||seq===Number.MAX_SAFE_INTEGER)return
 const has=style.cost===0||w.owned.includes(id)
 // An obsolete switch must never turn into a purchase on another save.
 if(op!==(has?'wearRod':'buyRod'))return
 return {owned:has?w.owned:[...w.owned,id],active:id,seq:seq+1}
}
