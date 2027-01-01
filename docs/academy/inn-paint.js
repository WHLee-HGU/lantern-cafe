import * as T from '../vendor/three.module.min.js';
import {paper} from '../paper.js';
import {seed} from './land-map.js';

const {cos,sin,PI}=Math,tau=2*PI;
function sheet(w,h){
 const canvas=globalThis.document?.createElement('canvas');
 if(!canvas)return {};
 canvas.width=w;canvas.height=h;
 const g=canvas.getContext('2d');
 if(!g)return {};
 const map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return {g,map};
}
function oval(g,x,y,w,h,c,rotation=0){
 g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,rotation,0,tau);g.fill();
}
function wash(g,x,y,w,h,c){
 g.save();g.translate(x,y);g.scale(w,h);
 const v=g.createRadialGradient(0,0,0,0,0,1);v.addColorStop(0,c);v.addColorStop(1,'transparent');
 g.fillStyle=v;g.fillRect(-1,-1,2,2);g.restore();
}
function star(g,x,y,r,tint,n=4,thin=.38){
 g.fillStyle=tint;g.beginPath();
 for(let i=0;i<n*2;i++){
  const a=PI*i/n,s=i%2?r*thin:r;g.lineTo(x+s*cos(a),y+s*sin(a));
 }
 g.closePath();g.fill();
}

// Parquet, rugs, window reflections and quiet pools of lamplight are painted
// in the same coordinates as the furniture. One sampled floor per room.
export function parquet(root,room,plan,palette,mobile){
 const {width:w,depth:d,id}=room;
 const size=mobile?1024:1536;
 const {g,map}=sheet(size,Math.round(size*d/w));
 const roomFloor=new T.Mesh(new T.PlaneGeometry(w,d),paper({
  map:map||null,lift:.034,scale:.34,depth:.83,color:map?0xffffff:0xac7550
 }));
 roomFloor.name='Inlaid floor';roomFloor.rotation.x=-PI/2;
 roomFloor.position.z=7-d/2;root.add(roomFloor);
 if(!g)return;
 g.scale(size/w,g.canvas.height/d);g.translate(w*.5,d-7);
 function rug(x,z,r,h,color,center=false){
  g.save();g.translate(x,z);g.scale(r,h);
  wash(g,.03,.066,1.38,1.32,'#210c1ab3');
  oval(g,0,0,1,1,'#4d2821');oval(g,0,0,.983,.983,color);
  for(const [k,c] of [[.928,'#e4b178'],[.88,'#eabf8f'],[.733,'#ecc387'],[.695,'#c1905b']]){
   g.beginPath();g.arc(0,0,k,0,tau);g.lineWidth=.012;g.strokeStyle=c;g.stroke();
  }
  const n=center?36:24;
  for(let i=0;i<n;i++){
   g.rotate(tau/n);
   star(g,.806,0,.054,i%2?'#ffdda0':'#dc8c58');
   if(i%2===0){
    oval(g,.94,0,.038,.017,'#ffdeb0');
    oval(g,.679,0,.058,.019,'#d99d62');
   }
  }
  if(center){
   star(g,0,0,.62,'#ffdaa6',8);star(g,0,0,.576,color,8);
   for(let i=0;i<8;i++){
    g.rotate(PI/4);star(g,.476,0,.084,'#f9c97c');oval(g,.296,0,.131,.042,'#ebbd85');
    oval(g,.242,.1,.061,.03,'#d58660',.42);
   }
   star(g,0,0,.216,'#ffe9c1',8);oval(g,0,0,.115,.115,color);star(g,0,0,.096,'#efb46b');
  }
  g.restore();
 }
 const light=id==='home',planks=palette.planks;
 const shade=(x,z,w,d)=>wash(g,x,z,w,d,'#211526b9');
 function repaint(c=palette.rug){
  const rand=seed(4702);
  g.fillStyle='#583526';g.fillRect(-w*.5,7-d,w,d);
  const row=light?.36:.466;
  for(let j=0;j<=d/row;j++){
   const z=7-d+j*row;
   for(let x=-w*.5-rand()*2;x<w*.5;){
    const len=1.95+rand()*2.3;
    g.fillStyle=planks[Math.floor(rand()*planks.length)];g.fillRect(x,z,len-.024,row-.018);
    g.fillStyle='#ffd69358';g.fillRect(x,z+.013,len-.02,.02);
    for(let k=0;k<3;k++){
     const a=x+rand()*len*.64,b=z+rand()*row;
     g.fillStyle=k%2?'#63423126':'#ffdfae26';g.fillRect(a,b,rand()*len*.37,.026);
    }
    x+=len;
   }
  }
  for(const s of [-1,1]){
   for(let i=0;i<10;i++){
    g.strokeStyle='#33203412';g.lineWidth=.16;
    g.strokeRect(-w/2+.078*i,7-d+.078*i,w-.156*i,d-.156*i);
   }
   for(let z=10.4-d;z<6;z+=6.1){
    g.save();g.translate(s*w*.5,z);g.transform(-s,0,.41*s,1,0,0);
    for(const y of [-1.27,-.38,.51]){
     g.fillStyle='#ffe0a522';g.fillRect(.24,y,3.6,.76);g.fillRect(3.98,y,1.41,.76);
    }
    g.restore();
   }
  }
  if(id==='academy'){
   g.fillStyle=c;g.fillRect(-1.2,7-d,2.4,d);
   for(const side of [-1,1]){
    g.fillStyle='#edb674';g.fillRect(side*1.07,7-d,.056,d);
    for(let z=7-d;z<7;z+=.61)star(g,side*.92,z,.077,'#e5b96d');
   }
   rug(0,-18.12,3.42,2.93,c,true);rug(0,1.32,2.64,2.43,c,true);
  }else if(id==='library'){
   for(const x of [-5,5]){
    g.fillStyle=c;g.fillRect(x-2.25,-15.74,4.5,16.27);
    g.strokeStyle='#d9b36c';g.lineWidth=.07;g.strokeRect(x-2.11,-15.6,4.22,15.99);
   }
   rug(0,-7.5,2.16,2.16,'#704134',true);rug(0,1.42,2.89,2.89,c,true);
  }else if(light){
   rug(-.46,-.16,4.1,3.63,c,true);rug(-2.32,-5.78,2.18,1.46,c);
  }else{
   rug(0,-3.91,2.25,2.28,c,true);
   for(const {x,z} of plan.tables)rug(x,z,2.018,1.62,(x*z>0)?c:palette.other);
   rug(-7.7,-13.61,4.42,1.67,c);
  }
  for(const {x,z,w:dx,d:dz} of plan.tables){
   wash(g,x,z,dx+1.4,dz+1.73,'#ffc3656e');shade(x,z,dx*.91,dz*.83);
  }
  for(const {x,z} of plan.chairs)shade(x,z,.84,.77);
  for(const {x,z} of plan.plants)shade(x,z,1.12,.88);
  for(const {x,z,angle} of plan.couches)shade(x,z,Math.abs(sin(angle))>.5?1:2.5,Math.abs(sin(angle))>.5?2.5:1);
  for(const {x,z,width,yaw} of plan.casework){
   const side=Math.abs(sin(yaw))>.5;shade(x,z,side?1.7:width*.8,side?width*.8:1.7);
  }
  if(plan.counter)shade(plan.counter.x,plan.counter.z,plan.counter.w*.76,2.08);
  if(plan.hearth)wash(g,plan.hearth.x,plan.hearth.z+1.9,4.3,4.15,'#ffb849d0');
  for(const x of [-1.4,1.4])wash(g,x,6.8,1.66,2.29,'#ffb95783');
  map.needsUpdate=true;
 }
 repaint();return repaint;
}

// A single panorama behind the leaded glass in a room. Only repaint on a
// day/evening change; avoid allocating additional textures for each window.
export function landscape(id,mobile){
 const {g,map}=sheet(mobile?640:960,mobile?480:720);
 const paint=new T.MeshBasicMaterial({map:map||null,color:map?0xffffff:0xb9d6dc});
 function render(evening){
  if(!g)return;
  const night=evening||id==='stars';
  const rand=seed(9073);
  const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  g.setTransform(g.canvas.width/960,0,0,g.canvas.height/720,0,0);
  const sky=g.createLinearGradient(0,0,0,530);
  const tones=night?['#393568','#656b9c','#d796a7','#ffc99a']:['#70bdd5','#a5dae4','#ffefcb','#ffe5b5'];
  tones.forEach((c,j)=>sky.addColorStop([0,.46,.85,1][j],c));
  fill(sky,0,0,960,720);
  wash(g,570,215,315,302,night?'#fde7d347':'#fff9c496');
  oval(g,570,213,62,62,night?'#fff0c6':'#fffdea');
  if(night){
   for(let i=0;i<124;i++){
    const x=rand()*960,y=rand()*380;
    if(Math.hypot(x-570,y-213)>69)star(g,x,y,1+rand()**3*6,'#fffcd9',4,.19);
   }
   star(g,347,148,19,'#fff6db',4,.15);star(g,755,233,12,'#fff1c9',4,.17);
  }
  for(let i=0;i<17;i++){
   const x=rand()*960,y=110+rand()*260;
   for(let j=0;j<7;j++)oval(g,x+24*j,y+sin(j)*13,42+rand()*33,8+rand()*13,night?'#f4b6b722':'#fff9ee63');
  }
  const ridges=night?['#99849e','#796897','#574d79','#393e63']:['#bbd1cc','#88b6bc','#689a99','#3f826d'];
  for(let i=0;i<4;i++){
   const a=rand()*tau;
   g.fillStyle=ridges[i];g.beginPath();g.moveTo(0,563);
   for(let k=0;k<=48;k++){
    const y=336+i*54+(50-9*i)*sin(k*.24+a)+11*cos(k*.41)+rand()*(17-i*3);
    g.lineTo(k*20,y);
   }
   g.lineTo(960,600);g.lineTo(0,600);g.fill();
  }
  // Distant clock spires, a warm row of windows and the shore below.
  for(const [x,y,s] of [[310,403,.83],[347,363,1.17],[386,394,.88],[432,423,.56]]){
   fill(night?'#51466d':'#d6ac86',x-14*s,y,28*s,556-y);
   g.beginPath();g.moveTo(x-20*s,y);g.lineTo(x,y-57*s);g.lineTo(x+20*s,y);
   g.fillStyle=night?'#35365c':'#466673';g.fill();
   for(let j=0;j<5;j++)fill('#ffe49c',x-3,y+12+j*17,5,8);
   star(g,x,y-58*s,5,'#ffdf94');
  }
  fill(night?'#524c76':'#79bdbe',0,544,960,176);
  for(let j=0;j<510;j++){
   const x=rand()*960,y=544+rand()*173;
   fill(Math.abs(x-570)<rand()*95?'#ffdc9d97':'#fffbd845',x,y,rand()*45,1+rand()*2.4);
  }
  for(const s of [-1,1]){
   const edge=s===1?960:0;
   const leaf=night?'#313856':'#316354';
   for(let j=0;j<12;j++){
    const x=edge-s*(34+rand()*229),y=572+s*11+rand()*97;
    const h=rand()*188+97;
    fill(leaf,x-4,y-h*.52,8,h*.54);
    for(let k=0;k<3;k++){
     g.fillStyle=leaf;g.beginPath();g.moveTo(x,y-h*(1-k*.19));
     g.lineTo(x-39-7*k,y-h*(.49-k*.19));g.lineTo(x+39+7*k,y-h*(.49-k*.19));g.fill();
    }
   }
   oval(g,edge,734,464,134,leaf);
   for(let j=0;j<60;j++)oval(g,edge-s*rand()*325,641+rand()*98,5,4,j%2?'#ffdc81':'#f4b8a3');
  }
  map.needsUpdate=true;
 }
 render(false);
 return {paint,render};
}

// Canvas-backed notice boards carry readable English at any zoom. Lecture
// titles can be changed without recompiling or rebuilding the hall.
export function chalk(root,x,y,z,w,h,id,heading,yaw=0){
 const {g,map}=sheet(1024,Math.round(1024*h/w));
 const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:map||null,color:map?0xffffff:0x254444}));
 panel.position.set(x,y,z);panel.rotation.y=yaw;panel.name='Chalk & gold';root.add(panel);
 function write(title){
  if(!g)return;
  const H=g.canvas.height;
  g.fillStyle=id==='stars'?'#373351':'#234443';g.fillRect(0,0,1024,H);
  g.strokeStyle='#deb677';g.lineWidth=4;g.strokeRect(16,16,992,H-32);
  g.textAlign='center';g.textBaseline='middle';
  const words=(label,v,size,c='#fff3cc',u=512,max=887)=>{
   g.fillStyle=c;g.font='bold '+size+'px Georgia, serif';g.fillText(String(label),u,v,max);
  };
  if(id==='academy'){
   words('H I G H B E L L    •    A L G O R I T H M S',H*.161,23,'#eac382');
   words(title||'Can we do better?',H*.39,62);
   const nodes=[[326,.733],[441,.614],[441,.829],[575,.614],[575,.829],[698,.733]];
   for(const [a,b] of [[0,1],[0,2],[1,3],[1,4],[2,4],[3,5],[4,5]]){
    g.beginPath();g.moveTo(nodes[a][0],H*nodes[a][1]);g.lineTo(nodes[b][0],H*nodes[b][1]);
    g.strokeStyle='#a8cbbb';g.lineWidth=3;g.stroke();
   }
   nodes.forEach(([x,y],j)=>{
    oval(g,x,H*y,21,21,j===0?'#ffcf75':'#e1e4c8');
    words('sabcde'[j],H*y,27,'#234443',x);
   });
   for(let i=0;i<6;i++)star(g,i%2?830+i*12:180-i*14,H*(.54+.063*i),7+5*(i%3),'#d0b176');
  }else if(id==='cafe'||id==='stars'){
   words(heading,H*.204,77);words('•   H O U S E    S P E C I A L S   •',H*.414,32,'#edc284');
   (id==='cafe'?['Meadow tea','Maple latte','Fireside cocoa']:['Star milk','Lake soda','Fireside cocoa']).forEach((s,i)=>{
    const x=198+i*315;star(g,x,H*.602,18,'#eeb96e');words(s,H*.77,45,'#fff4d7',x,270);
   });
  }else{
   words(title||heading,H*.51,86);
  }
  map.needsUpdate=true;
 }
 write(id==='academy'?null:heading);
 return write;
}
