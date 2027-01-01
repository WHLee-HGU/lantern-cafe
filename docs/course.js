(() => {
'use strict';
const $=id=>document.getElementById(id),dlg=$('course'),body=$('courseBody');
const key='lantern-cafe:my-desk-v1',headings={room:'내 공간',missions:'과제 미션',notes:'HTML 자료실',gallery:'3D 콘셉트 그림관'};
const art={routes:'routes',wall:'wall',merge:'merge',dp:'dp'};
const gallery=[['campus3d','구름 위의 두 카페'],['cafe3d','별고래가 지나는 밤'],['isles3d','아기 고래에게 가는 길']];
const backdrops=[['desk','새벽 책상'],...gallery];
let data={},course=null,screen='room',request=0,reading=null;
const prompts={
 routes:'두 경로의 소요 시간이 같아지는 조건을 찾으려면 어떤 값들을 먼저 비교해야 할까요?',
 wall:'다리 개수가 적다는 주장에 반례를 만들려면 어떤 두 가지를 구분해야 할까요?',
 merge:'같은 크기의 등불이 섞이면 어떤 정보까지 기록해야 원래 순서를 확인할 수 있을까요?',
 dp:'구름 하나가 경로 수에 미치는 영향을 작은 격자에서 어떻게 추적할 수 있을까요?'
};
function askAbout(item,withAnswer=false){
 window.cafeAsk?.open({
  title:withAnswer?item.title:item.readingTitle,unit:item.unit,kind:withAnswer?'과제 미션':'HTML 자료',
  content:item.mission,context:'학습 목표\n'+item.checklist.map(s=>'• '+s).join('\n'),
  question:item.question||prompts[item.unit],draft:withAnswer?task(item).answer:''
 });
}
function dropReading(){
 if(reading?.timer)clearTimeout(reading.timer);
 reading=null;
}
window.addEventListener?.('message',event=>{
 // A sandboxed lesson has an opaque origin. Accept only its active frame and public text.
 if(!reading||!dlg.open||!reading.viewer.contentWindow||event.source!==reading.viewer.contentWindow||
    event.origin!=='null'||event.data?.type!=='cafe-ask')return;
 const p=event.data.payload;
 if(!p||typeof p.content!=='string'||!p.content.trim())return;
 if(reading.timer)clearTimeout(reading.timer);
 reading.timer=null;
 window.cafeAsk?.open({kind:'HTML 자료',unit:reading.item.unit,title:p.title||reading.item.readingTitle,
  content:p.content,context:p.context,question:p.question});
});
try{data=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
data.tasks=data.tasks||{};
const el=(tag,cls='',text='')=>{const t=document.createElement(tag);t.className=cls;t.textContent=text;return t};
const btn=(label,fn,c='pill')=>{const b=el('button',c,label);b.type='button';b.onclick=fn;return b};
function picture(id){
 const img=el('img');img.alt='';img.loading='lazy';img.src='art/'+id+'.png';return img;
}
function save(){
 try{localStorage.setItem(key,JSON.stringify(data));$('storeNotice').textContent='이 브라우저에 저장됨 · 나만 보기'}
 catch{$('storeNotice').textContent='저장 공간이 부족해요. 답안을 내려받아 주세요.'}
}
function task(item){
 return data.tasks[item.id]??={checks:[],answer:'',done:false,read:false};
}
function tabs(page){
 dropReading();
 screen=page;$('courseTitle').textContent=headings[page];body.scrollTop=0;
 for(const b of $('courseNav').children)b.setAttribute('aria-pressed',String(b.dataset.tab===page));
 body.replaceChildren();dlg.scrollTop=0;
}
function leave(){dropReading();dlg.close();body.replaceChildren()}
function island(item){
 const group=el('div','courseRow');
 if(art[item.unit]){
  group.append(btn('실습 열기',()=>{leave();window.cafeStudy.open(item.unit)}));
  if(window.cafeStudy.canTravel())group.append(btn('섬까지 걷기',()=>{leave();window.cafeStudy.travel(item.unit)}));
 }
 return group;
}
function grid(page){
 tabs(page);
 const grid=el('div','courseGrid');
 course.forEach((item,i)=>{
  const personal=task(item),notes=page==='notes';
  const info=notes?(personal.finished?'읽기 완료':personal.read?'열람함':'읽기'):(personal.done?'완료':personal.answer?'작성 중':'시작하기');
  const tile=btn('',()=>notes?openNote(item):assignment(item),'courseTile');
  const text=el('div');
  text.append(el('small','',String(i+1).padStart(2,'0')+'　'+(notes?'개념 실험':'약 '+item.minutes+'분')),
   el('b','',notes?item.readingTitle:item.title),el('span','',info+'　→'));
  tile.append(picture(art[item.unit]||'flight'),text);grid.append(tile);
 });
 body.append(el('p','intro',page==='notes'?'설명을 읽고 조건을 하나씩 바꾸며 결과를 확인해 보세요.':'목록에서 미션을 골라 답을 작성해 보세요. 답안은 이 기기에만 남습니다.'),grid);
}
function openNote(item){
 tabs('notes');
 const toolbar=el('div','courseRow'),viewer=el('iframe','lessonFrame');
 const url=new URL(item.read,location.href);
 if(url.origin!==location.origin||!url.pathname.startsWith(new URL('materials/',location.href).pathname)){
  body.append(el('p','','이 자료는 자료실 폴더에 있어야 열 수 있습니다.'));return;
 }
 const link=el('a','pill','새 탭에서 열기 ↗');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';
 toolbar.append(btn('‹ 자료 목록',()=>grid('notes')),link,btn('관련 과제',()=>assignment(item),'pill prime'));
 viewer.title=item.readingTitle;viewer.setAttribute('sandbox','allow-scripts');viewer.src=url.href;
 viewer.onload=()=>{task(item).read=true;save()};
 const read=btn('읽기 완료',()=>{task(item).finished=true;save();window.cafeEarn?.('read',item.unit);read.textContent='✓ 읽기 완료'});
 if(task(item).finished)read.textContent='✓ 읽기 완료';
 reading={viewer,item,timer:null};
 const ask=btn('AI에게 물어보기',()=>{
  if(!reading||reading.viewer!==viewer)return;
  if(reading.timer)clearTimeout(reading.timer);
  // No student or room data is sent. The frame cannot be targeted by origin.
  viewer.contentWindow?.postMessage({type:'cafe-ask-request'},'*');
  reading.timer=setTimeout(()=>{if(dlg.open&&reading?.viewer===viewer)askAbout(item)},500);
 },'pill askLaunch');
 ask.onmousedown=e=>e.preventDefault();
 toolbar.append(read);if(window.cafeAsk)toolbar.append(ask);
 body.append(toolbar,viewer);
}
function download(item){
 const t=task(item);
 const lines=[item.title,'',item.mission,'',...item.checklist.map((s,i)=>(t.checks[i]?'[✓] ':'[ ] ')+s),'',t.answer||'(답안 없음)'];
 const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\n')],{type:'text/plain;charset=utf-8'}));
 const a=el('a');a.download=item.id+'-답안.txt';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function assignment(item){
 tabs('missions');data.last=item.id;save();
 const t=task(item),panel=el('article','missionSheet'),bar=island(item);
 bar.prepend(btn('‹ 전체 과제',()=>grid('missions')),btn('HTML 설명 보기',()=>openNote(item)));
 const url=new URL(location.href);url.searchParams.set('mission',item.id);
 const share=btn('과제 링크 복사',async()=>{
  try{await navigator.clipboard.writeText(url.href);share.textContent='복사 완료'}
  catch{const input=el('input');input.value=url.href;input.readOnly=true;bar.append(input);input.select()}
 });
 bar.append(share);
 panel.append(bar,el('h3','',item.title),el('p','',item.mission));
 const editor=el('textarea');editor.rows=6;editor.maxLength=8000;editor.value=t.answer;
 editor.placeholder='실험한 조건과 결과, 그렇게 생각한 이유를 적어 보세요.';
 editor.setAttribute('aria-label','내 과제 답안');
 const hint=el('p','intro'),done=btn('',()=>{
  if(!t.done&&(!t.answer.trim()||!item.checklist.every((_,i)=>t.checks[i]))){
   hint.textContent='답안을 적고 위의 기준을 모두 확인해 주세요.';return;
  }
  t.done=!t.done;save();if(t.done)window.cafeEarn?.('mission',item.unit);update();
 },'pill prime');
 function update(){
  done.textContent=t.done?'다시 작성하기':'완료로 표시';
  hint.textContent=t.done?'자기 점검을 마쳤어요. LMS에 제출하려면 답안을 내려받으세요.':'작성한 답은 자동 저장됩니다. 완료 표시는 개인 기록입니다.';
 }
 item.checklist.forEach((goal,i)=>{
  const l=el('label'),c=el('input');c.type='checkbox';c.checked=!!t.checks[i];
  c.onchange=()=>{t.checks[i]=c.checked;t.done=false;update();save()};
  l.append(c,el('span','',goal));panel.append(l);
 });
 editor.oninput=()=>{t.answer=editor.value;t.done=false;save();update()};
 const buttons=el('div','courseRow');
 buttons.append(done);
 if(window.cafeAsk)buttons.append(btn('AI에게 물어보기',()=>askAbout(item,true),'pill askLaunch'));
 buttons.append(btn('답안 내려받기',()=>download(item)));
 update();panel.append(editor,buttons,hint);body.append(panel);
}
function room(){
 tabs('room');
 const name=$('myName').textContent,stage=el('div','myScene'),lamp=el('div','roomCaption');
 const [pic]=backdrops[data.background]||backdrops[0];
 const image=picture(pic);image.loading='eager';
 const avatar=el('img','deskAvatar');avatar.src=$('myPic').src;avatar.alt='내 캐릭터';avatar.draggable=false;
 function position(){
  avatar.style.left=(data.x??74)+'%';avatar.style.top=(data.y??72)+'%';
 }
 position();
 stage.onpointerdown=e=>{
  if(e.button!==0)return;
  stage.setPointerCapture(e.pointerId);move(e);
 };
 function move(e){
  if(!stage.hasPointerCapture(e.pointerId))return;
  const r=stage.getBoundingClientRect();
  data.x=Math.min(92,Math.max(8,(e.clientX-r.left)*100/r.width));data.y=Math.min(93,Math.max(38,(e.clientY-r.top)*100/r.height));position();
 }
 stage.onpointermove=move;stage.onlostpointercapture=save;
 const progress=Object.values(window.cafeLessons.progress());
 const solved=progress.filter(p=>p.done).length,finished=course.filter(i=>task(i).done).length;
 lamp.append(el('b','',name+'의 작은 우주'),el('span','','실습 '+solved+' / '+progress.length+'　·　과제 '+finished+' / '+course.length));
 stage.append(image,avatar,lamp);
 const backgrounds=el('div','courseRow');
 backdrops.forEach(([id,title],i)=>{
  const choose=btn(title,()=>{data.background=i;save();room()});
  choose.setAttribute('aria-pressed',String(pic===id));backgrounds.append(choose);
 });
 const note=el('textarea');note.rows=3;note.value=data.memo||'';note.maxLength=4000;
 note.placeholder='나만 보는 노트예요. 남은 질문이나 다음에 할 일을 남겨 보세요.';note.setAttribute('aria-label','개인 노트');
 note.oninput=()=>{data.memo=note.value;save()};
 const resume=course.find(i=>i.id===data.last&&!task(i).done)||course.find(i=>!task(i).done)||course[0];
 const links=el('div','courseRow');
 links.append(btn('실습 기록과 책갈피',()=>{leave();window.cafeStudy.open('desk')},'pill prime'));
 if(resume)links.append(btn('이어 풀기 · '+resume.title,()=>assignment(resume)));
 body.append(stage,backgrounds,el('p','intro','배경을 고르고 그림 위에 내 캐릭터를 놓아 보세요. 공용 기기에서는 같은 브라우저를 쓰는 사람이 기록을 볼 수 있어요.'),links,note);
}
function showGallery(){
 tabs('gallery');
 body.append(el('p','intro','게임의 분위기와 공간을 설계할 때 참고할 3D 콘셉트 원화입니다. 이미지를 누르면 크게 볼 수 있어요.'));
 gallery.forEach(([id,title])=>{
  const a=el('a','refArt');a.href='art/'+id+'.png';a.target='_blank';a.rel='noopener';a.append(picture(id),el('b','',title+' ↗'));body.append(a);
 });
}
async function open(page='room',id){
 window.cafeStudy.pause();window.cafeLessons?.close();
 const generation=++request;
 if(!dlg.open)dlg.showModal();
 tabs(page);
 if(page==='gallery'){showGallery();return}
 if(!course){
  body.append(el('p','intro','자료를 펼치는 중…'));
  try{
   const response=await fetch('course.json',{cache:'no-cache'});
   const catalog=await response.json();
   if(!Array.isArray(catalog)||!catalog.length)throw Error();
   course=catalog;
  }catch{
   if(generation===request)body.replaceChildren(el('p','','자료를 불러오지 못했어요.'),btn('다시 열기',()=>open(page,id)));
   return;
  }
 }
 if(generation!==request||!dlg.open)return;
 const item=course.find(x=>x.id===id);
 if(page==='room')room();else if(item&&page==='notes')openNote(item);else if(item)assignment(item);else grid(page);
}
$('backAtlas').onclick=()=>{leave();window.cafeStudy.open()};
$('closeCourse').onclick=leave;
for(const b of $('courseNav').children)b.onclick=()=>open(b.dataset.tab);
window.cafeCourse={open,close:leave};
})();
