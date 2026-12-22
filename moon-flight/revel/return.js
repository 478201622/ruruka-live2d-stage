// Keep the performance in its own document. Only the player's wardrobe and
// the return destination travel with the visitor. No game completion event.
import {outfitControls} from '../wardrobe.js'
import {home,route,look} from '../fair/pass.js'
import {showAt} from '../fair/performances.js'

export function mountReturn(hud,closet,via){
 const tools=hud.querySelector('.tools')
 outfitControls(hud,closet,{panelKey:'k',toggleKey:'u',bars:'.tools'})
 tools.querySelector('.outfitToggle').classList.add('round')
 const link=(url,title,path,label)=>{
   const a=document.createElement('a')
   a.className='fairHome '+(label?'pill':'round')
   a.title=title
   a.setAttribute('aria-label',title)
   a.href=url
   a.innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>'
   if(label)a.append(label)
   tools.append(a)
 }
 if(['flight','walk','glow','parasol','gate'].includes(via)||showAt(via)){
   const flying=via==='flight',stage=showAt(via)
   const mode=flying?'flight':'walk'
   const title=flying?'回自由飞行':stage?'回'+stage.place:'回漫步'
   const dest=new URL(route(mode,look(),flying||via==='walk'?null:via))
   if(location.hash.startsWith('#tour-'+mode+'='))dest.hash=location.hash
   link(dest.href,title,'M9 6 3 12l6 6M4 12h11q5 0 5 6',title)
 }
 const fair=new URL(home)
 fair.searchParams.set('from','revel')
 fair.searchParams.set('form',look())
 link(fair,'回夜游会','M2 11 12 3l10 8M5 10v10h5v-6h4v6h5V10')
}
