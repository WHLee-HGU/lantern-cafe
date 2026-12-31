/* The sketch stays in the browser. Only the finished, bounded PNG (or a preset id) leaves the editor. */
(() => {
  'use strict';
  const SIZE = 320;
  const presets = {cat:'목도리 고양이', sprout:'새싹', bunny:'토끼', rice:'주먹밥', dino:'공룡', puff:'먹구름'};
  const palette = [
    ['#28283a','먹빛'],['#854927','밤색'],['#d94a30','다홍'],['#f18a95','분홍'],
    ['#f3b532','개나리'],['#4a966d','풀잎'],['#4486bf','하늘'],['#8460ac','제비꽃'],['#ffffff','흰색']
  ];
  const drawings = {
    pencil:'M3 21l5-1L21 7l-4-4L4 16l-1 5z M14 6l4 4M4 16l4 4',
    rubber:'M3 14L14 3a2 2 0 013 0l4 4a2 2 0 010 3L10 21H7l-4-4a2 2 0 010-3zM7 10l7 7m-4 4h11',
    bucket:'M7 2l7 7M3 11l7-7 9 9-7 7a2 2 0 01-3 0l-6-6a2 2 0 010-3zM3 13h16M21 16q-4 6 0 6t0-6',
    undo:'M4 5v6h6M4 11c7-10 19-5 16 7',
    redo:'M20 5v6h-6M20 11C13 1 1 6 4 18',
    clear:'M5 3h10l4 4v14H5z M14 3v6h5',
    close:'M5 5l14 14M19 5L5 19',
    go:'M3 12h17m-7-7 7 7-7 7'
  };
  const icon = id => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" aria-hidden="true"><path d="${drawings[id]}"/></svg>`;

  // Four-connected flood avoids leaking through thin diagonal pen strokes.
  function flood(start, seen, accepts) {
    if (seen[start] || !accepts(start)) return;
    const todo = [start];
    seen[start] = 1;
    const add = i => {
      if (!seen[i] && accepts(i)) { seen[i] = 1; todo.push(i); }
    };
    while (todo.length) {
      const n = todo.pop();
      if (n % SIZE) add(n-1);
      if (n % SIZE < SIZE-1) add(n+1);
      if (n >= SIZE) add(n-SIZE);
      if (n < SIZE*(SIZE-1)) add(n+SIZE);
    }
  }

  function paintArea(image, x, y, color) {
    const pixels = image.data, region = new Uint8Array(SIZE*SIZE);
    const at = Math.floor(y)*SIZE + Math.floor(x), seed = at*4;
    const ink = parseInt(color.slice(1),16);
    const transparent = pixels[seed+3] < 100;
    flood(at, region, i => {
      const p = i*4;
      if (transparent) return pixels[p+3] < 155;
      if (pixels[p+3] < 100) return false;
      return Math.abs(pixels[p]-pixels[seed]) + Math.abs(pixels[p+1]-pixels[seed+1])
        + Math.abs(pixels[p+2]-pixels[seed+2]) < 110;
    });
    if (transparent) {
      for (let i=0; i<SIZE; i++) {
        if (region[i] || region[SIZE*(SIZE-1)+i] || region[i*SIZE] || region[i*SIZE+SIZE-1]) return false;
      }
    }
    for (let i=0; i<region.length; i++) {
      if (!region[i]) continue;
      const p = i*4;
      pixels[p]=ink>>16; pixels[p+1]=(ink>>8)&255; pixels[p+2]=ink&255; pixels[p+3]=255;
    }
    return true;
  }

  function buffer(size=SIZE) {
    const c=document.createElement('canvas');
    c.width=c.height=size;
    return c;
  }
  function sticker(source) {
    const pixels=source.data, outside=new Uint8Array(SIZE*SIZE);
    const clear=i => pixels[4*i+3] < 75;
    for(let i=0; i<SIZE; i++) {
      for(const edge of [i, SIZE*(SIZE-1)+i, i*SIZE, i*SIZE+SIZE-1]) flood(edge,outside,clear);
    }
    const paper=buffer(), ctx=paper.getContext('2d'), base=ctx.createImageData(SIZE,SIZE);
    let left=SIZE, top=SIZE, right=-1, bottom=-1;
    for(let i=0; i<outside.length; i++) {
      if (outside[i]) continue;
      const p=i*4;
      base.data[p]=255; base.data[p+1]=245; base.data[p+2]=218; base.data[p+3]=255;
      const x=i%SIZE, y=Math.floor(i/SIZE);
      left=Math.min(left,x); top=Math.min(top,y); right=Math.max(right,x); bottom=Math.max(bottom,y);
    }
    if (right < 0) return null;
    ctx.putImageData(base,0,0);
    const layer=buffer(), fg=layer.getContext('2d');
    fg.putImageData(source,0,0);
    ctx.drawImage(layer,0,0);
    const w=right-left+1,h=bottom-top+1,scale=(SIZE-26)/Math.max(w,h);
    const final=buffer(), dest=final.getContext('2d');
    dest.imageSmoothingQuality='high';
    const stamp=(x,y) => dest.drawImage(paper,left,top,w,h,(SIZE-w*scale)/2+x,(SIZE-h*scale)/2+y,w*scale,h*scale);
    for(let n=0;n<32;n++) stamp(Math.cos(n*Math.PI/16)*6,Math.sin(n*Math.PI/16)*6);
    dest.globalCompositeOperation='source-in';
    dest.fillStyle='#fff7e1';
    dest.fillRect(0,0,SIZE,SIZE);
    dest.globalCompositeOperation='source-over';
    stamp(0,0);
    return final;
  }
  function encode(canvas) {
    for (const width of [320,256,208,160]) {
      const out=buffer(width);
      out.getContext('2d').drawImage(canvas,0,0,width,width);
      const png=out.toDataURL('image/png');
      if (png.length < 174700) return png;
    }
    throw new Error('PNG encoding failed');
  }
  const cleanName = input => Array.from(input.normalize('NFC')
    .replace(/[<>\p{C}]/gu,'').trim().replace(/\s+/g,' ')).slice(0,12).join('').trim();

  function createEditor() {
    const d = document.createElement('dialog');
    d.className='pe-dialog';
    d.lang='ko';
    d.setAttribute('aria-labelledby','pe-title');
    d.innerHTML=`
      <div class="pe-head">
        <span class="pe-stamp">${icon('pencil')}</span>
        <div><h2 id="pe-title">내 캐릭터 그리기</h2>
        <p>빈 종이에 직접 그리거나 마음에 드는 친구를 골라 꾸며 보세요.</p></div>
        <button type="button" class="pe-close" aria-label="닫기" title="닫기">${icon('close')}</button>
      </div>
      <div class="pe-grid">
        <section class="pe-work" aria-label="그림 도구">
          <div class="pe-tools">
            ${[['pencil','펜'],['bucket','채우기'],['rubber','지우개']].map(([key,title])=>
              `<button type="button" data-tool="${key}" title="${title}">${icon(key)}${title}</button>`).join('')}
            <span class="pe-spacer"></span>
            <button type="button" class="pe-undo" title="되돌리기" aria-label="되돌리기">${icon('undo')}</button>
            <button type="button" class="pe-redo" title="다시 실행" aria-label="다시 실행">${icon('redo')}</button>
          </div>
          <div class="pe-sheet">
            <canvas width="320" height="320" aria-label="캐릭터 그리기 영역"></canvas>
            <span class="pe-hint">여기에 그려 보세요</span>
          </div>
          <div class="pe-colors" role="group" aria-label="잉크 색상">
            ${palette.map(([hex,label])=>`<button type="button" title="${label}" aria-label="${label}" data-color="${hex}" style="--pe-chip:${hex}"></button>`).join('')}
            <label class="pe-custom" title="직접 고른 색"><input type="color" value="#28283a" aria-label="직접 고른 색"></label>
          </div>
          <div class="pe-nib">
            <label for="pe-size">굵기</label><input id="pe-size" type="range" value="7" min="2" max="36">
            <output for="pe-size">7</output>
            <button type="button" class="pe-clear">${icon('clear')}빈 종이</button>
          </div>
        </section>
        <section class="pe-side" aria-label="내 캐릭터 설정">
          <div class="pe-stage">
            <span class="pe-kicker">미리보기</span>
            <canvas width="320" height="320" aria-label="완성될 캐릭터"></canvas>
            <span class="pe-sign"></span>
          </div>
          <div class="pe-options">
            <h3>친구 고르기</h3>
            <div class="pe-friends">
              ${Object.entries(presets).map(([id,label])=>`<button type="button" data-id="${id}" aria-label="${label}" title="${label}"><img alt="" draggable="false" src="avatars/${id}.png"></button>`).join('')}
            </div>
          </div>
          <label class="pe-name"><span>친구에게 보일 별명 <small>0 / 12</small></span>
            <input type="text" maxlength="32" placeholder="카페에서 쓸 이름" autocomplete="off" autocapitalize="off" spellcheck="false">
          </label>
        </section>
      </div>
      <div class="pe-footer">
        <p role="status" aria-live="polite"></p>
        <button type="button" class="pe-save"><span></span>${icon('go')}</button>
      </div>`;
    document.body.appendChild(d);
    const $=s=>d.querySelector(s), all=s=>[...d.querySelectorAll(s)];
    const sheet=$('.pe-sheet canvas'), ctx=sheet.getContext('2d',{willReadFrequently:true});
    const preview=$('.pe-stage canvas').getContext('2d'), nick=$('.pe-name input');
    const size=$('#pe-size'), save=$('.pe-save'), undo=$('.pe-undo'), redo=$('.pe-redo');
    const swatches=all('[data-color]'), friends=all('[data-id]'), tools=all('[data-tool]');
    let pen, color, active, pointer, last, history, index, loading, version=0, onSave, output;
    function note(message='',warning=false) {
      const line=$('.pe-footer p');
      line.textContent=message;
      line.classList.toggle('pe-warning',warning);
    }
    function updateName() {
      const name=cleanName(nick.value);
      $('.pe-sign').textContent=name || '내 캐릭터';
      $('.pe-name small').textContent=Array.from(name).length+' / 12';
    }
    nick.oninput = e => {
      if (!e.isComposing && Array.from(nick.value.normalize('NFC')).length>12) nick.value=cleanName(nick.value);
      updateName();
    };
    function render() {
      const state=history[index];
      active=state.id;
      const preset=Object.hasOwn(presets,active);
      friends.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===active)));
      undo.disabled=index<=0;
      redo.disabled=index>=history.length-1;
      preview.clearRect(0,0,SIZE,SIZE);
      output=active ? sheet : sticker(state.image);
      if (output) preview.drawImage(output,0,0);
      $('.pe-hint').hidden=Boolean(output);
      save.disabled=loading;
      if (!output) note('그림을 그리거나 친구를 골라 주세요.');
      else if (preset) note('빈 종이를 누르면 처음부터 그릴 수 있어요.');
      else note('선으로 둘러싼 곳에는 종이색이 채워져요.');
    }
    function remember(id=null) {
      history.splice(index+1);
      history.push({image:ctx.getImageData(0,0,SIZE,SIZE),id});
      if(history.length>24) history.shift();
      index=history.length-1;
      render();
    }
    function restore(i) {
      if (pointer!==null || !history[i]) return;
      version++; loading=false; index=i;
      ctx.putImageData(history[index].image,0,0);
      render();
    }
    function tool(next) {
      pen=next;
      tools.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool===pen)));
      sheet.style.cursor=pen==='bucket'?'cell':'crosshair';
    }
    function ink(hex) {
      color=hex;
      swatches.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===color)));
      $('.pe-custom').classList.toggle('pe-picked',!palette.some(([c])=>c===color));
      $('.pe-custom').style.setProperty('--pe-chip',color);
      if (pen==='rubber') tool('pencil');
    }
    function blank() {
      if(pointer!==null) return;
      version++; loading=false;
      ctx.clearRect(0,0,SIZE,SIZE);
      tool('pencil'); remember();
    }
    async function load(id) {
      if(pointer!==null) return;
      const preset=Object.hasOwn(presets,id);
      if(!preset && !(typeof id==='string' && id.startsWith('data:image/png;base64,') && id.length<175000)) return blank();
      const stamp=++version;
      const img=new Image();
      loading=true; save.disabled=true;
      try {
        img.src=preset ? 'avatars/'+id+'.png' : id;
        await img.decode();
        if(stamp!==version) return;
        const k=(preset ? SIZE-24 : SIZE)/Math.max(img.naturalWidth,img.naturalHeight);
        const w=img.naturalWidth*k,h=img.naturalHeight*k;
        ctx.clearRect(0,0,SIZE,SIZE);
        ctx.drawImage(img,(SIZE-w)/2,(SIZE-h)/2,w,h);
        loading=false; tool('pencil'); remember(id);
      } catch {
        if(stamp!==version) return;
        loading=false;
        if (history[index]) restore(index); else blank();
        note('그림을 불러오지 못했어요. 다른 친구를 골라 주세요.',true);
      }
    }
    tools.forEach(b=>b.onclick=()=>tool(b.dataset.tool));
    friends.forEach(b=>b.onclick=()=>load(b.dataset.id));
    swatches.forEach(b=>b.onclick=()=>ink(b.dataset.color));
    $('.pe-custom input').oninput=e=>ink(e.target.value);
    size.oninput=()=>{$('.pe-nib output').value=size.value;};
    $('.pe-clear').onclick=blank;
    undo.onclick=()=>restore(index-1);
    redo.onclick=()=>restore(index+1);
    function point(e) {
      const r=sheet.getBoundingClientRect();
      const scale=(v,side)=>Math.min(SIZE-.01,Math.max(0,SIZE*v/side));
      return [scale(e.clientX-r.left,r.width),scale(e.clientY-r.top,r.height)];
    }
    function trace(e) {
      if(e.pointerId!==pointer) return;
      const p=point(e);
      ctx.beginPath();
      ctx.moveTo(...last); ctx.lineTo(...p); ctx.stroke();
      last=p;
    }
    sheet.onpointerdown=e=>{
      if(loading || pointer!==null || e.button!==0) return;
      e.preventDefault();
      const p=point(e);
      if (pen==='bucket') {
        const image=ctx.getImageData(0,0,SIZE,SIZE);
        if(paintArea(image,...p,color)) {ctx.putImageData(image,0,0);remember();}
        else note('색이 새지 않도록 테두리를 먼저 닫아 주세요.',true);
        return;
      }
      pointer=e.pointerId; sheet.setPointerCapture(pointer);
      $('.pe-hint').hidden=true;
      ctx.save();
      ctx.globalCompositeOperation=pen==='rubber'?'destination-out':'source-over';
      ctx.strokeStyle=ctx.fillStyle=color;
      ctx.lineJoin=ctx.lineCap='round'; ctx.lineWidth=Number(size.value);
      ctx.beginPath(); ctx.arc(...p,ctx.lineWidth/2,0,2*Math.PI); ctx.fill();
      last=p;
    };
    sheet.onpointermove=trace;
    function finish(e) {
      if(e.pointerId!==pointer) return;
      if(e.type==='pointerup') trace(e);
      ctx.restore(); pointer=null; remember();
    }
    sheet.onpointerup=sheet.onpointercancel=sheet.onlostpointercapture=finish;
    d.onkeydown=e=>{
      if(e.target===nick) {
        if(e.key==='Enter' && !e.isComposing) {e.preventDefault();save.click();}
        return;
      }
      if((e.ctrlKey||e.metaKey) && ['z','y'].includes(e.key.toLowerCase())) {
        e.preventDefault();
        if(e.shiftKey||e.key.toLowerCase()==='y') redo.click(); else undo.click();
      }
    };
    save.onclick=()=>{
      if (loading || pointer!==null) return;
      const name=cleanName(nick.value);
      if (!name) {note('카페에서 불릴 별명을 적어 주세요.',true);nick.focus();return;}
      if (!output) {note('그림을 그리거나 친구를 골라 주세요.',true);return;}
      let avatar;
      try {avatar=active || encode(output);}
      catch {note('그림을 저장할 수 없어요. 다시 시도해 주세요.',true);return;}
      const submit=onSave;
      d.close();
      submit?.({name,avatar});
    };
    $('.pe-close').onclick=()=>d.close();
    d.onclose=()=>{
      if(d.open) return;
      version++; onSave=null; history=[]; output=null;
      if(pointer!==null) {ctx.restore();pointer=null;}
    };
    return {
      open({name='',avatar,first=false,onSave:callback}={}) {
        if(d.open) return;
        onSave=callback;
        history=[]; index=-1; pointer=null; active=null; loading=false; output=null;
        nick.value=cleanName(String(name)); updateName();
        size.value=7; size.oninput(); tool('pencil'); ink(palette[0][0]);
        $('.pe-save span').textContent=first?'입장하기':'저장하기';
        ctx.clearRect(0,0,SIZE,SIZE); preview.clearRect(0,0,SIZE,SIZE);
        load(avatar||'cat');
        d.showModal(); d.scrollTop=0;
      },
      close(){ d.close(); }
    };
  }
  let editor;
  window.paperEditor={
    open(options) { (editor ||= createEditor()).open(options); },
    close() { editor?.close(); }
  };
})();
