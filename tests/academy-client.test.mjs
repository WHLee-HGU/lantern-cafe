import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {units} from '../docs/academy/lessons.js';
import {available,threshold} from '../docs/academy/districts.js';
import {sites} from '../docs/academy/land-map.js';
import {portrait} from '../docs/academy/art.js';

test('staff portraits are distinct, and a closed topic never seals a café or the library',()=>{
 const staff=['professor','ta1','ta2'].map(role=>portrait({role,avatar:'staff'}));
 assert.equal(new Set(staff).size,3);
 assert.ok(staff.every(pic=>pic.startsWith('data:image/svg+xml')));
 const avatars=['cat','bunny','dino','sprout','rice','puff','fox','otter','owl','bear'];
 assert.equal(new Set(avatars.map(avatar=>portrait({role:'student',avatar}))).size,10);
 for(const role of ['professor','ta1','ta2']){
  assert.ok(staff.includes(portrait({role})));
  for(const avatar of [...avatars,'data:image/png;base64,QUJD']){
   assert.equal(portrait({role,avatar}),portrait({role:'student',avatar}));
  }
 }
 assert.ok(!staff.includes(portrait({role:'student',avatar:'staff'})));
 const lessons=new Set(['academy']),access=id=>available(id,lessons);
 for(const s of sites){
  const free=['cafe','stars','library','academy','rail','lake'].includes(s.id);
  assert.equal(access(s.id),free);
  assert.equal(!threshold(s.x,s.z,access),free);
 }
 lessons.add(units[11].site);
 assert.equal(threshold(36,-25,access),null);
});

test('the published academy and legacy demo do not load the AI entry points',()=>{
 for(const file of ['academy/index.html','index.html',...['example','dp','routes','merge','wall'].map(t=>'materials/'+t+'.html')]){
  const html=readFileSync(new URL('../docs/'+file,import.meta.url),'utf8');
  assert.doesNotMatch(html,/ask\.js|ask\.css|AI에게|Ask AI/i);
 }
});

// Exercise the real client state transitions entirely in memory, without
// a network, a browser, WebGL, personal data, or a provisioned classroom.
class Node {
 constructor(tag='div'){
  this.tag=tag;this.children=[];this.attrs={};this.dataset={};this.style={};this.className='';
  this.classList={toggle(){},add(){},contains:cl=>cl===this.className};
 }
 get firstElementChild(){return this.children[0]}
 get firstChild(){return this.children[0]}
 get childNodes(){return this.children}
 append(...items){for(const n of items)if(n instanceof Node){this.children.push(n);n.parent=this}}
 prepend(...items){this.children.unshift(...items)}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this)}
 replaceChildren(...kids){this.children=[];this.append(...kids)}
 get isConnected(){return true}
 setAttribute(k,v){this.attrs[k]=''+v}
 getAttribute(k){return this.attrs[k]}
 addEventListener(t,f){this['on'+t]=f}
 querySelector(q){return this.querySelectorAll(q)[0]}
 querySelectorAll(q){return this.children.flatMap(n=>[...((n.tag===q||n.className===q.slice(1))?[n]:[]),...n.querySelectorAll(q)])}
 get innerHTML(){return this._html}
 set innerHTML(value){
  this._html=value;this.replaceChildren();const stack=[this];
  for(const [,close,tag,cl] of value.matchAll(/<(\/?)(div|button)\b(?: class="([^"]*)")?[^>]*>/g)){
   if(close)stack.pop();
   else{const n=new Node(tag);n.className=cl||'';stack.at(-1).append(n);stack.push(n)}
  }
 }
 showModal(){this.open=true}
 close(){this.closed=(this.closed||0)+1;this.open=false;this.onclose?.()}
 click(){if(!this.disabled)this.onclick?.()}
 button(name){return this.querySelectorAll('button').find(n=>n.textContent===name||n.attrs['aria-label']===name)}
}
test('live before release, reconnection, travel, mission, reflection, seat and staff role transitions',async t=>{
 const html=readFileSync(new URL('../docs/academy/index.html',import.meta.url),'utf8');
 const ids=Object.fromEntries([...html.matchAll(/<(\w+)[^>]* id="(\w+)"/g)].map(([,tag,id])=>[id,new Node(tag)]));
 const {access,body,tools,panel,dock,joinTabs}=ids;
 joinTabs.append(new Node('button'),new Node('button'));
 ids.self.append(new Node('img'),new Node('strong'),new Node('small'));
 access.elements={password:{}};access.reset=()=>{};
 const doc=new Node();doc.getElementById=k=>ids[k];doc.body=new Node();doc.createElement=tag=>new Node(tag);doc.createElementNS=(_,tag)=>new Node(tag);
 doc.dispatchEvent=event=>doc['on'+event.type]?.(event);
 let ws,sound,requested;
 class Audio{
  constructor(){sound=this;this.paused=true;this.currentTime=0}
  play(){this.paused=false;this.onplay?.();return Promise.resolve()}
  pause(){this.paused=true;this.onpause?.()}
  removeAttribute(){}load(){}
 }
 const events=[];
 class Socket{
  constructor(){ws=this;this.readyState=1}
  send(s){events.push(JSON.parse(s))}
  close(){this.readyState=3}
 }
 const hooks=registerHooks({resolve(id,ctx,next){
  if(id.startsWith('./walk.js'))return {url:'data:text/javascript,export const start=()=>({reset(){}})',shortCircuit:true};
  return next(id,ctx);
 }});
 t.after(()=>hooks.deregister());
 Object.assign(globalThis,{document:doc,WebSocket:Socket,Audio,fetch:async(url,o)=>{
    requested={url,...o};return new Response(new Blob(['page']));
   },sessionStorage:{setItem(){},getItem(){},removeItem(){}},
   FormData:class extends Map{constructor(){super()}},setInterval(){},setTimeout(){},clearTimeout(){}});
 await import('../docs/academy/app.js');
 const rx=data=>ws.onmessage({data:JSON.stringify(data)});
 const member={id:'demo',nick:'Leaf',role:'professor',dir:1,x:0,z:0,avatar:'cat',mode:'focus',xp:0,seat:null};
 const entry={journal:{},xp:0,coins:0,share:false};
 const join=()=>{
  access.onsubmit({preventDefault(){}});ws.onopen();
  rx({type:'welcome',players:[member],id:'demo',private:entry,token:'synthetic',open:[0],notes:[],live:null});
 };
 join();
 assert.equal(ids.faculty.children.length,3);
 const {actions,statusToggle,statusOptions}=ids;
 assert.equal(actions.button('Jump').disabled,true);
 statusToggle.click();assert.equal(statusOptions.hidden,false);
 statusOptions.button('Question').click();assert.deepEqual(events.at(-1),{type:'mode',mode:'question'});
 assert.equal(statusOptions.hidden,true);
 rx({type:'player',player:{...member,mode:'question',xp:9999}});
 dock.button('Chat').click();assert.equal(body.button('Question'),undefined);
 assert.ok(body.querySelector('p').textContent.includes('both sections'));ids.close.click();
 for(const name of ['Wave','Jump','Dance']){
  actions.button(name).click();
  assert.deepEqual(events.at(-1),{type:'action',action:name.toLowerCase()});
  rx({...events.at(-1),id:'demo'});
  assert.equal(actions.button(name).attrs['aria-pressed'],'true');
 }
 actions.button('Fly').click();assert.deepEqual(events.at(-1),{type:'action',action:'hover',active:true});
 rx({type:'player',player:{...member,xp:9999,hovering:true}});
 actions.button('Land').click();assert.equal(events.at(-1).active,false);
 rx({type:'player',player:{...member,xp:9999,hovering:false}});
 actions.button('Undo').click();assert.deepEqual(events.at(-1),{type:'action',action:'cancel'});
 rx({...events.at(-1),id:'demo'});
 assert.equal(actions.button('Undo').disabled,true);
 assert.equal(actions.button('Dance').attrs['aria-pressed'],'false');
 assert.equal(actions.button('Fly').attrs['aria-pressed'],'false');
 assert.ok(!sound.paused&&/\/(lantern|garden|observatory|tide)\.mp3$/.test(sound.src));
 dock.button('Lessons').click();tools.button('Tutorial').click();
 const preview=panel.querySelector('.study-tour');
 assert.equal(preview.querySelector('video'),undefined,'the tutorial does not fetch video until requested');
 preview.button('3  3D quest').click();preview.button('Right · Feed 1').click();
 preview.button('Watch video').click();
 const video=preview.querySelector('video');
 assert.equal(video.controls,true);assert.equal(video.playsInline,true);
 assert.equal(video.querySelector('track').srclang,'ko');
 video.onplay();assert.equal(sound.paused,true);
 doc.onpointerdown?.({target:video,pointerType:'mouse'});
 assert.equal(sound.paused,true,'a tap on the player must not restart the radio');
 panel.oncancel({preventDefault(){}});
 assert.equal(sound.paused,false,'Escape returns to the same activity and restores playback');
 assert.match(preview.querySelector('.tour-result').textContent,/Output\s+1/);
 preview.button('Watch video').click();video.onplay();
 preview.button('Close').click();assert.equal(sound.paused,false);
 ids.close.click();
 ids.skyButtons.button('Music').click();body.button('Pause').click();
 assert.equal(sound.paused,true);ids.close.click();
 dock.button('Lessons').click();tools.button('Tutorial').click();
 const silent=panel.querySelector('.study-tour');
 silent.button('Watch video').click();silent.querySelector('video').onplay();
 silent.button('Back to steps').click();
 assert.equal(sound.paused,true,'a manually paused track stays paused after a tutorial');
 silent.button('Close').click();ids.close.click();
 rx({type:'stats',stats:{visitors:72,visits:88}});assert.equal(ids.visitors.textContent,'72 visitors · 88 visits');
 rx({type:'player',player:{...member,id:'student',role:'student',section:'A',nick:'Finch'}});
 dock.button('Map').click();
 const labels=body.querySelectorAll('.map-site');
 assert.deepEqual(labels.map(b=>[b.dataset.site,b.querySelector('span').textContent,b.dataset.ko]),
  sites.map(s=>[s.id,s.name,s.ko]));
 assert.ok(labels.every(b=>b.tag==='button'&&b.type==='button'));
 labels.find(b=>b.dataset.site==='cafe').click();
 assert.equal(events.at(-1).z,-5,'tapping the map takes you to the outdoor landmark');
 dock.button('Map').click();body.button('Lantern Café').click();
 assert.equal(events.at(-1).z,99);ids.pin.button('Drinks').click();
 const [to,drink]=body.querySelectorAll('select');to.value='student';to.onchange();drink.value='soda';
 body.button('Send gift').click();
 assert.deepEqual(events.at(-1),{type:'gift',id:'student',drink:'soda'});
 ids.close.click();ids.pin.button('Go outside').click();
 assert.equal(events.at(-1).z,-5);
 dock.button('Lessons').click();
 const beforeTour=events.length;
 tools.button('Course overview').click();
 assert.equal(body.querySelectorAll('.overview-card').length,9);
 body.button('Quantum algorithms').click();
 body.button('Deutsch’s algorithm').click();body.button('Query once').click();
 assert.equal(events.length,beforeTour);
 tools.button('Teach live').click();
 const demonstration=events.at(-1);
 assert.equal(demonstration.type,'present');assert.equal(demonstration.unit,0);
 assert.equal(demonstration.lab.topic,84);
 rx({type:'present',live:demonstration});
 assert.equal(body.querySelector('.overview-page').dataset.key,'quantum');
 tools.button('End live').click();
 rx({type:'present',live:null});tools.button('Lessons').click();
 const beforeLab=events.length;
 body.querySelectorAll('button').filter(b=>b.textContent==='Open lab')[11].click();
 assert.equal(panel.dataset.page,'study');
 assert.equal(body.button('Interactive lab'),undefined);
 assert.equal(body.querySelector('.alc-nav'),undefined);
 body.button('Next question →').click();
 body.button('Show why').click();
 body.button('Concepts').click();
 body.button('Topics ▾').click();body.button('Original PDF').click();
 assert.equal(requested.headers.Authorization,'Bearer synthetic');assert.ok(requested.url.endsWith('/page/11/2'));
 tools.button('Back to lab').click();
 assert.equal(body.querySelector('.guide-reading').hidden,false);
 body.button('← Back to lab').click();
 assert.equal(body.querySelector('.guide-answer').hidden,false);
 assert.equal(events.length,beforeLab,'private preparation never broadcasts');
 tools.button('Teach live').click();
 const event=events.at(-1);
 assert.equal(event.type,'present');
 assert.equal(event.unit,11);assert.equal(event.lab.reveal,true);assert.ok(event.lab.step>0);
 rx({type:'present',live:event});
 assert.ok(tools.button('End live'));
 assert.equal(body.button('Original PDF'),undefined);
 assert.equal(body.querySelector('.guide-answer').hidden,false);
 tools.button('Release unit').click();assert.deepEqual(events.at(-1),{type:'release',unit:11,open:true});
 tools.button('End live').click();assert.deepEqual(events.at(-1),{type:'present',unit:null});
 rx({type:'present',live:null});assert.ok(tools.button('Teach live'));
 assert.equal(body.querySelector('.guide-answer').hidden,false);
 rx({type:'logout'});member.role='student';join();
 rx({type:'present',live:event});ids.broadcast.click();
 assert.equal(body.querySelector('.alc-nav'),undefined);
 assert.equal(body.querySelector('.guide-answer').hidden,false);
 assert.equal(body.button('Show why'),undefined);
 assert.equal(tools.button('Practice alone'),undefined);
 rx({type:'present',live:{...event,lab:{...event.lab,topic:0}}});
 assert.equal(body.querySelector('.guide-reading').hidden,false);
 assert.equal(tools.button('Mission'),undefined);
 rx({type:'welcome',players:[member],id:'demo',private:entry,token:'synthetic',open:[0],notes:[],live:null});
 assert.equal(panel.dataset.page,'courses');
 assert.equal(body.querySelectorAll('button').filter(b=>b.textContent==='Open lab').length,1);
 const beforePreview=events.length;
 tools.button('Course overview').click();
 body.querySelectorAll('.overview-card').find(c=>c.dataset.key==='graphs').click();
 assert.equal(body.button('11 · Breadth-first search (locked)').disabled,true);
 tools.button('Lessons').click();body.button('Open lab').click();
 assert.equal(body.querySelector('.overview-page').children.length,0);
 assert.equal(events.length,beforePreview,'the overview never writes a student record');
 tools.button('Lessons').click();
 rx({type:'release',open:[0,11],current:11});
 body.button('Open lab').click();
 assert.equal(panel.dataset.page,'review-desk');
 const options=body.querySelectorAll('.review-place');
 assert.equal(options.length,3);
 options[0].querySelector('button').click();
 const request=events.at(-1);
 assert.equal(request.type,'sit');
 assert.match(request.seat,/^ic/);
 assert.equal(panel.dataset.page,'review-desk','wait for the server before resuming the lab');
 rx({type:'error',reason:'taken'});
 assert.equal(options[0].querySelector('button').disabled,false);
 options[2].querySelector('button').click();
 rx({type:'player',player:{...member,seat:events.at(-1).seat}});
 assert.equal(panel.dataset.page,'study');
 assert.equal(ids.panelTitle.textContent,'Lab · 00');
 rx({type:'player',player:{...member,seat:null}});
 assert.equal(panel.dataset.page,'review-desk','losing a seat also removes an open review');
 tools.button('Lessons').click();
 tools.button('Tutorial').click();
 const tour=panel.querySelector('.study-tour');
 assert.ok(tour);tour.button('Show why').click();
 assert.match(tour.querySelector('.tour-result').textContent,/directly/);
 for(let j=1;j<5;j++)tour.button('Next →').click();
 tour.button('Close').click();assert.equal(panel.dataset.page,'courses');
 body.querySelectorAll('button').filter(b=>b.textContent==='Open lab')[1].click();
 const closed=panel.closed;
 body.button('Next step').click();
 const step=body.querySelector('.lab-count').textContent;
 assert.equal(body.querySelector('.path-count').textContent,'0 / 5');
 assert.equal(body.button('Make-up').disabled,true);
 body.button('Mission').click();
 assert.equal(events.at(-1).type,'move');assert.equal(events.at(-1).x,38);
 assert.equal(panel.closed,closed);
 assert.equal(panel.open,true);
 assert.equal(panel.dataset.page,'study');
 const zone=body.querySelector('.alc-choices');
 assert.ok(zone);
 body.button('Lab').click();
 assert.equal(body.querySelector('.lab-count').textContent,step);
 body.button('3D quest').click();
 assert.equal(panel.open,false);
 assert.equal(ids.quest.hidden,false);
 assert.ok(ids.quest.button('Tabletop'));
 ids.quest.button('Tabletop').click();
 assert.ok(body.querySelector('.study-quest'));
 body.querySelectorAll('.study-rune')[1].click();
 assert.equal(body.querySelector('.sq-count').textContent.split(' ')[0],'1');
 tools.button('Walk in 3D').click();
 assert.equal(panel.open,false);
 assert.match(ids.quest.querySelector('.questTitle').querySelector('small').textContent,/^1 /);
 ids.quest.button('Lab').click();
 assert.equal(body.querySelector('.lab-count').textContent,step);
 assert.equal(panel.closed,closed+2);
 body.button('Reflection').click();
 body.button('Need practice').click();body.querySelector('textarea').value='Explain why.';
 body.button('Save privately').click();
 assert.deepEqual(events.at(-1),{type:'journal',unit:11,kind:'assess',rating:2,note:'Explain why.'});
 rx({type:'error',reason:'slow'});assert.equal(panel.dataset.page,'reflect');
 rx({type:'private',private:{...entry,journal:{11:{rating:2,note:'Explain why.'}}}});
 assert.equal(panel.dataset.page,'reflect');
 assert.equal(body.querySelector('.path-count').textContent,'1 / 5');
 body.button('Report').click();
 assert.equal(panel.dataset.page,'worksheet');
 const fields=body.querySelectorAll('textarea');fields[0].value='trial';
 body.button('Save draft').click();
 assert.deepEqual(events.at(-1),{type:'journal',unit:11,kind:'work',answers:['trial','','']});
 fields[0].value='updated';fields[0].oninput();
 body.button('Lab').click();body.button('Report').click();
 assert.equal(body.querySelector('textarea').value,'updated');
 assert.equal(panel.closed,closed+2);
 ids.close.click();dock.button('Seats').click();
 tools.button('Rest benches').click();
 assert.equal(body.querySelectorAll('.bench-row').length,12);
 body.button('Left seat').click();assert.equal(events.at(-1).seat,'b0');
 rx({type:'player',player:{...member,seat:'b0',x:-3.62,z:-2.65}});
 assert.equal(panel.open,false);assert.match(ids.where.textContent,/Resting/);
 assert.ok(ids.pin.button('Stargaze'));assert.equal(ids.pin.button('Review'),undefined);
 assert.match(ids.count.textContent,/0 studying/);
 ids.pin.button('Stand').click();
 assert.equal(events.at(-1).type,'stand');
 dock.button('Seats').click();
 body.button('01 · Available').click();assert.equal(events.at(-1).seat,'c0');
 rx({type:'player',player:{...member,seat:'c0'}});
 assert.equal(panel.dataset.page,'courses');
 body.button('Open lab').click();assert.ok(tools.button('Finish review'));
 const seated=panel.closed;
 body.button('3D quest').click();assert.equal(events.at(-1).type,'stand');
 assert.equal(panel.closed,seated+1);assert.equal(panel.open,false);
 assert.ok(ids.quest.button('Exit'));ids.quest.button('Tabletop').click();
 assert.ok(body.querySelector('.study-quest'));
 ids.close.click();dock.button('Map').click();body.button('Willow Library').click();
 assert.equal(events.at(-1).type,'move');assert.equal(events.at(-1).z,99);
 ids.pin.button('Take a seat').click();
 body.button('01 · Available').click();assert.equal(events.at(-1).seat,'il0');
 ids.close.click();dock.button('Map').click();body.button('My Study').click();
 ids.pin.button('My desk').click();assert.equal(panel.dataset.page,'home');
 ids.close.click();dock.button('Lessons').click();body.button('3D quest').click();
 assert.equal(panel.open,false);ids.quest.button('Tabletop').click();
 assert.equal(panel.dataset.page,'study');assert.ok(body.querySelector('.study-rune'));
 ids.close.click();dock.button('Ranks').click();assert.equal(panel.dataset.page,'leaderboard');
 assert.deepEqual(events.at(-1),{type:'leaderboard'});
 rx({type:'leaderboard',members:[{id:'demo',nick:'Leaf',section:'A',xp:100,units:[[11,49]]}]});
 assert.equal(body.querySelectorAll('.lb-line').length,1);
 body.querySelector('.lb-line').click();
 assert.ok(body.querySelector('.lb-matrix'));
 tools.button('Online now').click();assert.equal(panel.dataset.page,'roster');
 ids.close.click();dock.button('Lessons').click();
 body.querySelectorAll('button').filter(b=>b.textContent==='Open lab')[1].click();
 assert.equal(panel.dataset.page,'study');
 rx({type:'release',open:[0,11,12],current:12});
 assert.equal(panel.dataset.page,'review-desk','a newly released unit changes the access rule immediately');
 tools.button('Lessons').click();
 rx({type:'present',live:event});ids.broadcast.click();
 assert.equal(panel.dataset.page,'study','live class works outside a study seat');
 tools.button('Practice alone').click();
 assert.equal(panel.dataset.page,'review-desk');
 rx({type:'private',private:{...entry,journal:{0:{mission:true,quest:true}}}});
 tools.button('Lessons').click();
 body.button('3D quest').click();
 assert.equal(panel.dataset.page,'review-desk');
 body.querySelector('.review-place').querySelector('button').click();
 const replaySeat=events.at(-1);
 rx({type:'player',player:{...member,seat:replaySeat.seat}});
 assert.ok(ids.quest.button('Tabletop'));
 assert.equal(events.at(-1),replaySeat,'the replay never leaves the study seat');
 ids.quest.button('Tabletop').click();
 assert.ok(body.querySelector('.study-quest'));
 rx({type:'player',player:{...member,seat:null}});
 assert.equal(panel.dataset.page,'review-desk');
 rx({type:'logout'});member.role='ta1';join();dock.button('Lessons').click();
 assert.equal(body.button('Teach live'),undefined);
 assert.equal(body.button('Release unit'),undefined);
 assert.equal(body.querySelectorAll('button').filter(b=>b.textContent==='Open lab').length,23);
});
