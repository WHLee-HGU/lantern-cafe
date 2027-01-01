export const $=id=>document.getElementById(id);
export function node(name,cls='',text='',ko=''){
 const n=document.createElement(name);if(cls)n.className=cls;
 if(text!==''&&text!=null)n.textContent=text;
 if(ko)n.dataset.ko=ko;return n;
}
export function btn(en,ko,run,cls=''){
 const b=node('button',cls,en,ko);b.type='button';b.onclick=run;
 return b;
}
export const iconPaths={
 ranks:'M6 3h12v5a6 6 0 0 1-12 0V3ZM6 5H2v1a5 5 0 0 0 5 5M18 5h4v1a5 5 0 0 1-5 5M12 14v4m-3 0h6l2 3H7Z',
 map:'M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2ZM8 3v15m8-12v15',
 lessons:'M3 4Q8 2 12 6Q16 2 21 4V20Q16 18 12 21Q8 18 3 20ZM12 6V21',
 journal:'M6 3h14v18H6ZM3 7h5M3 12h5M3 17h5M11 11l2 2 4-5',
 chat:'M3 3h18v14H9l-6 4ZM7 8h10M7 12h6',
 board:'M3 3h18v12l-6 6H3ZM14 21v-7h7M7 8h9M7 11h4',
 music:'M9 17a3 3 0 1 1-3-3h3V5l12-2v12a3 3 0 1 1-3-3h3M9 9l12-2',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 focus:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM8 16l2-6 6-2-2 6Z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5 2.5Q12 12 12 15M12 18v-.2',
 seat:'M6 12V4q0-2 2-2h8q2 0 2 2v8M4 12h16v5H4ZM7 17l-1 5m11-5 1 5'
};
export function tool(icon,label,ko,run,show=true){
 const b=btn('',ko,run);b.setAttribute('aria-label',label);
 const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
 s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');
 const path=document.createElementNS(s.namespaceURI,'path');path.setAttribute('d',iconPaths[icon]);
 path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.75');path.setAttribute('fill','none');
 path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
 s.append(path);b.append(s);if(show)b.append(label);else b.title=label;
 return b;
}
export const panel=$('panel'),body=$('body'),tools=$('tools');
const tip=$('gloss'),alertBox=$('alert');
let hide,hover,hot,origin,press;
function topLayer(el){(panel.open?panel:document.body).append(el)}
export function toast(en,ko=''){
 clearTimeout(hide);topLayer(alertBox);alertBox.hidden=false;alertBox.textContent=en+(ko?' · '+ko:'');
 hide=setTimeout(()=>alertBox.hidden=true,3500);
}
function resetGloss(){clearTimeout(hover);tip.hidden=true;hot=null}
function showGloss(el){
 if(!el.isConnected||!el.dataset.ko)return;
 topLayer(tip);tip.hidden=false;tip.textContent=el.dataset.ko;
 const b=el.getBoundingClientRect(),p=tip.getBoundingClientRect();
 tip.style.left=Math.max(8,Math.min(innerWidth-p.width-8,(b.left+b.right-p.width)/2))+'px';
 tip.style.top=Math.max(5,b.bottom+p.height+12>innerHeight?b.top-p.height-6:b.bottom+6)+'px';
}
for(const event of ['pointerover','focusin'])document.addEventListener(event,e=>{
 if(e.pointerType==='touch'||(event==='focusin'&&!e.target.matches(':focus-visible')))return;
 const el=e.target.closest('[data-ko]');
 if(hot===el)return;resetGloss();hot=el;
 if(el)hover=setTimeout(()=>showGloss(el),540);
});
document.addEventListener('pointerdown',e=>{
 resetGloss();press=null;if(e.pointerType==='mouse')return;
 const el=e.target.closest('[data-ko]');
 if(el){origin=[e.clientX,e.clientY];hot=el;hover=setTimeout(()=>{showGloss(el);press=el},460)}
},true);
document.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch'&&hot&&origin&&Math.hypot(origin[0]-e.clientX,origin[1]-e.clientY)>12)resetGloss();
},true);
document.addEventListener('pointerup',()=>{clearTimeout(hover);if(press)hover=setTimeout(resetGloss,3600)},true);
document.addEventListener('click',e=>{if(press&&press.contains(e.target)){press=null;e.preventDefault();e.stopImmediatePropagation()}},true);
document.addEventListener('contextmenu',e=>{if(e.pointerType!=='mouse'&&e.target.closest('[data-ko]'))e.preventDefault()});
document.addEventListener('scroll',resetGloss,true);
export function openPage(id,title,ko){
 resetGloss();alertBox.hidden=true;
 body.replaceChildren();tools.replaceChildren();body.scrollTop=0;
 panel.className=id;panel.dataset.page=id;
 $('panelTitle').textContent=title;$('panelTitle').dataset.ko=ko;
 if(!panel.open)panel.showModal();
}
export function close(){if(panel.open)panel.close()}
$('close').onclick=close;
panel.addEventListener('close',()=>{resetGloss();if(!panel.open){body.replaceChildren();tools.replaceChildren();panel.dataset.page=''}});
export const page=id=>panel.open&&panel.dataset.page===id;
export function desc(en,ko){return node('p','callout',en,ko)}
export function pic(src,alt){
 const img=node('img');img.src=src;img.alt=alt;return img;
}
export function row(en,sub,ko,subko){
 const line=node('div','row'),t=node('div');
 t.append(node('strong','',en,ko),node('small','',sub,subko));line.append(t);return line;
}
export function textField(caption,ko,field){
 const lab=node('label');lab.append(node('span','',caption,ko),field);return lab;
}
