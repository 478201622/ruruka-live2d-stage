import {marchLoop} from './procession-score.js'
self.onmessage=e=>{
  const id=e.data,walk=marchLoop(id),solo=marchLoop(id,true)
  if(!walk||!solo)return self.postMessage({id})
  self.postMessage({id,walk,solo},[walk.channels[0].buffer,solo.channels[0].buffer])
}
