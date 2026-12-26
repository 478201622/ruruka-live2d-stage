import {ChatAdapter} from './client.js'
import {FrameRequest} from './vision.js'
import {outingContext} from './context.js'
import {printLine} from '../social/ramble-card.js'

const phrases={
 zh:['风把今晚折进了这一页。','还记得吗，那时灯恰好亮了。','在月光里，我们都慢了一步。','下次见面，换我给你带路。','沿途的灯，和你一起数过了。'],
 ja:['今夜の風を、この一枚に。','あの灯り、覚えてる？','月明かりの中、少し遠回り。','次は私が案内するね。','帰り道も、ふたりなら。'],
 en:['One more moonlit walk.','A light to remember.','Our quiet detour.','Next time, I’ll lead.','The night was ours.']
}
export function offlineLine(language,previous){
 const list=(phrases[language]||phrases.zh).filter(s=>s!==previous)
 return list[Math.floor(Math.random()*list.length)]
}

// A separate, disposable turn on the already authorized transport. Never
// rotate the conversation ID or attach the live scene, chat log or memory.
export async function inscribe({client,trip,bitmap,languages,signal,timeout=21000,frame=new FrameRequest()}){
 if(!client?.url||!client.fetch||!bitmap||!trip||signal?.aborted)return ''
 const once=new ChatAdapter({request:client.fetch,timeout})
 once.url=client.url
 const cancel=()=>{frame.cancel();once.cancel()}
 signal?.addEventListener('abort',cancel,{once:true})
 try{
   const pending=frame.take()
   frame.render(bitmap)
   if(frame.finish)frame.cancel()
   const image=await pending
   if(!image||signal?.aborted)return ''
   const reply=await once.send({
     message:'请结合合照与同行信息，写一句不超过 24 个字的温柔手帐题词。每种语言只写题词本身。',
     context:{intent:'rambleCaption',outing:outingContext(trip),sky:trip.sky?.caption||''},
     image,languages
   })
   if(signal?.aborted)return ''
   return printLine(reply[languages[0]]?.trim().replace(/^[「『“"]|[」』”"]$/gu,''))
 }catch{return ''}
 finally{
   signal?.removeEventListener('abort',cancel)
   once.finish()
 }
}
