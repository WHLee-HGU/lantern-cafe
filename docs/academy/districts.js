import {sites,water} from './land-map.js';
const publicSites=new Set(['academy','cafe','stars','library','rail','lake']);
export function available(id,lessons){
 return publicSites.has(id)||lessons.has(id);
}
// The station and lake are also public. Lesson releases still gate learning. Each topic site has a short
// approach. Releasing the first lesson opens that site for the whole class.
export function threshold(x,z,open){
 for(const s of sites){
  if(publicSites.has(s.id))continue;
  const inside=(x-s.x)**2+(z-s.z)**2<3.3**2||(s.id==='lake'&&water(x,z));
  if(inside&&!open(s.id))return s;
 }
 return null;
}
