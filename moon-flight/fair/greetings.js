// Reuse the in-game recordings. Never pair an outfit-specific remark with a
// different costume. Entry and returning from an activity get different pools.
const wardrobe={
 white:['talkWhite05','talkWhite04','talkWhite01','talkWhite03'],
 shadow:['talkShadow03','talkShadow05','talkShadow01','talkShadow02'],
 daily:['talkDaily05','talkDaily02','talkDaily01','talkDaily04']
}
const weather={
 clear:['talkAtSea01','talkAtGate03','talkAtSea03'],
 fox_rain:['talkAtParasol02','talkAtWish02','talkAtChime01'],
 tears:['talkAtSea01','talkAtSea02','talkSeeBoats01'],
 aurora:['talkAtNight03','talkSeeCaravan01','talkSeeWhale03'],
 lantern_rain:['talkAtGlow03','talkAtWish03','talkAtGlow01']
}
const seasonLines={
 sakura:['talkAtSakura02','talkAtSakura03','nightGuide03'],
 tanabata:['talkAtWish01','talkAtWish02','talkAtSea01'],
 goldfish:['talkAtMarket02','talkAtRiver02','talkAtSea02'],
 autumn:['nightAct18','talkAtGate03','talkAtSea03']
}
const arrival=['talkFly05','nightGuide06','talkAtMarket02','talkAtMarket01','talkAtNight03']
const back=['talkSeeBoats03','talkAtRiver03','nightPhoto04','talkAtNight02','talkAtGlow03']
const talk=['talkAtGate01','talkAtWish01','talkAtSea02','talkAtGlow03','talkSeeHanabi02','talkAtRiver02']
export function pool({skin,sky,season},occasion){
 const dress=wardrobe[skin]||wardrobe.white
 if(occasion==='dress')return dress
 if(occasion==='weather'&&weather[sky])return weather[sky]
 if(occasion==='season'&&seasonLines[season])return seasonLines[season]
 if(occasion==='fireworks')return ['talkSeeHanabi02','talkSeeHanabi03','talkAtFireworks02']
 const common=occasion==='arrival'?arrival:occasion==='back'?back:talk
 const details=occasion==='talk'?[...dress.slice(0,2),...(seasonLines[season]||[])]:[]
 return [...new Set([...common,...(weather[sky]||[]),...details])]
}
export function choose(ids,recent,random=Math.random){
 const previous=recent.slice()
 let choices=ids.filter(k=>!previous.includes(k))
 while(!choices.length&&previous.length){
   previous.pop()
   choices=ids.filter(k=>!previous.includes(k))
 }
 return choices[Math.floor(choices.length*random())]
}
