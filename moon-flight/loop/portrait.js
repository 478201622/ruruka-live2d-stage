import {develop} from '../album.js'
import {outputSize} from '../capture.js'

// Use the game camera's quality and album. No HUD compositing, scene move,
// canvas readback from the browser window, or second render context.
export async function savePortrait(session,where,tag,site){
 const {camera:cam,env}=session
 if(cam.busy||cam.recording)throw Error('请先结束录像或等上一张冲印完成。')
 const size=outputSize('16:9',cam.prefs.photo)
 const outfit=env.sky.wardrobe.id
 const picture=session.tick(0,size)
 const entry=await develop(picture,where,tag)
 entry.outfit=outfit
 entry.site=site
 const saved=await cam.photos.add(entry)
 env.sound.play('pin')
 return {saved,size,message:saved?'已存相册 · '+size.join(' × '):'本次暂存，请离开前到相册下载。'}
}
