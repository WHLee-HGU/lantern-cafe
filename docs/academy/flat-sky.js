import {catalogue,wrap,skyChart,skyline,paintObject,gleam} from './celestial.js?v=15';
import {seed} from './land-map.js';

// A panoramic fallback for devices without a working WebGL context.
// The view bearings and the whale position come from the same telescope controls.
export const flatScale=(width,height,zoom)=>Math.max(width/120,height/54)*zoom;
export function flatSky(canvas,small,reduced){
 const g=canvas.getContext('2d');
 const size=small?2048:3584,clouds=seed(9475);
 const puffs=Array.from({length:20},(_,i)=>({
  az:180-18*(i+clouds()*.51),alt:9+clouds()*15,width:5+clouds()*6
 }));
 let atlas,hills,phase;
 return function draw({width,height,ratio,mode,az,alt,zoom,time,whale}){
  if(!g||!width||!height)return;
  if(phase!==mode){
   phase=mode;
   atlas=mode===2?skyChart(size,false):null;
   hills=skyline(size);
   if(mode!==2){
    const h=hills.getContext('2d');
    h.save();h.resetTransform();h.globalCompositeOperation='source-atop';
    const tint=h.createLinearGradient(0,size/120,0,size/26);
    tint.addColorStop(0,mode?'#fab5a9d9':'#cae1ead9');
    tint.addColorStop(1,mode?'#865f7bcd':'#6ca695da');
    h.fillStyle=tint;h.fillRect(0,0,hills.width,hills.height);h.restore();
   }
  }
  const scale=flatScale(width,height,zoom),y0=height*.5+alt*scale;
  const xOf=bearing=>width*.5+wrap(bearing-az)*scale;
  const layer=(image,high,deep)=>{
   const y=y0-high*scale;
   if(y>height)return;
   for(const k of [-360,0,360]){
    const x=width*.5+(k-180-az)*scale;
    if(x<width&&x+360*scale>=0)g.drawImage(image,x,y,360*scale+.5,deep*scale);
   }
  };
  g.setTransform(ratio,0,0,ratio,0,0);
  if(reduced)time=0;
  if(mode===2){
   const floor=y0+10*scale;
   g.fillStyle='#080e26';g.fillRect(0,0,width,height);
   g.fillStyle='#1d2a48';g.fillRect(0,floor,width,height);
   layer(atlas,90,90);
   if(!reduced)shimmer(g,width,height,az,y0,scale,time);
   for(const star of catalogue){
    const x=xOf(star.az),y=y0-star.alt*scale,r=scale*star.r;
    if(x<-r*4||x>width+r*4||y<-r*4||y>height+r*4)continue;
    g.drawImage(bodyArt(star,small),x-r*4,y-r*4,r*8,r*8);
   }
  }else{
   const sky=g.createLinearGradient(0,y0-48*scale,0,y0);
   sky.addColorStop(0,mode?'#6f659f':'#77c3e8');
   sky.addColorStop(.68,mode?'#d79a96':'#b3dfed');
   sky.addColorStop(1,mode?'#ffc58e':'#e3f2eb');
   g.fillStyle=sky;g.fillRect(0,0,width,height);
   const x=xOf(-23.27),y=y0-scale*(mode?8.36:14.92);
   const glow=g.createRadialGradient(x,y,0,x,y,scale*30);
   glow.addColorStop(0,'#fff8d6');glow.addColorStop(.087,'#fff8d6');
   glow.addColorStop(.094,mode?'#ffe6adcb':'#fff5d588');glow.addColorStop(1,'#fff0b700');
   g.fillStyle=glow;g.fillRect(0,0,width,height);
   g.fillStyle=mode?'#ffd4ad':'#fffbed';
   for(const p of puffs){
    const x=xOf(p.az-time*.086),y=y0-p.alt*scale,w=p.width*scale;
    if(x+w<0||x-w>width||y-w>height||y+w<0)continue;
    g.beginPath();
    for(let i=-2;i<=2;i++){
     g.moveTo(x+i*w*.32,y);
     g.ellipse(x+i*w*.32,y+Math.abs(i)*w*.039,w*.36,w*(.18-.038*Math.abs(i)),0,0,2*Math.PI);
    }
    g.fill();
   }
   g.fillStyle=mode?'#745474':'#609486';
   g.fillRect(0,y0+10*scale,width,height);
  }
  layer(hills,12,22.5);
  if(whale){
   const x=xOf(whale.az),y=y0-whale.alt*scale;
   const unit=scale*180/Math.PI/Math.max(1,whale.distance);
   if(x>-14*unit&&x<width+14*unit&&y>-7*unit&&y<height+7*unit)swimmer(g,x,y,unit,time,whale.side);
  }
  const shade=g.createRadialGradient(width*.5,height*.5,0,width*.5,height*.5,Math.hypot(width,height)*.51);
  shade.addColorStop(.5,'#070c2400');shade.addColorStop(1,mode===2?'#070c2473':'#44284826');
  g.fillStyle=shade;g.fillRect(0,0,width,height);
 };
}

function swimmer(g,x,y,unit,time,side){
 // The broad tail oscillates behind the shoulders. Foreshorten the body on turns.
 const wave=Math.sin(.83*time-.34),fluke=Math.sin(.83*time-1.16);
 g.save();g.translate(x,y);g.scale(unit*(side<0?-1:1),unit);
 g.rotate(-.077*Math.cos(.33*time));
 const s=Math.max(.24,Math.abs(side));
 g.scale(s,1);
 const ink=g.createLinearGradient(0,-2,0,2);
 ink.addColorStop(0,'#101d51');ink.addColorStop(.55,'#345bab');ink.addColorStop(1,'#428bb7');
 g.fillStyle=ink;g.beginPath();g.moveTo(10,-.48);
 g.bezierCurveTo(9,-1.93,1,-2.74,-3,-1.54);
 g.quadraticCurveTo(-4.2,-2,-5,-1.74);g.lineTo(-4.65,-1.17);
 g.quadraticCurveTo(-6.4,-.68,-9,wave*1.18-.32);
 g.quadraticCurveTo(-10,-1.1+fluke,-12,-1.52+fluke);
 g.quadraticCurveTo(-11,wave,-9.64,1.04*wave);
 g.quadraticCurveTo(-10,1.16+fluke,-11.75,1.54+fluke);
 g.quadraticCurveTo(-10,1.8+wave,-9,wave*1.18+.26);
 g.bezierCurveTo(-4.5,.32,6.4,5.1,10,-.48);g.fill();
 g.save();g.clip();
 g.fillStyle='#ffe0ab';g.beginPath();g.moveTo(10,-.48);
 g.bezierCurveTo(6,.74,2,1.48,-4.2,.82);g.lineTo(3,4);g.lineTo(10,3);g.fill();
 g.strokeStyle='#ce966d';g.lineWidth=.035;
 for(let i=1;i<4;i++){
  g.beginPath();g.moveTo(10,-.48);g.bezierCurveTo(7,.34+i*.4,4,1.1+i*.32,2,1.1+i*.26);g.stroke();
 }
 g.restore();
 g.fillStyle='#26497d';g.beginPath();g.moveTo(2,.26);
 g.quadraticCurveTo(.1,1.3,-2.5,3.9+.5*wave);g.quadraticCurveTo(1.39,3.6+.5*wave,3,.42);g.fill();
 g.fillStyle='#0d1a42';g.strokeStyle='#ffbc54';g.lineWidth=.083;
 g.beginPath();g.ellipse(4.8,.08,.2/s,.2,0,0,2*Math.PI);g.fill();g.stroke();
 const points=[[-5,-.36],[-3.4,-1.05],[-2.65,-.61],[-1,-1.37],[.43,-1.2],[1,-.68],[2.4,-1],[3.5,-1.52]];
 g.lineWidth=.037;g.beginPath();
 for(const p of points)g.lineTo(...p);
 g.stroke();g.scale(1/s,1);
 for(const [u,v] of points)gleam(g,u*s,v,.15,'#ffecb7');
 g.restore();
}

// Bake the painted bodies only as they enter the viewing window. This keeps
// the rings and spiral crisp without redrawing thousands of dust motes per frame.
const sprites=new Map();
function bodyArt(star,mobile){
 if(!sprites.has(star.id)){
  if(sprites.size>=5)sprites.delete(sprites.keys().next().value);
  const sheet=document.createElement('canvas'),n=mobile?832:1152;
  sheet.width=sheet.height=n;
  paintObject(sheet.getContext('2d'),star,n/2,n/2,n/8);
  sprites.set(star.id,sheet);
 }
 return sprites.get(star.id);
}
function shimmer(g,width,height,az,y0,scale,time){
 g.save();g.globalCompositeOperation='lighter';
 // Translucent folds of light slide over the fine stationary threads.
 const step=Math.max(2,width/380),length=scale*16;
 const veil=g.createLinearGradient(0,-length,0,0);
 veil.addColorStop(0,'#8547f700');veil.addColorStop(.62,'#6f7aff17');
 veil.addColorStop(.9,'#4dffd829');veil.addColorStop(1,'#93f8e100');
 g.fillStyle=veil;
 for(let x=-length*.43;x<width;x+=step){
  const a=(180+az+(x-width*.5)/scale)*Math.PI/180;
  const wave=6*Math.sin(3*a+.24*Math.sin(a*7)+.29*Math.sin(time*.21));
  const hem=20-wave-2*Math.sin(12*a+.42*Math.sin(time*.28))-.7*Math.sin(22*a);
  const y=y0-hem*scale;
  if(y<0||y>height+length)continue;
  const strength=.5+.5*Math.sin(7*a+time*.37);
  g.save();g.translate(x,y);
  g.transform(1,0,-.21-.17*Math.cos(a*4+time*.18),1,0,0);
  g.globalAlpha=strength*strength;g.fillRect(0,-length,step+.25,length);g.restore();
 }
 for(let j=0;j<290;j++){
  const x=width*.5+wrap(j*137.508-az)*scale,y=y0-((j*27.217)%61+9)*scale;
  if(x<-8||x>width+8||y<-8||y>height+8)continue;
  const intensity=.58+.4*Math.sin(time*(j%4*.32+.56)+j*7.372);
  g.globalAlpha=intensity;
  gleam(g,x,y,(.07+.18*intensity)*scale,j%3?'#c9f6ff':'#ffe7b2');
 }
 g.globalAlpha=1;
 const cycle=(time+3)%12,phase=(cycle-2.4)/2;
 if(phase>0&&phase<1){
  const round=Math.floor((time+3)/12);
  const x=width*(.74+Math.sin(round*2.14)*.18)-phase*height*.63;
  const y=height*(.083+phase*.38);
  const len=height*(.16+.12*phase);
  g.globalAlpha=Math.sin(Math.PI*phase)**1.6;
  g.translate(x,y);g.rotate(-.56);
  const paint=g.createLinearGradient(0,0,len,0);
  paint.addColorStop(0,'#e8fdff');paint.addColorStop(.3,'#88f4ff63');paint.addColorStop(1,'#afffff00');
  g.fillStyle=paint;g.beginPath();g.moveTo(0,-1.1);g.lineTo(len,0);g.lineTo(0,1.1);g.fill();
  gleam(g,0,0,4,'#f8feff');
 }
 g.restore();
}
