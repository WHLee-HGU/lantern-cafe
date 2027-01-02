import {body,tools,node,btn,openPage,page} from './ui.js';
import {weekCount,pageSize,questionXP,answerXP} from './question-board.js?v=20';

const title=w=>w===0?'All weeks':w<0?'Unfiled':'Week '+w;
const korean=w=>w===0?'전체 주차':w<0?'주차 미지정':w+'주차';
const quantity=n=>n+(n===1?' question':' questions');
const date=new Intl.DateTimeFormat('en',{month:'short',day:'numeric',timeZone:'Asia/Seoul'});
const featured=entry=>node('strong','qa-award','★ Featured · +'+entry.award.xp+' XP',
 '우수 글 선정 · '+entry.award.by+' · '+entry.award.xp+' XP 지급');
function options(select,counts){
 const list=[];
 function add(w,n){
  const opt=node('option','',title(w)+(n==null?'':' ('+n+')'),korean(w));
  opt.value=String(w);list.push(opt);
 }
 if(counts)add(0,counts.reduce((a,b)=>a+b,0));
 for(let w=1;w<=weekCount;w++)add(w,counts?.[w]);
 if(counts?.[0])add(-1,counts[0]);
 select.replaceChildren(...list);
}

// The archive receives paged, public threads only. The live conversation and
// private reply histories never enter this view, even for the teaching team.
export function qaLibrary({state,me,send,ask}){
 let view,serial=0,timer,reload;
 const active=()=>view&&page('qa-library');
 const staff=()=>['professor','ta1','ta2'].includes(me()?.role);
 function reset(){
  clearTimeout(timer);clearTimeout(reload);view=null;
 }
 function open(){
  reset();
  openPage('qa-library','Library Q&A','도서관 공개 질문과 답변');
  tools.append(btn('Ask a question','질문 게시판에서 새 질문 올리기',()=>ask(),'solid'));
  const intro=node('section','qa-intro'),heading=node('div','qa-heading');
  heading.append(node('h3','','Willow Library','버들 도서관'),
   node('p','',state.preview?'Sample questions and shared answers.':'This semester’s public questions and shared answers from both sections.',
    state.preview?'체험용 질문과 공개 답변입니다.':'이번 학기 두 분반에서 올린 질문과 공개한 답변을 모았어요.'));
  if(staff())heading.append(node('p','','Open a thread to feature a question or answer and award XP.',
   '질문을 열면 우수 질문과 우수 답변을 선정해 XP를 줄 수 있어요.'));
  const now=node('div','qa-now'),books=node('div','qa-books');
  books.setAttribute('aria-hidden','true');
  for(let i=0;i<7;i++)books.append(node('i'));
  intro.append(books,heading,now);
  const layout=node('div','qa-layout'),weeks=node('nav','qa-weeks'),main=node('section','qa-main');
  weeks.setAttribute('aria-label','Browse by week');
  const filters=node('div','qa-filters'),select=node('select','qa-select'),form=node('form','qa-search');
  const pick=btn('','우수 질문이나 답변이 있는 글만 보기',()=>filter({featured:!view.filters.featured}),'qa-pick');
  select.setAttribute('aria-label','Browse by week');select.dataset.ko='주차별 검색';
  select.onchange=()=>filter({week:Number(select.value)});
  const input=node('input','','','질문, 공개 답변 또는 닉네임을 입력하세요.');
  input.type='search';input.placeholder='Find a post or author';input.maxLength=64;
  input.setAttribute('aria-label','Search questions, answers or names');
  const submit=node('button','solid','Search','검색');submit.type='submit';
  form.append(input,submit);form.onsubmit=e=>{e.preventDefault();filter({})};
  input.oninput=()=>{if(!input.value&&view.filters.search)filter({})};
  filters.append(select,form,pick);
  const status=node('div','qa-status'),results=node('div','qa-results'),pages=node('div','qa-pages');
  status.setAttribute('role','status');
  main.append(filters,status,results,pages);layout.append(weeks,main);body.append(intro,layout);
  view={now,weeks,pick,select,status,results,pages,input,expanded:new Set(),
   filters:{week:0,search:'',featured:false,page:0}};
  index(Array(weekCount+1).fill(0),0);
  load(true);
 }
 function index(counts,featuredCount){
  const {now,weeks,pick,select,filters}=view;
  const current=state.week||1;
  const label=node('strong','','Class week '+current,'현재 수업 '+current+'주차');
  now.replaceChildren(label);
  if(staff()){
   const change=btn('Change','두 분반의 새 질문 기본 주차 바꾸기',()=>confirm(change,'setWeek'));
   now.append(change);
  }
  options(select,counts);select.value=String(filters.week);
  pick.textContent='★ Featured · '+featuredCount;
  pick.setAttribute('aria-pressed',String(filters.featured));
  const grid=node('div','qa-grid');
  function tab(w,text,n){
   const b=btn(text,korean(w)+' · 질문 '+n+'개',()=>filter({week:w}));
   b.setAttribute('aria-label',title(w)+' · '+quantity(n));
   b.setAttribute('aria-pressed',String(filters.week===w));
   b.dataset.filled=String(n>0);
   return b;
  }
  const all=counts.reduce((a,b)=>a+b,0);
  weeks.replaceChildren(node('strong','qa-caption','Browse by week','주차별 찾기'),tab(0,'All weeks · '+all,all),grid);
  for(let w=1;w<=weekCount;w++)grid.append(tab(w,String(w),counts[w]));
  if(counts[0])weeks.append(tab(-1,'Unfiled · '+counts[0],counts[0]));
  weeks.append(node('small','qa-legend','Weeks with questions','질문이 있는 주차'));
 }
 function filter(change){
  view.confirmation?.remove();
  view.expanded.clear();
  Object.assign(view.filters,{page:0,search:view.input.value.trim()},change);
  load(true);
 }
 function load(fresh=false){
  if(!active())return;
  clearTimeout(reload);clearTimeout(timer);
  const v=view;
  // An unrelated class post should not close a staff member's confirmation.
  if(v.confirmation?.isConnected){v.dirty=true;return}
  v.dirty=false;
  v.request=++serial;
  v.results.setAttribute('aria-busy','true');
  if(fresh){
   v.results.replaceChildren();v.pages.replaceChildren();
   v.status.replaceChildren(node('span','','Finding questions…','질문을 찾고 있습니다.'));
   body.scrollTop=0;
  }
  timer=setTimeout(()=>refresh('error'),9000);
  if(!send({type:'archive',...v.filters,request:v.request}))refresh('error');
 }
 function receive(m){
  if(!active()||!view.request||m.request!==view.request)return;
  clearTimeout(timer);
  const {filters,status,pages,results}=view;
  const scroll=body.scrollTop;
  view.request=null;view.saving=false;
  filters.page=m.page;
  if(filters.week===-1&&!m.counts[0]){filter({week:0});return}
  index(m.counts,m.featuredCount);
  const summary=node('strong','',title(filters.week)+' · '+quantity(m.total),
   korean(filters.week)+' · 질문 '+m.total+'개');
  status.replaceChildren(summary);
  if(filters.week||filters.featured||filters.search){
   status.append(btn('Clear filters','주차, 우수 글, 검색어 필터 초기화',()=>{
    view.input.value='';filter({week:0,featured:false});
   }));
  }
  results.setAttribute('aria-busy','false');
  results.replaceChildren(...m.items.map(thread));
  if(!m.items.length){
   results.append(node('p','qa-empty','No questions here yet. Try another week or search term.',
    '조건에 맞는 질문이 없습니다. 다른 주차나 검색어를 선택해 보세요.'));
  }
  pages.replaceChildren();
  const last=Math.ceil(m.total/pageSize);
  if(last>1){
   const prev=btn('Previous','이전 페이지',()=>filter({page:m.page-1}));
   const next=btn('Next','다음 페이지',()=>filter({page:m.page+1}));
   prev.disabled=!m.page;next.disabled=m.page+1>=last;
   pages.append(prev,node('span','',(m.page+1)+' / '+last),next);
  }
  body.scrollTop=scroll;
 }
 function refresh(type){
  if(!active())return;
  if(type==='error'){
   if(!view.request&&!view.saving)return;
   clearTimeout(timer);view.request=null;view.saving=false;
   view.results.setAttribute('aria-busy','false');
   view.status.replaceChildren(node('span','','Could not update the archive.','다시 불러와 주세요.'),
    btn('Reload','다시 불러오기',()=>load(true)));
   return;
  }
  if(type==='questions'||type==='welcome'){
   view.saving=false;
   // Coalesce classroom activity without discarding the reader's open threads.
   clearTimeout(reload);reload=setTimeout(()=>load(),180);
  }
 }
 function byline(entry){
  return node('span','qa-by',entry.nick+' · '+date.format(entry.at));
 }
 function thread(q){
  const card=node('article','qa-thread'),head=btn('','',toggle,'qa-toggle');
  const meta=node('span','qa-meta'),detail=node('div','qa-detail');
  const n=q.answers.length,week=q.week||-1;
  meta.append(node('span','qa-week',title(week),korean(week)),byline(q));
  if(q.award)meta.append(featured(q));
  else if(q.answers.some(a=>a.award))meta.append(node('strong','qa-award','★ Featured answer','우수 답변이 있어요.'));
  head.append(meta,node('span','qa-prompt',q.text),
   node('span','qa-count',n+(n===1?' shared answer':' shared answers'),'공개 답변 '+n+'개'));
  card.append(head,detail);
  function toggle(){
   if(view.expanded.has(q.id))view.expanded.delete(q.id);
   else view.expanded.add(q.id);
   show();
  }
  function show(){
   const expanded=view.expanded.has(q.id);
   head.setAttribute('aria-expanded',String(expanded));
   detail.hidden=!expanded;
   if(!expanded){
    detail.replaceChildren();
    if(view.dirty)load();
    return;
   }
   actions(detail,q);
   if(!n)detail.append(node('p','qa-none','No public answers yet.','아직 공개된 답변이 없어요.'));
   for(const a of q.answers){
    const entry=node('section','qa-answer'),line=node('div','qa-meta');
    line.append(node('span','qa-answer-label','Answer','공개 답변'),byline(a));
    if(a.award)line.append(featured(a));
    entry.append(line,node('p','',a.text));actions(entry,q,a);
    detail.append(entry);
   }
  }
  show();return card;
 }
 function actions(parent,q,a){
  const item=a||q,self=me()?.id===item.author;
  if(!staff()&&!self)return;
  const buttons=node('div','qa-actions');
  function action(en,ko,kind,cls){
   const control=btn(en,ko,()=>confirm(control,kind,q,a),cls);
   buttons.append(control);
  }
  if(staff()){
   if(!self&&!item.award&&item.student!==false){
    const xp=a?answerXP:questionXP;
    action(a?'Feature answer · +'+xp+' XP':'Feature question · +'+xp+' XP',
     (a?'우수 답변':'우수 질문')+' 선정 · '+xp+' XP 지급 전 확인','award','qa-feature');
   }
   if(!a)action('Change week','질문과 답변을 다른 주차로 옮기기','fileQuestion','qa-refile');
  }
  action('Remove',a?'공개 답변 삭제 전 확인':'질문과 공개 답변 삭제 전 확인','removeQuestion','qa-remove');
  parent.append(buttons);
 }
 function confirm(trigger,type,q,a){
  if(!active()||view.saving)return;
  view.confirmation?.remove();
  const box=node('section','qa-confirm'),item=a||q,packet={type};
  view.confirmation=box;
  if(view.request){
   clearTimeout(timer);view.request=null;view.dirty=true;
  }
  if(q)packet.question=q.id;
  if(a)packet.answer=a.id;
  const yes=btn('Confirm','확인',()=>{
   if(!active()||view.confirmation!==box||!box.isConnected||view.saving||yes.disabled)return;
   view.saving=true;view.request=null;
   clearTimeout(timer);clearTimeout(reload);
   box.remove();
   timer=setTimeout(()=>refresh('error'),9000);
   if(!send(packet))refresh('error');
  },'solid');
  const cancel=btn('Cancel','취소',()=>{
   box.remove();trigger.focus();
   if(view.dirty)load();
  });
  if(type==='award'){
   const xp=a?answerXP:questionXP;
   box.append(node('strong','','Feature this '+(a?'answer':'question')+' and give '+item.nick+' '+xp+' XP?',
    (a?'우수 답변':'우수 질문')+'으로 선정하고 '+item.nick+'에게 '+xp+' XP를 지급할까요?'),
    node('small','','Each post can earn this award once.','글 하나당 한 번만 지급합니다.'));
  }else if(type==='removeQuestion'){
   box.append(node('strong','',a?'Remove this shared answer?':'Remove this question and all its shared answers?',
    a?'이 공개 답변을 삭제할까요?':'이 질문과 모든 공개 답변을 삭제할까요?'));
  }else{
   const choice=node('select'),old=q?q.week:state.week;
   choice.setAttribute('aria-label',q?'File under week':'Default class week');
   options(choice);choice.value=String(old||state.week||1);
   choice.onchange=()=>{packet.week=Number(choice.value);yes.disabled=packet.week===old};
   choice.onchange();
   box.append(node('strong','',q?'Move this question and its answers to another week?':'Set the default week for new questions in both sections?',
    q?'이 질문과 답변을 다른 주차로 옮길까요?':'두 분반이 새로 올리는 질문의 기본 주차를 바꿀까요?'),choice);
  }
  if(item)box.append(node('blockquote','',item.text));
  const bar=node('div','qa-actions');bar.append(cancel,yes);box.append(bar);
  trigger.parentElement.after(box);
  cancel.focus({preventScroll:true});box.scrollIntoView({block:'nearest'});
 }
 return {open,receive,refresh,reset};
}
