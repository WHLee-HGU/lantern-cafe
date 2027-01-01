import {introGuides} from './guide-intro.js';
import {graphGuides} from './guide-graph.js?v=8';
import {advancedGuides} from './guide-advanced.js';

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
export function teachingPane({node,control,unit,lesson,def,following,jump,share,source}){
 const guide=guides[unit],{stops,topics}=guide;
 const notes=[...topics,...(lesson?.steps||[]).map(s=>[[s.head,s.hko],[s.body,s.bko],s.art])];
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
 const questions=control('Questions','실행 단계별 질문과 해설',()=>select(-1));
 const concepts=control('Concepts','개념, 증명, 예제 그림 모아 보기',()=>select(0));
 function focusQuestion(){
  if(globalThis.matchMedia?.('(max-width:720px)')?.matches)pane.scrollIntoView?.({block:'start'});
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
  topic=Number.isInteger(i)&&i>=0&&i<notes.length?i:-1;
  const reading=topic>=0;
  walk.hidden=reading;read.hidden=!reading;
  questions.setAttribute('aria-pressed',String(!reading));concepts.setAttribute('aria-pressed',String(reading));
  if(reading){
   const [heading,body,art]=notes[topic];
   chapter.replaceChildren(node('h3','',...heading),node('p','',...body));
   if(art){
    const fig=node('div','alc-art');fig.innerHTML=art;chapter.append(fig);
   }
   indexButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===topic)));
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
  pick.onchange=()=>seek(Number(pick.value));
  head.append(pick);
  actions.append(previous,reveal,advance);
  for(const [i,[label]] of notes.entries()){
   if(i===0||i===topics.length)contents.append(node('div','alc-kicker',...(i?['Worked examples','그림으로 보는 풀이']:['Lecture topics','강의 주제'])));
   const b=control(...label,()=>{select(i);chapter.scrollIntoView?.({block:'nearest'})});
   indexButtons.push(b);contents.append(b);
  }
  if(source)contents.append(control('Original PDF','수업용 원본 자료 열기',source,'guide-source'));
 }else{
  head.append(title);
  nav.append(node('div','alc-kicker','Following the instructor','교수자 시연을 따라가는 중입니다.'));
 }
 walk.append(mark,head,prompt,answer,actions);
 read.append(chapter,contents);
 pane.append(nav,walk,read);
 select(-1,false);
 return {pane,aim:guide.aim,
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
