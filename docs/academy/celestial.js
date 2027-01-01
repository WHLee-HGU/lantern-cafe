import {seed} from './land-map.js';

// Bearings run eastward from the academy spire. These are fictional objects
// in the valley, shared by the actual sky dome and the telescope chart.
export const catalogue=[
 {id:'loom',az:4,alt:25.6,r:4.7,name:['The Weaver','비단을 짜는 행성']},
 {id:'moon',az:36,alt:33,r:3.6,name:['The Honey Moon','꿀빛 달']},
 {id:'tide',az:74,alt:26,r:6.9,name:['The Glass Tide','유리빛 파도']},
 {id:'swift',az:118,alt:24,r:4.9,name:['The Silver Swift','은빛 칼새']},
 {id:'shell',az:161,alt:33,r:6.3,name:['The Rose Spiral','장밋빛 소용돌이']},
 {id:'twins',az:-144,alt:35,r:5.5,name:['The Dancing Twins','춤추는 쌍둥이별']},
 {id:'kite',az:-77,alt:23,r:5.8,name:['The Lost Kite','길 잃은 연']},
 {id:'dawn',az:-39,alt:32,r:4.1,name:['The Little Sunrise','작은 해돋이']}
];
export const wrap=az=>((az+180)%360+360)%360-180;
const rad=Math.PI/180,tau=2*Math.PI;
function dot(g,x,y,r,c){
 g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill();
}
function glow(g,x,y,r,color){
 const a=g.createRadialGradient(x,y,0,x,y,r);
 a.addColorStop(0,color);a.addColorStop(1,color.slice(0,7)+'00');
 g.fillStyle=a;g.fillRect(x-r,y-r,r*2,r*2);
}
export function gleam(g,x,y,r,c){
 g.save();g.translate(x,y);g.scale(r,r);
 glow(g,0,0,2.1,c+'48');g.beginPath();g.moveTo(0,-1.2);
 for(let i=0;i<4;i++){g.quadraticCurveTo(.05,-.06,1.2,0);g.rotate(Math.PI/2)}
 g.fillStyle=c;g.fill();dot(g,0,0,.2,'#fffdf5');g.restore();
}
function ring(g,r,c,w,a=0,b=tau){
 g.beginPath();g.ellipse(0,0,r,r*.254,0,a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke();
}
function orb(g){
 g.rotate(-.36);
 glow(g,0,0,2.85,'#92f8eb66');
 ring(g,1.78,'#ffd29878',.2);ring(g,2.12,'#ffdfaa70',.014);ring(g,1.64,'#ffeac6',.042);ring(g,1.93,'#fff3cf',.025);
 g.save();
 const fog=g.createLinearGradient(-.2,-1,.15,1);
 ['#fff8db','#8adfdb','#58b2c7','#426eab','#735782'].forEach((c,i)=>fog.addColorStop(i/4,c));
 dot(g,0,0,1,fog);g.clip();
 for(const [y,c,w] of [[-.8,'#f8ffe78a',.05],[-.55,'#c9fff85b',.12],[-.32,'#fffbd875',.04],[-.1,'#b7f9e576',.14],[.23,'#16478736',.11],[.39,'#fcdae669',.06],[.66,'#fff09f69',.03]]){
  g.save();g.translate(0,y-.3);ring(g,1.3,c,w,0,Math.PI);g.restore();
 }
 const dust=seed(651);
 for(let j=0;j<42;j++){
  g.save();g.translate(0,dust()*2-1.35);
  ring(g,1.12+dust()*.4,j%2?'#1b556d25':'#fce6ba36',.003+dust()**3*.03,0,Math.PI);g.restore();
 }
 const shade=g.createRadialGradient(-.46,-.55,.2,-.46,-.55,1.67);
 shade.addColorStop(0,'#f2ffff32');shade.addColorStop(.5,'#5149920e');shade.addColorStop(.96,'#181d56af');
 dot(g,0,0,1,shade);
 const rim=g.createRadialGradient(0,0,.84,0,0,1);
 rim.addColorStop(0,'#fff5e000');rim.addColorStop(.94,'#ffeab334');rim.addColorStop(1,'#fffad5d3');
 dot(g,0,0,1,rim);g.restore();
 ring(g,1.78,'#fed697bd',.19,0,Math.PI);ring(g,1.64,'#fff4d5',.035,0,Math.PI);ring(g,1.93,'#fff3cf',.025,0,Math.PI);
 for(let j=0;j<390;j++){
  const t=dust()*Math.PI,r=1.66+dust()*.25;
  dot(g,r*Math.cos(t),r*.254*Math.sin(t),.002+dust()*.012,j%2?'#fff7dc':'#fff7dc6e');
 }
 glow(g,-1.35,-.76,.31,'#ffeca280');dot(g,-1.35,-.76,.112,'#fff5dd');gleam(g,1.72,.31,.26,'#fffad7');
}
function crescent(g){
 glow(g,0,0,3.4,'#ffbf8670');dot(g,0,0,1,'#efd3c154');
 g.save();g.rotate(-.48);
 const shade=g.createRadialGradient(.4,-.35,.1,.32,-.23,1.2);
 shade.addColorStop(0,'#3e416c');shade.addColorStop(.64,'#54547b');shade.addColorStop(1,'#edbf9a');
 dot(g,0,0,1,shade);
 g.beginPath();g.arc(0,0,1,1.31,tau-1.31);g.bezierCurveTo(-.79,-.77,-.79,.77,Math.cos(1.31),Math.sin(1.31));
 g.fillStyle='#fff0c5';g.fill();g.restore();
 for(const [x,y,r] of [[-.7,.13,.083],[-.44,.66,.124],[-.53,.37,.07],[-.76,-.16,.033]])dot(g,x,y,r,'#efc48999');
 gleam(g,.69,-.49,.22,'#fff8e5');dot(g,.87,1.12,.16,'#ffebc0');glow(g,.87,1.12,.57,'#fff4bb81');
}
function comet(g){
 g.rotate(-.38);
 for(const s of [1,-1]){
  const tail=g.createLinearGradient(0,0,3.36,0);tail.addColorStop(0,'#faffff');tail.addColorStop(.37,s>0?'#65c8eaab':'#f3c2ff7e');tail.addColorStop(1,'#6ddbea00');
  g.fillStyle=tail;g.beginPath();g.moveTo(0,.14*s);g.quadraticCurveTo(.73,.31*s,3.4,.9*s);g.quadraticCurveTo(1.31,.03*s,0,-.04*s);g.fill();
 }
 const rnd=seed(37);for(let i=0;i<39;i++)dot(g,rnd()*2.78,.42-rnd()*.84,.01+rnd()*.023,'#c8fff9b0');
 glow(g,0,0,1.1,'#64fffcbe');gleam(g,0,0,.72,'#bcf7ff');dot(g,0,0,.18,'#fcfffa');
}
function pair(g){
 g.rotate(-.5);
 ring(g,1.19,'#ffe4c26b',.017);
 for(const [s,c] of [[1,'#9be9ff'],[-1,'#ffaf79']]){
  glow(g,s,0,1,c+'ca');gleam(g,s,0,.5,c);dot(g,s,0,s>0?.13:.19,'#fffaec');
  dot(g,0,s*.3,.036,c);
 }
}
function kite(g){
 const stars=[[-.84,-.14],[-.36,-.78],[.4,-.52],[.06,.22],[.57,.4],[.87,.21],[1.26,.56]];
 g.beginPath();for(const i of [3,0,1,2,3,4,5,6])g.lineTo(...stars[i]);
 g.strokeStyle='#f6edb97d';g.lineWidth=.022;g.stroke();
 for(const [i,[x,y]] of stars.entries())gleam(g,x,y,.19+.09*(i%2),i===3?'#ffd7a5':'#ffeece');
}
const motifs={loom:orb,moon:crescent,swift:comet,twins:pair,kite,tide:jelly,shell:spiral,dawn:peach};
export function paintObject(g,p,x,y,size,spherical=false){
 g.save();g.translate(x,y);g.scale(size/(spherical?Math.cos(p.alt*rad):1),size);
 motifs[p.id](g);g.restore();
}

function jelly(g){
 g.rotate(.28);
 const random=seed(18);
 for(const [x,y,r] of [[1.4,-.65,.35],[-1.05,.75,.42],[0,-.3,.84]]){
  g.save();g.translate(x,y);g.scale(r,r);
  glow(g,0,0,1.8,'#abe7fe4b');
  const threads=g.createLinearGradient(0,.15,0,2.7);
  threads.addColorStop(0,'#efcefff7');threads.addColorStop(.56,'#8ce6ff95');threads.addColorStop(1,'#89e8ff00');
  for(let j=0;j<18;j++){
   const a=random()-.5,d=random()-.5;
   g.strokeStyle=threads;g.lineWidth=.008+random()**3*.069;
   g.beginPath();g.moveTo(a,.1);
   g.bezierCurveTo(a-d,1,a+d,1.08,a+.07,1.73);
   g.quadraticCurveTo(a-.31,2.4,a+.46,2.76);g.stroke();
  }
  const pearl=g.createLinearGradient(0,-.86,0,.31);
  pearl.addColorStop(0,'#fdfeba');pearl.addColorStop(.18,'#a7fff9');pearl.addColorStop(.72,'#447cb7a0');pearl.addColorStop(1,'#ffccfa');
  g.fillStyle=pearl;
  g.beginPath();g.moveTo(-.94,.12);
  g.bezierCurveTo(-.94,-1.19,.94,-1.19,.94,.12);
  for(let i=0;i<6;i++)g.quadraticCurveTo(.94-(i+.5)*1.88/6,.31,.94-(i+1)*1.88/6,.12);
  g.fill();
  for(let j=-2;j<=2;j++){
   g.strokeStyle='#ecf9e186';g.lineWidth=.012;
   g.beginPath();g.moveTo(0,-.84);g.quadraticCurveTo(j*.34,-.72,j*.32,.1);g.stroke();
  }
  for(let i=0;i<43;i++){
   const a=random()*tau,r=random();
   dot(g,r*Math.sin(a)*.81,-.27+r*Math.cos(a)*.37,.006+random()**4*.028,'#fffad9ce');
  }
  gleam(g,-.37,-.67,.18,'#fffde5');g.restore();
 }
}
function spiral(g){
 g.rotate(-.42);g.scale(1.62,.81);
 const rnd=seed(8249);
 glow(g,0,0,2.17,'#ef92ac7d');glow(g,0,0,.6,'#ffe3a2');gleam(g,0,0,.21,'#fff4d4');
 for(let i=0;i<2900;i++){
  const r=rnd()**1.2*1.55,angle=r*4.85+(i%3)*tau/3+(.5-rnd())*r*.87;
  dot(g,r*Math.cos(angle)+(.5-rnd())*.14,r*Math.sin(angle)+(.5-rnd())*.14,
   .004+rnd()**4*.026,i%3?'#eaabc556':'#ffecb990');
 }
}
function peach(g){
 const sun=g.createRadialGradient(-.57,.42,.06,-.57,.42,1.68);
 for(const [r,c] of [[0,'#ffde9a'],[.24,'#e99479'],[.63,'#9f5677'],[.84,'#513e67'],[1,'#c68584']])sun.addColorStop(r,c);
 glow(g,0,0,2.78,'#f199739d');dot(g,0,0,1,sun);
 g.save();g.clip();g.rotate(.27);
 const rand=seed(8240);
 for(let i=0;i<80;i++){
  const y=rand()*2.2-1;
  g.beginPath();g.moveTo(-1,y);g.bezierCurveTo(-.41,y+.07,.21,y-.16,1,y-.11);
  g.strokeStyle=i%2?'#fdf0bf35':'#6a384729';g.lineWidth=.007+rand()**3*.04;g.stroke();
 }
 g.restore();gleam(g,-.64,.81,.35,'#fff2b6');dot(g,1.23,-.91,.14,'#ffc892');
}

// A tileable, domain-warped value field gives the dust clouds their soft
// watercolour edges. It is baked at half resolution once per sky atlas.
function clouds(g,width){
 const paper=document.createElement('canvas');
 const w=paper.width=width/2,h=paper.height=w/4;
 const ink=paper.getContext('2d');
 const image=ink?.createImageData?.(w,h),data=image?.data;
 if(!data?.length)return;
 const random=seed(90134);
 const cells=Float32Array.from({length:256*256},()=>random());
 const at=(x,y)=>cells[(x&255)|((y&255)<<8)];
 function noise(x,y,n){
  const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
  const dx=u*u*(3-2*u),dy=v*v*(3-2*v);
  const l=a&(n-1),r=(a+1)&(n-1);
  return (1-dy)*(at(l,b)*(1-dx)+at(r,b)*dx)+dy*(at(l,b+1)*(1-dx)+at(r,b+1)*dx);
 }
 const cloud=(x,y)=>.41*noise(x,y,16)+.26*noise(x*2,y*2,32)+.16*noise(x*4,y*4,64)+.1*noise(x*8,y*8,128)+.07*noise(x*16,y*16,256);
 for(let i=0;i<w;i++){
  const x=i/w*16,a=i/w*tau;
  const path=52+15*Math.sin(4*a+.66)+4*Math.cos(7*a);
  const tint=.5+.5*Math.sin(6*a+.9);
  for(let j=0;j<h;j++){
   const y=j/w*16,dy=j/h*90-path;
   const curl=noise(x,y,16)-.5,dx=noise(x+2,y+3,16)-.5;
   const value=cloud(x+curl*.72,y+dx*.68);
   const vein=cloud(x+value*1.13,y+curl*1.35+21);
   const weight=Math.exp(-.0036*dy*dy);
   const strand=Math.exp(-.024*(dy+14*curl)**2);
   const silver=Math.pow(Math.max(0,vein+value*.72-.52),2.2)*strand;
   const vapor=value*weight*(.42+vein);
   const grain=(random()-.5)*6;
   const k=(j*w+i)*4;
   data[k]=vapor*(34+102*tint)+silver*204+grain;
   data[k+1]=vapor*(72-34*tint)+silver*174+grain;
   data[k+2]=vapor*119+silver*169+grain;
   data[k+3]=255;
  }
 }
 ink.putImageData(image,0,0);g.drawImage(paper,0,0,360,90);
}
function curtain(g){
 const rnd=seed(6333);
 const ribbon=g.createLinearGradient(0,-20,0,3);
 for(const [h,c] of [[0,'#bc89fc00'],[.4,'#ae8cfa33'],[.75,'#73faca54'],[.95,'#97ffeb90'],[1,'#b8ffea00']])ribbon.addColorStop(h,c);
 // Two curtains curl and cross. Their hem stays above the mountain silhouettes.
 for(let j=0;j<2;j++)for(let i=0;i<3600;i++){
  const x=i/10,a=x*rad,swirl=3*a+Math.sin(a*7)*.24;
  const y=70+6*Math.sin(swirl+j*.45)+2*Math.sin(12*a+j*.16)+.7*Math.sin(22*a)-j*2.9;
  g.save();
  g.translate(x,y);g.transform(1,0,-.21-.26*Math.cos(a*4),.64+j*.28,0,0);
  g.globalAlpha=(.35+rnd()*.5)*(.2+.8*(.5+.5*Math.sin(5*a+.64))**2);
  g.fillStyle=ribbon;g.fillRect(-.03,-20,.14,23);
  if(x<10)g.fillRect(359.97,-20,.14,23);else if(x>350)g.fillRect(-360.03,-20,.14,23);
  g.restore();
 }
}

// Both the skydome and the panorama see the same gas clouds, stars and
// aurora. The observatory draws the planets separately for sharper close-ups.
let cached;
export function skyChart(width,objects=true){
 width=Math.max(8,Math.round(width/8)*8);
 if(!objects&&cached?.width===width)return cached;
 const c=globalThis.document?.createElement('canvas');if(!c)return;
 c.width=width;c.height=width/4;
 const g=c.getContext('2d');if(!g)return;
 if(!cached||cached.width!==width){
  paintSky(g,width);cached=c;
 }
 if(!objects)return cached;
 const image=cached===c?document.createElement('canvas'):c;
 image.width=width;image.height=width/4;
 const out=image.getContext('2d');
 out.drawImage(cached,0,0);out.scale(width/360,width/360);
 for(const p of catalogue)paintObject(out,p,180+p.az,90-p.alt,p.r,true);
 return image;
}
function paintSky(g,width){
 g.scale(width/360,width/360);
 const rnd=seed(75321),sky=g.createLinearGradient(0,0,0,90);
 for(const [p,color] of [[0,'#080e26'],[.42,'#131b44'],[.61,'#172857'],[.76,'#273c6b'],[.9,'#696694'],[.97,'#cf95ac'],[1,'#fabcaa']])sky.addColorStop(p,color);
 g.fillStyle=sky;g.fillRect(0,0,360,90);
 g.globalCompositeOperation='lighter';
 clouds(g,width);curtain(g);
 for(let i=0;i<16500;i++){
  const x=rnd()*360;
  const y=i<9000?52+15*Math.sin(x*rad*4+.66)+4*Math.cos(x*rad*7)+(rnd()+rnd()+rnd()-1.5)*11:rnd()*85;
  g.globalAlpha=.18+rnd()*.76;
  dot(g,x,y,.017+rnd()**4*(i<9000?.059:.091),i%3?'#d6efff':'#ffdbb9');
 }
 g.globalAlpha=1;
 for(let i=0;i<274;i++){
  const x=rnd()*360,y=8+rnd()*72;
  gleam(g,x,y,.115+rnd()**4*.46,i%3?'#fff5d3':'#aaeaff');
 }
 g.globalCompositeOperation='source-over';
 const cap=g.createLinearGradient(0,0,0,14);
 cap.addColorStop(0,'#080e26');cap.addColorStop(1,'#080e2600');
 g.fillStyle=cap;g.fillRect(0,0,360,14);
}

// A cut-paper skyline, seen from the observatory balcony. The lower edge
// extends beyond the horizon so a portrait viewport never sees a blank band.
export function skyline(width){
 const c=document.createElement('canvas');c.width=width;c.height=width/16;
 const g=c.getContext('2d'),rng=seed(2461);g.scale(width/360,width/360);
 function outline(points,color){
  g.beginPath();for(const p of points)g.lineTo(...p);
  g.fillStyle=color;g.fill();
 }
 function ridge(x,k){
  const a=x*rad;
  return 5.1+k*2.7+1.6*Math.cos(6*a+k)+1.03*Math.sin(11*a+k*2)+.46*Math.cos(28*a+1)+.16*Math.cos(60*a);
 }
 for(let layer=0;layer<3;layer++){
  const color=['#615486','#353a64','#1d2a48'][layer];
  const pts=[];
  for(let i=0;i<=3600;i++)pts.push([i/10,ridge(i/10,layer)+.09*rng()]);
  outline([...pts,[360,24],[0,24]],color);
  if(layer===0)continue;
  for(let i=0;i<1850;i++){
   const x=rng()*360,y=ridge(x,layer),size=(.15+rng()**4*1.45)*layer*.57;
   for(let j=0;j<3;j++){
    const height=y-size*.28*j,side=size*(.27-j*.05);
    outline([[x-side,height+.12],[x,height-size*.69],[x+side,height+.12]],color);
   }
  }
  if(layer===1){
   for(const x of [20,73,109,154,182,256,318]){
    const y=ridge(x,1);
    const tower=(u,w,h,steeple)=>{
     const top=y-h,tip=top-steeple;
     g.fillStyle='#273356';g.fillRect(u-w/2,top,w,h+3);
     outline([[u-w*.67,top+.13],[u,tip],[u+w*.67,top+.13]],'#222848');
     g.fillStyle='#ffd49c';g.fillRect(u-.025,tip-.41,.05,.43);
     dot(g,u,tip-.42,.065,'#ffe6ac');
     for(let j=0;j<Math.floor(h+1);j++)for(let k=0;k<3;k++){
      if(rng()>.65)continue;
      const p=u+(k-1)*w*.28,q=top+.31+j*.61;
      g.fillStyle=rng()>.55?'#ffdbae':'#d49276';g.fillRect(p,q,w*.07,.24);
      glow(g,p,q,.46,'#ffaf643a');
     }
    };
    for(const side of [-1,1]){
     tower(x+side*2.97,1.11,1.42,1.35);
     tower(x+side*1.32,2.02,1,1.01);
    }
    tower(x,1.53,2.93,2.24);
   }
  }
 }
 for(let j=0;j<760;j++){
  const x=rng()*360,y=ridge(x,2)-.83-rng()**3*1.87;
  glow(g,x,y,.24+rng()*.23,'#ffaa7436');dot(g,x,y,.028+rng()*.038,'#ffdcac');
 }
 return c;
}
