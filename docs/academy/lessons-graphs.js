import {lab,field,source,indices,marks,costs,formula,table,grid,fail,output,rowTokens,aToZ} from './lessons-tools.js';
import {network} from './lessons-paper.js?v=10';
import {routeMap,alongside} from './trace-network.js?v=11';

// Edge lists retain the given neighbor order. Edges always use dense numeric
// indices internally, with labels assigned once so transposition is lossless.
function parse(raw,names,{weighted=false,undirected=false}={}){
 const parts=raw.trim().split(/[\s,]+/),edges=[];
 if(parts.length>13)fail('Use up to 13 links.','Edge를 최대 13개 입력하세요.');
 for(const p of parts){
  const found=(weighted?/^([A-Za-z])([A-Za-z]):(-?\d\d?)$/:/^([A-Za-z])([A-Za-z])$/).exec(p);
  const a=found&&names.indexOf(found[1]),b=found&&names.indexOf(found[2]);
  if(!found||a<0||b<0||a===b){
   const example=names.slice(0,2)+(weighted?':4':'');
   fail('Use two different vertices from '+names+'. Example: '+example+'.',names+'의 서로 다른 vertex 두 개를 사용하세요. 예: '+example+'.');
  }
  if(edges.some(([u,v])=>u===a&&v===b||undirected&&a===v&&b===u))fail('Enter each edge only once.','각 edge는 한 번만 적으세요.');
  edges.push([a,b,weighted?Number(found[3]):undefined]);
 }
 return edges;
}
function locate(name,names){
 const i=names.indexOf(name);
 if(i<0||name.length!==1)fail('Enter one vertex from '+names+'.',names+' 중에서 vertex 하나를 입력하세요.');
 return i;
}
const diagram=(names,edges,{active=-1,colors='',kept=[],removed=[],sub=[],directed=true,hot=[],positions}={})=>{
 const coords=positions??(names==='rstuvwxy'?indices(8).map(i=>[55+122*(i%4),32+156*Math.floor(i/4)]):
  indices(names.length).map(i=>[240+195*Math.cos(i*2*Math.PI/names.length-Math.PI*.5),135+103*Math.sin(i*2*Math.PI/names.length-Math.PI*.5)]));
 return network([...names].map((t,i)=>[...coords[i],t,hot.includes(i)?'k':colors[i],22,sub[i]]),
  edges.map(([u,v,w],i)=>[u,v,i===active?'k':kept.includes(i)?'d':removed.includes(i)?'m':'',w]),directed,names==='rstuvwxy'?235:sub.length?290:270);
};
function arcs(names,edges,both=false){
 const adj=indices(names.length).map(()=>[]);
 edges.forEach(([a,b],i)=>{adj[a].push([b,i]);if(both)adj[b].push([a,i])});return adj;
}
// The highlighted column tracks the current vertex, including when it
// returns from a recursive call. Keep unknowns distinct from the value zero.
function ledger(names,rows,hot=-1){
 return '<div class="trace-ledger">'+grid(rows.map(r=>r[0]),[...names],rows.map(r=>r[1]),
  (_,i,v)=>i===hot?'k':v==null||v===Infinity||v==='·'?'m':'')+'</div>';
}
const ids=a=>a.map(i=>aToZ[i]);
const letters='ABCDEF';
const graph=field('Arrows · A–F','화살표 · A~F');
const atlas=lab('Build a graph index','Graph 표현 방식 비교',
 [field('Edges · A–E','Edge · A~E'),field('Type','종류',[['directed','Directed'],['both','Undirected']]),field('Inspect row','관찰할 행')],
 [['AB AC BC DE','directed','B'],['AB AC BC DE','both','B'],['DA DB DC DE','directed','E']],
 'Compare one-way and two-way travel. When does the matrix become symmetric? Try a vertex with no outgoing paths.',
 '단방향과 양방향을 비교하세요. 언제 matrix가 대칭이 되나요? 나가는 경로가 없는 vertex도 살펴보세요.',
 ([raw,kind,letter],step,end)=>{
  const nodes='ABCDE',both=kind==='both',edges=parse(raw,nodes,{undirected:both}),k=locate(letter,nodes);
  const adj=indices(5).map(()=>[]),mat=indices(5).map(()=>Array(5).fill(0));
  function view(x,y=-1,e=-1){
   const kept=indices(edges.length).filter(n=>{
    const [u,v]=edges[n];
    return e>=0?n<e:mat[u][v]&&(u===x||both&&v===x);
   });
   const graph=routeMap(edges,{directed:!both,hot:[x],ends:[y],active:[e],kept});
   const cells=grid([...nodes],[...nodes],mat,(i,j,v)=>i===x&&j===y?'k':i===x&&!v?'m':v?'d':'');
   return alongside(graph,cells,both?['Undirected graph','무방향 그래프']:['Directed graph','방향 그래프'],['Adjacency matrix','인접 행렬']);
  }
  step(0,'Predict all neighbors of '+letter+'.',letter+'의 이웃을 예측하세요.',view(k));
  function add(x,y,e){
   mat[x][y]=1;adj[x].push(nodes[y]);
   step(2,'Write M['+nodes[x]+','+nodes[y]+'] = 1. Append '+nodes[y]+' to the list for '+nodes[x]+'.',
    'M['+nodes[x]+','+nodes[y]+'] = 1로 두고 '+nodes[x]+'의 목록에 '+nodes[y]+'을(를) 추가합니다.',
    view(x,y,e)+rowTokens('Neighbors of '+nodes[x],nodes[x]+'의 이웃',adj[x],adj[x].length-1));
  }
  for(const [e,[a,b]] of edges.entries()){add(a,b,e);if(both)add(b,a,e)}
  step(4,'Read across row '+letter+'. Empty rows represent no outgoing neighbors.',letter+' 행을 읽습니다. 빈 행은 나가는 이웃이 없다는 뜻입니다.',
   view(k)+rowTokens('Neighbors of '+letter,letter+'의 이웃',adj[k]),costs('Matrix cells',25,'Matrix 칸')+costs('List entries',adj.flat().length,'List 항목'));
  return end(`M ← zero matrix, lists ← empty
for each edge (u,v)
  M[u,v] ← 1, append v to Adj[u]
  if undirected: also record (v,u)
inspect row and list for a vertex`,'Θ(V²) matrix · Θ(V + E) lists',
   'With a matrix, an edge lookup is constant time but scanning a row needs Θ(V). A list enumerates neighbors in Θ(1 + outdegree).',
   'Matrix에서 edge 하나는 상수 시간에 확인하지만 한 행 전체는 Θ(V)입니다. List에서 이웃을 나열하는 시간은 Θ(1 + outdegree)입니다.',{mat,adj});
 });

const lake='rstuvwxy',bridges='sw sr rv wt wx tx tu xu xy';
const breadth=lab('Relay the lanterns','등불 전달하기',
 [field('Bridges · r to y','다리 · r~y'),source,field('Scan order','탐색 순서',[['given','Listed'],['reverse','Reverse'],['alpha','A–Z']])],
 [[bridges,'s','given'],[bridges,'s','reverse'],['sw sr rv wt wx tx tu','s','alpha']],
 'Watch u when the scan order reverses. Then remove the bridge to y. What does an infinite distance mean?',
 '순서를 뒤집고 u를 관찰하세요. y로 향하는 다리를 없애면 거리 ∞는 어떤 의미인가요?',
 ([raw,start,sort],step,end)=>{
  const edges=parse(raw,lake,{undirected:true}),s=locate(start,lake),adj=arcs(lake,edges,true);
  for(const list of adj){
   if(sort==='reverse')list.reverse();
   if(sort==='alpha')list.sort((a,b)=>a[0]-b[0]);
  }
  const q=[s],dist=Array(8).fill(Infinity),prev=Array(8).fill('·'),order=[],kept=[];
  dist[s]=0;
  function show(l,current,en,ko,active=-1){
   step(l,en,ko,diagram(lake,edges,{directed:false,kept,active,hot:[current],sub:dist.map(output),
    colors:marks(dist,i=>order.includes(i)?'d':q.includes(i)?'m':'')})+
    ledger(lake,[['d',dist],['π',prev]],current)+rowTokens('FIFO queue · front at left','FIFO queue · 왼쪽부터 꺼냅니다',q.map(i=>lake[i]),0),
    costs('Discovered',kept.length+1,'발견한 수')+costs('Scanned',order.map(i=>lake[i]).join(' ')||'—','탐색 순서'));
  }
  show(0,s,'Start with '+start+' alone in the queue.',start+'만 queue에 넣어 시작합니다.');
  while(q.length){
   const i=q.shift();order.push(i);
   show(2,i,'Remove '+lake[i]+'. Inspect its bridges in order.',lake[i]+'을(를) 꺼내 순서대로 다리를 확인하세요.');
   for(const [j,e] of adj[i]){
    if(Number.isFinite(dist[j]))continue;
    dist[j]=dist[i]+1;prev[j]=lake[i];kept.push(e);q.push(j);
    show(5,j,lake[i]+' → '+lake[j]+'. Distance '+dist[j]+'. Mark at enqueue time.',
    lake[i]+' → '+lake[j]+'. 거리 '+dist[j]+'. Queue에 넣을 때 바로 표시합니다.',e);
   }
  }
  step(6,'The queue is empty. Compare the parent row and the distance row.','Queue가 비었습니다. Parent와 거리 행을 비교하세요.',
   diagram(lake,edges,{directed:false,kept,colors:marks(dist,i=>order.includes(i)?'d':''),sub:dist.map(output)})+
   ledger(lake,[['d',dist],['π',prev]]));
  return end(`d[s] ← 0, Q ← [s]
while Q is not empty
  u ← dequeue(Q)
  for v in Adj[u] with d[v] = ∞
    d[v], π[v] ← d[u]+1, u
    enqueue(Q, v)
return distances and parents`,'Θ(V + E) with adjacency lists',
   'A vertex enters the queue at most once. Equal-cost bridges guarantee that all distance-d vertices are scanned before any at d+1. This is a shortest-path tree of the reachable part.',
   '각 vertex는 최대 한 번 queue에 들어갑니다. 모든 다리 비용이 같아 거리 d인 vertex들을 d+1보다 먼저 처리합니다. 도달 가능한 부분의 최단 경로 tree입니다.',{dist,prev,order:order.map(i=>lake[i]).join('')});
 });

const depth=lab('Leave a trail of timestamps','탐색 시각 남기기',
 [graph,source],
 [['AB BD DA AC CD EF','A'],['AB BC CD AC EA','A'],['AB BC CD DA EF','E']],
 'Change the starting vertex. Can the same arrow be a tree edge on one run and a back edge on another?',
 '시작 vertex를 바꾸세요. 같은 edge가 어떤 실행에서는 tree edge, 다른 실행에서는 back edge가 될까요?',
 ([raw,start],step,end)=>{
  const edges=parse(raw,letters),adj=arcs(letters,edges),s=locate(start,letters);
  const d=Array(6).fill(0),f=Array(6).fill(0),path=[],tags=[],kept=[];let t=0;
  const view=(i,e)=>diagram(letters,edges,{kept,active:e,hot:[i],colors:marks(d,i=>f[i]?'d':d[i]?'m':''),
   sub:d.map((a,j)=>a?a+'/'+(f[j]||'·'):'')})+
   ledger(letters,[['d',d.map(t=>t||null)],['f',f.map(t=>t||null)]],i);
  const show=(l,i,en,ko,e=-1)=>step(l,en,ko,
   view(i,e)+rowTokens('Call stack','호출 스택',ids(path),path.length-1),
   costs('Clock',t,'시간')+costs('Edge',tags[e]||'—','Edge 유형'));
  function visit(u){
   d[u]=++t;path.push(u);
   show(1,u,'Enter '+letters[u]+' at '+t+'. Its interval opens.',t+'에 '+letters[u]+'에 도착해 구간을 엽니다.');
   for(const [v,e] of adj[u]){
    const kind=!d[v]?'Tree':!f[v]?'Back':d[u]<d[v]?'Forward':'Cross';
    tags[e]=kind;
    if(kind==='Tree')kept.push(e);
    show(!d[v]?3:!f[v]?4:5,u,letters[u]+' → '+letters[v]+' is a '+kind.toLowerCase()+' edge.',letters[u]+' → '+letters[v]+'는 '+kind+' edge입니다.',e);
    if(kind==='Tree')visit(v);
   }
   f[u]=++t;path.pop();show(6,u,'Finish '+letters[u]+' and return to the caller.',letters[u]+' 탐색을 마치고 호출한 곳으로 돌아갑니다.');
  }
  show(0,s,'Discover the source first, then start a new tree for each unseen component.','출발점부터 탐색한 뒤 미방문 정점에서 새 tree를 시작합니다.');
  for(const i of [s,...indices(6)])if(!d[i])visit(i);
  step(7,'Compare the nested and disjoint intervals.','중첩된 구간과 서로소인 구간을 비교하세요.',
   view(-1,-1)+
   table(['','Tree','Back','Forward','Cross'],[['#',...['Tree','Back','Forward','Cross'].map(t=>tags.filter(v=>v===t).length)]]));
  return end(`for every unseen root: visit(root)
d[u] ← ++clock
for v in Adj[u]
  unseen: tree edge, visit(v)
  active: back edge
  finished: forward or cross
f[u] ← ++clock
return d, f and edge classes`,'Θ(V + E) time · O(V) stack',
   'Tree edges discover a vertex. An edge to an active ancestor closes a cycle. An extra edge to a finished descendant is forward. Other finished targets give cross edges.',
   'Tree edge는 새 vertex를 발견합니다. 활성 조상으로의 edge는 cycle을 닫습니다. 종료된 자손으로 가면 forward, 그 외 종료 정점이면 cross입니다.',{d,f,tags});
 });

const wardrobe=lab('Open the festival wardrobe','축제 의상실 열기',
 [field('Rules · A–F','선후 관계 · A~F'),field('Tie order','동률 처리',[['asc','A–Z'],['desc','Z–A']])],
 [['AB CD DE BE','asc'],['AB CD DE BE','desc'],['AB CD DE BE EA','asc']],
 'A socks • B shoes • C shirt • D tie • E coat • F watch. Add EA, then explain why no schedule works.',
 'A 양말, B 신발, C 셔츠, D 넥타이, E 외투, F 시계입니다. EA를 추가하면 왜 순서를 만들 수 없을까요?',
 ([raw,rule],step,end)=>{
  const edges=parse(raw,letters),adj=arcs(letters,edges),deg=indices(6).map(i=>edges.filter(e=>e[1]===i).length);
  const order=[],remaining=new Set(indices(6));
  const cloth=['socks','shoes','shirt','tie','coat','watch'],ko=['양말','신발','셔츠','넥타이','외투','시계'];
  function show(l,active,text,kr){
   const ready=[...remaining].filter(v=>!deg[v]);
   step(l,text,kr,
    diagram(letters,edges,{removed:indices(edges.length).filter(e=>!remaining.has(edges[e][0])),hot:active<0?ready:[active],colors:marks(deg,i=>!remaining.has(i)?'d':''),
     sub:deg.map((n,i)=>remaining.has(i)?n:'✓')})+rowTokens('Wear in order','착용 순서',order.map(i=>[cloth[i],ko[i]]),order.length-1),
     costs('Available',ids(ready).join(' ')||'∅','선택 가능'));
  }
  show(0,-1,'Each number counts unfinished prerequisites. Gold marks garments you can wear now.','숫자는 남은 선행 조건 수입니다. 금색은 지금 착용 가능한 옷입니다.');
  while(remaining.size){
   const ready=[...remaining].filter(v=>deg[v]===0);
   if(!ready.length)break;
   const u=rule==='asc'?ready[0]:ready.at(-1);
   show(2,u,'Choose '+cloth[u]+' among the available options.','가능한 항목 중 '+ko[u]+'을(를) 선택합니다.');
   order.push(u);remaining.delete(u);
   for(const [v] of adj[u])deg[v]--;
   show(3,-1,'Remove the outgoing rules of '+letters[u]+'. Dashed arrows no longer count toward indegree.',letters[u]+'의 나가는 edge를 제거합니다. 회색 점선은 indegree에 포함하지 않습니다.');
  }
  const ok=remaining.size===0;
  show(ok?4:5,-1,ok?'Every prerequisite was satisfied. Compare with decreasing DFS finish times.':'A cycle blocks the remaining garments. Some blocked vertices may lie downstream.',
   ok?'모든 선행 조건을 만족했습니다. DFS 종료 시각의 내림차순과 비교하세요.':'Cycle 때문에 남은 옷을 입을 수 없습니다. 일부는 cycle 이후에 위치할 수 있습니다.');
  return end(`count incoming edges
while a zero-indegree vertex exists
  emit one such vertex u
  remove all edges leaving u
if all vertices emitted: return order
otherwise: a cycle remains`,'O(V + E) with a FIFO ready queue',
   'Every nonempty DAG has a source. Here a sorted tie rule makes the order deterministic. A heap for those priorities gives O(E + V log V) time.',
   '비어 있지 않은 DAG에는 source가 있습니다. 여기서는 우선순위로 동률을 결정합니다. Heap을 쓰면 O(E + V log V)입니다.',ok?ids(order).join(''):null);
 });

const components=lab('Return tickets','왕복 가능한 구역 찾기',
 [graph,field('First root','첫 root')],
 [['AB BC CA CD DE EF FD','A'],['AB BC CA CD DE EF FD FA','A'],['AB BC CD DE EF','C']],
 'Reverse all arrows after the first pass. Why does the next pass start at the largest finish time?',
 '첫 순회 후 모든 화살표를 뒤집습니다. 다음 순회는 왜 가장 큰 finish 시각에서 시작할까요?',
 ([raw,start],step,end)=>{
  const edges=parse(raw,letters),s=locate(start,letters);
  let adj=arcs(letters,edges),shown=edges,seen=new Set();
  const done=[],groups=[];
  function show(l,i,en,ko){
   step(l,en,ko,diagram(letters,shown,{hot:[i],colors:marks([...letters],i=>seen.has(i)?'d':''),sub:[...letters].map((_,i)=>{
    const j=groups.findIndex(g=>g.includes(i));return j<0?'':'C'+(j+1);
   })})+rowTokens('Decreasing finish time','종료 시각 내림차순',ids(done)),
   costs('Components',groups.length,'Component 수'));
  }
  function visit(u,group){
   seen.add(u);
   if(group){group.push(u);show(4,u,'Add '+letters[u]+' to component '+groups.length+'.',letters[u]+'을(를) component '+groups.length+'에 넣습니다.')}
   for(const [v] of adj[u])if(!seen.has(v))visit(v,group);
   if(!group){done.unshift(u);show(1,u,'Finish '+letters[u]+' and prepend it.',letters[u]+' 종료 후 맨 앞에 둡니다.')}
  }
  show(0,s,'Start a DFS forest on the original arrows.','원래 화살표에서 DFS forest를 만듭니다.');
  for(const i of [s,...indices(6)])if(!seen.has(i))visit(i,null);
  seen.clear();shown=edges.map(([u,v])=>[v,u]);adj=arcs(letters,shown);
  show(2,done[0],'Transpose every edge. Keep the ordering from the original search.','모든 edge를 뒤집고 첫 탐색의 순서를 유지합니다.');
  for(const i of done)if(!seen.has(i)){groups.push([]);visit(i,groups.at(-1))}
  const sets=groups.map(g=>ids(g).join(''));
  show(5,-1,'Each tree in the second forest is one SCC.','두 번째 DFS forest에서 각 tree는 하나의 SCC입니다.');
  return end(`DFS(G)
prepend vertices when they finish
H ← transpose(G)
for u in decreasing finish order
  if unseen: collect DFS(H,u)
return these disjoint sets`,'Θ(V + E)',
   'Contracting SCCs gives a DAG. The component with largest remaining finish time is a source there. In the transpose its search cannot escape to another unseen component.',
   'SCC를 축약하면 DAG입니다. 남은 component 중 가장 큰 종료 시각을 가진 것은 source입니다. Transpose에서 탐색하면 미방문 다른 component로 나갈 수 없습니다.',sets);
 });

const weighted='rs:5 rv:1 sw:2 wt:7 wx:3 tx:1 tu:2 xu:4 xy:6';
const railway=lab('Build a lake railway','호수 철도 건설',
 [field('Bridge costs · r–y','건설 비용 · r~y'),field('Method','알고리즘',[['kruskal','Kruskal'],['prim','Prim']]),source],
 [[weighted,'kruskal','s'],[weighted,'prim','s'],['rs:2 rv:1 sw:2 wt:4 wx:4 tx:2 tu:1 xu:2','kruskal','r']],
 'Use the same prices for Prim and Kruskal. Remove the bridge to y, then check whether a spanning tree remains possible.',
 'Prim과 Kruskal에 같은 비용을 주고 비교하세요. y로 가는 다리를 제거하면 spanning tree가 가능할까요?',
 ([raw,kind,start],step,end)=>{
  const edges=parse(raw,lake,{undirected:true,weighted:true}),s=locate(start,lake);
  const sorted=indices(edges.length).sort((i,j)=>edges[i][2]-edges[j][2]);
  const comp=indices(8),reached=new Set([s]),kept=[];let cost=0;
  const prim=kind==='prim';
  function draw(l,i,en,ko){
   step(l,en,ko,diagram(lake,edges,{directed:false,kept,active:i,
    colors:marks(comp,j=>prim?reached.has(j)?'d':'':kept.some(e=>edges[e].slice(0,2).includes(j))?'d':'')})+
    rowTokens('Edges in the forest','선택한 edge',kept.map(j=>lake[edges[j][0]]+lake[edges[j][1]])),
    costs('Total',cost,'총 비용')+costs('Components',8-kept.length,'Component 수'));
  }
  draw(0,-1,prim?'Grow one tree from '+start+'. Only edges leaving it qualify.':'Start with eight separate stations. Consider the cheapest edge first.',
   prim?start+'에서 tree를 키워 외부로 가는 edge만 후보에 둡니다.':'여덟 역에서 가장 저렴한 edge를 먼저 봅니다.');
  while(kept.length<7){
   const i=prim?sorted.find(e=>reached.has(edges[e][0])!==reached.has(edges[e][1])):sorted.shift();
   if(i===undefined)break;
   const [a,b,w]=edges[i],pair=lake[a]+'–'+lake[b];
   draw(1,i,'Consider '+pair+' with cost '+w+'.',pair+'의 비용 '+w+'을(를) 확인합니다.');
   if(comp[a]===comp[b]){
    draw(2,i,'Skip this edge. Its endpoints are already connected.','이미 연결돼 있어 이 edge를 추가하면 cycle이 됩니다.');continue;
   }
   const previous=comp[b];
   for(let j=0;j<8;j++)if(comp[j]===previous)comp[j]=comp[a];
   reached.add(a);reached.add(b);kept.push(i);cost+=w;
   draw(3,-1,'Add '+pair+'. Two components become one.',pair+' 추가. 두 component가 하나가 됩니다.');
  }
  const ok=kept.length===7;
  draw(4,-1,ok?'All eight islands are connected using seven bridges.':'Disconnected input. No spanning tree covers all islands.',
   ok?'다리 일곱 개로 여덟 섬을 연결했습니다.':'연결되지 않아 모든 섬을 덮는 spanning tree가 없습니다.');
  return end(prim?`S ← {source}, F ← ∅
choose lightest edge leaving S
stop if no such edge exists
add edge to F, extend S
check |F| = |V| − 1`:`sort edges by weight
take next lightest edge (u,v)
if find(u) = find(v): skip
union(u,v), add edge to F
check |F| = |V| − 1`,prim?'O(E log V) with a binary heap':'O(E log E) with union–find',
   'Both algorithms use the cut property. This small trace scans a sorted list so that every edge choice stays visible. On disconnected input Prim stops in the source component, while Kruskal builds a minimum spanning forest.',
   '두 알고리즘 모두 cut property를 씁니다. 여기서는 정렬 목록을 직접 확인합니다. 연결되지 않으면 Prim은 출발 component에서 멈추고 Kruskal은 최소 spanning forest를 만듭니다.',{cost,kept,ok});
 });

const mail=lab('Post a letter','우편물 배송하기',
 [field('Routes · r–y','경로 · r~y'),source,field('Service','알고리즘',[['d','Dijkstra ↔'],['b','Bellman–Ford →']])],
 [[weighted,'s','d'],['sw:2 sr:5 wt:7 wx:3 xt:-1 tu:2 xu:4 xy:6','s','b'],['sw:1 wt:3 tx:-7 xw:2 xy:1','s','b']],
 'Find the quickest route to u. For directed routes, try a negative edge, then a reachable negative cycle.',
 'u로 가는 최단 경로를 찾으세요. 방향 그래프에서 음수 edge와 도달 가능한 음수 cycle을 차례로 시도하세요.',
 ([raw,start,service],step,end)=>{
  const dijkstra=service==='d',edges=parse(raw,lake,{weighted:true,undirected:dijkstra}),s=locate(start,lake);
  if(dijkstra&&edges.some(([,,w])=>w<0))fail('Choose Bellman–Ford for a negative edge.','음수 edge에는 Bellman–Ford를 선택하세요.');
  const prev=Array(8).fill('·');
  const adj=arcs(lake,edges,dijkstra),d=Array(8).fill(Infinity),parent=Array(8).fill(-1),settled=new Set();
  d[s]=0;
  let tries=0,updates=0,negative=false;
  const show=(l,e,hot,en,ko)=>step(l,en,ko,
    diagram(lake,edges,{hot:[hot],sub:d.map(output),active:e,directed:!dijkstra,kept:parent,
     colors:marks(d,i=>settled.has(i)?'d':'')})+ledger(lake,[['d',d],['π',prev]],hot),
    costs('Relaxations',tries,'완화 시도')+costs('Changes',updates,'거리 변경'));
  show(0,-1,s,'Only the source has a finite upper bound.','출발점만 유한한 상한을 가집니다.');
  function relax(u,v,e){
   tries++;
   const w=edges[e][2],next=d[u]+w,improves=next<d[v];
   const expression=lake[u]+' → '+lake[v]+' · '+d[u]+' + ('+w+') '+(improves?'<':'≥')+' '+output(d[v]);
   if(improves){d[v]=next;parent[v]=e;prev[v]=lake[u];updates++}
   if(improves||dijkstra)show(improves?4:3,e,v,expression+(improves?'. Update.':'. Keep.'),expression+(improves?'. 변경합니다.':'. 유지합니다.'));
   return improves;
  }
  if(dijkstra){
   while(true){
    const u=indices(8).filter(i=>Number.isFinite(d[i])&&!settled.has(i)).sort((i,j)=>d[i]-d[j])[0];
    if(u==null)break;
    settled.add(u);
    show(2,-1,u,'Settle '+lake[u]+' at cost '+d[u]+'.',lake[u]+'의 비용을 '+d[u]+'로 확정합니다.');
    for(const [v,e] of adj[u])if(!settled.has(v))relax(u,v,e);
   }
  }else{
   for(let round=1;round<8;round++){
    let changed=false;
    show(1,-1,-1,'Pass '+round+'. Sweep all directed edges.',round+'회차에 모든 방향 edge를 확인합니다.');
    edges.forEach(([u,v],e)=>{if(Number.isFinite(d[u])&&relax(u,v,e))changed=true});
    if(!changed)break;
   }
   negative=edges.some(([u,v,w])=>d[u]+w<d[v]);
  }
  show(5,-1,-1,negative?'A further improvement remains. A reachable negative cycle prevents a finite solution for affected vertices.':'Finished. Unreachable islands retain ∞.',
   negative?'추가 개선이 가능합니다. 도달 가능한 음수 cycle의 영향을 받는 정점에는 유한한 최단 거리가 없습니다.':'종료합니다. 갈 수 없는 섬의 거리는 ∞입니다.');
  return end(dijkstra?`d[s] ← 0, others ← ∞
while reachable vertices remain
  settle u with minimum d[u]
  for each unsettled neighbor v
    d[v] ← min(d[v], d[u]+w)
return distances`:`d[s] ← 0, others ← ∞
repeat at most |V|−1 passes
  for every directed edge (u,v)
    if d[u]+w < d[v]
      d[v] ← d[u]+w
check if any edge still improves`,
   dijkstra?'O((V + E) log V) with a heap':'O(VE)',
   dijkstra?'Nonnegative edges justify settling the smallest estimate. The trace sorts eight labels directly. The bound uses a priority queue.':'Only cycles reachable from the source affect this query. A simple path contains at most V−1 edges. A later improvement therefore requires a negative cycle.',
   dijkstra?'음이 아닌 edge라서 최소 추정값을 확정할 수 있습니다. 여기서는 여덟 값을 정렬하며 시간 분석은 priority queue 기준입니다.':'출발점에서 도달 가능한 cycle만 영향을 줍니다. 단순 경로는 최대 V−1개 edge이므로 이후 개선은 음수 cycle을 뜻합니다.',{negative,d});
 });

const allPairs=lab('Timetables for every stop','모든 역의 시간표',
 [field('Arrows with costs · A–E','비용을 포함한 방향 edge · A~E'),field('Query','질의',[['cost','Floyd–Warshall'],['reach','Transitive closure']])],
 [['AB:3 AC:8 AE:-4 BD:1 BE:7 CB:4 DA:2 DC:-5 ED:6','cost'],['AB:1 BC:1 DE:1','reach'],['AB:3 BC:2 CA:-6','cost']],
 'Edit a direct route. Which other cells change when a stop becomes an allowed intermediate?',
 '직행 경로를 바꾸세요. 어떤 중간 역을 허용할 때 다른 칸도 바뀌나요?',
 ([raw,kind],step,end)=>{
  const names='ABCDE',vertices=[...names],edges=parse(raw,names,{weighted:true}),reach=kind==='reach';
  const I=indices(5),d=I.map(i=>I.map(j=>reach?Number(i===j):i===j?0:Infinity));
  // Keep a witness composed only of input edges. A later i→k or k→j may
  // itself be a multi-hop route, not a direct arrow in the original graph.
  const paths=I.map(()=>I.map(()=>[]));
  edges.forEach(([u,v,w],e)=>{d[u][v]=reach?1:w;paths[u][v]=[e]});
  function matrix(k=-1,i=-1,j=-1){
   const cells=grid(vertices,vertices,d,(a,b,v)=>a===i&&b===j?'k':a===i&&b===k||a===k&&b===j?'d':
    !reach&&a===b&&v<0?'r':a===k||b===k?'m':'');
   const graph=routeMap(edges,{weighted:!reach,hot:[k],ends:[i,j],active:paths[i]?.[j]});
   return alongside(graph,cells,['Original graph','원래 그래프'],reach?['Reachability','도달 가능 여부']:['Distance matrix','거리 행렬']);
  }
  step(0,'Begin with direct routes. Every vertex can reach itself.','직행 경로로 시작합니다. 모든 정점은 자기 자신에 도달할 수 있습니다.',matrix());
  let count=0;
  for(const k of I){
   const prev=d.map(row=>[...row]),prevPath=paths.map(row=>[...row]);
   step(1,'Allow '+names[k]+' as the next intermediate.',names[k]+'도 중간 역으로 허용합니다.',matrix(k));
   for(const i of I)for(const j of I){
    const via=reach?prev[i][k]&&prev[k][j]:prev[i][k]+prev[k][j];
    if(reach?!via||d[i][j]:via>=d[i][j])continue;
    const old=d[i][j];d[i][j]=via;count++;
    paths[i][j]=[...prevPath[i][k],...prevPath[k][j]];
    step(3,'Update '+names[i]+' → '+names[j]+' via '+names[k]+'.',names[k]+' 경유로 '+names[i]+' → '+names[j]+'을(를) 변경합니다.',
      matrix(k,i,j)+formula((reach?'OR':'min')+'('+output(old)+', '+output(prev[i][k])+(reach?' ∧ ':' + ')+output(prev[k][j])+') = '+via));
   }
  }
  const bad=!reach&&I.some(i=>d[i][i]<0);
  step(4,bad?'A negative diagonal reveals a negative cycle. Do not interpret affected entries as shortest distances.':'All five intermediates are allowed now.',
   bad?'음수 대각선은 음수 cycle의 증거입니다. 영향을 받은 항목은 최단 거리가 아닙니다.':'중간 역 다섯 개를 모두 허용했습니다.',matrix(),costs('Changed cells',count,'변경 횟수'));
  return end(`D ← direct routes
for k = 1 … |V|
  for each ordered pair i,j
    ${reach?'Dᵢⱼ ← Dᵢⱼ ∨ (Dᵢₖ ∧ Dₖⱼ)':'Dᵢⱼ ← min(Dᵢⱼ, Dᵢₖ + Dₖⱼ)'}
return D`,'Θ(V³) time · Θ(V²) space',
   'Each phase reads the previous phase. A path either avoids k or splits into two parts at k. For reachability we include zero-length paths and ignore weights.',
   '각 단계는 이전 단계 값을 읽습니다. 경로는 k를 피하거나 k에서 둘로 나뉩니다. 도달 여부에서는 길이 0의 경로를 포함하고 가중치를 무시합니다.',{bad,d});
 });
export const graphs=[atlas,breadth,depth,wardrobe,components,railway,mail,allPairs];
