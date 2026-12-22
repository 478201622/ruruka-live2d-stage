import {piece} from '../score.js'
import {render,effect,ambience,gestures} from './synthesis.js'
import {streetBank,northBank} from './streets.js'

let first=true
self.onmessage=({data:id})=>{
  const song=piece(id), pcm=render(song), extras={}
  const streetSounds=first ? streetBank() : {}
  const instruments=first ? northBank() : {}
  if (first) extras.air=ambience()
  first=false
  for (const kind of gestures) extras[kind+song.tonic]=effect(kind,song.tonic)
  const tracks=[pcm,...Object.values(extras),...Object.values(streetSounds),...Object.values(instruments)]
  self.postMessage({id,pcm,extras,streetSounds,instruments},tracks.flatMap(t=>t.channels.map(c=>c.buffer)))
}
