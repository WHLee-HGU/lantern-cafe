import * as T from '../vendor/three.module.min.js';
import {islands,bridges,water,seed} from './land-map.js';
import {brush} from './land-brush.js';

const {PI,cos,sin}=Math,tau=2*PI;
const cream=0xffebc4,oak=0x875039,umber=0x613d35,gold=0xe2a953,brass=0xad7547,
 iron=0x3b4651,patina=0x387062,terracotta=0xae5240,stone=0xddc1a0;

export function landmarks(root,kit,homes,mobile){
 const {part,tile,disc,dot,rod,loop,puff,halo,sign}=kit;
 const {window,arch,ridge,clockFace,bunting,spire}=homes;
 const rand=seed(452);
 function placard(id,x,y,z,w){
  tile(umber,x,y,z,w+.16,w*.202+.13,.16);sign(id,x,y,z+.088,w);
 }
 function festival(){
  tile(stone,-41,2.37,-20.5,10.76,4.74,5.68);
  ridge(-41,4.74,-20.5,10.76,5.68,2.47,terracotta,0xcc7050);
  for(let j=0;j<3;j++){
   const x=-44.5+j*3.5,c=[0x417d6f,0xd69b4e,0xc6574a][j];
   tile(umber,x,1.65,-17.6,3.14,2.94,.38);
   tile(c,x,.544,-17.12,3.1,1.036,.96);tile(oak,x,1.068,-17.04,3.41,.17,1.23);
   for(const s of [-1,1])tile(oak,x+s*1.55,1.534,-16.71,.108,3.068,.108);
   for(let i=0;i<9;i++){
    const u=x+(i-4)*.393,t=i%2===0?c:cream;
    tile(t,u,3.017,-16.97,.403,.149,2.02,0,.315);
    part('gable',t,u,2.678,-16.047,.389,.252,.1,0,0,PI);
   }
   for(let k=-1;k<=1;k++){
    tile(0xc3955c,x+k*.97,1.218,-16.92,.89,.23,.76);
    for(let i=0;i<9;i++){
     const t=[0x99b747,0xe7ac44,0xc7583c][(j+k+1)%3];
     dot(t,x+k*.97+(i%3-1)*.232,1.371+(i===4?.12:0),-17+Math.floor(i/3)*.217,.14);
    }
   }
  }
  bunting(-41,5.01,-17.22,10.1,17,.235,[patina,gold,terracotta,cream]);
  placard('market',-41,3.866,-17.37,3.82);
 }
 function observatory(){
  const x=-25,z=-46;
  disc(stone,x,4.1,z,2.87,8.2);
  for(const h of [.5,3.6,7.61])disc(brass,x,h,z,3.023,.22);
  disc(iron,x,8.19,z,3.38,.42);
  part('round',0x48617d,x,8.39,z,2.96,2.86,2.96);
  for(let j=0;j<10;j++){
   const a=j*tau/10;
   tile(umber,x+2.81*sin(a),5.91,z+2.81*cos(a),.83,2.52,.143,a);
   tile(0xffdb8d,x+2.91*sin(a),5.91,z+2.91*cos(a),.612,2.26,.086,a,0,0,'light');
   rod(gold,x+2.99*sin(a),8.44,z+2.99*cos(a),x,11.6,z,.089);
  }
  arch(x,.01,z+2.85,1.76,2.91,patina,true);placard('tower',x,3.68,z+3.06,4.096);
  const tip=[x+3.01,13.077,z+2.19];
  rod(0x476879,x,10.74,z,...tip,.499,'band');
  rod(gold,tip[0]-.56,tip[1]-.44,tip[2]-.41,...tip,.591,'band');
  rod(iron,tip[0],tip[1],tip[2],tip[0]+.09,tip[1]+.071,tip[2]+.064,.48,'band');
  dot(gold,x,12,z,.291);
  loop(gold,x,13.05,z,1.42,.31,.7);
  loop(gold,x,13.05,z,1.12,1.91,-.2);
  dot(0xffd686,x,13.05,z,.44,'light');halo(x,13,z,4);
 }
 function mill(){
  const x=-42,z=10.8;
  part('lip',cream,x,4.31,z,2.82,8.62,2.82);
  for(const y of [.4,3.19,8.55])disc(oak,x,y,z,2.84-y*.05,.28);
  spire(x,8.64,z,2.88,3.4,terracotta);
  arch(x,.014,z+2.78,1.54,2.4,patina,true);
  for(const s of [-1,1])tile(umber,x+s*1.174,5.18,z+2.27,.64,1.42,.28);
  placard('mill',x,3.194,z+2.919,3.45);
  rod(umber,x,8.28,z+1.95,x,8.28,z+3.108,.22);
  const rotor=new T.Group();rotor.position.set(x,8.28,z+3.186);rotor.name='Mirror Mill sails';
  root.add(rotor);
  const pen=brush(rotor,mobile);
  for(let i=0;i<4;i++){
   const a=PI*.5*i,px=Math.sin(a),py=Math.cos(a);
   pen.tile(umber,px*2.22,py*2.22,0,.149,4.44,.128,0,0,-a);
   pen.tile(cream,px*3.01+py*.52,py*3.01-px*.52,-.024,1,2.92,.073,0,0,-a);
   for(let j=0;j<5;j++){
    const h=1.55+j*.72;
    pen.tile(j===4?terracotta:brass,px*h+py*.52,py*h-px*.52,.039,1.06,j===4?.18:.085,.069,0,0,-a);
   }
  }
  pen.part('band',gold,0,0,.093,.341,.306,.341,0,PI/2);pen.dot(terracotta,0,0,.22,.18);
  pen.finish({value:0});
  return rotor;
 }
 function mine(){
  const x=45,z=11;
  for(let i=0;i<18;i++){
   const a=i*tau/18,r=1.97+rand()*1.34;
   part('bud',i%2?0x7d6c69:0x998076,x+sin(a)*4.26,1.53,z+cos(a)*2.44,r,3+rand()*2.5,r,a);
  }
  part('bud',0x8a7b75,x,3.1,z-1.69,5.74,5.24,5.191);
  tile(iron,x,1.72,z+5,4.11,3.56,.472);
  arch(x,.15,z+5.28,3.55,3.85,0x322b38);
  for(const s of [-1,1]){
   tile(oak,x+s*2.02,2.05,z+5.41,.394,4.1,.34);
   tile(iron,x+s*1.55,1.76,z+5.59,.18,3.52,.201);
   dot(0xffcd66,x+s*1.55,2.36,z+5.83,.166,'light');halo(x+s*1.55,2.36,z+5.83,2.62);
   for(let j=0;j<8;j++){
    const t=x+s*(3.66+rand()*2),u=z+3.57+rand()*1.18,h=.93+rand()*2.67;
    part('spire',j%3?gold:0xf2a072,t,h/2,u,.48,h,.48,0,.15,(rand()-.5));
   }
  }
  tile(umber,x,4.01,z+5.414,5.06,.397,.6);
  placard('mine',x,4.048,z+5.747,3.39);
  for(let i=0;i<7;i++)tile(oak,x,.028,z+5.68+i*.528,2.5,.058,.225);
  for(const s of [-1,1])tile(iron,x+s*.91,.08,z+7.35,.092,.108,3.93);
 }
 function station(){
  tile(stone,0,2.29,31,12,4.58,4.5);
  ridge(0,4.58,31,12,4.54,2.21,0x3d6864,0x638782);
  for(const s of [-1,1]){
   window(s*2.41,1.88,33.25,1.44,1.84,false);
   window(s*4.67,1.88,33.25,1.53,1.84,patina);
   tile(oak,s*5.8,1.75,34.44,.193,3.5,.193);
  }
  arch(0,.02,33.27,1.42,2.44,terracotta,true);
  tile(patina,0,3.51,34,12.31,.171,2.334,0,.119);
  placard('rail',0,3.72,35.179,4.48);
  clockFace(0,5.29,33.63,1.11);
  for(let i=0;i<73;i++)tile(0x956345,i*.85-30,.019,40.5,.212,.055,2.436);
  for(const s of [-1,1])tile(iron,0,.072,40.5+s*.897,61.7,.115,.093);
  for(let j=0;j<3;j++){
   const x=-8.3-6.25*j;
   tile(0x392f36,x,.54,40.5,5.93,.352,2.51);
   for(const i of [-1,0,1]){
    for(const s of [-1,1]){
     part('band',iron,x+i*1.73,.537,40.5+s*1.23,.459,.222,.459,0,PI/2);
     dot(0xd19a62,x+i*1.73,.534,40.5+s*1.368,.165);
    }
   }
   if(!j){
    tile(patina,x-1.7,1.63,40.5,2.13,2.144,2.37);
    tile(umber,x-1.7,2.91,40.5,2.46,.26,2.73);
    tile(0xffde88,x-1.7,2.087,40.5,1.31,.749,2.4);
    rod(0x3c585a,x-.87,1.58,40.5,x+2.58,1.58,40.5,.95,'band');
    disc(iron,x+1.75,2.93,40.5,.31,1.17);disc(terracotta,x+1.75,3.45,40.5,.46,.258);
    dot(0xffdb8f,x+2.59,1.63,40.5,.331,'light');
   }else{
    tile(j===1?terracotta:patina,x,1.74,40.5,5.625,2.2,2.32);
    tile(umber,x,2.95,40.5,5.78,.237,2.51);
    for(let i=-2;i<=2;i++)tile(0xffdd94,x+i*1.043,2.17,40.5,.816,.78,2.39);
   }
  }
 }
 function arches(){
  for(const [id,x,z,c] of [['garden',15,-15,0x3a7b69],['woods',23,-41,0x7d5743]]){
   const dx=id==='garden'?3.3:2.6;
   const h=id==='garden'?3.64:4.03;
   for(const s of [-1,1]){
    disc(c,x+s*dx,h*.5,z,.229,h);
    disc(cream,x+s*dx,.314,z,.371,.628);
    dot(gold,x+s*dx,h+.22,z,.314);
    for(let i=0;i<8;i++){
     const q=x+s*dx+sin(i*1.51)*.27;
     puff(0x52875c,q,.74+i*.33,z+.211,.316,.233,.312);
     dot(i%2?0xffbc7b:0xeea9ad,q,.792+i*.33,z+.43,.146);
    }
   }
   tile(c,x,h,z,2*dx+.98,.266,.552);
   for(let i=0;i<19;i++){
    const u=x-dx+2*dx*(i/18);
    puff(i%2?0x8aa85e:0x43764f,u,h+.26,z+.048,.46,.41,.512);
    dot(i%2?0xffbb86:0xf5d7dd,u,h+.43,z+.368,.23);
   }
   placard(id,x,h-.153,z+.535,3.82);
  }
  // Sequences of raised beds, taller as the path winds around the garden.
  for(let i=0;i<5;i++){
   const x=9.35+i*.064,z=-12-i*2.2,h=.271+i*i*.087;
   disc(0x985648,x,h/2,z,.727,h);disc(gold,x,h,z,.804,.156);
   puff(0x789353,x,h+.24,z,.72,.47,.72);
   for(let j=0;j<6;j++)dot(j%2?0xd77b63:0xffd8a8,x+.53*sin(j),h+.54,z+.54*cos(j),.213);
  }
 }
 function lake(){
  for(const [a,b] of bridges){
   const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),n=Math.ceil(d/.47);
   const angle=Math.atan2(dx,dz);
   for(let j=0;j<n;j++){
    const x=a.x+dx*(j+.5)/n,z=a.z+dz*(j+.5)/n;
    tile(j%2?0xb57951:0xc58b5c,x,-.064,z,1.98,.156,d/n-.024,angle);
    if(j%4===0&&j>3&&j<n-3)for(const s of [-1,1]){
     const px=x+s*dz*.98/d,pz=z-s*dx*.98/d;
     disc(oak,px,.23,pz,.093,.5);disc(cream,px,.45,pz,.096,.074);
    }
   }
  }
  for(const [i,p] of islands.entries()){
   disc(0xc79560,p.x,-.038,p.z,p.r,.126);
   disc(0xaac575,p.x,-.032,p.z,p.r-.164,.136);
   const x=p.x-1.07,z=p.z+(i<4?-1.03:1.03);
   disc(0x8c654a,x,.498,z,.187,.922);
   disc(gold,x,1.09,z,.423,.22);
   part('lip',0xffdb8d,x,1.496,z,.359,.616,.359,0,0,0,'light');
   part('spire',patina,x,2.198,z,.543,.799,.543);
   dot(gold,x,2.55,z,.106);halo(x,1.46,z,2.79);
  }
  for(const s of [-1,1])disc(oak,38+2*s,1.865,-10.54,.134,3.73);
  placard('lake',38,3.488,-10.54,4.27);
  const glints=[];
  for(let i=0;i<180;i++){
   const x=24+rand()*30,z=-32+rand()*22;
   if(water(x,z))glints.push([x,z,.12+.68*rand()]);
  }
  const reflections=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
   color:0xfff4c9,transparent:true,opacity:.66,depthWrite:false
  }),glints.length);
  reflections.name='Water ripples';root.add(reflections);
  const a=new T.Object3D();a.rotation.x=-PI/2;
  glints.forEach(([x,z,r],i)=>{
   a.position.set(x,.009,z);a.scale.set(r,.03+r*.039,1);a.updateMatrix();reflections.setMatrixAt(i,a.matrix);
  });
  return reflections;
 }
 festival();observatory();mine();station();arches();
 const rotor=mill(),glints=lake();
 rotor.rotation.z=.47;
 return t=>{
  rotor.rotation.z=.47+t*.22;
  glints.position.x=sin(.52*t)*.21;
  glints.material.opacity=.56+.19*sin(t*.78);
 };
}
