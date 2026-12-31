// Node 24+, no npm packages. Run: node --test tests/worker.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { deflateSync, crc32 } from "node:zlib";
import { randomBytes } from "node:crypto";
import room from "../docs/room.json" with { type: "json" };

// Replace only the Workers runtime interfaces. Execute the real Worker module.
const hooks = registerHooks({
  resolve(spec, context, next) {
    if (spec !== "cloudflare:workers") return next(spec, context);
    const base = "export class DurableObject { constructor(ctx,env){ this.ctx=ctx; this.env=env } }";
    return { url: "data:text/javascript," + encodeURIComponent(base), shortCircuit: true };
  }
});
const { default: worker, CafeRoom } = await import("../cloud/worker.js");
hooks.deregister();

class Socket {
  readyState = 1;
  sent = [];
  send(text) { this.sent.push(JSON.parse(text)); }
  close() { this.readyState = 3; }
  serializeAttachment(data) {
    assert.ok(Buffer.byteLength(JSON.stringify(data)) < 2048);
    this.attachment = structuredClone(data);
  }
  deserializeAttachment() { return structuredClone(this.attachment); }
  get last() { return this.sent.at(-1); }
}
globalThis.WebSocketRequestResponsePair = class {
  constructor(request, response) { Object.assign(this, { request, response }); }
};
globalThis.WebSocketPair = class {
  constructor() { this[0] = {}; this[1] = new Socket(); }
};
const HttpResponse = globalThis.Response;
globalThis.Response = class extends HttpResponse {
  constructor(body, init) {
    if (init?.status === 101) return init;
    super(body, init);
  }
};

function fixture() {
  const db = new Map(), sockets = [], counter = { reads: 0, writes: 0 };
  const kv = {
    get(key) { counter.reads++; return db.get(key); },
    put(key, value) { counter.writes++; db.set(key, value); },
    delete(key) { counter.writes++; return db.delete(key); },
    list({ prefix, limit }) {
      return [...db.entries()].filter(([key]) => key.startsWith(prefix))
        .sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).slice(0, limit);
    }
  };
  const ctx = {
    storage: { kv, async setAlarm(at) { ctx.nextAlarm = at; } },
    getWebSockets: () => sockets.filter(ws => ws.readyState === 1),
    acceptWebSocket(ws) { sockets.push(ws); },
    setWebSocketAutoResponse(pair) { ctx.auto = pair; },
    getWebSocketAutoResponseTimestamp(ws) { return ws.autoTime || null; }
  };
  let cafe = new CafeRoom(ctx, {});
  const message = (ws, object) => cafe.webSocketMessage(ws, JSON.stringify(object));
  const connect = async () => {
    assert.equal((await cafe.fetch()).status, 101);
    return sockets.at(-1);
  };
  const join = async (name, avatar = "cat", options = {}) => {
    const ws = await connect();
    await message(ws, { type: "join", name, avatar, ...options });
    assert.equal(ws.last.type, "welcome");
    ws.id = ws.last.id;
    return ws;
  };
  return {
    ctx, db, counter, connect, join, message,
    get cafe() { return cafe; },
    wake() { cafe = new CafeRoom(ctx, {}); }
  };
}

function avatar(width = 75) {
  const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
  const chunk = (tag, bytes) => {
    const body = Buffer.concat([Buffer.from(tag), bytes]);
    return Buffer.concat([u32(bytes.length), body, u32(crc32(body))]);
  };
  const rows = Array.from({ length: 50 }, () => Buffer.concat([Buffer.from([0]), randomBytes(width * 4)]));
  const image = Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", Buffer.concat([u32(width), u32(rows.length), Buffer.from([8, 6, 0, 0, 0])])),
    chunk("IDAT", deflateSync(Buffer.concat(rows))), chunk("IEND", Buffer.alloc(0))
  ]);
  return "data:image/png;base64," + image.toString("base64");
}

test("edge router isolates rooms and restricts origins and endpoints", async () => {
  const valid = "example_-token_01234567890", endpoint = "/ws?room=" + valid;
  const env = { ROOMS: { idFromName: id => id, get: id => ({ fetch: () => new Response(id) }) } };
  const hit = (path, origin = "https://whlee-hgu.github.io", upgrade = "websocket") =>
    worker.fetch(new Request("https://example.workers.dev" + path, { headers: { Origin: origin, Upgrade: upgrade } }), env);
  assert.equal(await hit("/health").text(), "ok");
  assert.equal(hit("/").status, 404);
  for (const origin of ["", "null", "https://whlee-hgu.github.io.evil.example", "http://localhost.example", "http://whlee-hgu.github.io"]) {
    assert.equal(hit(endpoint, origin).status, 403);
  }
  for (const path of ["/ws", "/ws?room=short", endpoint + "&room=other", endpoint + "%2F", endpoint + "x".repeat(64)]) {
    assert.equal(hit(path).status, 400);
  }
  assert.equal(hit(endpoint, "http://localhost", "").status, 426);
  assert.equal(await hit(endpoint).text(), valid);
  assert.equal(await hit(endpoint + "2", "http://127.0.0.1:8787").text(), valid + "2");
  assert.equal(await hit(endpoint, "http://localhost:8000").text(), valid);
});

test("hand-drawn avatars survive hibernation and are removed on leave or replacement", async () => {
  const f = fixture(), drawing = avatar();
  const a = await f.join("  고래  ", drawing);
  assert.equal(a.last.players[0].name, "고래");
  assert.equal(a.last.players[0].avatar, drawing);
  assert.equal(f.db.size, 1);
  f.wake();
  const b = await f.join("별빛");
  assert.equal(a.last.player.id, b.id);
  assert.equal(b.last.players.find(p => p.id === a.id).avatar, drawing);
  const before = { ...f.counter };
  for (let i = 0; i < 10; i++) await f.message(a, { type: "move", x: 600 + i, y: 500, dir: -1 });
  assert.deepEqual(f.counter, before);
  assert.equal(b.last.x, 609);
  await f.message(a, { type: "profile", name: "햇빛", avatar: "sprout" });
  assert.equal(f.db.size, 0);
  assert.equal(b.last.player.name, "햇빛");
  await f.message(a, { type: "profile", name: "별", avatar: drawing });
  assert.equal(f.db.size, 1);
  a.close();
  f.wake();
  f.cafe.webSocketClose(a, 1006);
  assert.deepEqual(b.last, { type: "leave", id: a.id });
  assert.equal(f.db.size, 0);
  const count = b.sent.length;
  f.cafe.webSocketError(a);
  assert.equal(b.sent.length, count);
});

test("mixed views share the same visitor, location and study chair", async () => {
  const f = fixture(), a = await f.join("여행자"), b = await f.join("관찰자");
  const move = {type:"move", x:600, y:500, dir:1};
  await f.message(a,{...move,world:{x:-31.123,z:1.2}});
  assert.deepEqual(b.last.world,{x:-31.12,z:1.2});
  f.wake();
  const c = await f.join("친구");
  assert.equal(c.last.players.find(p=>p.id===a.id).world.x,-31.12);
  await f.message(a,{...move,world:{x:-1000,z:4}});
  assert.equal(b.last.world,null);
  const seat=room.seats[0];
  await f.message(a,{...move,x:seat.ax,y:seat.ay,world:{x:-5,z:-4}});
  await f.message(a,{type:"sit",seat:seat.id});
  assert.equal(b.last.seat,seat.id);
  assert.equal(c.last.world,null);
  await f.message(a,{type:"stand",x:seat.ax,y:seat.ay,dir:1,world:{x:-5,z:-4}});
  assert.deepEqual(b.last.world,{x:-5,z:-4});
});

test("simultaneous chair claims have one winner, stand and eviction release the seat", async () => {
  const f = fixture(), a = await f.join("A"), b = await f.join("B");
  const chair = room.seats[0];
  const near = { x: chair.ax, y: chair.ay, dir: 1 };
  const sit = { type: "sit", seat: chair.id };
  await f.message(a, sit);
  assert.equal(a.last.reason, "distance");
  for (const ws of [a, b]) await f.message(ws, { type: "move", ...near });
  await Promise.all([f.message(a, sit), f.message(b, sit)]);
  assert.equal(a.last.type, "state");
  assert.equal(a.last.seat, chair.id);
  assert.equal(b.last.reason, "taken");
  const since = a.last.since;
  f.wake();
  await f.message(a, { type: "move", x: 100, y: 100, dir: -1 });
  const c = await f.join("C");
  const p = c.last.players.find(p => p.id === a.id);
  assert.equal(p.x, chair.x);
  assert.equal(p.since, since);
  await f.message(a, { type: "stand", ...near });
  assert.equal(c.last.since, null);
  await f.message(b, sit);
  assert.equal(c.last.id, b.id);
  f.cafe.webSocketError(b);
  await f.message(a, sit);
  assert.equal(c.last.seat, chair.id);
  assert.equal(c.last.id, a.id);
});

test("all ten study spots broadcast to all connected students", async () => {
  const f = fixture(), students = [];
  for (const s of room.seats) {
    const ws = await f.join(s.id);
    await f.message(ws, { type: "move", x: s.ax, y: s.ay, dir: s.dir });
    students.push(ws);
  }
  for (const [index, ws] of students.entries()) await f.message(ws, { type: "sit", seat: room.seats[index].id });
  for (const ws of students) {
    assert.deepEqual(ws.sent.filter(e => e.type === "state").map(e => e.seat), room.seats.map(s => s.id));
  }
  assert.equal(f.counter.writes, 0);
});

test("idle heartbeat preserves active seats while stale sockets and orphan drawings expire", async () => {
  const f = fixture(), a = await f.join("A", avatar()), b = await f.join("B");
  assert.deepEqual(JSON.parse(f.ctx.auto.response), { type: "pong" });
  assert.deepEqual(JSON.parse(f.ctx.auto.request), { type: "ping" });
  a.attachment.seen = b.attachment.seen = 0;
  b.autoTime = new Date();
  f.wake();
  await f.cafe.alarm();
  assert.equal(a.readyState, 3);
  assert.equal(b.readyState, 1);
  assert.equal(f.db.size, 0);
  assert.equal(b.last.id, a.id);
  f.db.set("art:orphan", "old");
  b.close();
  f.wake();
  await f.cafe.alarm();
  assert.equal(f.db.size, 0);
});

test("invalid avatar, seat and coordinates are rejected before broadcast", async () => {
  const f = fixture(), a = await f.join("A");
  for (const [name, art] of [["<svg>", "cat"], ["a", "unknown"], ["b", avatar(513)], ["c", avatar().slice(0, -20)]]) {
    const ws = await f.connect();
    await f.message(ws, { type: "join", name, avatar: art });
    assert.equal(ws.last.reason, "profile");
  }
  assert.equal(a.sent.length, 1);
  await f.message(a, { type: "move", x: 4000, y: 10, dir: 1 });
  assert.equal(a.last.reason, "invalid");
  await f.message(a, { type: "sit", seat: "__proto__" });
  assert.equal(a.last.reason, "invalid");
  assert.equal(f.counter.writes, 0);
});

test("six halls share 60 distinct chairs, an active roster and a 100-person cap", async () => {
  const f = fixture(), students = [];
  const chairs = ["", "a2-", "a3-", "b1-", "b2-", "b3-"].flatMap((prefix, hall) =>
    room.seats.map(s => ({ ...s, hall, id: prefix + s.id })));
  assert.equal(chairs.length, 60);
  for (let n = 0; n < 65; n++) {
    const ws = await f.join("학생" + n, "cat", { hall: n % 6 });
    students.push(ws);
    assert.equal(ws.last.players.length, n + 1);
  }
  for (const [i, seat] of chairs.entries()) {
    const ws = students[i];
    await f.message(ws, { type: "move", x: seat.ax, y: seat.ay, dir: seat.dir });
    await f.message(ws, { type: "sit", seat: seat.id });
    assert.equal(ws.last.hall, seat.hall);
  }
  for (const ws of students) {
    assert.deepEqual(ws.sent.filter(e => e.type === "state").map(e => e.seat), chairs.map(s => s.id));
  }
  f.wake();
  const late = await f.join("방문객");
  assert.equal(late.last.players.length, 66);
  assert.equal(new Set(late.last.players.filter(p => p.seat).map(p => p.seat)).size, 60);
  assert.equal(late.last.players.filter(p => p.seat && p.hall === 5).length, 10);
  const chair = chairs[55];
  const near = { x: chair.ax, y: chair.ay, dir: -1 };
  await f.message(late, { type: "move", ...near });
  await f.message(late, { type: "sit", seat: chair.id });
  assert.equal(late.last.reason, "taken");
  await f.message(students[55], { type: "stand", ...near, hall: 0 });
  assert.equal(late.last.hall, 5);
  assert.equal(late.last.seat, null);
  await f.message(late, { type: "sit", seat: chair.id });
  assert.equal(late.last.hall, 5);
  assert.equal(late.last.seat, chair.id);
  for (let i = 66; i < 100; i++) students.push(await f.join("추가" + i));
  const full = students.at(-1).last.players;
  assert.equal(full.length, 100);
  assert.equal(full.filter(p => p.seat).length, 60);
  const extra = await f.connect();
  await f.message(extra, { type: "join", name: "초과", avatar: "cat" });
  assert.equal(extra.last.reason, "full");
  f.cafe.webSocketClose(late, 1000);
  await f.message(extra, { type: "join", name: "합류", avatar: "cat" });
  assert.equal(extra.last.players.length, 100);
  assert.equal(extra.last.players.filter(p => p.seat).length, 59);
  assert.equal(f.counter.writes, 0);
});

test("new map bounds and hall changes do not duplicate identical movement", async () => {
  const f = fixture(), a = await f.join("구버전"), b = await f.join("새버전");
  assert.equal(b.last.players[0].hall, 0);
  assert.equal(b.last.players[0].mode, "focus");
  const move = { type: "move", x: 700, y: 520, dir: 1, world: { x: -150, z: 150 } };
  await f.message(a, { ...move, hall: 4 });
  assert.equal(b.last.hall, 4);
  assert.deepEqual(b.last.world, move.world);
  const total = b.sent.length;
  await f.message(a, move);
  assert.equal(b.sent.length, total);
  await f.message(a, { ...move, hall: 1 });
  assert.equal(b.sent.length, total + 1);
  assert.equal(b.last.hall, 1);
  for (const hall of [6, -1, "3", 2.5, false]) {
    await f.message(a, { ...move, hall });
    assert.equal(a.last.reason, "invalid");
  }
  await f.message(a, { ...move, world: { x: 151, z: -1 } });
  assert.equal(b.last.world, null);
  assert.equal(b.last.hall, 1);
  // A socket established before the upgrade wakes in the original hall.
  delete a.attachment.player.mode;
  delete a.attachment.player.hall;
  f.wake();
  const c = await f.join("뒤늦게");
  const player = c.last.players.find(p => p.id === a.id);
  assert.equal(player.hall, 0);
  assert.equal(player.mode, "focus");
});

test("question and chat are opt-in across halls; focus receives no content or history", async () => {
  const f = fixture();
  const a = await f.join("질문자", "cat", { mode: "question" });
  const b = await f.join("친구", "bunny", { mode: "chat", hall: 5 });
  const quiet = await f.join("집중");
  assert.equal(quiet.last.players.find(p => p.id === a.id).mode, "question");
  const count = quiet.sent.length;
  const text = "두 항로를 비교해요";
  await f.message(a, { type: "chat", text, lesson: "routes", mode: "chat", name: "가짜", id: b.id });
  assert.equal(quiet.sent.length, count);
  assert.deepEqual(b.last, a.last);
  assert.deepEqual(b.last, { type: "chat", text, lesson: "routes", id: a.id, name: "질문자",
    mode: "question", now: b.last.now });
  assert.ok(Number.isFinite(b.last.now));
  assert.ok(!JSON.stringify(a.attachment).includes(text));
  await f.message(quiet, { type: "chat", text });
  assert.equal(quiet.last.reason, "focus");
  await f.message(a, { type: "mode", mode: "focus" });
  assert.deepEqual(quiet.last, { type: "mode", id: a.id, mode: "focus" });
  const before = a.sent.length;
  f.wake();
  await f.message(b, { type: "chat", text, lesson: "javascript:unsafe" });
  assert.equal("lesson" in b.last, false);
  assert.equal(a.sent.length, before);
  const late = await f.join("새손님", "rice", { mode: "chat" });
  assert.ok(!JSON.stringify(late.sent).includes(text));
  assert.equal(late.last.players.find(p => p.id === a.id).mode, "focus");
  await f.message(quiet, { type: "mode", mode: "question" });
  for (const lesson of ["wall", "merge", "dp", "desk"]) {
    await f.message(quiet, { type: "chat", text, lesson });
    assert.equal(late.last.lesson, lesson);
    assert.equal(b.last.lesson, lesson);
  }
  assert.equal(f.counter.writes, 0);
  assert.equal(f.db.size, 0);
});

test("chat sanitizes, enforces 160 Unicode characters and limits bursts", async () => {
  const f = fixture(), a = await f.join("보내기", "cat", { mode: "chat" });
  const b = await f.join("받기", "cat", { mode: "question" });
  await f.message(a, { type: "mode", mode: "unknown" });
  assert.equal(a.last.reason, "invalid");
  for (const text of ["안".repeat(161), "", null, ["hi"], "\n\u0000\u202e   "]) {
    await f.message(a, { type: "chat", text });
    assert.equal(a.last.reason, "chat");
  }
  assert.equal(b.sent.length, 1);
  await f.message(a, { type: "chat", text: " <b>\u202e\n 수식\t X < 2   " });
  assert.equal(b.last.text, "＜b＞ 수식 X ＜ 2");
  const long = "🌙".repeat(160);
  await f.message(a, { type: "chat", text: long });
  assert.equal(b.last.text, long);
  await f.message(a, { type: "chat", text: "셋" });
  await f.message(a, { type: "chat", text: "넷" });
  f.wake();
  await f.message(a, { type: "chat", text: "다섯" });
  assert.equal(a.last.reason, "slow");
  assert.equal(b.last.text, "넷");
});

test("only explicit revisions reach the class board; concurrent edits require a current base", async () => {
  const f = fixture(), a = await f.join("솔섬"), b = await f.join("종탑섬", "cat", { mode: "question" });
  assert.deepEqual(b.last.revisions, []);
  await f.message(b, { type: "chat", text: "대화에만 남기기", lesson: "wall" });
  const sketch = [[0, 0], [100, 80], [-1, -1], [200, 90], [300, 160]];
  await Promise.all([
    f.message(a, { type: "revise", base: 0, name: "위조", text: " x < y\n다시 보기 ", sketch, lesson: "routes" }),
    f.message(b, { type: "revise", base: 0, text: "경합" })
  ]);
  assert.equal(b.last.reason, "conflict");
  assert.equal(a.last.type, "board");
  assert.equal(a.last.id, a.id);
  assert.deepEqual(b.sent.at(-2), a.last);
  const first = a.last.revisions[0];
  assert.deepEqual(first, { rev: 1, name: "솔섬", text: "x ＜ y 다시 보기", now: first.now, sketch, lesson: "routes" });
  assert.equal(f.counter.writes, 1);
  assert.ok(!f.db.get("board").includes(a.id));
  assert.ok(!f.db.get("board").includes("대화에만"));
  assert.ok(!JSON.stringify(a.attachment).includes("다시 보기"));
  f.wake();
  const late = await f.join("뒤늦은 입장");
  assert.deepEqual(late.last.revisions, [first]);
  await f.message(b, { type: "revise", base: 1, sketch: [[11.12, 12]], lesson: "https://example.invalid" });
  const next = late.last.revisions.at(-1);
  assert.deepEqual(next, { rev: 2, name: "종탑섬", text: "", now: next.now, sketch: [[11.1, 12]] });
  assert.equal(late.last.id, b.id);
});

test("board rejects unsafe sketches, oversize notes and noninteger bases; throttles alongside chat", async () => {
  const f = fixture(), a = await f.join("스케치", "rice", { mode: "chat" });
  for (const sketch of [null, {}, "bad", [[300, 161]], [[-1, 1]], [["3", 4]],
    [[0, 0, 1]], [[309, 0]], [[1, null]], Array(361).fill([1, 2])]) {
    await f.message(a, { type: "revise", base: 0, sketch, text: "그림" });
    assert.equal(a.last.reason, "board");
  }
  await f.message(a, { type: "revise", base: 0, sketch: [[-1,-1]], text: " " });
  assert.equal(a.last.reason, "board");
  await f.message(a, { type: "revise", base: 0, sketch: [[1,2]], text: "가".repeat(161) });
  assert.equal(a.last.reason, "board");
  await f.message(a, { type: "revise", base: "0", text: "문자열" });
  assert.equal(a.last.reason, "conflict");
  assert.equal(f.counter.writes, 0);
  await f.message(a, { type: "revise", base: 0, sketch: Array(360).fill([300, 160]), text: "나".repeat(160) });
  assert.equal(a.last.revisions[0].sketch.length, 360);
  for (let i=0; i<3; i++) await f.message(a, { type: "chat", text: "하늘" });
  await f.message(a, { type: "revise", base: 1, text: "초과" });
  assert.equal(a.last.reason, "slow");
  assert.equal(f.counter.writes, 1);
});

test("15-record limit and seven-day expiry survive empty-room hibernation without postponing earlier records", async t => {
  const week = 7 * 86400 * 1000;
  let now = 1800000000000;
  t.mock.method(Date, "now", () => now);
  const f = fixture(), ws = await f.join("메모");
  for (let i=0; i<17; i++) {
    await f.message(ws, { type: "revise", base: i, text: "기록 " + i, lesson: "dp" });
    now += 2000;
  }
  const list = ws.last.revisions;
  assert.equal(list.length, 15);
  assert.equal(list[0].rev, 3);
  assert.equal(list.at(-1).rev, 17);
  f.cafe.webSocketClose(ws, 1000);
  f.wake();
  await f.cafe.alarm();
  assert.equal(f.ctx.nextAlarm, list[0].now + week);
  now = f.ctx.nextAlarm;
  f.wake();
  await f.cafe.alarm();
  assert.equal(f.ctx.nextAlarm, list[1].now + week);
  assert.deepEqual(JSON.parse(f.db.get("board")), list.slice(1));
  // A late alarm must never expose already-expired records to a new visitor.
  now = list[14].now + week - 1;
  f.wake();
  const reader = await f.join("다음 주");
  assert.deepEqual(reader.last.revisions, [list[14]]);
  f.cafe.webSocketClose(reader, 1000);
  now++;
  f.ctx.nextAlarm = null;
  f.wake();
  await f.cafe.alarm();
  assert.equal(f.db.size, 0);
  assert.equal(f.ctx.nextAlarm, null);
});

const passport = "12ab".repeat(8);
const blank = { xp: 0, coins: 0, drink: null, earned: [] };
const latestWallet = ws => ws.sent.findLast(event => event.type === "wallet");
const claim = (kind = "solve", unit = "routes") => ({ type: "earn", kind, unit });
const buy = drink => ({ type: "buy", drink });
const study = { type: "study" };
const fiveMinutes = 300_000;
const thirtyDays = 30 * 86400_000;

async function sit(f, ws, i = 0) {
  const place = room.seats[i];
  const near = { x: place.ax, y: place.ay, dir: 1 };
  await f.message(ws, { type: "move", ...near });
  await f.message(ws, { type: "sit", seat: place.id });
  assert.equal(ws.last.seat, place.id);
  return { type: "stand", ...near };
}

test("private anonymous wallets, public rank and drink, no name or passport in wallet events", async () => {
  const f = fixture(), b = await f.join("구경꾼");
  const a = await f.join("비밀손님", "puff", { passport, coins: 50, xp: 200, drink: "tea" });
  assert.deepEqual(a.last.wallet, blank);
  assert.equal(b.last.player.xp, 0);
  assert.equal(b.last.player.drink, null);
  assert.equal(f.db.size, 0);
  await f.message(a, { ...claim(), xp: 500, coins: 99, id: b.id });
  assert.deepEqual(a.last, { type: "wallet", xp: 60, coins: 20, drink: null, earned: ["solve:routes"] });
  assert.deepEqual(b.last, { type: "rank", id: a.id, xp: 60, drink: null });
  await f.message(a, buy("latte"));
  assert.deepEqual(a.last, { type: "wallet", xp: 60, coins: 10, drink: "latte", earned: ["solve:routes"] });
  assert.deepEqual(b.last, { type: "rank", id: a.id, xp: 60, drink: "latte" });
  await f.message(a, { type: "profile", name: "바꾼이름", avatar: "cat", passport: "0".repeat(32) });
  assert.equal(b.last.player.drink, "latte");
  f.wake();
  const c = await f.join("친구");
  const visible = c.last.players.find(p => p.id === a.id);
  assert.equal(visible.xp, 60);
  assert.equal(visible.drink, "latte");
  assert.deepEqual(c.last.wallet, blank);
  for (const packet of [b.sent.slice(1), c.last.players]) {
    assert.doesNotMatch(JSON.stringify(packet), /coins|earned|paidThrough|passport|wallet/);
  }
  for (const ws of [a,b,c]) assert.ok(!JSON.stringify(ws.sent).includes(passport));
  const stored = JSON.stringify([...f.db.values()]);
  for (const field of [a.id, "비밀손님", "바꾼이름", "passport", "name"]) assert.ok(!stored.includes(field));
  f.cafe.webSocketClose(a, 1000);
  f.wake();
  const restored = await f.join("새이름", "cat", { passport: passport.toUpperCase() });
  assert.deepEqual(restored.last.wallet, { xp: 60, coins: 10, drink: "latte", earned: ["solve:routes"] });
  const otherRoom = fixture();
  assert.deepEqual((await otherRoom.join("이웃", "cat", { passport })).last.wallet, blank);
});

test("twelve unique self-reported tasks, concurrent tabs, price thresholds and idempotent purchases", async () => {
  const f = fixture();
  const a = await f.join("한별", "cat", { passport }), b = await f.join("다른창", "rice", { passport });
  const witness = await f.join("지켜보기");
  await f.message(a, buy("latte"));
  assert.equal(a.last.reason, "locked");
  await f.message(a, buy("tea"));
  assert.equal(a.last.reason, "coins");
  await Promise.all([f.message(a, claim()), f.message(b, claim())]);
  for (const ws of [a,b]) assert.equal(latestWallet(ws).xp, 60);
  assert.equal(witness.sent.filter(e => e.type === "rank").length, 2);
  await f.message(a, buy("tea"));
  assert.equal(latestWallet(b).coins, 15);
  const before = f.counter.writes, events = witness.sent.length;
  f.wake();
  await f.message(b, buy("tea"));
  await f.message(a, claim());
  assert.equal(latestWallet(a).coins, 15);
  assert.equal(f.counter.writes, before);
  assert.equal(witness.sent.length, events);
  await f.message(b, buy("latte"));
  assert.equal(latestWallet(a).coins, 5);
  await f.message(b, buy("soda"));
  assert.equal(b.last.reason, "locked");
  for (const unit of ["routes","merge","wall","dp"]) {
    for (const kind of ["solve","mission","read"]) {
      if (kind === "solve" && unit === "routes") continue;
      await f.message(a, claim(kind,unit));
    }
  }
  const final = latestWallet(a);
  assert.equal(final.xp, 460);
  assert.equal(final.coins, 145);
  assert.equal(new Set(final.earned).size, 12);
  assert.deepEqual(final, latestWallet(b));
  for (const [drink, coins] of [["soda",130],["cocoa",105],["milky",65]]) {
    await f.message(b, buy(drink));
    assert.equal(latestWallet(a).coins, coins);
    assert.equal(latestWallet(a).drink, drink);
  }
  assert.equal(f.db.size, 2);
});

test("invalid tokens and forged actions cannot create progress; missing token is session-only", async () => {
  const f = fixture(), s = await f.connect();
  for (const token of [[], "f".repeat(33), "Z".repeat(32), "a".repeat(31), {}, ""]) {
    await f.message(s, { type: "join", name: "위조", avatar: "cat", passport: token });
    assert.equal(s.last.reason, "invalid");
  }
  const a = await f.join("방문객");
  for (const action of [claim("solve","desk"), claim("admin"), claim("__proto__"), claim("read",["dp"]),
    buy("constructor"), buy(["tea"]), { type: "wallet", coins: 999 }]) {
    await f.message(a, action);
    assert.equal(a.last.reason, "invalid");
  }
  await f.message(a, { ...study, since: 0, seat: room.seats[0].id, xp: 10000 });
  assert.equal(latestWallet(a), undefined);
  await f.message(a, { ...claim("read","dp"), passport });
  assert.equal(a.last.coins, 5);
  f.wake();
  await f.message(a, buy("tea"));
  assert.equal(a.last.coins, 0);
  assert.equal(a.last.xp, 15);
  assert.equal(f.counter.writes, 0);
  f.cafe.webSocketClose(a, 1000);
  assert.deepEqual((await f.join("방문객")).last.wallet, blank);
});

test("study rewards use complete seated five-minute intervals across tabs, hibernation and stand", async t => {
  let now = 1800000000000;
  t.mock.method(Date, "now", () => now);
  const f = fixture(), a = await f.join("공부", "cat", { passport }), b = await f.join("분신", "rice", { passport });
  const up = await sit(f,a);
  now += 10_000;
  await sit(f,b,1);
  now += fiveMinutes - 10_001;
  await f.message(a, { ...study, since: 0, blocks: 99 });
  assert.equal(f.counter.writes, 0);
  now++;
  await f.message(a, study);
  assert.deepEqual(latestWallet(a), { type: "wallet", xp: 5, coins: 2, earned: [], drink: null });
  assert.deepEqual(latestWallet(a), latestWallet(b));
  const writes = f.counter.writes;
  now += 10_000;
  f.wake();
  await f.message(a, study);
  await f.message(b, study);
  assert.equal(f.counter.writes, writes);
  now += 2 * fiveMinutes;
  await f.message(b, study);
  assert.equal(latestWallet(a).xp, 15);
  now += fiveMinutes;
  await f.message(a, up);
  assert.equal(latestWallet(b).xp, 20);
  assert.equal(latestWallet(b).coins, 8);
  now += 4 * 60_000;
  await f.message(a, study);
  assert.equal(latestWallet(a).xp, 20);
  await sit(f,a);
  now += 2 * 60_000;
  await f.message(a, study);
  assert.equal(latestWallet(a).xp, 20);
  b.autoTime = new Date(now);
  f.cafe.webSocketClose(b, 1000);
  assert.equal(latestWallet(a).xp, 25);
});

test("thirty-day rolling wallet expiry survives empty-room hibernation and ignores duplicate claims", async t => {
  const start = 1800000000000;
  let now = start;
  t.mock.method(Date, "now", () => now);
  const f = fixture(), a = await f.join("기록", "cat", { passport });
  await f.message(a, claim("mission","wall"));
  const newerPassport = "a".repeat(32);
  const b = await f.join("다른별", "cat", { passport: newerPassport });
  await f.message(b, claim());
  now += 12000;
  await f.message(a, buy("tea"));
  await f.message(b, claim());
  f.cafe.webSocketClose(a,1000);
  f.cafe.webSocketClose(b,1000);
  f.wake();
  await f.cafe.alarm();
  assert.equal(f.db.size, 4);
  assert.equal(f.ctx.nextAlarm, start + thirtyDays);
  now = start + thirtyDays;
  f.wake();
  await f.cafe.alarm();
  assert.equal(f.db.size, 2);
  assert.equal(f.ctx.nextAlarm, now + 12000);
  assert.ok(!f.db.has("wallet:" + newerPassport));
  now += 12000;
  f.ctx.nextAlarm = null;
  f.wake();
  await f.cafe.alarm();
  assert.equal(f.db.size, 0);
  assert.equal(f.ctx.nextAlarm, null);
  assert.deepEqual((await f.join("나중", "cat", { passport })).last.wallet, blank);
});

test("an active socket cannot spend an expired wallet even if an alarm is late", async t => {
  let now = 1800000000000;
  t.mock.method(Date, "now", () => now);
  const f = fixture(), a = await f.join("별", "rice", { passport });
  const b = await f.join("동료");
  await f.message(a, claim());
  now += thirtyDays;
  f.wake();
  await f.message(a, buy("tea"));
  assert.deepEqual(latestWallet(a), { type: "wallet", ...blank });
  assert.equal(a.last.reason, "coins");
  assert.deepEqual(b.last, { type: "rank", id: a.id, xp: 0, drink: null });
  assert.equal(f.db.size, 0);
  await f.message(a, claim());
  assert.equal(a.last.xp, 60);
  now += thirtyDays;
  const c = await f.join("새손님");
  assert.equal(c.last.players.find(p => p.id === a.id).xp, 0);
  assert.equal(f.db.size, 0);
});
