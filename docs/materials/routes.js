(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const names = ['선착장', '종탑섬', '솔섬', '등대섬'];
  const locations = [[42,116],[186,29],[186,203],[330,116]];
  const format = n => Number.isFinite(n) ? n + '분' : '∞';
  let step = 4, open = false;

  function render() {
    const direct = Number(el('time').value);
    const edges = [[0,1,1,111,71], [1,3,9,261,71], [0,2,3,111,161],
      [2,3,2,261,161], [0,3,direct,128,116], [1,2,open ? 1 : Infinity,186,82]];
    const dist = [0, Infinity, Infinity, Infinity];
    const paths = [[[0]], [], [], []], known = new Set();
    let current = 0, changes = [];
    // All edges have positive cost, so equal-time predecessors are known
    // before a destination is settled. Keep both routes when there's a tie.
    for (let k = 0; k < step; k++) {
      const free = [0,1,2,3].filter(i => !known.has(i));
      current = free.reduce((a,b) => dist[a] <= dist[b] ? a : b);
      known.add(current);
      changes = [];
      for (const [a,b,w] of edges) {
        if (w === Infinity || (current !== a && current !== b)) continue;
        const v = current === a ? b : a;
        const t = dist[current] + w;
        if (known.has(v) || t > dist[v]) continue;
        const extension = paths[current].map(p => [...p, v]);
        if (t === dist[v]) {
          paths[v].push(...extension);
          changes.push(names[v] + ' 동점');
        } else {
          paths[v] = extension;
          changes.push(names[v] + ' ' + format(dist[v]) + ' → ' + format(t));
          dist[v] = t;
        }
      }
    }
    const done = step === 4, target = done ? 3 : current;
    const lines = [], labels = [], summary = [];
    for (const [a,b,w,x,y] of edges) {
      const lit = paths[target].some(path => path.some((n,i) =>
        (n === a && path[i+1] === b) || (n === b && path[i+1] === a)));
      const d = a === 1 && b === 2 ? 'M186 29V106Q205 116 186 126V203' :
        'M' + locations[a].join(' ') + 'L' + locations[b].join(' ');
      lines.push('<path class="' + (lit ? 'lit' : w === Infinity ? 'closed' : '') + '" d="' + d + '"/>');
      labels.push('<g transform="translate(' + x + ',' + y + ')"><rect class="weight" x="-14" y="-13" width="28" height="26" rx="10"/><text y="6">' + (w === Infinity ? '×' : w) + '</text></g>');
      summary.push(names[a] + '에서 ' + names[b] + ' ' + (w === Infinity ? '닫힘' : format(w)));
    }
    const stops = locations.map(([x,y],i) => {
      summary.push(names[i] + '까지 ' + format(dist[i]) + (known.has(i) ? ' 확정' : ''));
      return '<g transform="translate(' + x + ',' + y + ')"><rect class="stop ' +
        (known.has(i) ? 'known' : '') + '" x="-39" y="-26" width="78" height="52" rx="15"/>' +
        '<text y="-4">' + names[i] + '</text><text y="16" class="cost">' + format(dist[i]) + '</text></g>';
    });
    el('map').innerHTML = [...lines,...labels,...stops].join('');
    el('map').setAttribute('aria-label', summary.join(', '));
    el('rope').setAttribute('aria-pressed', String(open));
    el('rope').textContent = open ? '줄다리 닫기' : '줄다리 열기';
    el('minutes').textContent = format(direct);
    el('start').disabled = el('back').disabled = !step;
    el('end').disabled = el('next').disabled = done;
    el('status').textContent = done ? '최단 시간 ' + format(dist[3]) + ' · ' + paths[3].length + '가지 길' :
      step ? step + ' / 4　' + names[current] + ' ' + format(dist[current]) + ' 확정' : '0 / 4　선착장에서 출발';
    el('record').textContent = done ? paths[3].map(p => p.map(i => names[i]).join(' → ') +
      '  (' + p.slice(1).map((v,i) => dist[v] - dist[p[i]]).join(' + ') + ')').join('\n') :
      !step ? '다음을 눌러 가장 가까운 섬부터 확정하세요.' :
      changes.join(' · ') || '이웃 섬으로 가는 더 빠른 길은 없어요.';
  }
  el('time').oninput = render;
  el('rope').onclick = () => { open = !open; render(); };
  el('start').onclick = () => { step = 0; render(); };
  el('end').onclick = () => { step = 4; render(); };
  el('back').onclick = () => { step--; render(); };
  el('next').onclick = () => { step++; render(); };
  render();
})();
