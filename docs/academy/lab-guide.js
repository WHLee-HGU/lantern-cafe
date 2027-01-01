import {courseOverview,isOverviewTopic,overviewTopic} from './course-overview.js';
import {introGuides} from './guide-intro.js';
import {graphGuides} from './guide-graph.js?v=10';
import {advancedGuides} from './guide-advanced.js?v=10';

import {introPictures} from './pictures-intro.js';
import {graphPictures} from './pictures-graph.js';
import {advancedPictures} from './pictures-advanced.js';

export const pictures=[...introPictures,...graphPictures,...advancedPictures];
export const guides=[...introGuides,...graphGuides,...advancedGuides];

// A question only applies to the exact example and frame it was written for.
// Never explain a custom input with numbers from the default example.
export function locateQuestion(guide,samples,trace,step){
 const example=samples.findIndex(sample=>sample.every((v,i)=>v===trace.input[i]));
 const at=frame=>frame<0?trace.frames.length-1:frame;
 const current=guide.stops.findIndex(([c,f])=>c===example&&at(f)===step);
 let next=current>=0?current+1:guide.stops.findIndex(([c,f])=>c===example&&at(f)>step);
 if(next===-1)next=guide.stops.findIndex(([c])=>c>example);
 if(next<0)next=guide.stops.length;
 return {current,next,example};
}
export function teachingPane({node,control,root,container,unit,lesson,def,following,jump,share,source,catalog,canOpen,openUnit}){
 const guide=guides[unit],{stops,topics}=guide;
 const notes=[...topics.map(([head,body],i)=>[head,body,pictures[unit][i]]),
  ...(lesson?.steps||[]).map(s=>[[s.head,s.hko],[s.body,s.bko],{art:s.art}])];
 const pane=node('section','study-guide'),nav=node('div','guide-tabs');
 const walk=node('div','guide-walk'),read=node('section','guide-reading');
 const head=node('div','guide-heading'),pick=node('select','guide-pick');
 const title=node('strong','guide-title'),prompt=node('p','guide-prompt'),answer=node('p','guide-answer');
 const actions=node('div','guide-actions'),mark=node('span','guide-mark');
 const chapter=node('article','guide-topic'),contents=node('div','guide-index');
 const opt=node('option','','Choose a question…','질문 선택');opt.value='';opt.disabled=true;pick.append(opt);
 pick.setAttribute('aria-label','Jump to a question');
 stops.forEach(([, ,label],i)=>{
  const item=node('option','',(i+1)+'. '+label[0],label[1]);item.value=String(i);pick.append(item);
 });
 const text=(el,[en,ko])=>{el.textContent=en;el.dataset.ko=ko};
 let current=-1,next=0,example=-1,topic=-1,shown=false;
 const indexButtons=[];
 const questions=control('Questions','실행 단계별 질문과 해설',()=>{select(-1);focusQuestion()});
 const concepts=control('Concepts','개념과 예제 그림을 전체 화면으로 보기',()=>select(lastTopic));
 let lastTopic=0,labScroll=0;
 const bar=node('div','concept-bar'),footer=node('div','concept-footer'),count=node('span','concept-count');
 const back=control('← Back to lab','실습하던 단계로 돌아가기',()=>select(-1));
 const menu=control('Topics ▾','주제별 목차',()=>toggleIndex(contents.hidden));
 const prevTopic=control('← Previous','이전 설명',()=>move(-1));
 const nextTopic=control('Next →','다음 설명',()=>move(1),'alc-main');
 const overview=unit===0||unit===22?courseOverview({node,control,following,select,unit,catalog,canOpen,openUnit}):null;
 contents.id='concept-index';menu.setAttribute('aria-controls',contents.id);
 chapter.tabIndex=-1;chapter.setAttribute('aria-live','polite');
 if(!following)bar.append(back);
 bar.append(node('span','concept-unit',String(unit).padStart(2,'0')+'  ·  '+(lesson?.title||def.title),lesson?.ko||def.ko));
 if(!following){
  bar.append(menu);
  footer.append(prevTopic,count,nextTopic);
 }else{
  footer.append(node('span','alc-kicker','Following the instructor','교수자 시연을 따라가는 중입니다.'),count);
 }
 function move(delta){
  const i=topic+delta;
  if(i>=0&&i<notes.length)select(i);
 }
 function toggleIndex(open){
  contents.hidden=!open;menu.setAttribute('aria-expanded',String(open));
  if(open)indexButtons[topic]?.focus?.();
 }
 function key(e){
  if(overview&&isOverviewTopic(topic))return overview.key(e);
  if(e.key==='Escape'){
   if(contents.hidden)select(-1);
   else{toggleIndex(false);menu.focus?.()}
  }else if(!contents.hidden)return;
  else if(e.key==='ArrowLeft'||e.key==='PageUp')move(-1);
  else if(e.key==='ArrowRight'||e.key==='PageDown')move(1);
  else if(e.key==='Home')select(0);
  else if(e.key==='End')select(notes.length-1);
  else return;
  e.preventDefault();e.stopPropagation();
 }
 function focusQuestion(){
  if(!globalThis.matchMedia?.('(max-width:720px)')?.matches)return;
  if(root.dataset.paired==='yes')walk.scrollIntoView?.({block:'nearest'});
  else pane.scrollIntoView?.({block:'start'});
 }
 const reveal=control('Show why','해설 펼치기',()=>{shown=!shown;display();share();focusQuestion()});
 const previous=control('‹','앞 질문으로 이동',()=>seek((current<0?next:current)-1));
 previous.setAttribute('aria-label','Previous question');
 const advance=control('Next question →','다음 질문의 예제와 실행 단계로 이동',()=>seek(next<stops.length?next:0),'alc-main');
 const answerKey='lab-explanation';
 answer.id=answerKey;answer.setAttribute('aria-live','polite');reveal.setAttribute('aria-controls',answerKey);
 function seek(i){
  if(i<0||i>=stops.length||following)return;
  const [sample,frame]=stops[i];topic=-1;shown=false;
  jump(def.samples[sample],frame);
  focusQuestion();
 }
 function select(i,notify=true){
  const wasReading=topic>=0;
  const overviewMode=!!overview&&isOverviewTopic(i);
  topic=overviewMode||(Number.isInteger(i)&&i>=0&&i<notes.length)?i:-1;
  const reading=topic>=0;
  if(reading&&!wasReading)labScroll=container.scrollTop;
  root.dataset.view=reading?'concept':'lab';
  walk.hidden=reading;read.hidden=!reading||overviewMode;nav.hidden=reading;
  if(overview)overview.pane.hidden=!overviewMode;
  toggleIndex(false);
  questions.setAttribute('aria-pressed',String(!reading));concepts.setAttribute('aria-pressed',String(reading));
  if(overviewMode){
   overview.show(topic);container.scrollTop=0;
  }else if(reading){
   lastTopic=topic;
   const [heading,body,picture]=notes[topic],worked=topic>=topics.length;
   const kind=worked?['Worked example','예제 풀이']:['Concept','핵심 개념'];
   const n=String(topic+1-(worked?topics.length:0)).padStart(2,'0');
   const tag=node('span','concept-kind',kind[0]+'  '+n,kind[1]+' '+n);
   chapter.replaceChildren(node('h3','',...heading),node('p','',...body),tag);
   const visual=node('figure','concept-figure'),fig=node('div','alc-art');
   fig.innerHTML=picture.art;visual.append(fig);
   if(picture.en)visual.append(node('figcaption','',picture.en,picture.ko));
   chapter.append(visual);
   text(count,[(topic+1)+' / '+notes.length,'전체 '+notes.length+'개 중 '+(topic+1)+'번째']);
   prevTopic.disabled=topic===0;nextTopic.disabled=topic===notes.length-1;
   indexButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===topic)));
   chapter.scrollTop=0;container.scrollTop=0;
   if(!following)chapter.focus?.({preventScroll:true});
  }else if(wasReading){
   container.scrollTop=labScroll;
   if(!following)concepts.focus?.({preventScroll:true});
  }
  if(notify)share();
 }
 function display(){
  const has=current>=0;
  title.hidden=!has;pick.value=has?String(current):'';
  if(has){
   const [, ,label,ask,why]=stops[current];
   text(title,label);pick.dataset.ko=label[1];
   text(mark,['Case '+(example+1)+'  ·  Question '+(current+1)+' of '+stops.length,'예제 '+(example+1)+' · 질문 '+(current+1)+' / '+stops.length]);
   text(prompt,ask);text(answer,why);
  }else{
   text(mark,example<0?['Your experiment','내가 바꾼 입력']:['Case '+(example+1)+'  ·  Investigate','예제 '+(example+1)+' · 생각해 보기']);
   pick.dataset.ko='질문을 선택하면 연결된 예제의 해당 단계로 이동합니다.';
   text(prompt,[def.question,def.qko]);answer.textContent='';shown=false;
  }
  reveal.hidden=!has;
  answer.hidden=!shown||!has;
  reveal.setAttribute('aria-expanded',String(!answer.hidden));
  text(reveal,shown?['Hide answer','해설 접기']:['Show why','해설 펼치기']);
  previous.disabled=(has?current:next)<=0;
  text(advance,next>=stops.length?['First question ↺','첫 질문부터 다시 보기']:example<0?['Start guide →','기본 예제로 돌아가 질문 보기']:['Next question →','다음 질문의 예제와 실행 단계로 이동']);
 }
 if(!following){
  nav.append(questions,concepts);
  if(overview){
   nav.append(control(unit===0?'Overview':'P vs NP',unit===0?'전체 단원 개요와 선택 체험':'경로 찾기와 검증을 비교하는 실습',()=>select(overviewTopic(unit===0?'map':'complexity')),'overview-tab'));
   bar.append(control('Overview','과목 전체 개요',()=>select(overviewTopic('map'))));
  }
  pick.onchange=()=>seek(Number(pick.value));
  head.append(pick);
  actions.append(previous,reveal,advance);
  for(const [i,[label]] of notes.entries()){
   if(i===0||i===topics.length)contents.append(node('div','alc-kicker',...(i?['Worked examples','그림으로 보는 풀이']:['Lecture topics','강의 주제'])));
   const b=control(...label,()=>select(i));
   indexButtons.push(b);contents.append(b);
  }
  if(source)contents.append(control('Original PDF','수업용 원본 자료 열기',source,'guide-source'));
 }else{
  head.append(title);
  nav.append(node('div','alc-kicker','Following the instructor','교수자 시연을 따라가는 중입니다.'));
 }
 walk.append(mark,head,prompt,answer,actions);
 read.append(bar,contents,chapter,footer);
 pane.append(nav,walk,read);
 if(overview)pane.append(overview.pane);
 select(-1,false);
 return {pane,key,focusQuestion,aim:guide.aim,
  state:()=>({topic,reveal:shown}),
  update(trace,step,snapshot){
   const loc=locateQuestion(guide,def.samples,trace,step);
   if(!snapshot&&current===loc.current&&next===loc.next&&example===loc.example&&mark.textContent)return false;
   const moved=loc.current!==current||!!snapshot?.reveal!==shown;
   current=loc.current;next=loc.next;example=loc.example;
   shown=!!snapshot?.reveal&&current>=0;
   if(snapshot&&snapshot.topic!==topic)select(snapshot.topic,false);
   display();
   if(following&&moved&&current>=0&&topic===-1)focusQuestion();
   return current>=0&&topic===-1;
  }};
}
