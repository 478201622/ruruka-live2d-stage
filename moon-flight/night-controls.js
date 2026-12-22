import {icon as I} from './foil.js'

export function button(cmd,icon,txt='',hint=txt,style='',key=''){
 const name=hint+(key?'  ['+key+']':'')
 return `<button type="button" class="${style}" data-night="${cmd}" title="${name}" aria-label="${hint}">${icon?I(icon,18):''}${txt?'<span>'+txt+'</span>':''}${key?'<kbd>'+key+'</kbd>':''}</button>`
}
export const heading=(name,cmd='close',info='')=>`<div class="moonHead"><h2 id="nightHeading">${name}</h2><small>${info}</small>${button(cmd,'close','','关闭','nightBtn')}</div>`
