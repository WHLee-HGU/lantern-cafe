// Each stop points to a zero-based sample and an actual frame of its trace.
export const introGuides=[
{
 aim:['Decide whether a proposed sorting result deserves to pass, even when several books share a key.','같은 key를 가진 책이 여러 권일 때도 정렬 결과가 올바른지 판정해 보세요.'],
 stops:[
  [0,0,['State the contract','조건 정하기'],
   ['Both lists have four keys. What must you still check before accepting the output?','두 목록 모두 key가 네 개입니다. 출력을 받아들이려면 무엇을 더 확인해야 할까요?'],
   ['Read the output from left to right. Each key must be at least as large as the one before it. Each occurrence must also correspond to a different input item, including both copies of 3.','출력을 왼쪽부터 읽을 때 각 key는 바로 앞 key 이상이어야 합니다. 또 3 두 개를 포함해 출력의 각 항목에 서로 다른 입력 항목이 하나씩 대응해야 합니다.']],
  [0,1,['Build the inventory','개수 세기'],
   ['If you used a set of keys, what information about 3 would disappear?','key를 set에 담으면 3에 대한 어떤 정보가 사라질까요?'],
   ['A set records only that 3 exists. A frequency map starts with counts 1, 1 and 2 for keys 1, 2 and 3. Every accepted key spends one of those counts.','Set은 3의 존재만 기록합니다. Frequency map에는 key 1, 2, 3의 개수가 각각 1, 1, 2로 기록됩니다. 출력 항목을 하나 통과시킬 때마다 해당 개수를 하나 줄입니다.']],
  [0,4,['Allow a tie','같은 값 허용하기'],
   ['One 3 has passed. Will the next 3 violate either requirement?','3 하나가 통과했습니다. 다음 3은 두 조건 중 하나라도 어길까요?'],
   ['No. Equal neighbors satisfy nondecreasing order, and the counter for 3 still holds one copy. After the next step all four input items have been accounted for.','두 조건을 모두 만족합니다. 이웃한 값이 같아도 nondecreasing order이고, 3의 counter에는 아직 하나가 남아 있습니다. 다음 단계가 끝나면 네 항목을 모두 사용합니다.']],
  [1,4,['Catch a substitution','바꿔치기 찾기'],
   ['The last key is 4. Which test will reject it, and which input key will remain?','마지막 key는 4입니다. 어떤 검사에서 거절되고 어떤 입력 key가 남을까요?'],
   ['The pair 3, 4 passes the order test. There is no copy of 4 to spend, and one 3 is still unused. Even an increasing list can lose a book.','3, 4는 순서 검사를 통과합니다. 그러나 쓸 수 있는 4가 없고 3이 하나 남습니다. 값이 증가하는 목록에서도 책을 잃어버릴 수 있습니다.']],
  [2,3,['Find the first witness','첫 오류 찾기'],
   ['All four keys are present. Where can the checker stop early?','네 key가 모두 있습니다. 어디에서 검사를 일찍 끝낼 수 있을까요?'],
   ['The third key is 2, immediately after 3. This adjacent decrease at zero-based index 2 violates the order requirement. No later key can repair that pair.','세 번째 key인 2가 3 바로 뒤에 옵니다. 0부터 세면 index 2에서 이웃한 값이 감소하므로 순서 조건을 위반합니다. 뒤에 어떤 값이 와도 이 쌍은 바뀌지 않습니다.']]
 ],
 topics:[
  [['What does a verifier prove?','Verifier는 무엇을 증명할까요?'],
   ['After checking k positions, each counter equals its input frequency minus its frequency in the checked prefix. Rejection prevents a negative count. After n successful checks the counters sum to zero, so every counter is zero. The adjacent comparisons also give the entire order by transitivity.','k개 위치를 검사하면 각 counter는 입력 빈도에서 확인한 prefix의 빈도를 뺀 값입니다. 음수가 되기 전에 거절하므로 n개가 통과해 합이 0이면 모든 counter가 0입니다. 이웃 비교의 추이성으로 전체 순서도 보장됩니다.']],
  [['Designing a solution and testing it','해법 설계와 검증'],
   ['A sorting algorithm has to produce a valid list. This verifier receives a candidate and checks it. Passing one test establishes a fact about that pair of lists. To challenge a sorting algorithm, keep the smallest input that produces a rejected candidate and identify the broken condition.','Sorting algorithm은 올바른 목록을 만들어야 합니다. 여기서는 verifier에 후보를 주고 검사합니다. 한 번 통과하면 그 입력과 출력 쌍에 대해서만 알 수 있습니다. 정렬 방법의 오류를 찾으려면 거절된 출력을 만드는 가장 작은 입력을 남기고 어떤 조건을 어겼는지 밝히세요.']],
  [['What counts as an improvement?','어떤 개선을 원하나요?'],
   ['Searching for each output key in a fresh scan of the unused input can take quadratic time. A hash table with expected constant-time operations lets us check n items in expected linear time using k counters for k distinct keys. If the keys are digits 0 through 9, ten array slots give direct access and a worst-case linear bound.','출력 key마다 미사용 입력을 처음부터 찾으면 quadratic time이 걸릴 수 있습니다. 연산당 기대 시간이 상수인 hash table을 쓰면 서로 다른 key k개에 counter k개를 두고 n개를 기대 linear time에 검사합니다. 0~9만 허용하면 배열 열 칸으로 직접 접근해 최악에도 선형 시간입니다.']]
 ]
},
{
 aim:['Trace a moving gap and use it to explain correctness, running time and stability.','빈칸의 이동을 따라가며 correctness, running time, stability를 설명해 보세요.'],
 stops:[
  [0,0,['Choose a starting point','시작 위치 정하기'],
   ['Why can the first pass start at index 1 with 4 as the key?','왜 index 1의 4부터 첫 pass를 시작할까요?'],
   ['Index 0 already contains a sorted one-item prefix, [27]. In one-based notation this pass starts at position 2. Both conventions leave exactly one earlier key to inspect.','Index 0에는 원소가 하나여서 이미 정렬된 prefix [27]이 있습니다. 1부터 세는 표기에서는 두 번째 위치에서 시작합니다. 어느 표기든 앞의 key 한 개를 검사합니다.']],
  [0,7,['Stop at the boundary','삽입 경계 찾기'],
   ['After 27 shifts right, must 4 move too? Where will 21 land?','27을 오른쪽으로 옮겼습니다. 4도 옮겨야 할까요? 21은 어디에 놓일까요?'],
   ['The comparison 4 > 21 is false. Everything to the left is already at most 4, so place 21 at index 1. The prefix becomes [4, 21, 27].','4 > 21은 거짓입니다. 왼쪽의 나머지 값도 모두 4 이하이므로 index 1에 21을 넣습니다. Prefix는 [4, 21, 27]이 됩니다.']],
  [0,13,['Protect the smallest key','최솟값 보관하기'],
   ['How many shifts will inserting 1 require? What prevents it from being overwritten?','1을 넣으려면 shift가 몇 번 필요할까요? 1이 덮어써지지 않게 하려면 어떻게 할까요?'],
   ['All four earlier keys exceed 1. Save 1 in a separate variable, then move 38, 27, 21 and 4 one position right in that order. This leaves index 0 free.','앞의 네 key가 모두 1보다 큽니다. 1을 별도 변수에 저장한 뒤 38, 27, 21, 4 순으로 한 칸씩 오른쪽으로 옮깁니다. 그러면 index 0이 비게 됩니다.']],
  [0,23,['Predict the counters','Counter 예측하기'],
   ['There have been eight key comparisons and six shifts. What will the totals be after inserting 12?','지금까지 key 비교 8회, shift 6회입니다. 12를 넣고 나면 각각 몇 회일까요?'],
   ['The keys 38, 27 and 21 each require a comparison and a shift. Comparing 4 with 12 stops the search without a shift. The totals become 12 comparisons and 9 shifts.','38, 27, 21은 각각 비교와 shift가 필요합니다. 4와 12를 비교하면 shift 없이 멈춥니다. 합계는 비교 12회, shift 9회입니다.']],
  [1,5,['Follow identical keys','같은 key 구별하기'],
   ['Call the first 3 red and the next 3 blue. With ≥, which will come first?','첫 3을 빨강, 다음 3을 파랑이라고 부릅시다. ≥를 쓰면 어느 색이 먼저 올까요?'],
   ['Blue goes before red because 3 ≥ 3 moves red to the right. The third 3 will pass them both. Switch to > and run again to preserve the original order of equal keys.','3 ≥ 3이 참이라 빨강이 오른쪽으로 이동해 파랑이 먼저 옵니다. 세 번째 3은 둘 다 앞지릅니다. >로 바꿔 다시 실행하면 같은 key의 원래 순서가 유지됩니다.']],
  [2,1,['Count a sorted run','정렬된 경우 세기'],
   ['If every comparison fails immediately, how many comparisons will six keys still need?','모든 비교가 바로 거짓이면 여섯 key에 비교가 몇 번 필요할까요?'],
   ['Each of the five insertions still checks its left neighbor once. There are five key comparisons and zero shifts. The outer loop alone takes linear time.','다섯 번의 삽입마다 왼쪽 이웃을 한 번씩 확인합니다. Key 비교 5회에 shift는 0회입니다. 바깥 loop만으로도 선형 시간이 듭니다.']]
 ],
 topics:[
  [['Prove the loop invariant','Loop invariant 증명하기'],
   ['At the start of pass i, the first i positions hold the original first i items in sorted order. One item gives the base case. Moving only larger keys right preserves their relative order, and filling the gap restores the same claim for i + 1. At i = n the claim covers the full array.','Pass i가 시작할 때 앞 i칸에는 원래의 앞 i개 항목이 정렬되어 있습니다. 한 항목이 base case입니다. 큰 key들만 오른쪽으로 옮기면 그들끼리의 순서가 유지되고 빈칸을 채우면 i + 1에서도 명제가 성립합니다. i = n이면 배열 전체에 적용됩니다.']],
  [['From inversions to average time','Inversion과 평균 시간'],
   ['With >, each shift removes one inversion, a pair out of order. Six distinct keys have 15 pairs, so reverse order needs 15 shifts. In a uniformly random permutation, each pair is inverted with probability ½. The expected count is n(n−1)/4, giving quadratic average time under this assumption.','>를 쓰면 shift마다 순서가 뒤집힌 한 쌍인 inversion이 하나 사라집니다. 서로 다른 여섯 key의 쌍은 15개여서 역순이면 shift가 15회입니다. 균등 무작위 순열에서 각 쌍이 뒤집힐 확률은 ½입니다. 기대 횟수는 n(n−1)/4이며 이 가정에서 평균 시간은 이차입니다.']],
  [['When would you split the array?','배열을 나누면 어떨까요?'],
   ['Merge sort splits the six keys into two triples. Merging [4, 21, 27] and [1, 12, 38] takes five key comparisons before 38 can be copied. Balanced splitting gives about log₂ n merge levels with Θ(n) work per level. For short or nearly sorted runs, insertion sort can save copying and setup costs.','Merge sort로 여섯 key를 세 개씩 나눕니다. [4, 21, 27]과 [1, 12, 38]을 합치면 key를 다섯 번 비교한 뒤 38을 그대로 복사합니다. 균형 있게 나누면 약 log₂ n개 merge 층마다 Θ(n)의 작업을 합니다. 짧거나 거의 정렬된 구간에는 insertion sort로 복사와 준비 비용을 줄일 수 있습니다.']]
 ]
},
{
 aim:['Find which cost is smaller today and prove which one grows more slowly as n increases.','지금 더 작은 비용을 찾고 n이 커질 때 어느 쪽이 더 느리게 증가하는지 증명하세요.'],
 stops:[
  [0,0,['Double the input','입력 두 배로 늘리기'],
   ['At n = 2 the costs are 16 and 4. What happens to their ratio when n doubles?','n = 2에서 비용은 16과 4입니다. n을 두 배로 늘리면 두 비용의 비는 어떻게 될까요?'],
   ['The linear cost doubles and the square quadruples. At n = 4 we compare 32 with 16, so the ratio drops from 4 to 2. Every doubling halves 8/n.','선형 비용은 두 배, 제곱 비용은 네 배가 됩니다. n = 4에서는 32와 16을 비교하므로 비가 4에서 2로 줄어듭니다. 두 배로 늘릴 때마다 8/n이 절반이 됩니다.']],
  [0,2,['After the tie','비용이 같아진 뒤'],
   ['The graph samples powers of two. Which integer is the first to favor 8n strictly?','그래프는 2의 거듭제곱만 보여 줍니다. 8n이 처음으로 더 저렴해지는 정수는 무엇일까요?'],
   ['For positive n, divide 8n < n² by n to get 8 < n. At 9 the costs are 72 and 81. The next displayed point, 16, comes later.','양수 n에 대해 8n < n²의 양변을 n으로 나누면 8 < n입니다. 9에서 비용은 72와 81입니다. 다음에 표시되는 16은 이미 그 경계를 지난 값입니다.']],
  [1,0,['A misleading tie in ratios','비율이 같아 보이는 구간'],
   ['Can doubling n leave the ratio 5 log₂(n)/n unchanged? Try n = 4 and 8.','n이 두 배가 되어도 5 log₂(n)/n이 같을까요? n = 4와 8을 비교해 보세요.'],
   ['At 2 and 4 the ratios are both 2.5 because log₂ n doubles too. At 8 the logarithm reaches 3 and the ratio drops to 15/8. Two matching measurements do not establish a constant ratio.','2와 4에서는 log₂ n도 두 배가 되어 비가 모두 2.5입니다. 8에서는 로그가 3이 되어 비가 15/8로 줄어듭니다. 두 번의 측정만으로 일정한 비를 증명할 수 없습니다.']],
  [1,3,['One more doubling','한 번 더 늘리기'],
   ['At 16, the square wins by 64. Will it still win at 32?','16에서는 제곱 비용이 64만큼 작습니다. 32에서도 그럴까요?'],
   ['At 32 the logarithm is 5. The costs are 5 × 32 × 5 = 800 and 32² = 1,024. The smaller cost has switched to 5n log₂ n.','32에서 로그는 5입니다. 비용은 5 × 32 × 5 = 800과 32² = 1,024입니다. 이제 5n log₂ n이 더 저렴합니다.']],
  [2,3,['Locate a missing point','표에 없는 지점 찾기'],
   ['Where do 20n² and n³ meet between 16 and 32? Would changing 20 to 40 change the growth class?','16과 32 사이 어디에서 20n²과 n³이 만날까요? 20을 40으로 바꾸면 growth class가 달라질까요?'],
   ['Cancel n² to get n = 20. Doubling the coefficient moves the crossing to 40. Both quadratic functions still belong to Θ(n²), and each ratio to n³ tends to zero.','n²을 약분하면 n = 20입니다. 계수를 두 배로 하면 교점이 40으로 이동합니다. 두 이차함수 모두 Θ(n²)에 속하며 n³에 대한 비는 각각 0으로 수렴합니다.']]
 ],
 topics:[
  [['Choose constants for a tight bound','Tight bound의 상수 정하기'],
   ['For f(n) = 3n² + 7n, we have 3n² ≤ f(n) ≤ 10n² whenever n ≥ 1. The left inequality proves Ω(n²), the right proves O(n²), and together they prove Θ(n²). The constants need to work for every n past one threshold.','f(n) = 3n² + 7n이면 n ≥ 1에서 3n² ≤ f(n) ≤ 10n²입니다. 왼쪽은 Ω(n²), 오른쪽은 O(n²), 두 식을 합치면 Θ(n²)을 증명합니다. 정한 상수들은 한 기준점 이후 모든 n에서 성립해야 합니다.']],
  [['Why “every constant” matters','모든 상수라는 조건'],
   ['Big O needs one positive multiplier for an eventual upper bound. For 8n ∈ o(n²), even a multiplier of 0.01 works once n > 800. Given any c > 0, take n > 8/c. Reversing that comparison gives n² ∈ ω(8n).','Big O의 upper bound에는 양의 배수 하나면 됩니다. 8n ∈ o(n²)에서는 0.01배도 n > 800이면 충분합니다. 임의의 c > 0에 대해 n > 8/c로 두세요. 비교 방향을 바꾸면 n² ∈ ω(8n)입니다.']],
  [['What would prove optimality?','Optimality를 보이려면'],
   ['A comparison sort must distinguish n! possible orders of distinct keys. A binary decision tree of height h has at most 2ʰ leaves, so h ≥ log₂(n!) = Ω(n log n). Merge sort matches this worst-case lower bound. Sorting by indexing small integer keys uses a different model.','Comparison sort는 서로 다른 key의 n!가지 순서를 구별해야 합니다. 높이 h인 이진 decision tree에는 leaf가 최대 2ʰ개이므로 h ≥ log₂(n!) = Ω(n log n)입니다. Merge sort는 이 최악의 경우 lower bound에 도달합니다. 작은 정수 key를 index로 쓰는 정렬은 계산 모델이 다릅니다.']]
 ]
},
{
 aim:['Turn a recurrence into a tree and identify which levels account for most of the work.','Recurrence를 트리로 펼쳐 어느 층이 전체 비용에 가장 크게 기여하는지 찾아보세요.'],
 stops:[
  [0,0,['Read the root','Root 읽기'],
   ['The root spends 16 units. What work will its two children do together?','Root의 작업량이 16입니다. 두 자식의 작업량을 합치면 얼마일까요?'],
   ['The input size is 2⁴ = 16. Two half-size calls each spend 8 units locally because p = 1. Their combined work is 16 before their own children are counted.','입력 크기는 2⁴ = 16입니다. p = 1이므로 크기가 절반인 두 호출은 각자 8만큼 일합니다. 그 아래 호출을 빼고 두 노드가 직접 한 일의 합은 16입니다.']],
  [0,3,['Count edges and levels','Edge와 층 수 구별하기'],
   ['The height is 4. Is the total 4 × 16 or 5 × 16?','높이는 4입니다. 전체 비용은 4 × 16일까요, 5 × 16일까요?'],
   ['There are four halvings from size 16 to size 1. Depths 0 through 3 contribute 64, and the 16 leaves each spend one more unit. The total is 80.','크기 16에서 1까지 네 번 반으로 나눕니다. 깊이 0부터 3까지 64가 들고 leaf 16개가 각각 1을 더 씁니다. 합계는 80입니다.']],
  [1,1,['An expanding level','커지는 층별 비용'],
   ['Three calls cost 48 at depth 1. How much will depth 2 cost, and why?','깊이 1에서 세 호출의 비용은 48입니다. 깊이 2의 비용과 이유를 설명해 보세요.'],
   ['Each call creates three smaller calls, and the cost per call halves. The level grows by a factor of 3/2, to 72. At depth 5, 243 leaves contribute 243 of the total 665.','각 호출이 더 작은 호출 세 개를 만들고 호출당 비용은 절반이 됩니다. 층별 비용은 3/2배인 72가 됩니다. 깊이 5의 leaf 243개가 총비용 665 중 243을 차지합니다.']],
  [2,0,['A shrinking level','줄어드는 층별 비용'],
   ['With p = 2, will doubling the number of calls compensate for halving their input size?','p = 2에서 호출 수가 두 배가 되면 입력 크기가 반이 된 효과를 상쇄할까요?'],
   ['Each child costs (64/2)² = 1,024. Both children together cost 2,048, half the root cost. The same ratio repeats at every level.','각 자식 비용은 (64/2)² = 1,024입니다. 둘을 합쳐도 2,048로 root의 절반입니다. 이 비율이 층마다 반복됩니다.']],
  [2,6,['Bound the sum','합의 범위 구하기'],
   ['Without adding all seven levels, why must the total stay below 8,192?','일곱 층을 모두 더하지 않고도 합이 왜 8,192보다 작은지 설명할 수 있나요?'],
   ['The infinite series 4,096 × (1 + ½ + ¼ + …) sums to 8,192. The finite tree stops at 64 and totals 8,128. For general n the root alone gives n² and the whole sum stays below 2n².','무한급수 4,096 × (1 + ½ + ¼ + …)의 합은 8,192입니다. 실제 트리는 64에서 끝나 합이 8,128입니다. 일반적인 n에서 root만으로 n²이고 전체 합은 2n² 미만입니다.']]
 ],
 topics:[
  [['Unroll a recurrence','Recurrence 전개하기'],
   ['Recursion describes a procedure calling itself. A recurrence describes a quantity in terms of smaller cases. For S(n) = S(n−1) + n with S(0) = 0, expansion gives n + (n−1) + … + 1. Pairing the first and last terms yields n(n+1)/2.','Recursion은 함수가 자신을 호출하는 방식입니다. Recurrence는 더 작은 경우를 이용해 양을 표현합니다. S(0) = 0, S(n) = S(n−1) + n을 펼치면 n + (n−1) + … + 1입니다. 양 끝에서부터 짝지어 더하면 n(n+1)/2입니다.']],
  [['Test a guess by substitution','Substitution으로 추측 검증하기'],
   ['For T(n) = 3T(n/4) + n² with T(1) = 1, guess T(n) ≤ Cn² on powers of four. Substituting the bound for the child gives (3C/16 + 1)n². Taking C = 2 covers the base case and keeps this coefficient below C. The root supplies the matching lower bound.','T(1) = 1, T(n) = 3T(n/4) + n²에서 n이 4의 거듭제곱일 때 T(n) ≤ Cn²이라 추측합니다. 자식에 대입하면 (3C/16 + 1)n²입니다. C = 2이면 base case가 성립하고 계수도 C보다 작습니다. Root 비용이 일치하는 lower bound입니다.']],
  [['Apply the Master theorem','Master theorem 적용하기'],
   ['For aT(n/b) + nᵖ with a ≥ 1, b > 1 and constant leaf cost, compare p with q = log_b a. If p < q the leaves give Θ(n^q). Equality gives Θ(n^q log n). If p > q the root gives Θ(nᵖ) because a/bᵖ < 1. For a = 4 and b = 2, try p = 1 and 2 in the lab, then predict p = 3 on paper.','a ≥ 1, b > 1이고 leaf 비용이 상수인 aT(n/b) + nᵖ에서 p와 q = log_b a를 비교합니다. p < q이면 leaf가 지배해 Θ(n^q)입니다. 같으면 Θ(n^q log n)입니다. p > q이면 a/bᵖ < 1이라 root가 지배해 Θ(nᵖ)입니다. a = 4, b = 2에서 p = 1, 2를 실험하고 p = 3은 종이에 계산해 보세요.']]
 ]
},
{
 aim:['Use Fibonacci calls to distinguish the number of requests from the number of distinct problems.','Fibonacci 호출로 요청 횟수와 서로 다른 문제의 수를 구별해 보세요.'],
 stops:[
  [0,0,['Draw the dependencies','의존 관계 그리기'],
   ['F(6) needs F(5) and F(4). Which of these does the branch for F(5) need again?','F(6)은 F(5)와 F(4)가 필요합니다. 이 중 F(5) 쪽 가지에서도 필요한 값은 무엇일까요?'],
   ['F(5) uses F(4) and F(3). Both branches ask for F(4), whose value depends only on its index. A single stored answer can serve both requests.','F(5)는 F(4)와 F(3)을 사용합니다. 두 가지 모두 index만으로 값이 결정되는 F(4)를 요청합니다. 한 번 저장한 답으로 두 요청을 처리할 수 있습니다.']],
  [0,10,['Recognize a cache hit','Cache hit 찾기'],
   ['This is the second request for F(1). What changes when you advance once?','두 번째 F(1) 요청입니다. 한 단계 더 가면 무엇이 바뀔까요?'],
   ['The call counter stays at 8 because the request was already counted on entry. The cache-hit counter rises to 1. Even the base cases are saved in this trace.','진입할 때 이미 요청을 세었으므로 호출 수는 8입니다. Cache hit 수는 1로 늘어납니다. 이 실행에서는 base case도 저장합니다.']],
  [0,19,['Reuse a whole branch','가지 전체 재사용하기'],
   ['F(4) is requested again. How many additional calls are needed before F(6) can return?','F(4)를 다시 요청합니다. F(6)이 반환될 때까지 호출이 몇 번 더 필요할까요?'],
   ['Zero. The table already contains F(4) = 3, so the waiting call can add 5 + 3. Of the 11 requests, four use a cached value and seven fill a new entry.','추가 호출은 없습니다. 표에 F(4) = 3이 있으므로 대기하던 호출은 5 + 3을 계산합니다. 요청 11번 중 4번은 저장된 값을 쓰고 7번은 새 항목을 채웁니다.']],
  [1,0,['Count without caching','저장 없이 세기'],
   ['If every visit expands again, how many calls will computing F(6) make?','방문할 때마다 다시 펼치면 F(6)을 구하는 데 호출이 몇 번 필요할까요?'],
   ['Let C(0) = C(1) = 1. Count the current call plus both children to get C(i) = 1 + C(i−1) + C(i−2). The counts from index 2 through 6 are 3, 5, 9, 15 and 25.','C(0) = C(1) = 1로 둡니다. 현재 호출과 자식 둘을 세면 C(i) = 1 + C(i−1) + C(i−2)입니다. Index 2부터 6까지 호출 수는 3, 5, 9, 15, 25입니다.']],
  [2,4,['Keep only what is live','필요한 값만 남기기'],
   ['After writing F(4), which two entries must survive to compute F(5) and F(6)?','F(4)를 쓴 직후 F(5)와 F(6)을 구하기 위해 남겨야 할 항목 두 개는 무엇일까요?'],
   ['Keep F(3) = 2 and F(4) = 3. Replace that pair with (3, 5), then (5, 8). If only the final value matters, two number slots suffice.','F(3) = 2와 F(4) = 3을 남깁니다. 이 쌍을 (3, 5), 이어서 (5, 8)로 바꿉니다. 최종 값만 필요하면 숫자 두 칸으로 충분합니다.']]
 ],
 topics:[
  [['Identify the state','State 정하기'],
   ['Imagine merging all calls with the same argument into one vertex. The recursion tree becomes a dependency graph with seven vertices for F(6). Each non-base vertex needs two smaller indices, so this graph has ten edges. Memoization follows each of them once after the initial request.','인자가 같은 호출을 하나의 vertex로 합쳐 보세요. F(6)의 recursion tree가 vertex 7개의 dependency graph로 바뀝니다. Base case가 아닌 각 vertex가 더 작은 index 두 개를 요구하므로 edge가 10개입니다. Memoization은 첫 요청 이후 각 edge를 한 번씩 따릅니다.']],
  [['When does a table help?','표가 도움이 되는 조건'],
   ['Two merge-sort halves usually occupy different intervals. Their lengths may match while their contents differ, so length alone cannot identify a reusable result. For Fibonacci, two calls with the same index always ask the same question. Choose a cache key that determines the entire answer.','Merge sort의 양쪽 절반은 보통 서로 다른 구간입니다. 길이가 같아도 내용은 다를 수 있어 길이만으로 결과를 재사용할 수 없습니다. Fibonacci에서는 index가 같으면 항상 같은 문제입니다. 답을 온전히 결정하는 cache key를 선택하세요.']],
  [['Move from evaluation to optimization','계산에서 최적화로'],
   ['Fibonacci fixes the two terms to add. In a matrix chain we must choose which multiplication happens last. For dimensions 20, 10, 50, 5, 30, computing A₂A₃ first costs 2,500, then A₁ costs 1,000 more and A₄ adds 3,000. In Unit 05 enter those dimensions to check whether 6,500 is minimal.','Fibonacci에서는 더할 두 항이 정해집니다. Matrix chain에서는 마지막 곱셈을 선택합니다. 차원이 20, 10, 50, 5, 30이면 A₂A₃에 2,500, 왼쪽에 A₁을 곱할 때 1,000, 오른쪽에 A₄를 곱할 때 3,000이 듭니다. Unit 05에 이 차원을 넣어 6,500이 최솟값인지 확인하세요.']]
 ]
},
{
 aim:['Find the cheapest multiplication order and recover the parentheses that achieve it.','곱셈 비용이 가장 작은 순서를 찾고 그 비용을 만드는 괄호 구조를 복원해 보세요.'],
 stops:[
  [0,0,['Read the dimensions','차원 읽기'],
   ['Seven numbers describe six matrices. What will the cell for A₁A₂ contain?','숫자 일곱 개로 행렬 여섯 개를 나타냅니다. A₁A₂의 칸에 어떤 값이 들어갈까요?'],
   ['The first two matrices have dimensions 30 × 35 and 35 × 15. Their product has 450 entries, each requiring 35 scalar multiplications. The cell stores 15,750.','첫 두 행렬의 크기는 30 × 35와 35 × 15입니다. 결과의 원소 450개마다 scalar multiplication이 35회 필요합니다. 표에 15,750을 기록합니다.']],
  [0,6,['Compare two splits','두 split 비교하기'],
   ['A₁(A₂A₃) costs 7,875. Can multiplying A₁A₂ first beat that cost?','A₁(A₂A₃)은 7,875가 듭니다. A₁A₂부터 곱하면 이보다 저렴할까요?'],
   ['The first product alone costs 15,750. Multiplying its 30 × 15 result by A₃ adds 30 × 15 × 5 = 2,250. The alternative costs 18,000, so the split after A₁ survives.','첫 곱셈에만 15,750이 듭니다. 그 결과인 30 × 15 행렬에 A₃을 곱하면 30 × 15 × 5 = 2,250이 추가됩니다. 합계가 18,000이므로 A₁ 뒤의 split을 유지합니다.']],
  [0,20,['Audit one interval','구간 하나 검산하기'],
   ['For [3, 6], the split at 3 costs 5,375. Which two candidates remain?','[3, 6]에서 3 뒤를 나누면 5,375가 듭니다. 남은 두 후보는 무엇일까요?'],
   ['At k = 4 the cost is 750 + 5,000 + 15 × 10 × 25 = 9,500. At k = 5 it is 2,500 + 0 + 15 × 20 × 25 = 10,000. Neither improves the first plan.','k = 4의 비용은 750 + 5,000 + 15 × 10 × 25 = 9,500입니다. k = 5에서는 2,500 + 0 + 15 × 20 × 25 = 10,000입니다. 둘 다 첫 계획보다 비쌉니다.']],
  [0,33,['Check the full chain','전체 chain 확인하기'],
   ['Can you discard the remaining splits after A₄ and A₅ using their last multiplication alone?','A₄와 A₅ 뒤에서 나누는 두 후보를 마지막 곱셈 비용만으로 제외할 수 있을까요?'],
   ['Their last multiplications cost 7,500 and 15,000, both below 15,125. Add the subchains to get 9,375 + 5,000 + 7,500 = 21,875 and 11,875 + 0 + 15,000 = 26,875. The split at 3 wins.','각 마지막 곱셈은 7,500과 15,000으로 모두 15,125보다 작습니다. Subchain 비용까지 더하면 9,375 + 5,000 + 7,500 = 21,875와 11,875 + 0 + 15,000 = 26,875입니다. 따라서 3 뒤에서 나눕니다.']],
  [1,3,['Save a thin intermediate','폭이 좁은 중간 결과'],
   ['The current plan multiplies the last two matrices first. What will change if the first two go first?','현재 계획은 뒤의 두 행렬을 먼저 곱합니다. 앞의 두 행렬부터 곱하면 무엇이 달라질까요?'],
   ['A₁A₂ produces a 10 × 5 matrix for 1,500 operations. The final product adds 3,000 for a total of 4,500. Starting with A₂A₃ creates a 30 × 60 matrix and costs 27,000 in total.','A₁A₂는 1,500회로 10 × 5 행렬을 만듭니다. 마지막 곱셈 3,000회를 더하면 총 4,500회입니다. A₂A₃부터 시작하면 30 × 60 행렬이 생겨 총 27,000회가 듭니다.']],
  [2,5,['Handle equal costs','비용이 같은 경우'],
   ['All matrices are 5 × 5. How many different optimal plans exist for four matrices?','모든 행렬이 5 × 5입니다. 행렬 네 개의 최적 계획은 몇 가지일까요?'],
   ['There are two plans with the last split after A₁, one after A₂ and two after A₃. All five use three products at 125 each. Updating only for a strict improvement keeps the first split encountered.','마지막 split이 A₁ 뒤면 두 가지, A₂ 뒤면 한 가지, A₃ 뒤면 두 가지입니다. 다섯 계획 모두 125짜리 곱셈을 세 번 합니다. 비용이 작아질 때만 갱신하므로 처음 만난 split이 남습니다.']]
 ],
 topics:[
  [['Why an interval is enough','구간만으로 충분한 이유'],
   ['Every way of grouping Aᵢ through Aⱼ yields a pᵢ₋₁ × pⱼ matrix in exact arithmetic. Replacing an expensive internal plan with a cheaper one preserves both the product and the cost of combining it with its neighbors. This replacement proves optimal substructure.','정확한 산술에서 Aᵢ부터 Aⱼ까지 어떻게 묶어도 pᵢ₋₁ × pⱼ 행렬이 나옵니다. 내부 계획을 더 저렴하게 바꿔도 행렬의 값과 이웃을 곱하는 비용은 그대로입니다. 이 교체 논증으로 optimal substructure를 보입니다.']],
  [['Count candidates without running the loop','반복 없이 후보 수 세기'],
   ['A candidate corresponds to three boundaries i−1 < k < j among 0 through n. Choosing any three gives exactly one interval and one legal split. Six matrices therefore need 7 choose 3 = 35 checks. The table stores one minimum and one split per interval.','후보 하나는 0부터 n까지의 경계 중 i−1 < k < j 세 개에 대응합니다. 세 경계를 고르면 구간 하나와 올바른 split 하나가 결정됩니다. 행렬 여섯 개면 ₇C₃ = 35회 검사합니다. 각 구간에는 최솟값과 split 하나를 저장합니다.']],
  [['Recover the tree from the split table','Split 표로 트리 복원하기'],
   ['Start at [1, 6] and read the saved split before descending into each side. To print the result, surround the two recursive outputs with parentheses. The animation displays completed products on the way back up. Six leaves and five internal nodes make eleven visits, so reconstruction takes Θ(n) time.','[1, 6]에서 저장한 split을 읽고 양쪽으로 내려갑니다. 두 재귀 호출의 출력 양옆에 괄호를 붙입니다. 애니메이션은 되돌아오며 완성된 곱을 보여 줍니다. Leaf 6개와 내부 노드 5개를 총 11번 방문하므로 복원은 Θ(n) 시간입니다.']]
 ]
},

{
 aim:['Build an LCS length table and see how different optimal paths can spell different answers.','LCS 길이 표를 만들고 서로 다른 최적 경로가 어떤 답을 만드는지 살펴보세요.'],
 stops:[
  [0,0,['Keep the order','순서 유지하기'],
   ['Can you find BCA in both strings without rearranging letters?','글자 순서를 바꾸지 않고 두 문자열에서 모두 BCA를 찾을 수 있나요?'],
   ['Yes. In BDCABA, take positions 1, 3 and 4. In ABCBDAB, take positions 2, 3 and 6. A subsequence allows gaps as long as its positions increase.','가능합니다. BDCABA에서 1, 3, 4번째를, ABCBDAB에서 2, 3, 6번째를 고릅니다. Subsequence는 위치가 증가하기만 하면 중간 글자를 건너뛸 수 있습니다.']],
  [0,3,['Spend a letter once','글자는 한 번씩만'],
   ['In row B, another B appears in column 4. Can the new cell grow from 1 to 2?','B 행의 4열에서 다시 B를 만납니다. 새 칸의 값이 1에서 2로 늘어날까요?'],
   ['No. The row represents just one letter of X. The match adds 1 to the diagonal value 0, so the cell still holds 1. Adding to the left cell would use the same B twice.','이 행은 X에서 한 글자만 사용합니다. 일치하면 대각선 값 0에 1을 더하므로 결과는 여전히 1입니다. 왼쪽 값에 더하면 같은 B를 두 번 씁니다.']],
  [0,42,['Choose a direction','방향 고르기'],
   ['At (6, 7), both neighbors have length 4. Which letter is discarded by moving up first?','(6, 7)에서 위와 왼쪽 값은 모두 4입니다. 위로 먼저 가면 어느 글자를 버릴까요?'],
   ['Moving up shortens X by dropping its final A. The new pair of last letters is B and B, so the following diagonal move recovers B as the final letter of this LCS.','위로 가면 X의 마지막 A를 버립니다. 두 문자열의 끝에 B와 B가 남으므로 다음 대각선 이동에서 이 LCS의 마지막 글자 B를 얻습니다.']],
  [0,46,['Read backward','뒤에서 읽기'],
   ['The recovered suffix is AB. Which letters must the next two diagonal moves add?','복원된 suffix는 AB입니다. 다음 대각선 이동 두 번에서 어떤 글자를 더할까요?'],
   ['The next match is D, giving DAB. Then B goes in front, giving BDAB. Each backward step finds an earlier letter, so prepend each match or reverse the collected list once.','다음 일치는 D이므로 DAB가 됩니다. 이어서 B를 앞에 붙여 BDAB를 얻습니다. 역추적은 앞쪽 글자를 나중에 찾으므로 매번 앞에 붙이거나 수집한 목록을 마지막에 한 번 뒤집습니다.']],
  [1,4,['Break ties upward','동률일 때 위로'],
   ['AB and BA share both letters. Why does ↑ recover only A?','AB와 BA에는 두 글자가 모두 있습니다. ↑를 따르면 왜 A만 복원될까요?'],
   ['The letters occur in opposite orders, so no length-two subsequence works. Going up discards B from AB. The remaining A matches the final letter of BA.','글자 순서가 반대라 길이 2인 공통 subsequence는 없습니다. 위로 가면 AB에서 B를 버립니다. 남은 A는 BA의 마지막 글자와 일치합니다.']],
  [2,4,['Break ties leftward','동률일 때 왼쪽으로'],
   ['Now the tie points left. Will the length table change along with the answer?','동률 방향을 왼쪽으로 바꿨습니다. 답과 함께 길이 표도 바뀔까요?'],
   ['Both choices contribute 1, so the lengths stay fixed. Moving left discards A from BA, leaving B for the diagonal match. The two runs return different witnesses for the same optimum.','어느 쪽을 골라도 1이어서 길이는 그대로입니다. 왼쪽으로 가면 BA에서 A를 버리고 B끼리 일치합니다. 두 실행은 같은 최적 길이를 서로 다른 문자열로 보여 줍니다.']]
 ],
 topics:[
  [['Derive the recurrence','Recurrence 유도하기'],
   ['If the last letters match, append that letter to an LCS of the shorter prefixes. Conversely, a longest solution must end in that letter or we could extend it. Removing that last match leaves a solution for the diagonal prefixes. A mismatch forces at least one last position to be skipped, giving the maximum of the upper and left cells.','끝 글자가 같으면 짧은 두 prefix의 LCS에 그 글자를 붙입니다. 반대로 최장 해가 그 글자로 끝나지 않으면 더 연장할 수 있습니다. 마지막 일치를 빼면 대각선 prefix들의 해가 남습니다. 끝 글자가 다르면 적어도 한쪽 끝을 건너뛰어야 하므로 위쪽과 왼쪽 값 중 큰 것을 택합니다.']],
  [['Count choices and states','선택 수와 state 수'],
   ['Six positions in X give 2⁶ = 64 ways to keep or drop letters, including repeated outcomes. A table for lengths 6 and 7 has 42 interior cells and 14 boundary cells. Each interior cell reads a constant number of neighbors, so the work grows as Θ(mn).','X의 여섯 위치를 남기거나 버리는 방법은 중복 결과를 포함해 2⁶ = 64가지입니다. 길이 6과 7의 표에는 내부 42칸과 경계 14칸이 있습니다. 내부 한 칸에서 상수 개의 이웃만 읽으므로 작업량은 Θ(mn)입니다.']],
  [['Use an LCS to compare drafts','LCS로 두 초안 비교하기'],
   ['Suppose the only edits are insertions and deletions. Keeping an LCS of length 4 lets you delete 6 − 4 letters and insert 7 − 4, for five edits. Any shorter edit sequence would have to preserve more than four letters in order, contradicting the table.','삽입과 삭제만 허용한다고 합시다. 길이 4의 LCS를 남기면 6 − 4개를 삭제하고 7 − 4개를 삽입해 총 5번 편집합니다. 더 적게 편집하려면 네 글자보다 많이 순서대로 보존해야 하므로 표의 결과에 모순됩니다.']]
 ]
},
{
 aim:['Test when a locally attractive choice leads to the best solution and when it blocks one.','지금 좋아 보이는 선택이 언제 최적해로 이어지고 언제 최적해를 막는지 실험하세요.'],
 stops:[
  [0,0,['Make change','거스름돈 계산하기'],
   ['A visitor pays $11 for a $10.26 ticket. After taking the largest possible coin, can you use a quarter?','방문객이 $10.26짜리 표를 사고 $11를 냅니다. 가장 큰 동전을 먼저 쓰면 25센트도 쓸 수 있을까요?'],
   ['The change is 74 cents. Taking 50 leaves 24, one cent short of a quarter. Largest-first now skips 25 and considers 10.','거스름돈은 74센트입니다. 50을 쓰면 24가 남아 25센트에 1센트 모자랍니다. Largest-first는 25를 건너뛰고 10을 살펴봅니다.']],
  [0,3,['Prove the coin count','동전 수 증명하기'],
   ['Four cents remain. Can any payment of 74 use fewer than seven coins?','4센트가 남았습니다. 동전 7개보다 적게 써서 74센트를 만들 수 있을까요?'],
   ['Every denomination except 1 is divisible by 5, so the number of pennies must be 4, 9, 14 or more. With four pennies we still need 70, and no two available coins sum to 70. The plan 50 + 10 + 10 + 4 pennies attains seven.','1센트 외에는 모두 5의 배수라 1센트 동전은 4, 9, 14개 등의 개수로 필요합니다. 4개를 쓰면 70이 남는데 동전 두 개로는 70을 만들 수 없습니다. 50 + 10 + 10에 1센트 네 개를 더하면 7개로 가능합니다.']],
  [1,1,['Challenge the first choice','첫 선택 의심하기'],
   ['With coins 1, 3 and 4, which first coin makes a two-coin payment of 6 possible?','동전이 1, 3, 4일 때 무엇을 먼저 골라야 두 개로 6을 낼 수 있을까요?'],
   ['Choose 3 and the remainder is another 3. Choosing 4 leaves 2, which requires two pennies. One counterexample is enough to disprove a guarantee for arbitrary denominations.','3을 고르면 나머지도 3입니다. 4를 고르면 2가 남아 1짜리 두 개가 필요합니다. 이 반례 하나로 임의의 동전 체계에서 항상 최적이라는 주장을 반박할 수 있습니다.']],
  [1,9,['Try the last coin','마지막 동전 가정하기'],
   ['Before filling D[6], which entries must you compare if the last coin is 1, 3 or 4?','D[6]을 채우기 전에 마지막 동전으로 1, 3, 4를 가정하면 어느 칸들을 비교할까요?'],
   ['Read D[5] = 2, D[3] = 1 and D[2] = 2. Adding the last coin to each gives 3, 2 and 3 coins. The minimum records the choice 3, leaving another 3 to recover.','D[5] = 2, D[3] = 1, D[2] = 2를 읽습니다. 마지막 동전 한 개씩을 더하면 3, 2, 3개입니다. 최솟값을 만든 3을 기록하고 남은 3도 복원합니다.']],
  [2,3,['Read an unreachable state','도달할 수 없는 state'],
   ['Only 3 and 4 are available. If D[2] is infinite, must D[6] also be infinite?','3과 4만 있습니다. D[2]가 무한대이면 D[6]도 무한대일까요?'],
   ['The last coin 4 would require the unreachable remainder 2. The last coin 3 instead uses D[3] = 1, so D[6] = 2. The greedy path got stuck even though an exact payment exists.','마지막 동전이 4라면 만들 수 없는 금액 2가 필요합니다. 마지막 동전을 3으로 두면 D[3] = 1을 써서 D[6] = 2입니다. 정확한 지불이 가능해도 greedy 경로는 막힐 수 있습니다.']]
 ],
 topics:[
  [['From coins to activity selection','동전에서 Activity selection으로'],
   ['A festival pass allows any number of nonoverlapping shows. Treat each show as [start, finish), so another can begin exactly at its finish. Among [1,4), [3,5), [5,7), [8,11) and [12,16), earliest finish chooses four shows. Find a second four-show schedule by replacing the first show.','축제 이용권으로 시간이 겹치지 않는 공연을 볼 수 있습니다. 구간을 [start, finish)로 두면 끝나는 시각에 다음 공연을 시작할 수 있습니다. [1,4), [3,5), [5,7), [8,11), [12,16) 중 earliest finish는 네 공연을 고릅니다. 첫 공연을 바꿔 또 다른 네 공연 일정을 찾아보세요.']],
  [['What does the greedy proof save?','Greedy 증명이 줄여 주는 일'],
   ['Let C(i,j) be the maximum number of shows fitting between boundary shows i and j. Trying every valid k gives max(C(i,k) + 1 + C(k,j)), or zero if no show fits. Replacing the first show of an optimal schedule with the earliest finisher leaves every later show feasible. We can therefore commit to that choice and solve only the remaining suffix.','경계 공연 i와 j 사이에 넣을 수 있는 최대 공연 수를 C(i,j)라 합시다. 가능한 모든 k를 시도하면 max(C(i,k) + 1 + C(k,j))이고 후보가 없으면 0입니다. 최적 일정의 첫 공연을 가장 일찍 끝나는 공연으로 바꿔도 뒤 공연은 모두 가능합니다. 따라서 첫 선택을 확정하고 뒤쪽 문제만 풀면 됩니다.']],
  [['Change the objective to duration','목표를 총 관람 시간으로 바꾸기'],
   ['The two shows [1,3) and [3,5) provide four hours together. The single show [1,8) provides seven. For total duration, sort by finish time and let p(j) be the last compatible predecessor. Compare skipping j with adding it by taking max(V[j−1], duration(j) + V[p(j)]), with V[0] = 0.','[1,3)과 [3,5)는 합쳐 4시간이고 [1,8)은 하나로 7시간입니다. 총 관람 시간을 최대로 하려면 종료 시각순으로 정렬하고 j 앞에서 함께 볼 수 있는 마지막 공연을 p(j)라 둡니다. V[0] = 0에서 max(V[j−1], duration(j) + V[p(j)])로 j를 건너뛰거나 포함하는 경우를 비교합니다.']]
 ]
}
];
