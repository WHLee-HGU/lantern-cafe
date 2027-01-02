import {btn,node,toast} from './ui.js';

const icons={
 enter:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
 exit:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
 shortcut:'M20 13v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5m4 0h6v6M21 5 10 16'
};
function icon(id){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 const path=document.createElementNS(svg.namespaceURI,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 path.setAttribute('d',icons[id]);path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');
 path.setAttribute('stroke-width','1.9');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
 svg.append(path);return svg;
}
export function shortcutButton(open){
 const button=btn('','바탕화면 또는 홈 화면에 바로가기 추가',open,'add-shortcut');
 button.title='Add shortcut';button.setAttribute('aria-label',button.title);button.append(icon('shortcut'));
 return button;
}

const fullscreen=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
function paint(button){
 const active=fullscreen();
 const label=active?'Exit fullscreen':'Fullscreen';
 button.title=label;button.dataset.ko=active?'전체화면 종료':'전체화면 보기';
 button.setAttribute('aria-label',label);
 button.setAttribute('aria-pressed',String(active));
 button.replaceChildren(icon(active?'exit':'enter'));
 if(button.dataset.fullscreen==='text')button.append(node('span','',label));
}

// The document contains both the WebGL canvas and the modal above it.
// A single change listener also catches exits made with the browser's own controls.
function sync(){
 for(const button of document.querySelectorAll('button[data-fullscreen]'))paint(button);
}
function unavailable(){
 toast('Fullscreen unavailable. Try your browser menu or Add shortcut.','전체화면을 사용할 수 없습니다. 브라우저 메뉴 또는 홈 화면 추가를 이용하세요.');
}
async function toggle(){
 const root=document.documentElement,exit=fullscreen();
 const target=exit?document:root;
 const legacy=exit?!document.fullscreenElement:!root.requestFullscreen;
 const run=legacy?(exit?document.webkitExitFullscreen:root.webkitRequestFullscreen)
  :(exit?document.exitFullscreen:root.requestFullscreen);
 if(!run)return unavailable();
 try{await run.call(target);sync()}catch{unavailable()}
}
for(const name of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(name,sync);
export function fullscreenButton(text=false){
 const button=btn('','',toggle,'screen-toggle');
 button.dataset.fullscreen=text?'text':'icon';paint(button);
 return button;
}
