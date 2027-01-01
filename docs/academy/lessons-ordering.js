import {lab,field,keys,integers,integer,indices,marks,costs,lane,columns,formula,network,table,fail,swap,tip} from './lessons-tools.js';

const heapSort=lab('Ride the heap elevator','Heap 승강기 작동하기',
 [keys,field('Heap','Heap 방향',[['max','Max-heap'],['min','Min-heap']])],
 [['77 61 59 48 19 11 26 15 1 5','max'],['1 2 3 4 5 6 7','max'],['7 1 3 3 2 5','min']],
 'Choose the smaller child when repairing a min-heap. Which end of the output receives the smallest key?',
 'Min-heap의 복구에서는 작은 child를 고릅니다. 가장 작은 key는 출력의 어느 쪽에 놓일까요?',
 ([raw,kind],step,end)=>{
  const a=integers(raw,[2,10]),better=(i,j)=>kind==='max'?a[i]>a[j]:a[i]<a[j];
  let size=a.length,swaps=0;
  function show(l,focus,en,ko){
   const coords=a.slice(0,size).map((v,i)=>{
    const h=Math.floor(Math.log2(i+1)),offset=i+1-2**h;
    return [(offset+.5)*480/(2**h),27+65*h,v,focus.includes(i)?'k':'d',21];
   });
   const edges=indices(size-1).map(n=>[Math.floor(n/2),n+1,focus.includes(n+1)?'k':'']);
   step(l,en,ko,network(coords,edges,false,size>=8?253:size>=4?187:127)+
    lane('Active heap and sorted suffix','활성 heap과 정렬된 suffix',a,marks(a,i=>i>=size?'d':focus.includes(i)?'k':'m')),
    costs('Heap size',size,'Heap 크기')+costs('Swaps',swaps,'교환 수'));
  }
  function repair(i){
   while(2*i+1<size){
    let j=2*i+1;
    if(j+1<size&&better(j+1,j))j++;
    show(1,[i,j],'Compare parent '+a[i]+' and the preferred child '+a[j]+'.','부모 '+a[i]+'과 우선하는 자식 '+a[j]+'을 비교합니다.');
    if(!better(j,i))return;
    swap(a,i,j);swaps++;show(2,[i,j],'Swap. Continue only down this branch.','교환한 다음 이 갈래에서만 내려갑니다.');i=j;
   }
  }
  show(0,[],'Start at the last parent. Each leaf is already a heap.','마지막 부모에서 시작합니다. Leaf는 이미 heap입니다.');
  for(let i=Math.floor(size/2)-1;i>=0;i--)repair(i);
  show(3,[0],'The full heap is ready. The root is the next extraction.','Heap이 완성됐습니다. Root를 꺼낼 차례입니다.');
  while(size>1){
   const root=a[0];swap(a,0,--size);swaps++;
   show(4,[0],'Store '+root+' in its final slot. Repair the shortened heap.',root+'을(를) 최종 위치에 두고 축소된 heap을 복구합니다.');
   repair(0);
  }
  step(6,'One key remains. The entire array is ordered.','한 값만 남았습니다. 배열 전체가 정렬됐습니다.',columns(a,'d'.repeat(a.length)),costs('Swaps',swaps,'교환 횟수'));
  return end(`for i = ⌊n/2⌋−1 … 0: sift(i)
  j ← ${kind==='max'?'larger':'smaller'} child
  swap if needed and sift(j)
while size > 1
  swap root with last, shrink
  sift(0)
return A`,'Θ(n log n) worst case',
   'Bottom-up construction is linear because most nodes have small height. Subsequent extractions cost O(log n) each. The iterative repair uses constant extra space outside this visualization.',
   '높이가 낮은 노드가 많아 bottom-up 구성은 선형입니다. 이후의 추출 비용은 각각 O(log n)입니다. 시각화를 제외한 반복 복구는 상수 추가 공간을 사용합니다.',a);
 });

const quick=lab('Partition a parcel line','택배 분류선 나누기',
 [keys,field('Pivot','Pivot 선택',[['last','Last'],['first','First'],['middle','Middle']])],
 [['2 8 7 1 3 5 6 4','last'],['1 2 3 4 5 6 7 8','last'],['1 2 3 4 5 6 7 8','middle']],
 'Compare the final two samples. Why does the pivot rule change the recursion depth on the same sorted input?',
 '마지막 두 예를 비교하세요. 같은 정렬 입력에서 pivot 선택이 재귀 깊이에 어떤 영향을 주나요?',
 ([raw,rule],step,end)=>{
  const a=integers(raw,[2,10]),original=indices(a.length),fixed=new Set();
  let cmp=0,maxDepth=0;
  const change=(x,y)=>{swap(a,x,y);swap(original,x,y)};
  const frame=(l,lo,hi,pivot,i,scan,dep,en,ko)=>step(l,en,ko,
   columns(a,marks(a,j=>j===pivot?'k':fixed.has(j)?'d':j===scan?'r':j>=lo&&j<i?'d':'m'),original)+
   formula('['+lo+' … '+hi+']    ·    i = '+i+(scan>=0?'    ·    j = '+scan:'')),
   costs('Comparisons',cmp,'비교')+costs('Depth',dep,'깊이'));
  function sort(lo,hi,depth){
   if(lo>hi)return;
   maxDepth=Math.max(depth,maxDepth);
   if(lo===hi){fixed.add(lo);return}
   const p=rule==='last'?hi:rule==='first'?lo:Math.floor((lo+hi)/2);
   change(p,hi);
   const pivot=a[hi];let i=lo;
   frame(1,lo,hi,hi,i,-1,depth,'Move pivot '+pivot+' to the right boundary.',pivot+'을(를) 오른쪽 끝으로 옮깁니다.');
   for(let j=lo;j<hi;j++){
    const v=a[j];cmp++;
    const use=v<=pivot;
    if(use)change(i++,j);
    frame(use?3:2,lo,hi,hi,i,use?i-1:j,depth,v+(use?' ≤ ':' > ')+pivot+(use?'. Extend the small side.':'. Leave it on the large side.'),
      v+(use?' ≤ ':' > ')+pivot+(use?'. 작은 쪽을 늘립니다.':'. 큰 쪽에 둡니다.'));
   }
   change(i,hi);fixed.add(i);
   frame(4,lo,hi,i,i,-1,depth,'Fix the pivot at '+i+'. Exclude it from both recursive calls.',
    'Index '+i+'에 pivot을 확정하고 두 재귀 호출에서 제외합니다.');
   sort(lo,i-1,depth+1);sort(i+1,hi,depth+1);
  }
  frame(0,0,a.length-1,-1,0,-1,1,'Gold marks the pivot. Predict the first split.','금색이 pivot입니다. 첫 분할을 예측하세요.');
  sort(0,a.length-1,1);
  step(6,'Every pivot is fixed. Compare this count to n(n−1)/2.','모든 pivot의 위치가 확정됐습니다. 비교 수를 n(n−1)/2와 비교하세요.',
   columns(a,'d'.repeat(a.length),original),costs('Comparisons',cmp,'비교')+costs('Max depth',maxDepth,'최대 깊이'));
  return end(`sort(lo, hi): stop if lo ≥ hi
pivot → A[hi], i ← lo
for j = lo … hi−1
  if A[j] ≤ pivot: swap(i++, j)
swap(i, hi)
sort(lo,i−1), sort(i+1,hi)
return A`,'Θ(n²) worst case',
   'Uniformly random pivots give expected Θ(n log n) on distinct keys. The middle index is deterministic and does not guarantee a median. Equal keys can still cause one-sided partitions.',
   '서로 다른 key와 균등한 무작위 pivot에서는 기대 Θ(n log n)입니다. 가운데 index가 median을 보장하지 않습니다. 같은 key도 편향된 분할을 만들 수 있습니다.',{a,cmp,maxDepth});
 });

const count=lab('Stable sorting by digit','자릿수별 안정 정렬',
 [keys,field('Method','방법',[['count','Counting sort'],['radix','Radix sort']])],
 [['2 5 3 0 2 3 0 3','count'],['329 457 657 839 436 720 355','radix'],['51 31 50 30 31','radix']],
 'The small letter identifies arrival order. Why process the source from right to left when using end positions?',
 '작은 글자는 도착 순서입니다. 마지막 위치를 사용할 때 왜 입력을 오른쪽부터 처리하나요?',
 ([raw,kind],step,end)=>{
  const radix=kind==='radix';
  let a=integers(raw,[2,9],0,radix?999:9).map((key,i)=>({key,i}));
  const rounds=radix?String(Math.max(...a.map(v=>v.key))).length:1;
  const tag=o=>o?o.key+String.fromCharCode(97+o.i):'·';
  for(let r=0;r<rounds;r++){
   const digit=x=>Math.floor(x.key/10**r)%10;
   const b=Array(a.length).fill(null),c=Array(radix?10:Math.max(...a.map(digit))+1).fill(0);
   function frame(l,j,k,z,en,ko){
    step(l,en,ko,lane('Input · 10^'+r,'입력 · 10^'+r,a.map(tag),marks(a,i=>i===j?'k':'m'))+
     table(['d',...indices(c.length)],[['C',...c]],[marks(c,i=>k===i?'k':'')])+
     lane('Output','출력',b.map(tag),marks(b,(i,x)=>i===z?'k':x?'d':'')),costs('Pass',r+1+' / '+rounds,'회차'));
   }
   frame(0,-1,-1,-1,'Count the digit in position '+(r+1)+' from the right.','오른쪽에서 '+(r+1)+'번째 자릿수를 셉니다.');
   a.forEach((v,j)=>{const k=digit(v);c[k]++;frame(1,j,k,-1,'Increment bucket '+k+'.',k+'번 bucket의 값을 늘립니다.')});
   for(let i=1;i<c.length;i++){
    c[i]+=c[i-1];
    frame(2,-1,i,-1,c[i]+' keys have digit at most '+i+'.','자릿값이 '+i+' 이하인 key는 '+c[i]+'개입니다.');
   }
   for(let j=a.length-1;j>=0;j--){
    const k=digit(a[j]),z=--c[k];b[z]=a[j];
    frame(4,j,k,z,'Place '+tag(a[j])+' in output slot '+z+' (zero-based).',tag(a[j])+'을(를) 0부터 센 출력 위치 '+z+'에 둡니다.');
   }
   a=b;
  }
  step(5,'Equal keys are still in arrival order.','같은 key는 여전히 도착 순서입니다.',lane('Stable result','안정 정렬 결과',a.map(tag),'d'.repeat(a.length)));
  return end(`for each digit, reset C
  for item in A: C[digit]++
  form cumulative counts
  for j from n−1 down to 0
    B[--C[digit(A[j])]] ← A[j]
  A ← B`,radix?'Θ(d(n + b)) · base b':'Θ(n + k) · keys 0 … k',
   'An earlier equal key gets an earlier slot. This is exactly what a later digit pass needs to preserve the ordering by less significant digits.',
   '같은 key 중 먼저 등장한 항목은 더 앞의 자리에 놓입니다. 이 성질 때문에 다음 자리 정렬에서도 이전 낮은 자리의 순서가 유지됩니다.',a);
 });

function selection(values,k,step,end){
 const a=values.slice();let lo=0,hi=a.length-1;
 while(lo<=hi){
  let i=lo;
  step(0,'Search only within the active interval.','현재 유효한 구간에서만 탐색합니다.',columns(a,marks(a,j=>j===hi?'k':j>=lo&&j<=hi?'d':''))+formula('rank = '+k));
  for(let j=lo;j<hi;j++)if(a[j]<=a[hi])swap(a,i++,j);
  swap(a,i,hi);
  const found=i===k-1;
  step(found?2:i<k-1?3:4,'Pivot has global rank '+(i+1)+'. '+(found?'Return it.':i<k-1?'Discard the left side and pivot.':'Discard the right side and pivot.'),
   'Pivot의 전체 rank는 '+(i+1)+'입니다. '+(found?'반환합니다.':i<k-1?'왼쪽과 pivot을 제외합니다.':'오른쪽과 pivot을 제외합니다.'),
   columns(a,marks(a,j=>j===i?'k':j>=lo&&j<=hi?'d':''))+formula('A['+i+'] = '+a[i]));
  if(found)break;
  if(i<k-1)lo=i+1;else hi=i-1;
 }
 return end(`while lo ≤ hi
  i ← partition(A, lo, hi)
  if i = k−1 return A[i]
  if i < k−1 then lo ← i+1
  else hi ← i−1`,'Worst Θ(n²) · Randomized expected Θ(n)',
  'Only the partition that contains the requested rank remains. This trace uses the last key as pivot. Randomizing the pivot gives the expected bound on distinct keys.',
  '원하는 rank가 포함된 부분만 남깁니다. 여기서는 마지막 key를 pivot으로 사용합니다. 서로 다른 key에서 pivot을 무작위로 고르면 기대 선형 시간이 됩니다.',a[k-1]);
}

const balanced=lab('Order statistics and tree repair','순서 통계량과 트리 복구',
 [keys,field('Method','방법',[['rb','Red-black tree'],['select','Quickselect']]),field('Rank k · selection only','선택 알고리즘용 rank k')],
 [['41 38 31 12 19 8','rb','3'],['8 4 12 2 6 10 14','rb','4'],['12 3 9 21 16 8','select','3']],
 'Track the in-order traversal after each rotation. Switch to selection to find a particular rank without maintaining a tree.',
 '회전 전후의 in-order 순회를 보세요. Selection으로 전환해 tree 없이 특정 rank를 찾으세요.',
 ([raw,method,rk],step,end)=>{
  const a=integers(raw,[2,8]);
  if(method==='select')return selection(a,integer(rk,1,a.length),step,end);
  if(rk)integer(rk,1,8);
  if(new Set(a).size!==a.length)fail('Use distinct keys for this insertion trace.','삽입 추적에서는 중복되지 않는 key를 입력하세요.');
  let root=null,rotations=0;
  function draw(l,en,ko){
   const nodes=[],edges=[],values=[];let depth=0;
   function visit(p,h){
    if(!p)return -1;
    const left=visit(p.left,h+1),i=nodes.length;values.push(p.v);depth=Math.max(h,depth);
    nodes.push([(i+.5)*480/a.length,h*65+31,p.v,p.red?'r':'d',22]);
    const right=visit(p.right,h+1);
    for(const j of [left,right])if(j!==-1)edges.push([i,j,'d']);
    return i;
   }
   visit(root,0);
   step(l,en,ko,network(nodes,edges,false,Math.max(128,depth*65+61))+
    lane('In-order · pine means black','중위 순회 · 진초록은 검은색',values,nodes.map(n=>n[3]).join('')),
    costs('Rotations',rotations,'회전')+costs('Height',depth,'높이'));
  }
  function rotate(x,up){
   const sibling=up==='left'?'right':'left',y=x[up];
   x[up]=y[sibling];if(x[up])x[up].parent=x;
   y.parent=x.parent;
   if(!x.parent)root=y;
   else x.parent[x===x.parent.left?'left':'right']=y;
   y[sibling]=x;x.parent=y;rotations++;
  }
  for(const v of a){
   let z={v,red:true,left:null,right:null,parent:null};
   if(!root)root=z;
   else{
    let p=root;
    while(true){const side=v<p.v?'left':'right';if(!p[side]){p[side]=z;z.parent=p;break}p=p[side]}
   }
   draw(0,'Insert '+v+' as a red leaf. Missing children are black NIL nodes.',v+'을(를) 빨간 leaf로 넣습니다. 생략된 child는 검은 NIL입니다.');
   while(z.parent?.red){
    const p=z.parent,g=p.parent,side=p===g.left?'left':'right',other=side==='left'?'right':'left',uncle=g[other];
    if(uncle?.red){
     p.red=false;uncle.red=false;g.red=true;z=g;
     draw(2,'Red uncle. Recolor both siblings and move the check upward.','빨간 uncle입니다. 두 형제와 조상의 색을 바꾸고 위에서 검사를 계속합니다.');
    }else{
     if(z===p[other]){
      z=p;rotate(z,other);
      draw(3,'Inner child. Rotate the parent to straighten the chain.','안쪽 child입니다. 부모에서 회전해 일직선으로 만듭니다.');
     }
     z.parent.red=false;g.red=true;rotate(g,side);
     draw(4,'Recolor and rotate the grandparent. The sorted order stays unchanged.','색을 바꾼 후 조상에서 회전합니다. 정렬 순서는 그대로입니다.');
    }
   }
   root.red=false;
   draw(5,'Restore a black root. Check equal black heights on all paths.','Root를 검정으로 둡니다. 모든 경로의 black height가 같은지 확인하세요.');
  }
  const snapshot=p=>p?{v:p.v,red:p.red,left:snapshot(p.left),right:snapshot(p.right)}:null;
  return end(`insert a red BST leaf
while parent is red
  red uncle: recolor, move up
  inner child: rotate parent
  recolor, rotate grandparent
set root black`,'O(log n) per insertion',
   'Red nodes cannot be consecutive. Every path to a NIL leaf contains the same number of black nodes. These rules bound height by 2 log₂(n + 1).',
   '빨간 노드는 연달아 나올 수 없습니다. 모든 NIL leaf 경로에 검은 노드 수가 같아 높이가 2 log₂(n + 1) 이하입니다.',snapshot(root));
 });

const verify=lab('Try a Hamiltonian certificate','Hamiltonian cycle 인증서 검증하기',
 [field('Bridges · A–F','다리 · A~F'),field('Certificate','검증할 경로')],
 [['AB BC CD DE EF FA AC CE','ABCDEFA'],['AB BC CD DE EF FA AC CE','ABCEFDA'],['AB BC CD DE EF FA AC CE','ABCBCDA']],
 'A failed certificate rejects one route. Does it show that the graph has no Hamiltonian cycle? Try another route.',
 'Certificate가 실패하면 해당 경로를 기각합니다. Graph 전체에 Hamiltonian cycle이 없다는 뜻일까요? 다른 경로로 확인하세요.',
 ([raw,word],step,end)=>{
  const names='ABCDEF',links=raw.toUpperCase().split(/[ ,]+/),path=word.toUpperCase();
  if(links.some(k=>!/^[A-F]{2}$/.test(k)||k[0]===k[1])||links.length>15)fail('Use pairs from A to F such as AB BC CD.','AB BC CD처럼 A~F 문자를 쌍으로 적으세요.');
  if(!/^[A-F]{1,9}$/.test(path))fail('Enter a route like ABCDEFA.','ABCDEFA처럼 경로를 적으세요.');
  const pairs=links.map(x=>[...x].sort().join(''));
  if(new Set(pairs).size!==pairs.length)fail('Enter each undirected edge just once.','무방향 edge는 한 번씩만 적으세요.');
  const seen=new Set(),walked=[];
  function emit(l,j,en,ko,error=false){
   const vertices=[...names].map((v,i)=>[240+165*Math.cos(i*Math.PI/3),123+108*Math.sin(i*Math.PI/3),v,path[j]===v?error?'r':'k':seen.has(v)?'d':'']);
   const edges=pairs.map(x=>[names.indexOf(x[0]),names.indexOf(x[1]),walked.includes(x)?'d':'']);
   step(l,en,ko,network(vertices,edges,false,246)+lane('Certificate','경로',path.split(''),marks(path,i=>i===j?error?'r':'k':i<j?'d':'')));
  }
  const shape=path.length===7&&path[0]===path.at(-1);
  let ok=shape;
  emit(0,0,shape?'The length and return vertex match.':'Use seven labels, ending at the starting vertex.',shape?'길이와 출발점 회귀 조건을 만족합니다.':'일곱 글자이며 마지막이 첫 글자와 같아야 합니다.',!shape);
  if(ok){
   seen.add(path[0]);
   for(let j=1;j<path.length;j++){
    const k=[path[j-1],path[j]].sort().join('');
    if(j<6&&seen.has(path[j])){emit(2,j,'A vertex repeats before the final return.','출발점으로 돌아오기 전에 vertex가 반복됐습니다.',true);ok=false;break}
    if(!pairs.includes(k)){emit(3,j,'No bridge joins '+path[j-1]+' and '+path[j]+'.',path[j-1]+'와 '+path[j]+' 사이에 다리가 없습니다.',true);ok=false;break}
    seen.add(path[j]);walked.push(k);
    emit(j===6?5:4,j,j===6?'Accepted. All six vertices and the return edge are verified.':'Verified '+path[j-1]+' → '+path[j]+'.',
     j===6?'여섯 정점과 돌아오는 edge 모두 검증됐습니다.':path[j-1]+' → '+path[j]+'을(를) 확인했습니다.');
   }
  }else emit(1,path.length-1,'Reject this certificate. The existence question is still open for this graph.','이 경로를 기각합니다. 이 graph의 해 존재 여부는 아직 알 수 없습니다.',true);
  return end(`require n+1 labels, same endpoints
mark start as visited
reject early repeats
reject missing edges
record each new vertex
accept after final return`,'O(V) checks with an adjacency matrix',
   'A valid certificate proves a yes-instance. No single failed guess proves a no-instance. This verifier illustrates membership in NP. Proving NP-hardness also requires a reduction.',
   '유효한 certificate는 yes-instance를 증명합니다. 한 번의 실패로 no-instance임을 증명할 수 없습니다. 이 검증은 NP 소속을 보여 주며 NP-hard 증명에는 추가 reduction이 필요합니다.',ok);
 });
export const ordering=[heapSort,quick,count,balanced,verify];
