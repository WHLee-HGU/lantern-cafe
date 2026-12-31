// Run before cafe.js reads the URL. A public manifest must never contain a room code.
(() => {
'use strict';
const KEY='lantern-cafe:home-v1';
const base=new URL('./',location.href);
const agent=navigator.userAgent||'';
const appleMobile=/iPad|iPhone|iPod/.test(agent)||(/Macintosh/.test(agent)&&navigator.maxTouchPoints>1);
const safari=appleMobile||(/Macintosh/.test(agent)&&/Safari/.test(agent)&&!/Chrome|Chromium|Edg/.test(agent));
const platform=appleMobile?'ios':/Android/.test(agent)?'android':/Macintosh/.test(agent)?'mac':/Windows/.test(agent)?'win':'other';
const display=()=>!!navigator.standalone||window.matchMedia?.('(display-mode: standalone)').matches;
let deferred=null, installed=false, refresh=null,pending='',recovery=false;
function room(input){
 if(!input)return '';
 try{
  const url=new URL(input,base);
  if(url.origin!==base.origin||url.pathname!==base.pathname||url.username||url.password||
    !/^#room=[A-Za-z0-9_-]{22,64}$/.test(url.hash))return '';
  const safe=new URL(base);
  if(url.searchParams.get('view')==='3d')safe.searchParams.set('view','3d');
  const hall=url.searchParams.get('hall');
  if(/^[1-5]$/.test(hall))safe.searchParams.set('hall',hall);
  safe.hash=url.hash;return safe.href;
 }catch{return ''}
}
function stored(){
 try{return room(localStorage.getItem(KEY))}catch{return ''}
}
function remember(link){
 if(!room(link))return false;
 try{localStorage.setItem(KEY,room(link));return stored()===room(link)}catch{return false}
}
const here=new URL(location.href);
if(!here.hash&&here.searchParams.get('launch')==='home'){
 const saved=stored();
 if(saved)history.replaceState(null,'',saved);
 else recovery=true;
}
// Safari pins the document URL, including its fragment. New standalone
// storage may be empty, so let Safari use that URL instead of ?launch=home.
if(!safari){
 const manifest=document.createElement('link');manifest.rel='manifest';manifest.href='site.webmanifest';
 document.head.append(manifest);
}
window.addEventListener('beforeinstallprompt',event=>{
 event.preventDefault();deferred=event;refresh?.();
});
window.addEventListener('appinstalled',()=>{
 installed=true;deferred=null;remember(pending||room(location.href));pending='';refresh?.();
});
const el=(tag,cls='',text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
const button=(name,fn,cls='')=>{const b=el('button',cls,name);b.type='button';b.onclick=fn;return b};
const guides={
 ios:['iPhone · iPad','Safari에서 이 방을 엽니다.','공유 버튼을 누르고 ‘홈 화면에 추가’를 선택하세요. 더보기나 동작 편집 안에 있을 수 있어요.','이름을 확인하고 ‘추가’를 누르세요. 기존 Safari 기록을 쓰려면 ‘웹 앱으로 열기’를 끌 수 있어요.'],
 android:['Android','Chrome에서 이 방을 열고 오른쪽 위 ⋮ 메뉴를 누르세요.','‘홈 화면에 추가’ 또는 ‘설치 및 바로가기 만들기’를 여세요.','‘바로가기 만들기’나 ‘설치’를 선택하고 기기에서 확인하세요. 설치할 때는 먼저 시작 방을 저장하세요.'],
 win:['Windows','아래에서 바로가기 파일을 저장하고 바탕 화면으로 옮기세요. 두 번 클릭하면 기본 브라우저에서 이 방이 열려요.','Chrome에서는 ⋮ → 전송, 저장 및 공유 → 바로가기 만들기를 선택해도 돼요. 즐겨찾기는 Ctrl + D입니다.'],
 mac:['Mac','Safari의 공유 메뉴에서 ‘Dock에 추가’를 선택하세요.','바탕 화면에 놓으려면 아래 바로가기 파일을 저장한 뒤 옮기세요. 즐겨찾기는 ⌘ + D입니다.'],
 other:['기타 브라우저','브라우저 메뉴에서 홈 화면 추가, 바로가기 만들기 또는 북마크를 선택하세요.','앱 안에서 열린 화면이라면 아래의 주소를 복사해 Safari나 Chrome 같은 브라우저로 여세요.']
};
function download(name,data,mime){
 const a=el('a');a.href=URL.createObjectURL(new Blob([data],{type:mime}));a.download=name;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function shortcutFile(link,mac){
 const safe=room(link);
 if(!safe||!safe.startsWith('https://'))return;
 const content=mac?'<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>URL</key><string>'+
  safe.replace(/&/g,'&amp;')+'</string></dict></plist>\n':'[InternetShortcut]\r\nURL='+safe+'\r\n';
 download('알고리즘 월드 - '+(Number(new URL(safe).searchParams.get('hall'))>=3?'별빛 카페':'등불 카페')+
  (mac?'.webloc':'.url'),content,'application/octet-stream');
}
function draw(canvas,url){
 const cells=window.cafeQR(url), size=cells.length+8;
 const scale=Math.max(7,Math.ceil(550/size));
 canvas.width=canvas.height=size*scale;
 const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#102635';
 cells.forEach((row,y)=>row.forEach((on,x)=>{if(on)ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale)}));
}
function open(input,title){
 const link=room(input);if(!link||document.getElementById('cafeShortcut'))return;
 const dlg=el('dialog');dlg.id='cafeShortcut';dlg.setAttribute('aria-labelledby','pinTitle');
 const head=el('header'),icon=el('img'),labels=el('div'),heading=el('h2','','바로가기 만들기');
 icon.alt='';icon.src='icon-180.png';heading.id='pinTitle';
 labels.append(heading,el('p','',title+' · '+(new URL(link).searchParams.get('view')==='3d'?'3D 월드':'그림 카페')));
 const x=button('×',()=>dlg.close(),'pinX');x.setAttribute('aria-label','바로가기 창 닫기');
 head.append(icon,labels,x);
 const main=el('div','pinMain');
 const quick=el('section','pinQuick'),info=el('p','pinInfo'),message=el('p','pinStatus');
 message.setAttribute('role','status');
 const home=button('이 방을 시작 방으로 저장',()=>{
  message.textContent=remember(link)?'설치한 등불 카페를 이 기기에서 열면 이 방으로 돌아와요.':'저장이 차단됐어요. 아래 주소를 북마크하세요.';
  refresh?.();
 },'pinHome');
 const install=button('이 기기에 설치하기',async()=>{
  const event=deferred;if(!event)return;
  deferred=null;pending=link;install.disabled=true;
  try{
   await event.prompt();
   const choice=await event.userChoice;
   if(choice?.outcome==='accepted'){
    message.textContent=remember(link)?'설치를 승인했어요. 이 방을 시작 방으로 저장했습니다.':'이 기기에 방을 저장할 수 없어요. 주소를 복사해 두세요.';
   }else{message.textContent='설치를 취소했어요. 아래 방법으로도 저장할 수 있어요.';pending=''}
  }catch{pending='';message.textContent='이 브라우저에서는 메뉴를 이용해 주세요.'}
  refresh?.();
 },'pinMainAction');
 const clear=button('시작 방 지우기',()=>{
  try{localStorage.removeItem(KEY);message.textContent='이 브라우저에서 시작 방 설정을 지웠어요.'}
  catch{message.textContent='이 브라우저에서 저장소를 사용할 수 없어요.'}
  refresh?.();
 },'pinClear');
 const row=el('div','pinRow');row.append(install,home,clear);quick.append(info,row,message);
 refresh=()=>{
  const saved=stored(),same=saved===link;
  install.hidden=!deferred||display()||installed;
  install.disabled=false;
  home.hidden=safari||same;
  clear.hidden=safari||!same;
  home.textContent=saved&&!same?'시작 방을 이곳으로 변경':'이 방을 시작 방으로 저장';
  info.textContent=safari?'아래 방법으로 지금 보고 있는 카페 주소를 저장하세요.':
   (installed||display()?'설치한 카페입니다. ':'')+(same?'이 방이 설치한 앱의 시작 방이에요.':
    (!install.hidden?'설치를 승인하면 이 방이 시작 방으로 저장돼요.':'앱으로 설치할 때 사용할 방을 이 브라우저에 기억시킬 수 있어요.'));
 };
 refresh();
 const guide=el('section','pinSteps'),select=el('select'),list=el('ol'),file=button('',()=>{
  shortcutFile(link,select.value==='mac');
  message.textContent='다운로드 폴더를 확인하세요. 저장이 제한되면 브라우저 메뉴를 사용하세요.';
 },'pinFile');
 select.setAttribute('aria-label','기기별 바로가기 안내');
 for(const [k,v] of Object.entries(guides)){const option=el('option','',v[0]);option.value=k;select.append(option)}
 const caption=el('div','pinRow');caption.append(el('b','','홈 화면 · 바탕 화면에 추가'),select);
 select.onchange=()=>{
  const k=select.value;
  list.replaceChildren(...guides[k].slice(1).map(t=>el('li','',t)));
  file.hidden=!(k==='win'||k==='mac')||!link.startsWith('https://');
  file.textContent='바로가기 파일 저장 '+(k==='mac'?'(.webloc)':'(.url)');
 };
 select.value=platform;select.onchange();guide.append(caption,list,file);
 const transfer=el('section','pinTransfer'),field=el('input'),controls=el('div','pinRow');
 field.readOnly=true;field.value=link;field.setAttribute('aria-label','같은 방으로 가는 전체 주소');field.onclick=()=>field.select();
 const shareStatus=el('p','pinStatus');shareStatus.setAttribute('role','status');
 const copy=button('주소 복사',async()=>{
  try{await navigator.clipboard.writeText(link);shareStatus.textContent='주소를 복사했어요. 다른 브라우저에도 붙여넣을 수 있어요.'}
  catch{field.focus();field.select();field.setSelectionRange(0,link.length);shareStatus.textContent='선택된 주소를 직접 복사하세요.'}
 },'pinMainAction');
 const qr=el('div','pinQR');qr.hidden=true;
 const qrButton=button('QR 보기',()=>{
  if(!qr.childElementCount){
   const code=el('canvas');code.setAttribute('aria-label','이 카페로 가는 QR 코드');
   try{draw(code,link)}catch{shareStatus.textContent='QR을 만들 수 없어 주소 복사를 사용해 주세요.';return}
   const saveQR=button('QR 저장',()=>{const a=el('a');a.href=code.toDataURL('image/png');a.download='알고리즘-월드-QR.png';a.click()});
   qr.append(code,saveQR);
  }
  qr.hidden=!qr.hidden;qrButton.textContent=qr.hidden?'QR 보기':'QR 닫기';
  qrButton.setAttribute('aria-expanded',String(!qr.hidden));
  if(!qr.hidden)qr.scrollIntoView({block:'nearest'});
 });
 qrButton.setAttribute('aria-expanded','false');controls.append(copy,qrButton);
 if(navigator.share)controls.append(button('공유',async()=>{
  try{await navigator.share({title:'알고리즘 월드 · '+title,url:link})}
  catch(e){if(e.name!=='AbortError')shareStatus.textContent='주소를 복사해 직접 공유하세요.'}
 }));
 transfer.append(el('b','','다른 브라우저나 기기에서 열기'),field,controls,shareStatus,
  el('p','pinPrivacy','같은 방과 홀로 입장합니다. 개인 기록과 코인은 옮겨지지 않아요. 주소나 QR을 아는 누구나 들어올 수 있으니 수강생에게만 공유하세요.'),qr);
 main.append(quick,guide,transfer);dlg.append(head,main);document.body.append(dlg);
 dlg.onclose=()=>{refresh=null;dlg.remove()};dlg.showModal();
}
window.cafeShortcut={open};
if(recovery)window.addEventListener('DOMContentLoaded',()=>{
 const dlg=el('dialog');dlg.id='pinRecovery';
 const input=el('input');input.type='url';input.placeholder='수업 초대 주소 전체를 붙여넣으세요';input.setAttribute('aria-label','수업 초대 주소');
 const msg=el('p','','이 기기에 저장된 수업 방이 없어요. 초대 주소로 시작 방을 다시 연결할 수 있어요.');
 const use=button('이 방 열기',()=>{
  const url=room(input.value.trim());
  if(!url){msg.textContent='같은 사이트의 #room=이 포함된 초대 주소를 확인하세요.';return}
  remember(url);location.replace(url);
 },'pinMainAction');
 dlg.append(el('h2','','수업 방에 돌아가기'),msg,input,use,button('새 방에서 시작',()=>dlg.close()));
 document.body.append(dlg);dlg.onclose=()=>dlg.remove();dlg.showModal();
},{once:true});
})();
