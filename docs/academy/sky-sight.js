import {whalePath} from './flight-route.js';
import {sites} from './land-map.js';

const tower=sites.find(site=>site.id==='tower');
// The tower's entrance is six metres south of the dome. The lens clears the brass rings.
export const lens={x:tower.x,y:15.2,z:tower.z-6};
const rad=Math.PI/180;
export function whaleSight(seconds){
 const v=whalePath(seconds);
 // Aim between the shoulder and flukes, not at the pivot near the head.
 const x=v.x-3*v.tx-lens.x,y=v.y-lens.y,z=v.z-3*v.tz-lens.z;
 const range=Math.hypot(x,z);
 return {az:Math.atan2(x,-z)/rad,alt:Math.atan2(y,range)/rad,
  distance:Math.hypot(range,y),side:(x*v.tz-z*v.tx)/range};
}
export function viewAngle(aspect,zoom){
 // Even on a tall phone leave enough horizontal room to see the tail as it turns.
 const half=Math.max(Math.tan(27*rad),Math.min(1.4,.43/aspect));
 return 2*Math.atan(half/zoom)/rad;
}
// Unproject a tap onto the skydome using the same axes and perspective as the lens.
export function bearingAt(az,alt,focal,x,y){
 const rise=alt*rad,forward=focal*Math.cos(rise)+y*Math.sin(rise);
 return {az:az+Math.atan2(x,forward)/rad,alt:Math.atan2(focal*Math.sin(rise)-y*Math.cos(rise),Math.hypot(forward,x))/rad};
}
