import {circuits} from '../procession-roads.js'
import {marchLoop} from './procession-score.js'

// Work on one district, remembering only the most recent pending visitor.
// A worker can publish samples but cannot ever open or play an audio device.
export function createMarchBook(){
  let active=null,waiting=null,worker=null,closed=false,threaded=typeof Worker==='function'
  const pages=new Map()
  function publish({id,walk,solo}){
    if(closed||!active||active.id!==id)return
    if(walk&&solo){
      pages.set(id,new Map([['walk',walk],['solo',solo]]))
      if(pages.size>3)pages.delete(pages.keys().next().value)
    }
    active.resolve(!!walk&&!!solo)
    active=waiting;waiting=null
    if(active)render()
  }
  function fallback(){
    worker?.terminate();worker=null;threaded=false
    if(closed||!active)return
    const {id}=active
    publish({id,walk:marchLoop(id),solo:marchLoop(id,true)})
  }
  function render(){
    if(!threaded)return fallback()
    try{
      if(!worker){
        worker=new Worker(new URL('./procession-worker.js',import.meta.url),{type:'module'})
        worker.onmessage=e=>publish(e.data)
        worker.onerror=fallback
      }
      worker.postMessage(active.id)
    }catch{fallback()}
  }
  function read(id){
    const page=pages.get(id)
    if(page&&pages.size>1){pages.delete(id);pages.set(id,page)}
    return page
  }
  function warm(id){
    if(closed||!circuits.some(c=>c.id===id))return Promise.resolve(false)
    if(read(id))return Promise.resolve(true)
    if(active?.id===id)return active.promise
    if(waiting?.id===id)return waiting.promise
    let resolve
    const promise=new Promise(f=>{resolve=f}),job={id,resolve,promise}
    if(active){waiting?.resolve(false);waiting=job}
    else{active=job;render()}
    return promise
  }
  function dispose(){
    closed=true
    worker?.terminate();worker=null
    active?.resolve(false);waiting?.resolve(false)
    active=waiting=null;pages.clear()
  }
  return {warm,read,dispose}
}
