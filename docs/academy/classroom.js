import {units,renderLesson,stepCount} from './lessons.js';
import {sites} from './land-map.js';
import {$,node,btn,tools,body,panel,openPage,page,toast,close,row,desc,textField} from './ui.js';
export const unitNo=i=>String(i).padStart(2,'0');
export function classrooms({state,me,send,travel,here}){
 const record=i=>state.personal.journal[i]||{};
 const can=i=>me().role!=='student'||state.open.includes(i);
 const prof=()=>me()?.role==='professor';
 const site=i=>sites.find(p=>p.id===units[i].site);
 const ratings=['Not yet rated','Still confused','Need practice','I understand','I can teach it'];
 const kr=['아직 표시하지 않음','아직 잘 모르겠어요','연습이 필요해요','이해했어요','다른 사람에게 설명할 수 있어요'];
 let lesson=null,filter=null,lastCourseScroll=0,pendingReflection=null;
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
  show(i,0,mode);
 }
 function courses(only=null,restore=false){
  filter=only;
  const place=sites.find(s=>s.id===only);
  openPage('courses',place?.name||'Course atlas',place?.ko||'강의와 미션 목록');
  if(only)tools.append(btn('All units','전체 단원',()=>courses()));
  if(state.live)tools.append(btn(prof()?'Resume live':'Follow live','시연 중인 강의 보기',follow,'solid'));
  if(prof()&&state.live)tools.append(btn('End live','실시간 시연 종료',end));
  const staff=me().role!=='student';
  body.append(desc(prof()?'Present any lesson first. Release opens its review and mission for both sections, independently of your live demonstration.':staff?'Teaching assistant preview · You can explore every lesson and practice mission. Only the professor releases units.':'Learn at your own pace. Visit the marked place for your first mission. Revisit your notes and practice from any study seat.',
   prof()?'먼저 시연하고, 수업 후 두 분반에 복습 자료와 미션을 공개할 수 있습니다. 시연과 공개는 별도로 동작합니다.':staff?'조교는 모든 단원을 미리 볼 수 있습니다. 단원 공개는 교수자만 가능합니다.':'첫 미션은 해당 장소에서 시작하세요. 복습과 재도전은 공부하는 자리에서도 할 수 있습니다.'));
  const list=node('div');body.append(list);
  units.forEach((u,i)=>{
   if(only&&u.site!==only)return;
   const entry=record(i),available=can(i),open=state.open.includes(i);
   const line=row(unitNo(i)+'   '+u.title,site(i).name+'  ·  '+(!open?'Not released':entry.mission?'Mission complete':entry.read?'Reviewed':'Open'),u.ko,site(i).ko+' · '+(!open?'미공개':entry.mission?'미션 완료':entry.read?'복습 완료':'공개'));
   if(available){
    line.append(btn(prof()?'Preview':'Review','HTML 강의 보기',()=>launch(i,'lecture')));
    if(prof())line.append(btn('Present','학생들이 함께 볼 수 있는 강의 시연 시작',()=>present(i,0),'solid'),command(i));
    else{
     const go=!staff&&!entry.mission&&here()?.id!==u.site;
     line.append(btn(go?'Travel ↗':entry.mission?'Replay':'Mission',go?'미션 장소로 이동':entry.mission?'다시 풀기':'미션 시작',()=>launch(i,'mission'),'solid'));
    }
    if(entry.mission||staff)line.append(btn('Make-up','변형 문제 도전',()=>launch(i,'makeup')));
   }else line.append(node('small','', 'Opens in class','수업 후 공개 예정'));
   list.append(line);
  });
  if(!list.childNodes.length)list.append(btn('Study here · All units','여기에서 복습하기',()=>courses(),'solid'));
  if(restore)body.scrollTop=lastCourseScroll;
 }
 function present(unit,step){if(prof())send({type:'present',unit,step})}
 function end(){send({type:'present',unit:null})}
 function follow(){
  if(!state.live)return;
  const {unit,step}=state.live;
  show(unit,step,'lecture',!prof(),prof());
 }
 function turn(target){
  if(!page('study')||lesson.follow)return;
  const {i,broadcast,mode}=lesson;
  if(mode!=='lecture')return;
  const step=Math.max(0,Math.min(stepCount(i)-1,target));
  if(step===lesson.step)return;
  if(broadcast)return present(i,step);
  show(i,step,mode,false,false);
 }
 function toolbar(){
  tools.replaceChildren();
  const {i,step,mode,broadcast,follow:watching}=lesson;
  if(watching){
   tools.append(node('strong','caps','Live · Following','교수님의 시연을 따라갑니다'));
   if(can(i))tools.append(btn('Read alone','실시간 시연에서 나와 개별 복습하기',()=>show(i,step,'lecture')));
  }else if(prof()){
   tools.append(broadcast?btn('End live','실시간 시연 종료',end,'solid'):btn('Present','이 단계부터 시연하기',()=>present(i,step),'solid'),command(i));
   if(!broadcast)tools.append(btn(mode==='lecture'?'Mission':'Lesson','강의와 미션 미리보기 전환',()=>launch(i,mode==='lecture'?'mission':'lecture')));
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
 function show(i,step,mode,watching=false,broadcast=false){
  if(!units[i]||(!can(i)&&!watching))return;
  if(page('courses'))lastCourseScroll=body.scrollTop;
  const n=Math.min(Math.max(0,step),stepCount(i)-1);
  lesson={i,step:n,mode,follow:watching,broadcast:broadcast&&mode==='lecture'};
  openPage('study',(broadcast?'● Live':watching?'Following':mode==='lecture'?'Lesson':mode==='mission'?'Mission':'Make-up')+' · '+unitNo(i),
    broadcast?'실시간 강의 시연 중':watching?'교수자 화면 따라가기':mode==='lecture'?'HTML 강의':mode==='mission'?'미션':'보충 학습');
  toolbar();
  const reader=node('div');reader.id='reader';body.append(reader);
  const active=lesson;
  renderLesson(reader,{unit:i,mode,step:n,onStep:index=>{if(active===lesson)turn(index)},onResult:correct=>{
   if(active!==lesson||watching||mode==='lecture'||me().role!=='student')return;
   send({type:'journal',unit:i,kind:correct?mode:'attempt',score:correct?100:0});
  }});
  if(watching)reader.querySelector('.alc-nav')?.remove();
 }
 document.addEventListener('keydown',e=>{
  if(!page('study')||lesson.mode!=='lecture'||lesson.follow||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select,[contenteditable]'))return;
  const dir=['ArrowRight','PageDown'].includes(e.key)?1:['ArrowLeft','PageUp'].includes(e.key)?-1:0;
  if(dir){e.preventDefault();turn(lesson.step+dir)}
 });
 function onPresent(){
  const live=state.live;
  if(!live){
   if(isFollowing()||page('study')&&lesson.broadcast)return courses();
   if(page('courses'))refresh();
   return;
  }
  if(isFollowing()||prof()&&(!page('study')||lesson.i!==live.unit||lesson.step!==live.step||!lesson.broadcast))follow();
  else if(page('courses'))refresh();
 }
 function resync(){
  if(page('study')&&(lesson.follow||lesson.broadcast))onPresent();
  else refresh();
 }
 function refresh(){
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
  openPage('journal','My learning journal','내 학습 수첩');
  tools.append(btn('Lessons','모든 강의 목록',()=>courses()));
  const chosen=units.map((_,i)=>i).filter(can);
  const reviewed=chosen.filter(i=>record(i).read).length,completed=chosen.filter(i=>record(i).mission).length;
  const weak=i=>{const r=record(i);return (r.rating&&r.rating<3)||r.score===0};
  const needs=chosen.filter(weak);
  const summary=node('div','callout');
  summary.append(node('span','caps','Private · Self-assessment','본인만 볼 수 있는 자기평가'),
   node('h3','',reviewed+' reviewed   ·   '+completed+' / '+chosen.length+' missions',reviewed+'개 복습 · 공개된 '+chosen.length+'개 중 '+completed+'개 미션 완료'),
   node('small','','Practice records show your latest attempt. They are separate from your own rating.','연습 결과와, 스스로 느끼는 이해도를 따로 기록합니다.'));
  if(needs.length){
   const i=needs[0];
   summary.append(btn('Review next · '+units[i].title,'먼저 복습할 단원 · '+units[i].ko,()=>launch(i,'lecture'),'solid line'));
  }
  body.append(summary);
  for(const i of [...needs,...chosen.filter(n=>!weak(n))]){
   const a=record(i),v=a.rating||0;
   const text=[ratings[v],a.read?'Reviewed':'Unread',a.attempts?(a.score===100?'Last try ✓':'Try again')+' ('+a.attempts+')':'No attempts',a.makeup?'Make-up ✓':''].filter(Boolean).join(' · ');
   const item=row(unitNo(i)+'   '+units[i].title,text,units[i].ko,kr[v]+' · '+(a.attempts||0)+'회 시도');
   item.append(btn('Rate & write','이해도와 되돌아보기 기록',()=>reflect(i)),btn('Review','강의 복습',()=>launch(i,'lecture')),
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
 return {courses,journal,onPresent,refresh,resync,follow,has:id=>units.some((u,i)=>u.site===id&&can(i))};
}
