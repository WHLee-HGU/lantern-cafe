// The four experiments publish their results as text and accessible labels.
// Read only those outputs, never a form value, a draft or the parent document.
(() => {
  'use strict';
  const unit = document.body.dataset.unit;
  const byId = id => document.getElementById(id);
  const clean = text => text.replace(/\s+/g, ' ').trim();
  const text = id => clean(byId(id).textContent);
  const label = id => byId(id).getAttribute('aria-label');
  const on = id => byId(id).getAttribute('aria-pressed') === 'true';
  const choice = id => clean(byId(id).selectedOptions[0].textContent);
  const lessons = {
    routes: {
      lab: '다리는 양방향이며 교차점에서는 갈아탈 수 없어요. 미확정 섬 가운데 누적 시간이 가장 짧은 곳부터 확정해요.',
      state: () => [
        '직통 다리 ' + text('minutes') + ', 줄다리 ' + (on('rope') ? '열림' : '닫힘'),
        label('map'), text('status'), byId('record').textContent
      ],
      intro: '다리를 더 많이 건너도 빨리 도착할 수 있는 이유를 이 지도에서 두 경로의 시간을 더해 비교해 주세요.',
      experiment: () => '지금처럼 줄다리가 ' + (on('rope') ? '열린' : '닫힌') + ' 상태에서 솔섬까지의 후보 시간이 어떻게 바뀌나요? 확정하는 순서와 함께 보여 주세요.',
      concepts: ['다익스트라 알고리즘이 방금 건널 다리의 시간과 출발점부터의 누적 시간 중 무엇을 비교하는지 이 지도로 설명해 주세요.'],
      details: '다리 시간이 모두 0 이상이라는 조건이 왜 필요한가요? 이미 확정한 섬까지 더 빠른 우회로가 없다는 논리를 한 단계씩 설명해 주세요.',
      prompt: '줄다리를 열기 전과 후에 최단 시간은 같고 길의 수만 달라지려면 어떤 두 경로가 동점이어야 할까요? 직통 시간의 정답은 남겨 두고 첫 비교만 안내해 주세요.'
    },
    wall: {
      lab: '다리 한 개를 건너는 직통 경로와 두 개를 건너는 우회 경로의 도착 시간을 비교하는 경주예요.',
      state: () => ['직통 ' + text('one') + ', 우회 ' + text('two'), '경과 시간 ' + text('now'), text('result'), text('verdict')],
      intro: '“항상 가장 빠르다”라는 주장을 깨려면 어떤 경주 결과가 필요한가요? 동점일 때도 따로 설명해 주세요.',
      experiment: () => '직통 ' + text('dv') + '과 우회 ' + text('av') + ' + ' + text('bv') + '을 비교하면 원래 주장에 대한 반례가 되나요? 판단 기준을 설명해 주세요.',
      concepts: [
        'BFS가 출발점, 경유지, 도착점을 어떤 순서로 발견하는지 보여 주세요. 다리 시간이 바뀌어도 발견 단계는 왜 그대로인가요?',
        '이 경주에서 직통이 더 느린 경우와 동점인 경우를 하나씩 만들어, 어느 쪽이 “항상”을 반박하는지 설명해 주세요.'
      ],
      details: '모든 다리 시간이 같은 양수라는 조건이 충분조건인 이유를 설명하고, 꼭 필요한 조건인지도 예로 보여 주세요.',
      prompt: '다리를 양방향으로 바꾸면 직통과 우회의 총시간 비교에 어떤 영향을 줄까요? 직접 반례를 만들 수 있게 확인할 것 하나만 알려 주세요.'
    },
    merge: {
      lab: '등불은 A부터 F 순으로 접수했고 왼쪽은 A·B·C, 오른쪽은 D·E·F예요. 두 줄은 이미 크기순이며 동점일 때의 순서를 비교해요.',
      state: () => [
        '입력은 ‘' + choice('set') + '’, 동점이면 ' + (on('preferL') ? '왼쪽' : '오른쪽') + ' 먼저',
        '왼쪽에 남은 등불은 ' + label('left'), '오른쪽에 남은 등불은 ' + label('right'),
        '합쳐진 순서는 ' + label('out'), text('compare'), text('status'), text('reason')
      ],
      intro: '등불의 크기를 오름차순으로 정렬하는 일과 같은 크기의 접수 순서까지 지키는 일은 어떻게 다른가요?',
      experiment: () => '지금 입력에서 동점일 때 ' + (on('preferL') ? '왼쪽' : '오른쪽') + '을 먼저 보내는 규칙을 반대로 바꾸면 어떤 등불의 순서가 달라질까요? 달라지지 않는다면 이유를 설명해 주세요.',
      concepts: [
        '두 물길의 맨 앞만 비교해도 남은 등불 중 가장 작은 것을 고를 수 있는 이유를 한 번의 병합 단계로 보여 주세요.',
        '병합에서 ≤를 <로 바꾸면 크기순은 맞아도 접수 순서가 달라질 수 있는 이유를 글자가 다른 동점 등불 두 개로 보여 주세요.'
      ],
      details: '세 개씩 두 줄을 합칠 때 최소 3회와 최대 5회 비교하는 예를 하나씩 보여 주세요. 마지막 이동에 비교가 필요 없는 이유도 궁금해요.',
      prompt: '먼저 접수한 등불이 두 물길에 섞였다면 어느 쪽을 먼저 보낼지 어떻게 판단할까요? 작은 예로 필요한 기록을 스스로 찾도록 힌트를 주세요.'
    },
    dp: {
      lab: '왼쪽 아래가 1열 1행이고 오른쪽 위가 도착점이에요. 오른쪽이나 위로 한 칸씩 움직이며 구름은 통과할 수 없어요.',
      state: () => [
        '격자는 ' + choice('size') + ', ' + (on('sum') ? '덧셈 보기' : '구름 옮기기') + ' 모드',
        text('cloud'), text('lost'), text('answer'), text('math')
      ],
      intro: '별 하나를 구름으로 가리면 어떤 방향의 칸들만 영향을 받을 수 있나요? 지금 격자에서 한 칸을 골라 설명해 주세요.',
      experiment: () => on('sum')
        ? '지금 선택한 칸의 경로 수를 어떻게 얻었나요? 출발점이나 경계, 구름에 적용하는 규칙도 필요한 만큼만 알려 주세요.'
        : '현재 별밭에서 구름 유무에 따른 도착 경로 수의 차이를 어떻게 확인할까요? 구름이 없다면 안쪽 칸 하나를 가리는 예를 보여 주세요.',
      concepts: [
        '현재 칸에서 왼쪽과 아래의 수를 더할 때 중복 계산이 없는 이유를 마지막 이동 방향으로 설명해 주세요.',
        '작은 격자에서 같은 계산을 두 번 하게 되는 예를 보여 주세요. 표를 사용하면 왜 O(w × h)번의 연산으로 충분한가요?'
      ],
      details: '한 칸까지 오는 경우와 그 칸에서 출발하는 경우를 왜 더하지 않고 곱하나요? 경로를 앞뒤로 나눠 계산해 주세요.',
      prompt: '경로를 거꾸로 따라가면 허용된 이동 방향이 바뀌어요. 어느 변환을 더 적용해야 같은 개수의 경로를 짝지을 수 있을까요? 답을 내기 전에 첫 힌트만 주세요.'
    }
  };
  const custom = [...document.querySelectorAll('[data-ask]')];
  const lesson = custom.length ? {state:()=>[]} : lessons[unit];
  if (!lesson) return;
  const main = document.querySelector('main');
  const hero = document.querySelector('.hero');
  const sections = [], owner = new WeakMap();
  const embedded = window.parent !== window;
  let current = null, retained = null;
  const elementOf = node => node?.nodeType === 1 ? node : node?.parentElement;
  function partOf(node) {
    for (let e = elementOf(node); e; e = e.parentElement) {
      if (owner.has(e)) return owner.get(e);
    }
    return null;
  }
  function askButton(caption = 'AI에게 물어보기') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'reading-ask';
    btn.title = caption;
    btn.textContent = caption;
    btn.setAttribute('aria-haspopup', 'dialog');
    // Do not collapse a mouse selection when pressing its action.
    btn.addEventListener('mousedown', event => event.preventDefault());
    return btn;
  }
  function chapter(heading, nodes, question, container, content) {
    const part = {heading, nodes, question, content:content || nodes.map(n=>clean(n.textContent)).join('\n')};
    sections.push(part);
    nodes.forEach(node => owner.set(node,part));
    const button = askButton();
    button.setAttribute('aria-label', heading + ' · AI에게 물어보기');
    button.onclick = () => {
      const selected = selection() || retained;
      send(part, selected?.part === part ? selected.passage : '');
    };
    if (container) container.append(button);
    else nodes.at(-1).after(button);
    return part;
  }
  const excluded = 'input, textarea, select, option, button, dialog, [contenteditable], script, style, [hidden], [data-private]';
  if (custom.length) {
    // New reading pages can opt in with a single data-ask section.
    for (const section of custom) {
      if (section.closest(excluded)) continue;
      const safe = section.cloneNode(true);
      safe.querySelectorAll(excluded).forEach(el=>el.remove());
      const heading = clean(safe.querySelector('h1,h2,h3,h4')?.textContent || document.title);
      safe.querySelectorAll('p,li,pre,h1,h2,h3,h4').forEach(el=>el.append('\n'));
      const content = safe.textContent.trim();
      if (!content) continue;
      const question = section.dataset.ask || '이 부분에서 가장 먼저 이해해야 할 개념을 작은 예로 알려 주세요.';
      chapter(heading,[section],question,section,content);
    }
    if (!sections.length) return;
  } else builtins();
  function builtins(){
    const intro = main.querySelector('.intro');
    owner.set(hero, chapter('시작 질문',[intro],lesson.intro,intro));
    const lab = main.querySelector('.lab');
    chapter(lab.querySelector('h2').textContent,[lab],lesson.experiment,lab,lesson.lab);
    const article = main.querySelector('article');
    const paragraphs = [...article.children];
    let concept = 0;
    for (let i=0; i<paragraphs.length; i++) {
      const node = paragraphs[i];
      if (node.tagName === 'H2') {
        const nodes = [node];
        while (paragraphs[i+1] && !['H2','DETAILS'].includes(paragraphs[i+1].tagName))
          nodes.push(paragraphs[++i]);
        chapter(node.textContent,nodes,lesson.concepts[concept++],null,nodes.slice(1).map(n=>clean(n.textContent)).join('\n'));
      } else if (node.tagName === 'DETAILS') {
        chapter(node.querySelector('summary').textContent,[node],lesson.details,node,clean(node.querySelector('p').textContent));
      }
    }
    const prompt = main.querySelector('.prompt');
    chapter(prompt.querySelector('strong').textContent,[prompt],lesson.prompt,prompt,
      clean(prompt.lastChild.textContent));
  }

  // Ignore any selection in a dialog, editor or other user-editable control.
  // Preserve browser-selected text verbatim if it contains no UI controls.
  function selection() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount !== 1 || sel.isCollapsed) return null;
    const range = sel.getRangeAt(0);
    const start = elementOf(range.startContainer), end = elementOf(range.endContainer);
    const part = partOf(start);
    if (!part || !partOf(end) || start.closest(excluded) || end.closest(excluded)) return null;
    const fragment = range.cloneContents();
    const controls = fragment.querySelectorAll(excluded);
    let passage;
    if (controls.length) {
      controls.forEach(node=>node.remove());
      fragment.querySelectorAll('p,h1,h2,summary,.formula').forEach(n=>n.append('\n'));
      passage = fragment.textContent.trim();
    } else passage = sel.toString().trim();
    return passage ? {part,passage} : null;
  }

  function visiblePart() {
    let best = sections[0], min = Infinity;
    for (const part of sections) {
      for (const node of part.nodes) {
        const r = node.getBoundingClientRect();
        if (r.bottom <= 0 || r.top >= innerHeight || !r.height) continue;
        if (part === current) return part;
        const d = Math.abs((Math.max(0,r.top)+Math.min(innerHeight,r.bottom))/2-innerHeight*.44);
        if (d < min) {min=d;best=part}
      }
    }
    return best;
  }
  function send(part, passage='') {
    current=part;
    retained=null;
    let question=typeof part.question==='function' ? part.question() : part.question;
    if (passage) {
      const quote = clean(passage);
      question = (quote.length<=65 ? '“'+quote+'”의 뜻을' : '선택한 대목을') +
        ' 이 실험에 맞춰 쉽게 풀어 주세요. ' + question;
    }
    const values=lesson.state();
    const payload = {
      title:document.title+' · '+part.heading, unit, kind:'HTML 자료',
      content:passage || part.content,
      context:[part.heading,passage ? part.content : '', values.length?'현재 실험':'',...values].filter(Boolean).join('\n'),
      question
    };
    if (embedded && /^https?:$/.test(location.protocol)) {
      window.parent.postMessage({type:'cafe-ask',payload},location.origin);
    } else window.cafeAsk?.open(payload);
  }
  const quick = askButton('선택한 내용 AI에게 물어보기');
  quick.classList.add('reading-selection');
  quick.hidden=true;
  document.body.append(quick);
  quick.onclick=()=>{
    const selected=selection() || retained;
    if (selected) send(selected.part,selected.passage);
  };
  document.addEventListener('selectionchange',()=>{
    const selected=selection();
    if (selected) {
      retained=selected;current=selected.part;quick.hidden=false;
      const rect=window.getSelection().getRangeAt(0).getBoundingClientRect();
      quick.classList.toggle('reading-top',rect.bottom>innerHeight-80 && rect.top>80);
    } else {
      // Parent toolbar focus can collapse a selection. Retain it only until
      // the next interaction in the material, and never collect dialog text.
      quick.hidden=true;
    }
  });
  function mark(event) {
    if (event.target.closest?.('.reading-ask')) return;
    const part=partOf(event.target);
    if (part)current=part;
    if (event.type==='pointerdown' || event.type==='input' || event.key==='Escape' ||
        (!event.shiftKey && /^(Arrow\w+|Home|End|PageUp|PageDown)$/.test(event.key))) retained=null;
  }
  document.addEventListener('pointerdown',mark,true);
  document.addEventListener('focusin',mark);
  document.addEventListener('keydown',mark);
  document.addEventListener('input',mark);
  if (embedded) window.addEventListener('message',event=>{
    if (event.source!==window.parent||event.origin!==location.origin||event.data?.type!=='cafe-ask-request') return;
    const selected=selection()||retained;
    send(selected?.part || visiblePart(),selected?.passage);
  });
})();
