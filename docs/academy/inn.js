import * as T from '../vendor/three.module.min.js';
import {seed} from './land-map.js';
import {rooms,furniture} from './inn-map.js';
import {brush} from './land-brush.js';
import {parquet} from './inn-paint.js';
import {shell} from './inn-shell.js';
import {furnishing} from './inn-furniture.js';

const {PI,sin,cos}=Math;
const honey=['#be855d','#d09b70','#cb9067','#b98061','#d99e74'];
const rosewood=['#94665e','#a67667','#b78575','#966c63','#b38770'];
const sample=(wall,panel,cloth,shade,roof,rug,other,planks=honey)=>({wall,panel,cloth,shade,roof,rug,other,planks});
const palettes={
 cafe:sample(0xffdfb7,0x814539,0xa94d43,0x773743,0xb8855a,'#88423b','#356562'),
 stars:sample(0xd7c7d3,0x4f4869,0x605485,0x414169,0x7a6677,'#514773','#447073',rosewood),
 library:sample(0xf7e6be,0x315e56,0x43776b,0x255250,0x9c7053,'#26504b','#824337',rosewood),
 academy:sample(0xf1d8b1,0x3e625c,0x41625e,0x334c4e,0x965f48,'#8b4438','#55756d',rosewood),
 home:sample(0xffe4c5,0x567465,0x538779,0x35685c,0xb38064,'#547767','#e9b678')
};
const themes=[
 [0x679473,0x9ebc7b,'#4d7262','Sage'],[0xba5d6a,0xe9a694,'#974d5a','Rose'],
 [0x456e9b,0x8ab7c1,'#426588','Sky'],[0xb87339,0xdeb55d,'#995837','Amber']
];
const brass=0xc38749,gold=0xebba69,ivory=0xffedc5,oak=0x844d37,dark=0x58322d;
function fixtures(root,pen,room,plan,palette,rand){
 const {part,disc,dot,tile,loop,rod,halo}=pen;
 const {id,width:w,depth:d}=room;
 const home=id==='home',lecture=id==='academy',library=id==='library',stars=id==='stars';
 const front=7-d;
 const top=lecture?10.2:home?7.46:8.45;
 function pendant(x,y,z,r,cord=true){
  if(cord)rod(dark,x,top,z,x,y+r,z,.024);
  dot(gold,x,y+r*1.27,z,r*.17);
  part('lip',palette.shade,x,y+r*.994,z,r*.64,r*.39,r*.64);
  part('lip',0xffdd8e,x,y,z,r,r*1.83,r,0,0,0,'light');
  for(const h of [-.928,.889])disc(brass,x,y+r*h,z,r*1.04,r*.14);
  for(let i=0;i<6;i++){
   const a=i*PI/3,u=x+sin(a)*r*.881,v=z+cos(a)*r*.881;
   rod(brass,u,y-r*.986,v,u,y+r*.962,v,.021);
  }
  dot(gold,x,y-r*1.237,z,r*.184);halo(x,y,z,r*11);
 }
 function chandelier(x,y,z,r,n){
  rod(brass,x,top,z,x,y-.42,z,.045);
  loop(gold,x,y,z,r,PI/2);
  loop(oak,x,y-.139,z,r,PI/2);
  for(let j=0;j<n;j++){
   const a=j*PI*2/n,u=x+sin(a)*r,v=z+cos(a)*r;
   if(j%2===0)rod(brass,x,y+1.91,z,u,y,v,.022);
   pendant(u,y-.53,v,.28,false);
  }
  part('bud',0xffdaa1,x,y-.637,z,.288,.609,.288,0,0,0,'light');
  halo(x,y-.61,z,3.18);
 }
 if(lecture){
  chandelier(0,6.31,-9.83,3.091,10);
  for(const s of [-1,1])for(const z of [-16.7,-8.6,-.5])pendant(s*8.2,5.14,z,.51);
 }else if(home)chandelier(.24,5.08,-.64,1.444,6);
 else{
  chandelier(0,5.33,library?-8:-6,1.768,8);
  for(const s of [-1,1])for(const z of [front+3.2,-6.16,2.61])
   pendant(s*(library?7.29:z<-10?10.81:8.82),z<-10?4.8:4.025,z,.446);
 }
 for(const x of [-1.969,1.969])pendant(x,2.996,6.35,.284);
 for(const side of [-1,1]){
  for(const z of [front+3,-2.983,4.74]){
   const x=side*(w/2-.826);
   rod(dark,x,3.4,z,x+side*.73,3.4,z,.047);
   pendant(x,3.04,z,.255,false);
  }
 }
 // The golden orrery in the midnight café, paper cranes in the library.
 if(stars||library){
  for(let i=0;i<27;i++){
   const x=(rand()-.5)*(w-3),z=front+1.89+rand()*(d-3.6),y=3.579+rand()*2.626;
   rod(gold,x,top,z,x,y,z,.009);
   if(stars){
    for(const s of [-1,1])part('bud',gold,x,y,z,.069,.317,.068,0,0,s*PI*.26,'light');
    if(i%5===0)loop(gold,x,y,z,.366,.15,rand()*PI);
   }else{
    const a=rand()*PI;
    for(const s of [-1,1])part('gable',s===1?ivory:0xe8ba76,x,y,z,.451,.377,.033,a,s*1.043,s*.49);
   }
  }
 }
 if(!plan.hearth)return ()=>{};
 const {x,z}=plan.hearth,wall=z+.54;
 const earth=0xb57d62;
 tile(earth,x,3.42,z+.353,3.974,6.84,.721);
 tile(0x302127,x,1.117,wall+.221,2.974,2.208,.167);
 part('band',0x302127,x,1.781,wall+.218,1.422,.173,1.422,0,PI/2);
 for(const s of [-1,1]){
  for(let i=0;i<5;i++)tile(i%2?0xd4996c:0xc48760,x+s*1.701,.234+i*.423,wall+.406,.653,.403,.836);
 }
 for(let j=0;j<13;j++){
  const a=(j+.5)*PI/13;
  tile(j%2?0xedbf88:0xdba776,x+1.68*cos(a),1.866+1.267*sin(a),wall+.391,.43,.467,.839,0,0,a-PI*.5);
 }
 tile(dark,x,.141,wall+.421,4.38,.281,1.382);
 tile(0x876056,x,.319,wall+.43,4.56,.139,1.432);
 tile(oak,x,3.598,wall+.304,4.66,.33,1.23);
 tile(gold,x,3.739,wall+.341,4.61,.091,1.24);
 for(const s of [-1,1])for(let i=0;i<3;i++){
  const u=x+s*(1.162+i*.322),h=.328+rand()*.481;
  disc(ivory,u,3.79+.5*h,wall+.511,.094,h);
  dot(0xffbd54,u,3.89+h,wall+.511,.069,'light');halo(u,3.91+h,wall+.511,.86);
 }
 loop(gold,x,4.877,wall+.293,.848);
 part('band',palette.panel,x,4.877,wall+.259,.801,.121,.801,0,PI/2);
 for(let i=0;i<12;i++){
  const a=i*PI/6;tile(gold,x+.679*sin(a),4.877+.679*cos(a),wall+.381,.046,.13,.03,0,0,-a);
 }
 rod(ivory,x,4.877,wall+.412,x+.446,5.134,wall+.412,.029);
 rod(ivory,x,4.877,wall+.412,x-.232,5.185,wall+.412,.036);
 for(const s of [-1,1])rod(dark,x-1.24,.591+s*.16,wall+.84,x+1.24,.591-s*.16,wall+.91,.159);
 halo(x,1.078,wall+.96,5.76);
 const glow=new T.PointLight(0xff982f,12.3,6.4,1.75);
 glow.position.set(x,1.081,wall+1.5);root.add(glow);
 const count=16,flames=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),count);
 const axis=new T.Object3D();
 flames.name='Hearth embers';
 flames.position.set(x,.488,wall+.733);
 for(let i=0;i<count;i++)flames.setColorAt(i,new T.Color(i<8?0xff873d:0xffde81));
 flames.boundingSphere=new T.Sphere(new T.Vector3(0,.703,0),2);root.add(flames);
 const move=t=>{
  for(let i=0;i<count;i++){
   const u=(i%8-3.5)*.267,scale=i<8?1:.62;
   const h=scale*(.809-.36*Math.abs(u)+.16*sin(i*2.04+t*5.65));
   axis.position.set(u,.47*h,i<8?0:.206);
   axis.scale.set(.243*scale,h,.163);
   axis.rotation.z=.123*sin(t*3.76+i*2.31);axis.updateMatrix();
   flames.setMatrixAt(i,axis.matrix);
  }
  flames.instanceMatrix.needsUpdate=true;
  glow.intensity=12.3+.94*sin(7.7*t)+.83*sin(t*4.89);
 };
 move(0);return move;
}
function studio(root,paintFloor,evening,mobile){
 const displays=[];
 let active=-1;
 function create(i){
  const [cloth,tint,,name]=themes[i];
  const group=new T.Group();group.name=name+' study';root.add(group);
  const {tile,part,puff,dot,disc,loop,rod,finish}=brush(group,mobile);
  const wallZ=-7.737;
  tile(cloth,4.14,5.58,wallZ,3.53,2.863,.401);
  for(const s of [-1,1]){
   tile(tint,s*3.58-2,4.039,-7.689,.586,4.943,.191);
   tile(gold,s*3.58-2,2.859,-7.482,.733,.216,.312);
   tile(cloth,6.116,.966,-.63+s*.967,.27,.586,.609,0,.171*s,.203);
  }
  // The same frames are reused for the student's chosen pressed herb,
  // climbing rose, Sky mobile or Amber miniature planetarium.
  if(i<2){
   for(let j=0;j<11;j++){
    const x=.04+sin(j*2.078)*(j+1)*.085,z=-6.63+cos(j*.87)*.243;
    const y=1.1+j*.233;
    rod(0x446840,.214,.63,-6.49,x,y,z,.036);
    puff(tint,x,y,z,.24,.234,.106,.19*j);
    if(i===1){
     for(let k=0;k<5;k++)dot(0xee9490,x+.115*sin(k*1.256),y+.115*cos(k*1.256),z+.069,.096);
     dot(0xffd691,x,y,z+.112,.105);
    }
   }
   part('lip',cloth,.214,.38,-6.49,.437,.747,.437);
   disc(gold,.214,.727,-6.49,.39,.113);
  }else{
   disc(cloth,.306,.49,-6.39,.386,.98);
   for(let j=0;j<4;j++)loop(j%2?gold:tint,.306,1.75,-6.39,.77,j*.69,.267*j);
   dot(i===2?0x87abde:0xeab46c,.306,1.75,-6.39,.46);
   if(i===2)for(let k=0;k<7;k++)part('bud',ivory,-2+Math.sin(k*2.83)*2.494,4.75-.329*Math.cos(k*2),-7.245,.16,.38,.17);
  }
  for(let j=0;j<9;j++)puff(j%2?tint:cloth,4.39+.67*sin(j*2),1.452+j*.267,5.653,.28,.317,.226,j);
  finish(evening);
  return group;
 }
 return key=>{
  const i=Number.isInteger(key)&&themes[key]?key:0;
  if(i===active)return;
  if(active>=0)displays[active].visible=false;
  displays[i]??=create(i);displays[i].visible=true;active=i;
  paintFloor?.(themes[i][2]);
 };
}
export function buildInn(scene,{room,mobile=false,reduced=false}){
 const r=typeof room==='string'?rooms.find(s=>s.id===room):room;
 const f=furniture[r.id],p=palettes[r.id];
 const evening={value:.43},still=Boolean(reduced?.matches??reduced);
 const root=new T.Group();root.name=r.name;root.position.set(r.x,0,r.z);scene.add(root);
 const rand=seed(26788);
 const hemisphere=new T.HemisphereLight(0xfff2df,0xf8c5ab,2.06);
 const sun=new T.DirectionalLight(0xffebcd,1.652);
 sun.position.set(-5,9,6);scene.add(hemisphere,sun);
 const firelight=new T.PointLight(0xffbc68,12,10,1.6);
 firelight.position.set(0,4,-5.72);root.add(firelight);
 scene.background=new T.Color(0xdab485);scene.fog=new T.FogExp2(0xffe6b8,.006);
 const pen=brush(root,mobile);
 const floor=parquet(root,r,f,p,mobile);
 const {vista,present}=shell(root,pen,r,p,mobile,rand);
 furnishing(root,pen,r,f,p,mobile,rand);
 const flame=fixtures(root,pen,r,f,p,rand);
 pen.finish(evening);
 const decorate=r.id==='home'?studio(root,floor,evening,mobile):()=>{};
 decorate(0);
 let wasDusk=false;
 function sunset(dusk){
  if(wasDusk===!!dusk)return;
  wasDusk=!!dusk;evening.value=dusk?.93:.43;
  hemisphere.color.setHex(dusk?0xefdefc:0xfff2df);
  hemisphere.groundColor.setHex(dusk?0xe0a68d:0xf8c5ab);
  hemisphere.intensity=dusk?1.55:2.06;
  sun.color.setHex(dusk?0xffc17c:0xffebcd);sun.intensity=dusk?.96:1.652;
  firelight.intensity=dusk?21:12;
  vista.render(dusk);
 }
 return {tick(seconds){if(!still&&Number.isFinite(seconds))flame(seconds)},sunset,decorate,present};
}
