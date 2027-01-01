import {conversations} from './conversations.js';
import {node,btn,tools,body,openPage,page,toast,row,desc,textField} from './ui.js';

const tracks=[
 ['lantern','First Page by Lantern Light','등불 아래 첫 페이지','Electric piano and soft rain','나지막한 전자 피아노와 빗소리'],
 ['garden','A Moonlit Walk','달빛 정원의 산책','Acoustic guitar in the garden','산책하듯 가볍게 흐르는 기타'],
 ['observatory','A Night the Stars Remember','별이 기억하는 밤','Distant echoes of the piano','별빛을 닮은 건반과 긴 잔향'],
 ['tide','Waves at Dawn','새벽의 물결','A gentle bossa nova','파도처럼 느긋한 보사노바']
];
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const status=(el,en,ko)=>{el.textContent=en;el.dataset.ko=ko};
const plain=s=>s.trim().normalize('NFC').replace(/\s+/gu,' ').replace(/\p{C}/gu,'').replaceAll('<','＜').replaceAll('>','＞').trim();
const limit=360;

function paper(){
 const pad=node('canvas');
 pad.width=600;pad.height=320;
 pad.style.display='block';pad.style.height='auto';
 return pad;
}
function draw(pad,pts){
 const c=pad.getContext('2d');
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,300,160);
 c.fillStyle=c.strokeStyle='#254f49';c.lineWidth=2;c.lineCap=c.lineJoin='round';
 let down=false;c.beginPath();
 for(const [x,y] of pts){
  if(x<0){down=false;continue}
  if(down)c.lineTo(x,y);
  else{c.moveTo(x,y);c.lineTo(x+.01,y);down=true}
 }
 c.stroke();
}
// Preserve stroke boundaries and corners while making room for another pen.
function compact(points){
 const out=[];
 for(let i=0;i<points.length;i++){
  const p=points[i],a=points[i-1],b=points[i+1];
  if(i%2===0&&p[0]>=0&&a?.[0]>=0&&b?.[0]>=0){
   const area=Math.abs((p[1]-a[1])*(b[0]-a[0])-(p[0]-a[0])*(b[1]-a[1]));
   if(area<=Math.hypot(b[0]-a[0],b[1]-a[1]))continue;
  }
  out.push(p);
 }
 return out;
}

export function commons({state,me,send}){
 const talks=conversations({state,me,send,board});
 const {chat,ask,direct,questions}=talks;
 let memo='',sketch=[],view=null,pendingNote;
 let audio,index,single=false,autostart=true;
 function autoplay(){
  if(!autostart||typeof Audio==='undefined'||audio&&!audio.paused)return;
  const a=player();
  // Restored sessions may require the first trusted tap or keypress.
  a.play().catch(()=>{});
 }
 for(const type of ['pointerdown','keydown'])document.addEventListener(type,()=>{
  // Do not start playback just before a Play click, which would toggle it off.
  if(me()&&!page('music')&&autostart&&(!audio||audio.paused))autoplay();
 },true);
 function board(){
  openPage('board','Notice board','포스트잇 게시판');
  tools.append(btn('Chat','친구와 대화',chat),btn('Questions','공개 질문을 보고 개별 답변 남기기',()=>ask()));
  const header=node('div','bar'),editor=node('form','card line'),list=node('div','grid line');
  const toggle=btn('New note','쪽지 쓰기',()=>showForm(editor.hidden),'solid');
  const input=node('textarea'),counter=node('small'),post=node('button','solid','Pin note','쪽지 붙이기');
  const details=node('details'),pad=paper(),pencil=node('div','bar'),footer=node('div','bar');
  const undo=btn('Undo stroke','마지막 획 지우기',()=>{
   const i=sketch.findLastIndex(p=>p[0]===-1);
   sketch=i<0?[]:sketch.slice(0,i);
   repaint();
  });
  const clear=btn('Clear drawing','그림 지우기',()=>{sketch=[];repaint()});
  const ink=node('small','grow');
  const info=state.preview?node('small','grow','Practice board · Only you see these notes.','체험 게시판 · 나만 볼 수 있습니다.'):node('small','grow','Everyone in class can read the latest 30 notes for up to 7 days.','두 분반이 최신 쪽지 30개를 최대 7일간 함께 봅니다.');
  header.append(info,toggle);
  input.value=memo;input.maxLength=160;input.rows=2;input.style.fontSize='16px';
  input.placeholder='Study plans, a question or a hint…';
  input.oninput=()=>{memo=input.value;updateForm()};
  pad.className='pad';pad.style.width='min(100%, 540px)';
  pad.setAttribute('aria-label','Draw a diagram with your mouse or finger');
  pencil.append(ink,undo,clear);
  details.append(node('summary','','Add a sketch','손그림 추가'),pad,pencil);
  counter.className='grow';
  footer.append(counter,post);
  editor.append(textField(state.preview?'Practice note':'Public note · No personal details',state.preview?'연습용 쪽지':'모두에게 보이는 쪽지입니다. 개인정보는 쓰지 마세요.',input),details,footer);
  body.append(header,editor,list);
  function showForm(open){
   editor.hidden=!open;
   status(toggle,open?'Hide draft':'New note',open?'작성 중인 쪽지 접기':'쪽지 쓰기');
   toggle.setAttribute('aria-expanded',String(open));
   if(open)body.scrollTop=0;
  }
  function updateForm(){
   counter.textContent=input.value.length+' / 160';
   post.disabled=!!pendingNote||(!plain(input.value)&&!sketch.length);
  }
  function repaint(){
   draw(pad,sketch);
   undo.disabled=clear.disabled=!sketch.length;
   status(ink,sketch.length+' / '+limit+' points','그림 좌표 '+sketch.length+' / '+limit+'개');
   updateForm();
  }
  let pointer=null;
  function trace(e,first=false){
   const box=pad.getBoundingClientRect();
   const x=Math.max(0,Math.min(300,Math.round((e.clientX-box.left)*300/box.width)));
   const y=Math.max(0,Math.min(160,Math.round((e.clientY-box.top)*160/box.height)));
   const last=sketch.at(-1);
   if(!first&&last&&Math.hypot(x-last[0],y-last[1])<2)return;
   const count=first&&sketch.length?2:1;
   if(sketch.length+count>limit)sketch=compact(sketch);
   if(sketch.length+count>limit){
    pointer=null;toast('Drawing full. Undo a stroke to keep drawing.','그림이 가득 찼어요. 마지막 획을 지우고 이어 그리세요.');return;
   }
   if(count===2)sketch.push([-1,-1]);
   sketch.push([x,y]);repaint();
  }
  pad.onpointerdown=e=>{
   if(pointer!==null||e.button!==0)return;
   pointer=e.pointerId;pad.setPointerCapture(pointer);trace(e,true);
  };
  pad.onpointermove=e=>{if(pointer===e.pointerId)trace(e)};
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(pointer===e.pointerId)pointer=null};
  function copy(points){
   if(sketch.length){
    toast('Clear your current drawing before copying another.','다른 그림을 복사하려면 먼저 작성 중인 그림을 지워 주세요.');
   }else sketch=compact(points);
   details.open=true;showForm(true);repaint();
  }
  function notes(){
   const cards=[];
   for(const item of [...state.notes].reverse()){
    const card=node('article','memo'),controls=node('div','bar');
    const when=new Date(item.at).toLocaleString('en',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
    card.append(node('strong','',item.nick),node('small','', ' · '+when));
    if(item.text)card.append(node('p','',item.text));
    if(item.sketch?.length){
     const preview=paper();draw(preview,item.sketch);preview.setAttribute('aria-label','Sketch by '+item.nick);
     card.append(preview);
     controls.append(btn('Continue sketch','원본은 남겨 두고 그림을 복사해 새 쪽지에 이어 그리기',()=>copy(item.sketch)));
    }
    if(me().id===item.author||me().role!=='student'){
     const remove=btn('Remove','쪽지 삭제',()=>{
      const confirm=btn('Delete note','모두의 게시판에서 삭제',()=>send({type:'remove',id:item.id}),'solid');
      const cancel=btn('Cancel','취소',()=>{confirm.replaceWith(remove);cancel.remove()});
      remove.replaceWith(confirm,cancel);
     });
     controls.append(remove);
    }
    if(controls.childElementCount)card.append(controls);
    cards.push(card);
   }
   if(!cards.length)cards.push(desc('The board is empty. Pin the first note.','게시판이 비어 있습니다. 첫 쪽지를 남겨 보세요.'));
   list.replaceChildren(...cards);
  }
  editor.onsubmit=e=>{
   e.preventDefault();if(post.disabled)return;
   const text=plain(input.value);
   if(send({type:'note',text,sketch})){
    pendingNote={text,memo,sketch:JSON.stringify(sketch),prev:state.notes.at(-1)?.id};
    updateForm();unlock('board',pendingNote);
   }
  };
  view={kind:'board',notes,repaint,updateForm,clear(){
   input.value=memo;details.open=!!sketch.length;repaint();showForm(!!(memo||sketch.length));
  }};
  details.open=!!sketch.length;
  showForm(!state.notes.length||!!memo||!!sketch.length);repaint();notes();
 }

 // Keep a draft until the server echoes it. Do not wipe any text entered in
 // the meantime, or a drawing modified while a post is in flight.
 function unlock(kind,request){
  setTimeout(()=>{
   if(kind==='board'&&pendingNote===request){
    pendingNote=null;if(page('board'))view?.updateForm();
   }
  },4000);
 }
 function refresh(type){
  talks.refresh(type);
  if(type==='notes'){
   const last=state.notes.at(-1);
   if(pendingNote&&last?.author===me()?.id&&last.id!==pendingNote.prev&&
      last.text===pendingNote.text&&JSON.stringify(last.sketch)===pendingNote.sketch){
    if(memo===pendingNote.memo&&JSON.stringify(sketch)===pendingNote.sketch){
     memo='';sketch=[];
     if(page('board'))view.clear();
    }
    pendingNote=null;
    if(page('board'))view.updateForm();
   }
   if(page('board'))view.notes();
  }
 }

 function player(){
  if(audio)return audio;
  // Choose once per session, including sessions waiting for the first tap.
  // Reconnecting or reopening Music reuses this same player and position.
  index=Math.floor(Math.random()*tracks.length);
  const a=new Audio();audio=a;a.preload='none';a.volume=.23;a.loop=false;
  a.src='../music/'+tracks[index][0]+'.mp3';
  const update=()=>{if(a===audio&&page('music'))view?.update()};
  a.onplay=a.onpause=a.onloadedmetadata=update;
  a.ontimeupdate=()=>{if(a===audio&&page('music'))view?.time()};
  a.onended=()=>{if(a===audio&&autostart&&!single)play((index+1)%tracks.length)};
  a.onerror=()=>{if(a===audio){update();toast('Unable to load this track.','이 곡을 불러올 수 없습니다.')}};
  return a;
 }
 function play(i){
  const a=player();
  if(i!==index||a.error){
   index=i;a.src='../music/'+tracks[i][0]+'.mp3';
  }else if(!a.paused){autostart=false;a.pause();return}
  autostart=true;
  a.play().catch(e=>{
   if(a===audio&&e.name!=='AbortError')toast('Open Music and press Play to retry.','음악에서 재생을 다시 눌러 주세요.');
  });
 }
 function music(){
  openPage('music','Study radio','공부 음악');
  const a=player(),now=node('section','callout'),title=node('h3'),order=node('small');
  const seek=node('input'),timer=node('small'),actions=node('div','bar');
  const playButton=btn('Play','재생',()=>play(index),'solid');
  const next=btn('Next','다음 곡',()=>play((index+1)%tracks.length));
  const repeat=btn('Repeat one','한 곡 반복',()=>{single=!single;a.loop=single;update()});
  seek.type='range';seek.id='music';seek.min='0';seek.max='720';seek.step='1';
  seek.setAttribute('aria-label','Playback position');
  seek.style.accentColor='var(--pine)';
  seek.oninput=()=>{a.currentTime=Number(seek.value);time()};
  const volume=node('input');volume.type='range';volume.min=0;volume.max=100;volume.value=Math.round(a.volume*100);
  volume.oninput=()=>{a.volume=Number(volume.value)/100};
  actions.append(playButton,next,repeat,timer,textField('Volume','음량',volume));
  const label=node('span','caps');now.append(label,title,order,seek,actions);
  body.append(now,node('small','','A random track starts each visit. The four songs then repeat in order, even when this panel is closed.',
   '접속할 때마다 첫 곡을 무작위로 고르고 이후 네 곡을 차례대로 반복합니다. 창을 닫아도 음악이 계속 재생됩니다.'));
  const buttons=tracks.map(([,en,ko,sub,subko],i)=>{
   const line=row(en,sub+' · 12 min',ko,subko);
   const button=btn('Play','재생',()=>play(i));line.append(button);body.append(line);return button;
  });
  function time(){
   const total=Number.isFinite(a.duration)?a.duration:720;
   seek.max=String(total);seek.value=String(a.currentTime);
   timer.textContent=clock(a.currentTime)+' / '+clock(total);
   seek.setAttribute('aria-valuetext',timer.textContent);
  }
  function update(){
   status(label,a.paused?'Paused':'Now playing',a.paused?'일시 정지':'재생 중');
   status(title,tracks[index][1],tracks[index][2]);
   status(playButton,a.paused?'Play':'Pause',a.paused?'재생':'일시 정지');
   const nextTrack=tracks[(index+1)%tracks.length];
   status(order,single?'Repeating this track':'Repeat all  ·  Up next  ·  '+nextTrack[1],
    single?'현재 곡을 반복합니다':'전체 반복 · 다음 곡 · '+nextTrack[2]);
   repeat.setAttribute('aria-pressed',String(single));
   buttons.forEach((b,i)=>{
    const playing=index===i&&!a.paused;
    status(b,playing?'Pause':'Play',playing?'일시 정지':'재생');
    b.setAttribute('aria-label',b.textContent+' '+tracks[i][1]);
    b.classList.toggle('solid',i===index);
   });
   time();
  }
  view={kind:'music',time,update};update();
 }
 function reset(){
  const a=audio;audio=null;view=null;single=false;autostart=true;index=undefined;
  if(a){a.pause();a.removeAttribute('src');a.load()}
  talks.reset();memo='';sketch=[];pendingNote=null;
 }
 return {chat,ask,direct,questions,board,music,refresh,reset,autoplay};
}
