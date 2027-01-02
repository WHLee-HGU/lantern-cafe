import {node,btn,tools,body,openPage,page,toast,close,row,desc,pic,textField} from './ui.js';
import {roles,titles,presets,portrait,drawCup} from './art.js?v=14';
import {drinks,level,levels,perks} from './economy.js?v=16';
export {level};

const names={cat:'고양이',bunny:'토끼',dino:'공룡',sprout:'새싹',rice:'주먹밥',puff:'솜뭉치',fox:'여우',otter:'수달',owl:'부엉이',bear:'곰'};
const themes=[['sage','Sage','세이지'],['rose','Rose','장미'],['sky','Sky','하늘'],['amber','Amber','호박빛']];
function today(){
 const now=new Date();
 return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
}
const readout=(el,en,ko)=>{el.textContent=en;el.dataset.ko=ko};
const prof=p=>p.role==='professor';
const levelText=p=>'Level '+level(p.xp)+(level(p.xp)===30?' · MAX':'');
export function studio({state,me,send,logout,here,enter,trigger}){
 let giftView,homeView;
 function profile(){
  const p=me();
  openPage('studio','My character','내 캐릭터와 계정');
  tools.append(btn(state.preview?'Exit preview':'Sign out',state.preview?'체험 종료 후 수업 로그인 화면으로':'로그아웃',logout));
  const head=row(p.nick,roles[p.role]+(p.section?' · '+p.section:'')+'  ·  '+levelText(p)+'  ·  '+p.xp+' XP',
   p.nick,titles[p.role]+' · '+level(p.xp)+'레벨');
  head.prepend(pic(portrait(p),roles[p.role]));
  head.append(btn('My study','내 서재로 이동',()=>enter('home')),btn('Rewards','보상과 음료',shop));
  const nick=node('input');nick.value=p.nick;nick.maxLength=16;nick.autocomplete='off';
  const shareline=node('small','class-progress-notice',
   'Both sections see student nicknames, XP and completed activities, even when offline. Your answers, self-ratings and notes stay private.',
   '두 분반에서 오프라인 학생을 포함한 닉네임, XP와 활동 완료 여부를 볼 수 있습니다. 답안, 자기평가 점수와 메모는 비공개입니다.');
  const form=node('section','artForm');
  form.append(textField('Nickname · no IDs or emails','닉네임에 학번과 이메일은 넣지 마세요.',nick),shareline);
  body.append(head);
  if(state.preview)body.append(desc('This preview stays on your device. Reloading resets your character and progress.','이 기기 안에서만 체험합니다. 새로고침하면 캐릭터와 진도가 초기화됩니다.'));
  const getAvatar=editor(p,form);
  tools.prepend(btn('Save changes','변경사항 저장',()=>{
   if(!nick.value.trim()||/@|\d{8}/.test(nick.value))return toast('Choose a nickname without an ID or email.','닉네임을 확인하세요.');
   const avatar=getAvatar();if(avatar===false)return;
   if(send({type:'profile',nick:nick.value.trim(),avatar}))close();
  },'solid'));
 }
 function editor(p,form){
  const box=node('div','artBench'),holder=node('section','artDrawing'),wrap=node('div','artChoices');
  const picture=node('canvas','pad');picture.width=picture.height=240;
  picture.setAttribute('aria-label','Draw a character with your mouse, pen or finger');
  const ctx=picture.getContext('2d',{willReadFrequently:true});
  let selected,ink='#423535',drawing=null,prev=[],version=0,loading=false;
  const thumbs=new Map();
  function snapshot(){prev.push([ctx.getImageData(0,0,240,240),selected]);if(prev.length>12)prev.shift()}
  function mark(key){
   selected=key;
   for(const [value,b] of thumbs)b.setAttribute('aria-pressed',String(value===key));
  }
  function display(src,preset,initial=false){
   loading=true;
   const v=++version;
   const image=new Image();
   const release=()=>{if(src.startsWith('blob:'))URL.revokeObjectURL(src)};
   image.onload=()=>{
    release();if(v!==version)return;
    loading=false;if(!initial)snapshot();
    ctx.clearRect(0,0,240,240);
    const ratio=234/Math.max(image.naturalWidth,image.naturalHeight);
    const w=image.naturalWidth*ratio,h=image.naturalHeight*ratio;
    ctx.drawImage(image,(240-w)/2,(240-h)/2,w,h);mark(preset);
   };
   image.onerror=()=>{
    release();if(v!==version)return;loading=false;
    toast('Could not open image.','사진을 열 수 없습니다.');
   };
   image.src=src;
  }
  for(const preset of presets){
   const src=portrait({role:'student',avatar:preset});
   const name=preset[0].toUpperCase()+preset.slice(1);
   const b=btn('',names[preset],()=>display(src,preset),'thumb');
   b.setAttribute('aria-label',name);b.title=name;b.append(pic(src,name));
   wrap.append(b);thumbs.set(preset,b);
  }
  if(p.role!=='student'){
   const src=portrait({role:p.role,avatar:'staff'});
   const b=btn('Restore '+roles[p.role]+' portrait','전용 캐릭터로 복원하기',()=>display(src,'staff'),'uniform');
   b.prepend(pic(src,''));thumbs.set('staff',b);wrap.append(b);
  }
  const image=node('input');image.type='file';image.accept='image/png,image/jpeg,image/webp';image.hidden=true;
  image.onchange=()=>{
   const file=image.files?.[0];image.value='';if(!file)return;
   if(file.size>10*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type))return toast('Choose a JPEG, PNG or WebP up to 10 MB.','사진 형식과 크기를 확인하세요.');
   display(URL.createObjectURL(file),null);
  };
  const colors=node('div','inkBox');
  const pens=new Map();
  function pen(color){
   ink=color;
   for(const [value,b] of pens)b.setAttribute('aria-pressed',String(value===color));
  }
  for(const [name,ko,color] of [['Ink','잉크','#423535'],['Leaf','잎새','#497963'],['Rose','장미','#c45256'],['Sky','하늘','#6094a7'],['Gold','금빛','#e9ae55'],['Cream','크림','#f9e7c9']]){
   const b=btn('',ko,()=>pen(color));b.style.background=color;b.setAttribute('aria-label',name);b.title=name;
   colors.append(b);pens.set(color,b);
  }
  const eraser=btn('Eraser','지우개',()=>pen(''));pens.set('',eraser);pen(ink);
  const edit=node('div','bar');
  edit.append(eraser,btn('Undo','실행 취소',()=>{
   const last=prev.pop();
   if(last){++version;loading=false;ctx.putImageData(last[0],0,0);mark(last[1])}
  }),btn('Clear','처음부터 그리기',()=>{
   ++version;loading=false;snapshot();ctx.clearRect(0,0,240,240);mark(null);
  }));
  function point(e){
   const b=picture.getBoundingClientRect();
   return [(e.clientX-b.left)*240/b.width,(e.clientY-b.top)*240/b.height];
  }
  picture.onpointerdown=e=>{
   if(e.button!==0||drawing!==null||loading)return;
   ++version;snapshot();drawing=e.pointerId;mark(null);picture.setPointerCapture(e.pointerId);
   ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=ink?6:18;ctx.strokeStyle=ink||'#fff';
   ctx.globalCompositeOperation=ink?'source-over':'destination-out';
   const [x,y]=point(e);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.01,y);ctx.stroke();
  };
  picture.onpointermove=e=>{if(drawing===e.pointerId){ctx.lineTo(...point(e));ctx.stroke()}};
  picture.onlostpointercapture=()=>{drawing=null;ctx.globalCompositeOperation='source-over'};
  display(portrait(p),thumbs.has(p.avatar)?p.avatar:undefined,true);
  holder.append(node('span','caps','Drawing desk','그림 그리기'),picture,colors,edit);
  form.append(node('span','caps','Choose a character','기본 캐릭터 선택'),wrap,
   btn('Upload photo','사진 업로드 · PNG, JPEG, WebP',()=>image.click()),image,
   state.preview?node('small','','Pictures stay in this preview.','사진은 기기 안의 체험 화면에만 표시됩니다.'):node('small','','Your nickname and character appear in class. Only the smaller portrait is uploaded when you save.','닉네임과 캐릭터는 수업에 공개됩니다. 저장할 때만 작은 캐릭터 이미지가 서버로 전송됩니다.'));
  box.append(holder,form);body.append(box);
  return ()=>{
   if(loading){toast('Loading your picture…','그림을 불러오는 중입니다.');return false}
   if(selected!==null)return selected;
   const bytes=ctx.getImageData(0,0,240,240).data;
   if(!bytes.some((v,i)=>i%4===3&&v>60)){toast('Add a drawing first.','캐릭터를 그려 주세요.');return false}
   const scaled=node('canvas');scaled.width=scaled.height=176;scaled.getContext('2d').drawImage(picture,0,0,176,176);
   return scaled.toDataURL('image/png');
  };
 }
 function shop(){
  const self=me(),{xp,coins,drink,studyMinutes=0}=state.personal;
  const prior=page('shop')?body.scrollTop:0;
  const recipient=giftView?.owner===self.id?giftView.selected():'';
  giftView=null;
  openPage('shop','Rewards & café','보상과 카페');
  const cafe=['cafe','stars'].includes(here()?.id);
  tools.append(btn('Character','캐릭터',profile));
  const panel=node('section','callout'),l=level(xp),max=l===30;
  panel.append(node('span','caps',levelText({xp})+(max?' · Scholar':''),l+'레벨'+(max?' · 학자':'')),
   node('h3','',xp+' XP   ·   '+coins+' coins'+(prof(self)?' · MAX':''),xp+' XP · '+coins+' 코인'+(prof(self)?' · 최대치 유지':'')));
  if(!max){
   const meter=node('progress');meter.max=levels[l]-levels[l-1];meter.value=xp-levels[l-1];
   meter.setAttribute('aria-label','Progress to level '+(l+1));
   panel.append(meter,node('small','',(levels[l]-xp)+' XP to level '+(l+1),(l+1)+'레벨까지 '+(levels[l]-xp)+' XP'));
  }
  const detail=node('details','xpDetail');
  detail.append(node('summary','','All level perks & rewards','모든 레벨 혜택과 보상'));
  detail.append(node('p','','Earn XP and coins once per unit for your first review, mission, make-up and field quest. Every five full minutes in a study seat adds 5 XP and 2 coins.',
   '단원마다 복습·미션·보충·현장 활동에 각각 한 번 보상을 받습니다. 공부하는 자리에서 5분마다 5 XP와 2코인을 받습니다.'));
  for(const [tier,en,ko] of perks){
   const entry=node('div','perk');
   entry.append(node('small','','Lv. '+tier),node('span','',en,ko),node('small','',l>=tier?'✓':levels[tier-1]+' XP'));
   detail.append(entry);
  }
  const acts=node('div','bar');
  for(const [name,ko,id,tier] of [['Wave','손 흔들기','wave',1],['Jump','점프','jump',3],['Dance','춤추기','dance',6],['Fly','캠퍼스 위로 비행하기','hover',20]]){
   const landing=id==='hover'&&self.hovering;
   const b=btn((landing?'Land':name)+(l<tier?' · Lv. '+tier:''),landing?'내려오기':ko,()=>{if(trigger(id))close()},'solid');
   b.disabled=l<tier;acts.append(b);
  }
  panel.append(acts,detail);
  body.append(panel);
  if(prof(self))body.append(gifts(recipient));
  body.append(node('h3','heading line','The drinks menu','음료 메뉴'));
  if(!cafe)body.append(btn('Visit Lantern Café to order ↗','등불 카페로 입장해서 주문',()=>enter('cafe')));
  for(const [id,en,ko,x,cost] of drinks){
   const r=row(en,'Level '+level(x)+' · '+cost+' coins',ko,level(x)+'레벨 · '+cost+'코인');
   const sample=node('canvas');sample.width=sample.height=132;sample.style.width=sample.style.height='52px';
   const pen=sample.getContext?.('2d');
   if(pen){pen.translate(61,73);drawCup(pen,id);r.prepend(sample)}
   const choose=btn(drink===id?'In hand':xp<x?'Locked':'Order',drink===id?'이미 주문한 음료':xp<x?'아직 잠겨 있어요':'주문',()=>send({type:'buy',drink:id}),'solid');
   choose.disabled=!cafe||xp<x||coins<cost||drink===id;r.append(choose);body.append(r);
  }
  body.append(node('p','micro',studyMinutes+' minutes of seated study credited','인정된 착석 학습 시간 '+studyMinutes+'분'));
  body.scrollTop=prior;
 }
 function gifts(recipient){
  const block=node('section','card');
  block.append(node('h3','','Send a drink','학생에게 음료 선물하기'));
  const ctrls=node('div','presentForm'),to=node('select'),what=node('select');
  const give=btn('Send gift','선물 보내기',()=>{
   if(!to.value||!state.people.has(to.value))return;
   if(send({type:'gift',id:to.value,drink:what.value})){
    give.disabled=true;
    setTimeout(()=>{give.disabled=!to.value},2200);
   }
  },'solid');
  const option=(val,en,ko)=>{const o=node('option','',en,ko);o.value=val;return o};
  for(const [id,en,ko] of drinks)what.append(option(id,en,ko));
  let prior;
  function students(){
   const online=[...state.people.values()].filter(p=>p.role==='student')
    .sort((a,b)=>a.nick.localeCompare(b.nick));
   const key=JSON.stringify(online.map(p=>[p.id,p.nick]));
   if(prior===key)return;
   const target=prior===undefined?recipient:to.value;
   prior=key;to.replaceChildren(option('',online.length?'Choose a student':'No students online','접속 중인 학생 선택'));
   for(const p of online){
    const duplicate=online.some(other=>other!==p&&other.nick===p.nick&&other.section===p.section);
    to.append(option(p.id,p.nick+' · '+p.section+(duplicate?' · '+p.id.slice(0,5):'')));
   }
   to.value=online.some(p=>p.id===target)?target:'';
   to.disabled=!online.length;give.disabled=!to.value;
  }
  to.onchange=()=>{give.disabled=!to.value};
  ctrls.append(textField('Online student','접속 중인 학생',to),textField('Drink','음료',what),give);
  block.append(ctrls,node('small','','A gift replaces the drink in hand. It costs the student no coins.','학생이 들고 있는 음료를 바꿉니다. 학생의 코인은 차감되지 않습니다.'));
  giftView={owner:me().id,students,selected:()=>to.value};
  students();return block;
 }
 function giftNotice(event){
  const item=drinks.find(([id])=>id===event.drink),self=me();
  if(!item||!self)return;
  if(event.to===self.id)toast('Your professor sent you '+item[1]+'!','교수님이 '+item[2]+' 선물을 보냈어요.');
  if(event.from===self.id){
   const recipient=state.people.get(event.to)?.nick;
   toast(item[1]+' sent'+(recipient?' to '+recipient:'')+'.','음료 선물을 보냈어요.');
  }
 }

 function home(){
  openPage('home','My study','나의 서재');
  tools.append(btn('Rewards','보상과 레벨',shop));
  const palette=node('div','themeChoices');
  const switches=themes.map(([id,en,ko])=>{
   const b=btn(en,ko,()=>{
    if(id!==state.personal.theme)send({type:'home',theme:id});
   },id);
   palette.append(b);return b;
  });
  body.append(node('h3','heading','Room colours','서재 색상'),palette);
  const day=node('input'),text=node('textarea'),info=node('small','grow');
  day.type='date';day.value=today();text.maxLength=600;text.rows=5;
  text.placeholder='What did you discover today?';
  const draft=new Map(),saved=()=>state.personal.notes||{};
  let date=day.value,waiting;
  const write=btn('Save entry','일기 저장',()=>{
   const value=text.value.trim();
   if(!date||waiting)return;
   if(send({type:'home',date,text:value})){
    const request={date,value};
    waiting=request;
    setTimeout(()=>{if(waiting===request){waiting=null;controls()}},4800);
    controls();
   }
  },'solid');
  function controls(){
   write.disabled=!!waiting||text.value.trim()===(saved()[date]||'');
   const remove=!text.value.trim()&&!!saved()[date];
   readout(write,remove?'Remove entry':'Save entry',remove?'일기 삭제':'일기 저장');
   info.textContent=text.value.length+' / 600';
  }
  function choose(next){
   if(!next){day.value=date;return}
   date=next;day.value=next;
   text.value=draft.get(next)??saved()[next]??'';controls();
  }
  day.onchange=()=>choose(day.value);
  text.oninput=()=>{draft.set(date,text.value);controls()};
  const bar=node('div','bar'),entries=node('div','entryList');
  let lastSaved;
  function refreshHome(){
   const selected=state.personal.theme||'sage';
   switches.forEach((b,i)=>{
    const [id,en,ko]=themes[i],locked=id==='amber'&&level(state.personal.xp)<25;
    readout(b,en+(locked?' · Lv. 25':''),ko+(locked?' · 25레벨부터':''));
    b.disabled=locked;b.setAttribute('aria-pressed',String(id===selected));
   });
   if(waiting&&(saved()[waiting.date]||'')===waiting.value){
    const d=waiting.date;
    if(draft.get(d)?.trim()===waiting.value)draft.delete(d);
    if(date===d&&!draft.has(d))text.value=waiting.value;
    toast(waiting.value?'Saved privately.':'Entry removed.',waiting.value?'나만 볼 수 있게 저장했습니다.':'일기를 삭제했습니다.');
    waiting=null;
   }
   const all=saved();
   if(lastSaved!==all){
    entries.replaceChildren();lastSaved=all;
    const dates=Object.keys(all).sort().reverse();
    if(dates.length)entries.append(node('span','caps','Saved days','저장한 날짜'));
    for(const d of dates)entries.append(btn(d,'이날의 일기 열기',()=>choose(d)));
   }
   controls();
  }
  const dateBar=node('div','entryDate');
  dateBar.append(textField('Date','날짜',day),btn('Today','오늘',()=>choose(today())));
  bar.append(info,write);
  const diary=node('section','card line');
  diary.append(node('h3','','My daily notes','나의 일기'),
   node('small','','Only you can see these entries. Save up to 366 dates. Clear an entry and save to remove it.',
    '나만 볼 수 있는 일기입니다. 최대 366일을 저장할 수 있습니다. 내용을 비우고 저장하면 해당 날짜의 일기가 삭제됩니다.'),
   dateBar,textField('Private reflection','오늘의 학습 기록',text),bar,entries);
  body.append(diary);
  homeView={owner:me().id,refreshHome};choose(date);refreshHome();
 }
 function refresh(){
  if(!me()){giftView=homeView=null;return}
  if(page('shop')&&giftView?.owner===me().id)giftView.students();
  if(page('home')&&homeView?.owner===me().id)homeView.refreshHome();
 }
 return {profile,shop,home,giftNotice,refresh};
}
