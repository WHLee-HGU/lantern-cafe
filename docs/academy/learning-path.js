import {node,btn,panel,body,tools} from './ui.js';
import {steps,mainSteps,pathProgress} from './study-steps.js';

// One topic connects the same five stops in Lessons, Journal and the activity
// itself. The optional challenge is shown separately from the progress total.
export function topicPath(record,mode,go,staff=false){
 const {flags,done,next}=pathProgress(record);
 const root=node('nav','topic-path');
 root.setAttribute('aria-label','Topic progress');
 const status=node('div','path-count',done+' / '+mainSteps.length,done+'개 완료 · 기본 활동 5개');
 const meter=node('progress');meter.max=mainSteps.length;meter.value=done;
 meter.setAttribute('aria-label','Completed activities');
 status.append(meter);root.append(status);
 for(const [j,s] of steps.entries()){
  const checked=!!(flags&s.bit),optional=s.key==='makeup',locked=optional&&!staff&&!record?.mission;
  const action=s.key==='lecture'&&!mode?'Open lab':s.en;
  const ko=locked?'Mission 완료 후 열리는 선택 활동':s.ko+(checked?' · 완료':optional?' · 선택 활동':'');
  const b=btn(action,ko,()=>go(s.key),'path-link');
  b.dataset.state=checked?'done':next===s?'next':'todo';
  b.dataset.mark=checked?'✓':optional?'+':String(j+1);
  if(s.key===mode)b.setAttribute('aria-current','step');
  b.title=locked?'Optional · Complete the mission to unlock':s.en+(optional?' · Optional':'')+(checked?' · Complete':'');
  b.setAttribute('aria-label',action+(checked?' · complete':locked?' · after Mission':''));
  b.disabled=locked;
  root.append(b);
 }
 return root;
}

const pages=[
 ['Explore the lab','실습에서 관찰하기',
  'Open lab runs the algorithm. Use Concepts for illustrated explanations. In Questions, predict the next step, then select Show why. Choose Finish review when you are ready. For earlier units, sit inside a café or the library, or on their terraces.',
  'Open lab에서 알고리즘을 실행하세요. Concepts에서 개념과 그림을 보고, Questions에서 다음 단계를 예상한 뒤 Show why로 풀이를 확인하세요. 복습을 마치면 Finish review를 누릅니다. 이전 단원 복습은 카페나 도서관의 실내 또는 테라스에 앉아서 해요.'],
 ['Solve a mission','미션 문제 풀기',
  'Apply the idea to a problem. A correct solution marks Mission complete and unlocks Make-up, an optional variation for extra practice. Your avatar travels automatically.',
  '배운 내용을 문제에 적용하세요. 정답을 맞히면 Mission이 완료되고 선택 연습인 Make-up이 열립니다. 캐릭터는 필요한 장소로 자동 이동합니다.'],
 ['Try a 3D quest','3D 퀘스트에 도전하기',
  'Walk up and press E or tap a rune. Tabletop switches to a board with the same route. Lab returns to the paused lesson. Finish the route to earn a stamp.',
  '표식까지 걸어서 E를 누르거나 직접 선택하세요. Tabletop으로 발판 화면을 열거나 Lab으로 실습에 돌아갑니다. 경로를 완성하면 완료 표시가 남습니다.'],
 ['Explain your result','보고서로 풀이 정리하기',
  'Write your prediction, reasoning and a changed case. Save all three answers to complete the report. If your instructor requests a submission, download the file and submit it separately.',
  '예상 결과와 풀이, 입력을 바꾼 경우를 설명하세요. 답 세 개를 모두 작성해 저장하면 완료됩니다. 과제로 지정된 경우 파일을 내려받아 별도로 제출하세요.'],
 ['Check your understanding','이해도 돌아보기',
  'Save a self-rating or a note. In Journal you can revisit topics that need practice. Classmates see your XP and completion marks in Ranks. Your answers, rating and notes stay private.',
  '자기평가나 메모를 저장하세요. Journal에서 복습이 필요한 주제를 다시 찾을 수 있습니다. 동료에게는 Ranks에서 XP와 활동 완료 여부가 보이며, 답안, 평가 점수와 메모는 비공개입니다.']
];
function tryIt(i){
 const demo=node('div','tour-demo'),out=node('div','tour-result');
 out.setAttribute('role','status');
 const set=(en,ko)=>{out.textContent=en;out.dataset.ko=ko};
 const activity=node('div','tour-choices');
 const line=(en,ko)=>demo.append(node('strong','',en,ko));
 function route(){
  const strip=node('div','tour-route');
  for(const a of ['A','B','C'])strip.append(node('span','',a));
  demo.append(strip);
 }
 if(i===0){
  route();line('Starting at A, which stop is one edge away?','A에서 edge 하나로 도달하는 정점은 어디일까요?');
  activity.append(btn('Show why','풀이 확인',()=>set('A connects directly to B. Reaching C takes two edges.','A에서 B로 바로 연결됩니다. C까지는 edge 두 개가 필요합니다.')));
 }else if(i===1){
  route();line('How many edges are on the shortest path from A to C?','A에서 C로 가는 최단 경로에는 edge가 몇 개 있을까요?');
  for(const a of [1,2,3])activity.append(btn(String(a),a+'개',()=>a===2?set('Correct. A → B → C uses two edges.','정답입니다. A → B → C는 edge 두 개입니다.'):set('Count the links between the stops. Try again.','정점 사이의 선을 세고 다시 시도하세요.')));
 }else if(i===2){
  line('Light the tiles in order from A to B to C.','A, B, C 순서로 발판을 누르세요.');
  let k=0;
  for(const name of ['C','A','B']){
   const b=btn(name,'발판 '+name,()=>{
    if('ABC'[k]!==name)return set('Try '+('ABC'[k])+' next.','다음은 '+('ABC'[k])+'입니다.');
    k++;b.disabled=true;b.className='lit';
    set(k===3?'Path complete!':'Next stop · '+('ABC'[k]),k===3?'경로 완성!':'다음은 '+('ABC'[k])+'입니다.');
   });activity.append(b);
  }
 }else if(i===3){
  for(const [en,ko] of [
   ['1   I predicted two edges from A to C.','A에서 C까지 edge 두 개로 예상했습니다.'],
   ['2   B is the only neighbor of A, so I must visit B first.','A의 유일한 이웃은 B이므로 먼저 B를 방문합니다.'],
   ['3   Adding A–C reduces the distance from two to one.','A–C를 추가하면 거리가 2에서 1로 줄어듭니다.']
  ])demo.append(node('div','tour-answer',en,ko));
 }else{
  line('Could you explain the shortest path to a friend?','친구에게 최단 경로를 설명할 수 있나요?');
  activity.append(btn('Need practice','연습이 필요해요',()=>set('Return to Concepts and try another input.','Concepts를 다시 보고 다른 입력으로 실험해 보세요.')),
   btn('I can teach it','설명할 수 있어요',()=>set('Try the optional Make-up problem.','선택 활동인 Make-up에 도전해 보세요.')));
 }
 demo.append(activity,out);return demo;
}
export function tutorialView({onStart,onExit,returning=false}){
 const shell=node('section','study-tour'),top=node('div','tour-head'),nav=node('nav','tour-index'),stage=node('div','tour-stage'),foot=node('div','tour-foot');
 const title=node('h2','','How a topic works','단원 학습 순서');
 title.id='tour-title';shell.setAttribute('role','dialog');shell.setAttribute('aria-labelledby',title.id);
 const dismiss=btn(returning?'Back to topic':'Close','안내 닫기',()=>leave());
 top.append(title,dismiss);
 const info=node('small','','Five activities per topic  ·  This tutorial does not change your progress.','단원별 기본 활동은 5개입니다. 튜토리얼은 학습 기록에 반영되지 않습니다.');
 let index=0;
 const links=mainSteps.map((s,j)=>btn((j+1)+'  '+s.en,s.ko,()=>jump(j)));
 nav.append(...links);
 stage.setAttribute('aria-live','polite');
 const prev=btn('← Previous','이전 설명',()=>jump(index-1));
 const next=btn('Next →','다음 설명',()=>index===pages.length-1?leave(true):jump(index+1),'solid');
 const pos=node('small');foot.append(prev,pos,next);
 const card=node('div','tour-card');
 card.append(top,info,nav,stage,foot);shell.append(card);
 function jump(i){
  index=i;
  const [head,ko,copy,kr]=pages[i];
  stage.replaceChildren(node('h3','',head,ko),node('p','',copy,kr),tryIt(i));
  links.forEach((link,j)=>link.setAttribute('aria-pressed',String(i===j)));
  pos.textContent=(i+1)+' / '+pages.length;prev.disabled=i===0;
  next.textContent=i===pages.length-1?(returning?'Back to topic':'Start learning'):'Next →';
  next.dataset.ko=i===pages.length-1?(returning?'단원으로 돌아가기':'학습 시작'):'다음 설명';
  stage.scrollTop=0;
 }
 const restore=document.activeElement;
 const header=tools.parentElement;
 function leave(start=false){
  panel.removeEventListener?.('cancel',cancel);
  if(header)header.inert=false;body.inert=false;
  shell.remove();onExit();
  if(start&&!returning)onStart();
  else restore?.focus?.({preventScroll:true});
 }
 function cancel(e){e.preventDefault();leave()}
 panel.addEventListener('cancel',cancel);
 if(header)header.inert=true;body.inert=true;
 panel.append(shell);jump(0);dismiss.focus?.();
 return ()=>leave();
}
