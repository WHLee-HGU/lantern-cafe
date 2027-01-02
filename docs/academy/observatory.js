import {node,btn,body,tools,panel,openPage,close} from './ui.js';
import {whaleSight,viewAngle,bearingAt} from './sky-sight.js';
import {flatSky,flatScale} from './flat-sky.js';
import {catalogue,wrap,paintObject} from './celestial.js?v=15';

const phases=[
 ['Day','낮','Wildflower light','들꽃이 환히 빛나는 낮'],
 ['Evening','저녁','Apricot sunset','살구빛 노을이 지는 저녁'],
 ['Night','밤','Starlit valley','별빛이 비치는 골짜기']
];
function copy(el,en,ko){el.textContent=en;el.dataset.ko=ko}
export function observatory({mode=0,change,watch,observe=false,target,view=()=>null}){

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
   node('p','','Watch the sky above campus or follow the whale from the tower.','탑에서 지금 캠퍼스의 하늘을 보고 하늘고래를 따라가 보세요.'));
  invitation.append(preview,story,btn('Use telescope','지금 하늘을 망원경으로 관측하기',start));
  body.append(grid,invitation);
  if(watch){
   const tour=btn('','캠퍼스와 하늘고래를 따라가는 2분간의 시네마틱 감상',watch,'film-invite');
   const name=node('span');
   name.append(node('strong','','Cinematic view'),node('small','','Eight scenes across campus · 2 min loop'));
   tour.append(name,node('i','','▶'));body.append(tour);
  }
 }
 function start(){
  if(target==='kite'&&mode!==2){mode=2;change(2)}
  openPage('observatory','Star Observatory','별 관측소');
  const clock=node('div','scope-clock');
  clock.setAttribute('role','group');clock.setAttribute('aria-label','Time of day');
  const switches=phases.map(([name,ko],i)=>btn(name,ko+' 하늘로 바꾸기',()=>chooseTime(i)));
  clock.append(...switches);tools.append(clock);
  const scope=node('div','scope'),canvas=node('canvas','scope-sky');
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches;
  const small=globalThis.innerWidth<740||globalThis.matchMedia?.('(pointer:coarse)').matches;
  const p=catalogue.find(k=>k.id===target);
  const sun=()=>({az:-23,alt:mode===1?9:13});
  const camera={...sun(),zoom:1};
  if(p)Object.assign(camera,{az:p.az,alt:p.alt,zoom:1.36});
  let drifting=false,following=false,quiet=false;
  let width,height,scale,ratio,destination,observer,fallback,focal;
  let last=0,time=0,magnification=1;
  const active=()=>canvas.isConnected&&panel.open&&panel.dataset.page==='observatory';
  const bar=node('div','scope-bar');
  const drift=btn('','',()=>setDrift(!drifting),'scope-drift');
  const less=btn('−','축소',()=>zoom(1/1.31),'scope-step');
  const more=btn('+','확대',()=>zoom(1.31),'scope-step');
  const follow=btn('Sky whale','유영하는 하늘고래를 따라 관측하기',()=>track(!following),'scope-whale');
  follow.setAttribute('aria-label','Sky whale');
  const ahead=btn('Next view  ›','다른 하늘 풍경 감상하기',next,'scope-next');
  const hide=btn('Hide','화면을 눌러 메뉴를 다시 표시할 수 있습니다.',()=>setQuiet(true),'scope-hide');
  canvas.tabIndex=0;canvas.setAttribute('role','application');
  canvas.setAttribute('aria-label','Campus sky. Pan with the arrow keys, zoom with plus or minus, use Space to drift and H to hide or show controls.');
  less.setAttribute('aria-label','Zoom out');more.setAttribute('aria-label','Zoom in');
  bar.setAttribute('role','group');bar.setAttribute('aria-label','Sky controls');
  bar.append(drift,less,more,follow,ahead,hide);
  scope.append(canvas,bar);body.append(scope);
  function setQuiet(value){
   quiet=value;
   if(value)canvas.focus({preventScroll:true});
   scope.dataset.quiet=String(value);
  }
  function phaseButtons(){
   switches.forEach((button,i)=>button.setAttribute('aria-pressed',String(mode===i)));
  }
  function chooseTime(next){
   if(mode===next)return;
   mode=next;change(mode);phaseButtons();
   if(!following){
    Object.assign(camera,{...sun(),zoom:1});
    if(mode===2)return track(true);
    setDrift(!reduced);
   }
   draw();
  }
  function track(value){
   setDrift(false);following=value;
   if(value)camera.zoom=1;
   follow.setAttribute('aria-pressed',String(value));
   draw();
  }
  function setDrift(value){
   if(following)camera.zoom=clamp(magnification,1,3.2);
   following=false;follow.setAttribute('aria-pressed','false');
   drifting=value;destination=null;
   copy(drift,value?'Ⅱ  Pause':'▷  Drift',value?'자동 이동 멈추기':'하늘을 천천히 둘러보기');
   drift.setAttribute('aria-pressed',String(value));
   if(value&&reduced)last=0;
  }
  function resize(){
   if(!active())return;
   width=canvas.clientWidth;height=canvas.clientHeight;
   if(!width||!height)return;
   ratio=Math.min(globalThis.devicePixelRatio||1,Math.sqrt(2400000/(width*height)),2);
   if(!view()){canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)}
   draw();
  }
  function zoom(delta){
   if(!following)setDrift(false);
   camera.zoom=clamp(camera.zoom*delta,1,3.2);draw();
  }
  function next(){
   const az=destination?.end.az??camera.az;
   if(mode===2)return visit(nextScenery(az));
   const views=[sun(),{az:77,alt:5},{az:126,alt:0},{az:166,alt:1},{az:-144,alt:3}];
   visit(nextScenery(az,views));
  }
  function visit(star){
   setDrift(false);
   const end={az:star.az,alt:star.alt,zoom:1.25};
   if(reduced){Object.assign(camera,end);draw();return}
   destination={start:{...camera},end,elapsed:0};
  }
  function draw(dt=0){
   if(!width||!height||!active())return;
   const render=view(),seconds=Date.now()*.001,whale=whaleSight(seconds);
   if(following){
    camera.az=whale.az;camera.alt=whale.alt;
   }
   camera.az=wrap(camera.az);
   camera.alt=clamp(camera.alt,render?-18:4,render?84:70);
   const aspect=width/height;
   // A gentle optical correction keeps the whole animal in frame through the far turn.
   const fit=render?clamp(whale.distance*Math.max(.86,aspect)*.51/23,1,2.2)
    :clamp(whale.distance*width/(flatScale(width,height,1)*57.3*38),.32,2.2);
   const zoom=camera.zoom*(following?fit:1);
   magnification=zoom;
   focal=height*.5/Math.tan(viewAngle(aspect,zoom)*Math.PI/360);
   scale=render?focal*Math.PI/180:flatScale(width,height,zoom);
   if(more.disabled!==(camera.zoom>=3.2))more.disabled=camera.zoom>=3.2;
   if(less.disabled!==(camera.zoom<=1))less.disabled=camera.zoom<=1;
   const frame={width,height,ratio,mode,az:camera.az,alt:camera.alt,zoom,time,dt,seconds,whale};
   if(scope.dataset.live!==String(!!render))scope.dataset.live=String(!!render);
   if(render)render(frame);
   else if(render===null){
    if(!fallback){
     canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
     fallback=flatSky(canvas,small,reduced);
    }
    fallback(frame);
   }
  }
  function tick(now){
   if(!active()){observer?.disconnect();return}
   if(!document.hidden&&now-last>=(reduced&&!drifting&&!following?100:32)){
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
     camera.alt+=((mode===2?25:10)+3*Math.sin(time*.064)-camera.alt)*dt*.085;
    }
    draw(dt);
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
   if(drifting||destination||following&&touch.size===1)setDrift(false);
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
   const x=e.clientX-box.left-width*.5,y=e.clientY-box.top-height*.5;
   const {az,alt}=view()?bearingAt(camera.az,camera.alt,focal,x,y):{az:camera.az+x/scale,alt:camera.alt-y/scale};
   const star=mode===2&&catalogue.find(s=>Math.hypot(wrap(az-s.az),alt-s.alt)<s.r*1.75);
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
    case 'Enter':next();break;
    case 'Escape':if(quiet)setQuiet(false);else return;break;
    default:return;
   }
   e.preventDefault();e.stopPropagation();draw();
  };
  if(globalThis.ResizeObserver){
   observer=new ResizeObserver(()=>active()?resize():observer.disconnect());
   observer.observe(canvas);
  }
  phaseButtons();setQuiet(false);
  if(target==='whale'||mode===2&&!p)track(true);
  else setDrift(!p&&!reduced);
  resize();canvas.focus({preventScroll:true});
  globalThis.requestAnimationFrame?.(tick);
 }
 if(observe)start();else picker();
}

const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function nextScenery(az,views=catalogue){
 const rotation=star=>((star.az-az-1)%360+360)%360;
 return views.reduce((first,star)=>rotation(star)<rotation(first)?star:first);
}
