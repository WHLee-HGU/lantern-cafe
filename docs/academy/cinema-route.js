import {whalePath} from './flight-route.js';

// Eye and target each travel along a quadratic Bézier in campus metres.
// The clock is shared by the tracking camera and the articulated whale.
export const shotLength=15;
export const shots=[
 {title:'Highbell Valley',ko:'종탑 골짜기',fov:48,
  eye:[[-19,23,33],[-8,20,25],[5,14,14]],aim:[[-4,9,-7],[0,7,-15],[2,6,-23]]},
 {title:'Highbell Academy',ko:'종탑 아카데미',fov:53,
  eye:[[1,2.1,-9],[0,3,-17],[-3.4,8.8,-21]],aim:[[0,7,-36],[0,8,-36],[0,11,-37]]},
 {title:'Lantern Café',ko:'등불 카페',fov:51,
  eye:[[-22,4.7,-1],[-18,2.2,-3],[-13.5,1.55,-6]],aim:[[-16.8,3,-15],[-16,3,-15],[-16,2.45,-15]]},
 {title:'Willow Library',ko:'버들 도서관',fov:50,
  eye:[[-14,1.65,18.8],[-17,2.45,21.4],[-23,5.7,23]],aim:[[-19,2.4,12],[-19,3.1,11],[-19,4.1,10]]},
 {title:'Mirror Mill',ko:'거울 풍차',fov:49,
  eye:[[-32,10,21.5],[-37,11,24],[-45,12.5,25]],aim:[[-42,6.6,12],[-42,7,12],[-42,7.8,12]]},
 {title:'Lantern Lake',ko:'등불 호수',fov:51,
  eye:[[51,13,-12],[43,9,-14],[34,2.9,-18]],aim:[[38,0,-22],[34,1,-23],[25,3,-26]]},
 {title:'Star Observatory',ko:'별 관측소',fov:50,
  eye:[[-17,6,-34],[-22,8.5,-35],[-30,12,-36]],aim:[[-25,9,-46],[-25,10,-46],[-24,12,-46]]},
 {title:'Sky Whale',ko:'하늘고래'}
];
function curve([a,b,c],t){
 const u=1-t;
 return a.map((v,i)=>v*u*u+2*b[i]*u*t+c[i]*t*t);
}
export function shotAt(index,progress,aspect,seconds){
 const shot=shots[index],p=progress;
 // Ease without stopping completely at the cuts.
 const t=p-.44*Math.sin(2*Math.PI*p)/(2*Math.PI);
 const portrait=Math.max(0,Math.min(1,(1.35-aspect)/.85));
 if(shot.eye)return {
  eye:curve(shot.eye,t),aim:curve(shot.aim,t),fov:shot.fov+17*portrait
 };
 const {x,y,z,tx,tz}=whalePath(seconds);
 const fov=47+20*portrait;
 const radius=Math.max(19.5,13.8/(aspect*Math.tan(fov*Math.PI/360)));
 const angle=.35-.63*t;
 const side=radius*Math.cos(angle),ahead=radius*Math.sin(angle);
 const aim=[x-.4*tx,y-1.05,z-.4*tz];
 const eye=[aim[0]+side*tz+ahead*tx,y+5.7-7.6*t,aim[2]-side*tx+ahead*tz];
 return {eye,aim,fov};
}
