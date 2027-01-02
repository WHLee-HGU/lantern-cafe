import {node,btn,body,tools,openPage,page,toast} from './ui.js';
import {renderTermReport} from './term-report.js';

const questions=[
 ['I felt I was studying alongside classmates.','친구들과 함께 공부하는 느낌이 들었다.'],
 ['Many classmates seemed to revisit earlier topics.','많은 친구가 지난 단원을 다시 공부한다고 느꼈다.'],
 ['Seeing classmates study made me want to start reviewing.','친구들이 공부하는 모습을 보고 나도 복습을 시작하고 싶었다.'],
 ['Seeing classmates’ progress put me under pressure.','친구들의 진도를 보며 부담을 느꼈다.'],
 ['I avoided opening the app because I felt behind.','뒤처졌다고 느껴 앱을 여는 일을 피했다.']
];
export function termPanel({state,me,send,lessons}){
 let period='',timeout;
 const prof=()=>!state.preview&&me()?.role==='professor';
 const survey=()=>!state.preview&&me()?.role==='student'&&[2,7,15].includes(state.pulseWeek);
 function openReport(p=state.termPeriod||'mid'){
  if(!prof())return;
  clearTimeout(timeout);period=p;
  openPage('term-report','Teaching insights','교수자 전용 수업 보고서');
  tools.append(btn('Lessons','강의 목록',lessons));
  for(const [key,en,ko] of [['mid','Midterm','중간까지 누적'],['final','Full term','학기 전체 누적']]){
   const b=btn(en,ko,()=>openReport(key),key===period?'solid':'');
   b.setAttribute('aria-pressed',String(key===period));tools.append(b);
  }
  const notice=node('p','callout','Preparing your class summary…','수업 집계를 준비하고 있습니다.');
  body.append(notice);
  const refresh=btn('Refresh','최신 집계 불러오기',()=>openReport(period));
  tools.append(refresh);
  refresh.disabled=true;setTimeout(()=>{refresh.disabled=false},1200);
  timeout=setTimeout(()=>{
   notice.textContent='Please reconnect or select Refresh to retry.';
   notice.dataset.ko='다시 연결하거나 Refresh를 눌러 주세요.';
  },8000);
  send({type:'termReport',period});
 }
 function openPulse(){
  if(!survey())return;
  const week=state.pulseWeek;
  openPage('term-pulse','Study check-in · Week '+week,'선택 설문 · '+week+'주차');
  tools.append(btn('Skip','응답하지 않고 강의로 돌아가기',lessons));
  const form=node('form','term-form');
  form.append(node('p','callout','Think about the past 7 days. Optional, no XP or grades. Only grouped counts are reported. Your account records completion, not your ratings. Skip if the questions do not apply.',
    '지난 7일을 떠올려 주세요. 성적과 XP에 영향이 없는 자율 설문입니다. 계정에는 참여 여부만 남고, 응답은 개인별로 저장하지 않고 합산합니다. 해당하지 않으면 건너뛰세요.'));
  const scales=['Strongly disagree','Disagree','Neutral','Agree','Strongly agree'];
  questions.forEach(([en,ko],i)=>{
   const group=node('fieldset'), row=node('div','pulse-row');
   group.append(node('legend','',en,ko));
   for(let j=1;j<=5;j++){
    const wrap=node('label'),input=node('input');
    input.type='radio';input.name='item'+i;input.value=String(j);input.required=true;
    input.setAttribute('aria-label',j+' · '+scales[j-1]);
    wrap.append(input,node('span','',String(j)));row.append(wrap);
   }
   group.append(row,node('small','','1  Strongly disagree     ·     3  Neutral     ·     5  Strongly agree','1 전혀 그렇지 않다 · 3 보통 · 5 매우 그렇다'));
   form.append(group);
  });
  const submit=btn('Submit once','이번 회차에 한 번 제출',null,'solid');
  submit.type='submit';form.append(submit);
  form.onsubmit=e=>{
   e.preventDefault();if(!survey()||submit.disabled||week!==state.pulseWeek)return;
   const inputs=new FormData(form);
   const values=questions.map((_,i)=>Number(inputs.get('item'+i)));
   if(send({type:'termPulse',week,values})){
    submit.disabled=true;setTimeout(()=>{submit.disabled=false},5000);
   }
  };
  body.append(form);body.scrollTop=0;
 }
 return {
  button:()=>prof()?btn('Teaching insights','수업 분석 · 중간 및 기말 보고서',()=>openReport(),'solid'):
    survey()?btn('Study check-in','이번 주 자율 설문 · 성적과 무관',openPulse,'solid'):null,
  welcome(m,resuming,query){
   state.termTracking=m.termTracking===true;
   state.pulseWeek=m.pulseWeek;
   state.termPeriod=m.termPeriod;
   if(prof()&&((resuming&&page('term-report'))||(!resuming&&query.get('screen')==='reports'))){
    openReport(resuming?period:state.termPeriod);return true;
   }
   if(!resuming&&survey()){
    toast('Optional check-in in Lessons · No grades or XP','Lessons에서 선택 설문에 참여할 수 있어요. 성적 및 XP와 무관해요.');
    return true;
   }
   return false;
  },
  receive(m){
   if(m.type==='termReport'&&prof()&&page('term-report')&&m.report?.period===period){
    clearTimeout(timeout);renderTermReport({body,report:m.report});
   }
   if(m.type==='termPulse'&&me()?.role==='student'){
    state.pulseWeek=m.pulseWeek;
    if(page('term-pulse')||page('courses'))lessons();
    if(m.recorded)toast('Thank you for your feedback.','응답을 집계했습니다.');
    else toast('This check-in is closed or already complete.','설문 기간이 끝났거나 이미 응답하셨습니다.');
   }
  }
 };
}
