// The five streets with a resident and a stage in the same place.
const local={
 fireworks:{id:'drum',title:'潮焰',place:'海上舞殿'},
 sakura:{id:'fan',title:'花吹雪',place:'霞樱汀'},
 river:{id:'flute',title:'水镜',place:'月读川床'},
 wish:{id:'umbrella',title:'伞上春',place:'花灯街'},
 chime:{id:'lion',title:'狮踏月',place:'太鼓桥'}
}
export const showAt=site=>Object.hasOwn(local,site)?local[site]:null
