import {noteWall} from './note-wall.js?v=20';
import {qaLibrary} from './qa-library.js';
import {conversations} from './conversations.js?v=20';
import {node,btn,body,openPage,page,toast,row,textField} from './ui.js';

const tracks=[
 ['lantern','First Page by Lantern Light','등불 아래 첫 페이지','Electric piano and soft rain','나지막한 전자 피아노와 빗소리'],
 ['garden','A Moonlit Walk','달빛 정원의 산책','Acoustic guitar in the garden','산책하듯 가볍게 흐르는 기타'],
 ['observatory','A Night the Stars Remember','별이 기억하는 밤','Distant echoes of the piano','별빛을 닮은 건반과 긴 잔향'],
 ['tide','Waves at Dawn','새벽의 물결','A gentle bossa nova','파도처럼 느긋한 보사노바']
];
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const status=(el,en,ko)=>{el.textContent=en;el.dataset.ko=ko};
export function commons({state,me,send}){
 const archive=qaLibrary({state,me,send,ask:()=>talks.ask()});
 const talks=conversations({state,me,send,board:()=>wall.open(),library:()=>archive.open()});
 const {chat,ask,direct,questions}=talks;
 const wall=noteWall({state,me,send,chat,ask});
 let view=null;
 let audio,index,single=false,autostart=true,tutorialPlaying=false,resumeTrack=false;
 // Native video controls send pointer and key events too. Keep the radio
 // suspended through those events and respect an earlier manual pause.
 document.addEventListener('tutorial-playback',event=>{
  if(tutorialPlaying===event.detail)return;
  tutorialPlaying=event.detail;
  if(tutorialPlaying){
   resumeTrack=!!audio&&!audio.paused;
   if(resumeTrack)audio.pause();
  }else{
   if(resumeTrack&&me())autoplay();
   resumeTrack=false;
  }
 });
 function autoplay(){
  if(tutorialPlaying||!autostart||typeof Audio==='undefined'||audio&&!audio.paused)return;
  const a=player();
  // Restored sessions may require the first trusted tap or keypress.
  a.play().catch(()=>{});
 }
 for(const type of ['pointerdown','keydown'])document.addEventListener(type,()=>{
  // Do not start playback just before a Play click, which would toggle it off.
  if(me()&&!page('music')&&autostart&&(!audio||audio.paused))autoplay();
 },true);
 function refresh(type){
  talks.refresh(type);wall.refresh(type);
  if(['questions','welcome','error'].includes(type))archive.refresh(type);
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
  tutorialPlaying=resumeTrack=false;
  const a=audio;audio=null;view=null;single=false;autostart=true;index=undefined;
  if(a){a.pause();a.removeAttribute('src');a.load()}
  talks.reset();wall.reset();archive.reset();
 }
 return {chat,ask,direct,questions,board:wall.open,library:archive.open,archive:archive.receive,music,refresh,reset,autoplay};
}
