import {btn,node} from './ui.js';
import {units} from './lessons.js?v=13';
import {steps,mainSteps} from './study-steps.js';

const maximum=units.length*mainSteps.length;
function summary(member){
 // Only completion bits enter the board. Never render a private journal here.
 const masks=new Map(member.units);
 const counts=steps.map(({bit})=>units.reduce((n,_,i)=>n+Number(!!(masks.get(i)&bit)),0));
 const total=counts.slice(0,mainSteps.length).reduce((n,c)=>n+c,0);
 return {member,masks,counts,total};
}

// Mount only the selected student's matrix, not a semester's worth of rows
// for everyone. Its column headings carry the six individual activity totals.
function matrix({member,masks,counts}){
 const box=node('div','lb-detail'),grid=node('table','lb-matrix');
 const label=member.nick+' · Completed activities by topic';
 box.tabIndex=0;
 box.setAttribute('role','region');box.setAttribute('aria-label',label);
 grid.setAttribute('aria-label',label);
 const head=node('thead'),titles=node('tr'),topic=node('th','','Topic','단원');
 topic.scope='col';titles.append(topic);
 steps.forEach(({key,en,ko},i)=>{
  const th=node('th','','',ko+' 완료 '+counts[i]+'개');
  th.scope='col';th.dataset.key=key;
  th.append(node('span','',en),node('strong','',String(counts[i])));
  titles.append(th);
 });
 head.append(titles);
 const rows=node('tbody');
 units.forEach((unit,i)=>{
  const row=node('tr'),title=node('th','',String(i).padStart(2,'0')+'  '+unit.title,unit.ko);
  title.scope='row';row.append(title);
  for(const {bit,en,ko} of steps){
   const done=!!(masks.get(i)&bit);
   const cell=node('td',done?'lb-done':'',done?'✓':'–',ko+(done?' 완료':' 미완료'));
   cell.setAttribute('aria-label',en+(done?' complete':' incomplete'));
   row.append(cell);
  }
  rows.append(row);
 });
 grid.append(head,rows);box.append(grid);return box;
}

export function renderLeaderboard({body,members=[],people=new Map(),me}){
 const board=node('section','lb-board'),filters=node('div','lb-filters'),list=node('div','lb-list');
 const group=node('div','lb-scope'),jump=btn('My rank','내 순위로 이동',()=>mine?.focus?.(),'lb-jump');
 const buttons=new Map();
 let section='',expanded=null,mine;
 for(const code of ['','A','B']){
  const button=btn(code?'Section '+code:'All',code?code+'분반 순위':'전체 순위',()=>{
   section=code;expanded=null;draw();
  });
  group.append(button);buttons.set(code,button);
 }
 filters.append(group,jump);
 const help=node('p','lb-help','Select a student to see all '+units.length+' topics. Each topic has '+mainSteps.length+' core activities. Make-up is optional.',
  '학생을 선택하면 '+units.length+'개 단원의 진행 상황을 볼 수 있습니다. 단원별 기본 활동은 '+mainSteps.length+'개이며, Make-up은 선택 활동입니다.');
 board.append(filters,help,list);body.append(board);
 const scrolls=new Map();

 function draw(){
  const rows=members.filter(m=>(!m.role||m.role==='student')&&(!section||m.section===section))
   .sort((a,b)=>b.xp-a.xp||a.nick.localeCompare(b.nick,'en')||a.id.localeCompare(b.id));
  for(const [code,b] of buttons)b.setAttribute('aria-pressed',String(section===code));
  const labels=node('div','lb-columns');
  labels.append(node('span','','Rank','XP 순위'),node('span','','Student','학생 닉네임'),
   node('span','','Core activities','기본 활동 완료 수'),node('span','','XP','누적 경험치'));
  list.replaceChildren(labels);mine=null;jump.hidden=true;
  if(!rows.length){
   list.append(node('p','lb-empty',section?'No students in this section yet.':'No students have joined yet.',
    section?'아직 이 분반에 등록한 학생이 없습니다.':'아직 등록한 학생이 없습니다.'));
   return;
  }
  let rank=0,opened=null;
  rows.forEach((m,index)=>{
   if(!index||m.xp!==rows[index-1].xp)rank=index+1;
   const stats=summary(m),self=m.id===me?.id,online=people.has(m.id);
   const entry=node('div','lb-entry'),button=btn('','',toggle,'lb-line');
   const badge=node('span','lb-rank',String(rank),'XP 순위 '+rank+'위');
   if(rank<=3)badge.dataset.place=String(rank);
   const identity=node('span','lb-identity'),nick=node('strong','',m.nick);
   if(self){
    entry.dataset.self='yes';mine=button;
    nick.append(node('span','lb-you','You','나'));
    jump.hidden=false;jump.textContent='My rank · #'+rank;jump.dataset.ko='내 순위 '+rank+'위로 이동';
   }
   const presence=node('small','lb-presence',(online?'Online':'Offline')+(m.section?' · '+m.section:''),
    (online?'접속 중':'오프라인')+(m.section?' · '+m.section+'분반':''));
   presence.dataset.online=String(online);identity.append(nick,presence);
   const score=node('span','lb-total','',stats.total+' / '+maximum+'개 기본 활동 완료');
   const meter=node('progress');meter.max=maximum;meter.value=stats.total;
   meter.setAttribute('aria-label','Core activities completed');
   score.append(meter,node('span','',stats.total+' / '+maximum));
   const arrow=node('span','lb-arrow');arrow.setAttribute('aria-hidden','true');
   button.append(badge,identity,score,node('strong','lb-xp',m.xp+' XP','경험치 '+m.xp),arrow);
   button.setAttribute('aria-expanded','false');
   entry.append(button);list.append(entry);
   function toggle(){
    if(opened)opened.close();
    if(expanded===m.id){expanded=null;return}
    show();entry.scrollIntoView?.({block:'nearest'});
   }
   function show(){
    const detail=matrix(stats);
    entry.append(detail);expanded=m.id;button.setAttribute('aria-expanded','true');
    detail.scrollTop=scrolls.get(m.id)||0;
    detail.onscroll=()=>scrolls.set(m.id,detail.scrollTop);
    opened={close(){
     detail.remove();button.setAttribute('aria-expanded','false');opened=null;
    }};
   }
   if(expanded===m.id)show();
  });
 }
 draw();
 return {update(next,online=people){
  const top=body.scrollTop;
  members=next;people=online;draw();body.scrollTop=top;
 }};
}
