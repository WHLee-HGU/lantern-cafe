import {node,btn,body,tools,panel,openPage,close} from './ui.js';
import {catalogue,wrap,skyChart,skyline,paintObject,gleam} from './celestial.js?v=15';

const phases=[
 ['Day','낮','Wildflower light','들꽃이 환히 빛나는 낮'],
 ['Evening','저녁','Apricot sunset','살구빛 노을이 지는 저녁'],
 ['Night','밤','Starlit valley','별빛이 비치는 골짜기']
];
function copy(el,en,ko){el.textContent=en;el.dataset.ko=ko}
export function observatory({mode=0,change,user,observe=false,target}){

 function picker(){
  openPage('sky-clock','Sky & telescope','하늘과 천체 관측');
  const grid=node('div','clock-swatches');
  phases.forEach(([name,ko,text,kr],i)=>{
   const swatch=btn('',ko+' · '+kr,()=>{change(i);close()},'sky-swatch');
   swatch.setAttribute('aria-pressed',String(i===Number(mode)));
   swatch.dataset.phase=i;
   swatch.append(node('i'),node('strong','',name),node('small','',text));
   grid.append(swatch);
  });
  const invitation=node('div','scope-invite');
  const preview=node('canvas');preview.width=186;preview.height=132;
  preview.setAttribute('aria-hidden','true');
  const g=preview.getContext('2d');
  if(g)paintObject(g,catalogue[0],93,66,40);
  const story=node('div');
  story.append(node('h3','','Star Observatory','별 관측소'),
   node('p','','Lean back and watch the northern lights drift over the towers.','편히 기대어 탑 너머로 흐르는 오로라와 별빛을 감상하세요.'));
  invitation.append(preview,story,btn('Use telescope','밤으로 바꾸고 망원경으로 관측하기',start));
  body.append(grid,invitation);
 }
 function start(){
  if(mode!==2){mode=2;change(2)}
  openPage('observatory','Star Observatory','별 관측소');
  tools.append(btn('Sky & time','하늘과 시간대 선택',picker));
  const scope=node('div','scope'),canvas=node('canvas','scope-sky');
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
  const small=globalThis.innerWidth<740||globalThis.matchMedia?.('(pointer:coarse)').matches;
  const p=catalogue.find(k=>k.id===target);
  const camera={az:p?.az??(small?5:15),alt:p?.alt??26,zoom:p?1.36:1};
  let drifting=!p&&!reduced,quiet=false;
  let width,height,scale,ratio,destination,observer;
  let last=0,time=0;
  const atlasWidth=small?2048:3584,atlas=skyChart(atlasWidth,false);
  const hills=skyline(atlasWidth),g=canvas.getContext('2d');
  const bar=node('div','scope-bar');
  const drift=btn('','',()=>setDrift(!drifting),'scope-drift');
  const less=btn('−','축소',()=>zoom(1/1.31),'scope-step');
  const more=btn('+','확대',()=>zoom(1.31),'scope-step');
  const ahead=btn('Next view  ›','다른 하늘 풍경 감상하기',()=>visit(nextScenery(destination?.end.az??camera.az)),'scope-next');
  const hide=btn('Hide','화면을 눌러 메뉴를 다시 표시할 수 있습니다.',()=>setQuiet(true),'scope-hide');
  canvas.tabIndex=0;canvas.setAttribute('role','application');
  canvas.setAttribute('aria-label','Night sky. Pan with the arrow keys, zoom with plus or minus, use Space to drift and H to hide or show controls.');
  less.setAttribute('aria-label','Zoom out');more.setAttribute('aria-label','Zoom in');
  bar.setAttribute('role','group');bar.setAttribute('aria-label','Sky controls');
  bar.append(drift,less,more,ahead,hide);
  scope.append(canvas,bar);body.append(scope);
  function setQuiet(value){
   quiet=value;
   if(value)canvas.focus({preventScroll:true});
   scope.dataset.quiet=String(value);
  }
  function setDrift(value){
   drifting=value;destination=null;
   copy(drift,value?'Ⅱ  Pause':'▷  Drift',value?'자동 이동 멈추기':'하늘을 천천히 둘러보기');
   drift.setAttribute('aria-pressed',String(value));
   if(value&&reduced)last=0;
  }
  function resize(){
   if(!canvas.isConnected)return;
   width=canvas.clientWidth;height=canvas.clientHeight;
   if(!width||!height)return;
   ratio=Math.min(globalThis.devicePixelRatio||1,Math.sqrt(2400000/(width*height)),2);
   canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
   draw();
  }
  function zoom(delta){
   setDrift(false);
   camera.zoom=clamp(camera.zoom*delta,1,3.2);draw();
  }
  function visit(star){
   setDrift(false);
   const end={az:star.az,alt:star.alt,zoom:1.25};
   if(reduced){Object.assign(camera,end);draw();return}
   destination={start:{...camera},end,elapsed:0};
  }
  function draw(){
   if(!width||!height)return;
   scale=Math.max(width/120,height/54)*camera.zoom;
   const half=height/2/scale;
   camera.az=wrap(camera.az);
   camera.alt=clamp(camera.alt,half-3,89-half);
   if(more.disabled!==(camera.zoom>=3.2))more.disabled=camera.zoom>=3.2;
   if(less.disabled!==(camera.zoom<=1))less.disabled=camera.zoom<=1;
   const {az,alt}=camera;
   g.setTransform(ratio,0,0,ratio,0,0);
   const y0=height*.5+alt*scale;
   const atlasLayer=(image,high,deep)=>{
    const y=y0-high*scale;
    if(y>height)return;
    for(const k of [-360,0,360]){
     const x=width*.5+(k-180-az)*scale;
     if(x<width&&x+360*scale>=0)g.drawImage(image,x,y,360*scale+.5,deep*scale);
    }
   };
   g.fillStyle='#edb3a5';g.fillRect(0,0,width,height);
   atlasLayer(atlas,90,90);
   if(!reduced)shimmer(g,width,height,az,y0,scale,time);
   for(const star of catalogue){
    const x=width*.5+wrap(star.az-az)*scale,y=y0-star.alt*scale;
    const r=scale*star.r;
    if(x<-r*4||x>width+r*4||y<-r*4||y>height+r*4)continue;
    const sprite=bodyArt(star,small);
    g.drawImage(sprite,x-r*4,y-r*4,r*8,r*8);
   }
   atlasLayer(hills,12,22.5);
   const shade=g.createRadialGradient(width*.5,height*.5,0,width*.5,height*.5,Math.hypot(width,height)*.51);
   shade.addColorStop(.5,'#070c2400');shade.addColorStop(1,'#070c2473');
   g.fillStyle=shade;g.fillRect(0,0,width,height);
  }
  const active=()=>canvas.isConnected&&panel.open&&panel.dataset.page==='observatory';
  function tick(now){
   if(!active()){observer?.disconnect();return}
   if(!document.hidden&&now-last>=33&&(!reduced||drifting)){
    const dt=last?Math.min((now-last)*.001,.09):0;last=now;time+=dt;
    if(destination){
     const {start,end}=destination;
     const t=clamp((destination.elapsed+=dt)/2.2,0,1),ease=t*t*(3-2*t);
     camera.az=start.az+wrap(end.az-start.az)*ease;
     camera.alt=start.alt+(end.alt-start.alt)*ease;
     camera.zoom=start.zoom+(end.zoom-start.zoom)*ease;
     if(t===1)destination=null;
    }else if(drifting){
     const speed=width<height?1.2:.67;
     camera.az+=speed*dt;
     camera.alt+=(27+3*Math.sin(time*.064)-camera.alt)*dt*.085;
    }
    draw();
   }
   requestAnimationFrame(tick);
  }
  const touch=new Map();
  function separation(){
   const [a,b]=touch.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
  }
  canvas.onpointerdown=e=>{
   if(touch.size>=2)return;
   canvas.setPointerCapture(e.pointerId);
   touch.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:false});
   if(touch.size===2)for(const point of touch.values())point.moved=true;
  };
  canvas.onpointermove=e=>{
   const point=touch.get(e.pointerId);if(!point)return;
   const dx=e.clientX-point.x,dy=e.clientY-point.y;
   if(!point.moved&&Math.hypot(dx,dy)<5)return;
   if(drifting||destination)setDrift(false);
   const was=touch.size===2?separation():null;
   Object.assign(point,{x:e.clientX,y:e.clientY,moved:true});
   if(was)camera.zoom=clamp(camera.zoom*separation()/was,1,3.2);
   else{camera.az-=dx/scale;camera.alt+=dy/scale}
   draw();
  };
  canvas.onpointerup=e=>{
   const point=touch.get(e.pointerId);touch.delete(e.pointerId);
   if(!point||point.moved)return;
   if(quiet){setQuiet(false);return}
   const box=canvas.getBoundingClientRect();
   const az=camera.az+(e.clientX-box.left-width*.5)/scale;
   const alt=camera.alt-(e.clientY-box.top-height*.5)/scale;
   const star=catalogue.find(s=>Math.hypot(wrap(az-s.az),alt-s.alt)<s.r*1.75);
   if(star)visit(star);else setQuiet(true);
  };
  canvas.onpointercancel=canvas.onlostpointercapture=e=>touch.delete(e.pointerId);
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-200,200)*.002))};
  canvas.onkeydown=e=>{
   if(e.ctrlKey||e.altKey||e.metaKey)return;
   const step=(e.shiftKey?9:3)/camera.zoom;
   switch(e.key){
    case 'ArrowLeft':setDrift(false);camera.az-=step;break;
    case 'ArrowRight':setDrift(false);camera.az+=step;break;
    case 'ArrowUp':setDrift(false);camera.alt+=step;break;
    case 'ArrowDown':setDrift(false);camera.alt-=step;break;
    case '+':case '=':zoom(1.25);break;
    case '-':zoom(.8);break;
    case ' ':setDrift(!drifting);break;
    case 'H':case 'h':setQuiet(!quiet);break;
    case 'Enter':visit(nextScenery(destination?.end.az??camera.az));break;
    case 'Escape':if(quiet)setQuiet(false);else return;break;
    default:return;
   }
   e.preventDefault();e.stopPropagation();draw();
  };
  if(globalThis.ResizeObserver){
   observer=new ResizeObserver(()=>active()?resize():observer.disconnect());
   observer.observe(canvas);
  }
  setDrift(drifting);setQuiet(false);resize();canvas.focus({preventScroll:true});
  globalThis.requestAnimationFrame?.(tick);
 }
 if(observe)start();else picker();
}

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function nextScenery(az){
 const rotation=star=>((star.az-az-1)%360+360)%360;
 return catalogue.reduce((first,star)=>rotation(star)<rotation(first)?star:first);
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
