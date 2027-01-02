import {node,btn} from './ui.js';
import {units} from './lessons.js?v=24';

const count=n=>Number.isFinite(n)?String(n):'—';
const rate=(n,d)=>Number.isFinite(n)&&d>0?Math.round(100*n/d):null;
const percent=(n,d)=>rate(n,d)===null?'—':rate(n,d)+'%';
const sectionName=s=>s==='All'?'All sections':'Section '+s;
const sectionKo=s=>s==='All'?'전체 분반':s+'분반';
const note=(en,ko)=>node('p','tr-note',en,ko);

function download(report){
 const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
 const link=node('a');
 link.href=url;link.download=['highbell',report.term,report.period,report.asOf||report.status].join('-')+'.json';
 document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}

function block(en,ko){
 const box=node('section','tr-box');
 box.append(node('h3','',en,ko));
 return box;
}

// Use a fixed scale so suppressed values never affect the length of other bars.
function bar(label,n,total,accent=''){
 const wrap=node('div','tr-bar '+accent),fill=node('i');
 wrap.append(node('span','',label));
 if(rate(n,total)>0){
  fill.style.width=rate(n,total)+'%';fill.setAttribute('aria-hidden','true');wrap.prepend(fill);
 }
 return wrap;
}

function table(box,columns,rows){
 const scroll=node('div','tr-scroll'),grid=node('table'),head=node('thead'),line=node('tr'),tbody=node('tbody');
 scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label',box.firstChild.textContent);
 for(const [en,ko] of columns){
  const th=node('th','',en,ko);th.scope='col';line.append(th);
 }
 head.append(line);
 for(const row of rows){
  const tr=node('tr');
  row.forEach((val,i)=>{
   const cell=node(i?'td':'th');
   if(!i)cell.scope='row';
   cell.append(val instanceof Node?val:count(val));tr.append(cell);
  });
  tbody.append(tr);
 }
 grid.append(head,tbody);scroll.append(grid);box.append(scroll);
}

function overview(group){
 const cards=node('div','tr-cards');
 for(const [key,en,ko] of [
  ['students','Students seen','기간 내 로그인한 학생 수'],
  ['active','Active learners','학습 결과를 제출하거나 지난 Lab을 직접 조작한 학생 수'],
  ['reviewers','Reviewed a Lab','지난 Lab을 직접 조작한 학생 수'],
  ['repeatReviewers','Reviewed on 2+ days','서로 다른 날에 두 번 이상 지난 Lab을 복습한 학생 수']
 ]){
  const card=node('div');
  card.append(node('strong','',count(group[key])),node('span','',en,ko));cards.append(card);
 }
 return cards;
}

function nearby(context){
 const box=block('Review within 10 minutes of sitting down','공부 좌석에 앉은 뒤 10분 이내 복습');
 box.append(note('Each student counts once per week, at their first café or library study seat. The bars show how often they used a past Lab at that seat within 10 minutes.',
  '매주 학생별로 카페나 도서관에서 처음 공부 좌석에 앉은 경우만 셉니다. 그 자리에서 10분 안에 지난 Lab을 직접 조작한 비율입니다.'));
 if(context&&context.near>=5&&context.solo>=5){
  for(const [key,en,ko] of [['near','Peer nearby','주변에 다른 학생이 앉아 있음'],['solo','No peer nearby','주변에 앉은 다른 학생이 없음']]){
   const row=node('div','tr-pair'),num=context[key+'Review'],den=context[key];
   row.append(node('span','',en,ko),bar(percent(num,den),num,den,key),node('span','',count(num)+' / '+count(den)));
   box.append(row);
  }
 }else box.append(note('This comparison needs at least five distinct students in each setting.','두 환경에서 각각 서로 다른 학생이 5명 이상이어야 비교를 표시합니다.'));
 box.append(note('Nearby means another student was seated within 10 world units in the same space. Students can return in later weeks. Seat choice and class times may explain differences. We cannot tell who saw a peer or what caused a review.',
  '같은 공간에서 10 월드 단위 안에 앉아 있는 다른 학생을 집계합니다. 다음 주에 같은 학생이 다시 포함될 수 있습니다. 좌석 선택이나 수업 시간이 차이를 설명할 수 있으며, 실제로 친구를 보았는지나 복습의 원인을 알 수는 없습니다.'));
 return box;
}

function survey(pulse){
 const box=block('How students felt','학생이 느낀 동기와 부담');
 box.append(note('Voluntary pilot survey in weeks 2, 7 and 15. Each count shows how many respondents agreed or strongly agreed about the past seven days. Different students may answer each time.',
  '2·7·15주차에 지난 7일을 돌아보는 자율 참여 예비 설문입니다. 각 항목은 5점 중 4점이나 5점을 선택한 인원입니다. 회차별 응답자가 다를 수 있습니다.'));
 const visible=pulse.filter(p=>p.responses>=5&&!p.suppressed);
 if(visible.length){
  table(box,[['Week','주차'],['Replies','응답자 수'],['Felt together','친구들과 함께 공부하는 느낌이 들었다.'],['Peers revisited topics','많은 친구가 지난 단원을 다시 공부한다고 느꼈다.'],['Wanted to review','친구들이 공부하는 모습을 보고 나도 복습을 시작하고 싶었다.'],['Felt pressure','친구들의 진도를 보며 부담을 느꼈다.'],['Avoided app','뒤처졌다고 느껴 앱을 여는 일을 피했다.']],
   visible.map(p=>[p.week,p.responses,p.presence,p.norm,p.motivation,p.pressure,p.avoidance]));
  box.append(note('Read motivation alongside pressure and avoidance. If students report discomfort, try a quiet review session without opening Ranks and ask what helped.',
   '동기와 함께 압박감과 회피도 살펴보세요. 부담을 호소하는 경우 Ranks를 열지 않고 조용히 복습한 뒤 무엇이 도움이 됐는지 물어보세요.'));
 }
 box.append(note('Results appear after the check-in week ends, with at least five responses. A combined total may also be hidden to protect a small section.','설문 주차가 끝나고 응답이 5명 이상인 경우에만 공개됩니다. 소수 응답자의 정보 보호를 위해 전체 합계도 숨길 수 있습니다.'));
 return box;
}

function weekly(weeks,students){
 const box=block('Participation by week','주차별 참여 추이');
 box.append(note('Each column counts distinct students that week. Bars use the total number of students seen during this period as a common scale. A study seat alone does not measure learning.',
  '각 열은 그 주에 해당 활동을 한 학생 수입니다. 막대는 보고 기간 전체에 로그인한 학생 수를 공통 기준으로 삼습니다. 공부 좌석에 앉은 것만으로 학습을 판단할 수는 없습니다.'));
 if(weeks.length)table(box,[['Week','주차'],['Seen','로그인'],['Active','학습 활동'],['Reviewed','지난 Lab 복습'],['Seated','공부 좌석 이용'],['Asked','질문'],['Helped','답변']],
   weeks.map(w=>[w.week,w.students,bar(count(w.active),w.active,students),bar(count(w.reviewers),w.reviewers,students,'solo'),w.seated,w.askers,w.helpers]));
 else box.append(note('No weekly records yet.','아직 주차별 기록이 없습니다.'));
 return box;
}

function topics(rows){
 const box=block('Where to revisit a mission','다시 짚어 볼 Mission');
 box.classList.add('tr-topics');
 const candidate=rows.filter(r=>r.attempted>=5&&Number.isFinite(r.firstPass))
  .sort((a,b)=>a.firstPass/a.attempted-b.firstPass/b.attempted)[0];
 if(candidate&&candidate.firstPass<candidate.attempted){
  const title=units[candidate.unit]?.title||'Unit '+candidate.unit;
  box.append(node('p','tr-tip',
   title+' had the lowest first-pass rate among missions tried by at least five students. '+candidate.firstPass+' of '+candidate.attempted+' students passed on their first recorded attempt. Walk through a new example before the next independent try.',
   '현재 그룹에서 시도한 학생이 5명 이상인 Mission 중 첫 통과율이 가장 낮은 주제는 '+title+'입니다. '+candidate.attempted+'명 중 '+candidate.firstPass+'명이 첫 기록에서 통과했습니다. 다음 개별 시도 전에 새로운 예제를 함께 풀어 보세요.'));
 }
 box.append(note('First pass divides students who passed their first recorded mission attempt by students who tried. Mission counts students who passed on any attempt. Compare tasks with similar goals and release dates.',
  '첫 통과율은 처음 기록된 Mission 시도에서 통과한 학생 수를 시도한 학생 수로 나눈 값입니다. Mission은 시도 횟수에 관계없이 통과한 인원입니다. 학습 목표와 공개 시기가 비슷한 과제끼리 비교하세요.'));
 if(rows.length)table(box,[['Topic','주제'],['Lab','Lab'],['Tried','Mission 시도'],['First pass','첫 통과 인원과 비율'],['Mission','Mission 통과'],['Quest','Quest'],['Report','Report'],['Reflection','Reflection'],['Review','복습'],['Makeup','보충']],
  rows.map(u=>[node('span','',units[u.unit]?.title||'Unit '+u.unit,units[u.unit]?.ko),u.lab,u.attempted,
   bar(u.attempted>0&&Number.isFinite(u.firstPass)?u.firstPass+' · '+percent(u.firstPass,u.attempted):'—',u.firstPass,u.attempted),
   u.mission,u.quest,u.report,u.reflection,u.reviewers,u.makeup]));
 else box.append(note('No topic records yet.','아직 주제별 기록이 없습니다.'));
 return box;
}

export function renderTermReport({body,report}){
 const {term,start,through,asOf,period,status,groups}=report;
 const final=period==='final',end=asOf&&asOf<through?asOf:through;
 const root=node('article','term-summary'),head=node('div','tr-head'),title=node('div'),actions=node('div','tr-actions');
 const [state,ko]={scheduled:['Scheduled','예정'],live:['In progress','진행 중'],closed:['Closed','종료']}[status];
 title.append(node('span','tr-state',term+'  ·  '+state,term+'  ·  '+ko),
  node('h2','',final?'End-of-term review':'Midterm review',final?'기말 학습 보고서':'중간 학습 보고서'),
  node('span','',start+' – '+end+' KST','집계 기간 '+start+' ~ '+end+' 한국 시간'));
 actions.append(btn('Print / PDF','현재 선택한 분반을 인쇄하거나 PDF로 저장',()=>window.print()),
  btn('All groups · JSON','현재 기간에 제공된 모든 분반의 집계를 JSON으로 다운로드',()=>download(report)));
 head.append(title,actions);root.append(head);
 const filters=node('div','tr-filters'),content=node('div','tr-content');
 filters.hidden=!groups.length;
 const buttons=groups.map(group=>{
  const b=btn(sectionName(group.section),sectionKo(group.section),()=>choose(group));
  filters.append(b);return b;
 });
 function choose(group){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(groups[i]===group)));
  const heading=node('h3','tr-print-title',group?sectionName(group.section):'All sections');
  content.replaceChildren(heading);
  if(status==='scheduled'){
   content.append(note('Collection begins on '+start+' KST. This report covers the term from its first day.','한국 시간 '+start+'부터 집계합니다. 중간과 기말 모두 학기 첫날부터의 누적 기록입니다.'));
  }else if(!group||group.suppressed||!(group.students>=5)){
   content.append(note('Groups with fewer than five students are hidden. Both sections may be hidden to prevent someone working out a small group’s results.','학생이 5명 미만인 그룹은 집계를 숨깁니다. 전체에서 한 분반을 빼서 소수의 결과를 추정할 수 없도록 두 분반을 함께 숨길 수 있습니다.'));
  }else{
   content.append(overview(group),
    note('Counts cover distinct students since the start of term. Active means a study submission or an interaction with a past Lab. A dash marks a hidden or unavailable value. Zero means no recorded activity.',
    '학기 시작부터 학생별로 중복 없이 집계했습니다. 학습 활동은 결과 제출 또는 지난 Lab 직접 조작입니다. 가로줄은 비공개이거나 계산할 수 없는 값이고, 0은 기록된 활동이 없다는 뜻입니다.'),
    nearby(group.context),survey(group.pulse),weekly(group.weeks,group.students),topics(group.units));
  }
 }
 root.append(filters,content);
 choose(groups[0]);
 body.replaceChildren(root);body.scrollTop=0;
}
