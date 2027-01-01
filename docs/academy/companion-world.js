import * as T from '../vendor/three.module.min.js';
import {habitats,isCompanion} from './companion-rules.js';
import {companionSrc} from './keepsake-art.js';
import {distance} from './valley.js';

// One texture per species, shared by roaming friends and every player on campus.
export function companionWorld(outdoor,album,reduced){
 const designs=new Map(),wild=new Map(),hitList=[];
 const haloGeo=new T.RingGeometry(.52,.56,40);
 const haloMat=new T.MeshBasicMaterial({color:0xffed9b,depthWrite:false,transparent:true,opacity:.86});
 function material(i){
  if(!designs.has(i)){
   const image=new Image(),map=new T.Texture(image);
   map.colorSpace=T.SRGBColorSpace;
   const mat=new T.SpriteMaterial({map,alphaTest:.08,depthWrite:false,visible:false});
   image.onload=()=>{map.needsUpdate=true;mat.visible=true};
   image.src=companionSrc(i);designs.set(i,mat);
  }
  return designs.get(i);
 }
 function walking(a,i){
  if(!isCompanion(i))i=null;
  if(a.withFriend!==i){
   a.withFriend=i;
   if(a.friend){a.friend.removeFromParent();a.friend=null}
   for(const part of a.buddy.children)part.visible=i===null;
   if(i!==null){
    a.friend=new T.Sprite(material(i));a.friend.scale.setScalar(.82);a.buddy.add(a.friend);
   }
  }
  return i!==null;
 }
 function tick(p,t){
  hitList.length=0;
  for(const h of habitats){
   const i=h.unit,visible=!!p&&distance(h,p)<24&&album.available(i);
   let item=wild.get(i);
   if(!visible){if(item)item.group.visible=false;continue}
   if(!item){
    const group=new T.Group(),cut=new T.Sprite(material(i)),halo=new T.Mesh(haloGeo,haloMat);
    cut.scale.setScalar(1.33);cut.userData.friend=h;halo.rotation.x=-Math.PI/2;
    group.add(cut,halo);group.position.set(h.x,.07,h.z);outdoor.add(group);
    item={group,cut,halo};wild.set(i,item);
   }
   item.group.visible=true;
   const pulse=reduced?0:Math.sin(t*.0028+i);
   item.cut.position.y=.96+.11*pulse;item.halo.scale.setScalar(1+.09*pulse);
   if(distance(h,p)<10)hitList.push(item.cut);
  }
 }
 return {walking,tick,hit:ray=>ray.intersectObjects(hitList,false)[0]?.object.userData.friend};
}
