import {seed} from './land-map.js';

// Bearings run eastward from the academy spire. These are fictional objects
// in the valley, shared by the actual sky dome and the telescope chart.
export const catalogue=[
 {id:'loom',az:4,alt:25.6,r:3.7,name:['The Weaver','비단을 짜는 행성'],hint:['A pearl inside two gold hoops','금빛 고리를 두른 진주를 찾아보세요.'],
  note:['Two fine rings cross in front of this planet. The old clockmaker used their tilt to set the hands of the academy clock.',
        '행성 앞으로 두 겹의 가느다란 고리가 지나갑니다. 옛 시계공은 그 기울기에 맞춰 아카데미 시곗바늘을 조정했다고 해요.']},
 {id:'moon',az:36,alt:31,r:4.1,name:['The Honey Moon','꿀빛 달'],hint:['A little moon and its lantern','작은 달과 그 등불을 찾아보세요.'],
  note:['The tiny light beneath the crescent is a second moon. In the valley, bakers call the pair a croissant and a crumb.',
        '초승달 아래의 작은 불빛도 달이랍니다. 마을 빵집에서는 이 둘을 크루아상과 빵 부스러기라고 부릅니다.']},
 {id:'swift',az:118,alt:24,r:3.9,name:['The Silver Swift','은빛 칼새'],hint:['A blue light trailing two ribbons','두 줄기 꼬리가 있는 푸른 빛을 찾아보세요.'],
  note:['The comet leaves a long blue thread and a shorter trail of dust. Each year the first student to spot both gets to name the winter festival.',
        '혜성 뒤로 긴 파란 실과 짧은 먼지 꼬리가 이어집니다. 두 꼬리를 처음 발견한 학생이 그해 겨울 축제 이름을 짓는다는 전설이 있어요.']},
 {id:'twins',az:-144,alt:35,r:5.5,name:['The Dancing Twins','춤추는 쌍둥이별'],hint:['One ember and one ice-blue star','주황빛과 얼음빛 별 한 쌍을 찾아보세요.'],
  note:['The twins orbit a common center. Watch the gold and blue marks on the orbit. The café serves a different tea each time the twins trade places.',
        '두 별은 공통의 중심을 돕니다. 궤도 위 금색과 파란색 표식을 보세요. 두 별이 자리를 바꿀 때마다 카페의 차도 바뀐다고 해요.']},
 {id:'kite',az:-77,alt:23,r:5.8,name:['The Lost Kite','길 잃은 연'],hint:['Four stars and a curved tail','네 별과 휘어진 꼬리를 찾아보세요.'],
  note:['Trace the kite’s four corners, then follow its tail. Can you draw the whole constellation without retracing an edge? Try starting at the tip of the tail.',
        '연의 네 모서리와 꼬리를 따라가 보세요. 같은 edge를 두 번 그리지 않고 모두 그릴 수 있을까요? 꼬리 끝에서 시작해 보세요.']}
];
export const wrap=az=>((az+180)%360+360)%360-180;
export const nearest=(az,alt)=>catalogue.map(star=>({star,d:Math.hypot(wrap(star.az-az),star.alt-alt)})).sort((a,b)=>a.d-b.d)[0];
export const aligned=(az,alt)=>{const target=nearest(az,alt);return target.d<=3?target.star:null};
const rad=Math.PI/180,tau=2*Math.PI;
function dot(g,x,y,r,c){
 g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=c;g.fill();
}
function glow(g,x,y,r,color){
 const a=g.createRadialGradient(x,y,0,x,y,r);
 a.addColorStop(0,color);a.addColorStop(1,color.slice(0,7)+'00');
 g.fillStyle=a;g.fillRect(x-r,y-r,r*2,r*2);
}
function gleam(g,x,y,r,c){
 g.save();g.translate(x,y);g.scale(r,r);
 glow(g,0,0,2.1,c+'48');g.beginPath();g.moveTo(0,-1.2);
 for(let i=0;i<4;i++){g.quadraticCurveTo(.05,-.06,1.2,0);g.rotate(Math.PI/2)}
 g.fillStyle=c;g.fill();dot(g,0,0,.2,'#fffdf5');g.restore();
}
function ring(g,r,c,w,a=0,b=tau){
 g.beginPath();g.ellipse(0,0,r,r*.254,0,a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke();
}
function orb(g){
 g.rotate(-.31);
 glow(g,0,0,2.85,'#92f8eb66');
 ring(g,1.78,'#ffd29878',.2);ring(g,1.64,'#ffeac6',.042);ring(g,1.93,'#fff3cf',.025);
 g.save();
 const fog=g.createLinearGradient(-.2,-1,.15,1);
 ['#fff8db','#8adfdb','#58b2c7','#426eab','#735782'].forEach((c,i)=>fog.addColorStop(i/4,c));
 dot(g,0,0,1,fog);g.clip();
 for(const [y,c,w] of [[-.8,'#f8ffe78a',.05],[-.55,'#c9fff85b',.12],[-.32,'#fffbd875',.04],[-.1,'#b7f9e576',.14],[.23,'#16478736',.11],[.39,'#fcdae669',.06],[.66,'#fff09f69',.03]]){
  g.save();g.translate(0,y-.3);ring(g,1.3,c,w,0,Math.PI);g.restore();
 }
 const shade=g.createRadialGradient(-.46,-.55,.2,-.46,-.55,1.67);
 shade.addColorStop(0,'#f2ffff32');shade.addColorStop(.5,'#5149920e');shade.addColorStop(.96,'#181d56af');
 dot(g,0,0,1,shade);g.restore();
 ring(g,1.78,'#fed697bd',.19,0,Math.PI);ring(g,1.64,'#fff4d5',.035,0,Math.PI);ring(g,1.93,'#fff3cf',.025,0,Math.PI);
 dot(g,-1.35,-.76,.112,'#fff5dd');gleam(g,1.72,.31,.26,'#fffad7');
}
function crescent(g){
 glow(g,0,0,3.4,'#ffbf8670');dot(g,0,0,1,'#efd3c154');
 g.save();g.rotate(-.48);dot(g,0,0,1,'#474e7d');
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
const motifs={loom:orb,moon:crescent,swift:comet,twins:pair,kite};
export function paintObject(g,p,x,y,size,spherical=false){
 g.save();g.translate(x,y);g.scale(size/(spherical?Math.cos(p.alt*rad):1),size);
 motifs[p.id](g);g.restore();
}

// A single equirectangular chart. Coordinates are measured in degrees.
// Wrapped brush marks straddling the antimeridian keep both edges continuous.
export function skyChart(width,objects=true){
 const c=globalThis.document?.createElement('canvas');if(!c)return;
 c.width=width;c.height=width/4;
 const g=c.getContext('2d');if(!g)return;
 g.scale(width/360,width/360);
 const rnd=seed(75321),sky=g.createLinearGradient(0,0,0,90);
 for(const [p,color] of [[0,'#0e1738'],[.43,'#14204b'],[.66,'#223866'],[.82,'#465b87'],[.95,'#9183a2'],[1,'#cc99af']])sky.addColorStop(p,color);
 g.fillStyle=sky;g.fillRect(0,0,360,90);
 g.globalCompositeOperation='lighter';
 function paint(x,y,r,c){
  glow(g,x,y,r,c);
  if(x<r)glow(g,x+360,y,r,c);if(x>360-r)glow(g,x-360,y,r,c);
 }
 const path=x=>55+12*Math.sin(x*rad*3-.85)+4*Math.sin(x*rad*8);
 // Broad clouds of stardust with filaments gathered at their center.
 for(let i=0;i<1220;i++){
  const x=rnd()*360,t=rnd()+rnd()+rnd()-1.5;
  const y=path(x)+t*16;
  const tint=Math.sin(x*rad*5)+t>0?'#625193':'#296e84';
  paint(x,y,1.15+rnd()**2*9.4,tint+'0b');
 }
 for(let i=0;i<2150;i++){
  const x=rnd()*360,t=rnd()+rnd()+rnd()-1.5,y=path(x)+t*7+2*Math.cos(x*.24);
  paint(x,y,.26+rnd()**3*3.5,t>0?'#c780ac0c':'#a4b8ff0a');
 }
 for(let i=0;i<9800;i++){
  const x=rnd()*360,y=i<6100?path(x)+(rnd()+rnd()+rnd()-1.5)*9.8:rnd()*85;
  g.globalAlpha=.2+rnd()*.76;
  dot(g,x,y,.024+rnd()**4*(i<6100?.07:.105),i%3?'#d6efff':'#ffdba9');
 }
 g.globalAlpha=1;
 for(let i=0;i<218;i++){
  const x=rnd()*360,y=12+rnd()*67;
  gleam(g,x,y,.16+rnd()**3*.57,i%3?'#fff5d3':'#aaeaff');
 }
 g.globalCompositeOperation='source-over';
 // Even out the zenith where longitudes converge.
 const cap=g.createLinearGradient(0,0,0,14);
 cap.addColorStop(0,'#0e1738');cap.addColorStop(1,'#0e173800');
 g.fillStyle=cap;g.fillRect(0,0,360,14);
 if(objects)for(const p of catalogue)paintObject(g,p,180+p.az,90-p.alt,p.r,true);
 return c;
}

const memory=new Map();
export function nightLog(owner,storage){
 const key='highbell:astronomy:v1:'+(owner||'guest');
 if(storage===undefined)try{storage=globalThis.localStorage}catch{}
 let ids=memory.get(key)||[];
 try{
  const saved=JSON.parse(storage?.getItem(key)||'null');
  if(Array.isArray(saved))ids=ids.concat(saved);
 }catch{}
 const found=new Set(catalogue.filter(p=>ids.includes(p.id)).map(p=>p.id));
 return {found,record(id){
  if(!catalogue.some(p=>p.id===id)||found.has(id))return false;
  found.add(id);memory.set(key,[...found]);
  try{storage?.setItem(key,JSON.stringify([...found]))}catch{}
  return true;
 }};
}
