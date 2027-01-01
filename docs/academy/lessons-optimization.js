import {lab,field,integers,integer,indices,marks,sum,costs,lane,formula,network,table,line,fail,aToZ,output} from './lessons-tools.js';

const cash=lab('The festival till','축제 시장의 거스름돈',
 [field('Denominations','동전 종류'),field('Change · 1–99','거스름돈 · 1~99')],
 [['50 25 10 5 1','74'],['1 3 4','6'],['3 4','6']],
 'Can largest-first use too many coins, or even get stuck when exact change exists? Compare it with an optimal plan.',
 '가장 큰 동전부터 고르면 너무 많이 쓰거나, 정답이 있어도 실패할 수 있을까요? 최적해와 비교합니다.',
 ([raw,amount],step,end)=>{
  const coins=[...new Set(integers(raw,[2,7],1,99))].sort((a,b)=>b-a),n=integer(amount,1,99);
  const greedy=coins.map(()=>0),optimal=coins.map(()=>0),dp=Array(n+1).fill(Infinity),via=[];
  let left=n;
  function cashRow(en,ko,counts,hot){
   return lane(en,ko,coins.map((c,i)=>c+'×'+counts[i]),marks(coins,i=>i===hot?'k':counts[i]?'d':''));
  }
  step(0,'Each denomination has unlimited supply. Predict the first coin.','동전 수는 무제한입니다. 첫 동전을 예측하세요.',lane('Coins','동전',coins)+formula('Σ = '+n));
  for(let i=0;i<coins.length&&left;i++){
   const value=coins[i],count=greedy[i]=Math.floor(left/value);left-=count*value;
   step(1,'Take '+count+' of value '+value+'. '+left+' remains.',value+' 동전을 '+count+'개 고르면 '+left+'이(가) 남습니다.',
    cashRow('Largest first','큰 동전부터',greedy,i)+formula(n+' − '+(n-left)+' = '+left),costs('Coins',sum(greedy),'동전 수'));
  }
  dp[0]=0;
  step(2,left?'Largest-first got stuck. Check if a different plan succeeds.':'An exact payment. Now test whether it uses the fewest coins.',
   left?'Greedy가 멈췄습니다. 다른 계획으로 성공할 수 있는지 확인합니다.':'정확한 금액입니다. 동전 수도 최소인지 확인합니다.',
   cashRow('Largest first','큰 동전부터',greedy)+formula('D[0] = 0'));
  for(let k=1;k<=n;k++){
   for(const c of coins)if(c<=k&&dp[k-c]+1<dp[k]){dp[k]=dp[k-c]+1;via[k]=c}
   // Small instances expose every cell. Large ones group consecutive cells.
   if(k<=7||k%6===0||k===n){
    const start=Math.max(0,k-6);
    step(4,'For amount '+k+', try each possible last coin.','금액 '+k+'에서 마지막 동전 후보를 하나씩 검사합니다.',
     table(['x',...indices(k-start+1).map(v=>v+start)],[['D',...dp.slice(start,k+1).map(output)]],[' '.repeat(k-start)+'k'])+
     formula('D['+k+'] = '+(via[k]?'1 + D['+(k-via[k])+'] = '+dp[k]:'∞')));
   }
  }
  if(Number.isFinite(dp[n]))for(let v=n;v>0;v-=via[v])optimal[coins.indexOf(via[v])]++;
  const count=left?Infinity:sum(greedy),best=dp[n];
  step(5,!Number.isFinite(best)?'No exact payment exists.':count===best?'Greedy is optimal here. Can you break it with another example?':'A different payment beats greedy.',
   !Number.isFinite(best)?'정확한 지불 방법이 없습니다.':count===best?'이번에는 greedy가 최적입니다. 반례를 만들 수 있나요?':'다른 지불 방법이 greedy보다 낫습니다.',
   cashRow('Greedy','Greedy',greedy)+cashRow('Optimal','최적해',optimal),
   costs('Greedy',output(count),'Greedy 개수')+costs('Optimal',output(best),'최소 개수'));
  return end(`sort denominations descending
take ⌊remaining / coin⌋ of each
D[0] ← 0, D[1..n] ← ∞
for amount x = 1 … n
  D[x] ← min(1 + D[x−c]) for c ≤ x
trace back through chosen coins`,'Greedy O(k) after sorting · DP O(kn)',
   'The optimal solution has a final coin c. Its prefix must be optimal for x−c. Trying every feasible c proves the recurrence. An unreachable value stays infinite.',
   '최적해의 마지막 동전 c를 제외한 부분은 x−c의 최적해여야 합니다. 가능한 c를 모두 고려하면 recurrence가 증명됩니다. 불가능한 값은 ∞로 남습니다.',{count,best});
 });

const encoding=lab('Grow a prefix tree','Prefix tree 만들기',
 [field('Frequencies · 2–6 symbols','문자 2~6개의 빈도'),field('Break ties','동률 처리',[['early','Oldest'],['late','Newest']])],
 [['45 13 12 16 9 5','early'],['1 1 1 1 2','late'],['1 2 4 8 16','early']],
 'Try changing just the tie rule. Which changes, the bit strings, the total cost, or both?',
 '동률 처리만 바꾸세요. 비트열과 총비용 중 무엇이 달라지나요?',
 ([raw,rule],step,end)=>{
  const freq=integers(raw,[2,6],1,50),queue=freq.map((w,i)=>({i,w,key:aToZ[i]}));
  let next=queue.length,total=0;
  const sort=()=>queue.sort((a,b)=>a.w-b.w||(a.i-b.i)*(rule==='early'?1:-1));
  const row=()=>lane('Priority queue · minimum first','Priority queue · 최솟값부터',queue.map(o=>(o.key??'•')+' '+o.w),marks(queue,i=>i<2?'k':'m'));
  sort();step(0,'Each symbol starts as a leaf. Pull the two lightest nodes.','각 문자는 처음에 leaf입니다. 가장 가벼운 두 노드를 꺼냅니다.',row());
  while(queue.length>1){
   const a=queue.shift(),b=queue.shift(),w=a.w+b.w,parent={i:next++,w,a,b};total+=w;
   step(2,'Join weights '+a.w+' and '+b.w+'. Each leaf below them gains a bit.','가중치 '+a.w+'와 '+b.w+'를 합칩니다. 아래의 각 leaf에 1비트씩 추가됩니다.',
    network([[240,40,w,'k',30],[113,154,(a.key??'•')+' '+a.w,'d',33],[367,154,(b.key??'•')+' '+b.w,'d',33]],[[0,1,'d',0],[0,2,'d',1]],false,192),
    costs('Bits so far',total,'누적 비트 수'));
   queue.push(parent);sort();
   step(3,queue.length===1?'Only the root remains.':'Reinsert the parent before choosing another pair.',
    queue.length===1?'Root만 남았습니다.':'새 parent를 다시 넣은 뒤 다음 두 개를 고릅니다.',row());
  }
  const codes=[],nodes=[],edges=[];let col=0;
  function draw(node,path){
   const j=nodes.length;nodes.push([0,28+path.length*71,node.key??node.w,node.key?'d':'',22]);
   if(node.key){nodes[j][0]=(col+++.5)*480/freq.length;codes[node.i]=path}
   else{
    const left=draw(node.a,path+'0'),right=draw(node.b,path+'1');
    nodes[j][0]=(nodes[left][0]+nodes[right][0])/2;
    edges.push([j,left,'d'],[j,right,'d']);
   }
   return j;
  }
  draw(queue[0],'');const depth=Math.max(...codes.map(x=>x.length));
  const diagram=network(nodes,edges,false,56+depth*71);
  function codebook(last){
   const data=codes.map((code,i)=>i<=last?code:'·'),hot=marks(codes,i=>i===last?'k':'');
   return diagram+table(['',...freq.map((_,i)=>aToZ[i])],[['f',...freq],['bits',...data],
    ['cost',...freq.map((f,i)=>i<=last?f*codes[i].length:'·')]], [hot,hot,hot]);
  }
  for(let i=0;i<codes.length;i++)step(4,'Trace '+aToZ[i]+'. Turn left for 0 and right for 1.','문자 '+aToZ[i]+'의 경로에서 왼쪽은 0, 오른쪽은 1입니다.',
   codebook(i)+formula(aToZ[i]+' = '+codes[i]+'  ·  '+freq[i]+' × '+codes[i].length+' = '+freq[i]*codes[i].length));
  step(5,'The cost equals the sum of all merged weights.','모든 병합 가중치의 합과 비용이 같습니다.',
   codebook(codes.length),
   costs('Huffman',total+' bits','Huffman 비트 수')+costs('Fixed length',Math.ceil(Math.log2(freq.length))*sum(freq)+' bits','고정 길이 비트 수'));
  return end(`Q ← min-heap of frequencies
while |Q| > 1
  a, b ← popMin(Q), popMin(Q)
  insert(Q, parent(a,b,a.w+b.w))
label left 0, right 1
cost ← Σ frequency × depth`,'O(k log k) with a min-heap',
   'Two least-frequent symbols can be siblings at maximum depth in some optimal tree. Contract them and solve the smaller instance. The demonstration sorts a short queue to display all its entries.',
   '최적 트리 중에는 빈도가 가장 낮은 두 문자가 가장 깊은 형제인 경우가 있습니다. 이 둘을 합쳐 더 작은 문제를 풉니다. 데모는 모든 항목을 보이기 위해 작은 queue를 정렬합니다.',{codes,total});
 });

const knapsack=lab('Search the cargo hold','화물칸 최적화',
 [field('Weights','무게'),field('Values','가치'),field('Capacity','용량')],
 [['2 5 10 5','40 30 50 10','16'],['2 3 4 5','3 4 5 6','5'],['10 20 30','60 100 120','50']],
 'Can picking the greatest value per kilogram miss the optimum? Test the third example and watch the fractional upper bounds.',
 'kg당 가치가 큰 것부터 담으면 최적해를 놓칠까요? 세 번째 예에서 fractional upper bound를 살펴보세요.',
 ([a,b,c],step,end)=>{
  const w=integers(a,[2,6],1,60),v=integers(b,[w.length,w.length],1,150),cap=integer(c,1,99);
  const items=w.map((weight,i)=>({weight,value:v[i],i})).sort((x,y)=>y.value*x.weight-x.value*y.weight);
  const view=p=>table(['',...items.map(o=>aToZ[o.i])],[['kg',...items.map(o=>o.weight)],['★',...items.map(o=>o.value)],['±',...items.map((o,i)=>p[i]??'·')]],['','',marks(items,(i)=>p[i]==='+'?'d':p[i]==='−'?'r':'')]);
  function bound(node){
   let left=cap-node.weight,best=node.value;
   for(const o of items.slice(node.path.length)){
    if(left<=0)break;
    best+=o.value*Math.min(1,left/o.weight);left-=o.weight;
   }
   return best;
  }
  const root={path:'',weight:0,value:0},q=[root];root.top=bound(root);
  let best=root,visited=0,pruned=0;
  const meter=node=>costs('Best',best.value,'현재 최고 가치')+costs('Load',node.weight+'/'+cap,'무게')+costs('Upper bound',node.weight>cap?'—':Math.ceil(node.top*100)/100,'상한');
  step(0,'Order by value per kilogram. Fractions are allowed only when estimating a bound.','kg당 가치로 정렬합니다. 분할은 상한을 계산할 때만 허용합니다.',view(''),meter(root));
  while(q.length){
   q.sort((x,y)=>y.top-x.top);const p=q.shift();visited++;
   if(p.top<=best.value){pruned++;step(2,'The upper bound no longer beats the best feasible value. Prune.','상한이 현재 최고 가치를 넘을 수 없어 가지치기합니다.',view(p.path),meter(p));continue}
   const o=items[p.path.length];
   if(!o)continue;
   for(const include of [true,false]){
    const k={weight:p.weight+(include?o.weight:0),value:p.value+(include?o.value:0),path:p.path+(include?'+':'−')};k.top=bound(k);
    const fit=k.weight<=cap;
    if(fit&&k.value>best.value)best=k;
    const promising=fit&&k.top>best.value&&k.path.length<items.length;
    if(promising)q.push(k);else pruned++;
    step(fit?promising?5:4:3,(include?'Take ':'Skip ')+aToZ[o.i]+'. '+(!fit?'Over capacity.':promising?'Keep this branch in the queue.':'No further improvement is possible here.'),
     aToZ[o.i]+(include?' 포함. ':' 제외. ')+(!fit?'용량 초과입니다.':promising?'이 branch를 queue에 둡니다.':'여기서는 추가 개선이 불가능합니다.'),
     view(k.path)+formula('V = '+k.value+'   ·   |Q| = '+q.length),meter(k));
   }
  }
  const chosen=items.filter((o,i)=>best.path[i]==='+').map(o=>aToZ[o.i]);
  step(6,'No branch can improve the incumbent.','현재 최선보다 나은 branch가 남지 않았습니다.',view(best.path.padEnd(items.length,'−'))+formula('★ '+best.value+'   ·   '+(chosen.join(' + ')||'∅')),costs('Expanded or tested',visited,'꺼낸 노드')+costs('Stopped',pruned,'종료된 가지'));
  return end(`Q ← {root}, best ← 0
u ← remove highest bound in Q
if bound(u) ≤ best: skip
branch on taking next item
best ← max(best, feasible value)
queue only promising branches
return best when Q is empty`,'Up to 2ⁿ subsets',
   'The fractional optimum upper-bounds integer solutions because it permits every integer choice plus fractions. A feasible incumbent is a lower bound. The queue can still grow exponentially.',
   'Fractional optimum은 정수해와 분할 모두 허용해 정수 최적값의 상한입니다. 가능한 해의 값은 하한입니다. Queue는 여전히 지수적으로 커질 수 있습니다.',{value:best.value,chosen});
 });
export const optimization=[cash,encoding,knapsack];
