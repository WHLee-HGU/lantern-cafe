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
    list({ prefix }) { return [...db.entries()].filter(([key]) => key.startsWith(prefix)); }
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
  const join = async (name, avatar = "cat") => {
    const ws = await connect();
    await message(ws, { type: "join", name, avatar });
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
