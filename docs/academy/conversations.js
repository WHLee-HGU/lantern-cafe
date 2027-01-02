import {$,node,btn,tools,body,openPage,page,toast} from './ui.js';
import {answerLimit,questionLimit,weekCount} from './question-board.js?v=20';

const clean=s=>s.normalize('NFC').replace(/\s+/gu,' ').replace(/\p{C}/gu,'').replaceAll('<','＜').replaceAll('>','＞').trim();
const text=(el,en,ko)=>{el.textContent=en;el.dataset.ko=ko};
const time=t=>new Date(t).toLocaleString('en',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const small=(en,ko)=>node('small','',en,ko);
const columns=(...children)=>{const line=node('div','talk-line');line.append(...children);return line};
const muted=p=>p?.mode==='focus';

// Local history is session-only. Private and class drafts have independent keys.
// Messages are routed by account ID, never by the visible nickname.
export function conversations({state,me,send,board,library}){
 let list=[],tab,peer,thread,filter,view,confirm,pending,draftWeek;
 const drafts=new Map(),unread=new Map();
 const author=m=>m.id===me()?.id;
 const correspondent=m=>author(m)?m.to:m.id;
 const directs=()=>state.chat.filter(m=>m.type==='direct'&&(author(m)||m.to===me()?.id));
 const history=()=>directs().filter(m=>correspondent(m)===peer);
 const prompt=()=>list.find(q=>q.id===thread);
 const chat=()=>open('class');
 const direct=id=>open('direct',id);
 const ask=id=>open('questions',id);
 const answer=q=>open('questions',filter,q.id);
 function badge(){
  const total=[...unread.values()].reduce((n,count)=>n+count,0);
  const dock=$('dock')?.querySelector?.('button[aria-label="Chat"]');
  if(dock)dock.dataset.unread=total?String(total):'';
  if(page('chat')&&view)text(view.inbox,'1:1'+(total?' · '+total:''),'개별 대화'+(total?' · 새 메시지 '+total+'개':''));
 }
 function open(which,id,question){
  if(!me())return;
  tab=which;filter=tab==='questions'?id:null;thread=question;confirm=null;
  if(which==='direct'){
   peer=id||unread.keys().next().value||peer||correspondentOfLast();
   unread.delete(peer);
  }
  openPage('chat',state.preview?'Chat preview':'Chat','대화와 질문');
  if(tab==='questions')tools.append(btn('Library Q&A','도서관에서 주차별 질문과 우수 답변 찾기',library,'solid'));
  tools.append(btn('Board','포스트잇 게시판',board));
  const tabs=node('nav','talk-tabs'),inbox=btn('1:1','개별 대화',()=>direct());
  tabs.setAttribute('aria-label','Chat channels');
  for(const [key,b] of [['class',btn('Class','두 분반 공개 대화',chat)],['direct',inbox],['questions',btn('Questions','학급 공개 질문과 답변',()=>ask())]]){
   b.className='talk-tab';b.setAttribute('aria-pressed',String(key===tab));tabs.append(b);
  }
  const audience=node('p','talk-info'),head=node('div','talk-top'),log=node('div'),form=node('form','talk-compose');
  const notice=node('small','talk-notice'),hint=node('small','talk-warning'),review=node('aside','talk-confirm');
  log.id='chatLog';log.setAttribute('role',tab==='questions'?'region':'log');
  log.setAttribute('aria-label',tab==='questions'?'Class questions':tab==='class'?'Class chat':'Private conversation');
  const editor=node('input'),submit=node('button','solid'),publish=btn('Share with class…','답변을 두 분반과 교직원에게 공개하기 전 확인',()=>preview());
  const draftKey=tab==='direct'?'to-'+peer:thread?'answer-'+thread:tab;
  editor.maxLength=160;editor.autocomplete='off';editor.value=drafts.get(draftKey)||'';
  editor.oninput=()=>{drafts.set(draftKey,editor.value);mode()};
  form.onsubmit=e=>{e.preventDefault();if(!submit.disabled)submitMessage()};
  let week;
  if(tab==='questions'&&!thread){
   week=node('select','talk-week','','질문을 보관할 수업 주차');
   week.setAttribute('aria-label','Question week');
   for(let n=1;n<=weekCount;n++){
    const option=node('option','','Week '+n,n+'주차');
    option.value=String(n);week.append(option);
   }
   week.onchange=()=>{draftWeek=Number(week.value)};
  }
  const actions=columns(...(week?[week]:[]),submit,publish);form.append(editor,actions);
  body.append(tabs,audience,head,hint,log,review,form,notice);
  view={audience,head,log,hint,editor,form,submit,publish,review,inbox,notice,draftKey,week};
  if(tab==='class')text(audience,'Live chat for both sections and staff. Focus mutes chat.','두 분반과 교직원의 공개 대화입니다. 방해 금지 중에는 대화가 차단됩니다.');
  if(tab==='direct')text(audience,'Private messages go only to you and the selected person.','선택한 사람과 나에게만 메시지가 전달됩니다.');
  if(tab==='questions')text(audience,'Questions and shared answers are visible to both sections and staff. Replies start private.','질문과 공개한 답변은 두 분반과 교직원에게 보입니다. 답변은 기본적으로 비공개입니다.');
  if(state.preview)text(audience,'Practice only · '+audience.textContent,'체험용 · 실제로는 나만 볼 수 있습니다. '+audience.dataset.ko);
  const foot=tab==='questions'?
   ['Latest '+questionLimit+' here · All public Q&A stays in the library for the semester.','이곳에는 최근 '+questionLimit+'개가 보입니다. 공개 질문과 답변은 학기 내내 도서관에서 찾을 수 있습니다. 개별 답변은 저장하지 않습니다.']:
   ['Temporary messages · Keep personal details out of chat.','대화는 일시적입니다. 개인정보는 적지 마세요.'];
  text(notice,...foot);
  badge();header();messages(true);mode();
 }
 function correspondentOfLast(){
  const last=directs().at(-1);
  return last?correspondent(last):undefined;
 }
 function header(){
  const {head}=view;head.hidden=tab==='class';
  if(tab==='direct'){
   const listKey=JSON.stringify([peer,[...state.people.values()].map(p=>[p.id,p.nick,p.mode]),[...unread],list.some(q=>q.author===peer)]);
   if(view.listKey===listKey)return;
   view.listKey=listKey;head.replaceChildren();
   const pick=node('select');pick.setAttribute('aria-label','Private recipient');
   const choose=node('option','','Select a classmate…','1:1 대화 상대 선택');choose.value='';pick.append(choose);
   const contacts=new Map();
   for(const m of directs())contacts.set(correspondent(m),author(m)?m.toNick:m.nick);
   for(const p of state.people.values())if(p.id!==me().id)contacts.set(p.id,p.nick);
   if(peer&&!contacts.has(peer))contacts.set(peer,'Offline');
   for(const [id,name] of contacts){
    const p=state.people.get(id),status=!p?'offline':muted(p)?'Focus':p.mode==='question'?'Question':'online';
    const section=p?.role==='student'?p.section:p?.role;
    const suffix=unread.has(id)?' · '+unread.get(id)+' new':'';
    const duplicate=[...contacts.values()].filter(n=>n===name).length>1;
    const option=node('option','',name+(duplicate?' #'+id.slice(-6):'')+(section?' · '+section:'')+' · '+status+suffix);
    option.value=id;pick.append(option);
   }
   pick.value=peer||'';pick.onchange=()=>{peer=pick.value;direct(peer)};
   head.append(pick);
   if(peer&&list.some(q=>q.author===peer))head.append(btn('View questions','이 사람이 올린 질문 보기',()=>ask(peer)));
  }
  if(tab==='questions'){
   if(view.week)view.week.value=String(draftWeek??state.week??1);
   head.replaceChildren();
   if(thread)head.append(btn('← Questions','질문 목록으로 돌아가기',()=>ask(filter)));
   if(filter)head.append(small(state.people.get(filter)?.nick||'Offline','선택한 사람의 질문'),btn('Show all','전체 질문',()=>ask()));
   if(filter&&filter!==me().id&&state.people.has(filter))head.append(btn('Message 1:1','이 사람과 개별 대화',()=>direct(filter)));
   head.hidden=!filter&&!thread;
  }
 }
 function mode(){
  const {editor,form,hint,submit,publish,review,log}=view;
  const q=prompt(),mine=q?.author===me().id,target=state.people.get(thread?q?.author:peer);
  const privateSend=tab==='direct'||!!thread;
  const off=!target||muted(target),locked=muted(me()),empty=!clean(editor.value);
  const noPeer=tab==='direct'&&!peer;
  form.hidden=!!confirm||!!thread&&(!q||mine);
  review.hidden=!confirm;log.hidden=!!confirm;
  publish.hidden=!thread;publish.disabled=locked||empty||!!pending||q?.answers.length>=answerLimit;
  submit.disabled=locked||empty||!!pending||privateSend&&off;
  if(view.week)view.week.disabled=!!pending||locked;
  editor.disabled=locked||noPeer;
  const action=thread?['Send privately','질문자에게만 답변 보내기']:tab==='direct'?['Send privately','선택한 사람에게만 보내기']:tab==='questions'?['Post question','두 분반에 질문 공개']:['Send to class','두 분반에 공개 대화 보내기'];
  text(submit,...action);
  editor.placeholder=thread?'Write an answer…':tab==='direct'?'Private message…':tab==='questions'?'Ask both sections…':'Message both sections…';
  editor.setAttribute('aria-label',editor.placeholder);
  hint.hidden=true;
  if(locked||privateSend&&!form.hidden&&!noPeer&&off){
   hint.hidden=false;
   if(locked)text(hint,'Focus is on. Close chat and choose Question or Open to chat under Status.','방해 금지 중입니다. 창을 닫고 Status에서 질문 또는 일상 대화 상태를 선택하세요.');
   else if(!target)text(hint,'This person is offline. Private delivery needs both people online.','상대방이 오프라인입니다. 개별 대화는 두 사람이 접속 중일 때 이용할 수 있습니다.');
   else text(hint,'This person has Focus on. Private delivery is paused.','상대방이 방해 금지 중이라 개별 메시지를 보낼 수 없습니다.');
  }
 }
 function privateLine(m){
  const mine=author(m),q=list.find(item=>item.id===m.question);
  const item=node('article','talk-message'),title=columns(node('strong','',mine?'You':m.nick,mine?'나':''));
  item.dataset.mine=String(mine);
  const shared=q&&q.answers.some(a=>a.id===m.answer);
  const label=shared?['Also shared with class','두 분반에도 공개된 답변']:m.question?['Private answer','개별 답변']:['Private','개별 대화'];
  title.append(small(...label));item.append(title);
  if(!thread&&m.prompt)item.append(node('blockquote','',m.prompt));
  item.append(node('p','',m.text));
  if(mine&&q&&m.receipt&&!shared&&q.answers.length<answerLimit){
   const share=btn('Share this answer…','이 답변만 수업에 공개하기 전 확인',()=>preview(m));
   share.disabled=muted(me());item.append(share);
  }
  if(thread&&!mine)item.append(btn('Reply 1:1','이 답변자와 개별 대화하기',()=>direct(m.id)));
  return item;
 }
 function remove(q,a){
  return btn('Remove','삭제하기 전 확인',()=>{
   const title=a?['Remove this shared answer?','공개 답변을 삭제할까요?']:['Remove the question and its shared answers?','질문과 공개 답변을 삭제할까요?'];
   review(title,a?.text||q.text,['Delete','모두의 화면에서 삭제'],{type:'removeQuestion',question:q.id,answer:a?.id});
  });
 }
 function controlsFor(item){return item.author===me().id||me().role!=='student'}
 function merit(line,item){
  if(item.award)line.append(node('small','talk-feature','★ Featured · +'+item.award.xp+' XP','우수 글 선정 · '+item.award.xp+' XP 지급'));
 }
 function questionCard(q){
  const card=node('article','talk-question'),mine=q.author===me().id;
  const top=columns(node('strong','',q.nick),small(time(q.at),'게시 시각'));
  top.append(small(q.week?'Week '+q.week:'Unfiled',q.week?q.week+'주차':'주차 미분류'));
  merit(top,q);
  if(controlsFor(q))top.append(remove(q));
  card.append(top,node('p','',q.text));
  const replies=directs().filter(m=>m.question===q.id&&!q.answers.some(a=>a.id===m.answer));
  if(!thread){
   const details=q.answers.length+' shared · '+replies.length+' private';
   const button=btn(...(mine?['View replies','답변 보기']:['Answer','개별 답변 작성 또는 공개 답변 보기']),()=>answer(q),'solid');
   card.append(columns(small(details,'공개 답변 '+q.answers.length+'개 · 내 개별 답변 '+replies.length+'개'),button));
   return card;
  }
  for(const a of q.answers){
   const entry=node('section','talk-public'),by=columns(node('strong','',a.nick),small('Shared with class','두 분반에 공개한 답변'));
   merit(by,a);
   if(controlsFor(a))by.append(remove(q,a));
   entry.append(by,node('p','',a.text));card.append(entry);
  }
  for(const m of replies)card.append(privateLine(m));
  if(mine&&!q.answers.length&&!replies.length)card.append(small('Waiting for replies.','아직 답변이 없습니다.'));
  if(q.answers.length>=answerLimit)card.append(small('Shared answers are full.','공개 답변 수가 한도에 도달했습니다.'));
  return card;
 }
 function messages(first=false){
  const {log}=view,scroll=log.scrollTop;
  const bottom=first||log.scrollHeight-scroll-log.clientHeight<60;
  const items=[];
  if(tab==='questions'){
   const all=thread?(prompt()?[prompt()]:[]):[...list].reverse().filter(q=>!filter||q.author===filter);
   for(const q of all)items.push(questionCard(q));
   if(!items.length)items.push(node('p','talk-empty',thread?'Check Library Q&A for older questions.':filter?'No questions from this person yet.':'No questions yet. Ask the first one below.',
    thread?'이전 질문은 도서관에서 찾아보세요.':filter?'이 사람이 올린 질문은 아직 없습니다.':'질문이 없습니다. 아래에서 첫 질문을 남겨 보세요.'));
  }else if(tab==='direct'){
   for(const message of history())items.push(privateLine(message));
   if(!items.length)items.push(node('p','talk-empty',peer?'Start a private conversation.':'Select a classmate above to start a private conversation.',peer?'개별 대화를 시작하세요.':'위에서 대화 상대를 선택하세요.'));
  }else{
   for(const message of state.chat){
    if(message.type!=='chat')continue;
    const item=node('article','talk-message'),top=columns(node('strong','',message.nick));
    item.dataset.mine=String(author(message));
    if(!author(message))top.append(btn('Reply 1:1','이 사람과 개별 대화하기',()=>direct(message.id)));
    item.append(top,node('p','',message.text));items.push(item);
   }
   if(!items.length)items.push(node('p','talk-empty','No class messages yet.','아직 공개 대화가 없습니다.'));
  }
  log.replaceChildren(...items);
  log.scrollTop=tab==='questions'&&!thread?(first?0:scroll):bottom?log.scrollHeight:scroll;
 }
 function preview(m){
  const q=list.find(item=>item.id===(m?.question||thread));
  if(!q||q.answers.length>=answerLimit||muted(me()))return;
  const value=m?m.text:clean(view.editor.value);
  if(!value)return;
  const packet={type:m?'publishAnswer':'answer',question:q.id,text:value,audience:'class'};
  if(m){packet.answer=m.answer;packet.receipt=m.receipt}
  review(['Share only this answer with both sections and staff?','이 답변 한 건만 두 분반과 교직원에게 공개할까요?'],value,['Share with class','두 분반에 답변 공개'],packet,q.text);
 }
 function review(title,value,action,packet,question){
  const box=view.review;confirm=packet;
  const yes=btn(...action,()=>{if(confirm===packet&&!pending)post(packet)},'solid');
  const cancel=btn('Cancel','취소',()=>{confirm=null;mode();view.editor.focus?.()});
  box.replaceChildren(node('strong','',...title));
  if(question)box.append(node('blockquote','',question));
  box.append(node('p','',value));
  if(question)box.append(small('Only this answer will join the question in the library for the semester.','이 답변만 질문과 함께 학기 내내 도서관에 공개됩니다.'));
  box.append(columns(cancel,yes));mode();cancel.focus?.();
 }
 function submitMessage(){
  const value=clean(view.editor.value);
  if(!value||pending||confirm)return;
  const packet=thread?{type:'answer',question:thread,audience:'private'}:tab==='direct'?{type:'direct',to:peer}:{type:tab==='class'?'chat':'ask'};
  if(packet.type==='ask')packet.week=Number(view.week.value);
  post({...packet,text:value});
 }
 function post(packet){
  if(!send(packet))return;
  const key=['removeQuestion','publishAnswer'].includes(packet.type)?null:view.draftKey;
  const previous=packet.type==='ask'?list.at(-1)?.id:list.find(q=>q.id===packet.question)?.answers.at(-1)?.id;
  const request=pending={key,packet,draft:drafts.get(key),previous};
  mode();
  setTimeout(()=>{if(pending===request)finish(false)},5000);
 }
 function finish(ok){
  if(!pending)return;
  const {key,draft,packet}=pending;pending=null;
  if(ok&&key&&drafts.get(key)===draft)drafts.delete(key);
  if(ok&&packet.type==='ask')draftWeek=undefined;
  if(!page('chat'))return;
  if(confirm===packet&&ok)confirm=null;
  if(view.draftKey===key)view.editor.value=drafts.get(key)||'';
  if(ok&&tab==='questions'&&thread&&packet.type==='removeQuestion'&&!packet.answer&&!prompt())return ask(filter);
  if(ok&&packet.type==='ask'&&tab==='questions'&&filter)return ask();
  if(ok&&packet.audience==='class')toast('Answer shared with class.','답변을 공개했습니다.');
  mode();
 }
 function questions(rows){
  list=rows||[];
  const packet=pending?.packet;
  if(packet){
   const q=list.find(item=>item.id===packet.question);
   const entry=packet.type==='ask'?list.at(-1):q?.answers.at(-1);
   if(packet.type==='removeQuestion'&&(!q||packet.answer&&!q.answers.some(a=>a.id===packet.answer)))finish(true);
   else if((packet.type==='ask'||packet.audience==='class')&&entry&&entry.id!==pending.previous&&entry.author===me()?.id&&entry.text===packet.text)finish(true);
  }
  if(page('chat')&&view){header();messages();mode()}
 }
 function refresh(type){
  const active=page('chat')&&view;
  if(type==='error')return finish(false);
  if(type==='player'){
   if(active){header();mode()}
   return;
  }
  if(type!=='chat')return;
  const m=state.chat.at(-1);if(!m)return;
  const packet=pending?.packet;
  if(author(m)&&packet?.text===m.text&&(
   m.type==='chat'&&packet.type==='chat'||m.type==='direct'&&(
    m.question?packet.type==='answer'&&packet.audience==='private'&&packet.question===m.question:packet.type==='direct'&&m.to===packet.to)))finish(true);
  const directMessage=m.type==='direct';
  const visible=active&&(directMessage?tab==='direct'&&peer===correspondent(m)||tab==='questions'&&m.question&&m.question===thread:tab==='class');
  if(directMessage&&!author(m)&&m.to===me()?.id&&!visible){
   unread.set(m.id,(unread.get(m.id)||0)+1);badge();
   if(active)header();
   if(!active&&!page('study')&&!muted(me()))toast('New private message · Chat → 1:1','새 개별 메시지가 있습니다.');
  }
  if(visible)messages(author(m));
  else if(active&&tab==='questions'&&m.question)messages();
 }
 function reset(){
  drafts.clear();unread.clear();list=[];draftWeek=undefined;
  view=tab=peer=thread=filter=pending=confirm=null;badge();
 }
 return {chat,ask,direct,questions,refresh,reset};
}
