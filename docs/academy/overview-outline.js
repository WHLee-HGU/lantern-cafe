import {lane,formula,network,table} from './lessons-paper.js';

// Rebuild the sequence from Course Introduction, pp. 7–16, with new examples.
// Indexes refer to existing units. Revisiting a topic never awards another stamp.
const books=(a,roles='')=>lane('Shelf','책장',a,roles);
const point=(x,y,v)=>[x,y,v,'',21];
export const outline=[
 {
  key:'foundations',units:[0,1,2],title:['What counts as a solution?','무엇이 올바른 해법일까요?'],
  summary:['Problem statement · Correctness · Growth of functions','문제 정의 · 정확성 · Growth of functions'],
  lead:['State the goal before picking a method. What must every correct answer preserve?','해법을 고르기 전에 목표를 정의하세요. 올바른 답이라면 무엇을 보존해야 할까요?'],
  lines:[
   ['Input and output','입력과 출력','A sorting algorithm takes a sequence of keys and returns the same items in nondecreasing order.','정렬은 입력의 항목을 그대로 보존하며 key가 감소하지 않도록 배열합니다.'],
   ['Correctness','정확성','A deterministic algorithm follows fixed rules for a given input. We still need to prove that every valid input gets a correct answer.','Deterministic algorithm은 같은 입력에 정해진 규칙을 따릅니다. 모든 유효한 입력에 올바른 답을 내는지는 증명해야 합니다.'],
   ['Efficiency','효율성','Count operations as input size n grows. O gives an upper bound, Ω a lower bound and Θ a tight bound.','입력 크기 n에 따른 연산 수를 셉니다. O는 상한, Ω는 하한, Θ는 점근적으로 일치하는 경계입니다.']
  ],
  art:books([4,1,4,2])+lane('Candidate','출력 후보',[1,2,3,4],'ddkd'),
  ask:['The result is sorted. Would you accept it?','정렬된 결과입니다. 이 답을 받아들여도 될까요?'],
  why:['No. One 4 became a 3. An order check alone misses the error. We also need a permutation check.','아니요. 4 하나가 3으로 바뀌었습니다. 순서만 검사하면 놓치므로 permutation도 확인해야 합니다.']
 },
 {
  key:'design',units:[3,4,5,6],title:['Split or reuse?','나눌까요, 재사용할까요?'],
  summary:['Divide and conquer · Dynamic programming · LCS','Divide and conquer · Dynamic programming · LCS'],
  lead:['Two recursive calls can solve separate pieces, or ask for the same answer again. How can you tell?','재귀 호출이 독립적인 부분을 푸는지, 같은 답을 다시 구하는지 어떻게 구분할까요?'],
  lines:[
   ['Divide and conquer','분할 정복','Split, solve and combine. Analyze the recurrence by substitution, a recursion tree or the Master method when its conditions hold.','분할, 해결, 결합합니다. Recurrence는 substitution, recursion tree 또는 조건이 맞을 때 Master method로 분석합니다.'],
   ['Dynamic programming','동적 계획법','For overlapping subproblems, memoization saves answers on demand. A bottom-up table fills them in dependency order.','겹치는 부분 문제는 memoization으로 필요할 때 저장하거나 bottom-up 표를 의존 순서대로 채웁니다.'],
   ['Optimal substructure','최적 부분 구조','An optimal parenthesization uses optimal subchains. Longest common subsequence (LCS) reuses answers for pairs of prefixes.','행렬 곱셈의 최적 괄호 배치는 부분 구간도 최적으로 풉니다. LCS는 두 prefix의 답을 재사용합니다.']
  ],
  art:lane('Matrix dimensions','행렬 크기',['A   10 × 30','B   30 × 5','C   5 × 60'],'dkd')+formula('(AB)C   or   A(BC)'),
  ask:['Same product. Which order needs fewer scalar multiplications?','곱은 같습니다. 어떤 순서가 스칼라 곱셈을 덜 할까요?'],
  why:['(AB)C costs 1,500 + 3,000 = 4,500. A(BC) costs 9,000 + 18,000 = 27,000. A different split saves five sixths of the work.','(AB)C는 4,500회, A(BC)는 27,000회입니다. 괄호 위치만 바꿔 곱셈의 5/6을 줄였습니다.']
 },
 {
  key:'greedy',units:[7,8,9],title:['Can we trust a local choice?','지금의 최선이 전체의 최선일까요?'],
  summary:['Greedy algorithms · Huffman · Branch and bound','Greedy algorithms · Huffman · Branch and bound'],
  lead:['A tempting first move needs a proof. When can we safely skip the alternatives?','첫 선택이 유리해 보여도 증명이 필요합니다. 언제 나머지 선택을 건너뛸 수 있을까요?'],
  lines:[
   ['Greedy choice','탐욕 선택','Earliest finish works for maximum-size activity selection. Huffman coding merges the two lightest nodes. Largest-coin-first can fail.','최대 개수의 활동을 고를 때는 가장 먼저 끝나는 활동을 택합니다. Huffman은 가장 가벼운 두 노드를 병합합니다. 큰 동전부터 고르는 규칙은 실패할 수 있습니다.'],
   ['Fractional or 0–1?','쪼갤 수 있는가?','Taking the highest value per unit weight first is optimal for fractional knapsack. Indivisible items change the decision.','Fractional knapsack에서는 단위 무게당 가치가 가장 큰 것부터 고릅니다. 물건을 나눌 수 없는 0–1 문제는 다릅니다.'],
   ['Branch and bound','분기 한정법','Use the fractional optimum as an upper bound to prune 0–1 choices. For integer weights and capacity W, DP takes O(nW) time. This is pseudo-polynomial because writing W takes only about log₂ W bits.','Fractional 최적값을 상한으로 불리한 분기를 자릅니다. 무게와 용량 W가 정수면 O(nW) DP로도 풉니다. W를 쓰는 데는 약 log₂ W 비트만 필요하므로 pseudo-polynomial입니다.']
  ],
  art:lane('Coins available','사용 가능한 동전',[1,3,4],'mdk')+formula('6 = 4 + 1 + 1'),
  ask:['Can you make 6 with fewer coins?','동전 수를 더 줄여 6을 만들 수 있을까요?'],
  why:['3 + 3 uses two coins. One counterexample is enough to disprove the greedy rule for arbitrary denominations.','3 + 3이면 두 개입니다. 반례 하나로 임의의 동전 체계에서 이 greedy 규칙이 항상 맞는다는 주장을 반박할 수 있습니다.']
 },
 {
  key:'graphs',units:[10,11,12,13,14],title:['What does the graph reveal?','그래프에서 무엇을 알아낼 수 있을까요?'],
  summary:['BFS · DFS · Topological sort · Connectivity','BFS · DFS · Topological sort · 연결성'],
  lead:['The same vertices can represent tasks, places or people. The meaning of an edge determines the question.','정점은 작업, 장소 또는 사람일 수 있습니다. Edge가 무엇을 나타내는지에 따라 질문이 달라집니다.'],
  lines:[
   ['Traversal','그래프 순회','Compare adjacency lists and matrices. With lists, BFS explores layers and DFS follows branches in Θ(V + E) time.','Adjacency list와 matrix를 비교합니다. List에서 BFS는 층별로, DFS는 가지를 따라 Θ(V + E)에 탐색합니다.'],
   ['Dependencies','선후 관계','Topological sorting orders a DAG. Critical path analysis finds the longest chain of dependent tasks by duration.','Topological sort는 DAG의 순서를 정합니다. Critical path는 소요 시간의 합이 가장 큰 의존 경로입니다.'],
   ['Connectivity','연결성','Find connected components, or strongly connected components for directed edges. Articulation points expose fragile links between biconnected blocks.','무방향 connected component와 방향 그래프의 SCC를 구분합니다. Articulation point는 biconnected block 사이가 끊어질 수 있는 정점입니다.']
  ],
  art:network([[46,100,'A','k',21],point(190,44,'B'),point(190,156,'C'),point(415,100,'D')],[[0,1],[0,2],[1,3],[2,3]],true,200),
  ask:['A must come first. Must B come before C?','A가 먼저입니다. B도 반드시 C보다 앞서야 할까요?'],
  why:['No edge orders B and C. Both A–B–C–D and A–C–B–D respect every prerequisite.','B와 C 사이에는 선후 관계가 없습니다. A–B–C–D와 A–C–B–D 모두 가능합니다.']
 },
 {
  key:'paths',units:[15,16,17],title:['Connect everyone or travel faster?','전체 연결 비용과 이동 거리 중 무엇을 줄일까요?'],
  summary:['Minimum spanning trees · Shortest paths · Floyd–Warshall','Minimum spanning tree · 최단 경로 · Floyd–Warshall'],
  lead:['Minimizing the total cost of a network and minimizing a route can give different edges.','네트워크 전체 비용을 최소화할 때와 한 경로를 최소화할 때 선택되는 edge는 달라질 수 있습니다.'],
  lines:[
   ['Connect all vertices','모든 정점 연결','Kruskal grows a forest and Prim grows one tree. Both use safe greedy choices for a minimum spanning tree.','Kruskal은 forest를, Prim은 하나의 tree를 키웁니다. 둘 다 안전한 greedy 선택으로 MST를 구합니다.'],
   ['One source','단일 출발점','Use Dijkstra for nonnegative edges. A DAG allows one topological pass. Bellman–Ford handles negative edges and detects reachable negative cycles.','비음수 edge에는 Dijkstra, DAG에서는 위상 순서 한 번으로 풉니다. Bellman–Ford는 음수 edge를 허용하고 도달 가능한 음수 cycle을 찾습니다.'],
   ['Every pair','모든 정점 쌍','Repeating Bellman–Ford costs O(V²E). Floyd–Warshall uses DP in Θ(V³). A negative cycle can make some shortest distances undefined.','Bellman–Ford 반복은 O(V²E)입니다. Floyd–Warshall은 Θ(V³) DP입니다. 음수 cycle을 거치는 일부 거리는 최솟값이 없습니다.']
  ],
  art:network([point(65,155,'A'),point(240,40,'B'),point(415,155,'C')],[[0,1,'d',2],[1,2,'d',2],[0,2,'k',3]],false,196),
  ask:['Is the route from A to C in the minimum spanning tree the shortest one?','MST의 A에서 C까지 경로가 최단 경로일까요?'],
  why:['The tree uses the two green edges for a total of 4. The direct trip costs 3. Each answer optimizes a different quantity.','트리는 녹색 두 edge를 사용해 총비용 4입니다. 직행은 3입니다. 최적화하는 대상이 다릅니다.']
 },
 {
  key:'sorting',units:[18,19,20],title:['Can sorting beat n log n?','정렬이 n log n보다 빠를 수 있을까요?'],
  summary:['Heapsort · Quicksort · Counting, radix and bucket sort','Heapsort · Quicksort · Counting, radix, bucket sort'],
  lead:['Which assumptions about the keys let an algorithm do more than compare two items?','어떤 입력 조건을 알면 두 항목을 비교하는 것 외에 다른 연산을 활용할 수 있을까요?'],
  lines:[
   ['Comparison sorting','비교 정렬','In-place insertion sort can take Θ(n²). Standard array merge sort uses extra space. Heapsort guarantees O(n log n) in place. Randomized quicksort partitions in place, taking expected Θ(n log n) time.','제자리 insertion sort는 Θ(n²)까지 걸립니다. 일반적인 배열 merge sort는 추가 공간을 씁니다. Heapsort는 제자리 O(n log n), 무작위 quicksort는 제자리 분할로 기대 Θ(n log n)입니다.'],
   ['A lower bound','하한','With distinct keys a comparison tree needs at least n! leaves. Some input requires Ω(n log n) comparisons.','서로 다른 key라면 비교 결정 트리는 n!개 이상의 leaf가 필요합니다. 어떤 입력에서는 Ω(n log n)번 비교해야 합니다.'],
   ['Exploit structure','입력의 구조 활용','Counting sort costs Θ(n + k) for k key values. Radix sort can use stable counting sort on each digit. Bucket sort can reach expected linear time on independent uniform inputs in [0, 1).','k개의 가능한 key 값에 counting sort는 Θ(n + k)입니다. Radix sort는 각 자릿수에 안정적인 counting sort를 쓸 수 있습니다. Bucket sort는 [0, 1)에서 독립 균등 입력이면 기대 선형 시간입니다.']
  ],
  art:lane('Keys','입력 key',[2,0,2,1,2,0])+table(['Key',0,1,2],[['Count',2,1,3]],['ddk']),
  ask:['Why can counting sort be linear here?','이 예에서 counting sort가 선형 시간인 이유는 무엇일까요?'],
  why:['Only three counters are needed. Direct indexing uses the key itself, so the comparison-tree lower bound does not apply.','Counter가 세 개면 충분합니다. Key를 직접 index로 사용하므로 비교 결정 트리의 하한은 적용되지 않습니다.']
 },
 {
  key:'structures',units:[21],title:['Do we need a fully sorted list?','모든 항목을 정렬해야 할까요?'],
  summary:['Order statistics · Dynamic sets · Red-black trees','순서 통계량 · 동적 집합 · Red-black tree'],
  lead:['Choose the data structure after deciding which questions will be asked repeatedly.','어떤 질문이 반복될지 먼저 정한 뒤 자료구조를 고르세요.'],
  lines:[
   ['Selection','선택','Sorting reveals every rank. Randomized Quickselect uses partitioning to find just the requested rank in expected Θ(n) time.','정렬하면 모든 순위를 알 수 있습니다. Randomized Quickselect는 partition으로 원하는 순위만 기대 Θ(n)에 찾습니다.'],
   ['Changing sets','동적 집합','A max-heap exposes the maximum quickly. A binary search tree can also find a minimum, predecessor and successor, but may become a chain.','Max-heap은 최댓값을 바로 보여 줍니다. BST는 최솟값, predecessor, successor도 찾지만 일렬로 길어질 수 있습니다.'],
   ['Balance','균형','A red-black tree bounds the height by O(log n), so search, insertion and deletion each take O(log n) worst-case time.','Red-black tree는 높이가 O(log n)이므로 탐색, 삽입, 삭제가 모두 최악 O(log n)입니다.']
  ],
  art:lane('Partition around 5','5를 pivot으로 분할',[2,4,1,5,9,7],'dddkmm'),
  ask:['Where must the third smallest key be?','세 번째로 작은 key는 어느 쪽에 있을까요?'],
  why:['Three keys lie below 5. Search only the left partition. The third smallest key is 4.','5보다 작은 key가 세 개이므로 왼쪽만 탐색합니다. 세 번째 key는 4입니다.']
 },
 {
  key:'complexity',units:[22],title:['Is solving as easy as checking?','검증이 쉬우면 푸는 것도 쉬울까요?'],
  summary:['P vs NP · Certificates · Verification','P와 NP · Certificate · 검증']
 },
 {
  key:'limits',units:[22],title:['What if exact search is too slow?','정확한 탐색이 너무 느리다면?'],
  summary:['NP-completeness · Special cases · Approximation','NP-completeness · 특수한 경우 · 근사 알고리즘'],
  lead:['A hardness result changes the question. Which guarantee matters for this instance?','어렵다는 사실을 알고 나면 질문을 바꿉니다. 이 입력에는 어떤 보장이 중요할까요?'],
  lines:[
   ['Reduction','환원','A problem is NP-hard if every problem in NP reduces to it in polynomial time. If it is also in NP, it is NP-complete. One polynomial-time solver for such a problem would imply P = NP.','NP의 모든 문제가 다항 시간에 이 문제로 환원되면 NP-hard입니다. 동시에 NP에 속하면 NP-complete입니다. 이 중 하나라도 다항 시간에 풀면 P = NP입니다.'],
   ['Keep exactness','정확성을 유지하기','Small instances may permit exhaustive search. A restriction can also help. For example, maximum independent set on trees admits efficient dynamic programming.','입력이 작으면 완전 탐색이 가능합니다. 구조를 제한할 수도 있습니다. 예를 들어 tree의 최대 독립 집합은 DP로 효율적으로 풀 수 있습니다.'],
   ['Change the guarantee','보장 조건 바꾸기','An approximation algorithm can guarantee a bound on solution quality. Quantum algorithms change the computation model. A speedup on one task does not settle P vs NP.','Approximation algorithm은 해의 품질에 대한 보장을 줄 수 있습니다. Quantum algorithm은 계산 모델을 바꿉니다. 특정 문제에서의 가속만으로 P vs NP가 해결되지는 않습니다.']
  ],
  art:network([point(48,76,'A'),point(176,76,'B'),point(304,76,'C'),point(432,76,'D')],[[0,1],[1,2],[2,3]],false,150),
  ask:['Pick as many vertices as possible without picking neighbors. Does the path structure help?','인접한 두 정점을 함께 고르지 않으면서 최대한 많이 고르세요. 경로 구조가 도움이 될까요?'],
  why:['Choose A and C. For a longer path, either skip the last vertex or take it and skip its neighbor. The best count is max(F[n−1], 1 + F[n−2]).','A와 C를 선택합니다. 마지막 정점을 빼거나, 마지막을 선택하고 이웃을 뺍니다. 최댓값은 max(F[n−1], 1 + F[n−2])입니다.']
 }
];
