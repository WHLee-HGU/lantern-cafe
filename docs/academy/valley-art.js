import {benches,noticeBoard,keepsakes} from './valley.js';

// These props join the existing terrain batches, including the lamp halos.
export function drawValley({tile,rod,disc,part,dot,loop,puff,halo}){
 const moss=0x34685e,wood=0x78503d,honey=0xd19055,gilt=0xecbb6d,paper=0xffeabd;
 const light=(x,y,z,r,c=0xffdfa1)=>dot(c,x,y,z,r,'light');
 const oval=(c,x,y,z,w,h,d,tilt=0)=>part('round',c,x,y,z,w,h,d,0,0,tilt);
 for(const {x,z,i} of benches){
  const frame=[moss,0x426675,0x764f47][i%3];
  for(const side of [-1,1]){
   const a=x+1.22*side;
   for(const b of [-1,1]){
    rod(frame,a,.05,z+.31*b,a,.78,z+.22*b,.066);
    disc(wood,a,.06,z+.31*b,.096,.08);
   }
   tile(wood,a,.76,z,.141,.085,.82);
   tile(honey,a,.81,z,.14,.035,.85);
   rod(frame,a,.47,z-.31,a,1.21,z-.41,.07);
   light(a,1.24,z-.41,.069);
   for(const y of [.77,1,.44])dot(gilt,a,y,z+(y===.44?.377:-.29),.035);
  }
  for(let n=-1;n<=1;n++)tile(n===0?0xc77d4a:honey,x,.44,z+n*.252,2.69,.1,.233);
  for(const y of [.76,1.01])tile(frame,x,y,z-.36-(y-.76)*.14,2.65,.213,.082,0,-.14);
  tile(honey,x,1.145,z-.425,2.75,.059,.109);
  tile(gilt,x,.913,z-.299,.246,.246,.045,0,0,.7854);
  dot(moss,x,.913,z-.26,.096);light(x,.913,z-.171,.038);
  for(const side of [-1,1]){
   puff(0x538569,x+1.48*side,.14,z-.12,.25,.22,.29);
   for(let j=0;j<3;j++)dot(j===1?0xf5b89d:0xf8d888,x+side*(1.36+.106*j),.294+j%2*.088,z,.065);
  }
 }
 {
  const {x,z}=noticeBoard;
  for(const s of [-1,1]){
   tile(wood,x+s*1.03,1.16,z,.159,2.32,.159);
   disc(moss,x+s*1.03,.19,z,.168,.38);
   light(x+s*1.03,2.01,z+.17,.089);
   halo(x+s*1.03,2.01,z+.18,.66);
   tile(moss,x,2.24,z+s*.18,2.72,.107,.49,0,s*.4);
  }
  tile(wood,x,1.36,z,2.21,1.39,.135);
  tile(0xc08556,x,1.36,z+.083,1.93,1.16,.044);
  tile(gilt,x,2.337,z,2.76,.066,.095);
  tile(wood,x,.702,z,2.39,.086,.33);
  const colors=[paper,0xefa391,0xafd9ba,0xf7d17a,0xced7f1];
  for(let i=0;i<8;i++){
   const a=x-.679+i%4*.46,b=1.62-.5*(i>>2)+.033*Math.sin(i*5);
   tile(colors[i%5],a,b,z+.123,.356,.37,.015,0,0,.164*Math.cos(i*11));
   dot(0x954c3c,a,b+.13,z+.146,.025);
   for(let j=0;j<3;j++)tile(0x956449,a-.016,b+.03-j*.06,z+.141,.213-(j===2?.07:0),.011,.009);
  }
 }
 for(const {id,x,z} of keepsakes){
  const c=0xc7724c;
  // A diamond of candlelight marks each tiny story, even in the tall grass.
  disc(moss,x,.125,z,.33,.25);disc(gilt,x,.264,z,.34,.042);
  const base=1.21;
  for(const s of [-1,1])for(const t of [-1,1])rod(gilt,x,base+s*.173,z,x+t*.114,base,z,.016,'post','light');
  light(x,base,z,.048);halo(x,base,z,.79);
  if(id==='fox'){
   oval(c,x,.44,z,.28,.193,.177);
   oval(c,x,.692,z,.245,.202,.185);
   for(const s of [-1,1]){
    part('pine',c,x+.16*s,.87,z,.103,.296,.089,0,0,-s*.23);
    oval(paper,x+.086*s,.645,z+.132,.112,.083,.051,s*.31);
    dot(0x392d30,x+.1*s,.708,z+.182,.026);
   }
   dot(0x392d30,x,.636,z+.197,.036);
   oval(c,x+.253,.484,z,.107,.241,.096,-.53);
   oval(paper,x+.35,.638,z,.085,.111,.083,-.53);
  }else if(id==='mushroom'){
   part('lip',paper,x,.468,z,.149,.39,.149);
   oval(0xd56d4e,x,.706,z,.339,.229,.324);
   for(let j=0;j<7;j++)light(x+.288*Math.sin(j*.897),.792,z+.288*Math.cos(j*.897),.049);
   light(x,.925,z,.067);
  }else if(id==='clock'){
   oval(honey,x,.61,z,.33,.33,.119);
   oval(paper,x,.61,z+.04,.281,.281,.117);
   loop(gilt,x,.61,z+.119,.264);
   rod(wood,x,.61,z+.162,x,.813,z+.16,.021);
   rod(wood,x,.61,z+.162,x+.104,.54,z+.16,.023);
   dot(c,x,.61,z+.178,.032);
   loop(honey,x,.97,z,.084);
  }else if(id==='bell'){
   part('lip',gilt,x,.583,z,.238,.411,.238);
   oval(gilt,x,.775,z,.193,.155,.193);
   loop(wood,x,.417,z,.246,1.571);
   light(x,.365,z,.081);loop(honey,x,.929,z,.077);
  }else if(id==='parcel'){
   tile(c,x,.502,z,.557,.423,.417);
   tile(gilt,x,.693,z,.589,.104,.452);
   tile(paper,x,.516,z,.088,.493,.47);
   for(const s of [-1,1])loop(c,x+s*.104,.816,z,.103);
  }else if(id==='bottle'){
   part('lip',0x499d91,x,.509,z,.202,.442,.202);
   disc(0x55b8a4,x,.797,z,.092,.204);
   disc(wood,x,.926,z,.078,.099);
   tile(paper,x,.533,z+.178,.208,.184,.023,0,0,.196);
   dot(c,x,.527,z+.205,.046);loop(gilt,x,.804,z,.092,1.571);
  }else{
   disc(moss,x,.533,z,.034,.502);
   for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    oval(j%2?paper:0xe5c8ca,x+.18*Math.sin(a),.74+.18*Math.cos(a),z,.075,.141,.065,-a);
   }
   light(x,.74,z+.067,.106);halo(x,.74,z+.08,.63);
  }
 }
}

// A lap rug drapes over the seat edge. Its width is independent of the
// picture's aspect ratio, so imported portraits don't need cropping.
export function lapRug(T){
 const positions=[],colors=[],uv=new T.Color();
 const folds=[[.76,-.12],[.785,.08],[.785,.16],[.743,.32],[.66,.378],[.54,.433],[.445,.46],[.305,.487],[.273,.49],[.23,.494],[.2,.494]];
 for(let j=0;j<folds.length-1;j++)for(let i=0;i<16;i++){
  const stripe=i===2||i===13,piping=j===7||j===1;
  uv.setHex(stripe&&piping?0xffebbd:stripe||piping?0xcfa05c:j===8?0x4b524c:((i>>2)+(j>>1))%2?0x507875:0x3d666a);
  const edge=j===9;
  if(edge&&i%2)continue;
  for(const [u,v] of [[i,j],[i,j+1],[i+1,j],[i+1,j],[i,j+1],[i+1,j+1]]){
   const [y,z]=folds[v],x=(u-8)/8;
   positions.push(x*(.296+v*.007),y-.066*x*x+.009*Math.cos(u*1.5),z+.018*Math.sin(u*1.34));
   colors.push(uv.r,uv.g,uv.b);
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.computeVertexNormals();
 return new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
}
