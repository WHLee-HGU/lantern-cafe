import {node,btn,tools,body,openPage,page,toast,close,row,desc,pic,textField} from './ui.js';
import {roles,titles,presets,portrait} from './art.js';

const drinks=[
 ['tea','Meadow tea','들꽃차',0,5],['latte','Maple latte','단풍 라테',60,10],
 ['soda','Lake soda','호수 소다',150,15],['cocoa','Fireside cocoa','벽난로 코코아',300,25],['milky','Star milk','별빛 우유',450,40]
];
const levels=[0,60,150,300,450,700,1000,1400,1800,2200];
export function level(xp){return levels.filter(x=>xp>=x).length}
export function studio({state,me,send,logout,travel,here}){
 function profile(){
  const p=me(),student=p.role==='student';
  openPage('studio','My character','내 캐릭터와 계정');
  tools.append(btn('Sign out','로그아웃',logout));
  const head=row(p.nick,roles[p.role]+(p.section?' · '+p.section:'')+'  ·  Level '+level(p.xp)+'  ·  '+p.xp+' XP',p.nick,titles[p.role]);
  head.prepend(pic(portrait(p),roles[p.role]));
  head.append(btn('Rewards','보상과 음료',shop,'solid'));
  const nick=node('input');nick.value=p.nick;nick.maxLength=16;nick.autocomplete='off';
  const share=node('input');share.type='checkbox';share.checked=state.personal.share;
  const shareline=node('label','line');shareline.append(share,node('span','',' Show my completed mission count to classmates','같은 수업 사람들에게 미션 완료 개수 공개'));
  body.append(head,textField('Nickname · no ID numbers or email addresses','닉네임에는 학번과 이메일을 넣지 마세요.',nick),shareline);
  let getAvatar=()=>undefined;
  if(student)getAvatar=editor(p);
  else body.append(desc('This illustrated character belongs to your teaching role. Your nickname can change.','역할별 전용 캐릭터가 지정되었습니다. 닉네임은 바꿀 수 있습니다.'));
  const save=btn('Save changes','변경사항 저장',()=>{
   if(!nick.value.trim()||/@|\d{8}/.test(nick.value))return toast('Choose a nickname without an ID or email.','닉네임을 확인하세요.');
   const avatar=getAvatar();if(avatar===false)return;
   if(send({type:'profile',nick:nick.value.trim(),share:share.checked,avatar}))close();
  },'solid');
  tools.prepend(save);
 }
 function editor(p){
  const wrap=node('div','bar line'),picture=node('canvas','pad');
  picture.width=picture.height=240;
  const ctx=picture.getContext('2d',{willReadFrequently:true});
  let selected,ink='#423535',drawing=false,prev=[],version=0;
  function snapshot(){prev.push([ctx.getImageData(0,0,240,240),selected]);if(prev.length>12)prev.shift()}
  function mark(key){
   selected=key;
   for(const item of wrap.children)item.classList.toggle('selected',item.dataset.preset===key);
  }
  function display(src,preset,initial=false){
   const v=++version;
   const image=new Image();
   image.onload=()=>{
    if(v!==version)return;
    if(!initial)snapshot();
    ctx.clearRect(0,0,240,240);
    const ratio=234/Math.max(image.naturalWidth,image.naturalHeight);
    const w=image.naturalWidth*ratio,h=image.naturalHeight*ratio;
    ctx.drawImage(image,(240-w)/2,(240-h)/2,w,h);mark(preset);
    if(src.startsWith('blob:'))URL.revokeObjectURL(src);
   };
   image.onerror=()=>{if(src.startsWith('blob:'))URL.revokeObjectURL(src);toast('Could not open image.','사진을 열 수 없습니다.')};
   image.src=src;
  }
  for(const preset of presets){
   const src=portrait({role:'student',avatar:preset});
   const b=btn('','기본 캐릭터 선택',()=>display(src,preset),'thumb');
   b.dataset.preset=preset;b.append(pic(src,preset));wrap.append(b);
  }
  const image=node('input');image.type='file';image.accept='image/png,image/jpeg,image/webp';image.hidden=true;
  image.onchange=()=>{
   const file=image.files?.[0];if(!file)return;
   if(file.size>10*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type))return toast('Choose a JPEG, PNG or WebP up to 10 MB.','사진 형식과 크기를 확인하세요.');
   display(URL.createObjectURL(file),null);
  };
  wrap.append(btn('Photo','사진 업로드 · PNG, JPEG, WebP',()=>image.click()),image);
  const colors=node('div','bar');
  for(const [name,color] of [['Ink','#423535'],['Leaf','#497963'],['Rose','#c45256'],['Sky','#6094a7'],['Gold','#e9ae55'],['Cream','#f9e7c9']]){
   const b=btn('●',name,()=>{ink=color});b.style.color=color;b.setAttribute('aria-label',name);b.style.fontSize='21px';b.style.padding='1px 9px';colors.append(b);
  }
  colors.append(btn('Eraser','지우개',()=>ink=''),btn('Undo','실행 취소',()=>{
   const last=prev.pop();if(last){++version;ctx.putImageData(last[0],0,0);mark(last[1])}
  }),btn('Clear','처음부터 그리기',()=>{++version;snapshot();ctx.clearRect(0,0,240,240);mark(null)}));
  function stroke(e){
   if(!drawing)return;
   const b=picture.getBoundingClientRect();
   ctx.lineTo((e.clientX-b.left)*240/b.width,(e.clientY-b.top)*240/b.height);ctx.stroke();
  }
  picture.onpointerdown=e=>{
   ++version;snapshot();drawing=true;mark(null);picture.setPointerCapture(e.pointerId);
   ctx.lineCap=ctx.lineJoin='round';ctx.lineWidth=ink?6:18;ctx.strokeStyle=ink||'#fff';
   ctx.globalCompositeOperation=ink?'source-over':'destination-out';
   ctx.beginPath();stroke(e);stroke(e);
  };
  picture.onpointermove=stroke;
  picture.onlostpointercapture=()=>{drawing=false;ctx.globalCompositeOperation='source-over'};
  display(portrait(p),presets.includes(p.avatar)?p.avatar:undefined,true);
  body.append(wrap,picture,colors,node('p','micro','Draw your own or pick a picture. Only the small public portrait is uploaded when saved.','직접 그리거나 사진을 선택하세요. 저장할 때만 작은 공개용 캐릭터 이미지를 서버로 보냅니다.'));
  return ()=>{
   if(selected!==null)return selected;
   const bytes=ctx.getImageData(0,0,240,240).data;
   if(!bytes.some((v,i)=>i%4===3&&v>60)){toast('Add a drawing first.','캐릭터를 그려 주세요.');return false}
   const scaled=node('canvas');scaled.width=scaled.height=176;scaled.getContext('2d').drawImage(picture,0,0,176,176);
   return scaled.toDataURL('image/png');
  };
 }
 function shop(){
  const {xp,coins,drink}=state.personal;
  openPage('shop','Rewards & café','보상과 카페');
  const cafe=['cafe','stars'].includes(here()?.id);
  tools.append(btn('Character','캐릭터',profile));
  body.append(desc('Level '+level(xp)+'   ·   '+xp+' XP   ·   '+coins+' coins. Earn XP and coins once for each review, mission and make-up. Spending coins keeps your XP intact.',
   '레벨 '+level(xp)+' · '+coins+'코인. 단원별 복습, 미션, 보충 학습에 최초 1회씩 보상이 지급됩니다. 코인을 써도 XP는 유지됩니다.'));
  const acts=node('div','bar');
  for(const [name,ko,type,threshold] of [['Jump','점프','jump',60],['Dance','춤추기','dance',150]]){
   const b=btn(name+(xp<threshold?' · '+threshold+' XP':''),ko,()=>{if(send({type:'action',action:type}))close()},'solid');b.disabled=xp<threshold;acts.append(b);
  }
  body.append(acts,node('h3','heading line','The drinks menu','음료 메뉴'));
  if(!cafe)body.append(btn('Visit Lantern Café to order ↗','등불 카페로 이동해서 주문',()=>travel('cafe')));
  for(const [id,en,ko,x,cost] of drinks){
   const r=row(en,'Level '+level(x)+' · '+cost+' coins',ko,level(x)+'레벨 · '+cost+'코인');
   const choose=btn(drink===id?'In hand':xp<x?'Locked':'Order',drink===id?'이미 주문한 음료':xp<x?'아직 잠겨 있어요':'주문',()=>send({type:'buy',drink:id}),'solid');
   choose.disabled=!cafe||xp<x||coins<cost||drink===id;r.append(choose);body.append(r);
  }
 }
 return {profile,shop};
}
