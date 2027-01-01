// Lean 4 syntax and list equations:
// https://lean-lang.org/theorem_proving_in_lean4/Inductive-Types/
// https://lean-lang.org/doc/api/Init/Data/List/Basic.html#List.cons_append
// Each stage highlights part of a single proof. No editor or compiler is loaded.
const proof=[
 ['theorem keepRun (xs : List Nat) :\n    xs ++ [] = xs := by\n  induction xs with',
  '임의의 자연수 목록 xs에 빈 목록을 이어 붙여도 xs가 그대로임을 induction으로 증명합니다.'],
 ['  | nil => rfl','빈 목록의 경우 양쪽이 같은 값으로 계산되므로 rfl로 증명합니다.'],
 ['  | cons x tail ih =>\n    rw [List.cons_append, ih]',
  '앞에 원소 x가 있으면 List.cons_append로 식을 바꾸고 tail에 대한 induction hypothesis인 ih를 적용합니다.']
];
const stages=[
 {
  label:['Claim','명제'],
  text:['During a merge, the right list runs out. If we append (++) that empty list to the remaining list xs, do we always get xs back? Try proving it for every list of natural numbers.',
   'Merge 중 오른쪽 목록을 다 썼습니다. 남은 목록 xs에 빈 목록을 이어 붙이면(++) 언제나 xs가 그대로 남을까요? 모든 자연수 목록에 대해 증명해 봅시다.'],
  step:['[2, 5, 8] ++ [] = [2, 5, 8]','++는 두 목록을 이어 붙입니다. 여기서는 원소 세 개가 그대로 남습니다.'],
  why:['One example passes. Induction covers both possible list shapes.','예시 하나가 통과했습니다. Induction으로 목록의 두 가지 형태를 모두 다룹니다.']
 },
 {
  label:['Base case','기본 단계'],
  text:['The first shape, nil, is the empty list. Appending to an empty list returns the second list. Here that list is also empty, so both sides reduce to the same expression.',
   '첫 번째 형태인 nil은 빈 목록입니다. 빈 목록에 다른 목록을 이어 붙이면 두 번째 목록이 결과가 됩니다. 여기서는 두 번째 목록도 비어 있으므로 양변이 같은 식으로 계산됩니다.'],
  step:['[] ++ [] = []   →   [] = []','빈 목록에 빈 목록을 이어 붙이면 양변 모두 빈 목록입니다.'],
  why:['The tactic rfl closes this equality because the two sides agree by computation.',
   '양변의 계산 결과가 같으므로 rfl tactic으로 이 등식을 증명합니다.']
 },
 {
  label:['Induction step','귀납 단계'],
  text:['The second shape, x :: tail, has a first element x. Appending preserves x and recurses on tail. The induction hypothesis ih says that appending [] to this shorter list leaves it unchanged.',
   '두 번째 형태인 x :: tail은 첫 원소 x가 있습니다. 이어 붙이기는 x를 유지하고 tail에 재귀 호출합니다. Induction hypothesis인 ih에 따르면 이 짧은 목록에 []를 이어 붙여도 값이 그대로입니다.'],
  step:['x :: (tail ++ [])  →  x :: tail','ih를 이용해 tail ++ []를 tail로 바꿉니다.'],
  why:['The tactic rw applies the append rule and then ih. Both list shapes are now covered.',
   'rw tactic으로 이어 붙이기 규칙을 적용한 다음 ih를 사용합니다. 이로써 두 형태의 목록을 모두 다뤘습니다.']
 }
];

export function leanDemo({node,control,following=false,stage=0,onStage}){
 const root=node('section','overview-demo lean-demo');
 const copy=node('div','lean-story'),figure=node('div','demo-figure');
 const actions=node('div','demo-actions'),detail=node('p','demo-copy lean-detail');
 const title=node('h3','demo-heading','Lean 4 and algorithm proofs','Lean 4와 알고리즘 증명');
 const intro=node('p','demo-copy lean-intro',
  'Lean is a programming language and proof assistant. Its kernel checks the proof of a precise claim about a program.',
  'Lean은 프로그래밍 언어이자 proof assistant입니다. Kernel이 프로그램에 대해 명확히 기술한 명제의 증명을 검사합니다.');
 const note=node('small','demo-note','Guided example only. This page does not run Lean.',
  '설명을 따라가는 예제입니다. 이 페이지에서 Lean을 실행하지 않습니다.');
 const code=node('code'),pre=node('pre','lean-proof');
 pre.setAttribute('aria-label','Lean 4 proof of keepRun');
 const groups=proof.map(([src,ko],i)=>node('span','lean-block',src+(i<proof.length-1?'\n':''),ko));
 code.append(...groups);pre.append(code);
 const formula=node('div','lean-equation'),why=node('div','lean-why');
 why.setAttribute('aria-live','polite');
 const buttons=following?[]:stages.map(({label},i)=>control(...label,()=>{
  show(i);
  onStage?.(i);
 }));
 const current=node('strong','lean-current');
 if(following)actions.append(current);
 else actions.append(...buttons);
 copy.append(title,intro,actions,detail);
 figure.append(pre,formula,why,note);
 root.append(copy,figure);
 function show(i){
  const s=stages[i];
  for(const [element,[en,ko]] of [[current,s.label],[detail,s.text],[formula,s.step],[why,s.why]]){
   element.textContent=en;element.dataset.ko=ko;
  }
  groups.forEach((g,j)=>g.dataset.active=String(i===j));
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 }
 show(Number.isInteger(stage)&&stages[stage]?stage:0);
 return root;
}
