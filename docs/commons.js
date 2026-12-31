(() => {
'use strict';
const $=id=>document.getElementById(id);
function el(tag,text,cls=''){
 const item=document.createElement(tag);item.className=cls;item.textContent=text;return item;
}
const action=(text,run)=>{const b=el('button',text);b.type='button';b.onclick=run;return b};
const titles={routes:'조수의 군도',wall:'살아 있는 여백',merge:'두 물길의 축제',dp:'기억의 천문대',desk:'내 책상'};
const tips={focus:'방해 금지 중에는 대화를 주고받지 않아요. 친구의 질문은 공동 노트에서 직접 열어볼 수 있어요.',
 question:'질문 표시가 친구들에게 보여요. 대화에 올린 글은 질문으로 강조됩니다.',
 chat:'쉬는 시간에 친구와 이야기하거나 다른 사람의 질문에 답해 보세요.'};
window.initCommons=({send,openStudy,announce,modeNames,pause,online})=>{
 const dlg=$('commons'),stream=$('talkStream'),list=$('boardList'),pad=$('scribble');
 let attempt=0;
 let mode='focus',unread=0,revisions=[],history=[],base=0,sketch=[],attached='',drawing=null,pending=false;
 const last=()=>revisions.at(-1)?.rev??0;
 function note(s=''){$('postFeedback').textContent=s}
 function badge(){
  $('unread').textContent=String(unread);
  $('unread').hidden=mode==='focus'||!unread;
 }
 function launch(board){
  pause();
  $('conversation').hidden=board;$('notebook').hidden=!board;
  $('commonsTitle').textContent=board?'종이배와 공동 노트':'내 상태와 대화';
  note();if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
  if(board){renderBoard();if(!$('noteText').value&&!sketch.length)base=last()}
  else{unread=0;badge();renderMessages()}
 }
 $('closeCommons').onclick=()=>dlg.close();
 $('board').onclick=()=>launch(true);
 $('talk').onclick=()=>launch(false);
 const options=[...$('modes').querySelectorAll('button')];
 function setMode(value){
  mode=value;
  $('talkLabel').textContent=modeNames[mode];
  $('talk').dataset.mode=mode;$('modeTip').textContent=tips[mode];
  for(const b of options)b.setAttribute('aria-pressed',String(mode===b.dataset.mode));
  stream.hidden=$('say').hidden=mode==='focus';
  if(mode==='focus'){unread=0;history=[];stream.replaceChildren()}
  badge();note();
 }
 for(const b of options)b.onclick=()=>{if(!online()||!send({type:'mode',mode:b.dataset.mode}))note('카페에 연결한 뒤 다시 시도해 주세요.')};
 function lessonButton(item){
  return action('종이배 열기 · '+titles[item.lesson],()=>{dlg.close();openStudy(item.lesson,item.text)});
 }
 function renderMessages(){
  stream.replaceChildren();
  if(!history.length)stream.append(el('p','이제부터 도착하는 질문과 대화가 여기 보여요.'));
  for(const m of history){
   const row=el('article','',m.mode==='question'?'question':'');
   row.append(el('b',(m.mode==='question'?'질문 · ':'')+m.name),el('p',m.text));
   if(titles[m.lesson])row.append(lessonButton(m));
   stream.append(row);
  }
  stream.scrollTop=stream.scrollHeight;
 }
 function message(m,own){
  if(mode==='focus')return;
  history.push(m);history=history.slice(-60);
  if(own){$('sayText').value='';note()}
  if(dlg.open&&!$('conversation').hidden)renderMessages();
  else if(!own){unread++;badge()}
 }
 $('say').onsubmit=e=>{
  e.preventDefault();
  const text=$('sayText').value.trim();
  if(text&&mode!=='focus'&&!send({type:'chat',text}))note('연결을 기다리는 중입니다. 다시 보내 주세요.');
 };
 function paint(canvas,points){
  const c=canvas.getContext('2d');c.clearRect(0,0,600,320);c.strokeStyle='#264a64';c.fillStyle='#264a64';c.lineWidth=4;c.lineCap='round';c.lineJoin='round';
  let prev=null;
  for(const [x,y] of points){
   if(x<0){prev=null;continue}
   if(prev){c.beginPath();c.moveTo(...prev);c.lineTo(x*2,y*2);c.stroke()}
   else{c.beginPath();c.arc(x*2,y*2,2,0,7);c.fill()}
   prev=[2*x,2*y];
  }
 }
 function point(e){
  if(e.pointerId!==drawing)return;
  if(sketch.length>=360){note('그림이 가득 찼어요. 지금까지 그린 내용을 공유할 수 있어요.');return}
  const box=pad.getBoundingClientRect(),last=sketch.at(-1);
  const x=Math.max(0,Math.min(300,Math.round((e.clientX-box.left)*300/box.width)));
  const y=Math.max(0,Math.min(160,Math.round((e.clientY-box.top)*160/box.height)));
  if(last&&last[0]>=0&&Math.hypot(x-last[0],y-last[1])<2.6)return;
  sketch.push([x,y]);paint(pad,sketch);
 }
 pad.onpointerdown=e=>{
  if(e.button!==0||drawing!==null||sketch.length>=359)return;
  drawing=e.pointerId;pad.setPointerCapture(drawing);
  if(sketch.length)sketch.push([-1,-1]);point(e);
 };
 pad.onpointermove=point;
 pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{if(drawing===e.pointerId)drawing=null};
 $('wipe').onclick=()=>{sketch=[];paint(pad,sketch)};
 function draft(item={},replay=false){
  base=last();sketch=(item.sketch||[]).map(p=>[...p]);
  $('noteText').value=item.text||'';attached=item.lesson||'';
  $('sketchPad').open=!!sketch.length;paint(pad,sketch);
  $('noteLabel').textContent=(item.rev?'제'+item.rev+'판에서 이어 쓰기':attached?'종이배 질문 · '+titles[attached]:'새 풀이 또는 반례');
  if(replay)$('writeNote').scrollIntoView({block:'nearest'});
  note();
 }
 function renderBoard(){
  list.replaceChildren();
  const sample=el('article','','question');
  sample.append(el('b','첫 종이배 · 조수의 군도'),el('p','등대까지 바로 가면 7분이야. 다리가 두 개인 길을 고르면 5분 안에 갈 수 있을까?'),
   action('처음 문제 열기',()=>{dlg.close();openStudy('routes','〔지도 7-0-st-st〕 직통 다리를 건너니 7분이 걸렸어요.')}));
  list.append(sample);
  for(const item of [...revisions].reverse()){
   const row=el('article','',item.lesson?'question':'');
   row.append(el('b','제'+item.rev+'판 · '+item.name+' · '+new Date(item.now).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'})),el('p',item.text));
   if(item.sketch?.length){
    const c=document.createElement('canvas');c.width=600;c.height=320;paint(c,item.sketch);row.append(c);
   }
   if(titles[item.lesson])row.append(lessonButton(item));
   row.append(action(item.rev===last()?'이어 쓰기':'이 판에서 복원',()=>draft(item,true)));
   list.append(row);
  }
 }
 function board(records,own=false){
  revisions=records||[];
  if(own){
   pending=false;draft();note('이 방의 공동 노트에 남겼어요.');list.scrollTop=0;
  }else if(!$('noteText').value&&!sketch.length)base=last();
  if(dlg.open&&!$('notebook').hidden)renderBoard();
 }
 $('cancelNote').onclick=()=>draft();
 $('writeNote').onsubmit=e=>{
  e.preventDefault();
  const text=$('noteText').value.trim();
  if(!text||pending)return;
  if(base!==last()){base=last();note('친구가 먼저 새 판을 남겼어요. 읽어 보고 다시 공유해 주세요.');return}
  if(!online()||!send({type:'revise',base,text,sketch,lesson:attached||undefined})){note('카페 연결 후에 공유해 주세요.');return}
  pending=true;note('이 방에 공유하는 중…');
  const ticket=++attempt;
  setTimeout(()=>{if(ticket===attempt&&pending){pending=false;note('공유 결과를 확인하지 못했어요. 목록을 확인해 주세요.')}},8000);
 };
 window.cafePostcard=({lesson,text})=>{
  window.cafeLessons?.close();launch(true);
  draft({lesson,text},true);
  note('풀던 지도를 함께 보낼 수 있어요. 공유 버튼을 누르면 친구에게 공개됩니다.');
 };
 function error(reason){
  pending=false;
  if(reason==='conflict')base=last();
  const text=({slow:'잠시 뒤에 다시 보내 주세요.',conflict:'새 판을 확인한 뒤 다시 공유해 주세요.',focus:'방해 금지 중에는 대화가 꺼져 있어요.',board:'메모와 그림의 길이를 확인해 주세요.'})[reason]||'보내지 못했어요. 160자 안에서 작성해 주세요.';
  if(dlg.open)note(text);else announce(text);
 }
 return {welcome(m,items){pending=false;setMode(m);board(items)},setMode,message,board,error};
};
})();
