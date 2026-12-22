// The scene can also run on its own. The integration host opts in to each
// supported mode after its listener is installed. There is no automatic switch.
import {nearby} from './npc.js'
import {showAt} from './fair/performances.js'

const activities={
 sakura:{mode:'water3d',site:'garden',title:'互动游戏 · 霞樱汀水战'},
 wish:{mode:'splash',site:'wish',title:'互动游戏 · 花灯街水战'}
}
let modes=new Set()
export function setSceneVisitModes(available=[]){
 modes=new Set(available)
 // A host can detach while a conversation is still open.
 for(const b of document.querySelectorAll('#teaWords [data-fu^="visitSite/"]'))
   b.hidden=!activity(b.dataset.fu.split('/')[1])
}
function activity(id){
 if(id?.startsWith('show-')&&modes.has('revel')){
   const site=id.slice(5),show=showAt(site)
   if(show)return {site,mode:'revel',title:'巡演 · '+show.title}
 }
 const target=Object.hasOwn(activities,id)&&activities[id]
 return target&&modes.has(target.mode)?target:null
}
export function activityLink(site,btn){
 return [site,'show-'+site].map(id=>{
   const a=activity(id)
   return a?btn('visitSite/'+id,a.title):''
 }).join('')
}
export function visitSite(tea,id){
 const a=activity(id),{speaker,w}=tea
 if(!a||speaker?.site!==(a.mode==='revel'?a.site:id)||!nearby(w,speaker,3.5)||tea.editing||tea.words.hidden||w.destination)return false
 tea.dismiss()
 const {mode,site}=a
 if(mode==='revel')return tea.env.tools.visit('shows',showAt(site).id)
 const detail={mode,site}
 window.dispatchEvent(new CustomEvent('moon:visit',{detail}))
 return true
}
