import {piece,repertoire} from '../score.js'
import {render} from './synthesis.js'
import {recentFrameLimit} from './streets.js'

// Replace raw mono PCM with its AudioBuffer on first use. Both count toward
// the same limit. A fast run can visit more short notes than long strings.
function recentSamples() {
  const entries=new Map()
  const length=item=>item.channels?item.channels[0].length:item.length
  return {
    get size(){return entries.size},
    get(key){
      const item=entries.get(key)
      if(item){
        entries.delete(key)
        entries.set(key,item)
      }
      return item
    },
    set(key,item){
      entries.set(key,item)
      let total=0
      for(const value of entries.values())total+=length(value)
      for(const [id,value] of entries){
        if(total<=recentFrameLimit)break
        total-=length(value)
        entries.delete(id)
      }
    },
    clear(){entries.clear()}
  }
}

// One playing page, two recent neighbours, one small set of shared point sounds.
// At most one worker job and one replaceable destination can be pending.
export const pageLimit=3
export function createLibrary() {
  const pages=new Map(), common=new Map(),recent=recentSamples()
  let current=null, active=null, next=null, worker=null, closed=false
  let threaded=typeof Worker==='function'

  function select(id) {
    current=id
    visit(id)
  }
  function visit(id) {
    const page=pages.get(id)
    if (page) {
      pages.delete(id)
      pages.set(id,page)
    }
    return page
  }
  function complete({id,pcm,extras={},streetSounds={},instruments}) {
    if (closed || active?.id!==id) return
    const page=new Map([['track',pcm]])
    for (const [key,data] of Object.entries(extras)) {
      if (key!=='air') page.set(key,data)
      else if (!common.has(key)) common.set(key,data)
    }
    for (const [key,data] of Object.entries(streetSounds)) {
      if (!common.has(key)) common.set(key,data)
    }
    // Never evict a note played while the first background job was running.
    if(instruments&&!recent.size){
      for(const [key,data] of Object.entries(instruments))recent.set(key,data)
    }
    pages.set(id,page)
    if (pages.size>pageLimit) {
      for (const candidate of pages.keys()) {
        if (candidate!==current) {pages.delete(candidate); break}
      }
    }
    active.resolve(true)
    active=null
    if (next) {
      const job=next
      next=null
      launch(job)
    }
  }
  function fallback() {
    worker?.terminate()
    worker=null
    threaded=false
    if (active && !closed) {
      const id=active.id
      complete({id,pcm:render(piece(id))})
    }
  }
  function launch(job) {
    active=job
    if (!threaded) return fallback()
    try {
      if (!worker) {
        worker=new Worker(new URL('./render-worker.js',import.meta.url),{type:'module'})
        worker.onmessage=e=>complete(e.data)
        worker.onerror=fallback
      }
      worker.postMessage(job.id)
    } catch {
      fallback()
    }
  }
  function warm(id) {
    if (closed || !repertoire.includes(id)) return Promise.resolve(false)
    if (visit(id)) return Promise.resolve(true)
    if (active?.id===id) return active.promise
    if (next?.id===id) return next.promise
    let resolve
    const promise=new Promise(done=>{resolve=done})
    const job={id,resolve,promise}
    if (!active) launch(job)
    else {
      next?.resolve(false)
      next=job
    }
    return promise
  }
  function dispose() {
    closed=true
    worker?.terminate()
    worker=null
    active?.resolve(false)
    next?.resolve(false)
    active=next=null
    pages.clear()
    common.clear()
    recent.clear()
  }
  return {common,recent,warm,select,dispose,read:id=>pages.get(id)}
}
