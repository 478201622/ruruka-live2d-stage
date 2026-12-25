// Only the most recent letter is kept. A city visit is a read-only snapshot;
// changing modes or reopening a panel cannot make a letter arrive.
import {hosts} from '../npc.js'
import {random} from '../sim.js'

export const riverNotes=[
 ['匿名茶客','听说太阳雨来的时候，表参道会出现排队举灯的小狐狸哦。'],
 ['雾岛澪','大肥鱼昨晚把「海盐」的尾巴画歪了，还偷偷赖说是浪太大。'],
 ['露露卡的便签','如果你也喜欢薄荷冰淇淋，风月间今天多留了一球！'],
 ['TML','从霞樱汀往太鼓桥看，晚霞落下去的那一分钟最像水彩画。'],
 ['Arch-chan','把星耀对着海上鸟居顶照一下，会有惊喜喔！'],
 ['路过的夜游人','今晚的太鼓桥下，好像有蓝色的光一闪一闪的……'],
 ['渡船摊主','捞金鱼别一直死按着网，停下来喘口气网才不会破！'],
 ['Star Lan','我在海上舞殿等一场玫瑰金的开场，你来帮我拍张照好不好？']
]
export const greetings=[
 ['相约看灯','想找个人一起数桥下的灯，你愿意吗？'],
 ['留一颗糖','把今晚最甜的一颗星糖，留给捡到这封信的你。'],
 ['寄一声晚安','希望今晚的风能吹走你的烦恼。晚安，月读城。']
]
const replies={
 'hiakari-inori':['捡到你的纸船啦！纸边还有一点夜风的味道。下次在风月间见吧。','我把你的照片靠在了窗边，刚好能听到风铃。'],
 'kirishima-mio':['纸船在桥墩旁转了两圈才肯靠岸。顺流捎一点潮声给你。','照片里那片光，让我想起海上鸟居的傍晚。'],
 arch:['蓝帽子差一点又被吹走了，还好这次我抓住了它，也接住了你的信！','我在速写本里给你的照片画了一圈小星星。'],
 ds:['我趴在河边看了好久，还以为你的小船是一条会折纸的金鱼呢。','我把照片给「海盐」看，它朝着照片吐了三个泡泡！'],
 star_lan:['我在海上舞殿收到了你的信。下一朵花火升起来的时候，一起抬头吧！','这张照片让我想起了演出散场后，大家还舍不得走的那一刻。'],
 tml:['我接住了你的小船。还给你的这一只，船舱里偷偷藏了一片樱花。','谢谢你寄来的照片，我想照着它的颜色插一瓶花。']
}
const residents=Object.keys(replies)
const shores=['river','glow']
const safe=n=>Number.isSafeInteger(n)&&n>=0
const seed=n=>safe(n)&&n<=0xffffffff
const validPhoto=id=>typeof id==='string'&&/^[\w-]{1,80}$/.test(id)
const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
const fail=()=>{throw Error('河畔纸船记录有误，已保留当前进度')}

export const noteText=s=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f\u200b\u202a-\u202e\u2066-\u2069]/gu,' ').trim():''
const validNote=s=>!!s&&s===noteText(s)&&Array.from(s).length<=40
export function emptyBoats(){return {v:1,seq:0,letter:null,answered:false}}
export function checkBoats(raw){
 if(raw===undefined)return emptyBoats()
 if(!object(raw)||raw.v!==1||!safe(raw.seq)||typeof raw.answered!=='boolean')fail()
 const {seq,letter,answered}=raw
 if(!seq){
   if(letter!==null||answered)fail()
   return emptyBoats()
 }
 if(!object(letter))fail()
 const {from,note,photoId,shore}=letter
 if(!seed(from)||!validNote(note)||photoId!==null&&!validPhoto(photoId)||!shores.includes(shore))fail()
 return {v:1,seq,letter:{from,note,photoId,shore},answered}
}

// No automatic write on entry. Preserving the exact prior ID guards against
// restoring an unrelated backup or undoing and rewriting the same sequence.
export function boatVisit(boats,id){
 if(!seed(id))fail()
 if(id===boats.letter?.from)id=(id+1)>>>0
 return {id,seq:boats.seq,from:boats.letter?.from??null}
}
const sameLetter=(b,visit)=>seed(visit?.id)&&visit.seq===b.seq&&visit.from===(b.letter?.from??null)
export const replyDue=(b,visit)=>!!b.letter&&!b.answered&&sameLetter(b,visit)&&b.letter.from!==visit.id
export function boatReply(b){
 if(!b.letter)return null
 const rng=random(b.letter.from^Math.imul(b.seq,0x9e3779b1))
 const id=residents[Math.floor(rng()*residents.length)]
 const token=rng()<.24
 const reward=token?(rng()<.5?'capsule':'snack'):'coins'
 const amount=token?1:20+Math.floor(16*rng())
 const gift=token?(reward==='capsule'?'扭蛋券':'小吃券')+' × 1':amount+' 星币'
 return {id,name:hosts[id][0],text:replies[id][b.letter.photoId?1:0],gift,reward,amount}
}
export function stepBoats(p,e){
 const b=p.boats,visit=e?.visit
 if(e?.op!=='boats'||!b||e.seq!==b.seq||!sameLetter(b,visit))return p
 if(e.action==='send'){
   const {shore,photoId=null}=e,note=noteText(e.note)
   if(b.letter&&(!b.answered||b.letter.from===visit.id)||!safe(b.seq+1)||
      !validNote(note)||photoId!==null&&!validPhoto(photoId)||!shores.includes(shore))return p
   const letter={from:visit.id,note,photoId,shore}
   return {...p,boats:{v:1,seq:b.seq+1,letter,answered:false}}
 }
 if(e.action!=='open'||!replyDue(b,visit))return p
 const {reward,amount}=boatReply(b)
 if(!safe(p[reward])||!safe(p[reward]+amount))return p
 return {...p,[reward]:p[reward]+amount,boats:{...b,answered:true}}
}
