import {node,btn,tools,body,openPage,page,toast,close,pic,panel} from './ui.js';
import {units} from './lessons.js?v=13';
import {companions,companionSrc} from './keepsake-art.js';
import {canFind,habitats,isCompanion,collectionBonus} from './companion-rules.js';
import {distance} from './valley.js';

const total=habitats.length,number=i=>String(i).padStart(2,'0');
const art=i=>pic(companionSrc(i),companions[i].name);
const unitTag=i=>node('span','album-topic',number(i)+' · '+units[i].title,number(i)+' · '+units[i].ko);

export function makeAlbum({state,me,send,relocate,study,flat}){
 let selected,filter='all',scroll=0,pending;
 const found=()=>state.personal?.collection||[];
 const staff=()=>me()?.role!=='student';
 const released=i=>staff()||state.open.includes(i);
 const available=i=>!!me()&&!found().includes(i)&&canFind(i,state.personal?.journal,state.open,staff());
 const nearby=p=>!p?.seat&&!state.quest&&habitats.find(h=>distance(p,h)<2.55&&available(h.unit));
 function collect(h){
  const p=me();
  if(!p||pending||nearby(p)!==h)return;
  // Send the final step even if the regular position update is still throttled.
  if(send({type:'move',x:p.x,z:p.z,dir:p.dir})&&send({type:'collect',unit:h.unit})){
   pending=setTimeout(reset,5000);
  }
 }
 function reset(){clearTimeout(pending);pending=null}
 function follow(h){
  if(!available(h.unit))return;
  close();
  relocate({x:h.startX,z:h.z+(flat() ? .35 : h.approach),dir:1});
  toast(flat()?'Select Meet.':'Walk closer, then select Meet or press E.','가까이에서 Meet 또는 E 키를 눌러요.');
 }
 function open(){
  filter='all';scroll=0;render();
 }
 function render(){
  openPage('album','Companion album','알고리즘 친구 도감');
  const n=found().length,active=state.personal.companion,ready=habitats.filter(h=>available(h.unit)).length;
  const hero=node('section','album-cover');
  const artId=isCompanion(active)?active:found().at(-1)??0;
  const cover=btn('',companions[artId].ko+' 살펴보기',()=>card(artId),'cover-art');
  cover.append(art(artId));
  const copy=node('div'),track=node('div','album-track'),ink=node('div');
  ink.style.width=n*100/total+'%';track.append(ink);
  copy.append(node('strong','',n+' / '+total+' friends',total+'명 중 '+n+'명을 만났어요.'),track,
   node('span','',staff()?'Staff preview · All habitats open':state.personal.albumComplete?'Album complete · +'+collectionBonus+' XP earned':'Meet all '+total+' for +'+collectionBonus+' XP',
    staff()?'교직원은 모든 친구를 미리 만날 수 있습니다.':state.personal.albumComplete?'도감 완성 보상을 받았습니다.':'모든 친구를 만나면 한 번만 '+collectionBonus+' XP를 받아요.'));
  hero.append(cover,copy);
  if(isCompanion(active))hero.append(btn('Walking with '+companions[active].name,companions[active].ko+'와 산책 중',()=>card(active)));
  else if(ready)hero.append(btn('First clue','만날 수 있는 친구의 단서',()=>card(habitats.find(h=>available(h.unit)).unit)));
  body.append(hero);
  const filters=node('div','album-tabs');
  for(const [key,en,ko] of [['all','All '+total,'모든 친구'],['ready','Ready '+ready,'지금 만날 수 있는 친구'],['met','Met '+n,'이미 만난 친구']]){
   const b=btn(en,ko,()=>{filter=key;scroll=0;render()});
   b.setAttribute('aria-pressed',String(filter===key));filters.append(b);
  }
  body.append(filters);
  const grid=node('div','album-grid');
  for(const {unit:i} of habitats){
   const met=found().includes(i),ready=available(i),walking=active===i;
   if(filter==='met'&&!met||filter==='ready'&&!ready)continue;
   const c=companions[i],status=walking?'Together':met?'Met':ready?'Ready':released(i)?'Study':'Later';
   const b=btn('',c.ko+' · '+units[i].ko+' · '+(walking?'산책 중':met?'만난 친구':ready?'단서 보기':released(i)?'공부하면 나타나요':'단원 공개 후 만나요'),()=>card(i),
    'album-stamp '+(walking?'walking':met?'met':ready?'ready':'sleeping'));
   b.setAttribute('aria-label',number(i)+' '+c.name+' · '+status+' · '+units[i].title);
   const head=node('span','stamp-head');
   head.append(node('span','',number(i)),node('span','stamp-state',status));
   b.append(head,art(i),node('strong','',c.name),node('span','stamp-course',units[i].title));grid.append(b);
  }
  body.append(grid);
  if(!grid.childElementCount)body.append(node('p','callout',filter==='met'?'Choose Ready to find your first friend.':'A new friend appears after a unit review, mission or 3D quest.','단원의 복습, 미션, 3D 퀘스트 중 하나를 완료하면 새 친구가 나타나요.'));
  body.scrollTop=scroll;
 }
 function card(i,fresh=false){
  if(page('album'))scroll=body.scrollTop;
  selected=i;
  const c=companions[i],h=habitats[i],met=found().includes(i),ready=available(i),walking=state.personal.companion===i;
  const complete=fresh&&state.personal.albumComplete;
  openPage('companion',complete?'Album complete!':fresh?'A new friend!':c.name,complete?'도감을 완성했어요!':fresh?'새 친구를 만났어요!':c.ko);
  tools.append(btn('Album','도감 목록',()=>{if(fresh&&filter==='ready')filter='all';render()}));
  const stage=node('div','album-stage'+(fresh?' arrival':'')+(met||ready?'':' sleeping'));
  stage.append(art(i),node('h3','',c.name,c.ko),unitTag(i));body.append(stage);
  const text=node('div','album-story');
  if(complete)text.append(node('strong','album-prize','✦  +'+collectionBonus+' XP  ✦','도감 완성 보상'));
  if(met||ready)text.append(node('p','',c.story,c.storyKo));
  const bar=node('div','album-actions');
  if(met){
   bar.append(btn(walking?'Walk alone':'Walk together',walking?'동행을 마칩니다.':'이 친구가 캐릭터 옆을 따라다녀요. 다른 사람에게도 보여요.',()=>{
    if(send({type:'companion',unit:walking?null:i}))close();
   },'solid'),btn('Explore','월드로 돌아가기',close));
  }else if(ready){
   text.append(node('strong','',h.clue,h.ko));
   bar.append(btn(me().seat?'Stand & follow clue':'Follow clue','근처까지 이동해요. 다가가서 Meet 또는 E 키를 눌러요.',()=>follow(h),'solid'));
  }else if(released(i)){
   text.append(node('strong','','Finish this unit’s review, mission or 3D quest to reveal the clue.','이 단원의 복습, 미션, 3D 퀘스트 중 하나를 완료하면 단서가 보여요.'));
   bar.append(btn('Open lab','이 단원 학습하기',()=>study.openLab(i),'solid'));
  }else text.append(node('strong','','This friend is asleep until the unit opens.','이 단원이 공개된 후에 만날 수 있어요.'));
  body.append(text,bar);
 }
 function newlyReady(before){
  const h=habitats.find(({unit:i})=>available(i)&&!canFind(i,before?.journal,state.open,staff()));
  return h&&companions[h.unit];
 }
 function refresh(before){
  const i=before&&found().find(k=>!before.collection?.includes(k));
  if(isCompanion(i)){
   reset();
   if(!panel.open&&!state.quest){filter='all';scroll=0;card(i,true);return}
   toast(companions[i].name+' joined your album!',companions[i].ko+'를 도감에 추가했어요.');
  }
  if(page('album')){scroll=body.scrollTop;render()}
  else if(page('companion'))card(selected);
 }
 return {open,refresh,reset,available,nearby,collect,newlyReady};
}
