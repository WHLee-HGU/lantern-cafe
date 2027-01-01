import * as T from '../vendor/three.module.min.js';
import {chalk,landscape} from './inn-paint.js';
const {PI,sin,cos}=Math;
const tau=2*PI,brass=0xc58440,gold=0xe6b46a,cream=0xffdfab,ivory=0xfce8bc;
const beam=0x694036,wood=0x935d42,edge=0x482b2c;

function archGlass(){
 const s=new T.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(.5,.68);
 for(let k=1;k<=24;k++){const a=PI*k/24;s.lineTo(.5*cos(a),.68+.32*sin(a))}
 s.lineTo(-.5,0);
 const g=new T.ShapeGeometry(s),uv=g.getAttribute('uv');
 for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)+.5);
 return g;
}

export function shell(root,kit,room,palette,mobile,rand){
 const {tile,part,disc,rod,puff,dot,loop,halo}=kit;
 const {id,width:w,depth:d}=room;
 const lecture=id==='academy',home=id==='home',library=id==='library';
 const wall=palette.wall,tint=palette.cloth;
 const Y=lecture?10.36:home?7.54:8.58,X=w/2,Z=7-d;
 const vista=landscape(id,mobile),arch=archGlass();
 function windowAt(x,z,yaw,rise,width,h){
  const c=cos(yaw),s=sin(yaw),r=width/2;
  const point=(u,y,f)=>[x+u*c+f*s,y+rise,z-u*s+f*c];
  const bar=(u,y,a,b,r,tone=beam,f=.175)=>rod(tone,...point(u,y,f),...point(a,b,f),r,'tile');
  const glass=new T.Mesh(arch,vista.paint);
  glass.position.set(...point(0,0,.063));glass.scale.set(width,h,1);glass.rotation.y=yaw;
  glass.name='Painted lake & hillside';root.add(glass);
  const H=h*.68,R=h*.32;
  for(let k=0;k<16;k++){
   const a=k*PI/16,b=(k+1)*PI/16;
   bar(r*cos(a),H+R*sin(a),r*cos(b),H+R*sin(b),.209,beam);
   bar((r+.18)*cos(a),H+(R+.18)*sin(a),(r+.18)*cos(b),H+(R+.18)*sin(b),.094,brass);
  }
  for(const sign of [-1,1]){
   bar(sign*r,0,sign*r,H,.213);
   bar(sign*(r+.164),0,sign*(r+.164),H,.071,brass);
   bar(sign*r*.47,0,sign*r*.47,H+R*.884,.081,wood);
   for(const y of [.15,H])tile(gold,...point(sign*r,y,.21),.264,.13,.28,yaw);
   const corner=point(sign*(r+.29),.13,.27);
   puff(0x6c9359,...corner,.375,.24,.32,yaw);
   for(let j=0;j<4;j++){
    puff(j%2?0x799d4c:0x387764,...point(sign*(r+.09+.075*sin(j*2)),-.04-.178*j,.364),.147,.129,.146,yaw);
    dot(j%2?0xf8c791:0xf2a899,...point(sign*(r+.019+.074*cos(j*2)),-.043-.174*j,.425),.078);
   }
  }
  bar(0,0,0,h,.106);bar(-r,H,r,H,.127);bar(-r,H*.501,r,H*.501,.086,wood);
  for(const k of [-1,1])bar(0,H,k*r*.72,H+R*.68,.067,brass);
  loop(gold,...point(0,H,.231),Math.min(h*.136,r*.278),0,yaw);
  tile(gold,...point(0,H,.271),.28,.28,.106,yaw,0,PI/4);
  tile(wood,...point(0,0,.16),width+.88,.192,.58,yaw);
  tile(gold,...point(0,.082,.161),width+.91,.055,.59,yaw);
  // Raised curtain valance, gathered to each side above the wainscot.
  if(width>5)for(const sign of [-1,1]){
   for(let k=0;k<5;k++){
    const u=sign*(r+.146-.062*k);
    rod(k%2?palette.shade:tint,...point(u*.72,h*.908,.255),...point(u*1.025,H*.42,.38),.092);
    rod(k%2?palette.shade:tint,...point(u*1.025,H*.42,.38),...point(u*.93,.096,.42),.101);
   }
   tile(gold,...point(sign*(r+.099),H*.42,.428),.548,.14,.3,yaw);
   dot(gold,...point(sign*(r-.19),H*.42-.321,.462),.126);
  }
 }

 tile(wall,0,Y/2,Z-.15,w+.5,Y,.3);
 tile(wall,0,Y/2,7.15,w+.5,Y,.3);
 tile(palette.roof,0,Y+.12,(Z+7)/2,w+.2,.24,d+.2);
 for(const side of [-1,1]){
  const x=side*X;
  tile(wall,x+side*.15,Y/2,(Z+7)/2,.3,Y,d+.5);
  for(const [y,tone,h] of [[.71,palette.panel,1.41],[.147,edge,.293],[1.38,wood,.17],[1.49,gold,.055],[Y-.45,beam,.74],[Y-.96,wood,.238],[Y-.81,gold,.084]]){
   tile(tone,x-side*.045,y,(Z+7)/2,.115,h,d);
   tile(tone,0,y,side===1?6.952:Z+.048,w,h,.112);
  }
  for(let j=0;j<d-1;j+=1.03)tile(beam,x-side*.119,.733,Z+.57+j,.082,1.113,.049);
  for(let j=0;j<w-1;j+=1.03)tile(beam,j-X+.56,.733,side===1?6.879:Z+.119,.061,1.113,.086);
 }
 const trusses=home?3:lecture?6:5;
 for(let j=0;j<=trusses;j++){
  const z=Z+.29+(d-.58)*j/trusses;
  tile(beam,0,Y-.652,z,w,.459,.29);
  tile(wood,0,Y-.874,z,w,.102,.351);
  for(const side of [-1,1]){
   const x=side*(X-.184);
   tile(beam,x,Y/2,z,.358,Y,.397);
   tile(wood,x-side*.155,Y/2,z,.132,Y,.179);
   for(const y of [.57,1.5,Y-2.6,Y-2.46])tile(y>Y-2.52?gold:wood,x,y,z,.537,.092,.525);
   rod(beam,x,Y-3.14,z,x-2.53*side,Y-.64,z,.324,'tile');
   rod(brass,x,Y-3.35,z,x-2.72*side,Y-.83,z,.081,'tile');
   tile(wood,X*.46*side,Y-.27,z,.23,.69,.59);
   if(j<trusses){
    const center=z+(d-.58)*.5/trusses;
    if(home||lecture)windowAt(side*X,center,-side*PI/2,1.59,3.39,home?4.04:5.56);
    else if(library)windowAt(side*X,center,-side*PI/2,5.04,3.03,2.27);
    else windowAt(side*X,center,-side*PI/2,1.61,3.53,4.34);
   }
  }
 }
 for(let j=-4;j<=4;j++)tile(wood,w*j*.11,Y-.089,(7+Z)/2,.117,.189,d);
 for(const side of [-1,1]){
  tile(beam,home?-2+side*3.62:4.56*side,Y/2,Z+.141,.34,Y,.373);
  if(lecture){
   windowAt(side*8.22,Z,0,1.69,4.33,5.55);
   windowAt(side*9.6,7,PI,4.32,5.43,3.44);
  }else if(!home)windowAt(side*4.07,7,PI,1.74,2.53,4.19);
 }
 if(lecture){
  for(const s of [-1,1])tile(beam,s*6.017,Y*.5,Z+.117,.403,Y,.33);
  tile(wood,0,4.01,Z+.252,10.88,5.291,.357);tile(gold,0,4.01,Z+.45,10.587,5.039,.087);
  tile(wood,0,1.321,Z+.511,11.09,.217,.694);
  for(const [x,c] of [[2.38,ivory],[2.87,gold],[3.153,0xf4a898]])tile(c,x,1.475,Z+.676,.226,.093,.087);
 }else if(home)windowAt(-2,Z,0,1.618,5.59,4.709);
 else windowAt(0,Z,0,1.618,7.684,5.31);
 // A carved rear portal. The door trigger is in front of its mat.
 tile(beam,0,1.75,6.822,3.12,3.5,.311);
 part('band',beam,0,3.5,6.822,1.562,.318,1.562,0,PI/2);
 part('band',palette.panel,0,3.5,6.646,1.341,.184,1.341,0,PI/2);
 for(const s of [-1,1]){
  tile(palette.panel,s*.676,1.75,6.619,1.316,3.51,.205);
  tile(wood,s*1.489,1.784,6.527,.243,3.568,.27);
  for(const y of [.688,2.406]){
   tile(edge,s*.71,y,6.496,1.051,.845,.068);
   tile(palette.panel,s*.71,y,6.418,.978,.766,.103);
  }
  dot(gold,.191*s,1.431,6.301,.131);
 }
 loop(gold,0,3.975,6.413,.477);
 tile(gold,0,3.975,6.378,.245,.245,.094,0,0,PI/4);
 chalk(root,0,3.151,6.314,1.853,.484,'exit','Way out',PI);
 return {vista,present:lecture?chalk(root,0,4.01,Z+.506,10.377,4.834,id):()=>{}};
}
