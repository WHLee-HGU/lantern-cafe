import * as T from '../vendor/three.module.min.js';
import {paper} from '../paper.js';
import {water,bridges,islands,segment2} from './land-map.js';

const {sin,cos,hypot,PI}=Math,tau=2*PI;
export const cove={x:41.1,z:-13.9};
export function openWater(x,z){
 return water(x,z)&&!islands.some(p=>hypot(p.x-x,p.z-z)<p.r+.1)
  &&!bridges.some(([a,b])=>segment2(x,z,a,b)<1.1);
}

// Each tinted sheet is folded along the spine. The forked tail has its own hinge.
function folds(tail){
 const pos=[],colors=[];
 function face(hex,a,b,c){
  const tint=new T.Color(hex);
  pos.push(...a,...b,...c);
  for(let i=0;i<3;i++)colors.push(...tint.toArray());
 }
 for(const s of [-1,1]){
  if(tail){
   const tip=[-.41,.08,s*.27],root=[.04,.02,0],fork=[-.23,.09,0],edge=[-.14,.15,s*.09];
   face(0xffdcac,root,edge,tip);face(0xfffcdf,root,fork,edge);face(0xe2a993,fork,tip,edge);
   continue;
  }
  const nose=[.55,.064,0],back=[-.01,.249,0],gill=[.2,.06,.19*s],side=[-.06,.059,.229*s],end=[-.43,.053,0];
  face(0xfff3e3,nose,back,gill);face(0xf1c4a5,gill,back,side);
  face(0xfff7d1,side,back,end);face(0xffffff,nose,gill,[.01,.01,0]);
  face(0xf8d2aa,side,gill,end);
  face(0xffe0b9,side,[.13,.09,.146*s],[-.18,.072,.35*s]);
  face(0xffffff,back,[.11,.18,.053*s],[-.22,.282,0]);
  // A small ink dot on each cheek.
  const center=[.335,.134,.077*s];
  for(let i=0;i<9;i++){
   const v=(j,r)=>[.335+cos(tau*j/9)*r,.134-cos(tau*j/9)*r*.34+sin(tau*j/9)*r*.72,(.077-sin(tau*j/9)*r)*s];
   face(0x213248,center,v(i,.037),v(i+1,.037));
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 return geo;
}

export function paperShoal(outdoor,{reduced=false}={}){
 const lake=new T.Group();lake.name='Origami fish';outdoor.add(lake);
 // Home pools sit in the open channels between lecture islands.
 const pools=[[41.2,-13.96,2.55,.82,7],[33,-13.7,1.93,.73,4],[39.5,-21,1.8,1.2,4],
  [45,-28.4,2.6,.8,3],[33,-28.5,2.1,.84,3],[50,-21,1.96,.94,3],[28.5,-21,1.7,1.13,3]];
 const fish=[];
 for(const [u,v,w,h,n] of pools)for(let i=0;i<n;i++){
  const k=fish.length,a=i*tau/n;
  fish.push({u,v,w,h,a,x:u+cos(a)*w,z:v+sin(a)*h,angle:a+PI/2,size:.72+(k*7%9)*.047,rank:-1});
 }
 function batch(name,geo,mat,n=fish.length){
  const mesh=new T.InstancedMesh(geo,mat,n);mesh.name=name;mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);lake.add(mesh);return mesh;
 }
 const stock=paper({vertexColors:true,side:T.DoubleSide,lift:.25,scale:1.55});
 const bodies=batch('Folded koi',folds(false),stock),tails=batch('Forked tails',folds(true),stock);
 const shade=batch('Fish shadows',new T.CircleGeometry(.5,12),new T.MeshBasicMaterial({color:0x164351,transparent:true,opacity:.24,depthWrite:false}));
 const colors=[0xff8569,0xffce62,0xfff8eb,0x89dce2,0xffae87,0xe3b2ed,0xfc937e].map(c=>new T.Color(c));
 for(let i=0;i<fish.length;i++){
  bodies.setColorAt(i,colors[i%colors.length]);tails.setColorAt(i,colors[i%colors.length]);
 }
 const morsels=batch('Floating crumbs',new T.IcosahedronGeometry(.07,0),new T.MeshBasicMaterial({color:0xffdc8c}),12);
 const rings=batch('Feeding ripples',new T.RingGeometry(.977,1,64),new T.MeshBasicMaterial({color:0xfff3cc,transparent:true,opacity:.78,depthWrite:false}),3);
 const pose=new T.Object3D();
 function place(mesh,i,x,y,z,a,size,flat=false){
  pose.position.set(x,y,z);pose.rotation.set(flat?-PI/2:0,-a,0,'YXZ');
  pose.scale.set(size,flat&&mesh===shade?.44*size:size,size);
  pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
 }
 const points=[];
 let time=0,age=Infinity;
 function feed(x,z){
  if(!openWater(x,z))return false;
  age=0;points.length=0;
  for(let i=0;i<12;i++){
   const a=i*2.4,r=.14+.055*i;
   const u=x+r*cos(a),v=z+r*sin(a);
   points.push(openWater(u,v)?{x:u,z:v}:{x,z});
  }
  const d=f=>hypot(f.x-x,f.z-z);
  fish.forEach(f=>f.rank=-1);
  [...fish].sort((a,b)=>d(a)-d(b)).slice(0,6).forEach((f,i)=>f.rank=i);
  return true;
 }
 function tick(dt){
  time+=dt;age+=dt;
  for(const [i,f] of fish.entries()){
   const snack=f.rank!==-1&&age<6.6;
   const a=f.a+time*(.25+.021*(i%5));
   const q=points[0],b=f.rank*tau/6+age*.44;
   const reach=snack?.89+.16*sin(age*4+f.rank):0;
   const x=snack?q.x+reach*cos(b):f.u+f.w*cos(a);
   const z=snack?q.z+reach*sin(b):f.v+f.h*sin(a);
   const dx=x-f.x,dz=z-f.z,d=hypot(dx,dz);
   const dir=Math.atan2(dz,dx),turn=dir-f.angle;
   if(d>.04)f.angle+=Math.atan2(sin(turn),cos(turn))*(1-Math.exp(-dt*(snack?7:3.1)));
   const step=Math.min(d,dt*(snack?2.8:.98));
   f.x+=cos(f.angle)*step;f.z+=sin(f.angle)*step;
   const beat=reduced?0:sin(time*(snack?10:5)+i);
   const size=f.size;
   const toward=snack?Math.atan2(q.z-f.z,q.x-f.x)-f.angle:0;
   const heading=f.angle+.045*beat+Math.atan2(sin(toward),cos(toward))*Math.max(0,1-d*2);
   // Slip below the opaque paper bridges, never draw a fish over a walkway.
   const cover=openWater(f.x,f.z)?1:0;
   f.alpha=(f.alpha??cover)+(cover-(f.alpha??cover))*(1-Math.exp(-dt*15));
   const y=.045-.36*(1-f.alpha)+.016*beat;
   place(bodies,i,f.x,y,f.z,heading,size);
   place(tails,i,f.x-.41*size*cos(heading),y+.015,f.z-.41*size*sin(heading),heading+beat*.43,size);
   place(shade,i,f.x-.06,.012,f.z+.095,heading,size*f.alpha);
  }
  morsels.visible=rings.visible=age<7;
  if(morsels.visible){
   for(const [i,p] of points.entries()){
    const t=Math.max(0,age-i*.023),fall=Math.max(0,1-3*t);
    place(morsels,i,p.x,.092+fall*fall*1.5,p.z,t*1.7,Math.max(0,Math.min(1,(3.2+i*.31-t)*2)));
   }
   for(let i=0;i<3;i++){
    const t=(age+i*.58)%1.74;
    place(rings,i,points[0].x,.038,points[0].z,0,.12+.72*t,true);
   }
   rings.material.opacity=.67*Math.min(1,7-age);
  }
  for(const batch of lake.children)if(batch.visible)batch.instanceMatrix.needsUpdate=true;
 }
 tick(0);
 return {feed,tick};
}
