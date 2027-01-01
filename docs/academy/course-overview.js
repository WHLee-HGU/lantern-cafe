import {outline} from './overview-outline.js';
import {complexityDemo} from './overview-complexity.js';
import {leanDemo} from './overview-lean.js';
import {quantumDemo} from './overview-quantum.js';

// Live teaching sends a single topic number. Keep the regular concept indexes
// intact and use stable, disjoint ranges for the overview and its experiments.
const pages=[
 {key:'map',id:32,size:1},
 ...outline.map((item,i)=>item.key==='complexity'
  ?{...item,id:52,size:8,demo:complexityDemo}
  :{...item,id:34+i*2,size:2}),
 {key:'lean',id:64,size:3,demo:leanDemo,title:['Lean 4','Lean 4로 보는 귀납 증명']},
 {key:'quantum',id:72,size:20,demo:quantumDemo,title:['Quantum algorithms','양자 알고리즘']}
];
const indexOf=topic=>Number.isInteger(topic)?pages.findIndex(p=>topic>=p.id&&topic<p.id+p.size):-1;
export const isOverviewTopic=topic=>indexOf(topic)>=0;
export const overviewTopic=key=>key==='deutsch'?overviewTopic('quantum')+11:pages.find(p=>p.key===key)?.id;
const number=i=>String(i).padStart(2,'0');
const range=units=>units.length===1?number(units[0]):number(units[0])+'–'+number(units.at(-1));

export function courseOverview({node,control,following,select,unit,catalog,canOpen,openUnit}){
 const pane=node('section','guide-reading'),bar=node('div','concept-bar'),article=node('article','overview-page');
 const footer=node('div','concept-footer'),count=node('span','concept-count');
 const isMap=()=>current===0;
 const go=i=>{if(pages[i])select(pages[i].id)};
 const prev=control('← Previous','이전 주제',()=>go(current-1));
 const next=control('Next →','다음 주제',()=>go((current+1)%pages.length),'alc-main');
 const home=control('All topics','전체 학습 지도',()=>go(0));
 const back=control('← Back to lab','실습하던 단계로 돌아가기',()=>select(-1));
 let current=-1;
 pane.dataset.overview='yes';article.tabIndex=-1;
 article.setAttribute('aria-live','polite');
 if(!following)bar.append(back);
 bar.append(node('span','concept-unit','Course overview  ·  23 units','과목 개요 · 23개 단원'));
 if(!following){
  bar.append(home);
  footer.append(prev,count,next);
 }else footer.append(node('span','alc-kicker','Following the instructor','교수자 시연을 따라가는 중입니다.'),count);
 pane.append(bar,article,footer);
 function map(){
  const header=node('div','overview-intro'),grid=node('div','overview-grid');
  const title=node('div');
  title.append(node('span','alc-kicker','What we will learn','이번 학기에 배울 내용'),
   node('h3','','Why does it work? Can we do better?','왜 동작할까요? 더 나은 방법이 있을까요?'));
  header.append(title);
  const extras=node('div','overview-extras');
  extras.append(node('span','','Optional','선택 체험 · 진도에 반영되지 않습니다.'));
  for(const p of pages.filter(p=>p.demo&&!p.units)){
   extras.append(following?node('strong','',...p.title):control(...p.title,()=>select(p.id)));
  }
  header.append(extras);
  for(const p of pages.filter(p=>p.units)){
   const card=following?node('div','overview-card'):control('',p.title[1]+' · '+p.summary[1],()=>select(p.id),'overview-card');
   card.dataset.key=p.key;
   const band=range(p.units);
   card.append(node('span','overview-band','Unit'+(p.units.length>1?'s ':' ')+band,band+'단원'),
    node('strong','',...p.title),node('span','overview-summary',...p.summary));
   grid.append(card);
  }
  article.append(header,grid);
 }
 function detail(p,stage){
  const section=node('div','overview-detail'),text=node('div','overview-text'),example=node('div','overview-example');
  text.append(node('h3','',...p.title),node('p','overview-lead',...p.lead));
  for(const [en,ko,desc,dko] of p.lines){
   const line=node('p');
   line.append(node('strong','',en,ko),node('span','',desc,dko));
   text.append(line);
  }
  const art=node('div','alc-art');art.innerHTML=p.art;
  example.append(art,node('p','overview-ask',...p.ask));
  if(!following){
   const toggle=control(...(stage?['Hide reasoning','해설 접기']:['Show reasoning','생각해 본 뒤 해설 펼치기']),()=>select(p.id+(stage?0:1)));
   toggle.setAttribute('aria-expanded',String(!!stage));example.append(toggle);
  }
  if(stage)example.append(node('p','overview-why',...p.why));
  section.append(text,example);article.append(section);
 }
 function related(p){
  if(!p.units||following||!openUnit||!catalog)return;
  const row=node('div','overview-related');
  row.append(node('span','alc-kicker','Open lab','관련 실습 열기'));
  for(const i of p.units){
   const available=canOpen(i),item=catalog[i];
   const button=control(number(i)+' · '+item.title+(available?'':' (locked)'),
    item.ko+(available?' 실습':' · 수업 후 공개 예정'),()=>{if(canOpen(i))i===unit?select(-1):openUnit(i)});
   button.disabled=!available;row.append(button);
  }
  if(p.key==='design')row.append(control('Optional · Lean 4','선택 체험 · Merge와 귀납 증명',()=>select(overviewTopic('lean'))));
  if(p.key==='limits')row.append(control('Optional · Quantum algorithms','선택 체험 · 양자 알고리즘',()=>select(overviewTopic('quantum'))));
  article.append(row);
 }
 function show(topic){
  const index=indexOf(topic),p=pages[index],stage=topic-p.id;
  const same=current===index,scroll=same?article.scrollTop:0;
  const active=same&&article.contains?.(document.activeElement)?document.activeElement.textContent:null;
  current=index;
  article.dataset.key=p.key;article.replaceChildren();
  if(isMap())map();
  else if(p.demo)article.append(p.demo({node,control,following,stage,onStage:n=>{
   if(Number.isInteger(n)&&n>=0&&n<p.size)select(p.id+n);
  }}));
  else detail(p,stage);
  related(p);
  home.hidden=isMap();prev.hidden=isMap();
  next.textContent=isMap()?'Start tour →':index===outline.length?'Optional →':index===pages.length-1?'Finish tour':'Next →';
  next.dataset.ko=isMap()?'첫 주제부터 둘러보기':index===outline.length?'선택 체험으로 이동':index===pages.length-1?'전체 학습 지도':'다음 주제';
  count.textContent=isMap()?'9 topics':p.units?index+' / '+outline.length:'Optional '+(index-outline.length)+' / 2';
  count.dataset.ko=isMap()?'9개 주제':p.units?'주제 '+index+' / '+outline.length:'선택 체험 '+(index-outline.length)+' / 2';
  article.scrollTop=scroll;
  if(!following){
   const target=active&&[...article.querySelectorAll('button')].find(b=>b.textContent===active);
   (target||article).focus?.({preventScroll:true});
  }
 }
 function key(e){
  if(e.key==='Escape')isMap()?select(-1):go(0);
  else if(e.key==='Home')go(0);
  else if(e.key==='End')go(pages.length-1);
  else if(e.key==='ArrowLeft'||e.key==='PageUp')go(current-1);
  else if(e.key==='ArrowRight'||e.key==='PageDown')go(current+1);
  else return;
  e.preventDefault();e.stopPropagation();
 }
 return {pane,show,key};
}
