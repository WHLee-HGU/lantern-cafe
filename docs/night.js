import * as T from './vendor/three.module.min.js';
const TAU=2*Math.PI;
function roll(seed){return ()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)}
function paintSky(){
 const rnd=roll(711039),a=document.createElement('canvas');
 const w=a.width=3072,h=a.height=1536,g=a.getContext('2d');
 const base=g.createLinearGradient(0,0,0,h);
 for(const [p,color] of [[0,'#080d30'],[.21,'#12204d'],[.34,'#212e65'],[.44,'#51558a'],[.5,'#b98b9e'],[.54,'#837199'],[.64,'#394570'],[.82,'#141639'],[1,'#0a0e2b']])base.addColorStop(p,color);
 g.fillStyle=base;g.fillRect(0,0,w,h);
 function wash(x,y,r,s,color){
  g.save();g.translate(x,y);g.scale(r,s);
  const grad=g.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,color);grad.addColorStop(1,'transparent');
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
 }
 g.globalCompositeOperation='lighter';
 for(let i=0;i<320;i++){
  const x=rnd()*w, y=520+120*Math.sin(TAU*x/w*3)+90*(rnd()-.5);
  wash(x,y,34+rnd()*112,12+42*rnd(),i%3?'#337aa714':'#ce629c15');
 }
 for(let i=0;i<6900;i++){
  const x=rnd()*w,y=i<3200?520+120*Math.sin(TAU*x/w*3)+120*(rnd()-.5):rnd()*850;
  const r=.22+rnd()**5*1.22;
  g.fillStyle=i%4===0?'#ffdd9d':'#d7efff';g.globalAlpha=.25+rnd()*.74;
  g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
  if(r>1.32){
   wash(x,y,10,10,'#88c8ff8f');g.fillRect(x-4,y-.35,8,.7);g.fillRect(x-.35,y-5,.7,10);
  }
 }
 g.globalAlpha=1;
 // Winding filaments of dust over the distant cloud banks.
 for(let k=0;k<3;k++){
  g.beginPath();
  for(let x=0;x<=w;x+=2){
   const y=644+Math.sin(TAU*x/w*4+k*.17)*63+Math.cos(TAU*x/w*7)*12+k*6;
   if(x%52===0)wash(x,y,6,6,'#ffd194ae');
   g.lineTo(x,y);
  }
  g.strokeStyle=k===1?'#ffbe8377':'#ffdb913a';g.lineWidth=.9;g.stroke();
 }
 g.globalCompositeOperation='source-over';
 for(let layer=0;layer<4;layer++)for(let i=0;i<185;i++){
  const x=rnd()*w,z=layer*43,y=752+z+Math.sin(TAU*x/w*6+layer)*30+rnd()*26;
  const r=10+rnd()*63;
  const c=g.createLinearGradient(0,y-r*.6,0,y+r);
  c.addColorStop(0,['#efbdc65c','#9e93be88','#6878a3b9','#4c59859a'][layer]);
  c.addColorStop(.2,['#ac8ebc97','#7b73a2b0','#555e94ca','#394274b0'][layer]);
  c.addColorStop(1,'#343d7300');
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,r*1.7,r*.58,0,0,TAU);g.fill();
 }
 const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;
 return map;
}
export function buildNight(scene,camera){
 const sky=new T.Mesh(new T.SphereGeometry(230,60,44),new T.MeshBasicMaterial({map:paintSky(),side:T.BackSide,fog:false,depthWrite:false}));
 sky.renderOrder=-50;scene.add(sky);
 const rnd=roll(1066),axes=new T.Object3D();
 function instances(geo,items){
  const mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial(),items.length);
  items.forEach(([x,y,z,sx,sy,sz,color,turn],i)=>{
   axes.position.set(x,y,z);axes.scale.set(sx,sy,sz);axes.rotation.set(0,turn||0,0);axes.updateMatrix();
   mesh.setMatrixAt(i,axes.matrix);mesh.setColorAt(i,new T.Color(color));
  });scene.add(mesh);return mesh;
 }
 const cliffs=[],spires=[],caps=[],lanterns=[];
 for(let j=0;j<21;j++){
  const angle=j*TAU/21,d=54+rnd()*54,x=d*Math.sin(angle),z=d*Math.cos(angle);
  const y=-16+rnd()*18,r=1.8+3.8*rnd(),h=r*1.9;
  cliffs.push([x,y-h/2,z,r,h,r*.92,0x30274a,angle]);
  for(let k=0;k<7;k++){
   const x1=x+(rnd()-.5)*r*1.5,z1=z+(rnd()-.5)*r*1.45;
   const height=k===0?1.6*r:r*(.3+.5*rnd()),wide=k===0?.24*r:.13*r;
   const col=k===0?0x655073:0x394062;
   spires.push([x1,y+height/2,z1,wide,height,wide,col]);
   caps.push([x1,y+height+wide,z1,wide*1.55,wide*2,wide*1.55,0x253660]);
   lanterns.push([x1,y+height-.36,z1,wide*1.1,.23,wide*1.1,0xffdf96]);
  }
 }
 instances(new T.CylinderGeometry(1,.03,1,8),cliffs);
 instances(new T.CylinderGeometry(1,1.08,1,7),spires);
 instances(new T.ConeGeometry(1,1,7),caps);
 instances(new T.CylinderGeometry(1,1,1,7),lanterns);
 const halo=document.createElement('canvas');halo.width=halo.height=256;
 const g=halo.getContext('2d'),rad=g.createRadialGradient(128,128,0,128,128,128);
 rad.addColorStop(0,'#fffaea');rad.addColorStop(.145,'#ffe9c2');rad.addColorStop(.15,'#ffcb8370');rad.addColorStop(.37,'#fec4a328');rad.addColorStop(1,'#c7b4ff00');
 g.fillStyle=rad;g.fillRect(0,0,256,256);
 const moonMap=new T.CanvasTexture(halo);moonMap.colorSpace=T.SRGBColorSpace;
 const moon=new T.Sprite(new T.SpriteMaterial({map:moonMap,transparent:true,fog:false,depthWrite:false}));
 moon.position.set(36,24,-104);moon.scale.setScalar(70);scene.add(moon);
 const fields=[];
 for(let j=0;j<3;j++){
  const xyz=[];
  for(let i=0;i<180;i++)xyz.push((rnd()-.5)*96,-3+rnd()*15,(rnd()-.5)*30);
  const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  const mat=new T.PointsMaterial({size:[.10,.17,.24][j],color:[0xffcd66,0xa7ebff,0xffb262][j],transparent:true,map:moonMap,depthWrite:false,blending:T.AdditiveBlending});
  const motes=new T.Points(geo,mat);scene.add(motes);fields.push(motes);
 }
 return time=>{
  sky.position.copy(camera.position);
  fields.forEach((m,i)=>{m.position.y=.55*Math.sin(time*.65+i*2);m.position.x=1.1*Math.sin(time*.3+i);m.material.opacity=.73+.27*Math.cos(time*1.4+i*3)});
 };
}
