// Original teaching notes and diagrams with traces following the class examples.
// Only fixed course data is used as HTML below.
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const tip=(text,ko,tag='span',cls='')=>'<'+tag+' class="'+cls+'" data-ko="'+esc(ko)+'">'+esc(text)+'</'+tag+'>';
const label=(en,ko)=>tip(en,ko,'span','alc-caption');
const formula=text=>'<div class="alc-formula">'+esc(text)+'</div>';
const cls={d:'alc-done',k:'alc-key',m:'alc-mute',r:'alc-red'};
const lane=(en,ko,items,roles='')=>'<div class="alc-block">'+label(en,ko)+'<div class="alc-lane'+(items.length>=7?' alc-dense':'')+'">'+items.map((v,i)=>'<div class="alc-cell '+(cls[roles[i]]||'')+'">'+(Array.isArray(v)?tip(...v):esc(v))+'</div>').join('')+'</div></div>';
function table(headers,rows,roles=[]){
 const body=[headers,...rows].map((row,y)=>row.map((v,x)=>'<span class="'+(cls[roles[y-1]?.[x-1]]||(!x||!y?'alc-mute':''))+'">'+esc(v)+'</span>').join('')).join('');
 return '<div class="alc-table" style="grid-template-columns:repeat('+headers.length+',minmax(0,1fr))">'+body+'</div>';
}
const bars=(en,ko,values,total)=>'<div class="alc-block">'+label(en,ko)+values.map(([text,v,left=0])=>'<div class="alc-bar"><span style="width:'+v*75/total+'%;margin-left:'+left*75/total+'%"></span>'+esc(text)+'</div>').join('')+'</div>';
/** A tiny vector diagram in logical coordinates. Node labels, mark, radius, optional annotation.
 * Edges are [from, to, mark, optional weight]. Marks: d = visited, k = active, r = red.
 */
function network(nodes,edges,dir=false,height=214){
 const lines=edges.map(([i,j,mark,w])=>{
  const [x,y]=nodes[i],[a,b,,,radius=24]=nodes[j],dx=a-x,dy=b-y,h=Math.hypot(dx,dy);
  const u=dx/h,v=dy/h;
  const xe=a-(radius+3)*u,ye=b-(radius+3)*v;
  const color=({d:'#28685d',k:'#ae5e2a',r:'#ac4641'})[mark]||'#a0afa1';
  const end=dir?'<path d="M0 0L-11 -6L-11 6Z" fill="'+color+'" transform="translate('+xe+' '+ye+') rotate('+Math.atan2(dy,dx)*180/Math.PI+')"/>':'';
  const caption=w==null?'':'<g transform="translate('+((a+x)/2)+' '+((b+y)/2)+')"><circle r="13" fill="#fff8df"/><text y="1" fill="#653819">'+esc(w)+'</text></g>';
  return '<path d="M'+x+' '+y+' L'+xe+' '+ye+'" stroke="'+color+'" stroke-width="'+(mark?4:2.6)+'" fill="none"/>'+end+caption;
 }).join('');
 const points=nodes.map(([x,y,t,mark,r=24,sub])=>{
  const [fill,stroke,ink]=({d:['#275f56','#1f4840','#ffffef'],k:['#f4c57b','#ae672d','#432614'],r:['#9f4543','#903a3a','#fff'],m:['#dae3d4','#83a294','#213e38']})[mark]||['#fffcf3','#8a9d8a','#214141'];
  const ko=({Shirt:'셔츠',Socks:'양말',Shoes:'신발',Coat:'외투'})[t];
  return '<g '+(ko?'data-ko="'+ko+'" ':'')+'transform="translate('+x+' '+y+')"><g class="'+(mark==='k'?'alc-active-node':'')+'"><circle cy="3" r="'+r+'" fill="#d0cfb9"/><circle r="'+r+'" stroke-width="2" stroke="'+stroke+'" fill="'+fill+'"/><text y="1" fill="'+ink+'">'+esc(t)+'</text>'+(sub==null?'':'<text y="'+(r+17)+'" fill="#273f35">'+esc(sub)+'</text>')+'</g></g>';
 }).join('');
 const legend=nodes.map(([,,v])=>v).join(', ')+' · '+edges.map(([i,j,,w])=>nodes[i][2]+(dir?' → ':' – ')+nodes[j][2]+(w==null?'':' ('+w+')')).join(', ');
 return '<svg viewBox="0 0 480 '+height+'" role="img" aria-label="'+esc(legend)+'">'+lines+points+'</svg>';
}
const s=(head,hko,body,bko,art)=>({head,hko,body,bko,art});
const q=(head,hko,art,choices,correct,body,bko)=>({head,hko,art,choices,correct,body,bko});
const order=(head,hko,art,items,rule,body,bko)=>({head,hko,art,items,rule,body,bko});
function matches(rule,ids){
 if(typeof rule==='function')return rule(ids);
 return rule.length===ids.length&&rule.every((n,i)=>ids[i]===n);
}
const units=[];
function unit(title,ko,site,steps,mission,makeup){ units.push({title,ko,site,steps,mission,makeup}) }
export {units};
export function stepCount(unit){ return units[unit]?.steps.length||0 }

function activity(box,item,onResult,art){
 const actions=document.createElement('div'),feedback=document.createElement('div');
 actions.className='alc-choices';feedback.className='alc-feedback';feedback.setAttribute('role','status');
 box.append(actions,feedback);
 let finished=false;
 function report(ok){
  if(finished)return;
  finished=ok;
  feedback.className='alc-feedback '+(ok?'alc-win':'alc-miss');
  feedback.innerHTML=(ok?tip('Well reasoned','잘 풀었어요','strong'):tip('Try again','다시 시도해 보세요','strong'))+tip(item.body,item.bko);
  if(ok)for(const button of actions.querySelectorAll('button'))button.disabled=true;
  onResult(ok);
 }
 if(item.items){
  const picked=[];
  const sequence=document.createElement('div'),tiles=document.createElement('div'),controls=document.createElement('div');
  sequence.className='alc-order';sequence.setAttribute('aria-live','polite');
  tiles.className='alc-pick';controls.className='alc-actions';
  controls.innerHTML=tip('Undo','한 단계 취소','button')+tip('Check order','순서 확인','button','alc-main');
  actions.append(sequence,tiles,controls);
  function sync(){
   if(item.preview)art.innerHTML=item.preview(picked);
   feedback.replaceChildren();
   sequence.replaceChildren();
   if(!picked.length)sequence.innerHTML=tip('Select in order','순서대로 고르세요');
   picked.forEach((n,i)=>{
    if(i)sequence.append(' → ');
    const value=item.items[n];
    if(Array.isArray(value)){const e=document.createElement('span');e.textContent=value[0];e.dataset.ko=value[1];sequence.append(e)}
    else sequence.append(String(value));
   });
   [...tiles.children].forEach((b,i)=>b.disabled=picked.includes(i));
   controls.children[0].disabled=!picked.length;
   controls.children[1].disabled=picked.length!==item.items.length;
  }
  item.items.forEach((text,i)=>{
   const b=document.createElement('button'); b.type='button';
   if(Array.isArray(text)){b.textContent=text[0];b.dataset.ko=text[1]}else b.textContent=text;
   b.onclick=()=>{if(!finished&&!picked.includes(i)){picked.push(i);sync()}};
   tiles.append(b);
  });
  controls.children[0].onclick=()=>{if(!finished){picked.pop();sync()}};
  controls.children[1].onclick=()=>{if(picked.length===item.items.length)report(matches(item.rule,picked))};
  sync();
 }else{
  item.choices.forEach((text,i)=>{
   const button=document.createElement('button');
   button.type='button';
   button.innerHTML='<i>'+String.fromCharCode(65+i)+'</i>'+(Array.isArray(text)?tip(...text):esc(text));
   button.onclick=()=>{
    if(finished)return;
    const ok=i===item.correct;
    button.disabled=true;button.className=ok?'alc-win':'alc-miss';
    report(ok);
   };
   actions.append(button);
  });
 }
}
export function renderLesson(container,{unit,step=0,mode='lecture',onStep=()=>{},onResult=()=>{}}){
 const u=units[unit];if(!u)throw new RangeError('Unknown lesson');
 const len=u.steps.length, n=Math.min(len-1,Math.max(0,Math.floor(Number(step)||0)));
 const lecture=mode==='lecture',item=lecture?u.steps[n]:mode==='makeup'?u.makeup:u.mission;
 const eyebrow=lecture?['Field notes','강의 노트']:mode==='makeup'?['Second attempt','보충 미션']:['Field mission','현장 미션'];
 const outer=document.createElement('div');outer.className='alc';
 outer.innerHTML='<div class="alc-wrap"><div class="alc-head"><div class="alc-stamp">'+String(unit).padStart(2,'0')+'</div>'+
  tip(u.title,u.ko,'h2')+(lecture?'<div class="alc-count">'+(n+1)+' / '+len+'</div>':'')+'</div>'+
  '<div class="alc-body"><div class="alc-art">'+item.art+'</div><div class="alc-right">'+
  tip(...eyebrow,'div','alc-kicker')+tip(item.head,item.hko,'h3')+(lecture?tip(item.body,item.bko,'p'):'')+'</div></div></div>';
 if(lecture){
  const nav=document.createElement('div');nav.className='alc-nav';
  const track=u.steps.map((v,i)=>'<button type="button" class="'+(n>i?'alc-walk':'')+'" aria-label="'+esc(v.head)+'" data-ko="'+esc(v.hko)+'" '+(i===n?'aria-current="step"':'')+'></button>').join('');
  nav.innerHTML=tip('← Back','이전 단계','button')+'<div class="alc-track">'+track+'</div>'+tip('Next →','다음 단계','button','alc-main');
  const [back,timeline,next]=nav.children;
  back.disabled=!n;next.disabled=n===len-1;
  back.onclick=()=>onStep(n-1);next.onclick=()=>onStep(n+1);
  [...timeline.children].forEach((b,i)=>b.onclick=()=>onStep(i));
  outer.firstChild.append(nav);
 }else activity(outer.querySelector('.alc-right'),item,onResult,outer.querySelector('.alc-art'));
 for(const b of outer.querySelectorAll('button'))b.type='button';
 container.replaceChildren(outer);container.scrollTop=0;
}


// 00–03 • sorting by hand and measuring the work
const sample=[27,4,21,38,1,12];
const shelf=()=>lane('Shelf labels','책 번호',sample);
unit('Course introduction','Course introduction · 수업 안내','academy',[
 s('Can we do better?','더 좋은 방법이 있을까요?',
 'Six books need to be shelved in ascending order. Before writing any code, describe the input and how you will recognize a correct result.',
 '책 여섯 권을 오름차순으로 정리합니다. 코드를 쓰기 전에 입력과 올바른 출력의 조건을 말해 보세요.',shelf()),
 s('A sorted shelf can still be wrong','정렬만으로 충분할까요?',
 'The sequence below is increasing, but a book has disappeared. Sorting must preserve every item and its multiplicity. Can you spot the replacement?',
 '아래는 오름차순이지만 한 권이 바뀌었어요. 정렬은 모든 항목과 각 항목의 개수를 보존해야 합니다. 어떤 책이 바뀌었나요?',
 shelf()+lane('Candidate result','출력 후보',[1,4,12,21,27,39],'dddddk')),
 s('Defend the method','방법의 타당성을 설명하세요',
 'A worked example illustrates a method. A correctness argument explains why it works on every valid input. Then count the work as the shelf grows.',
 '예시는 방법을 보여 줍니다. Correctness 논증은 모든 유효한 입력에서 그 방법이 맞는 이유를 설명합니다. 그다음 책이 늘 때 필요한 연산을 세어 보세요.',
 shelf()+lane('Sorted permutation','정렬된 permutation',[1,4,12,21,27,38],'dddddd'))
],q('Which output keeps every book in ascending order?','어떤 출력이 모든 책을 보존하면서 오름차순인가요?',
 lane('Cart','책 수레',[3,1,3,2]),['1, 2, 3','1, 2, 3, 3','1, 3, 2, 3'],1,
 'Check both order and multiplicity. Two copies of 3 must survive.','순서와 개수를 함께 확인하세요. 3이 두 개 남아야 합니다.'),
 q('Find a counterexample to this sorting rule.','이 정렬 규칙에 대한 counterexample을 찾으세요.',
 label('Rule','규칙')+tip('Swap the first two items if needed, then stop.','필요하면 맨 앞의 두 항목을 바꾸고 멈춥니다.'),
 ['2, 1, 3','1, 2, 3','1, 3, 2'],2,'An inversion after the first two positions survives.','맨 앞 두 항목 이외에 남는 inversion을 찾아보세요.'));
{
 const steps=[s('One book makes a sorted prefix','책 한 권은 이미 정렬된 prefix입니다',
 'Start with 27. Before each pass, the prefix contains exactly the books already processed, in order. This is our loop invariant.',
 '27로 시작합니다. 매 pass 전에 처리한 책들이 prefix에 빠짐없이 순서대로 있습니다. 이것이 loop invariant입니다.',
 lane('Sorted prefix in green','초록색은 정렬된 prefix',sample,'d'))];
 const a=[...sample];
 for(let i=1;i<a.length;i++){
  const key=a[i],before=[...a];let j=i;
  while(j>0&&a[j-1]>key){a[j]=a[j-1];j--}a[j]=key;
  steps.push(s('Insert '+key,key+' 삽입',
   i===j?'The previous key is already smaller. Extend the prefix without moving any books.': 'Shift each larger key one place right, from right to left. Put '+key+' into slot '+(j+1)+'. The prefix is sorted again.',
   i===j?'앞의 값이 더 작습니다. 책을 옮기지 않고 prefix를 늘립니다.':'오른쪽에서 왼쪽으로 더 큰 key를 한 칸씩 오른쪽으로 옮기고 '+key+'을(를) '+(j+1)+'번째 칸에 놓습니다. prefix가 다시 정렬됐어요.',
   lane('Before','삽입 전',before,'d'.repeat(i)+'k')+lane('After','삽입 후',a,'d'.repeat(j)+'k'+'d'.repeat(i-j))+formula('Δ = '+(i-j))));
 }
 steps.push(s('Count the shifts','이동 횟수 세기',
 'The highlighted insertions required nine shifts in total. Reverse order forces one shift per earlier key. Merge sort instead splits the shelf and merges sorted halves in linear work per level.',
 '강조한 삽입 과정에서 총 9번 이동합니다. 역순이면 앞선 모든 key를 옮겨야 합니다. Merge sort는 정렬한 두 절반을 합치며 level마다 선형 작업을 합니다.',
 lane('Shifts in each pass','각 pass의 이동 횟수',[1,1,0,4,3],'ddmkk')+formula('1 + 2 + … + (n − 1) = n(n − 1)/2')+formula('Θ(n²)     ·     Θ(n log n)')));
 unit('Insertion sort','Insertion sort · 삽입 정렬','library',steps,
 order('Reshelve the sorted prefix after inserting 12.','12를 삽입한 뒤 정렬된 prefix를 만드세요.',
 lane('Insert the gold key','금빛 key를 삽입하세요',[4,21,27,38,12],'ddddk'),[27,4,38,12,21],[1,3,4,0,2],
 'The new book goes between 4 and 21. Keep the other books in their previous order.','새 책은 4와 21 사이에 들어갑니다. 나머지 책의 순서를 유지하세요.'),
 q('How many keys shift when 5 is inserted?','5를 삽입할 때 몇 개의 key가 이동할까요?',
 lane('One pass','한 번의 pass',[2,5,8,11,5],'ddddk'),['1','2','3'],1,
 'Shift strictly larger keys only. The earlier 5 stays before the new 5, preserving stability.','더 큰 key만 옮깁니다. 기존 5가 새 5보다 앞에 남으므로 stability가 유지됩니다.'));
}
unit('Growth of functions','Growth of functions · 함수의 성장','garden',[
 s('The garden doubles in size','정원의 크기가 두 배가 되면',
 'One gardener visits each plant once. Another compares every ordered pair, including each plant with itself. Compare their workloads as n doubles.',
 '한 정원사는 식물을 한 번씩 확인합니다. 다른 정원사는 자기 자신을 포함하는 모든 순서쌍을 비교합니다. n이 두 배가 될 때 작업량을 비교하세요.',
 table(['n','n','n²'],[[4,4,16],[8,8,64],[16,16,256]],['dm','dm','dk'])),
 s('Find the crossover','역전 지점 찾기',
 'At n = 4 the quadratic method does less work than 8n. After n = 8 the linear method wins. A small sample can hide the long-term trend.',
 'n = 4에서는 n²이 8n보다 작습니다. n = 8을 지나면 선형 방법이 유리합니다. 작은 예시로는 장기적인 경향을 놓칠 수 있어요.',
 bars('Work at n = 4','n = 4의 작업량',[['8n = 32',32],['n² = 16',16]],32)+bars('Work at n = 16','n = 16의 작업량',[['8n = 128',128],['n² = 256',256]],256)),
 s('Bound both sides','양쪽에서 범위 정하기',
 'Big O gives an eventual upper bound. Big Ω gives a lower bound. For n ≥ 1, the linear term is at most 5n², so both bounds have quadratic growth.',
 'Big O는 충분히 큰 n에서의 상한, Big Ω는 하한입니다. n ≥ 1이면 선형항이 5n² 이하라서 상한과 하한 모두 이차 성장입니다.',
 formula('3n² ≤ 3n² + 5n ≤ 8n²')+formula('3n² + 5n ∈ Θ(n²)'))
],order('Order the growth rates from slowest to fastest.','성장률이 작은 것부터 고르세요.',
 label('Large input sizes','입력이 충분히 클 때')+formula('n → ∞'),['n²','log₂ n','n log₂ n','n'],[1,3,2,0],
 'Doubling n adds one to log₂ n. A logarithm grows more slowly than any positive power of n.','n이 두 배이면 log₂ n은 1 증가합니다. 로그는 n의 모든 양의 거듭제곱보다 느리게 자랍니다.'),
 q('Which bound is tight?','어떤 bound가 tight한가요?',formula('7n + 40 log₂ n + 900'),['Θ(n)','Θ(log n)','Θ(n²)'],0,
 'The linear term eventually dominates both the logarithm and the constant.','충분히 큰 n에서 선형항이 로그항과 상수항을 지배합니다.'));
{
 const tree=depth=>network([[240,28,8,'d'],[127,106,4,'d'],[353,106,4,'d'],[67,183,2,'k'],[187,183,2,'k'],[293,183,2,'k'],[413,183,2,'k']].slice(0,depth),
 [[0,1,'d'],[0,2,'d'],[1,3],[1,4],[2,5],[2,6]].slice(0,depth-1));
 unit('Divide and conquer','Divide and conquer · 분할 정복','mill',[
 s('Split the grain shipment','곡물 더미 나누기','Split eight sacks into equal halves. If merging costs n units, what recurrence describes the work?',
 '여덟 자루를 같은 크기 두 묶음으로 나눕니다. 합치는 비용이 n이면 어떤 recurrence가 될까요?',tree(3)+formula('T(n) = 2T(n/2) + n')),
 s('Add one level at a time','한 level씩 더하기','The sacks get smaller in each subproblem, but the count of subproblems doubles. Every internal level still costs eight units.',
 '각 subproblem의 크기는 반이 되지만 개수는 두 배가 됩니다. 내부 level마다 비용은 여전히 8입니다.',tree(7)+formula('1 × 8 = 2 × 4 = 4 × 2')),
 s('Stop at single sacks','한 자루가 되면 멈추기','With n a power of two and T(1) = 1, there are log₂ n merge levels and n leaves. Adding them gives a tight bound.',
 'n이 2의 거듭제곱이고 T(1) = 1이면 merge level이 log₂ n개, leaf가 n개입니다. 더하면 tight bound를 얻습니다.',
 formula('T(n) = n log₂ n + n')+formula('T(n) ∈ Θ(n log n)'))
 ],q('With 16 sacks, how much merge work occurs two levels below the root?','16자루일 때 root보다 두 level 아래의 전체 merge 비용은 얼마일까요?',
 lane('Subproblem sizes','Subproblem 크기',[4,4,4,4],'dddd'),['4','8','16'],2,
 'Each of four subproblems pays for four sacks. Add the costs across the level.','네 개의 subproblem이 각각 네 자루를 처리합니다. 같은 level의 비용을 더하세요.'),
 q('What changes if each call does only one unit of extra work?','매 호출의 추가 비용이 1이면 전체 시간은 어떻게 바뀔까요?',
 formula('T(n) = 2T(n/2) + 1')+formula('T(1) = 1'),['Θ(log n)','Θ(n)','Θ(n log n)'],1,
 'The full binary recursion tree has n leaves and n − 1 internal nodes.','이 full binary recursion tree는 n개의 leaf와 n − 1개의 내부 노드를 가집니다.'));
}
// 04–06 • dynamic programming
{
 const row=k=>lane('F(0) … F(6)','F(0)부터 F(6)까지',[0,1,1,2,3,5,8].map((n,i)=>i>k?'·':n),'d'.repeat(k)+'k');
 unit('Dynamic programming','Dynamic programming · 동적 계획법','library',[
 s('Spot a repeated call','반복 호출 찾기','The archive receives a request for F(5). Both F(4) and F(3) eventually need F(2). Which answers can be reused?',
 '자료실에 F(5) 요청이 들어왔습니다. F(4)와 F(3) 모두 F(2)가 필요합니다. 어떤 결과를 재사용할 수 있나요?',
 network([[240,28,'F5'],[130,105,'F4'],[350,105,'F3','k'],[73,185,'F3','k'],[185,185,'F2','d'],[295,185,'F2','d'],[410,185,'F1']],[[0,1],[0,2],[1,3],[1,4],[2,5],[2,6]])),
 s('Cache the answer','결과 저장하기','Memoization stores each answer under its input. A later call for the same state returns the cached answer without rebuilding its subtree.',
 'Memoization은 입력별로 답을 저장합니다. 같은 state가 다시 필요하면 subtree를 만들지 않고 저장한 결과를 씁니다.',row(3)+formula('F(3) = F(2) + F(1) = 2')),
 s('Build from the bottom up','작은 문제부터 채우기','Tabulation starts at F(0) and F(1). Each later state uses its two immediate predecessors. We can keep only two previous values if we need the final value alone.',
 'Tabulation은 F(0)과 F(1)부터 시작하고 바로 앞 두 값을 더합니다. 마지막 값만 필요하면 이전 두 값만 보관해도 됩니다.',row(6)+formula('F(6) = 5 + 3 = 8'))
 ],q('How many distinct states appear when memoized F(6) uses both base cases?','두 base case를 모두 쓰는 F(6)의 서로 다른 state는 몇 개일까요?',row(1),['5','6','7'],2,
 'Count each index from 0 through 6 exactly once.','0부터 6까지 각 index를 한 번씩 셉니다.'),
 q('Which pair must remain to compute F(7) next?','이제 F(7)을 계산하려면 어떤 두 값을 남길까요?',row(6),['2, 3','5, 8','3, 5'],1,
 'Preserve the answers to F(5) and F(6).','F(5)와 F(6)의 답을 보관하세요.'));
}
{
 const matrices=lane('Dimensions','행렬의 크기',['A · 10×30','B · 30×5','C · 5×60']);
 const cost=(n)=>table(['i / j','1','2','3'],[[1,0,n?'1,500':'·',n>1?'4,500':'·'],[2,'–',0,n?'9,000':'·'],[3,'–','–',0]],n===2?['ddk',' dd','  d']:n?['dk',' dk','  d']:['k',' k','  k']);
 unit('Matrix-chain multiplication','Matrix-chain multiplication · 행렬 곱의 순서','tower',[
 s('Choose the parentheses','괄호 위치 고르기','The product ABC is fixed. Changing the parentheses changes the work. A p × q matrix times a q × r matrix costs pqr scalar multiplications by the usual method.',
 '곱 ABC는 같아도 괄호에 따라 작업량이 달라집니다. 보통 방법으로 p × q와 q × r 행렬을 곱하면 scalar multiplication이 pqr회 필요합니다.',matrices+cost(0)),
 s('Solve short chains first','짧은 chain부터 해결하기','A single matrix costs zero. Store the costs of AB and BC one diagonal above those zeros.',
 '행렬 한 개의 비용은 0입니다. 그 대각선 바로 위에 AB와 BC의 비용을 저장합니다.',matrices+cost(1)),
 s('Test every final split','마지막 분할 위치 비교하기','For each split, add both subchain costs and the cost of their final multiplication. The cheaper split is after B. Save that split to reconstruct the expression.',
 '각 split마다 두 subchain의 비용과 마지막 곱의 비용을 더합니다. B 뒤에서 나누는 편이 저렴합니다. 식을 복원하려면 이 split을 저장합니다.',
 cost(2)+formula('(AB)C   →   1,500 + 3,000')+formula('A(BC)   →   9,000 + 18,000'))
 ],q('What shape does AB have?','AB의 크기는 무엇인가요?',matrices,['10 × 5','30 × 30','10 × 60'],0,
 'The repeated dimension 30 is consumed. Keep the outer dimensions.','공통 차원 30을 제외하고 바깥 차원을 남깁니다.'),
 q('Which plan uses the fewest scalar multiplications?','scalar multiplication 횟수가 가장 작은 계획은 무엇인가요?',
 lane('New dimensions','새로운 행렬 크기',['A · 8×2','B · 2×9','C · 9×3']),['(AB)C','A(BC)',['Equal cost','같은 비용']],1,
 'Try both splits. The totals are 8×2×9 + 8×9×3 and 2×9×3 + 8×2×3.','두 split을 확인하세요. 각 비용은 8×2×9 + 8×9×3과 2×9×3 + 8×2×3입니다.'));
}
{
 const lcs=(n)=>table(['','∅','C','A','T'],[['∅',0,0,0,0],['C',0,1,1,1],['U',0,1,1,1],['T',0,1,1,2]].map((row,i)=>row.map((v,j)=>i<=n||j<=1?v:'·')),['mmmm',n>0?'mkdd':'',n>1?'mddd':'',n>2?'mddk':'']);
 unit('Longest common subsequence','Longest common subsequence · 최장 공통 부분 수열','stars',[
 s('Align two messages','두 메시지 맞추기','A subsequence can skip letters while keeping their order. Cell (i, j) stores the LCS length of two prefixes. An empty prefix gives zero.',
 'Subsequence는 순서를 유지하며 글자를 건너뛸 수 있습니다. (i, j)에 두 prefix의 LCS 길이를 저장합니다. 빈 prefix의 값은 0입니다.',lcs(0)),
 s('Match the last letters','마지막 글자가 같다면','For C and C, extend the diagonal value by one. The same C remains usable when the other prefix grows to CA or CAT.',
 'C와 C가 같으므로 대각선 값에 1을 더합니다. 다른 prefix가 CA 또는 CAT으로 늘어나도 C가 공통입니다.',lcs(1)),
 s('Skip a mismatch','다른 글자 건너뛰기','U matches no letter in CAT. For a mismatch take the larger of the values above and to the left.',
 'U와 같은 글자가 CAT에 없습니다. 불일치할 때는 위와 왼쪽 값 중 큰 값을 가져옵니다.',lcs(2)),
 s('Recover the letters','글자 복원하기','At T and T, take the diagonal plus one. Trace back through matching letters to recover CT. Filling a table for lengths m and n costs Θ(mn) time.',
 'T와 T에서 대각선에 1을 더합니다. 일치하는 글자를 역추적하면 CT를 얻습니다. 길이 m과 n의 표를 채우는 시간은 Θ(mn)입니다.',lcs(3))
 ],q('Which is a longest common subsequence?','가장 긴 공통 subsequence는 무엇인가요?',formula('GLOW    ·    GOLD'),['GO','LOG','GD'],0,
 'Read left to right in both words. G comes before O in each.','두 단어에서 왼쪽부터 읽어보세요. 두 경우 모두 G가 O보다 앞에 있습니다.'),
 q('Which LCS length belongs in the final cell?','마지막 칸의 LCS 길이는 얼마일까요?',formula('ABBA    ·    ABA'),['1','2','3'],2,
 'You can skip one B in the longer string. The shorter string supplies an upper bound.','긴 문자열에서 B 하나를 건너뛸 수 있습니다. 짧은 문자열의 길이가 상한입니다.'));
}


// 07–09 • choosing what to keep
{
 const times=bars('Show times · 0–9','공연 시간 · 0–9',[['A',3,0],['B',6,1],['C',2,3],['D',4,5]],9);
 unit('Greedy algorithms','Greedy algorithms · 탐욕 알고리즘','market',[
 s('Pay the exact change','정확한 거스름돈 주기','For 74 cents, repeatedly pick the largest coin that fits. This is a local rule. What would justify using it for a different set of coins?',
 '74센트에서 매번 남은 금액 이하의 가장 큰 동전을 고릅니다. 다른 동전 집합에서도 이 규칙이 맞는 이유를 설명할 수 있나요?',
 lane('Available coins','동전 종류',[50,25,10,5,1])+lane('Greedy change','Greedy 결과',[50,10,10,1,1,1,1],'ddddkkk')),
 s('Break the rule','규칙의 반례 찾기','With denominations 1, 3 and 4, the first greedy pick for 6 is 4. Two smaller coins solve it with one fewer coin. Local choices need a proof.',
 '동전 1, 3, 4로 6을 만들 때 greedy는 4를 먼저 고릅니다. 작은 동전 두 개로 한 개를 절약합니다. 지역 선택에는 증명이 필요합니다.',
 lane('Largest first','큰 것부터',[4,1,1],'kdd')+lane('Optimal','최적',[3,3],'dd')),
 s('Catch the most shows','가장 많은 공연 관람하기','At the festival, choose the earliest finishing show. Any optimal schedule can replace its first show with this one and still fit every later show. Repeat on the remaining compatible shows.',
 '축제에서는 가장 일찍 끝나는 공연을 고릅니다. 최적 일정의 첫 공연을 이 공연으로 교체해도 이후의 공연은 여전히 관람할 수 있습니다. 호환되는 남은 공연에 반복합니다.',times+formula('A → C → D'))
 ],q('Pick the largest set of compatible shows. A show may start when another ends.','겹치지 않는 공연을 가장 많이 고르세요. 한 공연이 끝나는 순간 다음 공연을 시작해도 됩니다.',times,
 ['A, B, D','A, C, D','B, D'],1,'Read the finish times. A ends at 3, C at 5, and D at 9.','종료 시각을 확인하세요. A는 3, C는 5, D는 9에 끝납니다.'),
 q('For which amount does largest-first use too many coins?','어떤 금액에서 largest-first가 최적보다 많은 동전을 쓸까요?',lane('Denominations','동전 종류',[1,4,6]),
 ['6','7','8'],2,'Compare 6 + 1 + 1 with 4 + 4.','6 + 1 + 1과 4 + 4를 비교하세요.'));
}
{
 const huff=n=>network([[240,32,12,n>=2?'k':''],[110,112,'A · 7','d',34],[342,112,5,n===1?'k':'d'],[273,211,'B · 3','',33],[421,211,'C · 2','',33]],
 [[2,3,'d',0],[2,4,'d',1],[0,1,'k',0],[0,2,'k',1]].slice(0,2*n),false,250);
 unit('Huffman codes','Huffman codes · 허프만 부호','tower',[
 s('Short codes for frequent bells','자주 울리는 종에 짧은 코드 주기','We need to send three bell signals. A fixed two-bit code takes 24 bits for this message. Can a prefix code use fewer?',
 '세 종류의 종 신호를 전송합니다. 2비트 고정 길이 코드라면 총 24비트입니다. Prefix code로 줄일 수 있을까요?',lane('Frequencies','빈도',['A · 7','B · 3','C · 2'],'mkk')+formula('12 × 2 = 24')),
 s('Merge the lightest pair','가장 가벼운 두 노드 합치기','Choose frequencies 2 and 3. Replace them with a parent of weight 5. The two children will each use one more bit than this parent.',
 '빈도 2와 3을 합쳐 가중치 5의 parent로 대체합니다. 두 child의 코드는 이 parent보다 1비트씩 길어집니다.',
 network([[101,51,'A · 7','',33],[330,51,5,'k'],[256,163,'B · 3','',33],[405,163,'C · 2','',33]],[[1,2,'d',0],[1,3,'d',1]])),
 s('Read paths from the root','root에서 경로 읽기','Merge 5 with 7. Read left as 0 and right as 1. No leaf is an ancestor of another, so no codeword is the prefix of another. This message takes 17 bits.',
 '5와 7을 합칩니다. 왼쪽은 0, 오른쪽은 1입니다. leaf는 다른 leaf의 조상이 될 수 없어 어떤 codeword도 다른 것의 prefix가 아닙니다. 총 17비트입니다.',
 huff(2)+formula('7 × 1 + 3 × 2 + 2 × 2 = 17'))
 ],q('Decode the bell message 01011.','종 메시지 01011을 복호화하세요.',huff(2),['ABC','BAC','ACB'],0,
 'Restart at the root after reaching each leaf. The segments are 0, 10 and 11.','leaf에 도달할 때마다 root로 돌아갑니다. 0, 10, 11로 나눠 보세요.'),
 q('What is the weight of the second merged node?','두 번째로 만들어지는 노드의 가중치는 얼마일까요?',lane('Leaf frequencies','leaf 빈도',[1,2,4,8]),['3','6','7'],2,
 'Put the merged weight 3 back into the queue before picking the next pair.','합친 가중치 3을 queue에 다시 넣고 다음 두 개를 고릅니다.'));
}
{
 const pack=()=>table(['','kg','★'],[['A',2,3],['B',3,4],['C',4,5],['D',5,6]],['dd','dd','mm','mm']);
 unit('Branch and bound','Branch and bound · 분기 한정법','mine',[
 s('Fill the 5 kg pack','5kg 배낭 채우기','The mine offers four whole crystals. Taking A and B earns seven stars and fills the pack. This feasible value is our incumbent, a lower bound on the best value.',
 '광산에 나눌 수 없는 수정 네 개가 있습니다. A와 B를 담으면 5kg에 별 7개입니다. 이 실행 가능한 incumbent는 최적값의 하한입니다.',pack()),
 s('Relax the whole-item rule','통째로 담는 조건 완화하기','Suppose we leave A behind. To bound this branch, allow fractions and take the highest value per kg first. B and half of C give at most 6.5 stars.',
 'A를 두고 가는 branch를 생각해 봅시다. 분할을 허용하고 kg당 가치가 큰 것부터 담으면 B와 C의 절반으로 상한은 별 6.5개입니다.',
 lane('Value per kg without A','A 제외 시 kg당 가치',['B · 1.33…','C · 1.25','D · 1.2'],'dkm')+formula('4 + (2/4) × 5 = 6.5')),
 s('Prune the branch','branch 가지치기','The fractional optimum bounds every whole-item solution on this branch. Since 6.5 cannot beat 7, prune it. With A included, only B fits in the remaining 3 kg.',
 '이 branch의 모든 정수해는 fractional optimum 이하입니다. 6.5로는 7을 이길 수 없으니 중단합니다. A를 포함하면 남은 3kg에 B만 들어갑니다.',
 network([[240,35,'5 kg','',32],[110,141,'+A','d',31,'7'],[370,141,'−A','r',31,'≤ 6.5']],[[0,1,'d'],[0,2,'r']]))
 ],q('Which whole crystals maximize stars at a capacity of 6 kg?','용량이 6kg일 때 어떤 조합의 별이 가장 많을까요?',pack(),
 ['B + C','A + C','D'],1,'Check capacity before comparing value. B and C weigh seven kilograms together.','가치 비교 전에 용량을 체크하세요. B와 C를 합치면 7kg입니다.'),
 q('The incumbent is 11. Which upper bound requires further search if we seek an improvement?','incumbent가 11입니다. 더 좋은 해를 찾을 때 어떤 upper bound의 branch를 계속 탐색해야 할까요?',
 formula('best = 11'),['9','11','13'],2,
 'Only a branch with an upper bound above the incumbent could improve it.','upper bound가 incumbent보다 큰 branch만 더 나은 결과를 줄 수 있습니다.'));
}
// 10–17 • islands, paths and railways
const bridges=[[0,1],[0,4],[1,5],[5,2],[5,6],[2,6],[2,3],[6,3],[6,7]];
const towns='rstuvwxy';
function lake(queue='',done='',distance=[],tree=[],current=''){
 return network([...towns].map((t,i)=>[62+118*(i%4),34+125*Math.floor(i/4),t,t===current?'k':done.includes(t)?'d':queue.includes(t)?'m':'',25,distance[i]??'∞']),
 bridges.map(([a,b],i)=>[a,b,tree.includes(i)?'d':'']));
}
const graph3=(directed=false)=>network([[74,149,'A'],[240,36,'B','k'],[406,149,'C']],[[0,1,'d'],[1,2,'d']],directed,187);
unit('Representing graphs','Representing graphs · 그래프 표현','lake',[
 s('Chart the crossings','다리 지도 그리기','Each island is a vertex and each bridge an edge. If crossings work both ways, the graph is undirected. B has two neighbors even though A and C are not directly linked.',
 '섬은 vertex, 다리는 edge입니다. 양방향으로 건널 수 있으면 undirected graph입니다. A와 C 사이에는 다리가 없어도 B의 이웃은 둘입니다.',graph3()),
 s('Record only neighbors','이웃만 기록하기','An adjacency list stores two entries per undirected edge, one at each end. It takes Θ(V + E) space, including a header for every vertex.',
 'Adjacency list는 무방향 edge의 양 끝에 하나씩 두 항목을 저장합니다. 각 vertex의 헤더를 포함해 Θ(V + E) 공간을 씁니다.',
 lane('Adjacency lists','Adjacency lists',['A → B','B → A, C','C → B'],'dkd')),
 s('Change the crossing rules','통행 규칙 변경하기','Now only A → B and B → C are allowed. Read the matrix by row, from source to target. An adjacency matrix answers an edge query in constant time using Θ(V²) space.',
 '이제 A → B와 B → C만 가능합니다. Matrix의 행은 출발, 열은 도착입니다. Adjacency matrix는 Θ(V²) 공간으로 edge 여부를 상수 시간에 확인합니다.',
 graph3(true)+table(['','A','B','C'],[['A',0,1,0],['B',0,0,1],['C',0,0,0]],[' k','  k']))
],q('Which row belongs to B in this directed graph?','이 directed graph에서 B의 행은 무엇인가요?',
 graph3(true)+formula('A    B    C'),['1 0 1','0 0 1','1 0 0'],1,
 'Read only arrows leaving B. Its only outgoing edge ends at C.','B에서 나가는 화살표만 읽으세요. C로만 향합니다.'),
 q('A new two-way bridge joins A and C. How many adjacency-list entries now exist?','A와 C를 잇는 양방향 다리가 추가되면 adjacency list의 전체 항목 수는 얼마일까요?',graph3(),['3','4','6'],2,
 'Each of the three undirected edges contributes two entries.','세 개의 무방향 edge가 각각 두 항목을 만듭니다.'));
{
 // The lecture visits w before r. Preserve that neighbor order and make the
 // parent choice visible. Discovery happens at enqueue time, never at removal.
 const adj={r:'sv',s:'wr',t:'wxu',u:'tx',v:'r',w:'stx',x:'wtuy',y:'x'};
 function trace(adj){
  const q=['s'],d={s:0},tree=[],states=[];let done='';
  const save=(v='',added='')=>{
   const view=lake(q.join(''),done,[...towns].map(t=>d[t]),tree,v)+lane('Queue · front at left','Queue · 맨 왼쪽에서 꺼내기',q.length?q:['∅'],'k');
   states.push({v,added,view});
  };
  save();
  while(q.length){
   const v=q.shift();let added='';
   for(const w of adj[v])if(d[w]===undefined){
    d[w]=d[v]+1;q.push(w);added+=w;
    tree.push(bridges.findIndex(([a,b])=>[towns[a],towns[b]].includes(v)&&[towns[a],towns[b]].includes(w)));
   }
   done+=v;save(v,added);
  }
  return states;
 }
 const states=trace(adj);
 const steps=[s('Light the first lantern','첫 번째 등불 켜기',
 'Every bridge takes one step. Set s to distance 0 and place it in the FIFO queue. Undiscovered islands show ∞. Predict the two islands reached next.',
 '모든 다리는 한 걸음입니다. s의 거리를 0으로 두고 FIFO queue에 넣습니다. 아직 발견하지 않은 섬은 ∞입니다. 다음 두 섬을 예측하세요.',states[0].view)];
 for(const {v,added,view} of states.slice(1)){
  let note=['All neighbors are already discovered. Leave their distances unchanged and move to the next island.','모든 이웃을 이미 발견했습니다. 거리를 바꾸지 않고 다음 섬으로 갑니다.'];
  if(added){
   const names=[...added].join(', ');
   note=['Discover '+names+' from '+v+'. Mark each island as soon as it enters the queue. Its distance is one more than its parent’s.',
   v+'에서 '+names+'을(를) 발견합니다. Queue에 넣을 때 바로 표시합니다. 거리는 parent의 거리보다 1 큽니다.'];
  }
  if(v==='w')note=['Add t and x. Although they are waiting, r came first and must be scanned before either. Watch the distance layers.',
   't와 x를 추가합니다. 먼저 들어온 r을 둘보다 먼저 탐색해야 합니다. 거리별 layer를 살펴보세요.'];
  if(v==='x')note=['Island u is already waiting, so x discovers only y. What if x had been scanned before t? Could u keep its distance but change parent?',
   'u는 이미 대기 중이라 x에서는 y만 발견합니다. t보다 x를 먼저 탐색했다면 u의 거리가 같아도 parent가 달라질 수 있을까요?'];
  if(v==='y')note=['The empty queue ends the search. The green tree gives shortest paths in bridge count. With adjacency lists, BFS takes O(V + E) time.',
   'Queue가 비면 탐색이 끝납니다. 초록색 tree는 다리 수 기준 최단 경로를 줍니다. Adjacency list를 쓰면 BFS는 O(V + E) 시간입니다.'];
  steps.push(s('Scan island '+v,'섬 '+v+' 탐색',...note,view));
 }
 const alternate=trace({...adj,w:'sxt'}).at(-1);
 steps.push(s('Change only the neighbor order','이웃 방문 순서만 바꾸기',
 'Visit x before t at w. Now x discovers u. Both routes use three bridges. A BFS tree can change even when every distance stays fixed.',
 'w에서 t보다 x를 먼저 방문합니다. 이제 x가 u를 발견합니다. 두 길 모두 다리 세 개를 건넙니다. 모든 거리가 같아도 BFS tree가 바뀔 수 있습니다.',alternate.view));
 unit('Breadth-first search','Breadth-first search · 너비 우선 탐색','lake',steps,
 order('Scan the next four islands. At w, discover t before x.','다음 네 섬을 탐색 순서로 고르세요. w에서는 x보다 t를 먼저 발견합니다.',states[1].view,
 ['r','x','w','t'],[2,0,3,1],
 'Take w first. Its two new neighbors join the back, behind r. Once r is scanned, reach t and then x.','w를 먼저 꺼냅니다. 새 이웃 둘은 r 뒤에 들어갑니다. r 다음 t, x 순서입니다.'),
 q('With the same source, can u have a different parent and still be three bridges away?','출발 섬이 같아도 u의 거리가 3이면서 parent가 달라질 수 있나요?',
 states.at(-1).view,[['Yes, via x','네, x를 통해서'],['Yes, via r','네, r을 통해서'],['No, the tree is fixed','아니요, tree는 고정됩니다.']],0,
 'Both t and x are two bridges from s and touch u directly. Scan order breaks the tie.','t와 x 모두 s에서 거리 2이고 u와 이웃합니다. 탐색 순서가 parent를 결정합니다.'));
}
{
 const dfs=n=>network([[237,38,'A',n>0?'k':'',23,n===4?'1/8':'1'],[110,125,'B',n>=3?'d':'k',23,n>=3?'2/5':'2'],[363,125,'C',n>=3?'k':'',23,n===4?'6/7':n===3?'6':''],[236,214,'D',n>1?'d':n?'k':'',23,n>=2?'3/4':n?'3':'']],[[0,1,'d'],[0,2,n>=3?'d':''],[1,3,n>0?'d':''],[3,0,n>=1?'r':'']],true,266);
 unit('Depth-first search','Depth-first search · 깊이 우선 탐색','woods',[
 s('Follow a single trail','오솔길 하나를 끝까지 따라가기','Enter A at time 1. Choose B before C and record time 2. Recursion remembers A so we can return after exploring B.',
 '시각 1에 A에 들어갑니다. C보다 B를 먼저 택해 시각 2를 기록합니다. Recursion은 A를 기억하므로 B 탐색 후 돌아올 수 있습니다.',dfs(0)),
 s('Spot the back edge','Back edge 찾기','Enter D at time 3. Its arrow to A reaches an active ancestor. This back edge witnesses a directed cycle. Avoid visiting A again.',
 '시각 3에 D에 들어갑니다. D에서 A로 향하는 화살표가 활성화된 조상에 닿습니다. 이 back edge는 directed cycle의 증거입니다. A를 다시 방문하지 마세요.',dfs(1)),
 s('Return before branching','돌아온 뒤 다른 갈래 탐색하기','Finish D at 4, then B at 5. Only now does A take the trail to C at 6. Each interval records discovery and finish times.',
 'D를 4에, B를 5에 종료합니다. 그다음 A는 6에 C로 갑니다. 각 구간은 discovery와 finish 시각입니다.',dfs(3)),
 s('Read nested intervals','중첩된 구간 읽기','Finish C at 7 and A at 8. A contains the intervals for both of its children. Sibling intervals do not overlap.',
 'C는 7, A는 8에 종료합니다. A의 구간은 두 자식의 구간을 포함합니다. 형제의 구간은 겹치지 않습니다.',dfs(4))
 ],order('Choose the vertices in finishing order.','finish 시각이 이른 순서로 고르세요.',dfs(4),['A','B','C','D'],[3,1,2,0],
 'Read the second timestamp, from 4 to 8. A finishes last.','두 번째 시각을 4부터 8까지 읽으세요. A가 마지막으로 끝납니다.'),
 q('How should the directed edge D → A be classified?','방향 edge D → A를 어떻게 분류하나요?',dfs(1),['Tree edge','Back edge','Cross edge'],1,
 'A is still active when D reaches it. A directed edge to an active ancestor is a back edge.','D가 A에 닿을 때 A는 활성 상태입니다. 활성 조상으로 향하면 back edge입니다.'));
}
{
 const clothes=[['Shoes','신발'],['Coat','외투'],['Shirt','셔츠'],['Socks','양말']];
 const kit=marks=>network([[108,40,'Shirt',marks[0],35],[362,40,'Socks',marks[1],35],[108,171,'Coat',marks[2],35],[362,171,'Shoes',marks[3],35]],[[0,2,'d'],[1,3,'d']],true);
 unit('Topological sort','Topological sort · 위상 정렬','market',[
 s('Dress for the festival','축제 의상 입기','An arrow means that one garment must come first. You need a shirt before a coat and socks before shoes. There is no rule between the two chains.',
 '화살표는 옷의 선후 관계를 뜻합니다. 셔츠는 외투보다, 양말은 신발보다 먼저 입습니다. 두 chain 사이의 제약은 없습니다.',kit('kk')),
 s('Remove an available item','선택 가능한 항목 제거하기','Put on the shirt. Removing its outgoing edge makes the coat available. You could also choose socks at this point. What other valid orders exist?',
 '셔츠를 입습니다. 나가는 edge를 제거하면 외투를 선택할 수 있습니다. 양말을 고를 수도 있습니다. 또 어떤 순서가 가능한가요?',
 kit('dkk')+lane('One possible beginning','가능한 시작',[clothes[2],clothes[3]],'dk')),
 s('Turn finish times into order','finish 시각을 순서로 바꾸기','In a DAG, DFS finishes each successor before its predecessor. Sort by decreasing finish time. If a directed cycle exists, no order can satisfy every edge.',
 'DAG에서 DFS는 각 edge의 도착점을 출발점보다 먼저 종료합니다. finish 시각의 내림차순으로 정렬하세요. Directed cycle이 있다면 모든 edge를 만족하는 순서는 없습니다.',
 kit('dddd')+lane('A valid order','가능한 순서',[clothes[3],clothes[2],clothes[1],clothes[0]],'dddd'))
 ],order('Dress your character in any valid order.','가능한 순서 중 하나로 캐릭터의 옷을 입히세요.',kit('kk'),clothes,
 seq=>seq.indexOf(2)<seq.indexOf(1)&&seq.indexOf(3)<seq.indexOf(0),
 'Respect both arrows. The two chains may be interleaved in more than one way.','두 화살표의 선후 관계를 지키세요. 두 chain은 여러 방식으로 섞을 수 있습니다.'),
 q('Which extra rule would make dressing impossible?','어떤 규칙을 추가하면 옷을 입을 수 없게 되나요?',kit('kk'),
 [['Shirt before socks','셔츠를 양말보다 먼저'],['Shoes before coat','신발을 외투보다 먼저'],['Coat before shirt','외투를 셔츠보다 먼저']],2,
 'An arrow pointing back along an existing path closes a directed cycle.','기존 경로를 거슬러 돌아가는 화살표는 directed cycle을 만듭니다.'));
}
{
 const clusters=reverse=>network([[75,130,'A','d'],[181,47,'B','d'],[172,211,'C','d'],[346,48,'D','k'],[426,130,'E','k'],[346,211,'F','k']],
 [[0,1],[1,2],[2,0],[1,3],[3,4],[4,5],[5,3]].map(([i,j])=>[reverse?j:i,reverse?i:j,i===1&&j===3?'k':'d']),true,250);
 unit('Connectivity and critical paths','Connectivity와 critical path','woods',[
 s('Find the return routes','돌아올 수 있는 경로 찾기','Inside a strongly connected component, every vertex can reach every other. B can reach D, but there is no way from D back to B. The two loops are separate SCCs.',
 'Strongly connected component 안의 모든 vertex는 서로 도달할 수 있습니다. B에서 D로 갈 수 있지만 돌아오지 못합니다. 따라서 두 고리는 별개의 SCC입니다.',clusters(false)),
 s('Reverse every edge','모든 edge 뒤집기','Reversing all paths preserves mutual reachability. Run DFS on the original graph, then search its transpose in decreasing order of original finish times. Each new tree reveals one SCC.',
 '모든 경로를 뒤집어도 상호 도달 관계는 보존됩니다. 원본에 DFS를 하고, 그 finish 시각의 내림차순으로 transpose를 탐색합니다. 각 tree가 하나의 SCC입니다.',clusters(true)),
 s('Check for a bottleneck','병목 찾기','In an undirected trail network, removing a single articulation vertex increases the number of connected components. Here B is the only link to the right bank.',
 '무방향 길에서 articulation vertex를 제거하면 connected component 수가 증가합니다. 여기서 B는 오른쪽 강둑으로 가는 유일한 길입니다.',graph3(false)),
 s('Schedule dependent tasks','의존 작업 일정 짜기','For a DAG of jobs, the longest weighted path limits completion time with unlimited workers. The three-hour branch delays the final task, even if the shorter branch finishes early.',
 '작업 DAG에서 인력이 충분해도 최장 가중 경로가 완료 시간을 결정합니다. 짧은 분기가 일찍 끝나도 3시간짜리 분기가 마지막 작업을 기다리게 합니다.',
 network([[40,106,'S'],[240,38,'A'],[240,174,'B'],[440,106,'T']],[[0,1,'d',3],[0,2,'',1],[1,3,'d',2],[2,3,'',2]],true)+formula('max(3 + 2, 1 + 2) = 5'))
 ],q('Add D → B. How many SCCs remain?','D → B를 추가하면 몇 개의 SCC가 남을까요?',clusters(false),['1','2','3'],0,
 'The original B → D link and its reverse allow travel both ways between the two cycles.','기존 B → D와 역방향 경로로 두 cycle 사이에 왕복이 가능합니다.'),
 q('Which vertex disconnects the undirected trail when removed?','이 무방향 길에서 어떤 vertex를 없애면 연결이 끊길까요?',graph3(),['A','B','C'],1,
 'Removing the only intermediate vertex leaves two isolated ends.','유일한 중간 vertex를 없애면 두 끝이 분리됩니다.'));
}


const tolls=[5,1,2,7,3,1,2,4,6];
function rail(chosen=[],active=-1,done='',dist=null,focus='',weighted=true){
 return network([...towns].map((v,i)=>[58+120*(i%4),32+162*Math.floor(i/4),v,v===focus?'k':done.includes(v)?'d':'',23,dist?(dist[v]??'∞'):null]),
 bridges.map(([a,b],i)=>[a,b,active===i?'k':chosen.includes(i)?'d':'',weighted?tolls[i]:null]),false,dist?252:228);
}
{
 const sorted=[1,5,2,6,4,7,0,8],chosen=[],steps=[
  s('Connect the whole lake','호수 전체 연결하기','Each bridge now has a construction cost. Connect all eight islands with a minimum-cost spanning tree. A tree on eight vertices has exactly seven edges.',
  '각 다리마다 건설 비용이 있습니다. 최소 비용 spanning tree로 여덟 섬을 모두 연결하세요. Vertex가 8개인 tree의 edge는 정확히 7개입니다.',rail())];
 for(const i of sorted){
  const pair=bridges[i].map(n=>towns[n]).join('–');
  const accepted=i!==7;
  if(accepted)chosen.push(i);
  const cost=chosen.reduce((total,e)=>total+tolls[e],0);
  steps.push(s((accepted?'Build ':'Skip ')+pair,pair+(accepted?' 건설':' 건너뛰기'),
  accepted?'Kruskal considers edges in nondecreasing cost. The endpoints belong to different components, so this edge connects them without closing a cycle.':'A path already connects x to u through t. Even though this edge costs less than r–s, it would close a cycle.',
  accepted?'Kruskal은 비용이 작은 edge부터 순서대로 봅니다. 두 끝점의 component가 달라서 이 edge는 cycle을 만들지 않고 둘을 연결합니다.':'x에서 t를 거쳐 u로 가는 길이 이미 있습니다. 이 edge가 r–s보다 저렴하지만 추가하면 cycle이 됩니다.',
  rail(chosen,i)+lane('Accepted edges · total cost '+cost,'선택한 edge · 비용 합계 '+cost,chosen.map(e=>tolls[e]),'d'.repeat(chosen.length))));
 }
 steps.push(s('Grow a tree from one station','한 역에서 tree 키우기','Prim grows one tree by repeatedly adding a lightest edge across its frontier. Kruskal can grow several trees at once. Both use the cut property to justify a safe choice.',
 'Prim은 하나의 tree 경계를 가로지르는 가장 가벼운 edge를 택합니다. Kruskal은 여러 tree를 동시에 키울 수 있습니다. 둘 다 cut property로 선택을 정당화합니다.',rail(chosen)+formula('1 + 1 + 2 + 2 + 3 + 5 + 6 = 20')));
 unit('Minimum spanning trees','Minimum spanning trees · 최소 신장 트리','rail',steps,
 q('Which edge is lightest across the cut separating {s, w} from the rest?','{s, w}와 나머지 사이의 cut을 지나는 가장 가벼운 edge는 무엇인가요?',
 rail([2],-1,'sw'),['s–w','r–s','w–x'],2,
 'Ignore edges with both ends inside. Compare the three outgoing costs 5, 7 and 3.','양 끝이 모두 내부인 edge를 제외합니다. 밖으로 나가는 비용 5, 7, 3을 비교하세요.'),
 q('Kruskal has built five green bridges. Why skip x–u?','Kruskal이 초록 다리 다섯 개를 지었습니다. x–u를 건너뛰는 이유는 무엇일까요?',
 rail([1,5,2,6,4],7),[['It creates a cycle','cycle이 생깁니다'],['The tree is complete','tree가 완성됐습니다'],['Its cost is negative','비용이 음수입니다']],0,
 'Check the green path x–t–u. Its endpoints are already connected.','초록색 x–t–u 경로를 보세요. 양 끝점이 이미 연결돼 있습니다.'));
}
{
 const start={s:0,w:2,r:5},viaW={...start,t:9,x:5},viaX={...viaW,t:6,u:9,y:11,v:6},end={...viaX,u:8};
 unit('Single-source shortest paths','Single-source shortest paths · 단일 출발점 최단 경로','lake',[
 s('The fastest postal route','가장 빠른 우편 배달 경로','The same bridges now show travel times. BFS minimizes crossings. The quickest delivery can take more bridges. From s, initialize its two neighbors using their direct times.',
 '같은 다리의 숫자가 이제 이동 시간입니다. BFS는 다리 수를 최소화합니다. 가장 빠른 배달은 더 많은 다리를 건널 수도 있습니다. s의 이웃 둘에 직행 시간을 기록합니다.',rail([0,2],-1,'',start,'s')),
 s('Relax outgoing edges','나가는 edge 완화하기','Dijkstra settles the smallest tentative distance, w at 2. Relax the links to t and x. If the candidate via w is smaller, replace the current estimate.',
 'Dijkstra는 잠정 거리가 최소인 w를 2로 확정합니다. t와 x로 가는 edge를 relax합니다. w를 거친 값이 작다면 바꿉니다.',
 rail([0,2,3,4],-1,'s',viaW,'w')+formula('d[t] ← min(∞, 2 + 7) = 9')),
 s('Improve a known route','기존 경로 개선하기','Settle r and x at 5, breaking the tie in that order. Going from x to t costs just one more. Its new estimate is 6, even though this route crosses three bridges.',
 '동률인 r과 x를 순서대로 5에 확정합니다. x에서 t로 가는 비용은 1입니다. 세 다리를 건너지만 t의 새 잠정 거리는 6입니다.',
 rail([0,2,4,7,8,1],5,'swr',viaX,'x')+formula('d[t] ← min(9, 5 + 1) = 6')),
 s('Know when to switch methods','방법을 바꿀 시점','Once t is settled, u improves to 8. Nonnegative weights justify Dijkstra’s final choices. For a directed graph with negative edges, Bellman–Ford can also detect a reachable negative cycle.',
 't를 확정하면 u가 8로 개선됩니다. 음이 아닌 가중치가 Dijkstra의 확정을 보장합니다. 음수 edge가 있는 directed graph에서는 Bellman–Ford로 도달 가능한 음수 cycle도 찾을 수 있습니다.',
 rail([0,2,4,5,6,8,1],-1,towns,end)+formula('s → w → x → t → u'))
 ],q('What is the shortest travel time from s to t?','s에서 t까지의 최단 이동 시간은 얼마일까요?',rail(),['5','6','9'],1,
 'The route s–w–x–t costs 2 + 3 + 1. Compare it with the two-bridge route.','s–w–x–t의 비용은 2 + 3 + 1입니다. 두 다리 경로와 비교하세요.'),
 q('Starting from s, which route to u is fastest?','s에서 u로 가는 가장 빠른 경로는 무엇인가요?',rail(),
 ['s–w–x–u','s–w–t–u','s–w–x–t–u'],2,
 'The direct x–u link costs 4, while x–t–u costs 1 + 2.','x–u의 직접 비용은 4지만 x–t–u의 비용은 1 + 2입니다.'));
}
{
 const transit=network([[54,156,'A'],[240,33,'B','k'],[426,156,'C']],[[0,1,'d',2],[1,2,'d',4],[0,2,'',9]],true,192);
 const matrix=n=>table(['','A','B','C'],[['A',0,2,n],['B','∞',0,4],['C','∞','∞',0]],[' dk','  d']);
 unit('All-pairs shortest paths','All-pairs shortest paths · 모든 쌍의 최단 경로','rail',[
 s('Prepare every departure board','모든 출발 안내판 준비하기','We want travel times for every ordered pair. Start with direct edge weights, zeros on the diagonal and infinity where no direct connection exists.',
 '모든 순서쌍의 이동 시간이 필요합니다. 직접 edge 가중치와 대각선의 0으로 시작하고, 직행이 없으면 무한대입니다.',transit+matrix(9)),
 s('Allow one more intermediate','경유지 하나 더 허용하기','Floyd–Warshall considers each station k in turn. A path either avoids k or splits there into two previously permitted paths. Allowing B improves A → C.',
 'Floyd–Warshall은 각 역 k를 차례로 봅니다. 경로는 k를 피해 가거나, k에서 이전에 허용한 두 경로로 나뉩니다. B를 허용하면 A → C가 개선됩니다.',matrix(6)+formula('min(9, 2 + 4) = 6')),
 s('Switch from distance to reachability','거리 대신 도달 가능성 확인하기','Keep k as the outer loop. Trying all triples takes Θ(V³) time. For transitive closure, replace addition with AND and minimum with OR. A path to a station does not imply a return path.',
 'k를 바깥 loop로 두면 모든 세쌍에 Θ(V³) 시간이 걸립니다. Transitive closure에는 덧셈을 AND, 최솟값을 OR로 바꿉니다. 한 방향으로 갈 수 있다고 돌아올 수 있는 것은 아닙니다.',
 table(['','A','B','C'],[['A',1,1,1],['B',0,1,1],['C',0,0,1]],['ddk',' dd','  d'])+formula('Rᵢⱼ ← Rᵢⱼ ∨ (Rᵢₖ ∧ Rₖⱼ)'))
 ],q('What is the distance from C back to A?','C에서 A로 돌아가는 거리는 얼마일까요?',transit,['6','9','∞'],2,
 'Read arrowheads carefully. No route departs from C.','화살표를 확인하세요. C에서 출발하는 경로가 없습니다.'),
 q('With B as an intermediate, which new value replaces d[A,C]?','B를 경유지로 허용하면 d[A,C]의 새 값은 무엇인가요?',
 table(['','A','B','C'],[['A',0,3,12],['B','∞',0,5],['C','∞','∞',0]],[' dk','  d']),['8','12','15'],0,
 'Compare the current 12 with the two entries d[A,B] and d[B,C] added together.','기존 12와 d[A,B], d[B,C]를 더한 값을 비교하세요.'));
}
// 18–22 • orders, data structures and verification
{
 const heap=(a,keys='')=>network(a.map((v,i)=>[...[ [240,28],[125,108],[355,108],[61,195],[183,195],[297,195],[419,195] ][i],v,keys[i]]),
 a.slice(1).map((_,i)=>[Math.floor(i/2),i+1,keys[i+1]]),false,228);
 unit('Heapsort and priority queues','Heapsort와 priority queue','mine',[
 s('Bring the heaviest crystal to the top','가장 무거운 수정을 위로 보내기','In a max-heap, every parent is at least as large as its children. Siblings need no order. The root identifies the maximum in constant time.',
 'Max-heap의 parent는 두 child 이상입니다. 형제 사이에는 순서가 필요 없습니다. Root에서 상수 시간에 최댓값을 찾을 수 있습니다.',
 heap([9,7,8,4,5,2,3],'kdd')+lane('Array layout','배열 배치',[9,7,8,4,5,2,3],'kdd')),
 s('Extract the root','root 꺼내기','Move the last key to the root. The two subtrees remain heaps. Repair only the path from the top, exchanging with the larger child if necessary.',
 '마지막 key를 root로 올립니다. 두 subtree는 그대로 heap입니다. 필요하면 큰 child와 바꾸며 위에서 내려가는 경로를 고칩니다.',
 heap([3,7,8,4,5,2],'kmk')+lane('Heap · sorted suffix','Heap · 정렬된 suffix',[3,7,8,4,5,2,9],'k k   d')),
 s('Restore the heap','heap 복원하기','Swap 3 and 8. Since 3 is already greater than 2, stop. Heapsort builds the initial heap in Θ(n) time and then performs at most n logarithmic repairs.',
 '3과 8을 바꿉니다. 3은 이미 2보다 크므로 멈춥니다. Heapsort는 Θ(n)에 초기 heap을 만든 뒤 최대 n번의 로그 시간 복구를 수행합니다.',
 heap([8,7,3,4,5,2],'dkd')+lane('Heap · sorted suffix','Heap · 정렬된 suffix',[8,7,3,4,5,2,9],'ddkdddm'))
 ],q('Which key swaps with 2 first during max-heapify?','max-heapify에서 어떤 key가 2와 먼저 바뀔까요?',heap([2,6,8,3,4,5,7],'k'),['6','8','7'],1,
 'Choose the larger immediate child. A grandchild must wait until a later step.','바로 아래 child 중 더 큰 값을 고릅니다. 손자는 다음 단계에 비교합니다.'),
 q('Using one-based array indices, where is the parent of index 6?','배열 index를 1부터 세면 6의 parent index는 얼마일까요?',lane('Indices','Index',[1,2,3,4,5,6,7],'     k'),['2','3','4'],1,
 'A parent at i has children at 2i and 2i + 1. Use floor(6/2).','i의 두 child는 2i와 2i + 1입니다. floor(6/2)를 사용하세요.'));
}
{
 const pivot=a=>lane('Pivot in gold','금색은 pivot',a,'m'.repeat(a.length-1)+'k');
 unit('Quicksort','Quicksort · 퀵 정렬','mill',[
 s('Pick a pivot','pivot 고르기','Use the final key as pivot. Scan the other keys from left to right. Each key at most 5 belongs at the end of the small-key region.',
 '마지막 key를 pivot으로 씁니다. 왼쪽에서 오른쪽으로 5 이하인 key를 작은 값 영역 끝에 넣습니다.',pivot([7,2,8,3,5])),
 s('Grow the small side','작은 값 영역 확장하기','Swap 2 with 7, then 3 with 7. At the end of the scan, all keys in green are at most 5. The larger keys are still unordered.',
 '2를 7과, 그다음 3을 7과 바꿉니다. 탐색이 끝나면 초록색 key는 모두 5 이하입니다. 큰 key들은 아직 정렬되지 않았습니다.',
 lane('After 2','2 처리 후',[2,7,8,3,5],'dmm k')+lane('After 3','3 처리 후',[2,3,8,7,5],'ddmmk')),
 s('Place the pivot','pivot 배치하기','Swap the pivot with the first larger key. The pivot is now in its final position. Recur on the two sides, excluding it.',
 '첫 번째 큰 key와 pivot을 바꿉니다. Pivot의 위치가 확정됩니다. 이를 제외한 두 쪽에 재귀를 적용합니다.',
 lane('Partitioned','Partition 결과',[2,3,5,7,8],'ddkmm')+formula('T(n) = T(k) + T(n − k − 1) + Θ(n)')),
 s('Compare split quality','분할 균형 비교하기','Always choosing the minimum on distinct keys leaves one problem of size n − 1. This yields Θ(n²) time. A uniformly random pivot gives expected Θ(n log n) on distinct keys.',
 '서로 다른 key에서 항상 최솟값을 택하면 n − 1 크기 문제 하나가 남아 Θ(n²)입니다. 균등하게 무작위 pivot을 고르면 서로 다른 key에서 기대 시간은 Θ(n log n)입니다.',
 lane('Balanced','균형 분할',[1,2,3,4,5,6,7],'dddkmmm')+lane('One-sided','한쪽 분할',[1,2,3,4,5,6,7],'kmmmmmm'))
 ],q('After partitioning, what is the one-based position of pivot 6?','partition 뒤 pivot 6의 위치는 몇 번째인가요?',pivot([9,2,5,7,6]),['2','3','4'],1,
 'Count the keys smaller than 6. The pivot comes immediately after them.','6보다 작은 key 개수를 세세요. Pivot은 바로 다음에 옵니다.'),
 q('Which pivot splits these keys most evenly?','어떤 pivot이 가장 균등하게 나누나요?',lane('Keys','Key',[4,8,1,9,6]),['1','9','6'],2,
 'The median leaves the same number of smaller and larger keys.','median 양쪽의 작은 key와 큰 key의 개수가 같습니다.'));
}
{
 const a=[2,5,3,0,2,3,0,3];
 unit('Sorting in linear time','Sorting in linear time · 선형 시간 정렬','cafe',[
 s('Use the labels as indices','라벨을 index로 쓰기','The café has eight orders with integer labels from 0 to 5. Count each label. Counting sort uses the small key range and can bypass the comparison decision-tree lower bound.',
 '카페 주문 여덟 개의 라벨은 0에서 5까지 정수입니다. 각 라벨의 빈도를 셉니다. Counting sort는 좁은 key 범위를 활용해 비교 decision tree 하한을 피합니다.',
 lane('Orders','주문',a)+table(['k',0,1,2,3,4,5],[['#',2,0,2,3,0,1]],['dmddmd'])),
 s('Accumulate counts','누적 개수 구하기','Each prefix sum tells us the last one-based slot available for that key. There are seven orders with key at most 3.',
 'Prefix sum은 1부터 센 마지막 사용 가능 위치입니다. Key가 3 이하인 주문은 일곱 개입니다.',table(['k',0,1,2,3,4,5],[['#',2,0,2,3,0,1],['≤ k',2,2,4,7,7,8]],['   d','   k'])),
 s('Keep ties stable','동일한 key의 순서 보존하기','Read the input from right to left. Place each order in its last available slot, then decrement the count. Equal keys retain their original order. The cost is Θ(n + k) for keys 0 through k.',
 '오른쪽에서 왼쪽으로 읽어 마지막 가능 위치에 놓고 누적 개수를 줄입니다. 같은 key의 기존 순서가 보존됩니다. Key가 0부터 k이면 시간은 Θ(n + k)입니다.',
 lane('Arrival order','도착 순서',['2a','5','3a','0a','2b','3b','0b','3c'],'d k dkmk')+lane('Pickup order','수령 순서',['0a','0b','2a','2b','3a','3b','3c','5'],'mmddkkk'))
 ],order('Serve in ascending key order and preserve ties.','Key 오름차순으로, 같은 key는 도착 순서대로 제공하세요.',lane('Arrivals','도착 순서',['2a','1a','2b','0a']),['2b','0a','2a','1a'],[1,3,2,0],
 'Among the two orders labeled 2, a arrived before b.','라벨이 2인 주문 중 a가 b보다 먼저 왔습니다.'),
 q('Which slot gets the rightmost 2 first? Count slots from 1.','오른쪽 끝의 2를 먼저 몇 번째 칸에 넣나요? 1부터 셉니다.',lane('Orders','주문',[2,0,1,3,2],'    k'),['2','3','4'],2,
 'There are four keys no larger than 2. The last 2 goes to the fourth slot.','2 이하인 key가 네 개입니다. 마지막 2는 네 번째 칸에 놓습니다.'));
}
{
 const crooked=network([[126,31,2,'d'],[239,107,4,'r'],[354,183,6,'r']],[[0,1],[1,2]]);
 const upright=network([[240,37,4,'d'],[126,160,2,'r'],[354,160,6,'r']],[[0,1],[0,2]],false,194);
 unit('Order statistics and red-black trees','Order statistics와 red-black tree','woods',[
 s('Find the third smallest key','세 번째로 작은 key 찾기','The third order statistic is the key of rank 3. A partition tells us the pivot’s rank. If it is 2, search only the larger side for rank 1.',
 '세 번째 order statistic은 rank가 3입니다. Partition으로 pivot의 rank를 알 수 있습니다. Rank가 2라면 큰 쪽에서 rank 1만 찾습니다.',
 lane('After partition','Partition 후',[1,3,9,5,7],'dkmmm')+formula('3 − 2 = 1')),
 s('Spot adjacent red nodes','빨간 노드가 연속되는지 확인하기','In a red-black tree, red nodes cannot have red children. In this diagram pine marks black nodes. A new red 6 under red 4 violates the rule.',
 'Red-black tree에서 빨간 노드의 child는 빨간색일 수 없습니다. 진초록은 검정 노드입니다. 빨간 4 아래에 빨간 6을 삽입하면 위반됩니다.',crooked),
 s('Rotate and recolor','회전하고 색 바꾸기','Rotate left at 2 and recolor. The in-order keys stay 2, 4, 6. The root is black and each path to a NIL leaf has the same black count. These constraints keep height logarithmic.',
 '2에서 왼쪽으로 회전하고 색을 바꿉니다. In-order는 2, 4, 6 그대로입니다. Root는 검정이고 각 NIL leaf 경로의 검정 개수는 같습니다. 이 제약이 높이를 로그 수준으로 유지합니다.',
 upright+formula('2 < 4 < 6'))
 ],q('Which key becomes the root after a left rotation at 2?','2에서 왼쪽 회전한 후 어떤 key가 root가 되나요?',crooked,['2','4','6'],1,
 'Promote the right child of 2 while preserving the in-order sequence.','In-order를 유지하며 2의 오른쪽 child를 올립니다.'),
 q('The pivot has rank 3. Which rank should you seek on the right to find rank 5 overall?','pivot의 rank가 3입니다. 전체 rank 5를 찾으려면 오른쪽에서 어떤 rank를 찾을까요?',
 lane('After partition','Partition 후',[1,3,4,8,6,9],'ddkmmm'),['2','3','5'],0,
 'Discard two smaller keys and the pivot itself. Subtract 3 from the target rank.','작은 key 두 개와 pivot을 제외합니다. 목표 rank에서 3을 뺍니다.'));
}
{
 const loop=network([[113,32,'A'],[347,32,'B'],[347,192,'C'],[113,192,'D']],[[0,1,'d'],[1,2,'d'],[2,3,'d'],[3,0,'d'],[0,2]],false,226);
 unit('NP-completeness','NP-completeness · NP 완전성','academy',[
 s('Verify a proposed route','제안한 경로 검증하기','Does a cycle visit each vertex exactly once before returning home? To check a certificate, verify the visits and every required edge, including the last edge back.',
 '모든 vertex를 한 번씩 방문하고 출발점으로 돌아오는 cycle이 있나요? Certificate의 방문 횟수와 돌아오는 마지막 edge까지 확인합니다.',loop+formula('A → B → C → D → A')),
 s('Separate finding from checking','찾기와 검증 구분하기','P contains decision problems solvable in polynomial time. For NP, every yes-instance has a polynomial-size certificate checkable in polynomial time. Whether P equals NP remains open.',
 'P는 다항 시간에 해결 가능한 결정 문제입니다. NP에서 모든 yes-instance에는 다항 크기의 certificate가 있고 다항 시간에 검증할 수 있습니다. P와 NP가 같은지는 미해결입니다.',
 formula('P ⊆ NP')+formula('P = NP ?')),
 s('Point the reduction correctly','reduction의 방향 확인하기','To prove B is NP-complete, show that B belongs to NP and reduce a known NP-complete problem A to B in polynomial time. A fast solver for B would then solve A quickly too.',
 'B가 NP-complete임을 보이려면 B가 NP에 속함을 보이고 알려진 NP-complete 문제 A를 B로 다항 시간에 reduce합니다. B를 빠르게 풀 수 있으면 A도 빠르게 풀 수 있습니다.',
 formula('A ≤ₚ B')+lane('Pipeline','처리 순서',[['A input','A 입력'],['B input','B 입력'],['Answer','답']],'dkd'))
 ],q('Which certificate describes a Hamiltonian cycle?','어떤 certificate가 Hamiltonian cycle을 나타내나요?',loop,
 ['A → B → D → C → A','A → B → C → D → A','A → C → A → D → A'],1,
 'Visit each vertex once before returning. In particular, B and D do not share an edge.','돌아오기 전 각 vertex를 한 번씩 방문하세요. 특히 B와 D 사이에는 edge가 없습니다.'),
 q('A is NP-complete. What else must we show for B to be NP-complete?','A가 NP-complete입니다. B도 NP-complete이려면 무엇을 더 보여야 할까요?',
 formula('A ≤ₚ B'),['B ∈ NP','B ∈ P','P = NP'],0,
 'The reduction already proves NP-hardness. A polynomial verifier establishes membership in NP.','Reduction으로 이미 NP-hard임을 보였습니다. 다항 시간 verifier로 NP 소속임을 보입니다.'));
}

// Short derivations and alternative traces. They use the same page index path
// as the visual walk-through, so a lecturer can broadcast one step at a time.
function code(lines,focus=-1){
 return '<div class="alc-code">'+lines.map((line,i)=>'<div class="'+(focus===i?'alc-lit':'')+'"><i>'+String(i+1).padStart(2,'0')+'</i><code>'+esc(line)+'</code></div>').join('')+'</div>';
}
const extend=(i,...pages)=>units[i].steps.push(...pages);
extend(0,
 s('Explain a choice in your own words','선택한 이유를 직접 설명하세요',
 'When comparing solutions, state an assumption, describe a case that tests it and identify what could go wrong. Keep this reasoning in your journal so you can check it again later.',
 '풀이를 비교할 때 가정과 이를 시험할 사례, 실패할 수 있는 조건을 설명하세요. Journal에 기록해 두고 나중에 다시 확인하세요.',
 lane('A case to test','점검할 사례',[1,1,1,1],'kkkk')+tip('Would your method work if every label were identical?','모든 라벨이 같아도 제대로 동작할까요?','div','alc-formula')));
extend(1,
 s('Read the invariant in the loop','loop에서 invariant 확인하기',
 'At entry to pass i, A[0 … i−1] is sorted. The inner loop opens a slot without swapping equal keys. Inserting key restores the invariant for i + 1.',
 'Pass i를 시작할 때 A[0 … i−1]은 정렬되어 있습니다. 안쪽 loop는 같은 key의 순서를 바꾸지 않고 자리를 만듭니다. Key를 삽입하면 i + 1의 invariant가 성립합니다.',
 code(['for i = 1 … n−1','  key ← A[i]','  j ← i','  while j > 0 and A[j−1] > key','    A[j] ← A[j−1]','    j ← j−1','  A[j] ← key'],3)),
 s('Try a different strategy','다른 전략으로 바꿔 보기',
 'For merge sort, sort two halves recursively. At each merge step take the smaller front item, choosing the left one on ties. Why can no later item be smaller?',
 'Merge sort는 두 반쪽을 재귀적으로 정렬합니다. Merge할 때 앞쪽 두 항목 중 작은 것을 선택하고, 같으면 왼쪽을 택합니다. 그 뒤에 더 작은 항목이 없다고 어떻게 알 수 있을까요?',
 lane('Left half','왼쪽 절반',[4,21,27],'kmm')+lane('Right half','오른쪽 절반',[1,12,38],'dmm')+lane('First three outputs','출력의 첫 세 항목',[1,4,12,'·','·','·'],'dkd')));
extend(2,
 s('Tell a loose upper bound from a strict one','상한과 엄밀한 성장률 차이 구분하기',
 'For positive functions, f/g approaching zero implies f ∈ o(g). If f/g approaches a positive constant, f and g have the same asymptotic order instead.',
 '양수 함수에서 f/g가 0으로 수렴하면 f ∈ o(g)입니다. 비율이 양의 상수로 수렴하면 두 함수는 같은 asymptotic order입니다.',
 table(['n','n / n²','3n² / n²'],[[10,'0.1',3],[100,'0.01',3],[1000,'0.001',3]],['dm','dm','km'])+formula('n ∈ o(n²)     ·     3n² ∈ Θ(n²)')));
extend(3,
 s('Prove the guess by substitution','Substitution으로 추측 증명하기',
 'For the same recurrence, the base case T(1) = 1 fits. Substitute the formula for the smaller input n/2, then simplify using log₂(n/2) = log₂ n − 1.',
 '같은 recurrence에서 base case T(1) = 1이 성립합니다. 더 작은 입력 n/2의 식을 대입하고 log₂(n/2) = log₂ n − 1로 정리합니다.',
 formula('T(n) = 2T(n/2) + n')+formula('= 2[(n/2) log₂(n/2) + n/2] + n')+formula('= n log₂ n + n')),
 s('Compare the recursive and local work','재귀 비용과 지역 비용 비교하기',
 'For T(n) = 2T(n/2) + f(n), the critical growth rate is n. These examples show three Master theorem cases. The largest local cost need not be at the leaves.',
 'T(n) = 2T(n/2) + f(n)의 기준 성장률은 n입니다. 세 예시는 Master theorem의 세 경우입니다. Leaf의 작업이 항상 전체 비용을 지배하지는 않습니다.',
 table(['f(n)','T(n)'],[['1','Θ(n)'],['n','Θ(n log n)'],['n²','Θ(n²)']],['d','k','d'])));
extend(4,
 s('Write the memoized recurrence','Memoization으로 recurrence 구현하기',
 'This top-down version asks for a value only when needed. The cache check must happen before recursive expansion. For F(n), each distinct state is computed at most once.',
 '이 top-down 방법은 필요한 상태만 요청합니다. 재귀 확장 전에 cache를 먼저 확인합니다. F(n)의 각 state를 최대 한 번 계산합니다.',
 code(['fib(n)','  if n < 2 return n','  if n in cache return cache[n]','  a ← fib(n−1)','  b ← fib(n−2)','  cache[n] ← a + b','  return cache[n]'],2)));
extend(5,
 s('Generalize from three matrices','세 행렬에서 일반화하기',
 'Matrix Aᵢ has dimensions pᵢ₋₁ × pᵢ. Trying a split at k gives two smaller chains and one last multiplication. Minimize across k from i through j − 1.',
 'Aᵢ의 크기는 pᵢ₋₁ × pᵢ입니다. k에서 나누면 두 작은 chain과 마지막 곱이 생깁니다. i부터 j − 1까지 k 중 최소 비용을 고릅니다.',
 formula('m[i,i] = 0')+formula('m[i,j] = minₖ (m[i,k] + m[k+1,j] + pᵢ₋₁pₖpⱼ)')+formula('i ≤ k < j')),
 s('Reconstruct a six-matrix plan','여섯 행렬의 곱셈 순서 복원하기',
 'Use dimensions 30, 35, 15, 5, 10, 20, 25. The split table first divides the full chain after A₃. The left chain splits after A₁ and the right after A₅. Follow the recorded indices recursively.',
 '차원 배열은 30, 35, 15, 5, 10, 20, 25입니다. split 표로 전체를 A₃ 뒤에서 나눕니다. 왼쪽은 A₁ 뒤, 오른쪽은 A₅ 뒤를 재귀적으로 나눕니다.',
 network([[240,30,'1–6','k'],[119,108,'1–3','d'],[361,108,'4–6','d'],[53,187,'1'],[183,187,'2–3'],[297,187,'4–5'],[427,187,'6']],[[0,1,'d'],[0,2,'d'],[1,3],[1,4],[2,5],[2,6]],true,220)+formula('((A₁(A₂A₃))((A₄A₅)A₆))')),
 s('Audit the cost','계산 비용 검산하기',
 'The two subproducts have shapes 30 × 5 and 5 × 25, so combining them costs 3,750 operations. For n matrices, the quadratic number of intervals and linear scan of splits give Θ(n³) time.',
 '두 부분 결과의 크기는 30 × 5와 5 × 25이므로 마지막 연산은 3,750회입니다. 행렬 n개에서 구간 수는 이차이고 각 구간의 split을 선형 조사해 Θ(n³)입니다.',
 formula('35·15·5 + 30·35·5 = 7,875')+formula('5·10·20 + 5·20·25 = 3,500')+formula('7,875 + 3,500 + 3,750 = 15,125')));
extend(6,
 s('Watch for ties during reconstruction','역추적 중 동률 주의하기',
 'For X = AB and Y = BA, either A or B is an LCS. Matching letters move diagonally. On a mismatch, a tie between the top and left permits either direction.',
 'X = AB, Y = BA에서 A와 B 모두 LCS입니다. 일치하면 대각선으로 이동합니다. 불일치하고 위와 왼쪽 값이 같으면 어느 방향도 가능합니다.',
 table(['','∅','B','A'],[['∅',0,0,0],['A',0,0,1],['B',0,1,1]],['mmm','m d','mdk'])+formula('L[2,2] = max(L[1,2], L[2,1])')));
extend(7,
 s('Change the goal','목표 바꾸기',
 'Suppose the festival now rewards ticket value. Earliest finish selects A and C, worth 7 coins. Taking B alone pays 12. The exchange argument depended on counting shows equally.',
 '축제 보상을 입장권 가치로 바꿉니다. 가장 빠른 종료를 택하면 A와 C로 7코인을 얻지만 B 하나는 12코인입니다. 이전 exchange argument는 모든 공연의 가치가 같다는 조건이 필요했습니다.',
 bars('Show times and values','공연 시각과 가치',[['A · 3',2,0],['B · 12',5,0],['C · 4',3,2]],5)+formula('3 + 4 < 12')));
extend(8,
 s('Follow a larger frequency queue','더 큰 빈도 queue 따라가기',
 'After each merge, reinsert the combined node in order. The total bit cost equals the sum of all merged weights because a merge adds one bit to each leaf below it.',
 '병합마다 새 노드를 정렬된 위치에 다시 넣습니다. 병합은 하위 모든 leaf에 1비트씩 더하므로 전체 비트 비용은 병합된 무게의 합과 같습니다.',
 lane('First queue','첫 queue',[5,9,12,13,16,45],'kk')+lane('After two merges','두 번 병합 후',[14,16,25,45],'kk')+formula('14 + 25 + 30 + 55 + 100 = 224')));
extend(9,
 s('Compare with a capacity table','용량별 표와 비교하기',
 'For integer weights, let K[i,w] be the best value using the first i crystals and capacity w. Either skip item i or take it once and look up the remaining capacity in the previous row.',
 '정수 무게에서 K[i,w]는 앞의 수정 i개와 용량 w로 얻을 수 있는 최대 가치입니다. i를 제외하거나 하나만 담고 이전 행에서 남은 용량의 값을 찾습니다.',
 table(['kg',0,1,2,3,4,5],[['A',0,0,3,3,3,3],['+B',0,0,3,4,4,7],['+C',0,0,3,4,5,7],['+D',0,0,3,4,5,7]],['  d','     k','     d','     d'])+formula('K[2,5] = max(3, 4 + K[1,2])')));
extend(10,
 s('Count the bridges','다리 수 세기',
 'This undirected lake has eight islands. Add the vertex degrees and divide by two. A spanning tree needs exactly seven edges. Which bridges could you remove while preserving connectivity?',
 '무방향 호수에 여덟 섬이 있습니다. 각 degree의 합을 2로 나누면 edge 수가 됩니다. Spanning tree에는 일곱 edge가 필요합니다. 연결을 유지하면서 어떤 다리를 제거할 수 있나요?',
 rail([],-1,'',null,'',false)+
 lane('Degrees in r … y order','r부터 y까지의 degree',[2,2,3,2,1,3,4,1],'ddkdmdkm')));
extend(11,
 s('Explain why the queue works','Queue가 작동하는 이유 설명하기',
 'Discover a neighbor when enqueuing it. The FIFO rule processes every island at distance d before any at distance d + 1. A shorter path would have exposed the neighbor earlier.',
 '이웃을 queue에 넣을 때 발견 표시를 합니다. FIFO는 거리 d의 모든 섬을 d + 1의 섬보다 먼저 처리합니다. 더 짧은 경로가 있었다면 그 이웃을 먼저 발견했을 것입니다.',
 code(['for v in V set d[v] ← ∞','d[s] ← 0','Q ← [s]','while Q is not empty','  v ← dequeue(Q)','  for w in adj[v]','    if d[w] = ∞','      d[w] ← d[v] + 1','      parent[w] ← v','      enqueue(Q, w)'],7)));
extend(12,
 s('Classify non-tree edges','tree 바깥 edge 분류하기',
 'In a directed graph, an extra edge from A to its descendant D is a forward edge if it did not discover D. An edge from C to the finished sibling B is a cross edge.',
 '방향 그래프에서 A에서 자손 D로 가는 추가 edge가 D를 처음 발견하지 않았다면 forward edge입니다. C에서 이미 종료한 형제 B로 가는 edge는 cross edge입니다.',
 table(['','d','f'],[['A',1,8],['B',2,5],['D',3,4],['C',6,7]],['kk','dd','dd','mm'])+formula('1 < 3 < 4 < 8     ·     5 < 6')));
extend(13,
 s('An extra rule changes the choices','새 제약이 순서를 바꾸는 경우',
 'The rain starts. Put on your shoes before the long coat. The shirt and the socks may still come first. After choosing both you must now put on the shoes before the coat.',
 '비가 내려 긴 외투보다 신발을 먼저 착용합니다. 셔츠나 양말은 여전히 먼저 골라도 됩니다. 두 가지를 입었다면 이제 외투보다 신발을 먼저 신어야 합니다.',
 network([[108,40,'Shirt','d',35],[362,40,'Socks','d',35],[108,171,'Coat','',35],[362,171,'Shoes','k',35]],[[0,2,'d'],[1,3,'d'],[3,2,'k']],true)));
extend(14,
 s('Read a low-link value','low-link 값 읽기',
 'For a non-root DFS vertex v in an undirected graph, a child w with low[w] ≥ discovery[v] cannot reach a strict ancestor of v without passing through v. Removing v then separates that subtree.',
 '무방향 DFS에서 root가 아닌 v의 child w에 대해 low[w] ≥ discovery[v]이면 w의 subtree에서 v를 거치지 않고 v보다 위의 조상으로 올라갈 수 없습니다. v를 없애면 그 subtree가 분리됩니다.',
 network([[70,55,'A'],[202,55,'B','k'],[385,55,'C','d'],[296,178,'D','d']],[[0,1],[1,2,'d'],[2,3,'d'],[3,1,'k']],false)+formula('low[C] = 2 = discovery[B]')));
extend(15,
 s('Justify a light edge','가벼운 edge를 선택할 근거',
 'Consider a cut respected by the current forest. If a minimum spanning tree containing the forest omits a lightest crossing edge, adding it makes a cycle. Remove another crossing edge on that cycle. The cost cannot increase.',
 '현재 forest의 edge가 가로지르지 않는 cut을 봅니다. Forest를 포함하는 MST에 가장 가벼운 횡단 edge가 없다면 이를 더해 cycle을 만듭니다. 같은 cycle의 다른 횡단 edge를 제거하면 비용은 증가하지 않습니다.',
 rail([2],4,'sw')+formula('w(w,x) = 3 ≤ min(5, 7)')));
extend(16,
 s('Relax edges in repeated rounds','여러 차례 edge 완화하기',
 'In a directed network, Bellman–Ford scans all edges up to V − 1 rounds. When no reachable negative cycle exists, a shortest simple path needs at most V − 1 edges. A further improvement indicates a reachable negative cycle.',
 '방향 네트워크에서 Bellman–Ford는 전체 edge를 최대 V − 1회 순회합니다. 도달 가능한 음수 cycle이 없다면 단순 최단 경로의 edge는 최대 V − 1개입니다. 그 이후에도 개선된다면 도달 가능한 음수 cycle입니다.',
 network([[54,156,'A'],[240,33,'B','k'],[426,156,'C']],[[0,1,'d',5],[1,2,'d','−4'],[0,2,'',3]],true,192)+formula('d[C] ← min(3, 5 − 4) = 1')),
 s('Take a shortcut on a DAG','DAG에서 더 빠르게 처리하기',
 'On a DAG, process vertices in topological order. Each vertex sees all its incoming relaxations before it sends any forward. Negative edges are allowed, and the total work is Θ(V + E).',
 'DAG는 위상 순서로 처리합니다. 각 vertex는 들어오는 edge의 모든 relaxation을 마친 뒤 다음 vertex로 전달합니다. 음수 edge도 허용되며 시간은 Θ(V + E)입니다.',
 code(['for v in V set d[v] ← ∞','d[s] ← 0','for u in topological_order(G)','  for (u, v) in outgoing[u]','    if d[u] + w[u,v] < d[v]','      d[v] ← d[u] + w[u,v]','      parent[v] ← u'],2)));
extend(17,
 s('Keep k on the outside','k를 가장 바깥에 두기',
 'At the end of phase k, every entry permits intermediate vertices from 1 to k. The next phase depends on the entire previous phase. Assume no negative cycles.',
 'k단계가 끝나면 모든 항목이 1부터 k까지의 중간 vertex를 허용합니다. 다음 단계는 이전 단계 전체에 의존합니다. 음수 cycle이 없다고 가정합니다.',
 code(['D ← direct_costs','for k = 1 … n','  for i = 1 … n','    for j = 1 … n','      via ← D[i,k] + D[k,j]','      D[i,j] ← min(D[i,j], via)'],1)));
extend(18,
 s('Why building a heap is linear','heap 구성 시간이 선형인 이유',
 'Start heapify at the last internal node and work upward. Most nodes are close to the leaves. For a perfect 15-node tree, at most eleven downward steps are needed across all repairs.',
 '마지막 내부 노드부터 위로 heapify합니다. 대부분의 노드는 leaf와 가깝습니다. 노드 15개의 perfect tree에서는 전체 복구에 최대 11번 내려갑니다.',
 table(['h','Nₕ','h × Nₕ'],[[0,8,0],[1,4,4],[2,2,4],[3,1,3]],['mm','dd','dd','kk'])+formula('4 + 4 + 3 = 11')));
extend(19,
 s('Measure comparisons by pairs','쌍별 비교 횟수 세기',
 'With distinct keys and a uniform random pivot, ranks i and j are compared exactly when the first pivot in their rank interval is an endpoint. That probability is 2 divided by the interval length.',
 '서로 다른 key와 균등한 무작위 pivot에서 rank i와 j는 그 구간에서 처음 선택한 pivot이 양 끝 중 하나일 때만 비교됩니다. 확률은 2를 구간 길이로 나눈 값입니다.',
 lane('Ranks 2 and 6','rank 2와 6',[1,2,3,4,5,6,7],'mkdddkm')+formula('Pr(2,6) = 2 / (6 − 2 + 1) = 2/5')));
extend(20,
 s('Sort one digit at a time','한 자릿수씩 정렬하기',
 'Least-significant-digit radix sort first orders the ones digits. A stable pass over the tens preserves the order of equal tens. With d passes and base b, counting sort takes Θ(d(n + b)) total time.',
 'LSD radix sort는 일의 자리부터 정렬합니다. 십의 자리를 stable하게 정렬하면 같은 십의 자리 안에서 순서가 유지됩니다. d회, 기수 b의 counting sort는 총 Θ(d(n + b))입니다.',
 lane('Orders','주문',[42,31,44,23,12])+lane('Ones','일의 자리',[31,42,12,23,44],'mkkmm')+lane('Tens','십의 자리',[12,23,31,42,44],'mmmdd')),
 s('Choose the right assumptions','적절한 가정 고르기',
 'Bucket sort distributes values by range, sorts each bucket and concatenates. With independent uniform inputs and n equal-width buckets, expected time is linear. If everything lands in one bucket, the local sorting cost dominates.',
 'Bucket sort는 값의 범위별로 나누고 각 bucket을 정렬한 뒤 합칩니다. 독립 균등 분포와 n개의 동일 폭 bucket이면 기대 시간이 선형입니다. 한 bucket에 모두 들어가면 그 안의 정렬 비용이 지배합니다.',
 lane('Values','값',[0.8,0.35,0.65,0.3])+lane('Four buckets','네 개의 bucket',['∅','.30, .35','.65','.80'],'mkdd')));
extend(21,
 s('Fix a red uncle','빨간 uncle 처리하기',
 'If a new red node has a red parent and a red uncle, recolor both adults black and the grandparent red. Continue the check at the grandparent. If it is the root, color it black.',
 '새 빨간 노드의 parent와 uncle이 모두 빨간색이면 둘을 검정, grandparent를 빨간색으로 바꿉니다. Grandparent부터 검사를 이어 갑니다. Root라면 검정으로 만듭니다.',
 network([[240,32,8,'d'],[120,111,4,'r'],[360,111,12,'r'],[64,199,2,'r']],[[0,1],[0,2],[1,3]],false,230)));
extend(22,
 s('Check a truth assignment','진릿값 배정 검증하기',
 'For this CNF formula, try x = true and y = false. The second clause fails. If y becomes true too, both clauses succeed. A proposed assignment can be checked by scanning its literals.',
 '이 CNF 식에서 x = true, y = false를 시도하면 두 번째 clause가 거짓입니다. y도 true라면 두 clause 모두 참입니다. 주어진 배정은 literal을 살펴보며 검증합니다.',
 formula('(x ∨ y) ∧ (¬x ∨ y)')+table(['x','y','C₁','C₂'],[['T','F','T','F'],['T','T','T','T']],[' dk',' dd'])));

// The festival changing room is a paper doll. A reversed dependency is marked
// on the wardrobe tag so the student can see which rule failed.
function festival(picks){
 const done=i=>picks.includes(i);
 const ready=(inside,outside)=>!done(outside)||done(inside)&&picks.indexOf(inside)<picks.indexOf(outside);
 const coat=done(1)&&ready(2,1),shoes=done(0)&&ready(3,0);
 const mood=(!ready(3,0)||!ready(2,1))?'M78 90 Q90 80 102 90':'M78 85 Q90 95 102 85';
 const kitten='<svg viewBox="0 0 480 258" role="img" aria-label="Festival wardrobe">'+
 '<g transform="translate(150 0)" fill="#f2cba1" stroke="#624536" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+
 '<ellipse fill="#d0d9bd" stroke="none" cx="90" cy="236" rx="76" ry="8"/>'+
 '<path d="M121 179 C165 193 180 167 164 148 Q172 139 183 153 C210 202 155 217 118 200Z"/>'+
 '<path d="M53 169L52 226Q70 239 80 225L85 182H95L104 226Q114 238 128 225L127 165Z"/>'+
 (done(3)?'<g fill="#efdfb0"><path d="M49 194L84 193 80 227Q65 241 50 227Z M99 193L130 194 129 227Q112 240 103 227Z"/><path d="M50 199L82 198M102 198L129 199" stroke="#9f674d"/></g>':'')+
 (shoes?'<g class="alc-active-node"><path fill="#955d49" d="M49 211Q62 217 83 210L84 231Q68 243 31 234Q25 220 49 211Z M131 211Q118 217 97 210L96 231Q112 243 149 234Q155 220 131 211Z"/><path fill="none" stroke="#f0d297" d="M49 216L58 223M131 216L122 223"/></g>':'')+
 '<path d="M59 97Q26 106 16 145Q9 172 32 160L46 143 43 182Q90 205 137 182L134 143 148 160Q171 172 164 145Q154 106 121 97Z"/>'+
 (done(2)?'<path class="alc-active-node" fill="#ffefa6" d="M54 98L32 115 15 140 38 153 49 138 43 183Q90 197 137 183L131 138 142 153 165 140 148 115 126 98ZM90 109V185"/>':'')+
 (coat?'<g class="alc-active-node"><path fill="#326e68" d="M58 102L32 113 14 144 37 158 46 143 34 193 81 198 88 135Z M122 102L148 113 166 144 143 158 134 143 146 193 99 198 92 135Z"/><path fill="#7fb4a1" d="M56 99L41 123 75 133 58 144 81 166 88 135Z M124 99L139 123 105 133 122 144 99 166 92 135Z"/><circle cx="111" cy="171" r="4" fill="#f9cb66"/></g>':'')+
 '<path d="M33 49L33 10 63 29Q90 21 117 29L147 10 147 49C180 125 0 125 33 49Z"/>'+
 '<path fill="#c27e66" stroke="none" d="M39 21L40 42 55 32Z M141 21L140 42 125 32Z"/>'+
 '<path d="M88 30L89 43 M77 29L78 39 M99 29L98 39" stroke="#b48260"/>'+
 '<g fill="#48372f"><ellipse cx="63" cy="62" rx="3" ry="5"/><ellipse cx="117" cy="62" rx="3" ry="5"/><path d="M85 73L95 73 90 77Z"/></g>'+
 '<path d="'+mood+'" fill="none"/><path d="M41 74H55 M125 74H139" stroke="#d78b74" stroke-width="5"/></g>'+
 '<g fill="#fef9e9" stroke="#a6906c">'+[0,1,2,3].map(i=>{
  const x=i===1||i===2?78:402,y=i<2?173:59,word=['Shoes','Coat','Shirt','Socks'][i],ko=['신발','외투','셔츠','양말'][i];
  const bad=i<2&&done(i)&&!(i===0?shoes:coat);
  return '<g data-ko="'+ko+'" transform="translate('+x+' '+y+')"><rect x="-51" y="-21" width="102" height="42" rx="14" fill="'+(bad?'#f9c4a2':done(i)?'#427668':'#fffdf1')+'"/><text y="1" fill="'+(done(i)&&!bad?'white':'#334c40')+'">'+word+(bad?' ?':done(i)?' ✓':'')+'</text></g>';
 }).join('')+'<path stroke-width="2.5" stroke="#946c49" d="M78 86v54m-6-8 6 8 6-8 M402 86v54m-6-8 6 8 6-8" fill="none"/></g></svg>';
 return kitten;
}
units[13].mission.preview=festival;
units[1].mission.preview=ids=>{
 const values=ids.map(i=>units[1].mission.items[i]);
 return units[1].mission.art+lane('Your shelf','나의 책장',values.concat(Array(5-ids.length).fill('·')),'d'.repeat(values.length));
};
units[20].mission.preview=ids=>{
 const values=ids.map(i=>units[20].mission.items[i]);
 return units[20].mission.art+lane('Pickup order','수령 순서',values.concat(Array(4-ids.length).fill('·')),'d'.repeat(values.length));
};
