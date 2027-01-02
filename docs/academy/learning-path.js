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
  'Tap an object or walk up and press E. In Amber Mine, carry a crystal to the cart and choose Load. At Mirror Mill, compare the front sacks on both belts and feed the smaller one. Tabletop keeps completed steps. Lab takes you back to your paused lesson.',
  '물건을 누르거나 가까이 가서 E를 누르세요. Amber Mine에서는 보석을 광차로 가져가 Load를 누릅니다. Mirror Mill에서는 두 벨트 맨 앞 자루를 비교해 값이 작은 쪽부터 넣으세요. Tabletop으로 바꿔도 마친 단계는 유지됩니다. Lab을 누르면 멈춰 둔 실습으로 돌아갑니다.'],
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
  line('Mirror Mill · Feed the smaller front sack first.','Mirror Mill · 맨 앞 자루끼리 비교해 값이 작은 쪽부터 넣으세요.');
  const belts=[[2,4],[1,3]],output=[];
  for(const [side,row] of belts.entries()){
   const b=btn('','',()=>{
    if(row[0]>belts[1-side][0])return set('Compare the two front values again.','양쪽 맨 앞 값을 다시 비교하세요.');
    output.push(row.shift());update();
    const values=output.join(' → ');
    set((output.length===4?'Merged!  ':'Output  ')+values,(output.length===4?'Merge 완료!  ':'출력  ')+values);
   });
   function update(){
    b.disabled=!row.length;
    b.textContent=(side?'Right':'Left')+' · '+(row.length?'Feed '+row[0]:'Empty');
    b.dataset.ko=(side?'오른쪽':'왼쪽')+' 벨트 · '+(row.length?row[0]+' 넣기':'비었어요');
   }
   update();activity.append(b);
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

// Keep the interactive tutorial mounted so that watching the film and
// coming back never resets a partially finished example.
function tourFilm(host){
 const video=node('video','tour-video'),track=node('track');
 video.controls=true;video.playsInline=true;video.preload='none';
 video.setAttribute('aria-label','How a topic works in Algorithm World');
 video.poster='./tutorial-poster.webp';video.src='./tutorial.mp4';
 track.kind='subtitles';track.srclang='ko';track.label='한국어';track.src='./tutorial.ko.vtt';
 video.append(track);
 const hint=node('small');
 hint.setAttribute('role','status');
 function message(en,ko){hint.textContent=en;hint.dataset.ko=ko}
 host.append(video,hint);
 let playing=false;
 function sound(active){
  if(active===playing)return;
  playing=active;
  document.dispatchEvent?.(new CustomEvent('tutorial-playback',{detail:active}));
 }
 video.onplay=()=>{if(!host.hidden&&!video.paused)sound(true)};
 video.onpause=video.onended=()=>sound(false);
 video.onerror=()=>{
  sound(false);
  message('Video unavailable. Choose Back to steps to continue the tutorial.','영상을 불러올 수 없습니다. Back to steps를 눌러 단계별 안내를 계속하세요.');
 };
 return {
  show(){
   message('English captions are on screen. Choose 한국어 in the subtitle menu for Korean.','영어 자막은 영상에 포함되어 있습니다. 자막 메뉴에서 한국어를 선택할 수 있어요.');
   if(video.error)video.load();
   // The Watch button is the user gesture. Native controls remain usable
   // if playback is blocked by device settings.
   video.play?.()?.catch(()=>{});
   video.focus?.({preventScroll:true});
  },
  stop(){video.pause?.();sound(false)}
 };
}
export function tutorialView({onStart,onExit,returning=false}){
 const shell=node('section','study-tour'),top=node('div','tour-head'),nav=node('nav','tour-index'),stage=node('div','tour-stage'),foot=node('div','tour-foot');
 const title=node('h2','','How a topic works','단원 학습 순서');
 title.id='tour-title';shell.setAttribute('role','dialog');shell.setAttribute('aria-labelledby',title.id);
 const dismiss=btn(returning?'Back to topic':'Close','안내 닫기',()=>leave());
 const watch=btn('Watch video','튜토리얼 영상 보기',()=>toggleFilm(film.hidden),'tour-watch');
 const film=node('div','tour-film');film.id='tour-film';film.hidden=true;
 watch.setAttribute('aria-controls',film.id);watch.setAttribute('aria-expanded','false');
 top.append(title,watch,dismiss);
 const info=node('small','','Five activities per topic  ·  This tutorial does not change your progress.','단원별 기본 활동은 5개입니다. 튜토리얼은 학습 기록에 반영되지 않습니다.');
 let index=0;
 const links=mainSteps.map((s,j)=>btn((j+1)+'  '+s.en,s.ko,()=>jump(j)));
 nav.append(...links);
 stage.setAttribute('aria-live','polite');
 const prev=btn('← Previous','이전 설명',()=>jump(index-1));
 const next=btn('Next →','다음 설명',()=>index===pages.length-1?leave(true):jump(index+1),'solid');
 const pos=node('small');foot.append(prev,pos,next);
 const card=node('div','tour-card');
 card.append(top,info,nav,stage,foot,film);shell.append(card);
 let player;
 function toggleFilm(open){
  for(const el of [info,nav,stage,foot])el.hidden=open;
  film.hidden=!open;
  watch.textContent=open?'Back to steps':'Watch video';
  watch.dataset.ko=open?'단계별 안내로 돌아가기':'튜토리얼 영상 보기';
  watch.setAttribute('aria-expanded',String(open));
  if(open){
   player??=tourFilm(film);player.show();
  }else{
   player.stop();watch.focus?.({preventScroll:true});
  }
 }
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
  player?.stop();
  panel.removeEventListener?.('cancel',cancel);
  if(header)header.inert=false;body.inert=false;
  shell.remove();onExit();
  if(start&&!returning)onStart();
  else restore?.focus?.({preventScroll:true});
 }
 function cancel(e){e.preventDefault();if(film.hidden)leave();else toggleFilm(false)}
 panel.addEventListener('cancel',cancel);
 if(header)header.inert=true;body.inert=true;
 panel.append(shell);jump(0);dismiss.focus?.();
 return ()=>leave();
}
