(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const number = id => Number(el(id).value);
  let frame, d, a, b, duration;
  function position() {
    const time = number('clock');
    el('swift').style.left = Math.min(d,time) / duration * 100 + '%';
    el('tern').style.left = Math.min(a+b,time) / duration * 100 + '%';
    el('now').textContent = time.toFixed(1) + '분';
    el('clock').setAttribute('aria-valuetext', el('now').textContent);
    el('one').textContent = d + '분' + (time >= d ? ' · 도착' : '');
    el('two').textContent = a + ' + ' + b + ' = ' + (a+b) + '분' + (time >= a+b ? ' · 도착' : '');
    el('race').textContent = frame ? '멈추기' : time === 0 ? '경주 시작' : time < duration ? '이어 보기' : '다시 경주';
  }
  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    position();
  }
  function reset() {
    d = number('d'); a = number('a'); b = number('b');
    for (const id of ['a','b','d']) el(id + 'v').textContent = number(id) + '분';
    duration = Math.max(d,a+b);
    el('clock').max = duration;
    el('clock').value = 0;
    el('direct').style.width = d / duration * 100 + '%';
    el('first').style.width = a / duration * 100 + '%';
    el('second').style.width = b / duration * 100 + '%';
    pause();
    const gap = d - (a+b);
    el('result').textContent = gap > 0 ? '반례 발견 · 우회가 ' + gap + '분 빨라요' :
      gap < 0 ? '직통이 ' + (-gap) + '분 빨라요' : '동점 · 두 길 모두 최단 시간이에요';
    el('verdict').textContent = gap > 0 ? 'BFS는 다리 한 개짜리 직통을 찾아요. 이 지도에선 두 다리를 건너야 먼저 도착해요.' :
      gap < 0 ? '이 지도에서는 주장이 맞아요. 다른 시간 조합에서도 맞는지 더 시험해 보세요.' :
      '동점은 반례가 아니에요. 우회 시간을 그대로 두고 직통을 조금 늦추면 어떻게 될까요?';
  }
  el('race').onclick = () => {
    if (frame) return pause();
    if (number('clock') === duration) el('clock').value = 0;
    const start = performance.now() - number('clock') * 650;
    function run(now) {
      el('clock').value = (now - start) / 650;
      if (number('clock') >= duration) return pause();
      position();
      frame = requestAnimationFrame(run);
    }
    frame = requestAnimationFrame(run);
  };
  el('clock').oninput = pause;
  el('equal').onclick = () => {
    ['a','b','d'].forEach(id => { el(id).value = 2; });
    reset();
  };
  for (const id of ['a','b','d']) el(id).oninput = reset;
  reset();
})();
