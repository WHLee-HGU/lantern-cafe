(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const examples = [
    [1,4,7,2,4,9], [1,4,4,3,4,6], [2,5,8,1,4,7], [1,2,3,4,5,6]
  ];
  let step = 0, preferLeft = true;

  function display(id, lights, size, active = false) {
    el(id).setAttribute('aria-label', lights.map(t => t.name + ' 크기 ' + t.size).join(', ') || '비어 있음');
    el(id).innerHTML = Array.from({length:size}, (_,i) => {
      const item = lights[i];
      if (!item) return '<span class="empty"></span>';
      const style = (item.order >= 3 ? ' blue' : '') + (active && !i ? ' front' : '');
      return '<span><span class="light' + style + '">' + item.size + '</span><b>' + item.name + '</b></span>';
    }).join('');
  }
  function render() {
    const input = examples[el('set').selectedIndex].map((size, order) => ({size, order, name:'ABCDEF'[order]}));
    const left = input.slice(0,3), right = input.slice(3), out = [];
    const chooseLeft = () => left[0].size < right[0].size || (left[0].size === right[0].size && preferLeft);
    let count = 0;
    while (count < step && left.length && right.length) {
      out.push(chooseLeft() ? left.shift() : right.shift());
      count++;
    }
    const done = !left.length || !right.length;
    if (done) {
      out.push(...left,...right);
      left.length = right.length = 0;
      step = count;
    }
    display('left',left,3,true);
    display('right',right,3,true);
    display('out',out,6);
    el('preferL').setAttribute('aria-pressed', String(preferLeft));
    el('preferR').setAttribute('aria-pressed', String(!preferLeft));
    el('start').disabled = el('prev').disabled = count === 0;
    el('next').disabled = el('finish').disabled = done;
    el('compare').textContent = '비교 ' + count + '회 · 이동 ' + out.length + '개';
    if (done) {
      const tied = out.filter(t => out.some(u => t !== u && t.size === u.size));
      const stable = out.every((t,i) => !i || t.size !== out[i-1].size || t.order > out[i-1].order);
      el('status').textContent = !tied.length ? '크기순으로 합쳤어요' :
        stable ? '동점의 원래 순서를 지켰어요' : '크기순이지만 접수 순서가 바뀌었어요';
      el('reason').textContent = tied.length ?
        '크기 ' + tied[0].size + '인 등불은 ' + tied.map(t => t.name).join(' → ') + ' 순서예요. 동점 규칙을 바꿔 비교해 보세요.' :
        '동점이 없어 두 규칙의 결과가 같아요. 이 입력만으로는 안정성을 판단할 수 없어요.';
    } else {
      const a = left[0], b = right[0], next = chooseLeft() ? a : b;
      el('status').textContent = a.name + '(' + a.size + ')와 ' + b.name + '(' + b.size + ') 비교';
      el('reason').textContent = a.size === b.size ?
        '크기가 같아요. 지금 규칙대로라면 ' + next.name + '부터 보내요. 접수는 누가 먼저 했나요?' :
        '작은 등불 ' + next.name + '부터 보내요. 한 줄이 비면 나머지는 자동으로 옮겨요.';
    }
  }
  function jump(n) { step = n; render(); }
  el('set').onchange = el('start').onclick = () => jump(0);
  el('prev').onclick = () => jump(step-1);
  el('next').onclick = () => jump(step+1);
  el('finish').onclick = () => jump(5);
  function setRule(left) {
    // A tie can change how many comparisons drain a lane. Keep a completed
    // run at its final output when the reader switches the rule.
    preferLeft = left;
    jump(el('finish').disabled ? 5 : step);
  }
  el('preferL').onclick = () => setRule(true);
  el('preferR').onclick = () => setRule(false);
  render();
})();
