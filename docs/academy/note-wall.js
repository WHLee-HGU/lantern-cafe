import {node,btn,tools,body,openPage,page,panel,toast} from './ui.js';
import {slotCount,pageCount,pageSize,pageOf,arrangeNotes,nextSlot,validColor} from './note-slots.js?v=20';

const colors=[['Butter','버터'],['Blush','장미'],['Mint','민트'],['Sky','하늘'],['Lavender','라벤더'],['Peach','복숭아']];
const status=(el,en,ko)=>{el.textContent=en;el.dataset.ko=ko};
const plain=s=>s.trim().normalize('NFC').replace(/\s+/gu,' ').replace(/\p{C}/gu,'').replaceAll('<','＜').replaceAll('>','＞').trim();
const limit=360;

function paper(){
 const pad=node('canvas');
 pad.width=600;pad.height=320;
 pad.style.display='block';pad.style.height='auto';
 return pad;
}
function draw(pad,pts){
 const c=pad.getContext('2d');
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,300,160);
 c.fillStyle=c.strokeStyle='#254f49';c.lineWidth=2;c.lineCap=c.lineJoin='round';
 let down=false;c.beginPath();
 for(const [x,y] of pts){
  if(x<0){down=false;continue}
  if(down)c.lineTo(x,y);
  else{c.moveTo(x,y);c.lineTo(x+.01,y);down=true}
 }
 c.stroke();
}
// Preserve stroke boundaries and corners while making room for another pen.
function compact(points){
 const out=[];
 for(let i=0;i<points.length;i++){
  const p=points[i],a=points[i-1],b=points[i+1];
  if(i%2===0&&p[0]>=0&&a?.[0]>=0&&b?.[0]>=0){
   const area=Math.abs((p[1]-a[1])*(b[0]-a[0])-(p[0]-a[0])*(b[1]-a[1]));
   if(area<=Math.hypot(b[0]-a[0],b[1]-a[1]))continue;
  }
  out.push(p);
 }
 return out;
}

function tone(note,n){
 return validColor(note.color)?note.color:n%colors.length;
}
function writeOn(sheet,note,n){
 const message=node('span','nw-message',note.text);
 sheet.dataset.tone=String(tone(note,n));
 sheet.dataset.length=note.text.length>88?'long':note.text.length>48?'medium':'short';
 sheet.dataset.ink=note.sketch?.length?'yes':'no';
 if(note.text)sheet.append(message);
 if(note.sketch?.length){
  const picture=paper();draw(picture,note.sketch);
  picture.setAttribute('aria-label','Sketch by '+note.nick);
  sheet.append(picture);
 }
 sheet.append(node('span','nw-by',note.nick));
}
export function noteWall({state,me,send,chat,ask}){
 let memo='',sketch=[],color=0,slot=null,pending=null,view,current=null;
 const canManage=note=>!!me()&&(me().id===note.author||me().role!=='student');
 const draft=()=>({text:plain(memo),sketch,color,nick:me().nick});
 function reset(){
  view?.stop();view=null;memo='';sketch=[];color=0;slot=pending=current=null;
 }
 function refresh(type){
  if(type==='error'&&pending){
   pending=null;
   if(page('board'))view?.update();
  }
  if(type!=='notes')return;
  const last=state.notes.at(-1);
  let received;
  if(pending&&last?.author===me()?.id&&last.id!==pending.prev&&last.text===pending.text&&JSON.stringify(last.sketch)===pending.sketch){
   // Keep changes made while the previous note was still in transit.
   if(memo===pending.memo&&JSON.stringify(sketch)===pending.sketch&&color===pending.color){
    memo='';sketch=[];color=(color+1)%colors.length;slot=null;
    received=last.id;
   }
   pending=null;
  }
  if(page('board'))view?.render(received);
 }
 function open(){
  view?.stop();
  openPage('board','Notice board','포스트잇 게시판');
  tools.append(btn('Chat','친구와 대화',chat),btn('Questions','공개 질문을 보고 개별 답변 남기기',()=>ask()));
  let selected=null,placing=null,drag=null,stroke=null,slots=arrangeNotes(state.notes),priorTray,priorFocus,priorPage;
  current??=pageOf(Math.max(0,slots.indexOf(state.notes.at(-1))));
  const shell=node('section','nw-shell'),tray=node('section','nw-tray'),editor=node('form','nw-editor');
  const detail=node('div','nw-detail'),surface=node('section','nw-surface'),rail=node('div','nw-rail');
  const grid=node('div','nw-wall'),count=node('strong','nw-count'),tip=node('span','nw-tip');
  const pages=node('nav','nw-pages'),destination=node('small','nw-destination');
  pages.setAttribute('aria-label','Notice board pages');
  const tabs=Array.from({length:pageCount},(_,i)=>{
   const tab=btn('','',()=>turn(i),'nw-page');
   tab.append(node('span','','Page '+(i+1)),node('small'));pages.append(tab);
   return tab;
  });
  const mobile=()=>globalThis.matchMedia?.('(max-width:720px)').matches;
  const add=btn('New note','새 포스트잇 쓰기',()=>compose(null),'solid nw-add');
  const cancel=btn('Cancel','붙일 위치 선택 취소',stopPicking);
  const back=btn('Wall','벽으로 돌아가기',browse,'nw-back');
  const heading=node('div','nw-heading');
  heading.append(node('h3','','New note','포스트잇 쓰기'),back);
  const visibility=state.preview?
   node('small','','Practice wall · Only you can see your posts.','체험 전용 벽입니다. 내가 붙인 메모는 나만 볼 수 있습니다.'):
   node('small','','Visible to both sections for up to 7 days. Keep personal details off the wall.','두 분반과 교직원이 최대 7일간 볼 수 있습니다. 개인 정보는 쓰지 마세요.');
  const swatches=node('div','nw-colors'),sheet=node('div','nw-paper nw-draft'),input=node('textarea');
  const handle=btn('⠿  Drag to wall','끌어서 벽에 붙이거나 눌러서 붙일 곳 고르기',()=>pick('draft'),'nw-grip');
  const footer=node('div','nw-sign'),counter=node('small');
  const actions=node('div','nw-actions'),pin=node('button','solid','Pin note','메모 붙이기');
  const choose=btn('Pick a spot','벽의 빈 곳을 골라 바로 붙이기',()=>pick('draft'));
  const details=node('details','nw-drawing'),pad=paper(),pencil=node('div','nw-ink');
  const undo=btn('Undo stroke','마지막 획 지우기',()=>{
   const i=sketch.findLastIndex(p=>p[0]===-1);
   sketch=i<0?[]:sketch.slice(0,i);
   repaint();
  });
  const clear=btn('Clear','그림 지우기',()=>{sketch=[];repaint()});
  const ink=node('small');
  pin.type='submit';
  grid.setAttribute('aria-label','Cork wall');
  count.setAttribute('aria-live','polite');
  swatches.setAttribute('role','group');swatches.setAttribute('aria-label','Paper colour');
  const samples=colors.map(([en,ko],i)=>{
   const chip=btn('',ko+'색 포스트잇',()=>{color=i;update()});
   chip.setAttribute('aria-label',en);chip.dataset.tone=i;
   swatches.append(chip);return chip;
  });
  input.value=memo;input.maxLength=160;
  input.placeholder='Leave a note for your classmates…';
  input.setAttribute('aria-label','Note text');
  input.oninput=()=>{memo=input.value;update()};
  footer.append(node('strong','',me().nick),counter);
  sheet.append(handle,input,footer);
  pad.setAttribute('aria-label','Draw a diagram with your mouse or finger');
  pencil.append(ink,undo,clear);
  details.append(node('summary','','Add a sketch','손그림 추가'),pad,pencil);
  actions.append(choose,pin);
  editor.append(heading,swatches,sheet,details,destination,actions,visibility);
  tray.append(editor,detail);
  rail.append(count,tip,add,cancel);surface.append(rail,pages,grid);shell.append(tray,surface);body.append(shell);
  enableDrag(handle,'draft');
  const full=()=>state.notes.length>=slotCount;
  const offset=()=>current*pageSize;
  const destinationSlot=()=>full()?slots.indexOf(state.notes[0]):nextSlot(slots,placing?null:slot,current);
  function turn(i){
   if(i===current)return;
   if(!placing){
    if(selected)browse();
    slot=null;
   }
   current=i;grid.scrollTop=0;render();
  }
  function pageTabs(){
   tabs.forEach((tab,i)=>{
    const used=slots.slice(i*pageSize,(i+1)*pageSize).filter(Boolean).length;
    tab.children[1].textContent=used+'/'+pageSize;
    tab.dataset.ko=(i+1)+'쪽 · 메모 '+used+'개 · 빈자리 '+(pageSize-used)+'개';
    tab.setAttribute('aria-label','Page '+(i+1)+' · '+used+' of '+pageSize+' notes');
    tab.setAttribute('aria-pressed',String(i===current));
   });
   grid.setAttribute('aria-label','Cork wall · Page '+(current+1));
  }
  function update(){
   const ready=!pending&&(!!plain(memo)||!!sketch.length);
   counter.textContent=memo.length+' / 160';
   samples.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===color)));
   sheet.dataset.tone=color;
   pin.disabled=!ready;choose.disabled=handle.disabled=!ready||full();
   status(pin,pending?'Pinning…':full()?'Replace oldest':'Pin note',pending?'붙이는 중':full()?'가장 오래된 메모 대신 붙이기':'메모 붙이기');
   count.textContent=state.notes.length+' / '+slotCount;
   if(slot!==null&&slots[slot])slot=null;
   const nextFree=destinationSlot(),target=pageOf(nextFree);
   status(destination,full()?'All pages full. The oldest note on page '+(target+1)+' will be removed.'
    :target===current?'Pin to page '+(current+1):'This page is full. Pin to page '+(target+1)+'.',
    full()?'모든 쪽이 가득 찼어요. '+(target+1)+'쪽에서 가장 오래된 메모가 내려갑니다.'
    :target===current?(current+1)+'쪽에 붙이기':'현재 쪽은 가득 찼어요. '+(target+1)+'쪽에 붙입니다.');
   if(placing&&target!==current){
    status(tip,'Try page '+(target+1)+' for a free spot.',(target+1)+'쪽에 빈자리가 있어요.');
   }else if(placing){
    status(tip,placing==='draft'?'Tap an empty spot to post.':'Choose a new spot.','비어 있는 자리를 누르면 붙습니다.');
   }else if(full()){
    status(tip,'A new note replaces the oldest.','새 메모를 붙이면 가장 오래된 메모가 내려갑니다.');
   }else if(target!==current){
    status(tip,'Full page. New notes go to page '+(target+1)+'.','현재 쪽은 가득 찼어요. 새 메모는 '+(target+1)+'쪽으로 갑니다.');
   }else{
    status(tip,'Tap a note to read it or a free spot to write.','메모를 눌러 읽거나 빈 곳을 눌러 쓸 수 있어요.');
   }
   shell.dataset.picking=String(!!placing);cancel.hidden=!placing;add.hidden=!!placing;
   tray.inert=!!placing;
   for(const cell of grid.children){
    const n=Number(cell.dataset.slot);
    cell.dataset.chosen=String(n===slot);
    if(!slots[n])cell.tabIndex=placing||n===nextFree?0:-1;
    else cell.inert=!!placing;
   }
  }
  function repaint(){
   draw(pad,sketch);
   undo.disabled=clear.disabled=!sketch.length;
   status(ink,sketch.length+' / '+limit,'그림 좌표 '+sketch.length+' / '+limit+'개');
   update();
  }
  function trace(e,first=false){
   const box=pad.getBoundingClientRect();
   const x=Math.max(0,Math.min(300,Math.round((e.clientX-box.left)*300/box.width)));
   const y=Math.max(0,Math.min(160,Math.round((e.clientY-box.top)*160/box.height)));
   const last=sketch.at(-1);
   if(!first&&last&&Math.hypot(x-last[0],y-last[1])<2)return;
   const n=first&&sketch.length?2:1;
   if(sketch.length+n>limit)sketch=compact(sketch);
   if(sketch.length+n>limit){
    stroke=null;toast('Drawing full. Undo a stroke to keep drawing.','그림이 가득 찼어요. 마지막 획을 지우고 이어 그리세요.');return;
   }
   if(n===2)sketch.push([-1,-1]);
   sketch.push([x,y]);repaint();
  }
  pad.onpointerdown=e=>{
   if(stroke!==null||e.button!==0)return;
   stroke=e.pointerId;pad.setPointerCapture(stroke);trace(e,true);
  };
  pad.onpointermove=e=>{if(stroke===e.pointerId)trace(e)};
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(stroke===e.pointerId)stroke=null};
  details.ontoggle=()=>{if(details.open)actions.scrollIntoView({block:'nearest'})};
  details.open=!!sketch.length;
  function copy(points){
   if(sketch.length){
    toast('Clear your drawing before copying another.','다른 그림을 복사하려면 먼저 작성 중인 그림을 지워 주세요.');
   }else sketch=compact(points);
   compose(null);details.open=true;repaint();
  }
  function fitText(){
   const message=detail.querySelector('.nw-message'),full=detail.querySelector('.nw-full');
   if(!full)return;
   // Handwriting fonts can overhang by several pixels even on a single line.
   full.hidden=!message||message.scrollHeight<=message.clientHeight+Math.ceil(parseFloat(getComputedStyle(message).lineHeight)*.28);
  }
  const sizing=typeof ResizeObserver==='function'?new ResizeObserver(fitText):null;
  function browse(){
   sizing?.disconnect();selected=placing=null;
   shell.dataset.tray='closed';
   detail.hidden=true;editor.hidden=false;
   tray.scrollTop=0;update();
  }
  function compose(n){
   browse();slot=n;
   shell.dataset.tray='open';
   update();input.focus({preventScroll:true});
  }
  function show(item,n){
   if(placing)return;
   selected=item.id;
   shell.dataset.tray='open';
   editor.hidden=true;detail.hidden=false;tray.scrollTop=0;
   const when=new Date(item.at).toLocaleString('en',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
   const head=node('div','nw-heading'),controls=node('div','nw-actions');
   const paper=node('article','nw-paper nw-large'),info=node('p','nw-full',item.text);
   const close=btn('← Back','메모 닫기',browse);
   head.append(close,node('small','',when));
   writeOn(paper,item,n);
   if(!mobile())controls.append(btn('New note','새 포스트잇 쓰기',()=>compose(null),'solid'));
   if(canManage(item)){
    const move=btn('Move','빈 곳을 골라 옮기기',()=>pick(item.id),'nw-move');
    move.disabled=full();
    const remove=btn('Remove','쪽지 삭제',()=>{
     const confirm=btn('Delete note','모두의 게시판에서 삭제',()=>send({type:'remove',id:item.id}),'solid');
     const cancel=btn('Cancel','삭제 취소',()=>show(item,n));
     controls.replaceChildren(cancel,confirm);cancel.focus();
    });
    controls.append(move,remove);
   }
   if(item.sketch?.length)controls.append(btn('Continue sketch','원본은 남겨 두고 그림을 복사해 새 쪽지에 이어 그리기',()=>copy(item.sketch)));
   detail.replaceChildren(head,paper,info,controls);
   // The square preview stays intact even with 160 wide glyphs and a drawing.
   // Any text which cannot fit is repeated in full beneath it when opened.
   sizing?.disconnect();sizing?.observe(paper);fitText();
   close.focus({preventScroll:true});
  }
  function pick(id){
   if(full()||id==='draft'&&pin.disabled)return;
   priorTray=shell.dataset.tray;priorFocus=document.activeElement;priorPage=current;
   placing=id;shell.dataset.tray='closed';
   turn(pageOf(nextSlot(slots,null,current)));update();
   grid.querySelector('.nw-empty')?.focus();
  }
  function stopPicking(){
   turn(priorPage);
   placing=null;shell.dataset.tray=priorTray;update();
   if(priorFocus?.isConnected)priorFocus.focus();else tabs[current].focus();
  }
  function put(id,n){
   if(slots[n])return;
   placing=null;
   if(id==='draft')post(n);
   else{
    browse();
    if(send({type:'moveNote',id,slot:n}))grid.children[n-offset()]?.scrollIntoView({block:'nearest'});
   }
  }
  function post(n){
   if(pin.disabled)return;
   const text=plain(memo);
   const request=pending={text,memo,sketch:JSON.stringify(sketch),color,prev:state.notes.at(-1)?.id};
   if(!send({type:'note',text,sketch,color,slot:n}))pending=null;
   update();
   if(pending===request)setTimeout(()=>{
    if(pending===request){pending=null;if(page('board'))view?.update()}
   },5000);
  }
  editor.onsubmit=e=>{e.preventDefault();post(destinationSlot())};
  function render(newId){
   stopDrag();
   slots=arrangeNotes(state.notes);
   if(newId){
    const n=slots.findIndex(item=>item?.id===newId);
    if(n>=0)current=pageOf(n);
   }
   pageTabs();
   if(selected&&!slots.some(note=>note?.id===selected)||placing&&(full()||placing!=='draft'&&!slots.some(note=>note?.id===placing)))browse();
   const move=selected&&detail.querySelector('.nw-move');
   if(move)move.disabled=full();
   const cells=slots.slice(offset(),offset()+pageSize).map((item,i)=>{
    const n=offset()+i;
    let cell;
    if(!item){
     cell=btn('+','빈자리에 메모 붙이기',()=>placing?put(placing,n):compose(n),'nw-empty');
     cell.setAttribute('aria-label','Free spot '+(n+1));
    }else{
     cell=node('div','nw-pinned');
     const sheet=btn('','',()=>show(item,n),'nw-paper nw-posted');
     sheet.style.setProperty('--tilt',[-2.6,1.8,-1.1,2.7,-2,1.1][(n*5+item.nick.length)%6]+'deg');
     sheet.setAttribute('aria-label','Read note from '+item.nick+' · '+(item.text||'Drawing'));
     writeOn(sheet,item,n);
     if(item.id===newId)sheet.className+=' nw-fresh';
     cell.append(sheet);
     if(canManage(item)&&!full()){
      const tape=btn('','끌어서 옮기거나 눌러서 옮길 곳 고르기',()=>pick(item.id),'nw-tape');
      tape.setAttribute('aria-label','Move note from '+item.nick);
      cell.append(tape);enableDrag(tape,item.id);
     }else cell.append(node('i','nw-tape'));
    }
    cell.dataset.slot=n;
    return cell;
   });
   grid.replaceChildren(...cells);
   if(newId){
    input.value='';details.open=false;
    browse();repaint();
    const card=grid.querySelector('.nw-fresh');
    card?.focus({preventScroll:true});card?.scrollIntoView({block:'nearest'});
   }
   update();
  }
  // Keep native vertical scrolling on paper and the wall. Only a tape tab or
  // the handle initiates dragging. Both have a keyboard / tap alternative.
  function stopDrag(){
   if(!drag)return;
   if(drag.frame)cancelAnimationFrame(drag.frame);
   drag.over?.classList.remove('nw-target');drag.ghost?.remove();
   drag=null;shell.dataset.dragging='false';
  }
  function track(){
   if(!page('board')||!grid.isConnected){stopDrag();return}
   const {x,y}=drag;
   const box=grid.getBoundingClientRect();
   if(x>=box.left&&x<=box.right&&y>=box.top&&y<=box.bottom){
    if(y>box.bottom-44)grid.scrollTop+=9;
    if(y<box.top+44)grid.scrollTop-=9;
   }
   const over=document.elementFromPoint(x,y)?.closest('.nw-empty');
   if(over!==drag.over){
    drag.over?.classList.remove('nw-target');
    drag.over=over;over?.classList.add('nw-target');
   }
   drag.frame=requestAnimationFrame(track);
  }
  function enableDrag(grip,id){
   let suppress=false;
   grip.addEventListener('click',e=>{
    if(suppress&&e.detail){e.preventDefault();e.stopImmediatePropagation();suppress=false}
   },true);
   grip.onpointerdown=e=>{
    suppress=false;
    if(drag||placing||grip.disabled||e.button!==0||mobile()&&id==='draft')return;
    grip.setPointerCapture(e.pointerId);
    drag={pointer:e.pointerId,x:e.clientX,y:e.clientY};
   };
   grip.onpointermove=e=>{
    if(!drag||drag.pointer!==e.pointerId)return;
    if(!drag.ghost){
     if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
     suppress=true;shell.dataset.dragging='true';
     drag.ghost=node('div','nw-paper nw-ghost');
     const item=id==='draft'?draft():state.notes.find(note=>note.id===id);
     writeOn(drag.ghost,item,slots.indexOf(item));panel.append(drag.ghost);
     drag.frame=requestAnimationFrame(track);
    }
    drag.x=e.clientX;drag.y=e.clientY;
    drag.ghost.style.left=drag.x+'px';drag.ghost.style.top=drag.y+'px';
   };
   grip.onpointerup=e=>{
    if(drag?.pointer!==e.pointerId)return;
    const over=drag.ghost&&document.elementFromPoint(e.clientX,e.clientY)?.closest('.nw-empty');
    stopDrag();if(over)put(id,Number(over.dataset.slot));
   };
   grip.onpointercancel=grip.onlostpointercapture=e=>{if(drag?.pointer===e.pointerId)stopDrag()};
  }
  shell.onkeydown=e=>{
   if(e.key!=='Escape')return;
   if(drag)stopDrag();
   else if(placing)stopPicking();
   else if(selected||mobile()&&shell.dataset.tray==='open')browse();
   else return;
   e.preventDefault();e.stopPropagation();
  };
  view={render,update,stop(){sizing?.disconnect();stopDrag()}};
  browse();repaint();render();
  if(!state.notes.length||memo||sketch.length)shell.dataset.tray='open';
 }
 return {open,refresh,reset};
}
