// Shared by the in-game preview and the GLB animation exporter.
// Positive screen tilt is clockwise, hence the sign change in GLB space.
// The staff and both hands stay rigid to one moving mount.
export function localAction(id,act){
  let x=0,y=0,z=0,t=null
  const bend=act.crouch,step=act.hopY
  switch(id){
    case 'Body':
      x+=bend*.46;y+=act.bx*.16;z-=act.bz*.14
      t=[act.bx*.098,step*.071-bend*.062,0]
      break
    case 'Head':x+=act.hy*.29;y+=act.hx*.41;z-=act.hz*.27;break
    case 'Wand':
      x+=.045*act.armL-.084*act.armR
      z-=Math.max(-.135,Math.min(.135,.058*act.armL-.081*act.armR+.29*act.staffExtra))
      t=[0,.011*(act.armL+act.armR),0]
      break
    case '04a_leg_L':x-=bend*.86+act.legL*.29;z-=act.legL*.32;break
    case '04b_leg_R':x-=bend*.86+act.legR*.33;z+=act.legR*.32;break
    case 'Knee L':x+=bend*.9+Math.max(0,step)*.29+act.legL*.38;break
    case 'Knee R':x+=bend*.9+Math.max(0,step)*.48+act.legR*.38;break
    case '01_back_veil':x+=act.wind*.39+bend*.062;z+=act.hz*.09;break
    case '02_back_hair':x+=act.wind*.22+Math.max(0,act.hy)*.062;z+=act.hz*.17;break
    case '04c_skirt':x-=bend*.38;z-=act.bz*.08;break
    case '15_brow_L':case '16_brow_R':t=[0,act.brow*.009,0];break
  }
  const width=id==='04c_skirt'?1+.115*act.skirtFlare:1
  return {x,y,z,t,width}
}
