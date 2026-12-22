import {guests,labels} from './treats-data.js'

export function seat(guestId,index=0){
 const guest=guests.find(person=>person.id===guestId)
 if(!guest||!Number.isInteger(index)||!guest.menus[index])return null
 const food=code=>Array.from(code,c=>guest.flavors[Number(c)])
 return {guestId,index,trays:guest.menus[index].split('/').map(food),
  guestList:food('012'),playerList:food(guest.mine),guestTried:[],playerTried:[],turns:[],last:null}
}

export function serve(s,flower,guess){
 const tray=s.trays[s.turns.length]
 if(!tray||!Array.isArray(flower)||flower.length!==2||flower[0]===flower[1]||
  !flower.every(id=>tray.includes(id))||!['flower','moon'].includes(guess))return null
 // Positions on each plate follow the original tray, regardless of input order.
 const plates={flower:tray.filter(id=>flower.includes(id)),moon:tray.filter(id=>!flower.includes(id))}
 const fresh=s.guestList.filter(id=>tray.includes(id)&&!s.guestTried.includes(id))
 const left=fresh.filter(id=>flower.includes(id)).length,right=fresh.length-left
 const reason=!fresh.length?'again':left===right?'tie':'more'
 const first=fresh[0]??s.guestList.find(id=>tray.includes(id))
 const pick=left===right?(flower.includes(first)?'flower':'moon'):left>right?'flower':'moon'
 const guestPlate=plates[pick],playerPlate=plates[pick==='flower'?'moon':'flower']
 const preferred=(fresh.length?fresh:s.guestList).find(id=>guestPlate.includes(id))
 const last={guestPlate,playerPlate,reason,preferred,pick,correct:pick===guess,guess}
 return {...s,guestTried:[...new Set([...s.guestTried,...guestPlate])],
  playerTried:[...new Set([...s.playerTried,...playerPlate])],
  turns:[...s.turns,[...plates.flower,guess]],last}
}

// Comments and plate contents are derived from the meal, never raw save text.
export function receipt(s){
 if(!s||s.turns.length!==3)return null
 const guest=guests.find(g=>g.id===s.guestId)
 const guestWish=s.guestList.every(id=>s.guestTried.includes(id))
 const playerWish=s.playerList.every(id=>s.playerTried.includes(id))
 const {guestPlate,playerPlate}=s.last
 const treat=labels[guestPlate[0]]
 const missing=labels[s.guestList.find(id=>!s.guestTried.includes(id))]
 const comment=guestWish&&playerWish?({
  xiaoman:'两张单子都尝齐啦！这口'+treat+'，我慢慢吃。',
  'kirishima-mio':'两份心愿都靠岸了，带上'+treat+'去听潮吧。',
  ds:'满载而归！这一口'+treat+'，我要分两口吃。'
 })[s.guestId]:guestWish?'我的心愿齐了。下次我帮你留一块'+labels[s.playerList.find(id=>!s.playerTried.includes(id))]+'。':
  playerWish?'你都尝到啦！下次给我留一块'+missing+'呀。':'今天的'+treat+'真香，下次咱们再来找'+missing+'。'
 return {guestId:s.guestId,guestName:guest.name,guestPlate:[...guestPlate],
  playerPlate:[...playerPlate],comment,guestWish,playerWish}
}
