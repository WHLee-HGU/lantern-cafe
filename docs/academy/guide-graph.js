export const graphGuides=[
// 08
{
 aim:['Find out why a few long codewords can make an entire message shorter.','긴 codeword가 몇 개 있어도 전체 메시지가 짧아지는 이유를 알아봅니다.'],
 stops:[
  [0,0,['Set a baseline','비교 기준 세우기'],
   ['How many bits would a fixed-length binary code need for these six symbols and 100 occurrences?','여섯 기호가 총 100번 등장합니다. Fixed-length binary code로 몇 bit가 필요한가요?'],
   ['Two bits give only four patterns. Three bits give eight, enough for six symbols, so the payload costs 100 × 3 = 300 bits. We will compare payloads and leave the codebook out of both totals.','2 bit로는 네 가지 패턴만 만듭니다. 3 bit면 여덟 가지가 가능해 여섯 기호를 모두 담으므로 메시지는 100 × 3 = 300 bit입니다. 두 방식 모두 codebook 전송 비용은 제외합니다.']],
  [0,2,['Reinsert the parent','Parent를 다시 넣기'],
   ['The first pair has become a node of weight 14. Which two nodes should merge next?','첫 두 기호를 합친 node의 weight가 14입니다. 다음에는 어느 둘을 합칠까요?'],
   ['The queue now holds 12, 13, 14, 16 and 45. Taking 12 and 13 makes 25. Each round compares every remaining subtree by total frequency, including the one we just built.','현재 queue에는 12, 13, 14, 16, 45가 있습니다. 12와 13을 꺼내면 25가 됩니다. 매번 방금 만든 subtree까지 포함해 남은 모든 subtree의 frequency 합을 비교합니다.']],
  [0,10,['Count bits before labeling','경로에 0과 1을 붙이기 전 계산'],
   ['Can you predict the bit count from the five merges alone?','다섯 번의 merge만으로 전체 bit 수를 예상할 수 있나요?'],
   ['Every merge moves each leaf below it one level deeper. Charging its weight once counts exactly one extra bit per occurrence. The five charges give 14 + 25 + 30 + 55 + 100 = 224 bits, saving 76 bits.','Merge를 할 때마다 그 아래의 모든 leaf가 한 층씩 깊어집니다. 합친 weight를 한 번 더하면 각 기호가 등장할 때마다 늘어난 1 bit를 정확히 셉니다. 14 + 25 + 30 + 55 + 100 = 224 bit이므로 76 bit를 절약합니다.']],
  [0,16,['Decode without separators','구분자 없이 decoding'],
   ['Read 01011100 from the root. Where does each symbol end?','Root에서 01011100을 읽을 때 각 기호는 어디서 끝나나요?'],
   ['Follow 0 to A and restart at the root. The next leaf is B after 101, then F after 1100. The split is 0 | 101 | 1100, because every codeword ends at a leaf.','0을 따라 A에 도착하면 root로 돌아갑니다. 다음은 101을 읽어 B, 그다음은 1100을 읽어 F에 도착합니다. 모든 codeword가 leaf에서 끝나므로 0 | 101 | 1100으로 구분됩니다.']],
  [1,4,['Break a three-way tie','세 node의 동률 처리'],
   ['Three nodes weigh 2 each. If E joins the next pair, must the total cost rise?','Weight가 2인 node가 세 개입니다. 이 중 E를 먼저 합치면 총비용이 늘어날까요?'],
   ['Any pair gives a parent of weight 4. Both tie rules charge 2 + 2 + 4 + 6 = 14 bits. Switch the rule to see E change depth while other leaves compensate.','어느 두 node를 선택해도 parent의 weight는 4입니다. 두 tie rule 모두 비용은 2 + 2 + 4 + 6 = 14 bit입니다. 규칙을 바꾸면 E의 depth 변화가 다른 leaf의 depth 변화로 상쇄됩니다.']],
  [2,8,['Pay for depth','Depth에 따른 비용'],
   ['The deepest leaves need four bits. How can this tree beat a three-bit code?','가장 깊은 leaf에는 4 bit가 필요합니다. 이 tree가 3 bit 고정 길이 방식보다 유리한 이유는 무엇인가요?'],
   ['A and B together occur only 3 times, while E occurs 16 times and needs just one bit. The total is 3×4 + 4×3 + 8×2 + 16×1 = 56 bits. A fixed-width code would spend 31×3 = 93 bits.','A와 B를 합쳐도 세 번만 등장하지만 E는 16번 등장하고 1 bit면 됩니다. 총비용은 3×4 + 4×3 + 8×2 + 16×1 = 56 bit입니다. 고정 길이 방식이라면 31×3 = 93 bit입니다.']]
 ],
 topics:[
  [['What makes a code instantaneous?','즉시 decoding이 가능한 조건'],
   ['Give A the code 0, B the code 01 and C the code 1. The bits 01 could mean B or AC. A prefix-free code avoids this ambiguity because reaching a leaf rules out every longer codeword with that same beginning.','A에 0, B에 01, C에 1을 배정하면 01을 B로도 AC로도 읽을 수 있습니다. Prefix-free code에서는 leaf에 도착하는 순간 같은 비트열로 시작하는 더 긴 codeword가 없으므로 즉시 기호를 결정할 수 있습니다.']],
  [['Why two minima can be siblings','최솟값 둘을 sibling으로 두는 근거'],
   ['Choose a deepest sibling pair in an optimal full binary tree. Swapping a rarer shallow symbol with a more frequent deep symbol changes the cost by (rare − frequent) × (deep − shallow), at most zero. Put both minima there and contract the pair. A cheaper tree for the contracted problem would also improve the original tree after expansion, contradicting optimality.','최적 full binary tree에서 가장 깊은 sibling 한 쌍을 고릅니다. 얕은 곳의 희귀 기호와 깊은 곳의 더 흔한 기호를 바꾸면 비용 변화는 (낮은 빈도 − 높은 빈도) × (깊은 depth − 얕은 depth)로 0 이하입니다. 빈도가 가장 낮은 둘을 그 자리에 놓고 한 node로 합칩니다. 축소된 문제를 더 싸게 풀 수 있다면 다시 펼쳐 원래 tree도 개선할 수 있으므로 최적이라는 가정에 모순입니다.']],
  [['From a tree to a working codec','Tree에서 실제 codec으로'],
   ['A min-heap handles two removals and one insertion per merge. With k distinct symbols there are k − 1 merges, so construction takes O(k log k). Store the path for each symbol in an encoding table. The decoder can then follow one edge per received bit using the shared tree.','Min-heap으로 merge마다 두 번 추출하고 한 번 삽입합니다. 서로 다른 기호가 k개면 merge는 k − 1번이므로 구축 시간은 O(k log k)입니다. 각 기호의 경로는 encoding table에 저장합니다. Decoder는 공유한 tree에서 bit 하나당 edge 하나를 따라갑니다.']]
 ]
},
// 09
{
 aim:['Decide which bags are still worth exploring when you can pack only whole items.','물건을 통째로만 담을 수 있을 때 계속 탐색할 가치가 있는 선택을 구분합니다.'],
 stops:[
  [0,0,['Price the empty space','남은 공간의 가치'],
   ['Where does the upper bound of 115 come from before we choose anything?','어떤 물건도 선택하지 않았는데 upper bound가 115인 이유는 무엇인가요?'],
   ['The values per kilogram are 20, 6, 5 and 2. A and B occupy 7 kg and earn 70. In the fractional relaxation we can use the remaining 9 kg for nine tenths of C, adding 45.','kg당 가치는 차례로 20, 6, 5, 2입니다. A와 B를 담으면 7 kg에 가치가 70입니다. Fractional relaxation에서는 남은 9 kg에 C의 9/10을 담아 45를 더할 수 있습니다.']],
  [0,4,['Choose the next branch','다음 branch 선택'],
   ['We just skipped B. Should the search extend this branch immediately?','방금 B를 제외했습니다. 바로 이 branch를 더 탐색할까요?'],
   ['With A but without B the best fractional fill gives 40 + 50 + 4×2 = 98. Taking both A and B still offers 115. Best-first search returns to that higher bound first.','A를 담고 B를 제외한 경우의 fractional 최댓값은 40 + 50 + 4×2 = 98입니다. A와 B를 모두 담은 경우의 upper bound는 아직 115입니다. Best-first search는 이 값이 더 큰 쪽부터 확장합니다.']],
  [0,5,['Reject a tempting value','높은 가치의 함정'],
   ['Why does Best stay at 70 when A, B and C together are worth 120?','A, B, C의 가치 합이 120인데도 Best가 70인 이유는 무엇인가요?'],
   ['Their weight is 2 + 5 + 10 = 17 kg, one over capacity. The incumbent must be a feasible packing. Adding another positive-weight item can only increase this excess, so we discard the entire branch.','무게 합은 2 + 5 + 10 = 17 kg으로 용량을 1 kg 초과합니다. Incumbent에는 실제로 가능한 조합만 쓸 수 있습니다. 양의 무게를 더하면 초과분이 커지므로 이 branch 전체를 제외합니다.']],
  [0,7,['Recheck the queue','Queue 다시 평가하기'],
   ['A and C raise Best to 90. Can a bag that excludes A still win?','A와 C로 Best가 90이 되었습니다. A를 제외한 조합이 이길 수 있나요?'],
   ['Without A, even a fractional bag earns at most 30 + 50 + 1×2 = 82. That node was worth exploring when Best was 40. Comparing its bound with 90 now saves every remaining decision below it.','A가 없으면 fractional 방식도 최대 30 + 50 + 1×2 = 82입니다. Best가 40일 때는 탐색할 만했던 node입니다. 이제 upper bound를 90과 비교하면 그 아래의 모든 결정을 생략할 수 있습니다.']],
  [1,3,['An exact fit','용량에 꼭 맞는 조합'],
   ['Can a branch stop as soon as its bound ties the incumbent?','Upper bound가 incumbent와 같아지면 이 branch를 멈춰도 될까요?'],
   ['A and B fill all 5 kg and earn 3 + 4 = 7. The bound is also 7, so the branch cannot improve the best value. To list every optimal packing, we would also need to consider ties elsewhere.','A와 B는 5 kg을 모두 채우고 3 + 4 = 7을 얻습니다. Upper bound도 7이므로 이 branch에서 더 높은 값을 얻을 수 없습니다. 최적 조합을 모두 찾는 문제라면 다른 branch에서 동률이 나올 가능성도 살펴야 합니다.']],
  [2,3,['Challenge the ratio rule','가치 비율 규칙 검증'],
   ['A and B leave 20 kg free. Which item should we give up to improve the whole-item result?','A와 B를 담고 20 kg이 남았습니다. 어느 물건을 빼면 더 좋은 0–1 해를 얻을까요?'],
   ['Give up A, the item with the highest value per kilogram. B and C fill 20 + 30 = 50 kg for 220, beating 160. The fractional estimate of 240 spends 20 kg on part of C, a move the actual bag forbids.','kg당 가치가 가장 높은 A를 뺍니다. B와 C로 20 + 30 = 50 kg을 채우면 220이 되어 160보다 큽니다. Fractional 추정값 240은 실제 0–1 배낭에서 불가능한 C의 일부 20 kg을 사용합니다.']]
 ],
 topics:[
  [['Why the ratio bound is safe','비율로 구한 upper bound가 안전한 이유'],
   ['Imagine a fractional packing with 1 kg of a cheaper item while a more valuable kilogram is still available. Exchanging them preserves weight and increases value. Repeating this exchange gives the descending-ratio fill. Since every whole packing also qualifies for the fractional problem, that maximum bounds every feasible descendant.','Fractional packing에서 kg당 가치가 낮은 물건 1 kg을 담았는데 더 비싼 물건 1 kg이 남아 있다고 합시다. 둘을 바꾸면 무게는 같고 가치는 커집니다. 이 교환을 반복하면 비율 내림차순으로 채운 해가 됩니다. 모든 0–1 조합은 fractional 문제에서도 가능하므로 그 최댓값이 모든 하위 해의 upper bound입니다.']],
  [['Why a DP state needs capacity','DP state에 용량을 넣는 이유'],
   ['To add B in Case 2 we need the best earlier packing that leaves 3 kg free. That is K[1,2] when capacity is 5. Reusing only the best earlier value at capacity 5 could count items that no longer fit. A one-row DP must scan capacities downward so each item contributes at most once.','Case 2에서 B를 추가하려면 3 kg을 비워 둔 이전 최적 조합이 필요합니다. 전체 용량이 5일 때 이는 K[1,2]입니다. 용량 5에서 구한 이전 최댓값만 재사용하면 들어가지 않는 물건까지 포함할 수 있습니다. 한 행만 쓰는 DP는 같은 물건을 두 번 담지 않도록 용량을 내림차순으로 순회합니다.']],
  [['Choose a search strategy','탐색 전략 선택'],
   ['Each of n items doubles the number of possible subsets, giving 2ⁿ leaves. Tight bounds can discard large subtrees, but branch and bound can still take exponential time. For integer capacities, DP uses O(nW) time. This is pseudo-polynomial because writing W in binary takes only about log₂ W bits.','물건마다 포함 여부를 선택하므로 n개라면 가능한 subset은 2ⁿ개입니다. 촘촘한 bound는 큰 subtree를 제거하지만 branch and bound의 최악 시간은 지수적입니다. 정수 용량에서 DP는 O(nW) 시간이 걸립니다. W의 이진 표기에는 약 log₂ W bit만 필요하므로 이는 pseudo-polynomial 시간입니다.']]
 ]
},
// 10
{
 aim:['Choose how to store a network by asking which questions it needs to answer quickly.','어떤 질문에 빠르게 답할지에 따라 네트워크 저장 방식을 선택합니다.'],
 stops:[
  [0,0,['Read the arrow','화살표 방향 읽기'],
   ['AB and BC both touch B. Which destinations can a traveler reach from B in one move?','AB와 BC 모두 B에 닿습니다. B에서 한 번에 갈 수 있는 목적지는 어디인가요?'],
   ['The first letter names the departure vertex. AB arrives at B, while BC leaves B. The only entry in Adj[B] will be C.','첫 글자는 출발 vertex입니다. AB는 B에 도착하고 BC는 B에서 출발합니다. 따라서 Adj[B]에 들어갈 유일한 값은 C입니다.']],
  [0,3,['Compare row and column','행과 열 비교'],
   ['How many arrows enter C, and how many leave it?','C로 들어오는 화살표와 나가는 화살표는 각각 몇 개인가요?'],
   ['Column C has a 1 in rows A and B, giving indegree 2. Row C contains only zeros, giving outdegree 0. A traveler can arrive at C and then get stuck.','C열의 A행과 B행에 1이 있으므로 indegree는 2입니다. C행은 모두 0이므로 outdegree는 0입니다. C에 도착할 수는 있지만 거기서 더 이동할 수 없습니다.']],
  [1,1,['Reverse a crossing','반대 방향 기록'],
   ['We recorded A to B. Which entry must change next to allow travel in both directions?','A에서 B로 가는 길을 기록했습니다. 양쪽으로 통행하려면 다음에 어느 칸을 바꿔야 할까요?'],
   ['Write 1 in M[B,A] and append A to Adj[B]. Repeating this pair of writes for each bridge makes the matrix symmetric. A directed network with matching reverse edges can produce the same matrix.','M[B,A]에 1을 쓰고 Adj[B]에 A를 넣습니다. 모든 다리에 대해 양방향을 기록하면 대칭행렬이 됩니다. 모든 edge에 역방향 edge가 있는 directed graph도 같은 행렬을 만들 수 있습니다.']],
  [1,9,['Count each bridge once','다리 수 계산'],
   ['The five lists contain 8 entries. How many bridges and connected components are there?','다섯 list의 항목은 총 8개입니다. 다리와 connected component는 각각 몇 개인가요?'],
   ['Each bridge appears at two endpoints, so there are 8 / 2 = 4 bridges. A, B and C form a triangle. D and E form the second component, so no spanning tree covers all five vertices.','다리마다 양 끝에 기록되므로 다리는 8 / 2 = 4개입니다. A, B, C는 삼각형을 이룹니다. D와 E가 두 번째 component를 이루므로 다섯 vertex 전체를 잇는 spanning tree는 없습니다.']],
  [2,5,['Distinguish a sink from an isolate','Sink와 고립된 vertex 구분'],
   ['Adj[E] is empty. How can we tell whether E is isolated?','Adj[E]가 비어 있습니다. E가 고립되었는지 어떻게 확인하나요?'],
   ['Inspect column E. Its entry at D is 1, so E has an incoming route and is a sink here. An isolated vertex would have both an empty row and an empty column.','E열을 확인합니다. D행에 1이 있어 E에는 들어오는 경로가 있으므로 여기서는 sink입니다. 고립된 vertex라면 행과 열이 모두 0입니다.']]
 ],
 topics:[
  [['What does a route cost?','경로의 비용'],
   ['Suppose A → C costs 9 and A → B → C costs 2 + 3. A direct flight wins by hop count, while two flights win by price. A weighted list stores a destination and cost together. In a cost matrix, use a separate marker such as ∞ for missing routes if zero fares are possible.','A → C는 9, A → B → C는 2 + 3이 든다고 합시다. Hop 수로는 직항, 가격으로는 두 구간이 유리합니다. Weighted list에는 목적지와 비용을 함께 저장합니다. 요금이 0일 수도 있다면 비용 행렬에서 경로가 없는 칸에는 ∞처럼 별도 표시를 사용합니다.']],
  [['Sparse or dense?','Sparse와 dense 구분'],
   ['For 1,000 vertices a matrix reserves 1,000,000 cells. A simple undirected graph can have at most 1,000×999/2 = 499,500 edges. With only 1,200 bridges, lists need 1,000 headers and 2,400 neighbor entries. Frequent direct-edge tests may still justify a matrix when memory permits.','Vertex가 1,000개면 행렬에 1,000,000칸이 필요합니다. Simple undirected graph의 최대 edge 수는 1,000×999/2 = 499,500개입니다. 다리가 1,200개뿐이면 list에는 header 1,000개와 이웃 항목 2,400개가 필요합니다. 직접 연결 여부를 자주 검사하고 메모리가 충분하면 행렬이 유리할 수도 있습니다.']],
  [['Paths, cycles and forests','Path, cycle, forest의 관계'],
   ['A path with k edges makes k moves. In the undirected triangle, removing AC breaks the cycle while preserving a path from A to C via B. Keep DE as well to get a spanning forest. With two components, this forest uses 5 − 2 = 3 edges.','Edge가 k개인 path는 k번 이동합니다. 무방향 삼각형에서 AC를 지우면 cycle이 사라져도 A에서 B를 거쳐 C로 가는 path가 남습니다. DE도 유지하면 spanning forest를 얻습니다. Component가 두 개이므로 5 − 2 = 3개의 edge를 사용합니다.']]
 ]
},
// 11
{
 aim:['Trace how a queue finds the fewest bridges to every reachable island.','Queue로 각 섬까지 건너야 하는 최소 다리 수를 구하는 과정을 따라갑니다.'],
 stops:[
  [0,0,['Set the source','출발점 설정'],
   ['Why can we already write 0 at s while every other distance is ∞?','다른 모든 거리가 ∞인데 s에는 바로 0을 쓸 수 있는 이유는 무엇인가요?'],
   ['Staying at s uses zero bridges, the smallest possible count. Elsewhere ∞ marks a vertex that we have yet to discover. Only after the queue empties does a remaining ∞ prove that no route exists.','s에 머물면 가능한 최소값인 다리 0개를 사용합니다. 다른 곳의 ∞는 아직 발견하지 못한 vertex를 뜻합니다. Queue가 비워진 뒤에도 ∞가 남아 있어야 경로가 없다고 확정합니다.']],
  [0,6,['Predict the queue','다음 queue 예상'],
   ['The queue holds r, t, x. After scanning r, where will v go?','Queue에 r, t, x가 있습니다. r을 조사하면 v는 어디에 들어갈까요?'],
   ['Remove r from the front. Its neighbor s is known, so append only v at the back. The queue becomes [t, x, v], all at distance 2.','맨 앞의 r을 꺼냅니다. 이웃 s는 이미 발견했으므로 v만 맨 뒤에 추가합니다. Queue는 [t, x, v]가 되고 세 vertex의 거리는 모두 2입니다.']],
  [0,10,['Mark on arrival','발견 즉시 표시'],
   ['Both t and x have a bridge to u. When x is scanned next, should it enqueue u again?','t와 x 모두 u로 가는 다리가 있습니다. 다음에 x를 조사할 때 u를 다시 enqueue할까요?'],
   ['No. The scan of t already set d[u] = 3 and π[u] = t before u entered the queue. Scanning x adds y instead. Delaying the mark until dequeue would allow duplicate entries.','아닙니다. t를 조사할 때 u를 queue에 넣기 전에 d[u] = 3과 π[u] = t를 기록했습니다. x를 조사할 때는 y를 추가합니다. Dequeue할 때까지 표시를 미루면 같은 vertex가 중복될 수 있습니다.']],
  [0,16,['Read a route backward','경로 역추적'],
   ['Use only the parent row to reconstruct a shortest path to y. How many bridges does it use?','Parent 행만으로 y까지의 shortest path를 복원하세요. 다리는 몇 개를 사용하나요?'],
   ['Following π gives y → x → w → s. Reverse the chain to travel from s through w and x to y. The three parent links agree with d[y] = 3.','π를 따라가면 y → x → w → s입니다. 순서를 뒤집으면 s에서 w와 x를 거쳐 y에 도착합니다. Parent를 세 번 따라간 결과가 d[y] = 3과 일치합니다.']],
  [1,10,['Reverse the neighbor order','이웃 순서 뒤집기'],
   ['x now leaves the queue before t. What changes in the record for u?','이번에는 x가 t보다 먼저 queue에서 나옵니다. u의 기록에서 어떤 값이 바뀔까요?'],
   ['The first route to u becomes s → w → x → u. Its parent changes from t to x, yet both candidate parents have distance 2. The shortest distance stays 3.','u를 처음 발견하는 경로는 s → w → x → u입니다. Parent가 t에서 x로 바뀌지만 두 후보의 거리는 모두 2입니다. 따라서 최단 거리는 3으로 유지됩니다.']],
  [2,14,['Identify the missing crossing','사라진 연결 찾기'],
   ['Which single edge from Case 1 would bring y back into the tree?','Case 1의 edge 중 어느 하나를 복구하면 y가 tree에 다시 포함될까요?'],
   ['Restore x–y. The existing path to x takes two bridges, so y returns at distance 3. Restoring only x–u would connect two already reachable islands and leave y isolated.','x–y를 복원합니다. x까지 이미 다리 두 개로 갈 수 있으므로 y의 거리는 3입니다. x–u만 복원하면 이미 도달 가능한 두 섬만 연결되고 y는 고립되어 있습니다.']]
 ],
 topics:[
  [['Three colors, two events','세 가지 색과 두 사건'],
   ['In textbook BFS, white means unseen, gray means discovered and black means fully scanned. A vertex gets its distance when it enters the queue. It turns black only after its last neighbor has been checked. In the lab, pale green marks queued vertices and dark green marks those already dequeued, including a scan in progress. Gold highlights the latest event.','교재의 BFS에서 white는 미발견, gray는 발견, black은 이웃 탐색 완료입니다. Enqueue 시점에 거리가 정해지고 마지막 이웃을 확인해야 black이 됩니다. 여기서 연녹색은 queue에 있는 vertex, 진녹색은 탐색 중인 vertex를 포함해 이미 dequeue한 vertex입니다. 금색은 가장 최근에 처리한 대상을 가리킵니다.']],
  [['Where the running time goes','실행 시간 계산'],
   ['Initialization touches all V vertices. A full scan of the first map removes 8 vertices from the queue and examines 18 adjacency entries for 9 undirected bridges. With adjacency lists the total is O(V + E). A matrix scan may inspect V positions for each of V dequeues.','초기화는 V개의 vertex를 모두 다룹니다. 첫 지도에서는 8번 dequeue하고 무방향 다리 9개에 해당하는 adjacency 항목 18개를 확인합니다. Adjacency list를 쓰면 총 O(V + E)입니다. 행렬에서는 V번의 dequeue마다 V칸을 확인할 수도 있습니다.']],
  [['Solve a maze','미로에서 경로 찾기'],
   ['Make each open cell a vertex and connect cells that share a side. The first discovery of the exit fixes the fewest moves, so a single-target search can stop there and follow parents back. If entering mud takes five seconds and a dry cell takes one, minimizing moves no longer guarantees minimum time.','이동 가능한 칸을 vertex로 두고 변을 공유하는 칸을 연결합니다. 출구를 처음 발견하면 최소 이동 수가 확정되므로 목적지가 하나라면 멈추고 parent를 역추적할 수 있습니다. 진흙 칸은 5초, 마른 칸은 1초가 걸리면 최소 이동 수가 최소 시간을 보장하지 않습니다.']]
 ]
},
// 12
{
 aim:['Use discovery and finish times to explain what each arrow tells us about a DFS forest.','Discovery time과 finish time을 이용해 DFS forest의 화살표를 분류합니다.'],
 stops:[
  [0,0,['Count the timestamps','Vertex마다 몇 번 기록할까?'],
   ['Six vertices are present, and E and F are unreachable from A. What will the last timestamp be?','Vertex는 여섯 개이고 A에서 E와 F에 도달할 수 없습니다. 마지막 timestamp는 얼마일까요?'],
   ['A full DFS forest restarts at each unseen root. Every vertex gets one discovery and one finish event on the same clock. The last time is therefore 2×6 = 12.','전체 DFS forest를 만들 때는 아직 방문하지 않은 root에서 다시 시작합니다. 각 vertex의 discovery와 finish를 하나의 시계에 한 번씩 기록합니다. 마지막 시각은 2×6 = 12입니다.']],
  [0,5,['Inspect an active ancestor','활성 상태의 조상 확인'],
   ['The active calls are A, B, D. What happens when D scans the arrow to A?','현재 호출은 A, B, D 순으로 쌓여 있습니다. D가 A로 향하는 화살표를 보면 어떻게 할까요?'],
   ['A is still active, so D → A is a back edge. The tree path A → B → D plus that edge gives a directed cycle. We can finish D at time 4 without another call to A.','A가 아직 활성 상태여서 D → A는 back edge입니다. Tree 경로 A → B → D에 이 edge를 더하면 directed cycle이 생깁니다. A를 다시 호출하지 않고 시각 4에 D를 종료합니다.']],
  [0,10,['Inspect a finished target','종료된 목적지 확인'],
   ['C discovers an arrow to D. Was D ever inside the call for C?','C에서 D로 향하는 화살표를 봅니다. D의 호출 구간이 C의 호출 안에 있었나요?'],
   ['D finished at time 4 and C entered at time 6. Their intervals are disjoint, so C → D is a cross edge. D belongs to the branch reached through B.','D는 시각 4에 종료했고 C는 시각 6에 진입했습니다. 두 구간이 겹치지 않으므로 C → D는 cross edge입니다. D는 B를 통해 방문한 가지에 속합니다.']],
  [1,10,['Recognize a shortcut','지름길 분류하기'],
   ['A is about to inspect A → C. The target has finished again. Why is this case different?','이제 A가 A → C를 확인합니다. 이번에도 목적지가 종료된 상태인데 이전과 어떤 차이가 있나요?'],
   ['C entered at 3 and finished at 6, entirely inside the active call for A. B discovered C first, so A → C is an extra edge to a descendant. That makes it a forward edge.','C는 3에 진입하고 6에 종료해 활성 호출 A의 구간 안에 있습니다. B가 먼저 C를 발견했으므로 A → C는 자손으로 향하는 추가 edge입니다. 이를 forward edge라고 합니다.']],
  [2,5,['Resume the forest','Forest 이어서 탐색'],
   ['E and F have finished. Which vertex receives timestamp 5, and can the search still find a cycle?','E와 F가 종료되었습니다. 어느 vertex가 시각 5를 받고, 탐색 중 cycle을 더 찾을 수 있을까요?'],
   ['The next unseen root is A, so d[A] = 5. The new tree follows B, C and D, where D → A closes a cycle. A search restricted to the first root would miss it.','다음 미발견 root는 A이므로 d[A] = 5입니다. 새 tree에서 B, C, D를 따라가면 D → A가 cycle을 만듭니다. 첫 root에서만 탐색했다면 이 cycle을 놓쳤을 것입니다.']]
 ],
 topics:[
  [['The parenthesis theorem','Parenthesis theorem과 구간의 관계'],
   ['Write an opening parenthesis on entry and a closing one on return. The most recent unfinished call always returns first, so intervals nest or remain disjoint. For distinct u and v, the inequalities d[u] < d[v] < f[v] < f[u] identify v as a descendant of u.','진입할 때 여는 괄호, 복귀할 때 닫는 괄호를 씁니다. 종료되지 않은 호출 중 가장 최근 것이 먼저 복귀하므로 구간은 포함 관계이거나 서로 겹치지 않습니다. 서로 다른 u와 v에서 d[u] < d[v] < f[v] < f[u]이면 v는 u의 자손입니다.']],
  [['When edges go both ways','무방향 edge 처리'],
   ['An undirected edge appears in both neighbor lists. When DFS reaches a child, the reverse entry for its own tree edge simply leads to its parent. Skip that same edge before testing for a cycle. Every remaining non-tree edge in a simple undirected DFS connects an ancestor and a descendant.','무방향 edge는 양쪽 이웃 목록에 나타납니다. 자식에 도착하면 방금 사용한 tree edge의 역방향 항목이 parent를 가리킵니다. Cycle을 판별할 때 이 동일한 edge는 건너뜁니다. Simple undirected graph의 DFS에서 남은 non-tree edge는 모두 조상과 자손을 잇습니다.']],
  [['What the call stack remembers','Call stack의 역할'],
   ['A suspended call needs its vertex and the next neighbor to inspect. An explicit stack of those pairs reproduces recursive DFS, including finish times. With lists, each entry is inspected once for Θ(V + E) work. A single long chain may require V active calls.','중단된 호출은 현재 vertex와 다음에 확인할 이웃의 위치를 기억해야 합니다. 이 쌍을 명시적 stack에 쌓으면 finish time까지 재귀 DFS와 똑같이 재현합니다. List의 각 항목을 한 번씩 확인하므로 총 Θ(V + E)입니다. 긴 사슬에서는 활성 호출이 V개까지 필요합니다.']]
 ]
},
// 13
{
 aim:['Build a valid order for a set of prerequisites, then find the rule that makes one impossible.','선행 조건을 만족하는 순서를 찾고 이를 불가능하게 만드는 규칙을 확인합니다.'],
 stops:[
  [0,0,['Find the first choices','첫 선택지 찾기'],
   ['Which garments can go first? Read AB as “A before B.”','AB를 “A가 B보다 먼저”로 읽으세요. 어떤 물건부터 착용할 수 있나요?'],
   ['A, C and F have indegree zero. B needs A and D needs C. E must wait for both B and D, so its initial indegree is 2.','A, C, F의 indegree가 0입니다. B는 A를, D는 C를 기다립니다. E는 B와 D가 모두 필요하므로 초기 indegree가 2입니다.']],
  [0,3,['Update one dependency','선행 조건 하나 해제'],
   ['We have chosen B. Will removing B → E make the coat available?','B를 선택했습니다. B → E를 제거하면 바로 외투를 입을 수 있나요?'],
   ['The count at E falls from 2 to 1. The rule D → E still requires the tie. With the ascending tie rule, C comes next among the available choices C and F.','E의 값은 2에서 1로 줄어듭니다. D → E 규칙 때문에 아직 넥타이가 필요합니다. 가능한 C와 F 중 오름차순 규칙으로 C를 먼저 고릅니다.']],
  [0,8,['Move the watch','시계 위치 바꾸기'],
   ['A, B, C and D are done. How many places could F occupy if we keep the order A B C D E fixed?','A, B, C, D가 끝났습니다. A B C D E의 상대 순서를 유지하면 F를 어디에 넣을 수 있나요?'],
   ['There are six slots, including the beginning and end. No edge enters or leaves F. Inserting it anywhere preserves the relative positions of all dependent pairs.','맨 앞과 맨 뒤를 포함해 여섯 자리가 있습니다. F에는 들어오거나 나가는 edge가 없습니다. 어디에 넣어도 선행 조건이 있는 모든 쌍의 상대 순서는 유지됩니다.']],
  [1,13,['Verify a different order','다른 순서 검증'],
   ['How can F C D A B E be valid when B was second in Case 1?','Case 1에서 B는 두 번째였습니다. F C D A B E도 유효한 이유는 무엇인가요?'],
   ['Check the four arrows individually. A precedes B, C precedes D, and D and B both precede E. Independent vertices can exchange positions when the changed order respects every edge.','화살표 네 개를 각각 확인합니다. A는 B 앞에, C는 D 앞에 있고 D와 B는 모두 E 앞에 있습니다. 모든 edge의 방향을 지키면 독립적인 vertex의 위치를 바꿀 수 있습니다.']],
  [2,6,['Explain a deadlock','진행이 막힌 이유'],
   ['After C, D and F, can another tie rule rescue the remaining three garments?','C, D, F를 선택한 뒤 동률 처리 규칙을 바꾸면 나머지 세 물건도 착용할 수 있나요?'],
   ['No. A → B → E → A would require A to come before itself. Each remaining vertex has an unfinished prerequisite, so the set of available choices is empty.','아닙니다. A → B → E → A를 만족하려면 A가 자신보다 먼저 와야 합니다. 남은 모든 vertex에 미완료 선행 조건이 있으므로 선택 가능한 집합이 비었습니다.']]
 ],
 topics:[
  [['Why a nonempty DAG has a source','비어 있지 않은 DAG에 source가 있는 이유'],
   ['Suppose every vertex has an incoming edge. Start anywhere and follow predecessors. A finite graph forces a repeated vertex, giving a directed cycle. Thus a nonempty DAG has a zero-indegree vertex, and removing it leaves another DAG.','모든 vertex에 들어오는 edge가 있다고 가정합니다. 임의의 위치에서 predecessor를 계속 따라가면 유한한 그래프이므로 어떤 vertex가 반복되어 directed cycle이 생깁니다. 따라서 비어 있지 않은 DAG에는 indegree가 0인 vertex가 있고 이를 지운 뒤에도 DAG입니다.']],
  [['Derive the DFS ordering','DFS로 순서 도출'],
   ['Consider an edge u → v when DFS inspects it. An unseen v finishes before the call for u returns. A finished v already has a smaller finish time, and an active v would imply a cycle. Prepending each vertex as it finishes therefore puts u before v on every DAG edge in Θ(V + E) time with adjacency lists.','DFS가 u → v를 확인할 때를 봅니다. 미발견 v라면 u의 호출이 복귀하기 전에 v가 종료합니다. 종료된 v는 이미 finish time이 더 작고 활성 v라면 cycle이 생깁니다. 따라서 종료할 때마다 맨 앞에 붙이면 DAG의 모든 edge에서 u가 v보다 먼저 오며 adjacency list 기준 Θ(V + E)입니다.']],
  [['What a stalled queue proves','Queue가 멈췄을 때의 해석'],
   ['Add E → F to the cyclic example. F must now wait forever even though it lies outside the cycle. A stalled queue proves that the remaining graph contains a cycle. To show exactly which rules conflict, trace a DFS back edge or inspect strongly connected components.','Cycle이 있는 예제에 E → F를 추가합니다. F는 cycle 밖에 있어도 계속 기다리게 됩니다. 남은 vertex가 있는데 queue가 비면 남은 그래프 안에 cycle이 존재합니다. 충돌하는 규칙을 정확히 찾으려면 DFS back edge를 추적하거나 strongly connected component를 확인합니다.']]
 ]
},
// 14
{
 aim:['Group vertices by mutual reachability using two DFS passes.','DFS를 두 번 실행해 서로 왕복 가능한 지점들을 그룹으로 나눕니다.'],
 stops:[
  [0,0,['Test a round trip','왕복 가능성 확인'],
   ['Can you travel from A to F and return using the current arrows?','현재 화살표를 따라 A에서 F로 갔다가 돌아올 수 있나요?'],
   ['A → B → C → D → E → F reaches F. From F the only choices stay within D, E and F because C → D points into their loop. One DFS from A can reach all six vertices even though they form two SCCs.','A → B → C → D → E → F를 따라 F까지 갑니다. C → D가 D, E, F 쪽으로만 들어가므로 F에서는 이 세 곳 안에서만 움직입니다. SCC가 두 개여도 A에서 출발한 한 번의 DFS는 여섯 vertex를 모두 방문합니다.']],
  [0,3,['Build the finish list','종료 순서 목록 만들기'],
   ['F, E and D have finished in that order. Why does the list begin with D?','F, E, D 순으로 종료했습니다. 목록이 D로 시작하는 이유는 무엇인가요?'],
   ['We prepend a vertex when it finishes. D finished later than E and F, so the list reads D, E, F. C, B and A will go to the front in turn, leaving A first.','종료할 때마다 vertex를 맨 앞에 붙입니다. D가 E와 F보다 늦게 끝나 목록은 D, E, F입니다. 뒤이어 C, B, A가 차례대로 앞에 붙어 최종적으로 A가 첫 번째가 됩니다.']],
  [0,7,['Try the wrong root','다른 root로 시작하면?'],
   ['On the transpose, what goes wrong if we start at D instead of A?','Transpose에서 A 대신 D부터 시작하면 어떤 문제가 생길까요?'],
   ['The bridge has reversed to D → C. Starting at D would reach both loops and incorrectly merge them into one DFS tree. Starting at A confines the first tree to A, C and B.','두 고리 사이의 edge가 D → C로 뒤집혔습니다. D부터 시작하면 양쪽에 모두 도달해 한 DFS tree로 잘못 묶습니다. A부터 시작하면 첫 tree에 A, C, B만 들어갑니다.']],
  [0,10,['Protect a finished component','찾은 component 유지'],
   ['The next root is D. Why will D → C cause no trouble now?','다음 root는 D입니다. 이제 D → C가 문제가 되지 않는 이유는 무엇인가요?'],
   ['C already belongs to the first tree and stays marked throughout the second pass. The new call can reach only D, F and E among unseen vertices. These three form the second SCC.','C는 첫 tree에 속하며 두 번째 탐색이 끝날 때까지 방문 표시를 유지합니다. 새 호출에서 방문할 수 있는 미발견 vertex는 D, F, E뿐입니다. 이 셋이 두 번째 SCC입니다.']],
  [1,0,['Close the return route','돌아오는 경로 추가'],
   ['One new edge F → A connects the loops. How many SCCs will remain?','F → A를 추가해 두 고리를 연결했습니다. SCC는 몇 개 남을까요?'],
   ['All six vertices form one SCC. C → D carries travelers into the second loop and F → A brings them back. Each loop already lets a traveler reach either crossing from any of its own vertices.','여섯 vertex가 하나의 SCC를 이룹니다. C → D를 통해 두 번째 고리로 가고 F → A로 돌아옵니다. 각 고리 안에서는 어디서나 다른 고리로 나가는 지점까지 갈 수 있습니다.']],
  [2,7,['A chain of singletons','한 방향 사슬의 SCC'],
   ['We began at C in a chain of six vertices. Can any two vertices share an SCC?','여섯 vertex의 사슬에서 C로 시작했습니다. 같은 SCC에 두 vertex가 들어갈 수 있나요?'],
   ['Every edge advances along the chain, so a return path between distinct vertices is impossible. Each vertex reaches itself by a zero-edge path. The second pass finds six singleton SCCs.','모든 edge가 사슬의 앞쪽으로만 향하므로 서로 다른 두 vertex 사이에 돌아오는 경로가 없습니다. 각 vertex는 길이 0인 경로로 자신에게 도달합니다. 두 번째 탐색에서 원소가 하나인 SCC 여섯 개를 찾습니다.']]
 ],
 topics:[
  [['Why the latest finish wins','가장 늦게 종료한 SCC를 먼저 고르는 이유'],
   ['Write F(X) for the largest finish time in component X. For an edge X → Y between distinct SCCs, if X is discovered first, DFS reaches Y and finishes it before returning from X. If Y is discovered first, it cannot reach X and finishes before X begins. Either way F(X) > F(Y), so the largest remaining F identifies a source among the remaining components.','Component X의 최대 finish time을 F(X)라 합시다. 서로 다른 SCC 사이에 X → Y가 있을 때 X를 먼저 발견하면 DFS가 Y에 도달해 X에서 복귀하기 전에 Y를 마칩니다. Y를 먼저 발견하면 X로 갈 수 없으므로 X의 탐색이 시작되기 전에 종료합니다. 어느 쪽이든 F(X) > F(Y)이므로 남은 F의 최댓값은 남은 component 중 source를 가리킵니다.']],
  [['Two passes in linear time','두 번의 선형 탐색'],
   ['Build the transpose by appending u to the reverse list for v once per edge u → v. Record finish order as DFS returns, then scan that order backward. Two DFS passes and one reversal cost Θ(V + E) with adjacency lists. Contracting each SCC yields a DAG, since a cycle of components would make them mutually reachable.','각 u → v에 대해 v의 역방향 list에 u를 한 번 추가해 transpose를 만듭니다. DFS 복귀 순서를 기록한 뒤 거꾸로 읽습니다. Adjacency list로 DFS 두 번과 방향 전환 한 번에 Θ(V + E)가 걸립니다. SCC를 각각 하나로 축약하면 DAG가 됩니다. Component 간 cycle이 있다면 서로 왕복할 수 있어 하나로 묶여야 하기 때문입니다.']],
  [['Compute a critical path','Critical path 계산'],
   ['Assume independent tasks can run in parallel. Dressing takes 6.5 minutes after choosing clothes (3) and showering (8.5), so it ends at max(3, 8.5) + 6.5 = 15. Breakfast ends at 10.5. Leaving takes 1 more minute after both, giving 16. Store the predecessor with the latest finish at each join to reconstruct the critical path.','독립 작업은 병렬로 실행할 수 있다고 가정합니다. 옷 고르기 3분과 샤워 8.5분을 마친 뒤 옷 입기에 6.5분이 걸려 max(3, 8.5) + 6.5 = 15분에 끝납니다. 아침 식사는 10.5분에 끝납니다. 둘 다 마친 뒤 외출에 1분이 걸려 총 16분입니다. 각 합류 지점에서 가장 늦게 끝난 predecessor를 저장하면 critical path를 복원할 수 있습니다.']],
  [['Separate articulation points from bridges','Articulation point와 bridge 구분'],
   ['In an undirected DFS, a root is an articulation point exactly when it has at least two DFS children. For a non-root v and child w, equality low[w] = d[v] already makes v an articulation point because the subtree can return to v but no higher. The tree edge (v,w) is a bridge only when low[w] > d[v]. Two cycles sharing only v illustrate how distinct biconnected blocks can share a vertex.','무방향 DFS의 root는 DFS child가 둘 이상일 때만 articulation point입니다. Root가 아닌 v와 child w에서 low[w] = d[v]이면 subtree가 v까지 돌아올 수 있지만 그 위로는 가지 못해 v가 articulation point입니다. Tree edge (v,w)는 low[w] > d[v]일 때만 bridge입니다. 두 cycle이 v만 공유하는 예를 보면 서로 다른 biconnected block이 vertex 하나를 공유할 수 있습니다.']]
 ]
},
// 15
{
 aim:['Compare two ways to connect every station while spending as little as possible.','모든 역을 최소 비용으로 연결하는 두 가지 방법을 비교합니다.'],
 stops:[
  [0,0,['Count the required links','필요한 연결 수 계산'],
   ['Eight stations start separately. How many successful merges are needed, and which cost-1 edges could go first?','여덟 역이 따로 있습니다. 몇 번의 merge가 필요하고, 어떤 비용 1의 edge를 먼저 고를 수 있을까요?'],
   ['Each successful merge reduces the component count by one, so reaching one takes seven merges. Both r–v and t–x cost 1. Kruskal can start with either because each joins two separate components.','Merge에 성공할 때마다 component 수가 하나씩 줄어 하나가 되려면 일곱 번이 필요합니다. r–v와 t–x의 비용이 모두 1입니다. 둘 다 서로 다른 component를 이으므로 Kruskal은 어느 쪽부터 시작해도 됩니다.']],
  [0,9,['Choose a safe crossing','안전한 연결 선택'],
   ['Take the cut with s and w on one side. Which crossing is cheapest, and does this cut respect the chosen forest?','s와 w만 한쪽에 두는 cut을 만듭니다. 가장 저렴한 횡단 edge는 무엇이고, 이 cut은 선택한 forest를 보존하나요?'],
   ['The selected edge s–w stays inside, and every other selected edge stays outside. The crossing costs are 5 for s–r, 7 for w–t and 3 for w–x. The cut property makes w–x a safe choice.','이미 선택한 s–w는 안쪽에 있고 나머지 선택된 edge는 모두 바깥쪽에 있습니다. Cut을 가로지르는 s–r은 5, w–t는 7, w–x는 3입니다. Cut property에 따라 w–x를 안전하게 추가할 수 있습니다.']],
  [0,11,['Detect a cycle','Cycle 판별'],
   ['Should the cost-4 edge x–u be added before the cost-5 edge r–s?','비용 5의 r–s를 보기 전에 비용 4의 x–u를 추가할까요?'],
   ['The path x–t–u already links the endpoints, so x–u closes a cycle. A disjoint-set query gives find(x) = find(u). The next edge r–s joins separate components and reduces their count from three to two.','x–t–u 경로로 양 끝이 이미 연결되어 x–u를 추가하면 cycle이 생깁니다. Disjoint-set에서 find(x) = find(u)입니다. 다음 r–s는 서로 다른 component를 이어 개수를 셋에서 둘로 줄입니다.']],
  [0,15,['Identify a forced edge','반드시 필요한 edge'],
   ['Can we avoid paying 6 for x–y by trying the remaining w–t route?','남은 w–t를 이용해 x–y 비용 6을 피할 수 있을까요?'],
   ['Only x–y touches y, so every spanning tree must contain it. The existing six links cost 14. Adding x–y raises the total to 20 and connects the last component.','y에 닿는 edge는 x–y뿐이어서 모든 spanning tree에 반드시 들어갑니다. 이미 선택한 여섯 연결의 비용은 14입니다. x–y를 더하면 총 20으로 마지막 component까지 연결됩니다.']],
  [1,2,['Update the Prim frontier','Prim의 경계 갱신'],
   ['Prim has reached s and w. Why is the next edge worth 3 when two edges worth 1 are available on the map?','Prim이 s와 w에 도달했습니다. 지도에 비용 1인 edge가 두 개나 있는데 다음 edge의 비용은 왜 3일까요?'],
   ['Neither cost-1 edge touches the current tree. Among the crossing edges, w–x costs 3, below 5 and 7. Once x joins, t can connect for 1 through x, so its key drops from 7 to 1.','비용 1의 두 edge는 현재 tree에 닿지 않습니다. 경계를 가로지르는 edge 중 w–x의 비용 3이 5와 7보다 작습니다. x를 추가하면 t가 x를 통해 비용 1로 연결될 수 있어 key가 7에서 1로 줄어듭니다.']],
  [2,17,['Diagnose disconnection','연결 실패 원인'],
   ['Six edges cost only 12. Is this a cheaper spanning tree for all eight stations?','여섯 edge의 총비용은 12입니다. 여덟 역을 모두 잇는 더 저렴한 spanning tree를 찾은 걸까요?'],
   ['The edge list leaves y isolated. Six merges leave 8 − 6 = 2 components, giving a minimum spanning forest. The prices also changed, so compare total costs only after checking that the inputs and coverage agree.','Edge 목록에서 y는 고립되어 있습니다. 여섯 번 합친 뒤 8 − 6 = 2개의 component가 남아 minimum spanning forest를 얻습니다. 가격도 달라졌으므로 입력과 연결 범위가 같은지 확인한 뒤 총비용을 비교합니다.']]
 ],
 topics:[
  [['Preserve the invariant','Invariant 유지'],
   ['At each step there must exist an MST containing every chosen edge. Being acyclic alone is insufficient. In a triangle with weights 1, 2 and 8, choosing the weight-8 edge first creates no cycle but rules out the optimum of 3. A light edge across a cut respecting the current choices preserves the invariant.','매 단계에서 지금까지 고른 모든 edge를 포함하는 MST가 적어도 하나 있어야 합니다. Cycle이 없다는 조건만으로는 부족합니다. 비용 1, 2, 8의 삼각형에서 8을 먼저 고르면 cycle은 없지만 최적 비용 3을 달성할 수 없습니다. 현재 선택을 보존하는 cut에서 가장 가벼운 횡단 edge를 고르면 invariant를 유지합니다.']],
  [['Maintain components efficiently','Component 관리 비용'],
   ['Kruskal starts with one disjoint set per vertex. Union by rank and path compression make the sequence of find and union operations nearly linear. For a connected graph, sorting by weight takes O(E log E) time and dominates this implementation. When several edges tie, different choices may give equally cheap trees.','Kruskal은 vertex마다 별도 집합을 만듭니다. Union by rank와 path compression으로 전체 find와 union 연산을 거의 선형 시간에 처리합니다. 연결 그래프에서 이 구현의 주된 비용은 weight 정렬에 드는 O(E log E)입니다. 같은 weight가 여럿이면 서로 다른 선택으로 같은 최적 비용을 얻을 수도 있습니다.']],
  [['What a Prim key measures','Prim의 key가 나타내는 값'],
   ['For an outside vertex, key records the cheapest single edge into the growing tree. A parent pointer records the endpoint already inside. With adjacency lists and an indexed binary heap, Prim runs in O((V + E) log V) time. For dense graphs, scanning a matrix and a key array in O(V²) time may be simpler.','Tree 밖의 vertex에 대해 key는 현재 tree에 들어가는 단일 edge의 최소 비용입니다. Parent 포인터는 이미 안에 있는 끝점을 기록합니다. Adjacency list와 indexed binary heap을 쓰면 Prim의 시간은 O((V + E) log V)입니다. Dense graph에서는 행렬과 key 배열을 O(V²)에 순회하는 편이 단순할 수 있습니다.']]
 ]
}
];
