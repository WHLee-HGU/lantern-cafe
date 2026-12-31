// A private listening session. No playlist or audio is requested at page load.
(() => {
  'use strict';
  const icons = {
    notes:'M9 17.5V5l12-2v12.5M9 8l12-2M9 17.5a3.5 2.5 0 1 1-7 0 3.5 2.5 0 1 1 7 0ZM21 15.5a3.5 2.5 0 1 1-7 0 3.5 2.5 0 1 1 7 0Z',
    play:'M7 4 20 12 7 20Z', pause:'M8 5v14M16 5v14',
    previous:'M5 5v14M19 5 8 12l11 7Z', next:'M19 5v14M5 5l11 7-11 7Z',
    repeat:'M20 10V9a4 4 0 0 0-4-4H4m3-3L4 5l3 3m-3 6v1a4 4 0 0 0 4 4h12m-3 3 3-3-3-3',
    speaker:'M3 9h4l5-5v16l-5-5H3ZM16 9q3 3 0 6M19 6q6 6 0 12',
    quiet:'M3 9h4l5-5v16l-5-5H3Zm13 1 5 5m0-5-5 5',
    download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
    moon:'M20.7 14.1A9.3 9.3 0 0 1 9.9 3.3 9 9 0 1 0 20.7 14.1Z',
    close:'M6 6l12 12M18 6 6 18'
  };
  function el(tag,cls='',text=''){
    const node=document.createElement(tag);
    node.className=cls;
    if(text)node.textContent=text;
    return node;
  }
  function icon(key){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const path=document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',icons[key]);
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('class','ic');
    svg.setAttribute('aria-hidden','true');
    svg.append(path);
    return svg;
  }
  function describe(node,label){
    node.title=label;
    node.setAttribute('aria-label',label);
  }
  function button(key,label,cls=''){
    const btn=el('button',cls);
    btn.type='button';
    if(key)btn.append(icon(key));
    describe(btn,label);
    return btn;
  }
  function slider(label,max,value){
    const input=el('input');
    input.type='range';input.min='0';input.max=String(max);input.value=String(value);
    input.setAttribute('aria-label',label);
    return input;
  }
  const two=n=>String(n).padStart(2,'0');
  const time=s=>two(Math.floor(s/60))+':'+two(Math.floor(s%60));
  const sound=document.getElementById('sound');
  if(!sound || document.getElementById('cafeRadioButton'))return;
  const open=button('notes','공부 음악');
  open.id='cafeRadioButton';
  open.setAttribute('aria-haspopup','dialog');
  open.setAttribute('aria-controls','cafeRadio');
  open.setAttribute('aria-expanded','false');
  sound.after(open);
  const dialog=el('dialog');
  dialog.id='cafeRadio';
  dialog.setAttribute('aria-labelledby','cafeRadioTitle');
  const heading=el('header'), title=el('h2','','공부 음악'), close=button('close','음악 창 닫기','radio-close');
  title.id='cafeRadioTitle';
  heading.append(title,close);
  const message=el('p','radio-message'), retry=button(null,'목록 다시 불러오기','radio-retry');
  message.setAttribute('role','status');
  retry.textContent='다시 시도';retry.hidden=true;
  const panel=el('div','radio-panel');
  panel.hidden=true;
  dialog.append(heading,message,retry,panel);
  document.body.append(dialog);

  const hero=el('section','radio-hero'), vinyl=el('div','radio-disc');
  vinyl.setAttribute('aria-hidden','true');
  vinyl.append(el('i'));
  const info=el('div','radio-info'), current=el('small'), song=el('h3'), subtitle=el('p');
  info.setAttribute('aria-live','polite');info.setAttribute('aria-atomic','true');
  info.append(current,song,subtitle);hero.append(vinyl,info);
  const trackbar=el('div','radio-trackbar'), elapsed=el('time'), total=el('time');
  const seek=slider('재생 위치',1,0);
  trackbar.append(elapsed,seek,total);
  const controls=el('div','radio-controls');
  const prev=button('previous','이전 곡'), play=button('play','재생','radio-play'), next=button('next','다음 곡');
  const repeat=button('repeat','전체 반복 중. 한 곡 반복으로 변경','radio-repeat');
  const repeatText=el('span','','전체 반복');
  repeat.append(repeatText);
  const transport=el('div','radio-transport');
  transport.append(prev,play,next);
  controls.append(transport,repeat);
  const options=el('div','radio-options'), mute=button('speaker','음악 음소거');
  const volume=slider('음악 음량',100,32);
  const clock=el('label','radio-timer'), timer=el('select');
  timer.setAttribute('aria-label','음악 자동 정지');
  for(const [value,text] of [['off','타이머 끔'],['end','곡이 끝나면'],['15','15분 후'],['25','25분 후'],['45','45분 후'],['60','60분 후'],['90','90분 후']]){
    const option=el('option','',text);option.value=value;timer.append(option);
  }
  clock.append(icon('moon'),timer);options.append(mute,volume,clock);
  const countdown=el('small','radio-countdown');
  const list=el('ol','radio-list');
  list.setAttribute('aria-label','곡 목록');
  const audio=el('audio');
  audio.preload='none';
  audio.volume=.32;
  panel.append(hero,trackbar,controls,options,countdown,list,audio);

  let tracks=[], buttons=[], index=0, loaded=-1, pending=null, request=0;
  let loading=false, one=false, deadline=0, timerId=0;
  const duration=()=>loaded===index&&Number.isFinite(audio.duration)&&audio.duration>0?
    audio.duration:tracks[index].duration;
  const active=()=>loaded===index&&!audio.paused&&!audio.ended;
  function progress(){
    if(!tracks.length)return;
    const length=duration(), t=Math.max(0,Math.min(length,pending??(loaded===index?audio.currentTime:0)));
    elapsed.textContent=time(t);total.textContent=time(length);
    seek.max=String(Math.ceil(length));seek.value=String(Math.floor(t));
    seek.setAttribute('aria-valuetext',time(t)+' / '+time(length));
  }
  function status(){
    const playing=active();
    if(playing!==dialog.classList.contains('radio-playing')){
      dialog.classList.toggle('radio-playing',playing);
      open.classList.toggle('radio-playing',playing);
      play.replaceChildren(icon(playing?'pause':'play'));
      describe(play,playing?'일시 정지':'재생');
    }
    describe(open,playing?'공부 음악 · '+tracks[index].title+' 재생 중':'공부 음악');
  }
  function select(i){
    if(i!==index){
      request++;
      audio.pause();
      index=i;pending=null;
      // Discard the old source so a late media event cannot advance this track.
      if(loaded>=0){loaded=-1;audio.removeAttribute('src');audio.load()}
    }
    const track=tracks[i];
    current.textContent='LO-FI   ·   '+two(index+1)+' / '+two(tracks.length);
    song.textContent=track.title;
    subtitle.textContent=track.subtitle;
    buttons.forEach((btn,j)=>{
      if(j===i)btn.setAttribute('aria-current','true');
      else btn.removeAttribute('aria-current');
    });
    message.textContent='';status();progress();
  }
  function failure(){
    message.textContent='재생하지 못했어요. 재생 버튼을 다시 누르거나 MP3를 내려받아 보세요.';
    status();
  }
  async function start(){
    const attempt=++request;
    message.textContent='';
    if(loaded!==index||audio.error){
      loaded=index;audio.src=tracks[index].url;
    }else if(audio.ended)audio.currentTime=0;
    try{
      await audio.play();
      if(attempt===request)status();
    }catch(err){
      if(attempt===request&&err.name!=='AbortError')failure();
    }
  }
  function pause(){
    request++;audio.pause();status();
  }
  function skip(direction){
    const playing=active();
    select((index+direction+tracks.length)%tracks.length);
    if(playing)start();
  }
  function volumeState(){
    const quiet=audio.muted||Number(volume.value)===0;
    mute.replaceChildren(icon(quiet?'quiet':'speaker'));
    describe(mute,quiet?'음악 소리 켜기':'음악 음소거');
    volume.setAttribute('aria-valuetext',volume.value+'%');
    volume.title=volume.value+'%';
  }
  function stopTimer(){
    clearInterval(timerId);timerId=0;timer.value='off';deadline=0;countdown.textContent='';
  }
  function checkTime(){
    if(!deadline)return false;
    const left=Math.ceil((deadline-Date.now())/1000);
    if(left>0){countdown.textContent=time(left)+' 후 자동 정지';return false}
    stopTimer();pause();message.textContent='예약한 시간이 되어 음악을 멈췄어요.';
    return true;
  }
  timer.onchange=()=>{
    const value=timer.value;
    stopTimer();timer.value=value;
    if(value==='end')countdown.textContent='현재 곡이 끝나면 음악을 멈춰요.';
    else if(value!=='off'){
      deadline=Date.now()+Number(value)*60000;checkTime();timerId=setInterval(checkTime,1000);
    }
  };
  play.onclick=()=>active()?pause():start();
  prev.onclick=()=>skip(-1);next.onclick=()=>skip(1);
  repeat.onclick=()=>{
    one=!one;
    repeatText.textContent=one?'한 곡 반복':'전체 반복';
    describe(repeat,one?'한 곡 반복 중. 전체 반복으로 변경':'전체 반복 중. 한 곡 반복으로 변경');
  };
  seek.oninput=()=>{
    pending=Math.min(Number(seek.value),duration());
    if(loaded===index&&audio.readyState>=1){audio.currentTime=pending;pending=null}
    progress();
  };
  volume.oninput=()=>{
    const v=Number(volume.value)/100;
    audio.volume=v;audio.muted=v===0;
    if(Math.abs(audio.volume-v)>.01&&v>0)message.textContent='이 기기에서는 본체의 음량 버튼을 사용해 주세요.';
    volumeState();
  };
  mute.onclick=()=>{
    if(!Number(volume.value)){volume.value='32';volume.oninput();return}
    audio.muted=!audio.muted;volumeState();
  };
  audio.onloadedmetadata=()=>{
    if(loaded!==index)return;
    if(pending!==null){audio.currentTime=Math.min(pending,duration());pending=null}
    progress();
  };
  audio.ontimeupdate=()=>{checkTime();if(dialog.open)progress()};
  audio.ondurationchange=progress;
  audio.onplay=audio.onpause=audio.onplaying=status;
  audio.onerror=()=>{if(loaded===index)failure()};
  audio.onended=()=>{
    if(loaded!==index||!audio.ended||checkTime())return;
    if(timer.value==='end'){
      stopTimer();audio.currentTime=0;status();progress();
      message.textContent='곡이 끝나 음악을 멈췄어요.';return;
    }
    if(!one)select((index+1)%tracks.length);
    start();
  };

  function buildList(){
    list.replaceChildren();
    buttons=tracks.map((track,i)=>{
      const row=el('li'), pick=button(null,track.title+' 재생','radio-pick');
      const number=el('span','radio-number',two(i+1));
      number.setAttribute('aria-hidden','true');
      pick.append(number,el('span','radio-name',track.title),el('time','',time(track.duration)));
      pick.onclick=()=>{select(i);start()};
      const save=el('a','radio-download');
      save.href=track.url;save.download=track.file;
      describe(save,track.title+' MP3 내려받기');
      save.append(icon('download'));
      row.append(pick,save);list.append(row);return pick;
    });
    select(0);volumeState();panel.hidden=false;
  }
  async function load(){
    if(loading||tracks.length)return;
    loading=true;retry.hidden=true;message.textContent='곡 목록을 불러오고 있어요.';
    try{
      const response=await fetch('music/playlist.json',{credentials:'omit',cache:'no-cache'});
      if(!response.ok)throw Error();
      const data=await response.json();
      if(!Array.isArray(data)||!data.length)throw Error();
      tracks=data.map(({title,subtitle,file,duration})=>{
        if(typeof title!=='string'||!title.trim()||typeof file!=='string'||
           !/^[^\\/?#\u0000-\u001f]+\.mp3$/i.test(file)||!Number.isFinite(duration)||duration<=0)throw Error();
        return {title,subtitle:typeof subtitle==='string'?subtitle:'',duration,file,url:'music/'+encodeURIComponent(file)};
      });
      buildList();
    }catch{
      tracks=[];message.textContent='곡 목록을 불러오지 못했어요.';retry.hidden=false;
    }finally{loading=false}
  }
  open.onclick=()=>{
    dialog.showModal();open.setAttribute('aria-expanded','true');
    if(tracks.length){checkTime();progress();status();play.focus()}
    else load();
  };
  close.onclick=()=>dialog.close();
  retry.onclick=load;
  dialog.onclose=()=>{open.setAttribute('aria-expanded','false');open.focus({preventScroll:true})};
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
  });
})();
