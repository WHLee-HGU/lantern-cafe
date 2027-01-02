import {node,body,btn,openPage,page,textField} from './ui.js';

// Links, QR codes and desktop files always point to this same public gate.
// Never copy the current page, a class code or a session into a shortcut.
const campus='https://whlee-hgu.github.io/lantern-cafe/academy/';
let pending,installed=false,refresh;
globalThis.window?.addEventListener?.('beforeinstallprompt',event=>{
 event.preventDefault();pending=event;refresh?.();
});
globalThis.window?.addEventListener?.('appinstalled',()=>{
 installed=true;pending=null;refresh?.();
});
function standalone(){
 return installed||!!navigator.standalone||!!globalThis.matchMedia?.('(display-mode: standalone)').matches;
}
const guides={
 ios:['iPhone / iPad',
  'In Safari, open the academy entrance. Tap Share, choose Add to Home Screen, then tap Add.',
  'Safari에서 학교 입구를 열고 공유 → 홈 화면에 추가 → 추가를 누르세요.'],
 android:['Android',
  'Open the academy entrance. In your browser menu, choose Add to Home screen or Install, then confirm.',
  '학교 입구를 연 뒤 브라우저 메뉴에서 홈 화면에 추가 또는 설치를 선택하고 확인하세요.'],
 win:['Windows',
  'Save the .url file to your desktop. If it goes to Downloads, drag it to the desktop. Double-click it to open the academy.',
  '.url 파일을 바탕 화면에 저장하세요. 다운로드 폴더에 저장되면 바탕 화면으로 옮기세요. 두 번 클릭하면 학교가 열립니다.'],
 mac:['Mac',
  'Save the .webloc file to your desktop or drag it there from Downloads. Double-click it to open the academy.',
  '.webloc 파일을 바탕 화면에 저장하거나 다운로드 폴더에서 바탕 화면으로 끌어다 놓으세요. 두 번 클릭하면 학교가 열립니다.'],
 other:['Other browsers',
  'Open the academy entrance in your regular browser. Bookmark it or look for Create shortcut in the browser menu.',
  '평소 쓰는 브라우저에서 학교 입구를 열고 북마크에 추가하거나 메뉴에서 바로가기 만들기를 선택하세요.']
};
function platform(){
 const agent=navigator.userAgent||'';
 if(/iPhone|iPad|iPod/.test(agent)||(/Macintosh/.test(agent)&&navigator.maxTouchPoints>1))return 'ios';
 return /Android/.test(agent)?'android':/Windows/.test(agent)?'win':/Macintosh/.test(agent)?'mac':'other';
}
function saveFile(mac){
 const contents=mac?'<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>URL</key><string>'+campus+'</string></dict></plist>\n':
  '[InternetShortcut]\r\nURL='+campus+'\r\n';
 const link=node('a'),url=URL.createObjectURL(new Blob([contents],{type:'application/octet-stream'}));
 link.href=url;link.download='Highbell Academy'+(mac?'.webloc':'.url');
 body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function qrCard(){
 const card=node('section','card pin-qr');
 card.append(node('h3','','Open on another device','다른 기기에서 열기'));
 const matrix=window.cafeQR(campus),scale=12,canvas=node('canvas');
 canvas.width=canvas.height=(matrix.length+8)*scale;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#133a33';
 matrix.forEach((row,j)=>row.forEach((dark,i)=>{
  if(dark)ctx.fillRect((i+4)*scale,(j+4)*scale,scale,scale);
 }));
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label','QR code for the Highbell Academy entrance');
 card.append(canvas,node('small','','Scan the code with your camera and sign in on that device.',
  '카메라로 QR 코드를 스캔하고 해당 기기에서 로그인하세요.'));
 return card;
}

export function shortcut(){
 openPage('shortcut','Add a shortcut','바로가기 추가');
 const current=platform(),grid=node('div','pin-grid');
 const guide=node('section','card pin-guide'),select=node('select'),steps=node('p');
 for(const [id,[title]] of Object.entries(guides)){
  const option=node('option','',title);option.value=id;select.append(option);
 }
 select.value=current;
 const notice=node('p','pin-report');notice.setAttribute('role','status');
 function report(en,ko){notice.textContent=en;notice.dataset.ko=ko}
 const available=node('strong','','Academy installed','학교가 설치되었습니다.');
 const install=btn('Install Highbell Academy','이 기기에 학교 설치',async()=>{
  const e=pending;if(!e)return;
  pending=null;install.disabled=true;
  try{
   const outcome=await e.prompt();
   const choice=outcome?.outcome?outcome:await e.userChoice;
   if(choice?.outcome==='accepted')report('Installation accepted.','설치 요청을 승인했습니다.');
   else report('You can also use the device instructions.','기기별 안내에 따라 바로가기를 만들 수도 있습니다.');
  }catch{report('Use the device instructions.','기기별 안내를 이용하세요.')}
  refresh?.();
 });
 const download=btn('','',()=>{
  const mac=select.value==='mac';
  try{
   saveFile(mac);
   report('Look for Highbell Academy in your save location or Downloads.','저장 위치나 다운로드 폴더에서 Highbell Academy를 확인하세요.');
  }catch{report('Use the browser menu to bookmark the entrance.','브라우저 메뉴에서 학교 입구를 북마크에 추가하세요.')}
 },'solid');
 const entrance=node('a','btn','Open academy entrance ↗','학교 입구를 새 탭에서 열기');
 entrance.href=campus;entrance.target='_blank';entrance.rel='noopener noreferrer';
 refresh=()=>{
  if(!page('shortcut'))return;
  const id=select.value,desktop=id==='win'||id==='mac',local=id===current;
  const [,en,ko]=guides[id];
  steps.textContent=en;steps.dataset.ko=ko;
  download.hidden=!desktop;
  if(desktop){
   download.textContent=id==='win'?'Download Windows shortcut':'Download Mac shortcut';
   download.dataset.ko=id==='win'?'Windows 바탕 화면 바로가기 파일 다운로드':'Mac 바탕 화면 바로가기 파일 다운로드';
  }
  const ready=local&&standalone();
  available.hidden=!ready;
  install.hidden=!local||ready||!pending;
  install.disabled=!pending;
  install.classList.toggle('solid',!desktop);
  // The browser's manual bookmark command saves the current URL, including
  // any preview parameters. Offer a clean address before those steps.
  entrance.hidden=desktop||ready||globalThis.location?.href===campus;
 };
 select.onchange=()=>{report('','');refresh()};
 guide.append(textField('Device','바로가기를 만들 기기',select),download,install,available,steps,entrance,notice);
 refresh();
 const field=node('input');field.type='text';field.readOnly=true;field.value=campus;
 field.setAttribute('aria-label','Academy address');field.onclick=()=>field.select();
 const copy=btn('Copy address','학교 주소 복사',async()=>{
  try{
   await navigator.clipboard.writeText(campus);
   report('Academy address copied.','학교 주소를 복사했습니다.');
  }catch{
   field.focus();field.select();field.setSelectionRange(0,campus.length);
   report('Copy the selected address.','선택한 주소를 복사하세요.');
  }
 });
 const address=node('section','pin-address');
 address.append(field,copy,node('small','','The shortcut opens the school entrance. It saves only the public address and requires internet access.',
  '바로가기는 학교 입구의 공개 주소만 담습니다. 인터넷에 연결해 사용하세요.'));
 grid.append(guide,address);body.append(grid);
 // Load the local encoder only on demand. A missing encoder must not block installation.
 import('../vendor/room-qr.js').then(()=>{
  if(grid.isConnected)grid.append(qrCard());
 }).catch(()=>{});
}
