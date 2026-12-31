(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const sizes = [[3,3],[4,3],[4,4],[5,5]];
  let w, h, last, cloud, selected, inspect = false;
  const name = i => (i % w + 1) + '열 ' + (Math.floor(i / w) + 1) + '행';
  function count(block) {
    const values = [];
    // Indices increase to the right, then up one row from the bottom.
    for (let i = 0; i <= last; i++) {
      const left = i % w ? values[i-1] : 0;
      const below = i >= w ? values[i-w] : 0;
      values.push(i === 0 ? 1 : i === block ? 0 : left + below);
    }
    return values;
  }
  function draw() {
    const clear = count(-1), values = count(cloud);
    const lost = clear[last] - values[last];
    el('move').setAttribute('aria-pressed', String(!inspect));
    el('sum').setAttribute('aria-pressed', String(inspect));
    el('clear').disabled = cloud < 0;
    const showSum = inspect && selected > 0 && selected !== cloud;
    const left = selected % w ? selected-1 : -1;
    const below = selected >= w ? selected-w : -1;
    [...el('grid').children].forEach((button,i) => {
      const role = i === 0 ? '출발' : i === last ? '도착' : i === cloud ? '먹구름' : '';
      button.textContent = values[i];
      button.className = [
        i === cloud ? 'cloud' : values[i] !== clear[i] && !inspect ? 'changed' : '',
        inspect && i === selected ? 'pick' : showSum && (i === left || i === below) ? 'source' : ''
      ].join(' ');
      button.disabled = !inspect && (i === 0 || i === last);
      button.setAttribute('aria-label', name(i) + ' ' + role + ' ' + values[i] + '가지 경로');
    });
    el('cloud').textContent = cloud < 0 ? '구름 없음' : '구름 · ' + name(cloud);
    el('lost').textContent = '사라진 길 ' + lost + '개';
    el('answer').textContent = '도착 ' + values[last] + '가지　·　맑을 때 ' + clear[last] + '가지';
    if (inspect) {
      el('hint').textContent = '별을 누르면 그 칸의 식이 보여요. 열은 왼쪽부터, 행은 아래부터 세어요.';
      el('math').textContent = name(selected) + '　' + (selected === 0 ? '출발점이라 1이에요.' :
        selected === cloud ? '먹구름이 있어 0이에요.' :
        '왼쪽 ' + (values[left] ?? 0) + ' + 아래 ' + (values[below] ?? 0) + ' = ' + values[selected]);
    } else {
      el('hint').textContent = '별을 눌러 구름을 옮겨요. 다시 누르면 구름이 사라져요. 금빛 숫자는 줄어든 값이에요.';
      el('math').textContent = cloud < 0 ? '맨 왼쪽 아래부터 한 칸씩 세어 보세요.' :
        '맑을 때 이 별까지 ' + clear[cloud] + '가지 × 이 별부터 도착까지 ' + clear[last-cloud] + '가지 = ' + lost + '가지';
    }
  }
  function reset() {
    [w,h] = sizes[el('size').selectedIndex];
    selected = last = w*h-1;
    cloud = -1;
    const grid = el('grid');
    grid.replaceChildren();
    grid.style.setProperty('--w', w);
    for (let i = 0; i <= last; i++) {
      const button = document.createElement('button');
      button.style.gridRow = h - Math.floor(i/w);
      button.style.gridColumn = i%w + 1;
      button.onclick = () => {
        if (inspect) selected = i;
        else cloud = cloud === i ? -1 : i;
        draw();
      };
      grid.append(button);
    }
    draw();
  }
  el('move').onclick = () => { inspect = false; draw(); };
  el('sum').onclick = () => { inspect = true; draw(); };
  el('clear').onclick = () => { cloud = -1; draw(); };
  el('size').onchange = reset;
  reset();
})();
