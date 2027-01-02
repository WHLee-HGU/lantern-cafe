import {walkable} from './land-map.js';
import {benches,noticeBoard} from './valley.js';
import {threshold} from './districts.js';

export const floorHeight=24,ceilingHeight=54,cruiseHeight=34,whaleHeight=27;
export const bound=(v,max)=>Math.max(-max,Math.min(max,v));
export const validHeight=v=>Number.isFinite(v)&&v>=floorHeight&&v<=ceilingHeight;
export const heightOf=p=>validHeight(p?.altitude)?p.altitude:cruiseHeight;
export const airPoint=(x,z)=>({x:bound(x,55),z:bound(z,49)});

// An outward normal and a tangent keep the pilot beside the flipper throughout the turn.
export function whalePath(time){
 const angle=2*Math.PI*((time%94)/94),s=Math.sin(angle),c=Math.cos(angle);
 const dx=31*c,dz=25*s,size=Math.hypot(dx,dz),tx=dx/size,tz=dz/size;
 const x=31*s,z=-2-25*c;
 const y=whaleHeight+6.15+1.15*Math.sin(angle*3)+.42*Math.cos(angle*9);
 return {x,y,z,heading:-Math.atan2(tz,tx),tx,tz,
  escort:{x:x+9.4*tz-4.6*tx,z:z-9.4*tx-4.6*tz,dir:-1,altitude:whaleHeight},
  yaw:Math.atan2(.81*tz-.59*tx,-.81*tx-.59*tz)};
}
export function clearPath(x,z){
 return !(Math.abs(x-noticeBoard.x)<1.3&&Math.abs(z-noticeBoard.z)<.39)
  &&!benches.some(b=>Math.abs(x-b.x)<1.54&&Math.abs(z-b.z)<.52);
}
// Look for a legal patch of ground, including when descending over water or a locked unit.
export function landingPoint(p,unlocked){
 const safe=(x,z)=>walkable(x,z)&&clearPath(x,z)&&!threshold(x,z,unlocked);
 if(safe(p.x,p.z))return {x:p.x,z:p.z};
 for(let r=.5;r<=22;r+=.5){
  const count=Math.ceil(r*8);
  for(let i=0;i<count;i++){
   const t=i*2*Math.PI/count,x=p.x+r*Math.sin(t),z=p.z+r*Math.cos(t);
   if(safe(x,z))return {x,z};
  }
 }
 return {x:0,z:0};
}
