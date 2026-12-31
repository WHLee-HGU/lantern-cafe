// Run with node --test tests/client.test.cjs from the repository root.
// Load the real scripts without a browser. Only the DOM, pixels, clock and
// WebSocket transport are simulated. tests/worker.test.mjs covers the server.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
const read = file => readFileSync(join(__dirname, '..', 'docs', file), 'utf8');
const room = JSON.parse(read('room.json'));
const noop = () => {};

class Element {
  constructor() {
    this.children = [];
    this.style = {};
    this.dataset = {};
    this.offsetWidth = 90;
    this.offsetHeight = 25;
    this.classList = new Set();
    this.classList.remove = name => this.classList.delete(name);
    this.classList.toggle = (name,on) => on ? this.classList.add(name) : this.classList.delete(name);
    this.classList.contains = name => this.classList.has(name);
  }
  get firstChild() { return this.children[0]; }
  get lastChild() { return this.children.at(-1); }
  append(...items) {
    for (const item of items) { item.parent = this; this.children.push(item); }
  }
  remove() { this.parent.children = this.parent.children.filter(c => c !== this); }
  replaceChildren(...items) { this.children = []; this.append(...items); }
  setAttribute(name,value) { this[name] = value; }
  addEventListener(name,fn) { this['on'+name] = fn; }
  blur() {}
  showModal() { this.open = true; }
  close() { this.open = false; this.onclose?.(); }
  setPointerCapture() {}
  getContext() {
    return new Proxy({
      getImageData: () => ({data:new Uint8ClampedArray(384*384*4).fill(255)}),
      createRadialGradient: () => ({addColorStop:noop})
    }, {get:(obj,key) => obj[key] ?? noop});
  }
}

const baseUrl='https://whlee-hgu.github.io/lantern-cafe/';
async function client(href=baseUrl) {
  const location=new URL(href);
  const ids = Object.fromEntries([...read('index.html').matchAll(/\bid="([^"]+)"/g)]
    .map(([,id]) => [id,new Element()]));
  ids.cafe.clientWidth = room.width;
  ids.cafe.clientHeight = room.height;
  ids.room.decode = async () => {};
  ids.loading.append(new Element());
  const document = {
    getElementById:id => ids[id], createElement:() => new Element(), querySelector:() => null,
    body:new Element()
  };
  let socket, frame, now = 0;
  const sent = [];
  class WebSocket {
    static OPEN = 1;
    constructor(url) {
      assert.equal(url.protocol,'wss:');
      assert.equal(url.pathname,'/ws');
      assert.ok(read('index.html').includes(url.origin));
      assert.match(location.hash,/^#room=[a-zA-Z0-9_-]{22,64}$/);
      assert.equal(url.searchParams.get('room'),location.hash.slice(6));
      socket = this;
    }
    send(json) { sent.push(JSON.parse(json)); }
    close() { this.readyState = 3; this.onclose(); }
  }
  const listeners={};
  const globals = {
    document, WebSocket, URL, console, location, crypto:require('node:crypto').webcrypto,
    history:{replaceState:(_a,_b,target)=>location.href=target},
    performance:{now:() => now}, requestAnimationFrame:fn => {frame = fn;},
    fetch:async file => { assert.equal(file,'room.json'); return {json:async () => JSON.parse(read(file))}; },
    addEventListener:(k,fn)=>listeners[k]=fn, setInterval:noop, setTimeout:noop, clearTimeout:noop,
    matchMedia:() => ({matches:false}),
    Path2D:class { moveTo() {} lineTo() {} closePath() {} },
    Image:class {
      naturalWidth = 384; naturalHeight = 384;
      set src(value) { this.onload?.(); }
    }
  };
  globals.window = globals;
  const context = vm.createContext(globals);
  for (const file of ['nav.js','ambience.js','cafe.js'])
    vm.runInContext(read(file),context,{filename:file});
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(socket, 'boot should create the cafe socket');
  socket.readyState = WebSocket.OPEN;
  socket.onopen();
  const hello = sent.shift();
  assert.equal(hello.type,'join');
  const receive = message => socket.onmessage({data:JSON.stringify(message)});
  const me = {id:'local',name:hello.name,avatar:hello.avatar,seat:null,since:null,dir:1,...room.spawn};
  receive({type:'welcome',id:me.id,players:[me],now:Date.now(),lan:[]});
  function advance(count) {
    for (let i=0; i<count; i++) { now += 20; frame(now); }
  }
  function click(x,y) {
    const e = {clientX:x,clientY:y,pointerId:1,isPrimary:true,button:0};
    ids.scene.onpointerdown(e);
    ids.scene.onpointerup(e);
  }
  const chair = seat => ids.seatTargets.children[room.seats.indexOf(seat)];
  const label = name => ids.labels.children.find(tag => tag.firstChild.textContent === name);
  advance(1);
  return {ids,me,chair,label,click,sent,advance,receive,nav:globals.cafeNav,location,listeners};
}

test('arrow and WASD controls start and stop walking',async()=>{
  const {listeners,sent,advance}=await client();
  listeners.keydown({code:'ArrowRight',preventDefault:noop});
  advance(10);listeners.keyup({code:'ArrowRight'});advance(12);
  const start=sent.at(-1).x;assert.ok(start>room.spawn.x);
  advance(12);assert.equal(start,sent.at(-1).x);
  listeners.keydown({code:'KeyA',preventDefault:noop});advance(9);listeners.blur();advance(12);
  assert.ok(sent.at(-1).x<start);
});

test('base link creates distinct rooms, an invitation reopens the same room',async()=>{
  const a=await client(),b=await client();
  assert.notEqual(a.location.hash,b.location.hash);
  a.ids.invite.onclick();
  const url=a.ids.sheetBody.children[1].firstChild.value;
  assert.equal(url,baseUrl+a.location.hash);
  const c=await client(url);
  assert.equal(c.location.href,url);
  assert.equal(c.location.hash,a.location.hash);
});

test('click to walk around furniture, then sit and stand at each chair',async () => {
  const {ids,me,chair,label,click,sent,advance,receive,nav} = await client();
  assert.equal(ids.loading.hidden,true);
  assert.equal(ids.seatTargets.children.length,60);
  assert.equal(ids.liveText.textContent,'접속 1 · 공부 중 0');
  const tag = label(me.name);
  assert.ok(tag.classList.contains('mine'));
  const initialPosition = tag.style.transform;
  // The direct line goes through the large table. Click the aisle to its right.
  click(1342,726);
  advance(260);
  assert.notEqual(tag.style.transform,initialPosition);
  assert.ok(sent.length > 8);
  assert.ok(sent.every(p => p.type==='move' && nav.canWalk(p.x,p.y)));
  assert.ok(sent.some(p => p.y < 570),'path should bend above the chair back');
  assert.equal(sent.at(-1).x,1342);
  assert.equal(sent.at(-1).y,726);
  for (const seat of room.seats) {
    sent.length = 0;
    const button = chair(seat);
    button.onclick();
    advance(350);
    assert.deepEqual(sent.at(-1),{type:'sit',seat:seat.id});
    const at = sent.at(-2);
    assert.equal(at.type,'move');
    assert.equal(at.x,seat.ax);
    assert.equal(at.y,seat.ay);
    assert.ok(Math.hypot(at.x-seat.x,at.y-seat.y) <= 225);
    assert.equal(button.dataset.busy,'no','wait for the server to grant the chair');
    receive({type:'state',id:me.id,seat:seat.id,x:seat.x,y:seat.y,dir:seat.dir,since:Date.now()});
    advance(2);
    assert.equal(button.dataset.busy,'yes');
    assert.equal(ids.focusBar.hidden,false);
    assert.equal(ids.deskName.textContent,seat.name);
    assert.ok(tag.classList.contains('studying'));
    assert.equal(tag.lastChild.textContent,'공부 중');
    assert.equal(ids.free.textContent,'빈자리 59 / 60');
    ids.stand.onclick();
    const stand = sent.at(-1);
    assert.equal(stand.type,'stand');
    assert.equal(stand.x,seat.ax);
    assert.equal(stand.y,seat.ay);
    receive({...stand,type:'state',id:me.id,seat:null,since:null});
    advance(1);
    assert.equal(button.dataset.busy,'no');
    assert.equal(ids.focusBar.hidden,true);
    assert.equal(tag.classList.contains('studying'),false);
    assert.equal(ids.free.textContent,'빈자리 60 / 60');
  }
});

test('remote movement animates, study label appears, occupied chair clears on leave',async () => {
  const {ids,chair,label,receive,advance,sent} = await client();
  const other = {id:'remote',name:'바다별',avatar:'bunny',seat:null,since:null,dir:1,x:630,y:650};
  receive({type:'player',player:other});
  advance(1);
  const tag = label(other.name);
  assert.equal(ids.liveText.textContent,'접속 2 · 공부 중 0');
  assert.equal(tag.classList.contains('mine'),false);
  const position = () => Number(/translate3d\(([\d.]+)px/.exec(tag.style.transform)[1]);
  const start = position();
  receive({type:'move',id:other.id,x:927,y:384,dir:1});
  advance(1);
  const mid = position();
  advance(45);
  assert.ok(start < mid && mid < position(),'remote player should ease towards destination');
  assert.equal(position(),927-tag.offsetWidth/2);
  const seat = room.seats.find(s => s.id==='d1');
  const button = chair(seat);
  receive({type:'state',id:other.id,seat:seat.id,x:seat.x,y:seat.y,dir:seat.dir,since:Date.now()});
  advance(1);
  assert.ok(tag.classList.contains('studying'));
  assert.equal(tag.lastChild.textContent,'공부 중');
  assert.equal(ids.liveText.textContent,'접속 2 · 공부 중 1');
  assert.equal(ids.free.textContent,'빈자리 59 / 60');
  assert.equal(button.dataset.busy,'yes');
  assert.match(button['aria-label'],/바다별 · 공부 중/);
  button.onclick();
  advance(100);
  assert.equal(sent.length,0,'do not walk to an occupied chair');
  ids.crowd.onclick();
  assert.equal(ids.sheetBody.children.length,3);
  receive({type:'leave',id:other.id});
  advance(1);
  assert.equal(label(other.name),undefined);
  assert.equal(ids.labels.children.length,1);
  assert.equal(ids.sheetBody.children.length,2);
  assert.equal(ids.liveText.textContent,'접속 1 · 공부 중 0');
  assert.equal(ids.free.textContent,'빈자리 60 / 60');
  assert.equal(button.dataset.busy,'no');
  assert.equal(button['aria-label'],seat.name+' 앉기');
});
