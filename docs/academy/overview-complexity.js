import {network} from './lessons-paper.js';

// The same undirected graph is used for both questions. Each stage is enough
// to reconstruct the complete picture on a student's device.
const names='ABCDE',edges=['AB','AC','BC','BE','CD','DE'];
const points=[[46,99],[165,35],[165,163],[315,163],[434,99]];
const candidates=['ABE','ABCBE','ACDBE','ABCDE'];
const sections=[
 ['Reachability','도달 가능성'],
 ['Check a path','경로 검증'],
 ['P vs NP','P와 NP의 관계']
];
const copy=[
 [
  ['Can A reach E?','A에서 E에 갈 수 있을까요?'],
  ['P is the class of yes-or-no problems a deterministic algorithm can decide in polynomial time in the input length.',
   'P는 입력 길이에 대해 다항 시간 안에 결정론적 알고리즘으로 판정할 수 있는 결정 문제들의 집합입니다.'],
  ['Reachability is in P. Breadth-first search (BFS) explores one layer at a time. With adjacency lists, it takes O(V + E) time.',
   'Reachability는 P에 속합니다. Breadth-first search(BFS)는 한 층씩 탐색합니다. Adjacency list를 쓰면 O(V + E) 시간이 걸립니다.']
 ],
 [
  ['Can we visit every vertex once?','모든 정점을 한 번씩 방문할 수 있을까요?'],
  ['Try a route from A to E. It certifies a Hamiltonian path if every vertex appears exactly once and every step follows an edge.',
   'A에서 E까지 후보 경로를 확인해 보세요. 모든 정점이 정확히 한 번 나오고 매번 edge를 따라 이동하면 Hamiltonian path가 있음을 증명합니다.'],
  ['This decision problem is in NP. A polynomial-time verifier accepts some polynomial-length certificate for each yes instance and none for a no instance.',
   '이 결정 문제는 NP에 속합니다. 다항 시간 verifier가 각 yes 입력에서 다항 길이의 certificate를 하나 이상 받아들이고, no 입력에서는 어떤 certificate도 받아들이지 않습니다.']
 ],
 [
  ['Does P equal NP?','P와 NP는 같을까요?'],
  ['P ⊆ NP. For a problem in P, a verifier can ignore the certificate and run the polynomial-time decision algorithm.',
   'P ⊆ NP입니다. P에 속한 문제는 verifier가 certificate를 무시하고 다항 시간 결정 알고리즘을 직접 실행할 수 있습니다.'],
  ['The reverse inclusion is open. If we can check yes answers efficiently, can we always decide the problem efficiently?',
   '반대 방향의 포함 관계는 미해결입니다. Yes라는 답을 효율적으로 검증할 수 있으면 항상 문제 자체도 효율적으로 판정할 수 있을까요?']
 ]
];
const edge=(a,b)=>a<b?a+b:b+a;
function check(route){
 const seen=new Set(),used=[];
 if(!route.startsWith('A')||!route.endsWith('E'))return {seen,used,bad:'AE',message:[
  'The path must start at A and end at E.','A에서 출발해 E에서 끝나는 경로여야 합니다.']};
 for(const v of route){
  if(seen.has(v))return {used,seen,bad:v,message:[
   v+' is repeated. A valid edge can still lead to an invalid visit.',
   v+'를 두 번 방문했습니다. Edge가 있어도 중복 방문은 허용되지 않습니다.']};
  const previous=route[seen.size-1];
  if(previous){
   const link=edge(previous,v);
   if(!edges.includes(link))return {used,seen,bad:link,message:[
    previous+' and '+v+' have no connecting edge. Every consecutive pair must be adjacent.',
    previous+'와 '+v+'를 잇는 edge가 없습니다. 연속한 두 정점은 서로 이웃해야 합니다.']};
   used.push(link);
  }
  seen.add(v);
 }
 return seen.size===names.length?{used,seen,ok:true,message:[
  'Every vertex appears once and each edge exists. This certificate proves a yes answer.',
  '모든 정점이 한 번씩 나오고 각 edge가 존재합니다. 이 certificate는 yes라는 답을 증명합니다.']}:
  {used,seen,bad:'CD',message:[
   'The shortcut misses C and D. Rejecting one route leaves the question open.',
   '이 지름길은 C와 D를 빠뜨립니다. 경로 하나가 탈락해도 다른 해가 있을 수 있습니다.']};
}
function breadth(layer){
 const seen=new Set('A'),used=[];
 let frontier=['A'];
 for(let i=0;i<layer;i++){
  const next=[];
  for(const u of frontier)for(const link of edges){
   if(!link.includes(u))continue;
   const v=link.replace(u,'');
   if(!seen.has(v)){seen.add(v);next.push(v);used.push(link)}
  }
  frontier=next;
 }
 const message=[
  ['Start at A. Which neighbors will enter the first layer?','A에서 시작합니다. 첫 번째 층에는 어떤 이웃이 들어갈까요?'],
  ['B and C are one edge away. Which vertices remain unseen?','B와 C는 한 edge 거리에 있습니다. 아직 방문하지 않은 정점은 무엇일까요?'],
  ['D and E join the second layer. A → B → E answers the question in two hops.',
   'D와 E가 두 번째 층에 들어옵니다. A → B → E로 두 번 이동하면 도착합니다.']
 ][layer];
 return {seen,used,frontier,message};
}

export function complexityDemo({node,control,following=false,stage=0,onStage}){
 const root=node('section','overview-demo complexity-demo');
 const jump=n=>{if(onStage)onStage(n);else draw(n)};
 function draw(index){
  const n=Number.isInteger(index)&&index>=0&&index<=7?index:0;
  const part=n<3?0:n<7?1:2;
  const story=node('div','cp-story'),figure=node('div','demo-figure cp-figure');
  const tabs=node('div','cp-tabs');
  if(following)tabs.append(node('span','alc-kicker',...sections[part]));
  else sections.forEach((label,i)=>{
   const b=control(...label,()=>jump([0,3,7][i]));
   b.setAttribute('aria-pressed',String(i===part));tabs.append(b);
  });
  const [title,primary,detail]=copy[part];
  story.append(tabs,node('h3','demo-heading',...title),node('p','demo-copy',...primary),node('p','demo-copy',...detail));
  if(part===2)story.append(node('small','cp-next',
   'Unit 22 explores NP-completeness. A polynomial-time algorithm for any NP-complete problem would prove P = NP.',
   '22단원에서는 NP-completeness를 배웁니다. NP-complete 문제 하나라도 다항 시간에 판정하면 P = NP가 증명됩니다.'));
  const route=part===0?'':candidates[Math.min(n-3,3)];
  const {seen,used,frontier,bad,ok,message}=part===0?breadth(n):check(route);
  const map=node('div','cp-map');
  map.innerHTML=network(points.map(([x,y],i)=>{
   const v=names[i],mark=bad?.includes(v)?'r':frontier?.includes(v)?'k':seen.has(v)?'d':'';
   return [x,y,v,mark,26];
  }),edges.map(e=>[names.indexOf(e[0]),names.indexOf(e[1]),used.includes(e)?'d':'']),false,201);
  const caption=part===0?['BFS layer '+n,'BFS의 '+n+'번째 층']:
   [ok?'Accepted':'Rejected',ok?'검증 통과':'검증 실패'];
  const labels=node('div','cp-labels');
  labels.append(node('strong',bad?'cp-reject':'cp-ok',...caption));
  const trail=part===0?frontier.join(' · '):[...route].join(' → ');
  labels.append(node('span','cp-trail',trail,(part===0?'현재 층의 정점 ':'검증할 경로 ')+trail));
  const feedback=node('p','cp-feedback',...message);feedback.setAttribute('role','status');
  figure.append(labels,map,feedback);
  if(!following){
   const actions=node('div','demo-actions cp-actions');
   if(part===1)candidates.forEach((path,i)=>{
    const b=control(path,[...path].join(' → ')+' 경로 검증',()=>jump(i+3));
    b.setAttribute('aria-pressed',String(i+3===n));actions.append(b);
   });
   if(part===0){
    if(n)actions.append(control('Restart','출발점으로 돌아가기',()=>jump(0)));
    actions.append(n===2?control('Check a path →','다음 질문으로',()=>jump(3),'alc-main'):
     control('Expand one layer →','한 층 더 탐색하기',()=>jump(n+1),'alc-main'));
   }
   if(part===2)actions.append(control('Try another path','다른 후보 경로 검증하기',()=>jump(3)));
   figure.append(actions);
  }
  root.replaceChildren(story,figure);
 }
 draw(stage);
 return root;
}
