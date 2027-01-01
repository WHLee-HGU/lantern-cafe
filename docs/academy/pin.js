import {node,body,btn,openPage,page,desc,textField} from './ui.js';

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
  'Open the academy in Safari. Tap Share, choose Add to Home Screen and confirm Add.',
  'Safari에서 학교를 열고 공유 버튼을 누르세요. 홈 화면에 추가를 선택한 후 추가를 누르세요.'],
 android:['Android',
  'Open the academy in your browser. Look for Add to Home screen or Install in the menu, then confirm.',
  '브라우저에서 학교를 열고 메뉴의 홈 화면에 추가 또는 설치를 찾아 확인하세요.'],
 win:['Windows',
  'Save the Windows shortcut below and move it from Downloads to your desktop. Double-click it to enter the academy.',
  '아래에서 Windows 바로가기를 저장해 다운로드 폴더에서 바탕 화면으로 옮기세요. 두 번 클릭하면 학교가 열립니다.'],
 mac:['Mac',
  'Save the Mac shortcut below and drag it to your desktop. In Safari you can also look for Add to Dock in the Share menu.',
  '아래에서 Mac 바로가기를 저장해 바탕 화면으로 옮기세요. Safari 공유 메뉴에서 Dock에 추가를 찾아도 됩니다.'],
 other:['Other browsers',
  'Bookmark this page or look for Create shortcut in your browser menu. In an in-app browser, copy the address and open it in your regular browser first.',
  '북마크에 추가하거나 브라우저 메뉴의 바로가기 만들기를 찾아보세요. 앱 안의 브라우저라면 주소를 복사해 평소 사용하는 브라우저에서 여세요.']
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
 const card=node('section','card');
 card.append(node('h3','','Open on another device','다른 기기에서 열기'));
 const matrix=window.cafeQR(campus),scale=12,canvas=node('canvas');
 canvas.width=canvas.height=(matrix.length+8)*scale;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#133a33';
 matrix.forEach((row,j)=>row.forEach((dark,i)=>{
  if(dark)ctx.fillRect((i+4)*scale,(j+4)*scale,scale,scale);
 }));
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label','QR code for the Highbell Academy entrance');
 canvas.style.cssText='display:block;width:min(100%,225px);height:auto;margin:10px auto;image-rendering:pixelated';
 card.append(canvas,node('small','','Scan the code with your camera and sign in on that device.',
  '카메라로 QR 코드를 스캔하고 해당 기기에서 로그인하세요.'));
 return card;
}

export function shortcut(){
 openPage('shortcut','Add a shortcut','바로가기 추가');
 const notice=node('p','micro');notice.setAttribute('role','status');
 function report(en,ko){notice.textContent=en;notice.dataset.ko=ko}
 const available=node('strong','','Academy installed','학교가 설치되었습니다.');
 const install=btn('Install Highbell Academy','이 기기에 학교 설치',async()=>{
  const e=pending;if(!e)return;
  pending=null;install.disabled=true;
  try{
   const outcome=await e.prompt();
   const choice=outcome?.outcome?outcome:await e.userChoice;
   if(choice?.outcome==='accepted')report('Installation accepted.','설치 요청을 승인했습니다.');
   else report('You can also add a shortcut using the steps below.','아래 안내에 따라 바로가기를 만들 수도 있습니다.');
  }catch{report('Use the device instructions below.','아래 기기별 안내를 이용하세요.')}
  refresh?.();
 },'solid');
 refresh=()=>{
  if(!page('shortcut'))return;
  available.hidden=!standalone();
  install.hidden=standalone()||!pending;
  install.disabled=!pending;
 };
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
 const controls=node('div','bar');controls.style.marginTop='10px';controls.append(install,available,copy);
 const grid=node('div','grid'),guide=node('section','card');
 const select=node('select'),steps=node('p');
 for(const [id,[title]] of Object.entries(guides)){
  const option=node('option','',title);option.value=id;select.append(option);
 }
 const files=node('div','bar');
 const download=mac=>{
  try{
   saveFile(mac);report('Check your Downloads folder.','다운로드 폴더를 확인하세요.');
  }catch{report('Use the browser menu to bookmark this page.','브라우저 메뉴에서 이 페이지를 북마크에 추가하세요.')}
 };
 const win=btn('Windows .url','Windows 바로가기 파일 저장',()=>download(false));
 const mac=btn('Mac .webloc','Mac 바로가기 파일 저장',()=>download(true));
 files.append(win,mac);
 select.onchange=()=>{
  const [,en,ko]=guides[select.value];
  steps.textContent=en;steps.dataset.ko=ko;
  win.classList.toggle('solid',select.value==='win');mac.classList.toggle('solid',select.value==='mac');
 };
 select.value=platform();select.onchange();
 guide.append(node('h3','','Home screen or desktop','홈 화면 또는 바탕 화면'),textField('Device','기기',select),steps,
  node('small','','Desktop shortcut files','컴퓨터용 바로가기 파일'),files);
 grid.append(guide);
 // Load the local encoder only on demand. Do not make the rest of the
 // shortcut panel depend on canvas support or availability of this module.
 import('../vendor/room-qr.js').then(()=>{
  if(grid.isConnected)grid.append(qrCard());
 }).catch(()=>{});
 body.append(desc('The shortcut opens the academy entrance. It contains only the public address. You still need an internet connection.',
  '바로가기는 학교 입구를 열며 공개 주소만 담습니다. 사용하려면 인터넷 연결이 필요합니다.'),field,controls,notice,grid);
}
