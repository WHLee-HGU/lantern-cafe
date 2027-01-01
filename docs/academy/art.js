import {friends} from './friends.js';
// All three staff figures are cut from the same illustrated paper, with a
// different silhouette, uniform, and teaching prop for each appointment.
export const roles={professor:'Professor',ta1:'TA · 01',ta2:'TA · 02',student:'Student'};
export const titles={professor:'교수자',ta1:'조교 1',ta2:'조교 2',student:'학생'};
export const presets=['cat','bunny','dino','sprout','rice','puff',...Object.keys(friends)];
const outline='#503629';
const owl=`<path fill="#8c5339" d="M37 86 Q22 62 30 36 Q43 37 55 45 Q77 34 98 42 L122 34 Q128 57 113 82Z"/>
<path fill="#33584d" d="M48 104 Q31 119 20 158 L40 153 L34 166 Q72 176 118 164 L112 155 L133 159 Q121 119 103 103Z"/>
<path fill="#f5d9a4" d="M48 106L75 159 103 106"/>
<path fill="#b65745" d="M56 111L74 117 94 110 96 126 75 120 56 128Z"/>
<path fill="#b97846" d="M29 54 C10 119 64 117 79 114 C125 118 146 70 113 49 Q78 25 29 54"/>
<path fill="#ffe8bf" d="M76 68 C36 21 5 93 62 102 Q76 111 90 101 C145 91 113 26 76 68"/>
<g fill="#fff4d7" fill-opacity=".4" stroke-width="4"><circle cx="53" cy="77" r="17"/><circle cx="99" cy="77" r="17"/><path d="M69 76Q77 72 82 76"/></g>
<path fill="#f2b33c" d="M69 87L76 97 84 87 76 83Z"/>
<path fill="#254e48" d="M42 44L41 24 105 21 106 48 Q78 32 42 44Z"/>
<path fill="#32665b" d="M18 23L74 6 134 20 75 34Z"/>
<path fill="none" stroke="#dfab41" d="M76 19L125 23 128 48"/>
<path fill="#e6ae44" d="M128 42L121 58 136 57Z"/>
<g transform="rotate(-14 95 139)"><path fill="#aa5143" d="M66 127Q85 122 95 132 Q110 125 126 128L124 157Q107 153 94 160 Q77 154 64 155Z"/>
<path fill="#fff0c1" d="M68 123Q82 119 96 128 Q109 120 123 124L122 149Q105 147 95 154 Q82 148 68 150Z"/><path d="M95 129V154M73 132L88 134M101 133L116 130M73 139L85 140" stroke-width="1.5"/></g>
<path fill="#b97846" d="M41 117Q18 143 52 151L71 138Q55 138 53 124M117 140Q136 132 131 145L116 154Z"/>`;
const hare=`<path fill="#55748d" d="M46 103L27 159Q81 177 123 156L102 102Z"/>
<path fill="#f9ecd4" d="M49 66C5 5 55 -20 69 60L84 57C95 -13 136 1 104 65C172 144 -14 140 49 66Z"/>
<path fill="none" stroke="#dda589" stroke-width="6" d="M45 23L57 53M109 23L96 54"/>
<path fill="#86aa9a" d="M33 67Q53 38 105 53Q131 61 114 69Q78 54 33 67Z"/>
<path fill="#cc7660" d="M70 52Q77 39 85 52"/>
<path fill="#ffe6a8" d="M44 111Q72 121 106 110L103 124 68 129 63 156 48 150 56 126Z"/>
<path fill="#402c24" d="M70 90Q77 88 81 90L76 94Z"/><path fill="none" d="M67 95Q73 100 76 94Q81 101 85 95"/>
<g transform="rotate(23 99 139)"><rect x="80" y="115" width="38" height="44" rx="3" fill="#cf8b65"/><rect x="84" y="119" width="30" height="35" rx="1" fill="#ffefd1"/><path fill="#6e8272" d="M92 115H106V123H92Z"/><path d="M89 131L95 135 107 126 M90 144H107" fill="none"/></g>
<path fill="#fff5dd" d="M40 129Q31 148 52 146Q64 135 54 130M111 133Q130 133 117 150Q102 154 111 133Z"/>
<path d="M43 146L69 106" stroke="#8b432f" stroke-width="7"/><path d="M43 145L68 107" stroke="#f3c470" stroke-width="3"/>`;
const fox=`<path fill="#c27243" d="M106 122Q116 109 143 105Q153 148 110 154Z"/><path fill="#fdeace" d="M140 126L133 120 131 126 121 114 143 105Z"/>
<path fill="#8b4b59" d="M46 106L29 157Q75 174 119 158L104 105Z"/>
<path fill="#d3814e" d="M29 69L24 19Q55 19 62 48L91 48Q107 21 128 20L121 70L136 89L123 90L130 97Q80 136 21 95L32 91 18 87Z"/>
<path fill="#8c483b" d="M36 55L33 33 53 48Z M99 50L118 33 114 56Z"/>
<path fill="#fff1d7" d="M22 93Q48 79 75 93Q105 81 129 94Q75 132 22 93Z"/>
<path fill="#392c31" d="M68 93Q75 90 82 93L75 99Z"/>
<path fill="#526b58" d="M42 57Q58 17 102 39Q116 43 110 59Q74 62 42 57Z"/>
<path fill="#314e42" d="M46 55Q86 48 119 56Q97 69 46 55Z"/>
<path fill="#e9b85b" d="M72 36L68 29Q76 23 82 30L79 37Z"/>
<path stroke="#f7d4a3" stroke-width="6" d="M46 120L95 156"/>
<circle cx="92" cy="134" r="22" fill="#dba04b"/><circle cx="92" cy="134" r="17" fill="#f9efd7"/>
<path fill="#b9423b" d="M83 146L88 130 103 121 96 137Z"/>
<path fill="#f3c08c" d="M55 137Q44 130 39 141Q34 154 54 154L70 146Z M111 130Q132 123 121 143Q112 150 108 143Z"/>`;
function figure(role,body){
 const eyes=role==='professor'?[54,98,78]:[55,97,81];
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="450" height="540" viewBox="0 0 150 180">
 <defs><g id="character" stroke="${outline}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="55" cy="168" rx="13" ry="6" fill="#c78a48"/><ellipse cx="94" cy="168" rx="13" ry="6" fill="#c78a48"/>${body}
 ${eyes.slice(0,2).map(x=>`<ellipse cx="${x}" cy="${eyes[2]}" rx="4.1" ry="5.6" fill="#392c31" stroke="none"/><circle cx="${x+1}" cy="${eyes[2]-2}" r="1.7" stroke="none" fill="white"/>`).join('')}
 <g fill="#e38367" opacity=".55" stroke="none"><ellipse cx="41" cy="92" rx="7" ry="3.5"/><ellipse cx="111" cy="92" rx="7" ry="3.5"/></g></g></defs>
 <use href="#character"/></svg>`;
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
const staff={professor:figure('professor',owl),ta1:figure('ta1',hare),ta2:figure('ta2',fox)};
export function portrait(p){
 if(staff[p.role]&&(!p.avatar||p.avatar==='staff'))return staff[p.role];
 if(p.avatar?.startsWith('data:image/png;base64,'))return p.avatar;
 if(Object.hasOwn(friends,p.avatar))return friends[p.avatar];
 return '../avatars/'+(presets.includes(p.avatar)?p.avatar:'cat')+'.png';
}
// Add a hand-inked headset without changing the student's source picture.
export function sticker(p,pic){
 const sheet=document.createElement('canvas'); sheet.width=360;sheet.height=420;
 const g=sheet.getContext('2d',{willReadFrequently:true});
 const scale=360/Math.max(pic.naturalWidth,pic.naturalHeight);
 g.drawImage(pic,0,0,pic.naturalWidth*scale,pic.naturalHeight*scale);
 const pixels=g.getImageData(0,0,360,360).data;
 let x=360,y=360,r=0,b=0;
 for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>60){
  const u=(i/4)%360,v=Math.floor(i/1440);
  x=Math.min(u,x);y=Math.min(v,y);r=Math.max(u,r);b=Math.max(v,b);
 }
 if(r<=x||b<=y)return sheet;
 const zoom=Math.min(292/(r-x+1),362/(b-y+1)),w=(r-x+1)*zoom,h=(b-y+1)*zoom;
 const art=document.createElement('canvas');art.width=360;art.height=420;
 const c=art.getContext('2d');c.translate(180,412-h);
 c.shadowColor='#fff2d5';c.shadowBlur=4;
 c.drawImage(sheet,x,y,r-x+1,b-y+1,-w/2,0,w,h);c.shadowBlur=0;
 if(p.drink){
  c.save();c.translate(Math.min(w*.38,100),h*.77);
  const scale=Math.min(1,w/180,h/170);c.scale(scale,scale);drawCup(c,p.drink);c.restore();
 }
 if(p.mode==='focus'){
  c.translate(0,h*(p.role==='ta1'&&p.avatar==='staff'?.5:.41));c.scale(Math.min(1,w/256),Math.min(1,h/300));
  c.lineCap='round';
  for(const [color,width] of [['#2e2a36',18],['#425264',11],['#9ba2a6',3]]){
   c.beginPath();c.moveTo(-120,4);c.bezierCurveTo(-132,-166,132,-166,120,4);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  for(const sign of [-1,1]){
   c.save();c.translate(sign*116,4);c.rotate(sign*-.21);
   c.fillStyle='#405668';c.strokeStyle='#352b30';c.lineWidth=6;c.beginPath();c.roundRect(-19,-35,38,72,15);c.fill();c.stroke();
   c.fillStyle='#ecc16d';c.beginPath();c.arc(0,0,11,0,Math.PI*2);c.fill();c.restore();
  }
 }
 return art;
}
// Reuse the hand-painted menu icon on the cutout in the world.
export function drawCup(c,drink){
 const [body,foam,liquid]=({
  tea:['#87b5a3','#fff1c5','#bd7337'],latte:['#d48665','#fff2d6','#c28356'],
  soda:['#80c4ce','#e8fff2','#51909c'],cocoa:['#bf6a70','#fad8bb','#734438'],
  milky:['#9a93c7','#fff5cd','#d8cdff']
 })[drink]||['#94bb96','#fff8d9','#a36947'];
 c.save();c.lineJoin=c.lineCap='round';c.lineWidth=6;c.strokeStyle='#54382e';
 const curve=(x,y,w,h,fill,edge=true)=>{
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(edge)c.stroke();
 };
 if(drink==='soda'){
  c.beginPath();c.moveTo(6,-4);c.lineTo(20,-54);c.lineTo(39,-60);c.strokeStyle='#437669';c.lineWidth=9;c.stroke();
  c.strokeStyle='#54382e';c.lineWidth=6;
 }else{
  c.beginPath();c.moveTo(32,-5);c.bezierCurveTo(76,-22,64,26,36,25);c.lineWidth=17;c.stroke();
  c.lineWidth=6;c.strokeStyle=body;c.stroke();c.strokeStyle='#54382e';
  for(const x of [-12,9]){
   c.beginPath();c.moveTo(x,-36);c.bezierCurveTo(x+8,-45,x-11,-49,x+2,-59);
   c.strokeStyle='#fff9e2';c.lineWidth=5;c.stroke();c.strokeStyle='#54382e';c.lineWidth=6;
  }
 }
 c.beginPath();c.moveTo(-44,-16);c.lineTo(-36,22);c.bezierCurveTo(-30,52,29,52,36,22);c.lineTo(44,-16);c.closePath();c.fillStyle=body;c.fill();c.stroke();
 curve(0,-15,44,15,foam);curve(0,-13,36,9,liquid,false);
 if(drink==='tea'){
  c.save();c.translate(-5,-14);c.rotate(-.35);curve(0,0,12,5,'#8fbd73',false);c.restore();
 }else if(drink==='soda'){
  curve(-25,-21,14,14,'#f2ca60');curve(-25,-21,9,9,foam,false);
 }else for(const s of [-1,1])curve(s*6,-14,9,5,foam,false);
 c.fillStyle=foam;c.beginPath();
 for(let i=0;i<10;i++){
  const r=i%2?6:14,ang=i*Math.PI/5;
  c.lineTo(r*Math.sin(ang),17-r*Math.cos(ang));
 }
 c.fill();c.restore();
}
