import * as T from '../vendor/three.module.min.js';
import {paper} from '../paper.js';

const {PI,sin,cos}=Math,turn=PI*2;
const tones={
 academy:'#dec2a3',market:'#d9b18d',library:'#a96343',cafe:'#ba784d',rail:'#b7815b',
 lake:'#4d9fa8',garden:'#93b572',woods:'#739163',tower:'#485274',stars:'#625c82'
};

// Draw in metres on one sheet. The soft shadows under the scenery share its
// texture. No projected shadow maps or extra transparent planes on phones.
export function floorPaper(root,id,mobile,rnd){
 const canvas=globalThis.document?.createElement('canvas'),g=canvas?.getContext('2d');
 const n=mobile?768:1024,color=tones[id];
 const material=paper({color,lift:.06});
 const floor=new T.Mesh(new T.PlaneGeometry(144,144),material);
 floor.name='Painted '+id+' floor';
 floor.rotation.x=-PI/2;floor.position.y=id==='lake'?-.05:0;root.add(floor);
 if(!g?.createRadialGradient)return ()=>{};
 canvas.width=canvas.height=n;
 g.setTransform(n/32,0,0,n/32,n/2,n/2);
 g.fillStyle=color;g.fillRect(-16,-16,32,32);
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;
 texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;
 texture.repeat.setScalar(144/32);texture.offset.setScalar(.5-144/64);
 texture.anisotropy=2;material.color.set(0xffffff);material.map=texture;
 const choose=list=>list[Math.floor(rnd()*list.length)];
 function arc(x,z,r,c,w,start=0,end=turn){
  g.beginPath();g.arc(x,z,r,start,end);
  if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke()}else{g.fillStyle=c;g.fill()}
 }
 function wash(x,z,w,h,c='#41233384'){
  g.save();g.translate(x,z);g.scale(w,h);
  const gradient=g.createRadialGradient(0,0,0,0,0,1);
  gradient.addColorStop(0,c);gradient.addColorStop(.54,c.slice(0,7)+'41');gradient.addColorStop(1,c.slice(0,7)+'00');
  g.fillStyle=gradient;g.fillRect(-1,-1,2,2);g.restore();
 }
 function line(x,z,u,v,c,w){
  g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,z);g.lineTo(u,v);g.stroke();
 }
 function radial(count,draw){
  for(let i=0;i<count;i++){g.save();g.rotate(turn*i/count);draw(i);g.restore()}
 }
 function diamond(x,z,r,c){
  g.save();g.translate(x,z);g.rotate(PI/4);g.fillStyle=c;g.fillRect(-r,-r,r*2,r*2);g.restore();
 }
 function planks(tones,width){
  for(let j=-Math.ceil(16/width);j<=16/width;j++){
   const z=j*width;
   for(let x=-21+rnd()*4;x<16;){
    const w=2.7+rnd()*2;
    g.fillStyle=choose(tones);g.fillRect(x,z,w,width);
    line(x,z,x+w,z,'#54322650',.033);line(x,z,x,z+width,'#54322650',.026);
    line(x,z+.04,x+w,z+.04,'#ffe5b640',.037);
    for(let i=0;i<4;i++){
     const a=x+rnd()*w*.65,b=z+width*rnd();
     line(a,b,a+w*.28,b+.02,'#42212c16',.018);
    }
    for(const dz of [.18,.82])arc(x+.095,z+dz*width,.027,'#532f2960');
    x+=w;
   }
  }
 }
 function cobbles(size,colors){
  for(let row=-Math.ceil(17/size);row<17/size;row++){
   for(let x=-18+(row%2)*size*.68;x<17;x+=size*1.36){
    const z=row*size,w=size*1.36-.045,h=size-.045,r=.085;
    g.beginPath();g.moveTo(x+r,z);
    g.arcTo(x+w,z,x+w,z+h,r);g.arcTo(x+w,z+h,x,z+h,r);
    g.arcTo(x,z+h,x,z,r);g.arcTo(x,z,x+w,z,r);
    g.fillStyle=choose(colors);g.fill();
    line(x+r,z+.04,x+w-r,z+.04,'#ffe9ca5a',.04);
   }
  }
 }
 if(id==='lake'){
  for(let i=0;i<95;i++){
   const x=32*rnd()-16,z=32*rnd()-16;
   wash(x,z,1+3*rnd(),.6+1.7*rnd(),choose(['#1d60899f','#a0e2cbad','#41849790']));
  }
  for(let i=0;i<440;i++){
   const x=32*rnd()-16,z=32*rnd()-16,w=.14+rnd()*.6;
   line(x,z,x+w,z+.013,'#c7fff249',.024+rnd()*.03);
   if(i%3===0)line(x+.13,z+.11,x+.31,z+.11,'#cefff077',.03);
  }
  for(let i=0;i<42;i++){
   const x=26*rnd()-13,z=26*rnd()-13,r=.2+rnd()*.65;
   arc(x,z,r,'#c7fff27d',.04,.15,1.8);arc(x,z,r+.13,'#c7fff245',.036,.55,3.6);
  }
 }else if(id==='woods'||id==='garden'){
  for(let i=0;i<110;i++)wash(30*rnd()-15,30*rnd()-15,rnd()*2+1,rnd()*2+1,choose(['#346b4e7d','#cfe98576']));
  if(id==='garden'){
   arc(0,0,8.9,'#d1bb8c');arc(0,0,8.36,'#789165');arc(0,0,8.19,'#eee3b3');arc(0,0,8.04,'#cfbf92');
   arc(0,0,7.13,'#bba77c',.08);arc(0,0,2.7,'#f3e0b55a',.06);
   radial(60,i=>{
    const major=i%5===0;
    line(0,-7.9,0,major?-7.24:-7.59,major?'#796442':'#968866',major?.115:.047);
    if(major)diamond(0,-6.96,.13,'#957146');
   });
   radial(12,()=>arc(0,-2.75,2.75,'#91785131',.043));
  }else{
   wash(0,0,10,10,'#dabe79c4');
   for(let i=0;i<90;i++){
    const a=i*2.399,r=8*Math.sqrt(rnd());
    wash(r*sin(a),r*cos(a),.35+rnd(),.5+rnd(),choose(['#ecdd8f6a','#4c7b455c','#c89b666d']));
   }
   for(let i=0;i<550;i++){
    const x=rnd()*22-11,z=rnd()*22-11;
    g.beginPath();g.ellipse(x,z,.043,.13,rnd()*turn,0,turn);
    g.fillStyle=choose(['#f7cd7a78','#244d3860','#ffe9ac85']);g.fill();
   }
  }
 }else if(id==='tower'||id==='stars'){
  for(let i=0;i<96;i++)wash(30*rnd()-15,30*rnd()-15,2+rnd()*2,.7+rnd()*2,choose(['#372e6492','#a572996a','#45828b5f']));
  for(let i=0;i<1050;i++){
   const x=rnd()*32-16,z=rnd()*32-16;
   arc(x,z,.01+rnd()**3*.05,'#f2eedf98');
   if(i%29===0)diamond(x,z,.072,'#ffe0ad');
  }
  if(id==='tower'){
   for(const radius of [1,2.4,4.6,6.4,7.48,8.2,8.36])arc(0,0,radius,'#ffde9fa8',radius>7?.064:.027);
   radial(96,i=>line(0,-8.1,0,i%4===0?-7.55:-7.89,'#ffda91ba',.044));
   radial(8,()=>{
    g.beginPath();g.moveTo(0,-5.7);g.lineTo(.52,-.7);g.lineTo(0,0);g.lineTo(-.52,-.7);
    g.fillStyle='#ffde9f40';g.fill();
    diamond(0,-6.9,.14,'#efc988');arc(0,-6.9,.33,'#ffe2aad9',.04);
   });
  }else{
   for(const x of [-2.1,2.1]){
    arc(x,0,5.5,'#f2b5db76',.056);arc(x,0,5.63,'#ffdb9855',.024);
    for(let i=0;i<36;i++)diamond(x+cos(i*turn/36)*5.5,sin(i*turn/36)*5.5,.068,'#f4d3a4be');
   }
   arc(0,0,8.1,'#f4c4bfa6',.13);arc(0,0,8.3,'#f4c4bf93',.05);
  }
 }else if(id==='library'||id==='cafe'||id==='rail'){
  planks(['#b97853','#c1805b','#c4845c','#bb7953','#c88960'],id==='rail'?.46:.7);
  if(id==='library'){
   const frame=(r,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.strokeRect(-r,-r+1,2*r,2*r-2)};
   g.fillStyle='#437575';g.fillRect(-7.3,-6.3,14.6,12.6);
   frame(7.3,'#3b383d69',.16);frame(7.22,'#d29e65',.14);frame(6.89,'#315c60',.45);
   frame(6.65,'#f6d08e',.06);frame(6.54,'#f6d08e66',.045);
   radial(2,()=>{
    for(let x=-6.9;x<=6.93;x+=.46){
     diamond(x,-5.9,.11,'#efc48f');line(x,-6.4,x,-6.58,'#e3c59c',.065);
    }
    for(let z=-5.5;z<5.51;z+=.5)diamond(6.9,z,.11,'#efc48f');
   });
   for(let x=-5;x<=5;x++)for(let z=-4;z<=4;z++)diamond(x*1.1,z*1.1,.084,'#d9bd7840');
  }else if(id==='cafe'){
   arc(0,0,7.65,'#864938');arc(0,0,7.55,'#edbd81');arc(0,0,7.41,'#b85b49');
   arc(0,0,6.86,'#f6d4a2',.06);arc(0,0,6.71,'#f6d4a291',.04);
   radial(48,()=>{diamond(0,-7.15,.14,'#f5cc89');diamond(0,-7.15,.075,'#b85b49')});
   radial(10,()=>arc(0,-1.93,2.53,'#f6d4a23f',.04));
  }else{
   for(const s of [-1,1]){
    line(-16,7.32*s,16,7.32*s,'#e9c663',.22);
    for(let x=-16;x<16;x+=.65)line(x,7.07*s,x+.34,7.07*s,'#ffda85',.074);
   }
   g.fillStyle='#847c70';g.fillRect(-16,-12.4,32,4.64);
   g.fillStyle='#8cac6b';g.fillRect(-16,-16,32,3.6);
  }
 }else{
  if(id==='academy'){
   cobbles(1.3,['#e0caac','#d8bea2','#ddc5a9','#e3c9ad']);
   arc(0,0,7.92,'#9a6855',.38);arc(0,0,7.62,'#f6e4b9',.1);
   radial(32,()=>diamond(0,-7.92,.107,'#f0cd96'));
   radial(8,()=>{diamond(0,-7.04,.33,'#876453a3');diamond(0,-7.04,.22,'#efca8c')});
  }else{
   cobbles(.79,['#e2bc9f','#dfb698','#e1bb9e','#dcb597','#e1b497']);
   radial(16,i=>{
    const c=i%2?'#bf574f':'#328982';
    arc(0,0,7.55,c,.42,.01,PI/8-.01);arc(0,0,7.55,'#fbe4b5',.075,.08,.31);
   });
  }
 }
 // Fade to the edge color instead of repeating the central clock or rug.
 const edge=g.createRadialGradient(0,0,12,0,0,15.9);
 edge.addColorStop(0,color+'00');edge.addColorStop(1,color);
 g.fillStyle=edge;g.fillRect(-16,-16,32,32);
 return wash;
}
