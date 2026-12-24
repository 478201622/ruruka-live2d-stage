// Only an album key and the winning score belong in the town save. Image
// blobs stay in moonnight.stills, so removing a photo never erases a discovery.
import {collect} from '../trinkets/catalog.js'
import {sights} from './sights.js'
import {photoStars,rewardByStars} from './grader.js'

const known=new Set(sights.map(s=>s.id))
export const photoWeather=Object.freeze(['clear','tears','fox_rain','aurora','lantern_rain'])
const object=t=>!!t&&typeof t==='object'&&!Array.isArray(t)
const validScore=n=>Number.isInteger(n)&&n>=0&&n<=100
const validKey=id=>typeof id==='string'&&/^[\w-]{1,80}$/.test(id)
const fail=()=>{throw Error('风物志记录有误，已保留当前进度')}

export function emptyBook(){return {v:1,best:{},shadow:[],tears:false}}
export function checkBook(raw){
 if(raw===undefined)return emptyBook()
 if(!object(raw)||raw.v!==1||!object(raw.best)||!Array.isArray(raw.shadow)||typeof raw.tears!=='boolean')fail()
 const best={}
 for(const [id,value] of Object.entries(raw.best)){
   if(!known.has(id)||!object(value)||!validScore(value.total)||!validKey(value.photoId))fail()
   best[id]={photoId:value.photoId,total:value.total}
 }
 const shadow=Array.from(raw.shadow)
 if(new Set(shadow).size!==shadow.length||shadow.some(id=>!known.has(id)||!best[id]))fail()
 return {v:1,best,shadow,tears:raw.tears}
}
export function bookProgress(book){
 const found=Object.keys(book.best).length
 return {found,total:sights.length,shadow:book.shadow.length,tears:book.tears}
}

const prize=score=>score===undefined?0:25+rewardByStars[photoStars(score)]
export function validShot(shot){
 if(!object(shot)||!validKey(shot.photoId)||!['daily','white','shadow'].includes(shot.outfit)||
    !photoWeather.includes(shot.weather)||!Array.isArray(shot.entries)||shot.entries.length>known.size)return false
 const ids=new Set()
 for(const e of shot.entries){
   if(!object(e)||!known.has(e.id)||!validScore(e.total)||ids.has(e.id))return false
   ids.add(e.id)
 }
 return true
}

// A saved photograph can contain several distinct subjects. Count each once,
// and keep the first cover at a given star rating even if its score is lower.
export function stepBook(purse,event){
 if(event?.type!=='purse'||event.op!=='snap'||!validShot(event.shot))return purse
 const {photoId,weather,outfit,entries}=event.shot
 const previous=purse.book||emptyBook()
 if(Object.values(previous.best).some(s=>s.photoId===photoId))return purse
 const best={...previous.best},shadow=new Set(previous.shadow)
 const tears=previous.tears||weather==='tears'
 let coins=purse.coins
 for(const {id,total} of entries){
   if(outfit==='shadow')shadow.add(id)
   const bonus=prize(total)-prize(best[id]?.total)
   if(bonus<=0)continue
   best[id]={photoId,total}
   coins+=bonus
 }
 if(!Number.isSafeInteger(coins)||
   (coins===purse.coins&&tears===previous.tears&&shadow.size===previous.shadow.length))return purse
 const book={v:1,best,shadow:[...shadow],tears}
 let result={...purse,coins,book}
 if(tears&&!previous.tears)result=collect(result,'tear_ripple')
 if(shadow.size>=3&&previous.shadow.length<3)result=collect(result,'moon_petal_halo')
 if(Object.keys(best).length>=8&&Object.keys(previous.best).length<8)result=collect(result,'firefly_orbit')
 return result
}
