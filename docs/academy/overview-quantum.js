// Background on gates and the two-qubit Deutsch query:
// https://quantum.cloud.ibm.com/learning/en/courses/basics-of-quantum-information/single-systems/quantum-information
// https://quantum.cloud.ibm.com/learning/en/courses/fundamentals-of-quantum-algorithms/quantum-query-algorithms/deutsch-algorithm
// From |0⟩, H, X and Z reach only eight real vectors (including global signs).
// Each pair gives the signs of the nonzero amplitudes. Normalize with the
// length of the pair, so both gates and projector sync stay exact.
const states=[[1,0],[1,1],[0,1],[1,-1],[-1,0],[-1,-1],[0,-1],[-1,1]];
const index=([a,b])=>states.findIndex(([x,y])=>x===Math.sign(a)&&y===Math.sign(b));
const hadamard=([a,b])=>index([a+b,a-b]);
const amplitude=(value,mixed)=>!value?'0':(value<0?'−':'+')+(mixed?'1/√2':'1');
const cases=['00','01','10','11'];
const base=8;
const truth=(k,part=0)=>base+3*k+part;

// Stages 0–7 encode the qubit. Stages 8–19 show each of four possible
// functions at preparation, phase kickback and final interference.
export function quantumDemo({node,control,following=false,stage=0,onStage,random=Math.random}){
 const demo=node('section','overview-demo q-demo');
 const make=(tag,css,pair)=>node(tag,css,...pair);
 const copy=(en,ko)=>node('p','demo-copy',en,ko);
 const jump=value=>onStage?onStage(value):render(value);
 function render(n){
  if(!Number.isInteger(n)||n<0||n>=20)n=0;
  const deutsch=n>=base,which=Math.floor((n-base)/3),part=(n-base)%3;
  const bits=cases[which];
  const inputs=deutsch?[...bits].map(bit=>bit==='0'?1:-1):null;
  const state=deutsch?[1,index(inputs),hadamard(inputs)][part]:n;
  const [a,b]=states[state],mixed=!!(a&&b);
  const story=node('div','q-story'),figure=node('div','demo-figure q-panel');
  const actions=node('div','demo-actions q-controls');
  const choose=(en,ko,to,primary=false)=>control(en,ko,()=>jump(to),primary?'alc-main':'');
  const switcher=node('div','q-switch');
  const question=deutsch?['Can one query test equality?','Query 한 번으로 같은지 알 수 있을까요?']:['Where did the other outcome go?','다른 결과는 왜 사라졌을까요?'];
  const tabs=[['One qubit','Qubit 한 개'],['Deutsch’s algorithm','Deutsch 알고리즘']];
  if(!following)tabs.forEach(([en,ko],i)=>{
   const selected=i===Number(deutsch),button=choose(en,ko,selected?n:i?truth(1):0);
   button.setAttribute('aria-pressed',String(selected));switcher.append(button);
  });
  else switcher.append(make('strong','alc-kicker',tabs[Number(deutsch)]));
  story.append(switcher,make('h3','demo-heading',question));
  const label=node('div','q-meter-head');
  label.append(node('span','','State','상태'),node('span','','Signed amplitude','부호가 있는 amplitude'),node('span','','Probability','측정 확률'));
  const chart=node('div','q-meter');chart.append(label);
  for(const [i,v] of [a,b].entries()){
   const row=node('div','q-state'),graph=node('div','q-scale'),fill=node('span','q-bar');
   const value=amplitude(v,mixed),probability=mixed?50:v?100:0;
   fill.dataset.sign=String(v);fill.dataset.size=String(probability);
   graph.setAttribute('aria-hidden','true');graph.append(fill);
   const center=node('div','q-amplitude');
   center.append(node('span','q-value',value),graph);
   row.append(node('span','q-ket','|'+i+'⟩'),center,node('strong','q-prob',probability+'%'));
   chart.append(row);
  }
  const axis=node('div','q-axis');axis.setAttribute('aria-hidden','true');
  for(const s of ['−1','0','+1'])axis.append(node('span','',s));
  chart.append(axis);
  let note;
  if(deutsch){
   story.append(copy('A black box maps one bit to one bit. Do its two inputs give the same output? An exact classical solution needs two queries. Deutsch’s algorithm needs one quantum query.',
    'Black box가 한 비트를 한 비트로 바꿉니다. 두 입력의 출력이 같을까요? 확실한 답을 얻으려면 고전 알고리즘은 두 번, Deutsch 알고리즘은 quantum query 한 번이 필요합니다.'));
   const pair='f(0) = '+bits[0]+'    ·    f(1) = '+bits[1];
   story.append(node('strong','q-function',pair,'선택한 함수의 두 출력입니다.'));
   if(!following){
    const buttons=node('div','q-switch q-functions');
    cases.forEach((s,i)=>{
     const choice=choose(s,'두 출력 '+s[0]+', '+s[1]+'로 다시 시작',truth(i));
     choice.setAttribute('aria-pressed',String(i===which));
     choice.setAttribute('aria-label','f(0) = '+s[0]+', f(1) = '+s[1]);
     buttons.append(choice);
    });
    story.append(buttons);
   }
   story.append(node('small','q-tip','Choose the box as the experimenter. The algorithm sees only the effect of calling it.',
    '실험자가 함수를 고릅니다. 알고리즘은 함수 호출의 효과만 볼 수 있습니다.'));
   const line=node('div','q-circuit');
   for(const [j,p] of [['Prepare |+⟩','|+⟩ 준비'],['Query f','함수 한 번 호출'],['Final H','마지막 H 적용']].entries()){
    const tag=make('span','',p);if(part===j)tag.setAttribute('aria-current','step');
    line.append(tag);
   }
   figure.append(line);
   note=part===0?['H prepares equal amplitudes. The chart shows the input qubit. A second qubit, prepared in |−⟩, enables the sign change.',
    'H가 두 amplitude를 같게 합니다. 그림은 입력 qubit입니다. 두 번째 qubit을 |−⟩로 준비하면 다음 단계에서 부호를 바꿀 수 있습니다.']:
    part===1?['One query reverses the sign of each amplitude where f(x) = 1. Both outcomes still have probability ½. Predict what H will do to these signs.',
     '한 번 호출하면 f(x) = 1인 입력에서만 amplitude의 부호가 뒤집힙니다. 두 결과의 확률은 여전히 ½입니다. H가 이 부호들을 어떻게 합칠지 예상하세요.']:
    a?['0 with certainty. Matching signs cancel at |1⟩, so the function is constant. We learned equality without reading both values.',
     '측정값은 항상 0입니다. 같은 부호는 |1⟩에서 상쇄되므로 constant 함수입니다. 두 값을 각각 읽지 않고 같은지 알았습니다.']:
     ['1 with certainty. Opposite signs cancel at |0⟩, so the function is balanced. We learned that the outputs differ.',
      '측정값은 항상 1입니다. 다른 부호는 |0⟩에서 상쇄되므로 balanced 함수입니다. 두 출력이 다르다는 것을 알았습니다.'];
   if(!following){
    const en=['Query once','Apply H','Run again'],ko=['함수 한 번 호출','H 적용','처음부터 다시 실행'];
    if(part>0)actions.append(choose('Back one step','한 단계 뒤로',n-1));
    actions.append(choose(en[part],ko[part],truth(which,(part+1)%3),true));
   }
  }else{
   story.append(copy('A quantum computer stores information in qubits. Measuring one gives 0 or 1. Gates change the amplitudes for these outcomes. Here the amplitudes are real numbers. Square each one to get its probability.',
    '양자컴퓨터는 qubit에 정보를 저장합니다. 하나를 측정하면 0 또는 1이 나옵니다. Gate는 두 결과의 amplitude를 바꿉니다. 여기서는 실수인 각 amplitude를 제곱하면 측정 확률이 됩니다.'));
   const rules=node('div','q-rules');
   for(const [name,en,ko] of [
    ['H','Hadamard combines the two amplitudes.','Hadamard는 두 amplitude의 합과 차를 각각 √2로 나눕니다.'],
    ['X','Swap the amplitudes.','두 amplitude를 서로 바꿉니다.'],
    ['Z','Reverse the sign of the second amplitude.','두 번째 amplitude의 부호를 뒤집습니다.']
   ]){
    const line=node('div');line.append(node('b','',name),node('span','',en,ko));rules.append(line);
   }
   story.append(rules);
   figure.append(node('div','q-formula','H (a, b) = ((a + b) / √2, (a − b) / √2)','Hadamard gate는 두 amplitude의 합과 차를 각각 √2로 나눕니다.'));
   if(!following){
    const chanceOfZero=mixed ? .5 : Math.abs(a);
    actions.append(choose('H','Hadamard 적용',hadamard([a,b]),true),choose('X','두 amplitude 교환',index([b,a])),
     choose('Z','두 번째 부호 반전',index([a,-b])),
     control('Measure','한 번 측정해 0 또는 1 얻기',()=>jump(random()<chanceOfZero?0:2)),
     choose('Reset','|0⟩에서 다시 시작',0));
   }
   note=mixed?(a===b?
    ['Equal signs. Apply H again and the |1⟩ amplitude cancels. If you measure first, you get a single random bit and lose that interference.',
     '부호가 같습니다. H를 다시 적용하면 |1⟩의 amplitude가 상쇄됩니다. 먼저 측정하면 임의의 한 비트를 얻고 이 간섭은 사라집니다.']:
    ['Opposite signs. Measurement still gives a 50–50 split, but H now cancels the |0⟩ amplitude. Try H to see which result survives.',
     '부호가 반대입니다. 측정 확률은 여전히 반반이지만 이제 H를 적용하면 |0⟩의 amplitude가 상쇄됩니다. H로 확인해 보세요.']):
    [a,b].includes(-1)?['An overall minus sign changes no probability. Only the relative sign can change how two amplitudes interfere.',
     '전체에 붙은 음수 부호는 확률을 바꾸지 않습니다. 두 amplitude가 간섭하는 방식에는 상대적인 부호가 영향을 줍니다.']:
    a?['Result 0 is certain. From Reset, compare H → H with H → Measure → H. What changes when you measure halfway?',
     '0이 확실합니다. 초기 상태에서 H → H와 H → Measure → H를 비교하세요. 중간에 측정하면 무엇이 달라질까요?']:
    ['Result 1 is certain. Apply H to see opposite signs. Then try Z and H to steer the result back to 0.',
     '1이 확실합니다. H로 반대 부호를 확인하고, Z와 H를 차례로 적용해 0으로 돌아가 보세요.'];
  }
  const result=make('p','demo-note q-note',note);result.setAttribute('aria-live','polite');
  figure.append(chart);
  if(!following)figure.append(actions);
  figure.append(result);demo.replaceChildren(story,figure);
 }
 render(stage);return demo;
}
