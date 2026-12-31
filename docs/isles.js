import * as T from './vendor/three.module.min.js';

const TAU=Math.PI*2, {sin,cos}=Math;
const gold=0xdba156, bronze=0x9e5731, wood=0x793e2a, ink=0x27213e, cream=0xffe6b7;
const styles={
 routes:[0x54f1f7,0x265b68], wall:[0xffbe83,0x8a4139],
 merge:[0xffdf64,0x165e65], dp:[0xb9acff,0x39276d]
};
const sides=[-1,1], V=(x,y,z)=>new T.Vector3(x,y,z);

function painted(w,h,draw){
 const canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 draw(canvas.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(canvas);
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 return new T.MeshBasicMaterial({map:tex,toneMapped:false});
}

// A hand-drawn migration chart. Ink lines link the swallow to its constellation.
function mural(c,w,h){
 const glow=c.createRadialGradient(450,220,20,450,220,570);
 glow.addColorStop(0,'#ffedb4');glow.addColorStop(1,'#c88250');
 c.fillStyle=glow;c.fillRect(0,0,w,h);
 c.lineWidth=7;c.strokeStyle='#63353a';c.strokeRect(15,15,w-30,h-30);
 c.lineWidth=2;c.strokeRect(25,25,w-50,h-50);
 c.translate(50,32);
 for(let i=0;i<16;i++){
  const x=i*53+39,y=345+24*cos(i*.91);
  c.fillStyle=i%3?'#344765':'#aa4832';
  c.beginPath();c.ellipse(x,y,11,34,.8*cos(i*1.9),0,TAU);c.fill();
 }
 c.beginPath();c.moveTo(138,196);
 c.bezierCurveTo(209,115,225,156,287,166);
 c.bezierCurveTo(381,-5,558,89,739,14);
 c.quadraticCurveTo(615,119,454,145);c.lineTo(540,175);c.lineTo(435,190);
 c.bezierCurveTo(562,239,676,216,785,284);
 c.quadraticCurveTo(583,243,449,266);
 c.quadraticCurveTo(314,275,264,204);c.lineTo(138,196);
 c.fillStyle='#283b6c';c.fill();
 c.beginPath();c.moveTo(242,173);c.quadraticCurveTo(217,245,452,264);
 c.quadraticCurveTo(262,267,207,189);c.fillStyle='#f9deae';c.fill();
 c.fillStyle='#ffd985';c.beginPath();c.arc(215,177,7,0,TAU);c.fill();
 const stars=[[155,96],[260,66],[340,144],[495,106],[530,71],[641,97],[678,147],[741,101],[826,215]];
 c.setLineDash([7,7]);c.beginPath();
 for(const [x,y] of stars)c.lineTo(x,y);
 c.strokeStyle='#bd6d21';c.lineWidth=4;c.stroke();c.setLineDash([]);
 for(const [x,y] of stars){
  c.save();c.translate(x,y);c.rotate(.785);
  c.fillStyle='#fcb636';c.fillRect(-10,-10,20,20);
  c.strokeStyle='#863638';c.lineWidth=3;c.strokeRect(-10,-10,20,20);c.restore();
 }
}

export function buildIsles(scene,islands){
 const root=new T.Group();root.name='네 개의 학습 섬';scene.add(root);
 let seed=391523;
 const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const normal=new T.MeshStandardMaterial({roughness:.59,metalness:.12});
 const shine=new T.MeshBasicMaterial({toneMapped:false});
 const cube=new T.BoxGeometry(),post=new T.CylinderGeometry(1,1,1,8);
 const cliff=new T.CylinderGeometry(1,.7,1,16);
 const disk=new T.CylinderGeometry(1,1,1,48),cone=new T.ConeGeometry(1,1,10);
 const jewel=new T.OctahedronGeometry(),stone=new T.IcosahedronGeometry(1,0);
 const loop=new T.TorusGeometry(1,.022,5,40);
 const ball=new T.SphereGeometry(1,9,6),up=V(0,1,0);
 const batches=new Map(),pose=new T.Object3D(),timers=[];

 // One local frame per island. Positive local Z always points to its café.
 // Bake static instances into world space, then update just the moving batches.
 let base;
 function item(g,m,color,x,y,z,sx,sy,sz,q,animate){
  const key=g.id+'-'+m.id+'-'+!!animate;
  if(!batches.has(key))batches.set(key,{g,m,items:[]});
  pose.position.set(x,y,z);pose.scale.set(sx,sy,sz);
  if(q instanceof T.Quaternion)pose.quaternion.copy(q);
  else if(Array.isArray(q))pose.rotation.set(...q);
  else pose.rotation.set(0,q||0,0);
  pose.updateMatrix();
  const matrix=new T.Matrix4().multiplyMatrices(base,pose.matrix);
  batches.get(key).items.push({matrix,color,animate});
 }
 const box=(x,y,z,w,h,d,c,m=normal,turn=0)=>item(cube,m,c,x,y,z,w,h,d,turn);
 const cyl=(x,y,z,r,h,c,g=post,m=normal)=>item(g,m,c,x,y,z,r,h,r);
 const light=(x,y,z,r,c)=>item(ball,shine,c,x,y,z,r,r,r);
 const ring=(x,y,z,r,c,rotation=[Math.PI/2,0,0],m=normal)=>item(loop,m,c,x,y,z,r,r,r,rotation);
 function rod(a,b,r,c,m=normal){
  const d=new T.Vector3().subVectors(b,a),length=d.length();
  const q=new T.Quaternion().setFromUnitVectors(up,d.normalize());
  item(post,m,c,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,r,length,r,q);
 }
 function plaque(x,y,z,w,h,map){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),map);
  mesh.position.set(x,y,z);mesh.applyMatrix4(base);root.add(mesh);
 }
 function landing({x,r,name},accent,baseColor){
  const length=Math.abs(x)-30,join=r-.43;
  const mid=(length+join)/2;
  box(0,-.274,mid,3.28,.39,length-join,ink);
  const span=(length-join)/19;
  for(let j=0;j<19;j++){
   box(0,-.05,join+span*(j+.5),3.31,.098,span-.012,j%2?wood:0x995233);
   if(j%4===2)box(0,.007,join+span*(j+.5),.166,.011,.166,accent,shine,.785);
  }
  for(const sign of sides){
   const sx=sign*1.61;
   box(sx,.024,mid,.105,.11,length-join,gold);
   box(sx,.856,mid,.089,.087,length-join,bronze);
   for(let j=0;j<5;j++){
    const z=join+(length-join)*j/4;
    cyl(sx,.436,z,.068,1.164,ink);
    item(jewel,shine,accent,sx,1.095,z,.112,.223,.112);
    if(j===4)continue;
    let p=V(sx,.724,z);
    for(let i=1;i<=6;i++){
     const q=V(sx,.724-.296*sin(i*Math.PI/6),z+(length-join)*i/24);
     rod(p,q,.018,gold);p=q;
    }
   }
  }
  const gate=r+.271;
  ring(0,1.494,gate,2.352,gold,[0,0,0]);
  ring(0,1.494,gate,2.252,accent,[0,0,0],shine);
  for(let j=-4;j<=4;j++){
   const a=.296*j;
   item(jewel,shine,accent,2.352*sin(a),1.494+2.352*cos(a),gate,.122,.213,.101,[-.08,0,-a]);
  }
  box(0,4.124,gate,3.95,.84,.111,bronze);
  plaque(0,4.124,gate+.063,3.848,.743,painted(768,148,(c,w,h)=>{
   c.fillStyle='#'+baseColor.toString(16).padStart(6,'0');c.fillRect(0,0,w,h);
   c.strokeStyle='#ffda89';c.lineWidth=4;c.strokeRect(6,6,w-12,h-12);
   c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff9de';
   c.font='bold 73px "Malgun Gothic", sans-serif';c.fillText(name,w/2,h/2,670);
  }));
 }
 function rock(r,accent,baseColor){
  cyl(0,-.137,0,r,.274,baseColor,disk);
  cyl(0,-.46,0,r*.994,.461,bronze,disk);
  cyl(0,-1.55,0,r,2.12,0x372d4c,cliff);
  cyl(0,-3.12,0,r*.72,1.35,0x2a2044,cliff);
  ring(0,-.38,0,r*.989,gold);
  ring(0,.007,0,r*.913,accent,[Math.PI/2,0,0],shine);
  for(let j=0;j<41;j++){
   const a=TAU*j/41,rx=cos(a),rz=sin(a),scale=.68+random()*.56;
   item(stone,normal,[0x382842,0x594960,0x1d284f,0x354266][j%4],rx*(r-.824),-1.586,rz*(r-.824),
    1.351,scale*1.284,1.116,[.128,a,.205]);
   item(stone,normal,0x2f2648,rx*(r-2.51),-2.91,rz*(r-2.51),.736,scale*2.37,.923,a);
   if(j%4===0){
    const p=V(rx*r,-.54,rz*r),q=V(rx*r,-1.91-random()*1.72,rz*r);
    rod(p,q,.015,gold);item(jewel,shine,accent,q.x,q.y,q.z,.14,.37,.14);
   }
   if(rz<.90){
    cyl(rx*5.83,.126,rz*5.83,.098,.243,bronze);
    light(rx*5.83,.292,rz*5.83,.071,accent);
   }
  }
  for(let j=0;j<36;j++){
   const a=j*TAU/36;
   box(4.99*sin(a),.018,4.99*cos(a),.041,.027,j%3?.204:.414,gold,normal,a);
  }
  ring(0,.01,0,1.99,gold);ring(0,.011,0,2.114,accent,[Math.PI/2,0,0],shine);
  for(let j=0;j<8;j++){
   const a=j*TAU/8;
   box(2.12*sin(a),.041,2.12*cos(a),.16,.032,.16,cream,shine,a+.785);
  }
 }
 function lighthouse(){
  const z=-4.958;
  cyl(0,.141,z,.897,.281,ink);
  cyl(0,1.896,z,.558,3.28,cream);
  for(const y of [.47,1.748,3.036])cyl(0,y,z,.584,.322,0xbb4c33);
  for(const y of [1.11,2.294,3.311]){
   box(0,y,z+.565,.203,.322,.07,bronze);
   box(0,y,z+.603,.147,.269,.034,0xffcf70,shine);
  }
  cyl(0,3.625,z,.914,.205,bronze);
  for(let i=0;i<10;i++){
   const a=TAU*i/10;
   cyl(.806*sin(a),3.971,z+.806*cos(a),.028,.617,gold);
   cyl(.526*sin(a),4.19,z+.526*cos(a),.032,1.123,bronze);
  }
  ring(0,4.19,z,.806,gold);
  cyl(0,4.21,z,.484,.943,0xffda88,post,shine);
  cyl(0,4.985,z,.844,.711,0xb34c39,cone);
  light(0,5.371,z,.119,0xffeaa4);
  const lamp=new T.Mesh(new T.ConeGeometry(.925,7.2,20,1,true),
   new T.MeshBasicMaterial({color:0xffdb90,transparent:true,opacity:.144,depthWrite:false,
    side:T.DoubleSide,blending:T.AdditiveBlending}));
  lamp.geometry.translate(0,-3.6,0);
  lamp.geometry.rotateZ(Math.PI/2);
  lamp.position.copy(V(0,4.218,z).applyMatrix4(base));root.add(lamp);
  timers.push(t=>{lamp.rotation.y=t*.796});
  // The fork in the brass chart matches the first route puzzle.
  const nodes=[V(0,.062,2.86),V(-2.89,.062,-.33),V(2.89,.062,-.33),V(0,.062,-3.47)];
  for(const [a,b] of [[0,1],[1,3],[0,2],[2,3],[0,3],[1,2]])rod(nodes[a],nodes[b],.035,0xfdce74,shine);
  for(const n of nodes)cyl(n.x,.065,n.z,.21,.061,0xb8ffff,post,shine);
 }
 function library(){
  const z=-4.976;
  box(0,2.398,z,4.94,2.873,.234,wood);
  plaque(0,2.395,z+.139,4.73,2.671,painted(960,490,mural));
  for(const s of sides){
   cyl(s*2.375,2.281,z,.126,4.58,bronze);
   item(jewel,shine,cream,s*2.375,4.628,z,.186,.354,.186);
   for(let row=0;row<5;row++){
    const bx=s*3.246, bz=-3.859;
    box(bx,.24+row*.55,bz,1.419,.08,.583,wood);
    for(let k=0;k<9;k++){
     const height=.267+.196*random();
     const u=bx-.602+k*.149;
     box(u,.282+row*.55+height*.5,bz,.136,height,.388,
      [0x2c525a,0xaa4832,0x3b4168,0x934d30][(row+k)%4]);
     box(u,.391+row*.55,bz+.198,.126,.021,.012,gold);
    }
   }
   // Loose pages gather like a flock above the parchment.
   for(let i=0;i<10;i++){
    const a=i*.41;
    item(cube,normal,cream,s*(1.47+sin(a)*1.34),4.05+i*.177,-3.5+cos(a),
     .344,.021,.544,[a*.33,i*.36,s*a*.55],
     (m,t)=>{m.elements[13]+=.157*sin(1.37*t+a)});
   }
  }
 }
 function festival(){
  for(const s of sides){
   cyl(s*2.48,2.006,-4.406,.102,4.012,bronze);
   item(jewel,shine,cream,s*2.48,4.17,-4.406,.144,.334,.144);
   let last=V(s*2.48,4.012,-4.406);
   for(let j=1;j<=9;j++){
    const p=V(s*2.48*(1-j/9),4.012-.572*sin(j*Math.PI/9),-4.406);
    rod(last,p,.024,gold);last=p;
    item(cone,normal,j%2?0xab342d:0x363678,p.x,p.y-.18,p.z,.113,.341,.152,[Math.PI,0,0]);
   }
  }
  cyl(0,1.665,-4.991,.133,3.32,bronze);
  ring(0,2.266,-4.441,1.187,gold,[0,0,0]);
  for(let i=0;i<10;i++){
   const a=TAU*i/10;
   rod(V(0,2.266,-4.441),V(1.21*sin(a),2.266+1.21*cos(a),-4.441),.033,gold);
  }
  light(0,2.266,-4.416,.236,0xffffa2);
  // Two ordered queues feed one channel. Equal keys from the left (amber)
  // lead their matching mint lanterns on every pass.
  for(const s of sides){
   const color=s<0?0xffbb53:0x79ffd9;
   rod(V(s*3.044,.023,-2.906),V(0,.023,0),.067,color,shine);
   for(let i=0;i<4;i++){
    const x=s*(3.044-i*.731),z=-2.906+i*.706;
    const bob=(m,t)=>{m.elements[13]+=.045*sin(2.17*t+i)};
    item(cliff,normal,s<0?0xb56826:0x207476,x,.126,z,.274,.144,.242,0,bob);
    item(jewel,shine,color,x,.325,z,.187,.28,.187,0,bob);
    for(const side of sides)item(jewel,shine,color,x+side*.192,.24,z,.098,.164,.122,[0,0,-side*.77],bob);
   }
  }
  rod(V(0,.024,0),V(0,.024,4.676),.06,gold);
  for(let i=0;i<6;i++){
   const z=.841+i*.675,shade=i%2?0x79ffd9:0xffbb53;
   item(jewel,shine,shade,0,.195,z,.134,.193,.136,0,(m,t)=>{m.elements[13]+=.055*sin(2*t-i)});
  }
 }
 function observatory(){
  const z=-4.994;
  box(0,2.098,z,4.841,3.566,.166,brassColor);
  for(let j=0;j<5;j++)for(let i=0;i<7;i++){
   const x=(i-3)*.674,y=.738+j*.674;
   box(x,y,z+.094,.638,.638,.088,(i+j)%2?0x283865:0x4c4285);
   // A state illuminates only after its left and lower neighbours.
   item(jewel,shine,0xffdc86,x,y,z+.178,.127,.23,.081,0,(m,t)=>{
    const f=Math.min(1,Math.max(.024,((t*.96+5)%14-i-j)*2));
    m.scale(V(f,f,f));
   });
  }
  for(const s of sides)cyl(s*2.41,2.065,z,.085,4.13,gold);
  for(let j=0;j<3;j++)
   ring(0,4.565,z,1.24+j*.245,j===1?0x9ddcff:gold,[.612*j,.375*j,.25*j],j===1?shine:normal);
  light(0,4.606,z,.411,0xffdea6);
  for(let j=0;j<13;j++){
   const a=TAU*j/13;
   item(jewel,shine,j%2?0xbdaaff:cream,3.55*cos(a),4.452+1.71*sin(a),-3.41,
    .09,.177,.089,0,(m,t)=>{m.elements[13]+=.13*cos(a+t*.922)});
  }
 }
 const brassColor=0xb8844a;
 const landmarks={routes:lighthouse,wall:library,merge:festival,dp:observatory};
 for(const island of islands){
  const {x,z,id,r}=island;
  base=new T.Matrix4().makeRotationY(-Math.sign(x)*Math.PI/2).setPosition(x,0,z);
  const [accent,color]=styles[id]||styles.routes;
  landing(island,accent,color);rock(r,accent,color);
  landmarks[id]?.();
 }
 const temp=new T.Matrix4(),color=new T.Color();
 for(const {g,m,items} of batches.values()){
  const mesh=new T.InstancedMesh(g,m,items.length);
  items.forEach(({matrix,color:tint},i)=>{
   mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(tint));
  });
  mesh.computeBoundingSphere();root.add(mesh);
  if(items[0].animate){
   mesh.boundingSphere.radius+=.48;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   timers.push(t=>{
    items.forEach(({matrix,animate},i)=>{
     temp.copy(matrix);animate(temp,t);mesh.setMatrixAt(i,temp);
    });
    mesh.instanceMatrix.needsUpdate=true;
   });
  }
 }
 return seconds=>{for(const update of timers)update(seconds)};
}
