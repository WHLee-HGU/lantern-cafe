// Node 24+, in-memory Workers interfaces. No deployed users or secrets.
import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { randomUUID } from "node:crypto";
import { restSeats } from "../docs/academy/valley.js";
import { seats } from "../docs/academy/land-map.js";
import { indoorSeats, rooms } from "../docs/academy/inn-map.js";
import { level, levels } from "../docs/academy/economy.js";

const hooks = registerHooks({
  resolve(spec, context, next) {
    if (spec !== "cloudflare:workers") return next(spec, context);
    const src = "export class DurableObject { constructor(ctx,env){ this.ctx=ctx; this.env=env } }";
    return { url: "data:text/javascript," + encodeURIComponent(src), shortCircuit: true };
  }
});
const { default: worker, Academy } = await import("../cloud/worker.js");
hooks.deregister();

class Socket {
  readyState = 1;
  received = [];
  get last() { return this.received.at(-1); }
  send(text) { this.received.push(JSON.parse(text)); }
  close() { this.readyState = 3; }
  serializeAttachment(s) {
    assert.ok(Buffer.byteLength(JSON.stringify(s)) < 2048);
    this.attachment = structuredClone(s);
  }
  deserializeAttachment() { return structuredClone(this.attachment); }
}
globalThis.WebSocketPair = class {
  constructor() { this[0] = {}; this[1] = new Socket(); }
};
globalThis.WebSocketRequestResponsePair = class {};
globalThis.Response = class extends Response {
  constructor(body, init) {
    if (init?.status === 101) return init;
    super(body, init);
  }
};

const codes = Object.fromEntries(["A","B","professor","ta1","ta2"].map(key => [key, randomUUID()]));
const password = randomUUID();
const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const reg = (number, key = "A") => ({ type: "register", code: codes[key], number, email: "learner@example.org",
  nick: "Mooncake", name: "Private Name", password, role: "professor", share: true });
function setup(secret = codes) {
  const kv = new Map(), sockets = [];
  kv.put = (key, value) => kv.set(key, value);
  kv.list = ({ prefix }) => new Map([...kv].filter(([key]) => key.startsWith(prefix)));
  const ctx = {
    storage: { kv, async setAlarm(at) { ctx.nextAlarm = at; } },
    getWebSockets: () => sockets.filter(ws => ws.readyState === 1),
    acceptWebSocket(ws) { sockets.push(ws); },
    setWebSocketAutoResponse() {},
    getWebSocketAutoResponseTimestamp(ws) { return ws.autoTime ?? null; }
  };
  const env = { ACADEMY_CODES: JSON.stringify(secret) };
  let room = new Academy(ctx, env);
  const send = async (ws, o) => {
    await room.webSocketMessage(ws, JSON.stringify(o));
    return ws.last;
  };
  const connect = async () => {
    assert.equal((await room.fetch()).status, 101);
    return sockets.at(-1);
  };
  let next = 10000000;
  const enrolled = async key => {
    const ws = await connect();
    ws.number = String(++next);
    const w = await send(ws, reg(ws.number, key));
    assert.equal(w.type, "welcome");
    ws.id = w.id;
    ws.token = w.token;
    return ws;
  };
  return {
    get room() { return room; }, ctx, kv, connect, enrolled, send,
    wake() { room = new Academy(ctx, env); }
  };
}

test("classroom rejects queries and untrusted origins; ambiguous or missing codes fail closed", async () => {
  const env = { ACADEMY: { idFromName: n => n, get: id => ({ fetch: () => new Response(id) }) } };
  const hit = (suffix, origin = "https://whlee-hgu.github.io") => worker.fetch(
    new Request("https://example.workers.dev/academy" + suffix, { headers: { Origin: origin, Upgrade: "websocket" } }), env);
  assert.equal(await hit("").text(), "academy-v1");
  assert.equal(hit("?room=other").status, 400);
  assert.equal(hit("", "https://untrusted.example").status, 403);
  assert.equal((await setup({ ...codes, A: codes.ta1 }).room.fetch()).status, 503);
  assert.equal((await setup({}).room.fetch()).status, 503);
});

test("registration protects staff slots; credentials, journal and tokens never enter the roster or attachment", async () => {
  const f = setup(), probe = await f.connect(), a = await f.connect(), b = await f.connect();
  assert.equal((await f.send(a,{ type: "chat", text:"hello" })).reason, "credentials");
  const data = reg("00200011");
  for (const patch of [{ code:"unknown" }, { number:200011 }, { nick:data.email }, { nick:data.number },
                       { password:"short" }, { name:"" }, { email:"wrong" }, { avatar:"professor" }]) {
    assert.equal((await f.send(probe, { ...data, ...patch })).type, "error");
  }
  const student = await f.send(a, { ...data, avatar:png });
  assert.equal(student.type,"welcome");
  assert.equal(student.players[0].role, "student");
  assert.equal(student.players[0].progress, 0);
  assert.equal(student.players[0].quests, 0);
  assert.ok(!Object.hasOwn(student.private, "share"));
  assert.equal(student.players[0].avatar, png);
  assert.equal((await f.send(b,data)).reason, "registered");
  const c = await f.connect();
  const race = await Promise.all([f.send(b,reg("00200012","professor")),f.send(c,reg("00200013","professor"))]);
  const won = race.find(r=>r.type==="welcome");
  assert.equal(race.filter(r=>r.reason==="takenRole").length, 1);
  assert.equal(won.players.filter(p=>p.role==="professor").length, 1);
  const ta1 = await f.enrolled("ta1"), ta2 = await f.enrolled("ta2");
  assert.equal(ta1.last.player.role, "ta2");
  assert.equal(ta2.last.players.find(p=>p.id===ta1.id).role,"ta1");
  const publicData = JSON.stringify([ta2.last,a.attachment,ta1.last]);
  for (const secret of [data.name,data.number,data.email,password,student.token,codes.professor]) {
    assert.ok(!publicData.includes(secret));
  }
  const stored = JSON.stringify([...f.kv]);
  assert.ok(!stored.includes(password) && !stored.includes(student.token) && !stored.includes(codes.A));
  assert.ok(!JSON.stringify(a.attachment).includes(png));
  assert.equal((await f.send(a,{type:"profile",avatar:"rice",role:"professor"})).type,"private");
  assert.equal(ta1.last.player.role,"student");
  assert.equal(ta1.last.player.avatar,"rice");
  assert.ok(!f.kv.has("art:"+student.id));
});

test("benches reserve two distinct seats and never issue study credit, including after a wake",async t=>{
  let now=1800000000000;
  t.mock.method(Date,"now",()=>now);
  const f=setup(), a=await f.enrolled(), b=await f.enrolled();
  const chair=restSeats[0];
  await f.send(a,{type:"sit",seat:"c0"});
  now+=310000;
  const paid=await f.send(a,{type:"sit",seat:chair.id});
  assert.equal(paid.private.studyMinutes,5);
  assert.equal(paid.private.coins,2);
  assert.equal((await f.send(b,{type:"sit",seat:chair.id})).reason,"taken");
  await f.send(b,{type:"sit",seat:restSeats[1].id});
  assert.equal(b.last.player.x,restSeats[1].x);
  f.wake();
  now+=900000;
  a.autoTime=b.autoTime=new Date(now);
  await f.room.alarm();
  await f.send(a,{type:"stand"});await f.send(b,{type:"stand"});
  const board=await f.send(a,{type:"leaderboard"});
  assert.equal(board.members.find(p=>p.id===a.id).xp,5);
  assert.equal(board.members.find(p=>p.id===b.id).xp,0);
  await f.send(a,{type:"sit",seat:"b2"});now+=590000;
  await f.send(a,{type:"sit",seat:"c2"});now+=300001;
  const earned=await f.send(a,{type:"stand"});
  assert.equal(earned.private.studyMinutes,10);
});

test("authoritative seat map, modes, disconnect and surviving login replace a single session", async () => {
  const f = setup(), a = await f.enrolled("A"), b = await f.enrolled("B");
  assert.equal(b.last.players.at(-1).section,"B");
  const chair = seats.find(s=>s.id==="l11");
  await f.send(a,{ type:"sit",seat:chair.id,x:99,z:99 });
  assert.equal(b.last.player.x, chair.x);
  assert.equal(b.last.player.z, chair.z);
  f.wake();
  assert.equal((await f.send(b,{type:"sit",seat:chair.id})).reason,"taken");
  assert.equal((await f.send(a,{type:"sit",seat:chair.id})).player.seat,chair.id);
  const other = await f.connect();
  assert.equal((await f.send(other,{type:"resume",token:a.token})).id,a.id);
  assert.equal(a.last.reason,"replaced");
  assert.equal(b.last.player.seat,chair.id);
  const login = await f.connect();
  assert.equal((await f.send(login,{type:"login",number:a.number,password:"wrong000011"})).reason,"credentials");
  const fresh = await f.send(login,{type:"login",number:a.number,password});
  assert.equal(fresh.id,a.id);
  assert.notEqual(fresh.token,a.token);
  assert.equal(other.last.reason,"replaced");
  const guest = await f.connect();
  assert.equal((await f.send(guest,{type:"resume",token:a.token})).reason,"expired");
  await f.send(login,{type:"logout"});
  assert.equal(b.last.id,a.id);
  assert.equal(b.last.type,"leave");
  assert.equal((await f.send(guest,{type:"resume",token:fresh.token})).reason,"expired");
  await f.send(b,{type:"sit",seat:chair.id});
  assert.equal(b.last.player.seat,chair.id);
  await f.send(b,{type:"stand"});
  assert.equal(b.last.player.seat,null);
  await f.send(b,{type:"sit",seat:"s0"});
  await f.send(b,{type:"stand",x:0,z:-31,dir:1});
  assert.equal(b.last.player.seat,null);
  assert.equal(b.last.player.z,-31);
});

test("lecture demo is separate from release; only the professor can change both", async () => {
  const f=setup(), prof=await f.enrolled("professor"), ta=await f.enrolled("ta1"), a=await f.enrolled("A");
  assert.deepEqual(a.last.open,[0]);
  const show={type:"present",unit:11,step:5}, release={type:"release",unit:11,open:true};
  for(const ws of [a,ta])for(const evt of [show,release]){
    assert.equal((await f.send(ws,evt)).reason,"forbidden");
  }
  await f.send(prof,show);
  assert.deepEqual(a.last.live,{unit:11,step:5});
  const read={type:"journal",unit:11,kind:"read"};
  assert.equal((await f.send(a,read)).reason,"closed");
  assert.equal((await f.send(ta,read)).private.xp,15);
  await f.send(prof,release);
  f.wake();
  const b=await f.enrolled("B");
  assert.deepEqual(b.last.open,[0,11]);
  assert.equal(b.last.live.step,5);
  assert.equal((await f.send(a,read)).private.xp,15);
  await f.send(prof,{type:"present",unit:null});
  assert.equal(b.last.live,null);
  await f.send(prof,{...release,open:false});
  assert.deepEqual(b.last.open,[0]);
  assert.equal((await f.send(a,read)).reason,"closed");
  await f.send(prof,show);
  const device=await f.connect();
  const handoff=await f.send(device,{type:"resume",token:prof.token});
  assert.deepEqual(handoff.live,{unit:11,step:5});
  f.wake();
  await f.send(device,{type:"logout"});
  assert.deepEqual(b.received.at(-2),{type:"present",live:null});
  f.wake();
  assert.equal(f.room.live,null);
});

test("current lesson follows release order across closures, hibernation and migration", async () => {
  const f=setup(), p=await f.enrolled("professor"), a=await f.enrolled();
  const release=(unit,open=true)=>f.send(p,{type:"release",unit,open});
  assert.equal(a.last.current,0);
  await release(17);
  await release(4);
  assert.deepEqual(a.last,{type:"release",open:[0,4,17],current:4});
  await release(17);
  assert.equal(a.last.current,4,"repeated release is idempotent");
  f.wake();
  const b=await f.enrolled("B");
  assert.equal(b.last.current,4);
  assert.deepEqual(b.last.open,[0,4,17]);
  assert.equal(await f.room.verifyAccess(a.token,17,1),false);
  assert.ok(await f.room.verifyAccess(a.token,4,1));
  await release(4,false);
  assert.equal(b.last.current,17);
  assert.ok(await f.room.verifyAccess(a.token,17,1));
  await release(0,false);
  await release(0);
  assert.equal(a.last.current,0);
  await release(17,false);
  assert.equal(a.last.current,0);
  await release(0,false);
  assert.deepEqual(a.last,{type:"release",open:[],current:null});
  f.wake();
  assert.equal((await f.enrolled()).last.current,null);
  f.kv.delete("releaseOrder");
  f.kv.put("open",JSON.stringify([0,3,11]));
  f.wake();
  assert.equal((await f.enrolled()).last.current,11);
  await release(1);
  assert.equal(a.last.current,1);
});

test("past pages and review credit use the student's actual café or library seat",async()=>{
  const f=setup(), p=await f.enrolled("professor"), ta=await f.enrolled("ta2"), a=await f.enrolled(), b=await f.enrolled("B");
  await f.send(p,{type:"release",unit:2,open:true});
  const read={type:"journal",unit:0,kind:"read"};
  const page=(ws=a,slide=1)=>f.room.verifyAccess(ws.token,0,slide);
  const sit=seat=>f.send(a,{type:"sit",seat});
  assert.ok(await page(ta));
  assert.ok(await page(p));
  assert.equal((await f.send(ta,read)).private.xp,15);
  assert.equal((await f.send(a,{...read,unit:2})).private.xp,15);
  assert.equal((await f.send(a,{...read,seat:"ic0",role:"professor"})).reason,"reviewSeat");
  assert.equal((await sit("l99")).reason,"invalid");
  assert.equal(await page(),false);
  await f.send(p,{type:"present",unit:0,step:0,slide:2});
  assert.ok(await page(a,2));
  assert.equal(await page(),false);
  assert.equal((await f.send(a,read)).reason,"reviewSeat","following alone earns no review credit");
  await f.send(p,{type:"present",unit:null});
  assert.equal(await page(a,2),false);
  for(const seat of ["b1","ia0"]){
    await sit(seat);
    assert.equal(await page(),false);
    assert.equal((await f.send(a,read)).reason,"reviewSeat");
  }
  for(const seat of ["c0","s0","l0","ic0","is0","il0"]){
    assert.equal((await sit(seat)).player.seat,seat);
    assert.ok(await page());
    assert.equal(await page(b),false);
  }
  f.wake();
  assert.ok(await page());
  assert.equal((await f.send(a,read)).private.xp,30);
  await f.send(a,{type:"stand"});
  assert.equal(await page(),false);
  assert.equal((await f.send(a,read)).reason,"reviewSeat");
  await f.send(b,{type:"sit",seat:"ic1"});
  assert.ok(await page(b));
  b.close();
  assert.equal(await page(b),false,"a valid token cannot retain a disconnected seat");
});

test("prior field assignments remain available once and require a study seat for replay",async()=>{
  const f=setup(), p=await f.enrolled("professor"), a=await f.enrolled();
  await f.send(p,{type:"release",unit:1,open:true});
  const post=(kind,more={})=>f.send(a,{type:"journal",kind,unit:0,score:100,...more});
  assert.equal((await post("attempt",{score:25})).private.journal[0].attempts,1);
  assert.equal((await post("mission")).private.xp,60);
  assert.equal((await post("quest")).private.xp,100);
  for(const kind of ["mission","attempt","quest","makeup"]){
    assert.equal((await post(kind,{score:kind==="attempt"?0:100})).reason,"reviewSeat");
  }
  assert.equal((await post("work",{answers:["A","B","C"]})).private.journal[0].attempts,2);
  assert.equal((await post("assess",{rating:3})).private.xp,100);
  await f.send(a,{type:"sit",seat:"l3"});
  assert.equal((await post("mission")).private.xp,100);
  assert.equal((await post("quest")).private.xp,100);
  assert.equal((await post("makeup")).private.xp,130);
  await f.send(p,{type:"release",unit:0,open:false});
  assert.equal((await post("read")).reason,"closed");
  assert.equal(await f.room.verifyAccess(a.token,0,1),false);
});

test("repeated challenges count attempts and only earn once; self-assessments never leave the owner", async () => {
  const f=setup(), a=await f.enrolled(), b=await f.enrolled();
  const submit=(kind,fields={})=>f.send(a,{type:"journal",unit:0,kind,...fields});
  assert.equal((await submit("makeup",{score:100})).reason,"attempt");
  assert.equal((await submit("attempt",{score:0})).private.journal[0].attempts,1);
  assert.equal((await submit("mission",{score:0})).reason,"invalid");
  assert.equal((await submit("mission",{score:100,xp:999})).private.xp,60);
  await submit("mission",{score:100});
  await submit("read");
  await submit("read");
  await submit("makeup",{score:100});
  const wallet=(await submit("makeup",{score:100})).private;
  assert.equal(wallet.journal[0].attempts,5);
  assert.equal(wallet.xp,105);
  assert.equal(wallet.coins,35);
  assert.equal(b.last.player.progress,1);
  await f.send(a,{type:"profile",share:false});
  assert.equal(b.last.player.progress,1);
  const note="Private confusion about the proof";
  assert.equal((await submit("assess",{rating:null,note})).private.journal[0].note,note);
  await submit("assess",{rating:2,note});
  assert.ok(!JSON.stringify(b.received).includes(note));
  f.wake();
  const c=await f.connect();
  assert.equal((await f.send(c,{type:"resume",token:a.token})).private.journal[0].note,note);
  assert.equal((await f.send(c,{type:"buy",drink:"soda"})).reason,"locked");
  assert.equal((await f.send(c,{type:"buy",drink:"latte"})).private.coins,25);
  assert.equal((await f.send(c,{type:"buy",drink:"latte"})).private.coins,25);
  assert.equal((await f.send(c,{type:"action",action:"jump"})).action,"jump");
  assert.equal((await f.send(c,{type:"action",action:"dance"})).reason,"locked");
});

test("worksheet answers persist privately without rewards while online peers always see quest totals",async()=>{
  const f=setup(),a=await f.enrolled(),b=await f.enrolled();
  const answers=["private example","my own observation","second case"];
  const post=(unit,answers)=>f.send(a,{type:"journal",unit,kind:"work",answers});
  assert.equal((await post(11,answers)).reason,"closed");
  assert.equal((await post(0,[...answers,0])).reason,"invalid");
  assert.equal((await post(0,["","x".repeat(801),""])).reason,"invalid");
  const {private:saved}=await post(0,answers);
  assert.deepEqual(saved.journal[0].answers,answers);
  assert.equal(saved.xp,0);
  await f.send(a,{type:"journal",unit:0,kind:"quest",score:100});
  assert.equal(b.last.player.quests,1);
  await f.send(a,{type:"profile",share:false});
  assert.equal(b.last.player.quests,1);
  assert.ok(!JSON.stringify(b.received).includes(answers[0]));
});

test("class leaderboard includes offline students from both sections and only affirmative milestones", async () => {
  const f=setup(), guest=await f.connect(), query={type:"leaderboard"};
  assert.deepEqual(await f.send(guest,query),{type:"error",reason:"credentials"});
  const a=await f.enrolled("A"), b=await f.enrolled("B"), staff=await f.enrolled("professor");
  await f.enrolled("ta1");
  await f.send(staff,{type:"release",unit:11,open:true});
  await f.send(staff,{type:"journal",unit:0,kind:"read"});
  const submit=(kind,fields={})=>f.send(a,{type:"journal",unit:0,kind,...fields});
  await submit("attempt",{score:47});
  await submit("work",{answers:["draft","private answer","  "]});
  const onlyStudents=await f.send(b,query);
  assert.equal(onlyStudents.type,"leaderboard");
  assert.equal(onlyStudents.members.length,2);
  assert.deepEqual(onlyStudents.members.find(p=>p.id===a.id).units,[]);
  await f.send(a,{type:"profile",share:false,nick:"Lilac",avatar:png});
  await f.send(a,{type:"sit",seat:"ic0"});
  await submit("read");
  await submit("mission",{score:100});
  await submit("quest",{score:100});
  await submit("makeup",{score:100});
  await submit("work",{answers:["first","private answer","last"]});
  await submit("assess",{rating:2,note:"personal reflection"});
  await submit("assess",{unit:11,note:"private note"});
  await f.send(a,{type:"home",date:"2026-12-22",text:"my planner"});
  await f.send(b,{type:"journal",kind:"assess",rating:3,unit:0});
  const expected={type:"leaderboard",members:[
    {id:a.id,nick:"Lilac",section:"A",xp:145,units:[[0,63],[11,32]]},
    {id:b.id,nick:"Mooncake",section:"B",xp:0,units:[[0,32]]}
  ]};
  const count=a.received.length;
  assert.deepEqual(await f.send(b,{...query,includeAnswers:true,role:"professor"}),expected);
  assert.equal(a.received.length,count,"leaderboard response goes only to its requester");
  assert.ok(!JSON.stringify(b.attachment).includes(a.id));
  await f.send(a,{type:"logout"});
  assert.deepEqual(await f.send(staff,query),expected);
  f.wake();
  assert.deepEqual(await f.send(b,query),expected);
  const c=await f.enrolled("B");
  assert.equal((await f.send(c,query)).members.length,3,"new registrations update a warm board");
  c.attachment.expires=Date.now()-1;
  f.wake();
  assert.deepEqual(await f.send(c,query),{type:"logout",reason:"expired"});
});

test("legacy sharing settings cannot hide progress and old sessions refresh after hibernation", async () => {
  const f=setup(), a=await f.enrolled(), b=await f.enrolled("B");
  await f.send(a,{type:"journal",unit:0,kind:"mission",score:100});
  const key="member:"+a.id, prior=JSON.parse(f.kv.get(key));
  prior.share=false;
  f.kv.put(key,JSON.stringify(prior));
  a.attachment.version=3;
  a.attachment.player.progress=a.attachment.player.quests=null;
  f.wake();
  assert.equal(a.attachment.player.progress,1);
  assert.equal(a.attachment.player.quests,0);
  await f.send(a,{type:"profile",share:false});
  assert.equal(b.last.player.progress,1);
  const board=await f.send(b,{type:"leaderboard"});
  assert.deepEqual(board.members[0].units,[[0,2]]);
});

test("leaderboard requests are throttled and include study credits earned at disconnect", async t => {
  let now=1800000000000;
  t.mock.method(Date,"now",()=>now);
  const f=setup(), a=await f.enrolled(), b=await f.enrolled();
  const board=()=>f.send(b,{type:"leaderboard"});
  for(let i=0;i<3;i++)assert.equal((await board()).type,"leaderboard");
  f.wake();
  assert.equal((await board()).reason,"slow");
  await f.send(a,{type:"sit",seat:"c0"});
  now+=300001;
  a.autoTime=new Date(now);
  f.room.webSocketClose(a,1000);
  const {members}=await board();
  assert.equal(members[0].id,a.id);
  assert.equal(members[0].xp,5);
  assert.deepEqual(members[0].units,[]);
});

test("focus mutes chat, drawings persist until removed by author/staff or seven-day expiry", async t => {
  let now=1800000000000;
  t.mock.method(Date,"now",()=>now);
  const f=setup(), a=await f.enrolled(), b=await f.enrolled(), ta=await f.enrolled("ta2");
  assert.equal((await f.send(a,{type:"chat",text:"Hi!"})).reason,"focus");
  await f.send(a,{type:"mode",mode:"question"});
  await f.send(b,{type:"mode",mode:"chat"});
  await f.send(a,{type:"chat",text:"Hi!"});
  assert.equal(b.last.text,"Hi!");
  assert.notEqual(ta.last.type,"chat");
  const post={ type:"note",text:"Graph",sketch:[[1,1],[2,3],[-1,-1],[10,50]] };
  await f.send(a,post);
  const id=b.last.notes[0].id;
  assert.deepEqual(ta.last.notes[0].sketch,post.sketch);
  f.wake();
  assert.equal((await f.send(b,{type:"remove",id})).reason,"forbidden");
  await f.send(ta,{type:"remove",id});
  assert.deepEqual(a.last.notes,[]);
  await f.send(a,post);
  now+=7*86400000;
  await f.room.alarm();
  assert.deepEqual(JSON.parse(f.kv.get("notes")),[]);
  assert.equal(a.last.reason,"expired");
  assert.equal((await f.send(await f.connect(),{type:"resume",token:b.token})).reason,"expired");
});

test("historic counts backfill once, resume keeps the visit, sign-in adds one, staff portrait migration runs once", async () => {
  const f=setup(), prof=await f.enrolled("professor"), a=await f.enrolled();
  assert.deepEqual(a.last.stats,{visitors:2,visits:2});
  f.kv.delete("stats");
  const key="member:"+prof.id, legacy=JSON.parse(f.kv.get(key));
  delete legacy.appearance;
  Object.assign(legacy,{avatar:"cat",xp:15,coins:10});
  f.kv.put(key,JSON.stringify(legacy));
  f.wake();
  const back=await f.connect();
  const w=await f.send(back,{type:"resume",token:prof.token});
  assert.deepEqual(w.stats,{visitors:2,visits:2});
  assert.equal(w.players.at(-1).avatar,"staff");
  assert.equal(w.private.xp,9999);
  assert.equal(w.private.coins,9999);
  await f.send(back,{type:"profile",avatar:"cat"});
  const next=await f.send(await f.connect(),{type:"login",number:prof.number,password});
  assert.equal(next.players.at(-1).avatar,"cat");
  assert.equal(next.players.at(-1).role,"professor");
  assert.deepEqual(next.stats,{visitors:2,visits:3});
  assert.equal((await f.send(a,{type:"profile",avatar:"staff"})).reason,"profile");
});

test("instructor shares guided questions, reveal and concept state across sections without a release",async()=>{
 const f=setup(),prof=await f.enrolled('professor'),a=await f.enrolled('A'),b=await f.enrolled('B');
 const lab={input:['3 1 2','>'],step:2,topic:-1,reveal:true};
 const show={type:'present',unit:1,step:0,lab};
 assert.equal((await f.send(a,show)).reason,'forbidden');
 await f.send(prof,show);
 for(const user of [a,b])assert.deepEqual(user.last.live.lab,lab);
 for(const invalid of [{topic:-2},{topic:130},{topic:'1'},{reveal:'true'}]){
  assert.equal((await f.send(prof,{...show,lab:{...lab,...invalid}})).reason,'invalid');
 }
 await f.send(prof,{...show,lab:{...lab,topic:2,reveal:false}});
 f.wake();
 assert.equal(f.room.live.lab.topic,2);
 assert.equal(f.room.live.lab.reveal,false);
 assert.equal((await f.send(a,{type:'journal',unit:1,kind:'read'})).reason,'closed');
});
test("lecture assets require the exact live slide, an open unit or teaching role, and a current token", async () => {
  const f=setup(), p=await f.enrolled("professor"), ta=await f.enrolled("ta2"), a=await f.enrolled();
  const access=(ws,unit=15,n=4)=>f.room.verifyAccess(ws.token,unit,n);
  for(const staff of [p,ta])assert.ok(await access(staff));
  assert.equal(await access(a),false);
  assert.equal(await access(a,0),true);
  assert.equal(await access(p,30),false);
  assert.equal(await access(ta,3,61),false);
  const lab={step:12345,input:Array(10).fill("x".repeat(240))};
  await f.send(p,{type:"present",unit:15,step:2,slide:4,lab});
  assert.equal(a.last.live.lab.step,9999);
  assert.equal(a.last.live.lab.input.length,8);
  assert.equal(a.last.live.lab.input[0].length,200);
  f.wake();
  assert.ok(await access(a));
  assert.equal(await access(a,15,3),false);
  await f.send(p,{type:"present",unit:15,step:3,slide:null});
  assert.equal(await access(a),false);
  await f.send(p,{type:"release",unit:15,open:true});
  assert.ok(await access(a));
  await f.send(a,{type:"logout"});
  assert.equal(await access(a),false);
});

test("a professor can send any menu drink privately and never spend the student's balance", async () => {
  const f=setup(), p=await f.enrolled("professor"), ta=await f.enrolled("ta1"), a=await f.enrolled();
  const gift={type:"gift",id:a.id,drink:"milky"};
  for(const sender of [ta,a])assert.equal((await f.send(sender,gift)).reason,"forbidden");
  assert.equal((await f.send(p,{...gift,id:ta.id})).reason,"forbidden");
  assert.equal((await f.send(p,{...gift,drink:"unknown"})).reason,"invalid");
  assert.equal((await f.send(p,gift)).to,a.id);
  assert.deepEqual(a.last,p.last);
  assert.equal(a.received.at(-2).private.coins,0);
  assert.equal(a.received.at(-2).private.drink,"milky");
  assert.ok(!ta.received.some(m=>m.type==="gift"));
  const bought=await f.send(p,{type:"buy",drink:"cocoa"});
  assert.equal(bought.private.coins,9999);
  assert.equal((await f.send(p,{type:"journal",kind:"read",unit:3})).private.xp,9999);
  await f.send(a,{type:"logout"});
  assert.equal((await f.send(p,gift)).reason,"away");
});

test("private daily notes and study locations stay private, and each field quest rewards once", async () => {
  const f=setup(), a=await f.enrolled(), b=await f.enrolled();
  const date="2027-01-02",text="Tomorrow I will verify my recurrence";
  const settings={type:"home",date,text,theme:"rose"};
  assert.equal((await f.send(a,{...settings,date:"2027-02-29"})).reason,"invalid");
  assert.equal((await f.send(a,{...settings,theme:"amber"})).reason,"locked");
  assert.equal((await f.send(a,settings)).private.notes[date],text);
  const r=rooms.find(r=>r.id==="home");
  await f.send(a,{type:"move",x:r.x+1,z:r.z+2,dir:-1});
  assert.equal(b.last.x,r.x);
  assert.equal(b.last.z,r.z);
  const count=b.received.length;
  await f.send(a,{type:"move",x:r.x+2,z:r.z-1,dir:-1});
  assert.equal(b.received.length,count);
  await f.send(a,{type:"profile",avatar:"owl"});
  assert.equal(b.last.player.avatar,"owl");
  assert.equal(b.last.player.z,r.z);
  const q={type:"journal",kind:"quest",unit:0,score:100};
  assert.equal((await f.send(a,{...q,unit:4})).reason,"closed");
  assert.equal((await f.send(a,q)).private.coins,15);
  const saved=(await f.send(a,q)).private;
  assert.equal(saved.xp,40);
  assert.equal(saved.journal[0].quest,true);
  assert.equal(saved.journal[0].attempts,0);
  f.wake();
  const back=await f.connect();
  const w=await f.send(back,{type:"resume",token:a.token});
  assert.equal(w.private.theme,"rose");
  assert.equal(w.private.notes[date],text);
  assert.equal((await f.send(back,{...settings,text:""})).private.notes[date],undefined);
  assert.ok(!JSON.stringify(b.received).includes(text));
  assert.equal(levels.length,30);
  assert.equal(level(23*(60+15+30+40)),30);
});

test("indoor study awards only whole five-minute intervals across hibernation and handoff", async t => {
  let now=1800000000000;
  t.mock.method(Date,"now",()=>now);
  const f=setup(), a=await f.enrolled(), b=await f.enrolled();
  assert.equal(new Set([...seats,...indoorSeats].map(s=>s.id)).size,220);
  const chair=indoorSeats.find(s=>s.id==="ia63");
  await f.send(a,{type:"sit",seat:chair.id});
  assert.equal(b.last.player.x,chair.x);
  assert.equal((await f.send(b,{type:"sit",seat:chair.id})).reason,"taken");
  f.wake();
  now+=300000;
  a.autoTime=b.autoTime=new Date(now);
  await f.room.alarm();
  assert.equal(a.last.private.studyMinutes,5);
  assert.equal(a.last.private.xp,5);
  assert.equal(a.last.private.coins,2);
  now+=250000;
  const fresh=await f.connect();
  await f.send(fresh,{type:"resume",token:a.token});
  now+=50000;
  const res=await f.send(fresh,{type:"stand"});
  assert.equal(res.private.studyMinutes,10);
  assert.equal(res.private.coins,4);
  assert.equal(res.private.xp,10);
  assert.equal(b.last.player.seat,null);
});

const hover = active => ({type:"action",action:"hover",active});
const cancel = {type:"action",action:"cancel"};

test("explicit hover lasts through snapshots, handoff, hibernation, profile and progress updates until landing", async t=>{
  let now=1800000000000;
  t.mock.method(Date,"now",()=>now);
  const f=setup(), p=await f.enrolled("professor"), b=await f.enrolled();
  assert.equal(b.last.players.find(row=>row.id===p.id).hovering,false);
  assert.equal((await f.send(p,hover(true))).player.hovering,true);
  assert.equal(b.last.player.hovering,true);
  await f.send(p,{type:"move",x:4,z:6,dir:-1});
  now+=20000;
  f.wake();
  await f.send(p,{type:"mode",mode:"chat"});
  assert.equal(b.last.player.hovering,true);
  await f.send(p,{type:"profile",avatar:"bear"});
  assert.equal(b.last.player.hovering,true);
  await f.send(p,{type:"buy",drink:"tea"});
  assert.equal(b.last.player.hovering,true);
  const c=await f.enrolled("B");
  const row=c.last.players.find(player=>player.id===p.id);
  assert.equal(row.hovering,true);
  assert.equal(row.x,4);
  const other=await f.connect();
  const joined=await f.send(other,{type:"resume",token:p.token});
  assert.equal(joined.players.find(player=>player.id===p.id).hovering,true);
  await f.send(other,hover(false));
  assert.equal(c.last.player.hovering,false);
  assert.equal(other.last.player.hovering,false);
  assert.equal((await f.send(other,hover(false))).player.hovering,false);
});

test("timed hover remains an action, landing and cancelling need no unlock, seats and travel end persistent hover",async()=>{
  const f=setup(), p=await f.enrolled("professor"), b=await f.enrolled();
  assert.equal((await f.send(b,hover(true))).reason,"locked");
  assert.equal((await f.send(b,hover(false))).player.hovering,false);
  assert.equal((await f.send(b,cancel)).action,"cancel");
  for(const bad of [null,1,"false"])assert.equal((await f.send(p,hover(bad))).reason,"invalid");
  await f.send(p,{type:"action",action:"hover"});
  assert.deepEqual(b.last,{type:"action",id:p.id,action:"hover"});
  assert.equal(p.attachment.player.hovering,false);
  await f.send(p,hover(true));
  await f.send(p,{type:"action",action:"wave"});
  await f.send(p,cancel);
  assert.equal(b.received.at(-2).player.hovering,false);
  assert.deepEqual(b.last,{type:"action",id:p.id,action:"cancel"});
  assert.deepEqual(p.last,b.last);
  await f.send(p,hover(true));
  await f.send(b,{type:"sit",seat:"c0"});
  assert.equal((await f.send(p,{type:"sit",seat:"c0"})).reason,"taken");
  assert.equal(p.attachment.player.hovering,true);
  await f.send(p,{type:"sit",seat:"ic1"});
  assert.equal(b.last.player.hovering,false);
  assert.equal((await f.send(p,hover(true))).reason,"invalid");
  await f.send(p,{type:"stand"});
  await f.send(p,hover(true));
  await f.send(p,{type:"stand",x:4,z:-15,dir:-1});
  assert.equal(b.last.player.hovering,false);
  assert.equal(b.last.player.z,-15);
});

test("legacy sessions get a grounded state and private study gestures stay inside the room",async()=>{
  const f=setup(), p=await f.enrolled("professor"), b=await f.enrolled();
  p.attachment.version=2;
  delete p.attachment.player.hovering;
  f.wake();
  assert.equal(p.attachment.player.hovering,false);
  const home=rooms.find(room=>room.id==="home");
  await f.send(p,{type:"move",x:home.x+1,z:home.z,dir:-1});
  const count=b.received.length;
  await f.send(p,hover(true));
  assert.equal(p.last.player.x,home.x+1);
  await f.send(p,cancel);
  assert.equal(p.last.action,"cancel");
  await f.send(p,hover(true));
  assert.equal(b.received.length,count);
  const late=await f.enrolled();
  assert.equal(late.last.players.find(player=>player.id===p.id).hovering,false);
  await f.send(p,{type:"move",x:0,z:0,dir:1});
  assert.equal(b.last.player.hovering,true);
  assert.equal(b.last.player.x,0);
});

test("direct messages stay between active endpoints, including after hibernation and replacement",async()=>{
 const f=setup(),a=await f.enrolled("A"),b=await f.enrolled("B"),c=await f.enrolled("professor");
 const msg={type:"direct",text:"only the chosen person can read this",to:b.id};
 await f.send(c,{type:"mode",mode:"chat"});
 assert.equal((await f.send(a,msg)).reason,"focus");
 await f.send(a,{type:"mode",mode:"chat"});
 assert.equal((await f.send(a,msg)).reason,"quiet");
 await f.send(b,{type:"mode",mode:"question"});
 const spectator=c.received.length;
 assert.equal((await f.send(a,{type:"chat",to:b.id,text:msg.text})).reason,"invalid");
 assert.equal((await f.send(a,{...msg,to:a.id})).reason,"invalid");
 f.wake();
 const echo=await f.send(a,{...msg,id:c.id,nick:"forged",receipt:"x"});
 assert.deepEqual(echo,{type:"direct",text:msg.text,id:a.id,nick:"Mooncake",to:b.id,toNick:"Mooncake"});
 assert.deepEqual(echo,b.last);
 assert.equal(c.received.length,spectator);
 const replacement=await f.connect();
 const w=await f.send(replacement,{type:"resume",token:b.token});
 assert.equal(w.type,"welcome");
 assert.equal(b.readyState,3);
 assert.ok(!JSON.stringify(w).includes(msg.text));
 const reply=await f.send(replacement,{type:"direct",to:a.id,text:"received privately"});
 assert.deepEqual(a.last,reply);
 assert.equal(reply.type,"direct");
 assert.ok(![...f.kv.values()].some(v=>v.includes(msg.text)||v.includes(reply.text)));
 assert.ok(!JSON.stringify([a.attachment,replacement.attachment,c.received]).includes(msg.text));
 await f.send(replacement,{type:"logout"});
 assert.equal((await f.send(c,msg)).reason,"away");
});

test("public questions, two-party answers, author-only consent and exact-answer publication",async t=>{
 let now=1800000000000;
 t.mock.method(Date,"now",()=>now);
 const f=setup(),a=await f.enrolled("A"),b=await f.enrolled("B"),c=await f.enrolled("ta1");
 for(const ws of [a,b,c])await f.send(ws,{type:"mode",mode:"question"});
 const q=(await f.send(a,{type:"ask",text:"Why use BFS?"})).questions[0];
 assert.equal(q.author,a.id);assert.deepEqual(c.last.questions[0],q);
 const answer={type:"answer",question:q.id,text:"private unless the answerer agrees"};
 assert.equal((await f.send(a,answer)).reason,"invalid");
 assert.equal((await f.send(b,{...answer,to:c.id})).reason,"invalid");
 const spectator=c.received.length;
 const reply=await f.send(b,answer);
 assert.equal(reply.type,"direct");assert.equal(reply.to,a.id);
 assert.equal(reply.text,answer.text);assert.equal(reply.question,q.id);
 assert.ok(reply.receipt);assert.equal(a.last.receipt,undefined);
 assert.equal(a.last.answer,reply.answer);
 assert.equal(c.received.length,spectator);
 const follow={type:"direct",to:a.id,text:"another private message"};
 await f.send(b,follow);
 assert.equal(a.last.receipt,undefined);assert.equal(a.last.answer,undefined);
 assert.ok(!JSON.stringify([...f.kv.values(),a.attachment,b.attachment,c.received]).includes(reply.text));
 f.wake();
 const d=await f.enrolled("A");assert.deepEqual(d.last.questions[0],q);
 const publish={...answer,type:"publishAnswer",audience:"class",answer:reply.answer,receipt:reply.receipt};
 assert.equal((await f.send(c,publish)).reason,"forbidden");
 assert.equal((await f.send(a,publish)).reason,"invalid");
 assert.equal((await f.send(b,{...publish,text:follow.text})).reason,"forbidden");
 now+=5000;
 const shared=await f.send(b,publish);
 assert.deepEqual(c.last,shared);
 const publicReply=shared.questions[0].answers[0];
 assert.deepEqual(publicReply,{id:reply.answer,author:b.id,nick:reply.nick,student:true,text:reply.text,at:now});
 assert.ok(!JSON.stringify(shared).includes(reply.receipt));
 assert.ok(!JSON.stringify([...f.kv.values(),c.received]).includes(follow.text));
 assert.equal((await f.send(b,publish)).reason,"invalid");
 await f.send(c,{type:"answer",question:q.id,audience:"class",text:"Another response"});
 assert.equal(a.last.questions[0].answers.length,2);
 await f.send(b,{type:"removeQuestion",question:q.id,answer:reply.answer});
 assert.equal(c.last.questions[0].answers.length,1);
 assert.equal((await f.send(b,publish)).reason,"forbidden","a signed receipt cannot restore a removed answer");
 assert.equal((await f.send(b,{type:"removeQuestion",question:q.id})).reason,"forbidden");
 now+=1001;
 await f.send(c,{type:"removeQuestion",question:q.id});
 assert.deepEqual(a.last.questions,[]);
 assert.equal((await f.send(b,publish)).reason,"missingQuestion");
 now+=5000;
 const kept=(await f.send(a,{type:"ask",text:"Semester example"})).questions[0];
 await f.send(b,{type:"answer",question:kept.id,audience:"class",text:"A public response"});
 now+=16*7*86400000;
 await f.room.alarm();
 f.wake();
 const later=await f.enrolled('B');
 assert.equal(later.last.questions.length,1);
 assert.equal(later.last.questions[0].id,kept.id);
 assert.equal(later.last.questions[0].answers[0].text,"A public response");
 assert.ok(!JSON.stringify(later.last).includes(reply.text));
});

const archiveQuery={type:'archive',request:91,week:0,search:'',featured:false,page:0};
test("the library keeps the full term by week, independent from the recent chat window",async t=>{
 let now=1800000000000;
 t.mock.method(Date,'now',()=>now);
 const f=setup(),a=await f.enrolled('A'),prof=await f.enrolled('professor'),ta=await f.enrolled('ta2');
 assert.equal((await f.send(await f.connect(),archiveQuery)).reason,'credentials');
 assert.equal((await f.send(a,{type:'setWeek',week:2})).reason,'forbidden');
 assert.equal((await f.send(ta,{type:'setWeek',week:0})).reason,'invalid');
 assert.equal((await f.send(ta,{type:'setWeek',week:6})).week,6);
 await f.send(a,{type:'mode',mode:'question'});
 assert.equal((await f.send(a,{type:'ask',text:'bad week',week:17})).reason,'invalid');
 const first=(await f.send(a,{type:'ask',text:'Early topic'})).questions[0];
 assert.equal(first.week,6);
 for(let n=1;n<=34;n++){
  now+=1001;
  const posted=await f.send(a,{type:'ask',text:'Topic '+n,week:8});
  assert.equal(posted.type,'questions');
  assert.ok(posted.questions.length<=30);
 }
 assert.equal(prof.last.questions.length,30);
 f.wake();
 const b=await f.enrolled('B');
 assert.equal(b.last.week,6);
 assert.equal(b.last.questions.length,30);
 assert.equal(b.last.questions[0].text,'Topic 5');
 await f.send(b,{type:'mode',mode:'chat'});
 await f.send(b,{type:'answer',question:first.id,text:'Just between us'});
 await f.send(b,{type:'answer',question:first.id,text:'A public BFS answer',audience:'class'});
 assert.equal(prof.last.type,'questions');
 assert.ok(!prof.last.questions.some(q=>q.id===first.id));
 const previous=b.received.length;
 const shelf=await f.send(a,{...archiveQuery,week:6,search:'bFs'});
 assert.equal(shelf.type,'archive');
 assert.equal(shelf.request,archiveQuery.request);
 assert.equal(shelf.total,1);
 assert.equal(shelf.counts[8],34);
 assert.equal(shelf.items[0].id,first.id);
 assert.deepEqual(shelf.items[0].answers.map(a=>a.text),['A public BFS answer']);
 assert.equal(b.received.length,previous,'searches are not broadcast');
 assert.equal((await f.send(prof,{...archiveQuery,search:'between'})).total,0);
 const page=await f.send(b,{...archiveQuery,week:8,page:1});
 assert.equal(page.page,1);
 assert.equal(page.items.length,10);
 assert.equal(page.items[0].text,'Topic 24');
 for(const input of [{request:{}},{week:17},{featured:1},{page:-1},{search:'a'.repeat(65)}]){
  assert.equal((await f.send(b,{...archiveQuery,...input})).reason,'invalid');
 }
 const refile={type:'fileQuestion',question:first.id,week:16};
 assert.equal((await f.send(a,refile)).reason,'forbidden');
 assert.equal((await f.send(prof,{...refile,week:'3'})).reason,'invalid');
 assert.equal((await f.send(prof,refile)).type,'questions');
 f.wake();
 const week16=await f.send(ta,{...archiveQuery,week:16});
 assert.equal(week16.total,1);assert.equal(week16.items[0].id,first.id);
 assert.equal(week16.items[0].answers[0].student,true);
 assert.equal(week16.counts[6],0);
 await f.send(ta,{type:'removeQuestion',question:first.id});
 f.wake();
 assert.equal((await f.send(ta,archiveQuery)).total,34);
 assert.equal((await f.send(ta,{...archiveQuery,week:16})).total,0);
});
test("old public questions migrate once, in order, without claiming an unknown week",async()=>{
 const f=setup(),a=await f.enrolled('A'),ta=await f.enrolled('ta1');
 const old=(p,n)=>({id:randomUUID(),author:p.id,nick:'Cloud',at:1,text:'Old '+n});
 const older={...old(a,1),answers:[old(ta,2)]},newer={...old(a,3),answers:[]};
 f.kv.put('questions',JSON.stringify([older,newer]));
 f.wake();f.wake();
 assert.ok(!f.kv.has('questions'));
 const list=(await f.send(a,{...archiveQuery,week:-1})).items;
 assert.deepEqual(list.map(q=>q.id),[newer.id,older.id]);
 assert.equal(list[1].student,true);assert.equal(list[1].answers[0].student,false);
 assert.equal(list[0].week,0);
 await f.send(ta,{type:'fileQuestion',question:newer.id,week:4});
 f.wake();
 assert.equal((await f.send(a,{...archiveQuery,week:-1})).total,1);
 assert.equal((await f.send(a,{...archiveQuery,week:4})).items[0].id,newer.id);
});
test("faculty feature only public student posts, crediting their authors once across races, disconnects and wake",async()=>{
 const f=setup(),a=await f.enrolled('A'),b=await f.enrolled('B');
 const prof=await f.enrolled('professor'),ta=await f.enrolled('ta1'),assistant=await f.enrolled('ta2');
 for(const ws of [a,b,ta])await f.send(ws,{type:'mode',mode:'question'});
 const q=(await f.send(a,{type:'ask',text:'What is a cut?',week:11})).questions[0];
 const award={type:'award',question:q.id,xp:99999,role:'professor',id:b.id};
 assert.equal((await f.send(b,award)).reason,'forbidden');
 const privateReply=await f.send(b,{type:'answer',question:q.id,text:'This stays between us.'});
 assert.equal((await f.send(assistant,{...award,answer:privateReply.answer})).reason,'missingQuestion');
 const reply=(await f.send(b,{type:'answer',question:q.id,text:'A partition of vertices.',audience:'class'})).questions[0].answers[0];
 const staffReply=(await f.send(ta,{type:'answer',question:q.id,text:'An example.',audience:'class'})).questions[0].answers[1];
 assert.equal((await f.send(prof,{...award,answer:staffReply.id})).reason,'notStudent');
 assert.equal((await f.send(ta,{...award,answer:staffReply.id})).reason,'forbidden');
 await f.send(prof,{type:'leaderboard'});
 const results=await Promise.all([f.send(ta,award),f.send(prof,award)]);
 assert.deepEqual(results.map(x=>x.reason||x.type).sort(),['awarded','questions']);
 assert.equal(a.attachment.player.xp,20);
 assert.equal(a.received.filter(m=>m.type==='featured').length,1);
 assert.equal(a.received.find(m=>m.type==='featured').kind,'question');
 assert.ok(!b.received.some(m=>m.type==='featured'));
 assert.equal(a.received.filter(m=>m.type==='private').at(-1).private.xp,20);
 assert.equal(b.attachment.player.xp,0);
 assert.equal(a.last.questions[0].award.xp,20);
 assert.equal((await f.send(prof,{type:'leaderboard'})).members[0].xp,20);
 b.readyState=3;f.room.webSocketClose(b,1000);
 const pickAnswer={...award,answer:reply.id,id:a.id};
 assert.equal((await f.send(assistant,pickAnswer)).type,'questions');
 const ranking=(await f.send(prof,{type:'leaderboard'})).members;
 assert.deepEqual(ranking.map(p=>[p.id,p.xp]),[[b.id,30],[a.id,20]]);
 f.wake();
 assert.equal((await f.send(prof,pickAnswer)).reason,'awarded');
 assert.equal((await f.send(prof,award)).reason,'awarded');
 const back=await f.connect(),welcome=await f.send(back,{type:'resume',token:b.token});
 assert.equal(welcome.private.xp,30);assert.equal(welcome.private.coins,0);
 const featured=await f.send(back,{...archiveQuery,week:11,featured:true});
 assert.equal(featured.total,1);assert.equal(featured.featuredCount,1);
 assert.equal(featured.items[0].answers[0].award.xp,30);
 assert.ok(!JSON.stringify(featured).includes('between us'));
 assert.ok(!JSON.stringify(featured).includes(privateReply.receipt));
 assert.ok(!JSON.stringify(featured).includes('Private Name'));
});
test("four thirty-slot pages survive a wake and replace the oldest only on post 121",async t=>{
 let now=1800000000000;
 t.mock.method(Date,'now',()=>now);
 const f=setup(),a=await f.enrolled('A');
 for(let i=0;i<120;i++){
  now+=1001;
  const posted=await f.send(a,{type:'note',text:'Post '+i,slot:i});
  assert.equal(posted.notes.length,i+1);
  assert.equal(posted.notes.at(-1).slot,i);
 }
 f.wake();
 const b=await f.enrolled('B');
 assert.equal(b.last.notes.length,120);
 assert.equal(b.last.notes[119].slot,119);
 const last=await f.send(b,{type:'note',text:'Newest'});
 assert.equal(last.notes.length,120);
 assert.equal(last.notes[0].text,'Post 1');
 assert.equal(last.notes.at(-1).slot,0);
 assert.equal(last.notes.at(-1).text,'Newest');
});

test("square notes choose free slots on conflicts, survive a wake and can only be moved by owner or staff",async()=>{
 const f=setup(),a=await f.enrolled(),b=await f.enrolled('B'),ta=await f.enrolled('ta1');
 const note={type:'note',text:'Study group',slot:8,color:5};
 await f.send(a,note);
 const first=b.last.notes[0];
 assert.deepEqual([first.slot,first.color],[8,5]);
 await f.send(b,{...note,color:2});
 const second=a.last.notes[1];
 assert.notEqual(second.slot,8);
 assert.equal(second.color,2);
 f.wake();
 const move={type:'moveNote',id:first.id,slot:10};
 assert.equal((await f.send(b,move)).reason,'forbidden');
 assert.equal((await f.send(a,{...move,slot:second.slot})).reason,'slotTaken');
 await f.send(a,move);
 assert.deepEqual(b.last.notes[0],{...first,slot:10});
 await f.send(ta,{...move,slot:23});
 assert.deepEqual(a.last.notes[0],{...first,slot:23});
 assert.equal((await f.send(b,{...note,color:6})).reason,'invalid');
 assert.equal((await f.send(ta,{...move,slot:120})).reason,'invalid');
 assert.deepEqual(JSON.parse(f.kv.get('notes')),[{...first,slot:23},second]);
});
test('collection checks class release, private progress and position before sharing only the selected friend',async()=>{
 const {habitats}=await import('../docs/academy/companion-rules.js');
 const f=setup(),a=await f.enrolled(),b=await f.enrolled('B'),prof=await f.enrolled('professor');
 const go=async (ws,unit)=>f.send(ws,{type:'move',x:habitats[unit].x,z:habitats[unit].z,dir:1});
 const collect={type:'collect',unit:1},buddy={type:'companion',unit:1};
 assert.equal((await f.send(a,{type:'collect',unit:0})).reason,'closer');
 await go(a,1);
 assert.equal((await f.send(a,collect)).reason,'locked');
 assert.equal((await f.send(a,buddy)).reason,'locked');
 await f.send(prof,{type:'release',unit:1,open:true});
 assert.equal((await f.send(a,collect)).reason,'locked');
 await f.send(a,{type:'journal',kind:'read',unit:1});
 await f.send(prof,{type:'release',unit:1,open:false});
 assert.equal((await f.send(a,collect)).reason,'locked');
 await f.send(prof,{type:'release',unit:1,open:true});
 const before=b.received.length;
 assert.deepEqual((await f.send(a,collect)).private.collection,[1]);
 assert.equal(b.received.length,before);
 assert.equal((await f.send(a,buddy)).private.companion,1);
 assert.equal(b.last.player.companion,1);
 assert.ok(!('collection' in b.last.player));
 assert.ok(!('albumComplete' in b.last.player));
 assert.equal((await f.send(b,buddy)).reason,'locked');
 assert.equal((await f.send(a,{...buddy,unit:null})).private.companion,null);
 assert.equal(b.last.player.companion,null);
 await go(prof,22);
 const staff=(await f.send(prof,{type:'collect',unit:22})).private;
 assert.deepEqual(staff.collection,[22]);assert.equal(staff.xp,9999);
});
test('last companion credits 200 XP exactly once across reconnects, including unit zero as a follower',async()=>{
 const {habitats}=await import('../docs/academy/companion-rules.js');
 const f=setup(),a=await f.enrolled(),observer=await f.enrolled('B');
 const key='member:'+a.id,m=JSON.parse(f.kv.get(key));
 m.collection=habitats.slice(1).map(h=>h.unit);
 f.kv.put(key,JSON.stringify(m));f.wake();
 const go={type:'move',x:habitats[0].x,z:habitats[0].z,dir:1},last={type:'collect',unit:0};
 await f.send(a,go);
 const done=(await f.send(a,last)).private;
 assert.equal(done.albumComplete,true);assert.equal(done.collection.length,23);
 assert.equal(done.xp,m.xp+200);assert.equal(done.coins,m.coins);
 assert.equal(observer.last.player.xp,done.xp);
 assert.deepEqual((await f.send(a,last)).private,done);
 await f.send(a,{type:'companion',unit:0});
 assert.equal(observer.last.player.companion,0);
 f.wake();
 const back=await f.connect(),w=await f.send(back,{type:'resume',token:a.token});
 assert.deepEqual(w.private,{...done,companion:0});
 await f.send(back,go);
 assert.deepEqual((await f.send(back,last)).private,w.private);
});

test('flight altitude is public only in flight and a landing includes the selected ground point atomically',async()=>{
 const f=setup(), pilot=await f.enrolled("professor"),peer=await f.enrolled("A");
 const pose={type:"move",x:1.2,z:-38.5,dir:1,altitude:44};
 assert.equal((await f.send(peer,pose)).reason,"invalid");
 assert.equal((await f.send(peer,hover(true))).reason,"locked");
 await f.send(pilot,hover(true));
 for(const altitude of [0,-1,55,"32",null])assert.equal((await f.send(pilot,{...pose,altitude})).reason,"invalid");
 await f.send(pilot,pose);
 assert.deepEqual(peer.last,{...pose,id:pilot.id});
 f.wake();
 const other=await f.enrolled("B");
 assert.equal(other.last.players.find(p=>p.id===pilot.id).altitude,44);
 assert.equal((await f.send(pilot,{...hover(false),landing:{x:1,z:105,dir:1}})).reason,'invalid');
 const landing={x:.05,z:-29.2,dir:-1};
 const down=(await f.send(pilot,{...hover(false),landing})).player;
 assert.equal(down.hovering,false);assert.equal(down.altitude,undefined);
 assert.deepEqual([down.x,down.z,down.dir],[landing.x,landing.z,-1]);
 assert.equal(peer.last.player.hovering,false);
 await f.send(pilot,hover(true));await f.send(pilot,pose);
 await f.send(pilot,{...cancel,landing});
 assert.equal(pilot.attachment.player.x,landing.x);
 assert.equal(pilot.attachment.player.altitude,undefined);
 await f.send(pilot,hover(true));await f.send(pilot,pose);
 await f.send(pilot,{type:'sit',seat:'ic3'});
 assert.equal(peer.last.player.altitude,undefined);
 assert.equal(peer.last.player.hovering,false);
});

test("railway authority survives wake and handoff, releases on disconnect and resets with an empty room",async t=>{
 t.mock.timers.enable({apis:["Date","setTimeout"],now:1800000000000});
 const f=setup(),a=await f.enrolled("professor"),b=await f.enrolled(),c=await f.enrolled("B");
 const train=(ws,action)=>f.send(ws,{type:"train",action,x:0,z:36,xp:9999,driver:ws.id,distance:100,riders:[ws.id]});
 const platform={type:"move",x:0,z:36,dir:1};
 assert.equal((await train(a,"drive")).reason,"trainNear");
 await f.send(c,{type:"sit",seat:"ic1"});
 assert.equal((await train(c,"board")).reason,"trainNear");
 await f.send(c,{type:"stand",x:0,z:36,dir:1});
 assert.equal((await train(c,"drive")).reason,"trainDriver");
 await f.send(a,platform);await f.send(b,platform);
 await f.send(a,hover(true));
 assert.equal((await train(a,"board")).reason,"trainNear");
 await f.send(a,hover(false));
 f.room.save(b,f.room.clients.get(b),{...f.room.member(b.id),xp:levels[9]});
 const [first,second]=await Promise.all([train(a,"drive"),train(b,"drive")]);
 assert.deepEqual(first.train,{distance:0,driver:a.id,running:false,riders:[a.id],blocked:[]});
 assert.equal(second.reason,"trainBusy");
 assert.deepEqual((await train(b,"board")).train.riders,[a.id,b.id]);
 for(const action of ["start","release","stop"])assert.equal((await train(b,action)).reason,"forbidden");
 for(const command of [{type:"sit",seat:"ic1"},{type:"stand",x:25,z:23,dir:1},hover(true)]){
  assert.equal((await f.send(a,command)).reason,"trainRide");
 }
 await f.send(a,{type:"move",x:25,z:23,dir:1});
 assert.equal(a.attachment.player.x,0);
 f.room.train.dispose();f.wake();
 const replacement=await f.connect();
 const w=await f.send(replacement,{type:"resume",token:a.token});
 assert.equal(w.train.driver,a.id);
 assert.deepEqual(w.train.riders,[a.id,b.id]);
 assert.equal((await train(replacement,"start")).train.running,true);
 assert.equal((await train(c,"board")).reason,"trainJump");
 for(let i=0;i<10;i++)t.mock.timers.tick(200);
 f.room.webSocketClose(replacement,1000);
 const stopped=b.received.findLast(m=>m.type==="train").train;
 assert.deepEqual(stopped.riders,[b.id]);
 assert.equal(stopped.running,false);
 assert.equal(stopped.driver,null);assert.ok(stopped.distance>0);
 assert.equal((await train(b,"drive")).train.driver,b.id);
 f.room.webSocketClose(b,1000);
 assert.ok(f.room.train.snapshot().distance>0);
 f.room.webSocketClose(c,1000);
 assert.equal(f.room.train.snapshot().distance,0);
 f.wake();
 const newcomer=await f.enrolled();
 assert.deepEqual(newcomer.last.train,{distance:0,driver:null,running:false,riders:[],blocked:[]});
});

test("both classes see the same railway stop and the displaced pedestrian receives the authoritative move",async t=>{
 t.mock.timers.enable({apis:["Date","setTimeout"],now:1800000000000});
 const f=setup(),driver=await f.enrolled("professor"),a=await f.enrolled("A"),b=await f.enrolled("B");
 const run=(ws,action)=>f.send(ws,{type:"train",action});
 const front={type:"move",x:10,z:40.5,dir:-1};
 await f.send(a,front);await f.send(driver,{type:"move",x:0,z:36,dir:1});
 await run(driver,"drive");
 const stop=await run(driver,"start");
 assert.deepEqual(stop.train.blocked,[a.id]);
 assert.deepEqual(stop,b.last);
 assert.deepEqual(stop,a.last);
 for(let i=0;i<25;i++)t.mock.timers.tick(200);
 assert.equal(a.last.train.distance,0);
 assert.deepEqual(a.last.train.blocked,[]);
 const move=a.received.at(-2);
 assert.deepEqual(b.received.at(-2),move);
 assert.equal(move.rail,true);
 assert.equal(move.id,a.id);
 assert.ok(Math.abs(move.z-front.z)>2);
 assert.equal(a.attachment.player.z,move.z);
 assert.deepEqual(await f.send(a,front),move,"a stale packet must not undo the forced clearance");
 t.mock.timers.tick(200);
 assert.ok((await run(driver,"stop")).train.distance>0);
 assert.deepEqual((await run(driver,"release")).train.driver,null);
});

test("term reports require professor auth, persist by KST week and count confirmed student actions only",async t=>{
  t.mock.timers.enable({apis:["Date"],now:Date.parse('2027-03-09T10:00:00+09:00')});
  const h=setup(),prof=await h.enrolled('professor'),ta=await h.enrolled('ta1');
  const people=[];
  for(let i=0;i<5;i++)people.push(await h.enrolled('A'));
  const student=people[0], ask={type:'termReport',period:'mid'};
  for(const who of [student,ta])assert.equal((await h.send(who,ask)).reason,'forbidden');
  assert.equal((await h.send(prof,{...ask,period:'other'})).reason,'invalid');
  const welcome=student.received.find(m=>m.type==='welcome');
  assert.equal(welcome.pulseWeek,2);
  assert.equal(welcome.termTracking,true);
  await h.send(prof,{type:'release',unit:1,open:true});
  const lab={type:'reviewAction',unit:0};
  await h.send(student,lab);
  await h.send(student,{type:'sit',seat:'l11'});
  await h.send(student,{...lab,unit:1});
  await h.send(student,{...lab,unit:2});
  await h.send(student,{type:'journal',unit:1,kind:'attempt',score:25});
  await h.send(student,{type:'journal',unit:1,kind:'mission',score:100});
  let all=(await h.send(prof,ask)).report.groups[0];
  assert.equal(all.students,5);
  assert.equal(all.reviewers,0);
  assert.equal(all.weeks[1].seated,1);
  assert.equal(all.units[0].attempted,1);
  assert.equal(all.units[0].firstPass,null);
  await h.send(student,lab);
  await h.send(student,lab);
  for(const user of people){
    const m={type:'termPulse',week:2,values:[1,2,3,4,5]};
    assert.equal((await h.send(user,m)).recorded,true);
    assert.equal((await h.send(user,m)).recorded,false);
  }
  h.wake();
  const response=await h.send(prof,ask);
  all=response.report.groups[0];
  assert.equal(all.reviewers,1);
  assert.equal(all.repeatReviewers,0);
  assert.deepEqual(all.pulse,[]); // Publish the aggregate only after the survey week.
  assert.equal(all.units.find(u=>u.unit===1).mission,1);
  for(const user of [ta,...people]){
    assert.ok(!user.received.some(x=>x.type==='termReport'));
    assert.ok(!JSON.stringify(response).includes(user.id));
  }
  assert.doesNotMatch(JSON.stringify(response),/Mooncake|Private Name|@|author|token|answers|nick|password/);
  assert.equal(h.room.closedReport('mid'),null);
  t.mock.timers.tick(50*86400000);
  const env={ACADEMY:{get:()=>h.room,idFromName:s=>s}};
  await worker.scheduled({scheduledTime:Date.now()},env);
  assert.equal(h.room.closedReport('mid').status,'closed');
  assert.equal(h.room.closedReport('mid').groups[0].pulse[0].pressure,5);
  assert.equal(h.room.closedReport('mid').groups[0].pulse[0].presence,0);
  assert.equal(h.room.closedReport('final'),null);
  await h.send(prof,ask);
  assert.ok(!prof.received.at(-1).report);
});

test("report reader authorizes only a scoped header and cannot access a live class",async()=>{
  const bearer='3'.repeat(64),url='https://example.com/term-report/2027-1/mid';
  const hash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(bearer))).toString('hex');
  let count=0,closed=false;
  const env={TERM_READER_SHA256:hash,ACADEMY:{get:()=>({closedReport(p){
    count++;return closed?{period:p,status:'closed',groups:[]}:null;
  }}),idFromName:v=>v}};
  const send=(key,extra={},path=url)=>worker.fetch(new Request(path,{headers:{Authorization:'Bearer '+key,...extra}}),env);
  assert.equal((await send('4'.repeat(64))).status,404);
  assert.equal((await send(bearer,{Origin:'https://example.com'})).status,404);
  assert.equal((await send(bearer,{},url+'?s=1')).status,404);
  assert.equal((await send(bearer,{},url+'dle')).status,404);
  assert.equal(count,0);
  assert.equal((await send(bearer)).status,204);
  closed=true;
  const reply=await send(bearer);
  assert.match(reply.headers.get('Cache-Control'),/no-store/);
  assert.deepEqual(await reply.json(),{period:'mid',status:'closed',groups:[]});
});
