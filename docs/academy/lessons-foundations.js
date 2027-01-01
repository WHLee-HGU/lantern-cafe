import {lab,field,keys,integers,integer,letters,indices,marks,swap,sum,costs,lane,formula,columns,table,grid,tip,line} from './lessons-tools.js';

// Every step captures the state before further mutation. No timers or DOM
// dependencies here: examples can be projected, replayed, or tested in Node.
const contract=lab('Check a sorting contract','정렬 결과 검증하기',
 [field('Original keys','원래 key 목록'),field('Proposed result','검사할 출력')],
 [['3 1 3 2','1 2 3 3'],['3 1 3 2','1 2 3 4'],['3 1 3 2','1 3 2 3']],
 'Try a sorted output with the wrong duplicate. Which check fails first?',
 '중복 항목 하나만 바꿔서 정렬된 출력을 입력하세요. 어느 검사가 먼저 실패하나요?',
 ([a,b],step,end)=>{
  const x=integers(a,[1,10]),y=integers(b,[1,10]),stock=new Map();
  let ok=x.length===y.length;
  const view=(i=-1,bad=false)=>lane('Book cart','책 수레',x)+lane('Proposed shelf','정리한 책장',y,marks(y,j=>j===i?bad?'r':'k':j<i?'d':''))+
    (stock.size?lane('Remaining copies · key × count','남은 책 · key × 개수',[...stock].map(([k,v])=>k+'×'+v)):'');
  step(0,ok?'Both lists have the same length.':'Different lengths violate the contract.',ok?'두 목록의 길이가 같습니다.':'길이가 다르면 조건을 위반합니다.',view());
  if(ok){
   for(const v of x)stock.set(v,(stock.get(v)||0)+1);
   step(1,'Count every input key before reading the output.','출력을 보기 전에 각 입력 key의 개수를 셉니다.',view());
   for(let i=0;i<y.length;i++){
    const k=y[i];
    if(i&&k<y[i-1]){
     step(3,'An inversion appears at index '+i+'.','Index '+i+'에서 inversion이 발생합니다.',view(i,true));ok=false;break;
    }
    if(!stock.get(k)){
     step(4,'No unused copy of '+k+' remains.','사용할 수 있는 '+k+'이(가) 남아 있지 않습니다.',view(i,true));ok=false;break;
    }
    stock.set(k,stock.get(k)-1);
    step(5,'Use one copy of '+k+'. The checked prefix is ordered.',k+' 한 개를 사용합니다. 확인한 prefix는 정렬돼 있습니다.',view(i));
   }
  }
  if(ok)step(6,'Every book appears exactly as often as it should.','모든 책이 원래 개수대로 있습니다.',view(y.length));
  else step(7,'Reject this candidate. A single counterexample is enough.','이 후보를 기각합니다. 반례 하나면 충분합니다.',view());
  return end(`if |A| ≠ |B| then reject
count ← frequencies(A)
for i = 0 … |B|−1
  if i > 0 and B[i] < B[i−1] reject
  if count[B[i]] = 0 reject
  count[B[i]] ← count[B[i]] − 1
return ACCEPT
reject: return REJECT`,'O(n) expected · O(k) space',
   'With expected constant-time map operations, validation takes one pass over each list and k counters for k distinct keys.',
   'Map 연산이 평균 상수 시간이면 각 목록을 한 번씩 순회하고 서로 다른 key k개만큼 카운터를 둡니다.',ok);
 });

const insertion=lab('A stable insertion','안정적인 삽입 정렬',
 [keys,field('Shift rule','이동 조건',[['>','> key'],['≥','≥ key']])],
 [['27 4 21 38 1 12','>'],['3 1 3 2 3','≥'],['1 2 3 4 5 6','>']],
 'Give two books the same key. Does changing the comparison keep their original order?',
 '두 책에 같은 key를 주세요. 비교 조건을 바꿔도 원래 순서가 유지될까요?',
 ([raw,rule],step,end)=>{
  const a=integers(raw,[2,10]),id=indices(a.length);
  let shifts=0,checks=0;
  const frame=(line,en,ko,pos,prefix)=>{
   step(line,en,ko,columns(a,marks(a,i=>i===pos?'k':i<prefix?'d':''),id)+
    lane('Original positions','원래 위치',id,marks(id,i=>i===pos?'k':'m')),
    costs('Comparisons',checks,'Key 비교')+costs('Shifts',shifts,'이동'));
  };
  frame(0,'The first book is a sorted prefix.','첫 책만으로 정렬된 prefix가 됩니다.',0,1);
  for(let i=1;i<a.length;i++){
   let j=i;const key=a[i];
   frame(1,'Lift '+key+' from slot '+i+'.',i+'번 칸에서 '+key+'을(를) 꺼냅니다.',i,i);
   while(j>0){
    const left=a[j-1],move=rule==='>'?left>key:left>=key;
    checks++;
    frame(2,left+' '+rule+' '+key+'? '+(move?'Shift right.':'Stop here.'),left+' '+rule+' '+key+'? '+(move?'오른쪽으로 옮깁니다.':'여기서 멈춥니다.'),j,i+1);
    if(!move)break;
    swap(a,j-1,j);swap(id,j-1,j);shifts++;j--;
    frame(3,'Move the gap left. The gold book travels with the gap.','빈칸을 왼쪽으로 옮깁니다. 금색 책은 빈칸을 따라갑니다.',j,i+1);
   }
   frame(4,'Place '+key+' at index '+j+'. The prefix now has '+(i+1)+' keys.',key+'을(를) index '+j+'에 넣습니다. prefix 길이는 '+(i+1)+'입니다.',-1,i+1);
  }
  const stable=a.every((v,i)=>!i||v!==a[i-1]||id[i]>id[i-1]);
  frame(5,stable?'Sorted. Equal keys kept their order on this input.':'Sorted, but some equal keys changed places.',
   stable?'정렬됐습니다. 이 입력에서는 같은 key의 순서가 유지됐어요.':'정렬됐지만 같은 key끼리 순서가 바뀌었습니다.',-1,a.length);
  return end(`for i = 1 … n−1
  key ← A[i], j ← i
  while j > 0 and A[j−1] ${rule} key
    A[j] ← A[j−1], j ← j−1
  A[j] ← key
return A`,'Best Θ(n) · Worst Θ(n²)',
  'A strict comparison shifts once per inversion. At most n(n−1)/2 pairs can be inverted. The non-strict rule moves equal keys too, violating stability.',
  '엄격한 비교는 inversion마다 한 번 옮깁니다. 최대 n(n−1)/2쌍입니다. 등호가 있으면 같은 key도 이동하며 stability가 깨집니다.',{a,id,shifts,checks,stable});
 });

const growth=lab('Find a crossover','성장률 역전 지점 찾기',
 [field('Coefficient a · 1–64','계수 a · 1~64'),field('Cost comparison','비용 비교',[['n','a·n vs n²'],['log','a·n log₂ n vs n²'],['cube','a·n² vs n³']])],
 [['8','n'],['5','log'],['20','cube']],
 'When the input doubles, does the winner stay the same? Change a without changing the growth class.',
 '입력이 두 배로 커지면 더 빠른 쪽도 같을까요? 성장 차수는 고정하고 계수만 바꾸세요.',
 ([raw,kind],step,end)=>{
  const a=integer(raw,1,64),f=n=>a*n*(kind==='log'?Math.log2(n):kind==='cube'?n:1),g=n=>n*n*(kind==='cube'?n:1);
  const label=kind==='n'?a+'n':kind==='log'?a+'n log₂ n':a+'n²',other=kind==='cube'?'n³':'n²';
  const rows=[];
  let first;
  for(let n=2;n<=2048;n*=2){
   const small=f(n)<g(n),equal=f(n)===g(n);if(small&&first==null)first=n;
   rows.push([n,f(n),g(n),(f(n)/g(n)).toFixed(3)]);
   const points=fn=>rows.map(([v],j)=>(25+43*j)+','+(192-5.4*Math.log2(fn(v)))).join(' ');
   const chart='<svg viewBox="0 0 480 215" role="img" aria-label="log₂ n · log₂ cost"><path fill="none" stroke="#87998a" d="M25 8V194H470"/>'+
    [f,g].map((fn,i)=>'<polyline points="'+points(fn)+'" fill="none" stroke="'+(i?'#b06c32':'#206156')+'" stroke-width="4"/><circle fill="'+(i?'#b06c32':'#206156')+'" r="6" cx="'+(25+43*(rows.length-1))+'" cy="'+(192-5.4*Math.log2(fn(n)))+'"/>').join('')+
    '<text x="250" y="207" fill="#435956">log₂ n</text></svg>';
   step(n===2?0:small?3:equal?2:1,equal?'Both costs agree at n = '+n+'.':(small?label:other)+' is cheaper at n = '+n+'.',
    'n = '+n+'에서 '+(equal?'두 비용이 같습니다.':(small?label:other)+'의 비용이 작습니다.'),
    chart+table(['n',label,other,'f / g'],rows.slice(-3),rows.slice(-3).map(([k])=>f(k)<g(k)?'d  ':f(k)>g(k)?' k ':'dd ')),
    costs('First sampled f < g',first??'—','처음 관찰된 f < g')+costs('Log scales','x, y','로그 축'));
  }
  return end(`for n = 2, 4, 8, …, 2048
  if f(n) > g(n): mark g
  if f(n) = g(n): mark a tie
  if f(n) < g(n): mark f`,'f(n) / g(n) → 0',
   'A finite trace suggests a pattern, not a bound. The ratio is '+(kind==='log'?'a log₂(n)/n':'a/n')+', which tends to zero. Thus f grows strictly more slowly, regardless of any fixed positive a.',
   '유한한 관찰만으로 점근적 상한을 증명할 수 없습니다. 비율 '+(kind==='log'?'a log₂(n)/n':'a/n')+'은 0으로 수렴하므로 양의 상수 a와 상관없이 f의 성장이 더 느립니다.',rows);
 });

const recur=lab('Balance a recurrence tree','Recurrence tree의 균형',
 [field('Branches a · 1–4','분기 수 a · 1~4'),field('Height h · 1–8','높이 h · 1~8'),field('Local cost','지역 비용',[['0','1'],['1','n'],['2','n²']])],
 [['2','4','1'],['3','5','1'],['2','6','2']],
 'Compare consecutive levels. Will the work accumulate at the root, the leaves, or equally across levels?',
 '인접한 level을 비교하세요. 비용이 root 또는 leaf에 몰릴까요, 매 level 동일할까요?',
 ([ra,rh,rp],step,end)=>{
  const a=integer(ra,1,4),h=integer(rh,1,8),p=+rp,n=2**h,r=a/2**p,rows=[];
  let total=0;
  for(let i=0;i<=h;i++){
   const nodes=a**i,size=n/2**i,cost=nodes*size**p;total+=cost;rows.push([i,nodes,size,cost]);
   step(i===h?3:i?2:0,'At depth '+i+', multiply '+nodes+' nodes by '+size**p+' work per node.',
   '깊이 '+i+'에서 '+nodes+'개 노드에 각 비용 '+size**p+'을(를) 곱합니다.',
   formula('T(n) = '+a+'T(n/2) + '+['1','n','n²'][p])+table(['i','aⁱ','n/2ⁱ','Σᵢ'],rows.slice(-5),rows.slice(-5).map(([k])=>k===i?'ddk':'mm ')),
   costs('Total work',total,'누적 비용')+costs('Level ratio',r,'이웃 level 비용 비율'));
  }
  const order=r<1?'Θ(n'+(p===2?'²':'')+')':r===1?['Θ(log n)','Θ(n log n)','Θ(n² log n)'][p]:'Θ(n^log₂('+a+'))';
  return end(`T(1) ← 1, n ← 2ʰ
for i = 0 … h
  level ← aⁱ · (n / 2ⁱ)^p
  total ← total + level`,order,
   'The ratio a/2ᵖ equals '+r+'. '+(r<1?'Costs shrink geometrically, so the root dominates.':r===1?'All h + 1 levels cost the same.':'Costs grow geometrically, so the leaves dominate.'),
   '비율 a/2ᵖ = '+r+'입니다. '+(r<1?'비용이 기하급수적으로 감소해 root 비용이 지배합니다.':r===1?'h + 1개 level의 비용이 같습니다.':'비용이 기하급수적으로 증가해 leaf 비용이 지배합니다.'),total);
 });

const fib=lab('Memoization versus recursion','Memoization과 재귀 비교',
 [field('Index n · 2–8','Index n · 2~8'),field('Method','방법',[['memo','Memoization'],['plain','Recursion'],['table','Tabulation']])],
 [['6','memo'],['6','plain'],['6','table']],
 'Count the calls to F(3). Why is the value always the same, even though the amount of work changes?',
 'F(3) 호출 횟수를 세세요. 작업량이 달라도 그 값은 왜 항상 같은가요?',
 ([v,mode],step,end)=>{
  const n=integer(v,2,8),cache=Array(n+1).fill('·'),stack=[],freq=Array(n+1).fill(0);let hits=0;
  const emit=(l,i,en,ko)=>step(l,en,ko,
   lane('Active calls','현재 호출 스택',stack.length?stack:['∅'],marks(stack,j=>j===stack.length-1?'k':'m'))+
   lane('Values · F(0) … F('+n+')','계산된 F 값',cache,marks(cache,(j,x)=>j===i?'k':x!=='·'?'d':''))+
   lane('Visits per index','Index별 방문 수',freq,marks(freq,j=>i===j?'k':'')),
   costs(mode==='table'?'Writes':'Calls',sum(freq),mode==='table'?'기록':'호출')+costs('Cache hits',hits,'캐시 적중'));
  function calc(i){
   stack.push(i);freq[i]++;emit(0,i,'Enter F('+i+').','F('+i+')에 진입합니다.');
   if(mode==='memo'&&cache[i]!=='·'){hits++;emit(1,i,'Reuse '+cache[i]+'. No child calls are needed.',cache[i]+'을(를) 재사용합니다. 하위 호출은 없습니다.');}
   else{
    cache[i]=i<2?i:calc(i-1)+calc(i-2);
    emit(i<2?2:4,i,i<2?'Base case.':'Both child calls have returned. Store '+cache[i]+'.',i<2?'Base case입니다.':'두 하위 호출이 끝났습니다. '+cache[i]+'을(를) 기록합니다.');
   }
   stack.pop();return cache[i];
  }
  if(mode==='table'){
   for(let i=0;i<=n;i++){
    freq[i]++;cache[i]=i<2?i:cache[i-1]+cache[i-2];
    emit(i<2?0:2,i,'Fill index '+i+' using only known values.','이미 아는 값으로 index '+i+'을(를) 채웁니다.');
   }
  }else calc(n);
  emit(mode==='table'?3:5,n,'Return F('+n+') = '+cache[n]+'.','F('+n+') = '+cache[n]+'을(를) 반환합니다.');
  return end(mode==='table'?`F[0], F[1] ← 0, 1
for i = 2 … n
  F[i] ← F[i−1] + F[i−2]
return F[n]`:`fib(i)
  ${mode==='memo'?'if known(i) return F[i]':'// recompute each visit'}
  if i < 2 return i
  a, b ← fib(i−1), fib(i−2)
  F[i] ← a+b
  return F[i]`,mode==='plain'?'Θ(φⁿ) calls':'Θ(n) time',
   'This counts arithmetic operations with fixed-size numbers. Memoization visits a linear number of edges in the dependency graph. Tabulation can keep only the last two values.',
   '고정 크기 수에서의 산술 연산을 셉니다. Memoization은 의존 그래프의 선형 개수 edge를 방문합니다. Tabulation은 최근 두 값만 남길 수 있습니다.',{result:cache[n],calls:sum(freq),hits});
 });

const chain=lab('Build an optimal matrix chain','최적 행렬 곱셈 순서 만들기',
 [field('Dimensions p · 3–7 entries','차원 p · 정수 3~7개')],
 [['30 35 15 5 10 20 25'],['10 30 5 60'],['5 5 5 5 5']],
 'At which split does the final multiplication become cheapest overall? Try equal dimensions to create ties.',
 '어느 split이 전체 비용을 최소화하나요? 차원을 같게 해서 동률을 만들어 보세요.',
 ([raw],step,end)=>{
  const p=integers(raw,[3,7],1,60),n=p.length-1,I=indices(n),head=I.map(i=>i+1);
  const m=I.map(i=>I.map(j=>i===j?0:null)),s=I.map(()=>Array(n));let checks=0;
  const draw=(i,j,k)=>grid(head,head,m,(r,c)=>r===i&&c===j?'k':(r===i&&c===k||r===k+1&&c===j)?'d':r>c?'m':'');
  step(0,'Single matrices cost zero. Fill the table one diagonal at a time.','행렬 한 개의 비용은 0입니다. 대각선 단위로 채웁니다.',draw(-1,-1,-1));
  for(let len=2;len<=n;len++)for(let i=0;i<=n-len;i++){
   const j=i+len-1;
   for(let k=i;k<j;k++){
    const mult=p[i]*p[k+1]*p[j+1],candidate=m[i][k]+m[k+1][j]+mult;
    const smaller=m[i][j]==null||candidate<m[i][j]; checks++;
    if(smaller){m[i][j]=candidate;s[i][j]=k}
    step(smaller?5:4,'Split A'+(i+1)+'…A'+(j+1)+' after A'+(k+1)+'. '+(smaller?'Record a better plan.':'Keep the previous split.'),
    'A'+(i+1)+'…A'+(j+1)+'을 A'+(k+1)+' 뒤에서 나눕니다. '+(smaller?'더 좋은 해를 기록합니다.':'이전 split을 유지합니다.'),
    draw(i,j,k)+formula(m[i][k]+' + '+m[k+1][j]+' + '+p[i]+'·'+p[k+1]+'·'+p[j+1]+' = '+candidate),
    costs('Candidates',checks,'후보 수')+costs('Best split',s[i][j]+1,'최적 분할'));
   }
  }
  function reconstruct(i,j){
   if(i===j)return 'A'+(i+1);
   const k=s[i][j],expr='('+reconstruct(i,k)+' '+reconstruct(k+1,j)+')';
   step(6,'Read split '+(k+1)+' to recover this subproduct.','Split '+(k+1)+'로 부분 곱을 복원합니다.',draw(i,j,k)+formula(expr),costs('Cost',m[i][j],'비용'));return expr;
  }
  const expr=reconstruct(0,n-1);
  return end(`m[i,i] ← 0
for length = 2 … n
  for interval [i,j] of this length
    for k = i … j−1
      q ← m[i,k]+m[k+1,j]+pᵢ₋₁pₖpⱼ
      if q improves: save q and k
recover plan from saved splits`,'Θ(n³) time · Θ(n²) space',
   'An optimal product must use optimal plans for both subchains. Otherwise, replacing a subplan would reduce the total while preserving dimensions. There are n(n−1)(n+1)/6 candidates.',
   '최적 곱에서 좌우 부분 곱도 최적입니다. 그렇지 않으면 더 싼 부분 곱으로 차원을 유지하며 비용을 줄일 수 있습니다. 후보 수는 n(n−1)(n+1)/6입니다.',{cost:m[0][n-1],expr,checks});
 });

const lcs=lab('Recover a common subsequence','최장 공통 부분 수열 복원하기',
 [field('X · up to 8 letters','X · 영문 8자 이내'),field('Y · up to 8 letters','Y · 영문 8자 이내'),field('Tie','동률 처리',[['↑','↑'],['←','←']])],
 [['BDCABA','ABCBDAB','↑'],['AB','BA','↑'],['AB','BA','←']],
 'Switch the traceback tie rule without changing the strings. Can the letters change while the length stays fixed?',
 '문자열은 고정하고 역추적 동률 처리만 바꾸세요. 길이가 같아도 답의 글자가 달라지나요?',
 ([sx,sy,tie],step,end)=>{
  const x=letters(sx),y=letters(sy),m=x.length,n=y.length;
  const d=indices(m+1).map(i=>indices(n+1).map(j=>i*j?null:0)),path=new Set();
  const draw=(i,j,pi=-1,pj=-1)=>grid(['∅',...x],['∅',...y],d,(a,b)=>a===i&&b===j?'k':a===pi&&b===pj||path.has(a+','+b)?'d':a*b?'':'m');
  step(0,'The empty prefix shares zero letters with any string.','빈 prefix와 어떤 문자열의 공통 길이도 0입니다.',draw(0,0));
  const move=(i,j)=>x[i-1]===y[j-1]?'↖':d[i-1][j]===d[i][j-1]?tie:d[i-1][j]>d[i][j-1]?'↑':'←';
  const before=(a,b,w)=>[w==='←'?a:a-1,w==='↑'?b:b-1];
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++){
   const w=move(i,j),[a,b]=before(i,j,w),match=w==='↖';
   d[i][j]=d[a][b]+Number(match);
   step(match?2:3,match?'Match '+x[i-1]+'. Add one to the diagonal.':'Different letters. Take the larger neighbor, following '+w+'.',
    match?x[i-1]+' 일치. 대각선 값에 1을 더합니다.':'글자가 달라 '+w+' 방향의 큰 값을 택합니다.',
    draw(i,j,a,b),costs('Cell',i+', '+j,'현재 칸')+costs('Length',d[i][j],'길이'));
  }
  let i=m,j=n,answer='';
  while(i&&j){
   const w=move(i,j);path.add(i+','+j);
   if(w==='↖')answer=x[i-1]+answer;
   const [a,b]=before(i,j,w);
   step(4,'Trace '+w+'. '+(w==='↖'?'Prepend the matched letter.':'Skip a letter.'),w+' 역추적. '+(w==='↖'?'일치한 글자를 앞에 넣습니다.':'한 글자를 건너뜁니다.'),
    draw(i,j,a,b),costs('Suffix',answer||'∅','복원한 뒷부분'));
   i=a;j=b;
  }
  step(5,'The recovered sequence has '+answer.length+' letters.','복원된 수열의 길이는 '+answer.length+'입니다.',draw(i,j)+formula('LCS = '+(answer||'∅')));
  return end(`L[0,j] ← L[i,0] ← 0
for i = 1 … m, j = 1 … n
  match: L[i,j] ← 1 + L[i−1,j−1]
  else: max(L[i−1,j], L[i,j−1])
trace back from (m,n)
return matched letters in order`,'Θ(mn) time · Θ(mn) table',
   'Traceback needs at most m+n moves. Saving just two rows gives a linear-space length calculation, but this particular traceback needs the earlier rows.',
   '역추적은 최대 m+n번 이동합니다. 두 행만 저장하면 선형 공간에 길이를 구하지만 여기서 사용하는 역추적에는 앞 행이 필요합니다.',answer);
 });
export const foundations=[contract,insertion,growth,recur,fib,chain,lcs];
