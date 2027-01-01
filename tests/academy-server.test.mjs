// Node 24+, in-memory Workers interfaces. No deployed users or secrets.
import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { randomUUID } from "node:crypto";
import { seats } from "../docs/academy/land-map.js";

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
  assert.equal(student.players[0].progress, null);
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
  assert.equal(b.last.player.progress,null);
  await f.send(a,{type:"profile",share:true});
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
