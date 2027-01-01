import {units,renderLesson} from './lessons.js?v=10';
import {labs} from './lessons-lab.js?v=10';
import {referencePages} from './pages.js';
import {sites} from './land-map.js';
import {$,node,btn,tools,body,panel,openPage,page,toast,close,row,desc,textField} from './ui.js';
export const unitNo=i=>String(i).padStart(2,'0');
export function classrooms({state,me,send,travel,here,startQuest,slidePage}){
 const record=i=>state.personal.journal[i]||{};
 const can=i=>me().role!=='student'||state.open.includes(i);
 const prof=()=>me()?.role==='professor';
 const site=i=>sites.find(p=>p.id===units[i].site);
 const ratings=['Not yet rated','Still confused','Need practice','I understand','I can teach it'];
 const kr=['아직 표시하지 않음','아직 잘 모르겠어요','연습이 필요해요','이해했어요','다른 사람에게 설명할 수 있어요'];
 let lesson=null,filter=null,lastCourseScroll=0,pendingReflection=null;
 let imageURL,loading,workPending;
 const questions=i=>[
  ['Predict the result for one input of your choice. Include the input.', '입력 하나를 직접 정하고 결과를 예상해 보세요. 입력도 함께 적으세요.'],
  [labs[i].question,labs[i].qko],
  ['Change one condition and run the lab again. Which step changed, and why?', '한 가지 조건을 바꿔 다시 실험하세요. 어느 단계가 왜 달라졌나요?']
 ];
 function download(name,lines){
  const a=node('a'),url=URL.createObjectURL(new Blob([lines.join('\n\n')],{type:'text/plain;charset=utf-8'}));
  a.href=url;a.download=name+'.txt';body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
 }
 function worksheet(i){
  if(!can(i))return;
  clearSlide();workPending=null;
  openPage('worksheet','Field report · '+unitNo(i),'단원별 과제');
  tools.append(btn('Journal','학습 수첩',journal));
  body.append(desc('Record your own reasoning after the lab and field quest. Saved drafts are private. Download your answers to submit separately if assigned.',
   '실험과 3D 미션을 마친 뒤 자신의 풀이를 정리하세요. 저장한 답안은 비공개입니다. 과제로 지정되면 파일을 내려받아 별도로 제출하세요.'),node('h3','heading',units[i].title,units[i].ko));
  const fields=questions(i).map(([en,ko],j)=>{
   const field=node('textarea');field.maxLength=800;field.rows=4;field.value=record(i).answers?.[j]||'';
   const entry=textField(j+1+'. '+en,ko,field);entry.className='line';body.append(entry);return field;
  });
  const answers=()=>fields.map(el=>el.value.trim());
  const actions=node('div','bar line');
  actions.append(btn('Save draft','답안 저장',()=>{
   if(!can(i))return toast('Unit closed. Download your answers first.','단원이 닫혔습니다. 답안을 내려받으세요.');
   const list=answers();
   if(send({type:'journal',unit:i,kind:'work',answers:list}))workPending={i,list};
  },'solid'),btn('Download report','답안 다운로드',()=>download('Highbell-'+unitNo(i),[
   'Algorithm World · '+unitNo(i)+'   '+units[i].title,me().nick,
   ...questions(i).flatMap(([en],j)=>[j+1+'. '+en,fields[j].value])
  ])));
  body.append(actions);
 }
 function clearSlide(){
  loading?.abort();loading=null;
  if(imageURL){URL.revokeObjectURL(imageURL);imageURL=null}
 }
 panel.addEventListener('close',clearSlide);
 function isFollowing(){return page('study')&&lesson?.follow}
 function command(i){
  const open=state.open.includes(i);
  return btn(open?'Close unit':'Release unit',open?'학생에게 단원 닫기':'학생에게 강의와 미션 공개',()=>send({type:'release',unit:i,open:!open}),open?'':'solid');
 }
 function launch(i,mode){
  if(!can(i))return;
  if(mode==='mission'&&me().role==='student'&&!record(i).mission&&here()?.id!==site(i).id){
   travel(site(i).id);toast('At '+site(i).name+' · Start your mission here.','도착했습니다. 여기서 미션을 시작하세요.');return;
  }
  show(i,mode);
 }
 function courses(only=null,restore=false){
  clearSlide();
  filter=only;
  const place=sites.find(s=>s.id===only);
  openPage('courses',place?.name||'Course atlas',place?.ko||'강의와 미션 목록');
  if(state.preview)body.append(node('small','', 'Student preview · Practice here resets on reload.','학생 체험 · 새로고침하면 연습 기록이 초기화됩니다.'));
  if(only)tools.append(btn('All units','전체 단원',()=>courses()));
  if(state.live)tools.append(btn(prof()?'Resume live':'Follow live','시연 중인 강의 보기',follow,'solid'));
  if(prof()&&state.live)tools.append(btn('End live','실시간 시연 종료',end));
  const staff=me().role!=='student';
  body.append(desc(prof()?'Open a lab to prepare privately. Choose Teach live inside the lab to share it with students who join Live. Release unit opens independent practice and missions for both sections.':staff?'Teaching assistants can explore all labs and practice missions. Only the professor starts a live class or releases a unit.':'Open a lab and predict what happens next. Use Show why for an explanation or Concepts for proofs and worked examples. Visit the marked place for your first mission.',
   prof()?'Open lab으로 혼자 준비하다가 Teach live를 누르면 Live를 선택한 학생과 실습을 공유합니다. Release unit을 누르면 두 분반에 복습과 미션이 열립니다.':staff?'조교는 모든 단원을 미리 볼 수 있습니다. 단원 공개는 교수자만 가능합니다.':'실습을 열고 다음 결과를 예상해 보세요. Show why로 해설을, Concepts로 증명과 예제 풀이를 확인하세요. 첫 미션은 해당 장소에서 시작합니다.'));
  const list=node('div');body.append(list);
  units.forEach((u,i)=>{
   if(only&&u.site!==only)return;
   const entry=record(i),available=can(i),open=state.open.includes(i);
   const line=row(unitNo(i)+'   '+u.title,site(i).name+'  ·  '+(!open?'Not released':entry.mission?'Mission complete':entry.read?'Reviewed':'Open'),u.ko,site(i).ko+' · '+(!open?'미공개':entry.mission?'미션 완료':entry.read?'복습 완료':'공개'));
   if(available){
    line.append(btn('Open lab','개인 실습과 강의 해설 열기 · '+u.ko,()=>launch(i,'lecture'),'solid'));
    line.append(btn(entry.quest?'3D quest ✓':'3D quest','현장 3D 미션 · '+u.ko,()=>startQuest(i),'portalBtn'));
    if(prof())line.append(command(i));
    else{
     const go=!staff&&!entry.mission&&here()?.id!==u.site;
     line.append(btn(go?'Travel ↗':entry.mission?'Replay':'Mission',go?'미션 장소로 이동':entry.mission?'다시 풀기':'미션 시작',()=>launch(i,'mission')));
    }
    if(entry.mission||staff)line.append(btn('Make-up','변형 문제 도전',()=>launch(i,'makeup')));
   }else line.append(node('small','', 'Opens in class','수업 후 공개 예정'));
   list.append(line);
  });
  if(!list.childNodes.length)list.append(btn('Study here · All units','여기에서 복습하기',()=>courses(),'solid'));
  if(restore)body.scrollTop=lastCourseScroll;
 }
 function present(unit,lab){
  if(prof())send({type:'present',unit,step:0,lab});
 }
 function end(){
  lesson?.viewer?.pause?.();
  if(lesson?.broadcast)lesson.ending=true;
  if(!send({type:'present',unit:null})&&lesson)lesson.ending=false;
 }
 function follow(){
  if(!state.live)return;
  show(state.live.unit,'lecture',!prof(),prof(),state.live);
 }
 function changePage(slide){
  if(lesson.follow||lesson.broadcast)return;
  show(lesson.i,'lecture',false,false,{slide,lab:lesson.lab});
 }
 function reference(reader,active){
  const {i,slide,follow}=active;
  const pages=referencePages[i],position=pages.indexOf(slide);
  reader.className='reference';
  const frame=node('div','slideFrame');
  const status=node('small','','Loading page…','슬라이드 불러오는 중');
  frame.append(status);
  const zoom=btn('Zoom','확대 및 축소',()=>frame.classList.toggle('zoom'));
  const nav=node('div','bar');
  nav.append(node('strong','grow',units[i].title+' · p. '+slide,units[i].ko+' · 원본 PDF '+slide+'쪽'),zoom);
  if(!follow){
   const previous=btn('←','이전 페이지',()=>changePage(pages[position-1]));
   const next=btn('→','다음 페이지',()=>changePage(pages[position+1]),'solid');
   previous.disabled=position<=0;next.disabled=position>=pages.length-1;
   const select=node('select');select.setAttribute('aria-label','PDF page');
   for(const page of pages){const o=node('option','','p. '+page);o.value=page;o.selected=page===slide;select.append(o)}
   select.onchange=()=>changePage(+select.value);
   nav.append(previous,select,next);
  }
  reader.append(frame,nav);
  async function load(){
   clearSlide();const request=loading=new AbortController();
   try{
    const blob=await slidePage(i,slide,request.signal);
    if(request!==loading||lesson!==active||!page('study'))return;
    const image=node('img');image.alt=units[i].title+' · PDF p. '+slide;
    image.src=imageURL=URL.createObjectURL(blob);
    image.onclick=zoom.onclick;frame.replaceChildren(image);
   }catch{
    if(request!==loading||lesson!==active||!page('study'))return;
    frame.replaceChildren(node('p','','Page unavailable. Check your connection or class access.','연결 상태와 단원 공개 범위를 확인하세요.'),btn('Retry','다시 불러오기',load));
   }
  }
  load();
 }
 function toolbar(){
  tools.replaceChildren();
  const {i,mode,broadcast,follow:watching}=lesson;
  if(!watching&&!broadcast&&mode!=='lecture')tools.append(btn('Report','과제 작성과 다운로드',()=>worksheet(i)));
  if(!watching)tools.append(btn('Lessons','강의 목록으로 돌아가기',()=>courses(filter,true)));
  if(lesson.slide&&!watching){
   tools.append(btn('Back to lab','실습을 이어서 보기',()=>changePage(null),'solid'));
  }else if(watching){
   tools.append(node('strong','caps','Live · Following','교수님의 시연을 따라갑니다'));
   if(can(i))tools.append(btn('Practice alone','시연을 나와 이 단계부터 직접 실험하기',()=>show(i,'lecture',false,false,{lab:lesson.lab})));
  }else if(prof()){
   if(broadcast)tools.append(btn('End live','학생과의 공유를 멈추고 혼자 계속 보기',end,'solid'));
   else if(mode==='lecture'&&state.live){
    tools.append(btn('Resume live','진행 중인 수업으로 돌아가기',follow,'solid'),btn('End live','현재 시연 끝내기',end));
   }else if(mode==='lecture'){
    tools.append(btn('Teach live','현재 실습부터 Live를 선택한 학생들과 함께 보기',()=>{
     lesson.viewer?.pause?.();present(i,lesson.viewer?.snapshot?.()||lesson.lab);
    },'solid'));
   }
   tools.append(command(i));
   if(!broadcast)tools.append(btn(mode==='lecture'?'Mission':'Open lab','실습과 미션 전환',()=>launch(i,mode==='lecture'?'mission':'lecture')));
  }else if(mode==='lecture'){
   const done=record(i).read;
   const b=btn(done?'Reviewed ✓':'Finish review',done?'복습을 완료했습니다':'복습 완료로 기록',()=>send({type:'journal',kind:'read',unit:i}),'solid');
   b.disabled=!!done;tools.append(b);
   tools.append(btn('Mission','미션 장소 또는 문제로 이동',()=>launch(i,'mission')));
  }else{
   tools.append(me().role==='student'?btn('Reflect','스스로 이해도 표시',()=>reflect(i)):btn('Lesson','강의 보기',()=>launch(i,'lecture')));
   if(record(i).mission&&mode==='mission')tools.append(btn('Make-up','추가 연습 문제',()=>launch(i,'makeup')));
  }
  const bar=tools.querySelector('[data-fullscreen]');
  if(!bar&&document.fullscreenEnabled){
   const wide=btn('⛶','전체 화면',async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
   });wide.dataset.fullscreen='';wide.setAttribute('aria-label','Fullscreen');tools.append(wide);
  }
 }
 function show(i,mode,watching=false,broadcast=false,live={}){
  if(!units[i]||(!can(i)&&!watching))return;
  if(page('courses'))lastCourseScroll=body.scrollTop;
  clearSlide();
  const slide=!state.preview&&referencePages[i].includes(live.slide)?live.slide:null;
  lesson={i,mode,slide,lab:live.lab||null,follow:watching,broadcast:broadcast&&mode==='lecture'};
  const [en,ko]=slide?['Reference','원본 강의 자료']:broadcast?['● Teaching live','실시간 시연 중']:watching?['Live','교수자 시연']:mode!=='lecture'?(mode==='mission'?['Mission','미션']:['Make-up','추가 연습']):prof()?['Private lab','내게만 보이는 실습']:['Lab','실습'];
  openPage('study',en+' · '+unitNo(i),ko);
  toolbar();
  const reader=node('div');reader.id='reader';body.append(reader);
  const active=lesson;
  if(slide)return reference(reader,active);
  const source=state.preview||watching||broadcast?null:snapshot=>{
   active.lab=snapshot;changePage(referencePages[i][0]);
  };
  active.viewer=renderLesson(reader,{unit:i,mode,lab:lesson.lab,following:watching,source,onLab:value=>{
   if(lesson!==active||watching||!page('study')||active.ending)return;
   lesson.lab=value;if(lesson.broadcast)present(i,value);
  },onResult:correct=>{
   if(active!==lesson||watching||mode==='lecture'||me().role!=='student')return;
   send({type:'journal',unit:i,kind:correct?mode:'attempt',score:correct?100:0});
  }});
 }
 document.addEventListener('keydown',e=>{
  if(!page('study')||!lesson.slide||lesson.follow||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select,[contenteditable]'))return;
  const dir=['ArrowRight','PageDown'].includes(e.key)?1:['ArrowLeft','PageUp'].includes(e.key)?-1:0;
  if(!dir)return;
  e.preventDefault();
  const pages=referencePages[lesson.i],target=pages[pages.indexOf(lesson.slide)+dir];
  if(target)changePage(target);
 });
 function onPresent(changed=true){
  const live=state.live;
  if(!live){
   if(isFollowing())return courses();
   if(page('study')&&lesson.broadcast)return show(lesson.i,'lecture',false,false,{lab:lesson.viewer?.snapshot?.()||lesson.lab});
   if(page('courses')||page('study'))refresh();
   return;
  }
  if(isFollowing()&&lesson.i===live.unit&&live.lab&&lesson.viewer?.follow&&!live.slide){
   lesson.lab=live.lab;lesson.viewer.follow(live.lab);return;
  }
  if(isFollowing()||prof()&&changed&&(!page('study')||lesson.i!==live.unit||!lesson.broadcast))follow();
  else if(changed&&page('courses'))refresh();
 }
 function resync(){
  if(page('study')&&(lesson.follow||lesson.broadcast))onPresent();
  else refresh();
 }
 function refresh(){
  if(page('worksheet')&&workPending){
   const {i,list}=workPending;
   if(record(i).answers?.every((v,j)=>v===list[j])){workPending=null;toast('Draft saved privately.','답안이 비공개로 저장되었습니다.')}
   return;
  }
  if(page('reflect')&&pendingReflection){
   const {i,rating,note,memo}=pendingReflection;
   if(memo.isConnected&&record(i).note===note&&memo.value.trim()===note&&(!rating||record(i).rating===rating)){
    pendingReflection=null;journal();toast('Saved privately.','내 학습 수첩에 저장했습니다.');
   }
   return;
  }
  if(page('study')){
   if(!can(lesson.i)&&!lesson.follow)courses();
   else toolbar();
  }else if(page('courses')){lastCourseScroll=body.scrollTop;courses(filter,true)}
  else if(page('journal'))journal();
 }
 function journal(){
  clearSlide();openPage('journal','My learning journal','내 학습 수첩');
  tools.append(btn('Lessons','모든 강의 목록',()=>courses()));
  const chosen=units.map((_,i)=>i).filter(can);
  const reviewed=chosen.filter(i=>record(i).read).length,completed=chosen.filter(i=>record(i).mission).length;
  const weak=i=>{const r=record(i);return (r.rating&&r.rating<3)||r.score===0};
  const needs=chosen.filter(weak);
  const ready=chosen.filter(i=>record(i).rating>=3),rated=chosen.filter(i=>record(i).rating);
  tools.append(btn('Export journal','수첩과 자기평가 내려받기',()=>download('Highbell-journal',[
   'Highbell · My learning journal',...chosen.flatMap(i=>{
    const r=record(i);
    return [unitNo(i)+'  '+units[i].title,
     [r.read?'Reviewed':'Unread',r.mission?'Mission complete':'Mission due',r.quest?'Quest complete':'Quest due',r.makeup?'Make-up complete':'',ratings[r.rating||0]].filter(Boolean).join(' · '),
     r.note||''];
   })
  ])));
  const summary=node('div','callout');
  summary.append(node('span','caps','Private · Self-assessment','본인만 볼 수 있는 자기평가'),
   node('h3','',reviewed+' reviewed   ·   '+completed+' / '+chosen.length+' missions · '+chosen.filter(i=>record(i).quest).length+' field quests',reviewed+'개 복습 · 공개된 '+chosen.length+'개 중 '+completed+'개 미션 완료'),
   node('small','','Practice records show your latest attempt. They are separate from your own rating.','연습 결과와, 스스로 느끼는 이해도를 따로 기록합니다.'));
  const meter=node('progress');meter.max=chosen.length||1;meter.value=reviewed;meter.setAttribute('aria-label','Reviewed units');
  summary.append(meter,node('p','',ready.length+' understood · '+(rated.length-ready.length)+' need practice · '+(chosen.length-rated.length)+' unrated',
   '이해한 단원 '+ready.length+'개 · 추가 연습 '+(rated.length-ready.length)+'개 · 아직 평가하지 않은 단원 '+(chosen.length-rated.length)+'개'));
  if(needs.length){
   const i=needs[0];
   summary.append(btn('Review next · '+units[i].title,'먼저 복습할 단원 · '+units[i].ko,()=>launch(i,'lecture'),'solid line'));
  }
  body.append(summary);
  for(const i of [...needs,...chosen.filter(n=>!weak(n))]){
   const a=record(i),v=a.rating||0;
   const text=[ratings[v],a.read?'Reviewed':'Unread',a.attempts?(a.score===100?'Last try ✓':'Try again')+' ('+a.attempts+')':'No attempts',a.makeup?'Make-up ✓':'',a.quest?'3D quest ✓':''].filter(Boolean).join(' · ');
   const item=row(unitNo(i)+'   '+units[i].title,text,units[i].ko,kr[v]+' · '+(a.attempts||0)+'회 시도');
   item.append(btn(a.answers?.every(Boolean)?'Report ✓':'Report','과제 답안 작성과 다운로드',()=>worksheet(i)),btn('3D quest','3D 미션으로 이동',()=>startQuest(i)),btn('Rate & write','이해도와 되돌아보기 기록',()=>reflect(i)),btn('Review','강의 복습',()=>launch(i,'lecture')),
    btn(a.mission?'Make-up':'Mission',a.mission?'변형 문제':'미션 시작',()=>launch(i,a.mission?'makeup':'mission'),'solid'));
   body.append(item);
  }
 }
 function reflect(i){
  pendingReflection=null;
  const entry=record(i);let rating=entry.rating||undefined;
  openPage('reflect',units[i].title,units[i].ko);
  tools.append(btn('Journal','학습 수첩',journal));
  const levels=node('div','bar');
  for(let j=1;j<5;j++){
   const b=btn(ratings[j],kr[j],()=>{rating=j;[...levels.children].forEach(k=>k.classList.toggle('selected',k===b))});
   if(rating===j)b.className='selected';levels.append(b);
  }
  const memo=node('textarea');memo.rows=6;memo.maxLength=600;memo.value=entry.note||'';
  const prompt=textField('What can you explain? What do you want to try again?','설명할 수 있는 것과 다시 연습할 부분을 적으세요.',memo);
  prompt.className='line';
  body.append(desc('How well do you understand this topic? Only you see this rating.','이 단원을 얼마나 이해했나요? 자기평가는 본인만 봅니다.'),levels,prompt,
   btn('Save privately','비공개로 저장하기',()=>{
    if(!can(i))return toast('This unit is closed. Keep a copy of your draft.','단원이 닫혔습니다. 메모를 복사해 보관하세요.');
    if(send({type:'journal',kind:'assess',unit:i,rating,note:memo.value})){
     pendingReflection={i,rating,note:memo.value.trim(),memo};
    }
   },'solid line'));
 }
 function openLab(i,concept){
  if(state.preview&&labs[i]&&/^[1-9]\d?$/.test(concept)){
   show(i,'lecture',false,false,{lab:{input:labs[i].samples[0],step:0,topic:Number(concept)-1,reveal:false}});
  }else launch(i,'lecture');
 }
 return {courses,journal,onPresent,refresh,resync,follow,openLab,has:id=>units.some((u,i)=>u.site===id&&can(i))};
}
