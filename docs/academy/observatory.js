import {node,btn,body,tools,openPage,close} from './ui.js';
import {catalogue,aligned,nearest,wrap,nightLog,skyChart,paintObject} from './celestial.js';

const phases=[
 ['Day','낮','Wildflower light','들꽃이 환히 빛나는 낮'],
 ['Evening','저녁','Apricot sunset','살구빛 노을이 지는 저녁'],
 ['Night','밤','Starlit valley','별빛이 비치는 골짜기']
];
function copy(el,en,ko){el.textContent=en;el.dataset.ko=ko}
let panorama;
function backdrop(){
 if(!panorama)panorama=skyChart(innerWidth<720?2048:3584,false);
 return panorama;
}
export function observatory({mode=0,change,user,observe=false,target}){
 const log=nightLog(user,user==='demo-self'?null:undefined);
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
   node('p','','Switch to night and find five wonders in the sky above Highbell.','밤으로 바꾸고 아카데미 밤하늘에서 다섯 가지 신비한 천체를 찾아보세요.'),
   node('small','',log.found.size+' / '+catalogue.length+' recorded on this device','이 기기에 기록한 천체 수'));
  invitation.append(preview,story,btn('Use telescope','밤으로 바꾸고 망원경으로 관측하기',start));
  body.append(grid,invitation);
 }
 function start(){
  if(mode!==2){mode=2;change(2)}
  openPage('observatory','Star Observatory','별 관측소');
  tools.append(btn('Sky & time','하늘과 시간대 선택',picker));
  const scope=node('div','scope'),view=node('div','scope-view'),canvas=node('canvas');
  const coords=node('span','scope-coords'),reticle=node('i','scope-cross');
  const zoom=btn('1×','배율 바꾸기',()=>{magnification=magnification===3?1:magnification+1;draw()},'scope-zoom');
  const guide=node('div','scope-guide');
  const hint=btn('Hint','아직 발견하지 않은 천체 근처로 이동',()=>locate(next()),'scope-hint');
  const record=btn('Record','가운데 맞춘 천체를 관측 일지에 기록하기',recordStar,'scope-record');
  const status=node('div'),title=node('h3'),note=node('p');
  status.setAttribute('aria-live','polite');status.append(title,note);
  const ledger=node('div','scope-ledger'),count=node('strong','scope-count'),stamps=node('div','scope-stamps');
  const caption=node('span','','Drag or use arrow keys to scan. Tap an object to center it.','끌거나 방향키를 눌러 하늘을 둘러보세요. 천체를 누르면 가운데로 이동합니다.');
  const logButtons=catalogue.map((p,i)=>{
   const b=btn('','',()=>locate(p),'scope-stamp');
   const icon=node('canvas');icon.width=104;icon.height=80;
   const g=icon.getContext('2d');if(g)paintObject(g,p,52,40,22);
   b.append(icon,node('span','','0'+(i+1)));stamps.append(b);return b;
  });
  function updateLedger(){
   const done=log.found.size;
   copy(count,done===catalogue.length?'All five found ✧':done+' / '+catalogue.length+' found',done===catalogue.length?'다섯 천체를 모두 발견했습니다!':done+'개 발견 · 총 '+catalogue.length+'개');
   logButtons.forEach((b,i)=>{
    const p=catalogue[i],known=log.found.has(p.id);
    b.dataset.known=known;
    b.dataset.ko=known?p.name[1]:p.hint[1];
    b.setAttribute('aria-label',known?p.name[0]:'Hint '+(i+1)+' · '+p.hint[0]);
   });
   hint.hidden=done===catalogue.length;
  }
  ledger.append(count,stamps,caption);
  canvas.tabIndex=0;canvas.setAttribute('role','application');
  canvas.setAttribute('aria-label','Telescope. Use the arrow keys to pan, plus or minus to zoom, and Enter to record.');
  reticle.setAttribute('aria-hidden','true');
  view.append(canvas,reticle,coords,zoom);
  guide.append(status,hint,record);
  scope.append(view,guide,ledger);
  body.append(scope);
  const atlas=backdrop(),g=canvas.getContext('2d');
  let az=15,alt=29,magnification=1,scale=1,width=0,height=0,drag=null,tracked=null;
  const next=()=>catalogue.find(p=>!log.found.has(p.id));
  function locate(p){
   if(!p)return;
   tracked=p;
   az=p.az+(log.found.has(p.id)?0:8);alt=p.alt;
   magnification=log.found.has(p.id)?2:1;
   draw();canvas.focus({preventScroll:true});
  }
  function recordStar(){
   const p=aligned(az,alt);if(!p)return;
   log.record(p.id);updateLedger();
   tracked=null;az=p.az;alt=p.alt;magnification=2;draw();canvas.focus({preventScroll:true});
  }
  function describe(){
   const p=aligned(az,alt),target=tracked||next();
   const known=p&&log.found.has(p.id);
   record.hidden=!!known;record.disabled=!p;
   view.dataset.on=!!p;
   if(known){copy(title,...p.name);copy(note,...p.note)}
   else if(p){
    copy(title,'In focus','초점이 맞았습니다.');
    copy(note,...p.hint);
   }else if(target){
    const dx=wrap(target.az-az),dy=target.alt-alt;
    const dir=(Math.abs(dx)>2?dx>0?'→':'←':'')+(Math.abs(dy)>2?dy>0?'↑':'↓':'');
    copy(title,dir+'  '+target.hint[0],dir+'  '+target.hint[1]);
    copy(note,'Center the object in the brass sight, then record it.','천체를 황동 조준선의 중앙에 맞추고 Record 버튼으로 기록하세요.');
   }else{
    copy(title,'Keeper of the night sky','밤하늘의 기록자');
    copy(note,'Your collection is complete. Choose any stamp below to visit it again.','모두 기록했습니다. 아래에서 천체를 선택하면 다시 관측할 수 있어요.');
   }
   logButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(catalogue[i]===p)));
  }

  function draw(){
   if(!canvas.isConnected)return;
   width=canvas.clientWidth;height=canvas.clientHeight;if(!width||!height)return;
   const ratio=Math.min(globalThis.devicePixelRatio||1,2);
   const w=Math.round(width*ratio),h=Math.round(height*ratio);
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   scale=Math.max(width/130,height/50)*magnification;
   az=wrap(az);alt=Math.max(12,Math.min(60,alt));
   g.setTransform(ratio,0,0,ratio,0,0);
   const north=height/2-(90-alt)*scale;
   g.fillStyle='#b898ac';g.fillRect(0,0,width,height);
   for(const a of [-360,0,360])g.drawImage(atlas,width/2+(a-180-az)*scale,north,scale*360,scale*90);
   for(const p of catalogue){
    const x=width/2+wrap(p.az-az)*scale,y=height/2+(alt-p.alt)*scale;
    if(x<-20*scale||x>width+20*scale)continue;
    paintObject(g,p,x,y,p.r*scale);
   }
   const shadow=g.createRadialGradient(width/2,height/2,0,width/2,height/2,Math.hypot(width,height)*.5);
   shadow.addColorStop(.4,'#09122500');shadow.addColorStop(1,'#091225bd');
   g.fillStyle=shadow;g.fillRect(0,0,width,height);
   const bearing=String(Math.round(az+360)%360).padStart(3,'0');
   copy(coords,'Az '+bearing+'°   ·   Alt '+Math.round(alt)+'°','방위각과 고도각입니다. 북쪽은 아카데미 첨탑 방향입니다.');
   copy(zoom,magnification+'×','현재 '+magnification+'배 · 배율 바꾸기');
   describe();
  }
  canvas.onpointerdown=e=>{
   if(drag)return;
   canvas.setPointerCapture(e.pointerId);
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,az,alt,moved:false};
  };
  canvas.onpointermove=e=>{
   if(!drag||e.pointerId!==drag.id)return;
   const x=e.clientX-drag.x,y=e.clientY-drag.y;
   if(!drag.moved&&Math.hypot(x,y)<5)return;
   drag.moved=true;az=drag.az-x/scale;alt=drag.alt+y/scale;draw();
  };
  canvas.onpointerup=e=>{
   if(!drag||e.pointerId!==drag.id)return;
   const tap=!drag.moved;drag=null;if(!tap)return;
   const box=canvas.getBoundingClientRect();
   az+=(e.clientX-box.left-width/2)/scale;alt-=(e.clientY-box.top-height/2)/scale;
   const {star,d}=nearest(az,alt);
   if(d<star.r*1.55){az=star.az;alt=star.alt}
   draw();
  };
  canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=null};
  canvas.onkeydown=e=>{
   const step=(e.shiftKey?10:3)/magnification;
   switch(e.key){
    case 'ArrowLeft':az-=step;break;
    case 'ArrowRight':az+=step;break;
    case 'ArrowUp':alt+=step;break;
    case 'ArrowDown':alt-=step;break;
    case '+':case '=':magnification=Math.min(3,magnification+1);break;
    case '-':magnification=Math.max(1,magnification-1);break;
    case 'Enter':case ' ':recordStar();break;
    default:return;
   }
   e.preventDefault();e.stopPropagation();draw();
  };
  if(globalThis.ResizeObserver){
   const observer=new ResizeObserver(()=>canvas.isConnected?draw():observer.disconnect());
   observer.observe(canvas);
  }
  updateLedger();draw();canvas.focus({preventScroll:true});
  if(target)locate(catalogue.find(item=>item.id===target));
 }
 if(observe)start();else picker();
}
