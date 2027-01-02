import { DurableObject } from "cloudflare:workers";
import { reference } from "./reference.js";
import { AcademyRoom } from "./academy.js";
import room from "../docs/room.json" with { type: "json" };

// Each hall shares the original painting and walk-up coordinates. The first
// hall keeps the old chair IDs so an existing client can still join and sit.
const halls = ["", "a2-", "a3-", "b1-", "b2-", "b3-"];
const seats = new Map();
for (const [hall, prefix] of halls.entries()) {
  for (const chair of room.seats) {
    const id = prefix + chair.id;
    seats.set(id, { ...chair, id, hall });
  }
}
const modes = new Set(["focus", "question", "chat"]);
const units = new Set(["routes", "wall", "merge", "dp"]);
const lessons = new Set([...units, "desk"]);
const rewards = new Map([["solve", [60,20]], ["mission", [40,15]], ["read", [15,5]]]);
const drinks = new Map([["tea", [0,5]], ["latte", [60,10]], ["soda", [150,15]],
  ["cocoa", [300,25]], ["milky", [450,40]]]);
const STUDY_MS = 5 * 60_000;
const WALLET_MS = 30 * 24 * 60 * 60 * 1000;
const emptyAccount = () => ({ xp: 0, coins: 0, earned: [], drink: null, paidThrough: 0, expires: 0 });
const balance = ({ xp, coins, earned, drink }) => ({ xp, coins, earned, drink });
const expiryKey = (passport, at) => "expiry:" + String(at).padStart(14, "0") + ":" + passport;
const validHall = hall => Number.isInteger(hall) && hall >= 0 && hall < halls.length;
const presets = new Set(["cat", "bunny", "dino", "sprout", "rice", "puff"]);
const DATA_PNG = "data:image/png;base64,";
const MAX_PLAYERS = 100;
const SWEEP_MS = 60_000;
const REACH = 225;
const BOARD_KEY = "board";
const HISTORY_LIMIT = 15;
const KEEP_MS = 7 * 24 * 60 * 60 * 1000;

function originAllowed(origin) {
  return origin === "https://whlee-hgu.github.io" ||
    /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/.test(origin);
}

// The reporting device has no account access. Its single-purpose bearer is
// stored locally by the OS. Only the verifier is configured on the Worker.
async function closedReport(request, env, url) {
  const headers = { "Cache-Control":"private, no-store", "X-Content-Type-Options":"nosniff" };
  const reject = () => new Response(null,{status:404,headers});
  const match = /^\/term-report\/2027-1\/(mid|final)$/.exec(url.pathname);
  if (!match || url.search || request.method!=="GET" || request.headers.has("Origin") ||
      !env.ACADEMY || !env.TERM_READER_SHA256) return reject();
  const bearer = /^Bearer ([a-f0-9]{64})$/.exec(request.headers.get("Authorization")??"");
  if (!bearer) return reject();
  const digest = await crypto.subtle.digest("SHA-256",new TextEncoder().encode(bearer[1]));
  const hash = Array.from(new Uint8Array(digest), v=>v.toString(16).padStart(2,"0")).join("");
  if (hash !== env.TERM_READER_SHA256) return reject();
  const result = await env.ACADEMY.get(env.ACADEMY.idFromName("academy-v1")).closedReport(match[1]);
  if (!result) return new Response(null,{status:204,headers});
  return new Response(JSON.stringify(result),{headers:{...headers,"Content-Type":"application/json"}});
}

export default {
  async scheduled(controller, env) {
    // At 00:05 KST, independent of open WebSockets. Retry on subsequent days.
    const at = controller.scheduledTime;
    if(at>=Date.parse("2027-04-26T00:00:00+09:00") && at<Date.parse("2027-10-01T00:00:00+09:00"))
      await env.ACADEMY.get(env.ACADEMY.idFromName("academy-v1")).finalizeTerm();
  },
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/term-report/")) return closedReport(request,env,url);
    if (url.pathname.startsWith("/page/")) {
      const origin = request.headers.get("Origin");
      return originAllowed(origin) ? reference(request,env,origin) : new Response(null,{status:403});
    }
    if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
    if (url.pathname === "/health") return new Response("ok", { headers: { "Cache-Control": "no-store" } });
    if (url.pathname !== "/ws" && url.pathname !== "/academy") return new Response(null, { status: 404 });
    if (!originAllowed(request.headers.get("Origin"))) return new Response(null, { status: 403 });
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response(null, { status: 426 });
    if (url.pathname === "/academy") {
      // No credentials, role, section or room IDs in URLs. The public café
      // cannot address the private classroom's distinct object namespace.
      if (url.search) return new Response(null, { status: 400 });
      if (!env.ACADEMY) return new Response(null, { status: 503 });
      return env.ACADEMY.get(env.ACADEMY.idFromName("academy-v1")).fetch(request);
    }
    const tokens = url.searchParams.getAll("room");
    if (tokens.length !== 1 || !/^[A-Za-z0-9_-]{22,64}$/.test(tokens[0])) return new Response(null, { status: 400 });
    const id = env.ROOMS.idFromName(tokens[0]);
    return env.ROOMS.get(id).fetch(request);
  }
};

const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
  let n = i;
  for (let bit = 0; bit < 8; bit++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
  return n;
});

// Only the canvas export goes over the wire. Reject malformed, animated, oversized
// or excessively expanding images before they reach the other participants.
async function validDrawing(avatar) {
  if (!avatar.startsWith(DATA_PNG)) return false;
  const encoded = avatar.slice(DATA_PNG.length);
  if (encoded.length > 174764 || encoded.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return false;
  try {
    const raw = atob(encoded);
    if (raw.length > 128 * 1024 || !raw.startsWith("\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR")) return false;
    const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
    const view = new DataView(bytes.buffer);
    const width = view.getUint32(16), height = view.getUint32(20);
    const depth = bytes[24], kind = bytes[25];
    const depths = { 0: [1,2,4,8,16], 2: [8,16], 3: [1,2,4,8], 4: [8,16], 6: [8,16] };
    if (!width || width > 512 || !height || height > 512 || !depths[kind]?.includes(depth) ||
        bytes[26] || bytes[27] || bytes[28] > 1) return false;
    const chunks = [];
    let complete = false;
    for (let i = 8; i + 12 <= bytes.length;) {
      const length = view.getUint32(i), end = i + 8 + length;
      if (end + 4 > bytes.length) return false;
      const tag = raw.slice(i + 4, i + 8);
      let crc = -1;
      for (let j = i + 4; j < end; j++) crc = crcTable[(crc ^ bytes[j]) & 255] ^ (crc >>> 8);
      if ((~crc >>> 0) !== view.getUint32(end)) return false;
      if (tag === "acTL" || (tag === "IHDR" && i !== 8)) return false;
      if (tag === "IDAT") chunks.push(bytes.subarray(i + 8, end));
      i = end + 4;
      if (tag === "IEND") {
        complete = !length && i === bytes.length;
        break;
      }
    }
    if (!complete || !chunks.length) return false;
    const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[kind];
    const stride = Math.ceil(width * depth * channels / 8) + 1;
    const interlaced = bytes[28] === 1;
    const limit = (interlaced ? width * 8 + 7 : stride) * height;
    const data = new Blob(chunks).stream().pipeThrough(new DecompressionStream("deflate"));
    let count = 0;
    for await (const chunk of data) {
      if (count + chunk.length > limit) return false;
      if (!interlaced) {
        for (let i = (stride - count % stride) % stride; i < chunk.length; i += stride) {
          if (chunk[i] > 4) return false;
        }
      }
      count += chunk.length;
    }
    return interlaced ? count > 0 : count === limit;
  } catch {
    return false;
  }
}

function validPosition({ x, y, dir }) {
  return Number.isFinite(x) && x >= 0 && x <= room.width &&
    Number.isFinite(y) && y >= 0 && y <= room.height && (dir === 1 || dir === -1);
}

// Each movement always carries a position on the illustrated floor. A second,
// bounded position lets the 3D visitors travel beyond the edge of the painting.
function worldPosition(data) {
  const w = data.world;
  if (!w || !Number.isFinite(w.x) || !Number.isFinite(w.z) ||
      Math.abs(w.x) > 150 || Math.abs(w.z) > 150) return null;
  return { x: Math.round(w.x * 100) / 100, z: Math.round(w.z * 100) / 100 };
}

function cleanText(input) {
  if (typeof input !== "string" || input.length > 640) return "";
  // Preserve mathematical comparisons without accepting HTML. Discard control
  // characters, rich-text direction overrides and invisible separators.
  const text = input.normalize("NFC").replace(/\s+/gu, " ").replace(/\p{C}/gu, "")
    .replaceAll("<", "＜").replaceAll(">", "＞").trim();
  return [...text].length <= 160 ? text : "";
}

function cleanSketch(input) {
  if (input === undefined) return [];
  if (!Array.isArray(input) || input.length > 360) return null;
  const points = [];
  for (const pair of input) {
    if (!Array.isArray(pair) || pair.length !== 2) return null;
    const [x, y] = pair;
    if (x === -1 && y === -1) {
      if (points.length && points.at(-1)[0] !== -1) points.push([-1, -1]);
      continue;
    }
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 300 || y < 0 || y > 160) return null;
    points.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
  }
  if (points.at(-1)?.[0] === -1) points.pop();
  return points;
}

function take(session, key, rate, burst) {
  const now = Date.now();
  const [time, left] = session.limits[key] ?? [now, burst];
  const available = Math.min(burst, left + Math.max(0, now - time) * rate / 1000);
  if (available < 1) return false;
  session.limits[key] = [now, available - 1];
  return true;
}

function send(ws, text) {
  try {
    if (ws.readyState === 1) ws.send(text);
  } catch {
    // A closing socket must not prevent delivery to everyone else.
    ws.close();
  }
}

function error(ws, reason) {
  send(ws, JSON.stringify({ type: "error", reason }));
}

export class Academy extends AcademyRoom {
  constructor(ctx, env) {
    super(ctx, env, { validDrawing, cleanSketch, cleanText, take });
  }
}

export class CafeRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.clients = new Map();
    this.occupied = new Map();
    this.revisions = null;
    this.updating = new WeakSet();
    this.departed = new WeakSet();
    // Browser heartbeat can be answered while the room sleeps. The welcome
    // packet supplies the server clock used for the study timer.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}'));
    for (const ws of ctx.getWebSockets()) {
      const session = ws.deserializeAttachment();
      if (!session || ws.readyState !== 1) continue;
      const p = session.player;
      if (p) {
        // Older socket attachments lack hall and mode. Always default to quiet.
        p.mode = modes.has(p.mode) ? p.mode : "focus";
        p.hall = seats.get(p.seat)?.hall ?? (validHall(p.hall) ? p.hall : 0);
        session.account ??= emptyAccount();
        p.xp = session.account.xp;
        p.drink = session.account.drink;
        if (p.seat) this.occupied.set(p.seat, p.id);
      }
      this.clients.set(ws, session);
    }
  }

  async fetch() {
    if (this.clients.size >= MAX_PLAYERS + 20) return new Response(null, { status: 503 });
    const [client, server] = Object.values(new WebSocketPair());
    const session = { id: crypto.randomUUID(), joinedAt: Date.now(), seen: Date.now(), limits: {}, player: null };
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(session);
    this.clients.set(server, session);
    if (this.clients.size === 1) {
      this.readBoard();
      await this.scheduleSweep();
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  broadcast(event, skip) {
    const text = JSON.stringify(event);
    const isChat = event.type === "chat";
    for (const [ws, session] of this.clients) {
      if (!session.player || ws === skip || (isChat && session.player.mode === "focus")) continue;
      send(ws, text);
    }
  }

  // The passport is a private, room-local bearer token. Never put it or a
  // balance on the public player object. Merely joining creates no wallet row.
  readAccount(passport) {
    const raw = passport && this.ctx.storage.kv.get("wallet:" + passport);
    const stored = raw && JSON.parse(raw);
    return stored?.expires > Date.now() ? stored : emptyAccount();
  }

  syncAccount(owner, passport, account) {
    const update = JSON.stringify({ type: "wallet", ...balance(account) });
    for (const [ws, session] of this.clients) {
      if (!session.player || (passport ? session.passport !== passport : session !== owner)) continue;
      session.account = account;
      const { id, xp: oldXP, drink: oldDrink } = session.player;
      const { xp, drink } = account;
      Object.assign(session.player, { xp, drink });
      ws.serializeAttachment(session);
      if (oldXP !== xp || oldDrink !== drink) this.broadcast({ type: "rank", id, xp, drink });
      send(ws, update);
    }
  }

  saveAccount(session, updated) {
    const { passport, account } = session;
    if (passport) {
      const kv = this.ctx.storage.kv;
      updated.expires = Date.now() + WALLET_MS;
      // The ordered index keeps alarm work independent of the total roster.
      if (account.expires !== updated.expires) {
        if (account.expires) kv.delete(expiryKey(passport, account.expires));
        kv.put(expiryKey(passport, updated.expires), 1);
      }
      kv.put("wallet:" + passport, JSON.stringify(updated));
    }
    this.syncAccount(session, passport, updated);
  }

  expireWallet(passport, at) {
    const kv = this.ctx.storage.kv;
    kv.delete(expiryKey(passport, at));
    const current = this.readAccount(passport);
    if (!current.expires) {
      kv.delete("wallet:" + passport);
      this.syncAccount(null, passport, current);
    }
  }

  checkExpiry(session, now) {
    // A socket can outlive its wallet. A late alarm must not allow a purchase
    // or roster snapshot to use an already-expired balance.
    const at = session.account?.expires;
    if (at && at <= now) this.expireWallet(session.passport, at);
  }

  nextWalletExpiry() {
    const kv = this.ctx.storage.kv;
    const now = Date.now();
    // Bound a sweep even if many inactive visitors expire at the same instant.
    for (let i = 0; i < 100; i++) {
      const [first] = kv.list({ prefix: "expiry:", limit: 1 });
      if (!first) return Infinity;
      const [, at, passport] = first[0].split(":");
      if (+at > now) return +at;
      this.expireWallet(passport, Number(at));
    }
    return now + 1000;
  }

  settleStudy(session, end) {
    const p = session.player;
    if (!p?.seat) return;
    const account = session.account;
    // Different tabs can share one passport. Only pay for wall-clock time
    // beyond the latest completed block, never overlapping seated intervals.
    const start = Math.max(p.since, account.paidThrough);
    const blocks = Math.floor((end - start) / STUDY_MS);
    if (blocks < 1) return;
    this.saveAccount(session, { ...account, xp: account.xp + 5 * blocks,
      coins: account.coins + 2 * blocks, paidThrough: start + blocks * STUDY_MS });
  }

  progress(ws, session, data) {
    if (!take(session, "progress", 3, 20)) return error(ws, "slow");
    if (data.type === "study") return this.settleStudy(session, Date.now());
    const account = session.account;
    if (data.type === "earn") {
      const reward = rewards.get(data.kind);
      if (!reward || !units.has(data.unit)) return error(ws, "invalid");
      const id = data.kind + ":" + data.unit;
      if (!account.earned.includes(id)) {
        return this.saveAccount(session, { ...account, xp: account.xp + reward[0],
          coins: account.coins + reward[1], earned: [...account.earned, id] });
      }
    } else {
      const price = drinks.get(data.drink);
      if (!price) return error(ws, "invalid");
      if (data.drink !== account.drink) {
        if (account.xp < price[0]) return error(ws, "locked");
        if (account.coins < price[1]) return error(ws, "coins");
        return this.saveAccount(session, { ...account, coins: account.coins - price[1], drink: data.drink });
      }
    }
    // A duplicate acknowledgement is private and cannot grant or charge twice.
    send(ws, JSON.stringify({ type: "wallet", ...balance(account) }));
  }

  // One bounded value per room. The board is separate from chat and profile
  // attachments, and a record carries only the display name, never a socket ID.
  saveBoard(revisions) {
    const kv = this.ctx.storage.kv;
    if (revisions.length) kv.put(BOARD_KEY, JSON.stringify(revisions));
    else kv.delete(BOARD_KEY);
    this.revisions = revisions;
  }

  readBoard(now = Date.now()) {
    if (this.revisions === null) {
      this.revisions = JSON.parse(this.ctx.storage.kv.get(BOARD_KEY) ?? "[]");
    }
    if (this.revisions.length && this.revisions[0].now + KEEP_MS <= now) {
      this.saveBoard(this.revisions.filter(record => record.now + KEEP_MS > now));
      this.broadcast({ type: "board", revisions: this.revisions });
    }
    return this.revisions;
  }

  scheduleSweep() {
    // No minute-by-minute activity in an empty room. The oldest surviving entry
    // still gets its own expiry alarm, even after the object goes to sleep.
    const cleanup = this.clients.size ? Date.now() + SWEEP_MS : Infinity;
    const expiry = this.revisions?.length ? this.revisions[0].now + KEEP_MS : Infinity;
    const next = Math.min(cleanup, expiry, this.nextWalletExpiry());
    if (Number.isFinite(next)) return this.ctx.storage.setAlarm(next);
  }

  revise(ws, session, data) {
    const revisions = this.readBoard();
    if (data.base !== (revisions.at(-1)?.rev ?? 0)) return error(ws, "conflict");
    const text = cleanText(data.text);
    const sketch = cleanSketch(data.sketch);
    const noText = data.text === undefined || (typeof data.text === "string" && !data.text.trim());
    if (!sketch || (!text && (!noText || !sketch.length))) return error(ws, "board");
    if (!take(session, "messages", 1, 4)) return error(ws, "slow");
    const { id, name } = session.player;
    const note = { rev: data.base + 1, name, text, now: Date.now() };
    if (sketch.length) note.sketch = sketch;
    if (lessons.has(data.lesson)) note.lesson = data.lesson;
    // The synchronous read/compare/write cannot interleave with another revision.
    this.saveBoard([...revisions, note].slice(-HISTORY_LIMIT));
    ws.serializeAttachment(session);
    this.broadcast({ type: "board", id, revisions: this.revisions });
  }

  // Keep all frequent updates in socket attachments. Only custom drawings
  // exceed their size budget. Read the drawing on join, never on movement.
  present(player) {
    if (player.avatar !== null) return player;
    return { ...player, avatar: this.ctx.storage.kv.get("art:" + player.id) ?? "cat" };
  }

  async profile(ws, session, data) {
    if (!session.player && ((data.hall !== undefined && !validHall(data.hall)) ||
        (data.passport != null && (typeof data.passport !== "string" || !/^[a-f0-9]{32}$/i.test(data.passport))) ||
        (data.mode !== undefined && !modes.has(data.mode)))) return error(ws, "invalid");
    const name = typeof data.name === "string" && data.name.trim().normalize("NFC");
    const avatar = data.avatar;
    if (!name || name.length > 24 || [...name].length > 12 || /[<>\p{C}\p{Zl}\p{Zp}]/u.test(name) ||
        typeof avatar !== "string" || this.updating.has(ws) || !take(session, "profiles", 1, 3)) {
      return error(ws, "profile");
    }
    const custom = !presets.has(avatar);
    if (custom) {
      this.updating.add(ws);
      try {
        if (!await validDrawing(avatar)) return error(ws, "profile");
      } finally {
        this.updating.delete(ws);
      }
      if (this.clients.get(ws) !== session || ws.readyState !== 1) return;
    }
    const joining = !session.player;
    if (joining) {
      let n = 0;
      const now = Date.now();
      for (const client of this.clients.values()) {
        if (!client.player) continue;
        this.checkExpiry(client, now);
        n++;
      }
      if (n >= MAX_PLAYERS) return error(ws, "full");
      this.readBoard();
      session.passport = data.passport?.toLowerCase() ?? null;
      session.account = this.readAccount(session.passport);
      session.player = {
        id: session.id, seat: null, since: null, dir: 1,
        xp: session.account.xp, drink: session.account.drink,
        hall: data.hall ?? 0, mode: data.mode ?? "focus", world: worldPosition(data),
        x: room.spawn.x + [0, 55, -55][n % 3],
        y: room.spawn.y + [0, 40, -40][Math.floor(n / 3) % 3]
      };
    }
    const player = session.player;
    if (custom) this.ctx.storage.kv.put("art:" + player.id, avatar);
    else if (player.avatar === null) this.ctx.storage.kv.delete("art:" + player.id);
    player.name = name;
    player.avatar = custom ? null : avatar;
    ws.serializeAttachment(session);
    const visible = { ...player, avatar };
    if (joining) {
      const players = [];
      for (const { player: p } of this.clients.values()) {
        if (p) players.push(p === player ? visible : this.present(p));
      }
      send(ws, JSON.stringify({ type: "welcome", id: player.id, now: Date.now(), lan: [], players,
        revisions: this.revisions, wallet: balance(session.account) }));
    }
    this.broadcast({ type: "player", player: visible }, joining ? ws : undefined);
  }

  webSocketMessage(ws, message) {
    const session = this.clients.get(ws);
    if (!session) return;
    if (typeof message !== "string" || message.length > 180 * 1024 || !take(session, "requests", 28, 56)) {
      this.drop(ws);
      ws.close(1008, "Invalid request");
      return;
    }
    let data;
    try { data = JSON.parse(message); } catch { return error(ws, "invalid"); }
    const kind = data?.type;
    session.seen = Date.now();
    this.checkExpiry(session, session.seen);
    const p = session.player;
    if (kind === "ping") return send(ws, JSON.stringify({ type: "pong", now: session.seen }));
    if (kind === (p ? "profile" : "join")) return this.profile(ws, session, data);
    if (!p) return error(ws, "invalid");
    if (kind === "earn" || kind === "buy" || kind === "study") return this.progress(ws, session, data);
    if (kind === "revise") return this.revise(ws, session, data);
    if (kind === "mode") {
      if (!modes.has(data.mode)) return error(ws, "invalid");
      if (data.mode === p.mode) return;
      if (!take(session, "modes", 2, 4)) return error(ws, "slow");
      p.mode = data.mode;
      ws.serializeAttachment(session);
      return this.broadcast({ type: "mode", id: p.id, mode: p.mode });
    }
    if (kind === "chat") {
      if (p.mode === "focus") return error(ws, "focus");
      const text = cleanText(data.text);
      if (!text) return error(ws, "chat");
      if (!take(session, "messages", 1, 4)) return error(ws, "slow");
      // Only presence and rate counters belong in an attachment. Message text
      // exists solely in this event; there is no history or replay on join.
      ws.serializeAttachment(session);
      const event = { type: "chat", id: p.id, name: p.name, mode: p.mode, text, now: session.seen };
      if (lessons.has(data.lesson)) event.lesson = data.lesson;
      return this.broadcast(event);
    }
    if (kind === "move") {
      if (p.seat) return;
      const { x, y, dir, hall = p.hall } = data;
      if (!validPosition(data) || !validHall(hall)) return error(ws, "invalid");
      const world = worldPosition(data);
      if (p.x === x && p.y === y && p.dir === dir && p.hall === hall &&
          p.world?.x === world?.x && p.world?.z === world?.z) return;
      if (!take(session, "moves", 12, 18)) return;
      Object.assign(p, { x, y, dir, world, hall });
      ws.serializeAttachment(session);
      return this.broadcast({ type: "move", id: p.id, x, y, dir, world, hall }, ws);
    }
    if (!take(session, "actions", 4, 8)) return error(ws, "invalid");
    // No await between testing occupancy and committing the chair.
    if (kind === "sit") {
      const seat = seats.get(data.seat);
      if (!seat || p.seat) return error(ws, "invalid");
      if (this.occupied.has(seat.id)) return error(ws, "taken");
      if (Math.hypot(p.x - seat.x, p.y - seat.y) > REACH) return error(ws, "distance");
      this.occupied.set(seat.id, p.id);
      Object.assign(p, { seat: seat.id, hall: seat.hall, x: seat.x, y: seat.y, dir: seat.dir, since: Date.now(), world: null });
    } else if (kind === "stand") {
      if (!p.seat || !validPosition(data) || (data.hall !== undefined && !validHall(data.hall))) return error(ws, "invalid");
      if (Math.hypot(p.x - data.x, p.y - data.y) > REACH) return error(ws, "distance");
      this.settleStudy(session, Date.now());
      this.occupied.delete(p.seat);
      Object.assign(p, { hall: seats.get(p.seat).hall, seat: null, since: null,
        x: data.x, y: data.y, dir: data.dir, world: worldPosition(data) });
    } else return error(ws, "invalid");
    ws.serializeAttachment(session);
    const { id, seat, since, x, y, dir, world, hall } = p;
    this.broadcast({ type: "state", id, seat, since, x, y, dir, world, hall });
  }

  drop(ws) {
    if (this.departed.has(ws)) return;
    this.departed.add(ws);
    const session = this.clients.get(ws) ?? ws.deserializeAttachment();
    this.clients.delete(ws);
    if (session?.player) {
      if (session.player.seat && session.account) {
        const seen = Math.max(session.seen, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0);
        // A closing socket can be absent from the restored roster. Re-read a
        // shared balance before settlement to avoid overwriting a newer tab.
        if (session.passport && seen - session.player.since >= STUDY_MS) {
          session.account = this.readAccount(session.passport);
        }
        this.settleStudy(session, Math.min(Date.now(), seen));
      }
      if (this.occupied.get(session.player.seat) === session.id) this.occupied.delete(session.player.seat);
      if (session.player.avatar === null) this.ctx.storage.kv.delete("art:" + session.id);
      this.broadcast({ type: "leave", id: session.id });
    }
  }

  webSocketClose(ws, code) {
    this.drop(ws);
    if (code !== 1006) ws.close();
  }

  webSocketError(ws) {
    this.drop(ws);
    ws.close();
  }

  async alarm() {
    const now = Date.now();
    for (const [ws, session] of this.clients) {
      const seen = Math.max(session.seen, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0);
      if (ws.readyState !== 1 || (session.player ? now - seen > 150_000 : now - session.joinedAt > 30_000)) {
        this.drop(ws);
        ws.close(1001, "Connection expired");
      }
    }
    if (!this.clients.size) {
      // If an isolate restarted abruptly, remove any drawings left without sockets.
      const kv = this.ctx.storage.kv;
      const keys = Array.from(kv.list({ prefix: "art:" }), ([key]) => key);
      for (const key of keys) kv.delete(key);
    }
    this.readBoard(now);
    await this.scheduleSweep();
  }
}
