// One metre-based track for the server, map, rolling stock and passenger cameras.
// The station is on the south straight, followed by four tangent quarter circles.
export const trainSpeed=6,carSpacing=6.25;
const radius=18.5,east=39,north=-35,south=22;
const width=2*east,height=south-north,bend=Math.PI*radius/2;
const half=width+height+2*bend;
export const lapLength=2*half;

export function trainPose(distance){
 let s=((distance+east+carSpacing)%lapLength+lapLength)%lapLength;
 // The other half is a half-turn about the centre of the infield.
 const sign=s<half?1:-1;
 if(sign<0)s-=half;
 let x,z,tx,tz;
 if(s<width){
  x=s-east;z=south+radius;tx=1;tz=0;
 }else if(s<width+bend){
  const a=(s-width)/radius;
  tx=Math.cos(a);tz=-Math.sin(a);x=east-radius*tz;z=south+radius*tx;
 }else if(s<width+bend+height){
  x=east+radius;z=south-(s-width-bend);tx=0;tz=-1;
 }else{
  const a=(s-width-bend-height)/radius;
  tx=-Math.sin(a);tz=-Math.cos(a);x=east-radius*tz;z=north+radius*tx;
 }
 return {x:sign*x,z:sign===1?z:north+south-z,tx:sign*tx,tz:sign*tz};
}

// Signed offset from the closed track, positive on the outside.
export function railOffset(x,z){
 return Math.hypot(Math.max(0,Math.abs(x)-east),Math.max(0,z-south,north-z))-radius;
}
export function coachCount(passengers){
 return Math.max(2,Math.min(17,Math.ceil(passengers/6)));
}
export function nearTrain(point,distance,coaches=2){
 if(!point||Math.abs(railOffset(point.x,point.z))>5.3)return false;
 for(let i=0;i<=coaches;i++){
  const {x,z}=trainPose(distance-i*carSpacing);
  if((point.x-x)**2+(point.z-z)**2<=5.3**2)return true;
 }
 return false;
}
export function trainSeat(distance,riders,driver,id){
 let i=riders.indexOf(id);
 if(i<0)return null;
 const engineer=id===driver,d=riders.indexOf(driver);
 if(d>=0&&i>d)i--;
 const car=engineer?0:1+Math.floor(i/6);
 const {x,z,tx,tz}=trainPose(distance-car*carSpacing);
 const along=engineer?-1.68:((i%3)-1)*1.78,across=engineer?0:i%6<3?-.55:.55;
 return {x:x+along*tx-across*tz,z:z+along*tz+across*tx,y:engineer?1.13:1.21,tx,tz};
}

// Project onto the reserved verge outside the rails. The centre of each circular
// bend is the closest point of the rectangular infield, just as on a straight.
export function verge(x,z,margin){
 const a=Math.max(-east,Math.min(east,x)),b=Math.max(north,Math.min(south,z));
 const k=(radius+margin)/Math.hypot(x-a,z-b);
 return {x:a+k*(x-a),z:b+k*(z-b)};
}
export function railExit(point,distance){
 const {x,z}=point&&Math.abs(railOffset(point.x,point.z))<9?point:trainPose(distance);
 return verge(x,z,2.85);
}
