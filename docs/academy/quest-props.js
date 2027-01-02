import * as T from '../vendor/three.module.min.js';

const gold=0xf4b75d,cream=0xffe6af,pine=0x397765,red=0xd16549,wood=0x784836,ink=0x3a3746;
const hues=[0xd48058,0x529b8c,0x8067a6,0xd9ab5d,0x6b89b1,0xc16b78,0x95ae6c];
const tau=2*Math.PI;
export function props(root,{unit:i,site,screen,label,reduced}){
 const stage=new T.Group();root.add(stage);
 const geometry={
  box:new T.BoxGeometry(),disc:new T.CylinderGeometry(1,1,1,12),bud:new T.IcosahedronGeometry(1),
  gem:new T.OctahedronGeometry(1),ball:new T.SphereGeometry(1,12,8),ring:new T.TorusGeometry(1,.14,6,16),
  cone:new T.ConeGeometry(1,1,8),cup:new T.CylinderGeometry(1,.72,1,12)
 };
 const paints=new Map(),pieces=[],lines=[];
 function paint(c){
  if(!paints.has(c))paints.set(c,new T.MeshLambertMaterial({color:c,flatShading:true}));
  return paints.get(c);
 }
 function add(g,k,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const o=new T.Mesh(geometry[k],paint(c));
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);g.add(o);return o;
 }
 const tile=(g,...args)=>add(g,'box',...args);
 const disc=(g,c,y,r,h)=>add(g,'disc',c,0,y,0,r,h,r);
 const dot=(g,c,x,y,z,r)=>add(g,'ball',c,x,y,z,r,r,r);
 const hoop=(g,c,x,y,z,r,rx=0)=>add(g,'ring',c,x,y,z,r,r,r,rx);
 const group=(parent,x=0,y=0,z=0)=>{
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
 };
 function crystal(g,c,x=0,y=.65,z=0,r=.52){
  add(g,'gem',c,x,y,z,r,r*1.5,r,0,.48);
  add(g,'gem',cream,x-r*.27,y+r*.48,z+r*.29,.064,.21,.06,0,0,-.37);
 }
 function book(g,c){
  tile(g,cream,0,.32,0,1.06,.36,.8);
  for(const y of [.11,.53])tile(g,c,0,y,0,1.22,.10,.93);
  tile(g,c,-.55,.32,0,.16,.46,.9);
  tile(g,gold,.31,.59,0,.105,.022,.92);
  tile(g,gold,-.11,.59,0,.23,.027,.23,0,.78);
  tile(g,red,.12,.35,.48,.13,.04,.25);
  g.rotation.y=-.17;
 }
 function object(p,base,g){
  const id=p.id,c=hues[id%7];
  if(i===0||i===1||i===4){
   book(g,i===1&&p.label==='12'?red:c);
   if(i===1)tile(base,wood,0,.02,0,2.5,.12,1.36);
  }else if(i===3||i===19){
   const stripe=i===19&&p.label==='5'?red:id<4?pine:0x8965a4;
   add(g,'bud',0xf3cc8c,0,.54,0,.58,.56,.5);
   add(g,'cup',0xe1ad72,0,1,0,.25,.31,.22);
   disc(g,stripe,.88,.235,.1);
   tile(g,stripe,0,.52,.42,.24,.24,.055,0,0,.78);
   dot(g,gold,0,.52,.46,.06);
   if(i===19)tile(base,wood,0,.01,0,2.48,.09,1.45);
  }else if(i===9&&id===6){
   for(const x of [-.62,.62])for(const z of [-.41,.41]){
    add(g,'disc',ink,x,.29,z,.27,.18,.27,0,0,Math.PI/2);
    add(g,'disc',gold,x*1.17,.29,z,.13,.08,.13,0,0,Math.PI/2);
   }
   tile(g,wood,0,.6,0,1.5,.5,1.24);
   for(const z of [-.65,.65]){
    tile(g,ink,0,.89,z,1.68,.17,.11);
    for(const x of [-.51,.51])tile(g,gold,x,.68,z,.13,.42,.13);
   }
   for(const x of [-.77,.77])tile(g,ink,x,.89,0,.14,.17,1.35);
  }else if(i===9&&id>=4){
   tile(base,ink,0,.16,0,1.37,.33,.88);tile(base,gold,0,.34,0,1.15,.08,.73);
   g.position.y=.4;
   disc(g,ink,.38,.09,.91);
   tile(g,red,0,.85,0,.83,.24,.25);
  }else if(i===9||i===18){
   const r=i===18?.31+Number(p.label)*.022:.54;
   disc(base,ink,.1,.71,.22);disc(base,gold,.22,.56,.055);
   crystal(g,i===9?[0xffb438,0xff8c30,0xaf90ff,0x65decf][id]:p.label==='2'?0xf8a45e:0x58e0cb,0,r+.21,0,r);
  }else if(i===2){
   disc(base,wood,.1,.72,.2);
   disc(base,0x839757,.2,.62,.12);
   disc(g,pine,.47,.08,.67);
   for(let k=0;k<6;k++){
    const a=tau*k/6;
    add(g,'bud',c,.32*Math.cos(a),.86,.32*Math.sin(a),.31,.17,.31);
   }
   dot(g,cream,0,1,0,.24);
   for(const x of [-1,1])add(g,'bud',pine,x*.21,.46,0,.34,.13,.16,0,0,x*.46);
  }else if(i===5){
   disc(base,wood,.1,.67,.2);disc(base,gold,.27,.22,.24);
   hoop(g,gold,0,.86,0,.55,-.35);
   add(g,'ball',id<2?0x70bfbd:0x8e91db,0,.86,0,.52,.52,.16,-.35);
   dot(g,cream,-.14,1.04,.14,.11);
  }else if(i===6){
   for(let n=0;n<2;n++)add(g,'gem',n?cream:gold,0,.86,0,.23,.81,.28,0,0,n*Math.PI*.5);
   hoop(g,c,0,.86,0,.56,-.41);
  }else if(i===8||i===7){
   tile(base,wood,0,.07,0,1.48,.17,.88);
   for(const x of [-.58,.58])tile(base,wood,x,.67,0,.13,1.2,.15);
   tile(base,c,0,1.31,0,1.49,.18,.29);
   disc(g,ink,1.15,.1,.27);
   add(g,'cone',gold,0,.86,0,.48,.82,.48);
   disc(g,gold,.5,.51,.1);dot(g,red,0,.4,0,.15);
  }else if(i===13){
   tile(base,wood,0,.08,0,1.26,.13,.9);
   if(id===2){
    tile(g,red,0,.89,0,.26,.84,.22);tile(g,gold,0,1.34,0,.26,.26,.2,0,0,.79);
   }else if(id===1||id===3){
    for(const x of [-.28,.28]){
     tile(g,c,x,.34,.14,.42,.32,.73);
     tile(g,c,x,.49,-.07,.38,id===1?.89:.43,.33);
     tile(g,cream,x,id===1?.9:.72,-.07,.4,.15,.36);
    }
   }else{
    tile(g,c,0,.77,0,.85,1,.48);
    for(const x of [-1,1])tile(g,c,x*.53,1.04,0,.38,.54,.38,0,0,x*.55);
    for(const y of [.61,.91,1.17])dot(g,gold,0,y,.26,.045);
    tile(g,cream,0,1.28,0,.35,.12,.46);
   }
  }else if(site==='rail'){
   tile(g,cream,0,.52,0,1.13,.93,.92);
   tile(g,c,0,1.09,0,1.42,.28,1.14);
   tile(g,pine,0,.42,.47,.36,.73,.07);
   for(const x of [-.38,.38])tile(g,wood,x,.67,.48,.23,.31,.09);
   disc(g,gold,1.27,.13,.21);
  }else if(i===20){
   if(id===6){
    tile(g,wood,0,.49,0,3.47,.94,1.22);tile(g,cream,0,1,0,3.7,.14,1.44);
    tile(g,pine,0,.57,.64,3.44,.55,.07);
   }else{
    disc(g,cream,.14,.68,.12);
    add(g,'cup',c,0,.51,0,.45,.68,.45);disc(g,wood,.84,.4,.04);
    hoop(g,c,.47,.54,0,.21);dot(g,cream,.02,.79,0,.19);
   }
  }else if(site==='woods'){
   disc(base,wood,.3,.65,.56);disc(base,0xd3a674,.59,.59,.06);
   hoop(base,wood,0,.63,0,.42,Math.PI/2);
   disc(g,cream,.83,.14,.47);
   add(g,'ball',id%2?0xcc764e:0xe4a548,0,1.1,0,.51,.28,.51);
   for(const x of [-.21,.17])dot(g,cream,x,1.29,.15,.086);
  }else{
   if(site==='lake'){
    disc(base,0x8c867e,-.13,1.15,.38);
    disc(base,0x95ae6e,.06,1.05,.115);
   }
   disc(g,wood,.21,.44,.24);
   disc(g,cream,.68,.32,.7);
   for(const x of [-.26,.26])for(const z of [-.18,.18])tile(g,pine,x,.7,z,.07,.73,.07);
   add(g,'cone',pine,0,1.17,0,.54,.42,.54);dot(g,gold,0,1.39,0,.09);
  }
 }
 let current,board,start,gesture;
 function endDrag(){
  gesture?.line?.remove();gesture=null;
 }
 function draggable(tag,id){
  tag.dataset.drag='yes';
  let suppress=false;
  tag.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||board.done)return;
   suppress=false;endDrag();
   tag.setPointerCapture(e.pointerId);
   gesture={id,board,x:e.clientX,y:e.clientY};
  };
  tag.onpointermove=e=>{
   if(!gesture||gesture.id!==id||!e.isPrimary)return;
   const {x,y}=gesture,dx=e.clientX-x,dy=e.clientY-y;
   if(!gesture.line&&Math.hypot(dx,dy)<9)return;
   suppress=true;
   const line=gesture.line??=label('questThread');
   line.style.cssText='left:'+x+'px;top:'+y+'px;width:'+Math.hypot(dx,dy)+'px;transform:rotate('+Math.atan2(dy,dx)+'rad)';
  };
  tag.onpointercancel=endDrag;
  tag.onpointerup=e=>{
   if(!gesture||gesture.id!==id)return;
   if(gesture.line&&gesture.board===board){
    const hit=document.elementFromPoint(e.clientX,e.clientY);
    const other=pieces.findIndex(p=>p.tag===hit);
    if(other>=0&&other!==id)current.connect(id,other);
   }
   endDrag();
  };
  tag.onclick=e=>{
   if(!suppress||!e?.detail)current?.choose(id);
   suppress=false;
  };
 }
 const platform=group(stage);
 function connect(a,b,lit){
  const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
  const g=group(platform,(a.x+b.x)/2,0,(a.z+b.z)/2);g.rotation.y=-Math.atan2(dz,dx);
  if(site==='lake'||site==='rail'){
   const n=Math.ceil(len/.46);
   for(let k=0;k<n;k++)tile(g,site==='lake'?0xc08b55:wood,((k+.5)/n-.5)*len,.033,0,len/n*.88,.1,1.03);
   for(const z of [-.39,.39])tile(g,lit?gold:ink,0,.094,z,len,.093,.1);
  }else tile(g,lit?gold:wood,0,.045,0,len,.075,.18);
  const glow=tile(g,0xffcc70,0,.135,0,len,.044,.18);
  glow.visible=!!lit;lines.push({g,glow});
 }
 function setup(q){
  if(i===0||i===4){
   tile(platform,wood,0,.36,0,7.52,.3,1.32);
   for(const x of [-3.6,3.6])tile(platform,gold,x,.59,0,.15,.94,1.4);
  }
  if(i===5){
   tile(platform,wood,0,.23,4,6.1,.39,1.7);
   tile(platform,gold,0,.44,4,5.74,.12,.63);
   for(const x of [-2,-.65,.65,2])disc(group(platform,x,.49,4),ink,.03,.46,.08);
  }
  q.board.links.forEach(([u,v,l])=>connect(q.board.pads[u],q.board.pads[v],l));
  for(const p of q.board.pads){
   const base=group(stage,p.x,0,p.z),item=group(base);
   object(p,base,item);
   const halo=hoop(base,gold,0,.15,0,.75,Math.PI/2);
   const tag=label('rune');
   tag.setAttribute('role','button');tag.tabIndex=0;
   tag.onclick=()=>current?.choose(p.id);
   if([1,6,8,15,18].includes(i))draggable(tag,p.id);
   tag.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tag.onclick()}};
   pieces.push({base,item,halo,tag,x:p.x,z:p.z});
  }
 }
 function refresh(q,ms){
  const old=board;
  board=q.board;start=ms;
  if(!old)setup(q);
  const swapping=i===1||i===18||i===19;
  const previousItems=swapping&&old&&pieces.map(o=>o.item);
  board.pads.forEach(p=>{
   const o=pieces[p.id],prev=old?.pads[swapping?old.pads.findIndex(j=>j.label===p.label):p.id];
   if(previousItems&&prev){
    o.item=previousItems[prev.id];o.base.add(o.item);
   }
   o.x=prev?.x??p.x;o.z=prev?.z??p.z;
   o.hop=!!prev&&(o.x!==p.x||o.z!==p.z||(!prev.lit&&p.lit));
   const {tag}=o;
   tag.textContent=p.label;tag.className='rune'+(p.lit?' lit':'');
   tag.dataset.active=p.active?'yes':'no';
   tag.dataset.compact=i===3&&p.lit?'yes':'no';
   tag.dataset.belt=i===3&&!p.lit?(p.id<4?'left':'right'):'';
   tag.dataset.long=p.label.length>6?'yes':'no';
   tag.dataset.ko=(p.lit?'완료 · ':'선택 · ')+p.label;
   tag.setAttribute('aria-label',p.label+(p.lit?' · done':''));
  });
  board.links.forEach(([u,v,lit],k)=>{
   const pass=board.path.some((n,j)=>j>0&&((n===u&&board.path[j-1]===v)||(n===v&&board.path[j-1]===u)));
   lines[k].glow.visible=board.path.length>1?pass:!!lit;
  });
 }
 function tick(time,q,ms){
  current=q;if(q.board!==board)refresh(q,ms);
  const f=reduced?1:Math.min(1,(ms-start)/465),s=f*f*(3-2*f);
  for(const p of board.pads){
   const {tag,base,item,halo,x,z,hop}=pieces[p.id];
   const target=q.target===p,miss=q.error?.id===p.id&&ms-q.error.at<590;
   const arc=hop?Math.sin(f*Math.PI):0;
   if(i!==1&&i!==18&&i!==19)base.position.set(x+(p.x-x)*s,.68*arc,z+(p.z-z)*s);
   const carrying=q.hand===p.id&&board.cargo;
   if(carrying)item.position.set(q.actor.x-p.x+.68,.97,q.actor.z-p.z);
   else if((i===9||i===20)&&p.id!==6&&(i===20||p.id<4)){
    const place=q.h.indexOf(p.id);
    if(place>=0){
     const dx=i===9?(place-.5)*.64:(place-2.5)*.56;
     item.position.set(dx-p.x,i===9?.79:1.04,3.75-p.z);
     item.scale.setScalar(i===9?.72:.42);
    }else{item.position.set(0,0,0);item.scale.setScalar(1)}
   }else if(i===9&&p.id!==6)item.rotation.x=p.lit?-.88:.65;
   else if(i===0||i===4||i===5){
    const slot=q.h.indexOf(p.id);
    const t=slot<0?0:hop?s:1;
    item.position.set(((slot-(i===5?1.5:2.5))*(i===5?1.33:1.16)-p.x)*t,.53*t,((i===5?4:0)-p.z)*t);
    item.scale.setScalar(1-.16*t);
   }
   else if(i===2)item.scale.setScalar(p.lit?1+.38*arc:.42);
   else if(i===3)item.scale.setScalar(p.lit?.74:1);
   else if(i===6)item.rotation.y=time*.47;
   else if(i===8||i===7){item.rotation.z=arc*.48;item.visible=i!==8||p.id!==3||q.h.length>=2}
   else if(i===13)item.scale.setScalar(p.lit?.58:1);
   else if(i===1||i===18||i===19){
    item.position.set((x-p.x)*(1-s),.87*arc+(p.active?.2+.08*Math.sin(time*3):0),(z-p.z)*(1-s)+arc*(x>p.x?.42:-.42));
   }
   halo.visible=!!(p.lit||p.active||target||miss);
   halo.material=paint(miss?red:target||p.active?0xffd16f:0x6ac99b);
   halo.scale.setScalar(.76+(target?.08*Math.sin(time*7):0));
   tag.dataset.warn=miss?'yes':'no';
   tag.dataset.moving=target?'yes':'no';
   if(i===3&&!p.lit)screen(tag,p.x+Math.sign(p.x)*1.32,.18,p.z);
   else screen(tag,p.x,1.63,p.z);
  }
 }
 return {tick,remove(){endDrag();for(const {tag} of pieces)tag.remove();stage.removeFromParent();for(const geo of Object.values(geometry))geo.dispose();for(const mat of paints.values())mat.dispose()}};
}
