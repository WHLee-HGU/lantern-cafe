import { DurableObject } from "cloudflare:workers";
import { seats } from "../docs/academy/land-map.js";

// This object never joins an anonymous /ws room. The admission secret belongs
// in the Worker secret ACADEMY_CODES, never in wrangler.jsonc or a client URL.
const chairs = new Map(seats.map(s => [s.id, s]));
const entryKeys = ["professor", "ta1", "ta2", "A", "B"];
const avatars = new Set(["cat", "bunny", "dino", "sprout", "rice", "puff"]);
const modes = new Set(["focus", "chat", "question"]);
const rewards = new Map([["read", [15,5]], ["mission", [60,20]], ["makeup", [30,10]]]);
const prices = new Map([["tea",[0,5]], ["latte",[60,10]], ["soda",[150,15]], ["cocoa",[300,25]], ["milky",[450,40]]]);
const moves = new Map([["jump",60], ["dance",150]]);
const isUnit = n => Number.isInteger(n) && n >= 0 && n <= 22;
const position = ({ x, z, dir }) => Number.isFinite(x) && Number.isFinite(z) &&
  Math.abs(x) <= 120 && Math.abs(z) <= 120 && (dir === 1 || dir === -1);
const WEEK = 7 * 86400000;
const MAX_ONLINE = 100;

function doorCodes(secret) {
  try {
    const source = JSON.parse(secret);
    const codes = new Map();
    for (const key of entryKeys) {
      const code = source[key];
      if (typeof code !== "string" || !/^[!-~]{8,128}$/.test(code) || codes.has(code)) return null;
      codes.set(code, key);
    }
    return codes;
  } catch { return null; }
}

const encoder = new TextEncoder();
const hex = b => Array.from(new Uint8Array(b), n => n.toString(16).padStart(2,"0")).join("");
const random = n => hex(crypto.getRandomValues(new Uint8Array(n)));
async function digest(value) {
  return hex(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}
async function passwordHash(password, salt) {
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const params = { name: "PBKDF2", hash: "SHA-256", iterations: 100000, salt: encoder.encode(salt) };
  return hex(await crypto.subtle.deriveBits(params, material, 256));
}
function label(value, max) {
  if (typeof value !== "string" || value.length > max * 2) return "";
  const text = value.trim().normalize("NFC");
  return /[<>\p{C}\p{Zl}\p{Zp}]/u.test(text) || [...text].length > max ? "" : text;
}
function nickname(value) {
  const text = label(value, 16);
  return /@|\d{8}/.test(text) ? "" : text;
}
function publicFields(member) {
  const { id, nick, role, section, avatar, xp, drink, share, journal } = member;
  const progress = share ? Object.values(journal).filter(j => j.mission).length : null;
  return { id, nick, role, section, avatar, xp, drink, progress };
}
function privateFields({ journal, xp, coins, drink, share }) {
  return { journal, xp, coins, drink, share };
}
function send(ws, data) {
  if (ws.readyState !== 1) return;
  try { ws.send(typeof data === "string" ? data : JSON.stringify(data)); }
  catch { ws.close(); }
}
const fail = (ws, reason) => send(ws, { type: "error", reason });
const fresh = () => ({ read: false, mission: false, makeup: false, attempts: 0, rating: null, score: null, note: "" });

export class AcademyRoom extends DurableObject {
  constructor(ctx, env, validators) {
    super(ctx, env);
    this.kv = ctx.storage.kv;
    this.codes = doorCodes(env.ACADEMY_CODES);
    this.guard = validators;
    this.clients = new Map();
    this.processing = new WeakSet();
    this.removed = new WeakSet();
    this.throttle = { limits: {} };
    this.open = this.read("open") ?? [0];
    this.live = this.read("live") ?? null;
    this.notes = this.read("notes") ?? [];
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}'));
    for (const ws of ctx.getWebSockets()) {
      const session = ws.deserializeAttachment();
      if (session && ws.readyState === 1) this.clients.set(ws, session);
    }
  }

  read(key) { return JSON.parse(this.kv.get(key) ?? "null"); }
  write(key, data) { this.kv.put(key, JSON.stringify(data)); }
  active(ws, s) { return this.clients.get(ws) === s && ws.readyState === 1; }
  async fetch() {
    if (!this.codes || this.clients.size >= MAX_ONLINE + 48) return new Response(null, { status: 503 });
    const [client, ws] = Object.values(new WebSocketPair());
    const s = { limits: {}, seen: Date.now(), joinedAt: Date.now(), player: null };
    this.ctx.acceptWebSocket(ws);
    ws.serializeAttachment(s);
    this.clients.set(ws, s);
    if (this.clients.size === 1) await this.schedule();
    return new Response(null, { status: 101, webSocket: client });
  }

  broadcast(event, skip) {
    const text = JSON.stringify(event);
    const now = Date.now();
    for (const [ws, s] of this.clients) {
      if (!s.player || ws === skip || s.expires <= now || (event.type === "chat" && s.player.mode === "focus")) continue;
      send(ws, text);
    }
  }
  visible(p) {
    return p.avatar ? p : { ...p, avatar: this.kv.get("art:" + p.id) ?? "cat" };
  }
  publish(s, skip) {
    this.broadcast({ type: "player", player: this.visible(s.player) }, skip);
  }
  save(ws, s, member, force = false) {
    // Keep all private progress and uploaded images outside WebSocket attachments.
    this.write("member:" + member.id, member);
    const before = s.player, fields = publicFields(member);
    if (force || Object.keys(fields).some(k => before[k] !== fields[k])) {
      Object.assign(s.player, fields);
      this.publish(s);
    }
    ws.serializeAttachment(s);
    send(ws, { type: "private", private: privateFields(member) });
  }

  join(ws, s, member, token) {
    // Only one active seat and connection per account. Refresh/moving to
    // another device replaces the earlier presence instead of duplicating it.
    const id = member.id, players = [], supplements = [];
    let previous, bytes = 0;
    for (const [remote, session] of this.clients) {
      const p = session.player;
      if (!p || session.expires <= Date.now()) continue;
      if (p.id === id) {
        previous = p;
        this.disconnect(remote, "replaced", false);
        continue;
      }
      // Large custom portraits are delivered separately so the welcome
      // packet stays small in a classroom of 60 or more illustrated avatars.
      if (!p.avatar && bytes >= 420000) {
        players.push({ ...p, avatar: "cat" });
        supplements.push(p);
      } else {
        const view = this.visible(p);
        players.push(view);
        bytes += view.avatar.length;
      }
    }
    const initial = previous ?? { x: 0, z: 0, dir: 1, seat: null, mode: "focus" };
    s.player = { ...initial, ...publicFields(member) };
    s.expires = member.access.expires;
    s.seen = Date.now();
    ws.serializeAttachment(s);
    players.push(this.visible(s.player));
    this.expireNotes();
    send(ws, { type: "welcome", id, token, players, private: privateFields(member),
      open: this.open, live: this.live, notes: this.notes });
    for (const p of supplements) send(ws, { type: "player", player: this.visible(p) });
    this.publish(s, ws);
  }
  roomFull(id) {
    let count = 0;
    for (const s of this.clients.values()) if (s.player && s.player.id !== id && s.expires > Date.now()) count++;
    return count >= MAX_ONLINE;
  }
  async authenticate(ws, s, data) {
    if (!this.codes) return fail(ws, "offline");
    if (this.processing.has(ws) || !this.guard.take(s, "auth", .2, 8) ||
        !this.guard.take(this.throttle, "auth", 12, 120)) return fail(ws, "slow");
    ws.serializeAttachment(s);
    this.processing.add(ws);
    try {
      if (data.type === "resume") {
        const { token } = data;
        if (typeof token !== "string" || !/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(token)) return fail(ws, "expired");
        const hash = await digest(token);
        if (!this.active(ws, s)) return;
        const member = this.read("member:" + token.slice(0,32));
        if (!member?.access || member.access.hash !== hash || member.access.expires <= Date.now()) return fail(ws, "expired");
        if (this.roomFull(member.id)) return fail(ws, "full");
        return this.join(ws, s, member, token);
      }
      const registering = data.type === "register";
      const { number, password } = data;
      if (typeof number !== "string" || !/^\d{8}$/.test(number) ||
          typeof password !== "string" || password.length < 10 || password.length > 128 ||
          !password.trim()) return fail(ws, "invalid");
      let credential, ticket, name, nick, email, picture, avatar;
      if (registering) {
        ticket = this.codes.get(data.code);
        if (!ticket) return fail(ws, "code");
        name = label(data.name, 60);
        email = label(data.email, 254);
        nick = nickname(data.nick);
        if (!name || !nick || !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) return fail(ws, "invalid");
        avatar = data.avatar ?? "cat";
        if (!avatars.has(avatar)) {
          if (typeof avatar !== "string" || !await this.guard.validDrawing(avatar)) return fail(ws, "profile");
          picture = avatar;
          avatar = null;
        }
      } else {
        credential = this.read("identity:" + number);
        if (credential && this.kv.get("blocked:" + credential.id) > Date.now()) return fail(ws, "slow");
      }
      const id = credential?.id ?? random(16);
      const token = id + "." + random(32);
      const salt = credential?.salt ?? random(16);
      const [hash, key] = await Promise.all([passwordHash(password, salt), digest(token)]);
      if (!this.active(ws,s)) return;

      // No awaits between uniqueness checks and the synchronous writes.
      // A second request cannot claim the same staff slot or number.
      let member;
      if (registering) {
        const staff = ticket !== "A" && ticket !== "B";
        if (staff && this.kv.get("role:" + ticket)) return fail(ws, "takenRole");
        if (this.kv.get("identity:" + number)) return fail(ws, "registered");
        if (this.roomFull(id)) return fail(ws, "full");
        member = { id, nick, avatar, role: staff ? ticket : "student", section: staff ? "" : ticket,
          xp: 0, coins: 0, drink: null, share: false, journal: {} };
        if (staff) this.kv.put("role:" + ticket, id);
        this.write("identity:" + number, { name, email, id, salt, hash });
        if (picture) this.kv.put("art:" + id, picture);
      } else {
        if (!credential || credential.hash !== hash) {
          if (credential) {
            // Persist the failed-login window across reloads/new sockets.
            const now = Date.now();
            const state = this.read("misses:" + id);
            const misses = state?.until > now ? state : { until: now + 60000, count: 0 };
            if (++misses.count >= 6) this.kv.put("blocked:" + id, now + 60000);
            this.write("misses:" + id, misses);
          }
          return fail(ws, "credentials");
        }
        if (this.roomFull(id)) return fail(ws, "full");
        member = this.read("member:" + id);
        this.kv.delete("misses:" + id);
        this.kv.delete("blocked:" + id);
      }
      member.access = { hash: key, expires: Date.now() + WEEK };
      this.write("member:" + id, member);
      this.join(ws, s, member, token);
    } finally {
      this.processing.delete(ws);
    }
  }

  async profile(ws, s, data) {
    const nick = data.nick === undefined ? s.player.nick : nickname(data.nick);
    const { avatar, share } = data;
    if (!nick || (share !== undefined && typeof share !== "boolean") ||
        (avatar !== undefined && typeof avatar !== "string")) return fail(ws, "profile");
    if (this.processing.has(ws) || !this.guard.take(s, "profile", 1, 3)) return fail(ws, "slow");
    ws.serializeAttachment(s);
    const custom = avatar !== undefined && !avatars.has(avatar);
    if (custom) {
      this.processing.add(ws);
      try {
        if (!await this.guard.validDrawing(avatar)) return fail(ws, "profile");
      } finally {
        this.processing.delete(ws);
      }
      if (!this.active(ws, s) || s.expires <= Date.now()) return;
    }
    const member = this.read("member:" + s.player.id);
    member.nick = nick;
    if (share !== undefined) member.share = share;
    if (avatar !== undefined) {
      if (custom) this.kv.put("art:" + member.id, avatar);
      else this.kv.delete("art:" + member.id);
      member.avatar = custom ? null : avatar;
    }
    this.save(ws, s, member, true);
  }

  teach(ws, s, data) {
    if (s.player.role !== "professor") return fail(ws, "forbidden");
    const { unit, step, open } = data;
    if (data.type === "release") {
      if (!isUnit(unit) || typeof open !== "boolean") return fail(ws, "invalid");
      const items = new Set(this.open);
      if (open) items.add(unit);
      else items.delete(unit);
      this.open = [...items].sort((a,b) => a - b);
      this.write("open", this.open);
      return this.broadcast({ type: "release", open: this.open });
    }
    // A demonstration can precede release. Following it never counts as a
    // student's own attempt or unlocks student missions on the server.
    if (unit !== null && (!isUnit(unit) || !Number.isInteger(step) || step < 0 || step > 4096)) return fail(ws, "invalid");
    this.live = unit === null ? null : { unit, step };
    this.write("live", this.live);
    this.broadcast({ type: "present", live: this.live });
  }
  journal(ws, s, data) {
    const { unit, kind, rating, note, score } = data;
    if (!isUnit(unit)) return fail(ws, "invalid");
    if (s.player.role === "student" && !this.open.includes(unit)) return fail(ws, "closed");
    const member = this.read("member:" + s.player.id);
    const record = member.journal[unit] ?? fresh();
    if (kind === "assess") {
      if (rating == null && note === undefined) return fail(ws, "invalid");
      if (rating != null) {
        if (!Number.isInteger(rating) || rating < 1 || rating > 4) return fail(ws, "invalid");
        record.rating = rating;
      }
      if (note !== undefined) {
        if (typeof note !== "string" || note.length > 1200 || [...note].length > 600) return fail(ws, "invalid");
        record.note = note.trim();
      }
    } else if (kind === "attempt" || kind === "mission" || kind === "makeup") {
      // Formative practice is reported by the learning client, not an exam
      // score. Rewards depend on the server's prior state, not client XP.
      if (!Number.isInteger(score) || score < 0 || score > 100 ||
          (kind === "attempt" ? score === 100 : score !== 100)) return fail(ws, "invalid");
      if (kind === "makeup" && !record.mission) return fail(ws, "attempt");
      record.attempts++;
      record.score = score;
    } else if (kind !== "read") return fail(ws, "invalid");
    const award = rewards.get(kind);
    if (award && !record[kind]) {
      record[kind] = true;
      member.xp += award[0];
      member.coins += award[1];
    }
    member.journal[unit] = record;
    this.save(ws, s, member);
  }
  buy(ws, s, { drink }) {
    const price = prices.get(drink);
    if (!price) return fail(ws, "invalid");
    const member = this.read("member:" + s.player.id);
    if (member.drink === drink) return send(ws, { type: "private", private: privateFields(member) });
    if (member.xp < price[0]) return fail(ws, "locked");
    if (member.coins < price[1]) return fail(ws, "coins");
    member.coins -= price[1];
    member.drink = drink;
    this.save(ws, s, member);
  }
  expireNotes() {
    if (this.notes.length && this.notes[0].at + WEEK <= Date.now()) {
      this.notes = this.notes.filter(n => n.at + WEEK > Date.now());
      this.saveNotes();
    }
  }
  saveNotes() {
    this.write("notes", this.notes);
    this.broadcast({ type: "notes", notes: this.notes });
  }
  social(ws, s, data) {
    const { id, nick, role, mode } = s.player;
    this.expireNotes();
    if (data.type === "remove") {
      const note = this.notes.find(n => n.id === data.id);
      if (!note) return fail(ws, "invalid");
      if (role === "student" && note.author !== id) return fail(ws, "forbidden");
      this.notes = this.notes.filter(n => n !== note);
      return this.saveNotes();
    }
    const text = this.guard.cleanText(data.text);
    if (data.type === "chat") {
      if (mode === "focus") return fail(ws, "focus");
      if (!text) return fail(ws, "invalid");
      return this.broadcast({ type: "chat", id, nick, text });
    }
    const sketch = this.guard.cleanSketch(data.sketch);
    if (!sketch || (!text && (!sketch.length || (data.text !== "" && data.text !== undefined)))) return fail(ws, "invalid");
    this.notes.push({ id: crypto.randomUUID(), author: id, nick, text, sketch, at: Date.now() });
    this.notes = this.notes.slice(-30);
    this.saveNotes();
  }

  webSocketMessage(ws, message) {
    const s = this.clients.get(ws);
    if (!s) return;
    const { take } = this.guard;
    if (typeof message !== "string" || message.length > 180 * 1024 || !take(s, "all", 30, 64)) {
      this.drop(ws);
      ws.close(1008, "Invalid request");
      return;
    }
    let data;
    try { data = JSON.parse(message); } catch { return fail(ws, "invalid"); }
    const p = s.player, type = data?.type;
    s.seen = Date.now();
    if (p && s.expires <= s.seen) return this.disconnect(ws, "expired");
    if (type === "ping") return send(ws, { type: "pong" });
    if (!p) {
      if (["register","login","resume"].includes(type)) return this.authenticate(ws, s, data);
      return fail(ws, "credentials");
    }
    if (type === "logout") {
      const member = this.read("member:" + p.id);
      member.access = null;
      this.write("member:" + p.id, member);
      return this.disconnect(ws, "logout");
    }
    if (type === "move") {
      if (p.seat || !take(s, "move", 14, 24)) return;
      const { x, z, dir } = data;
      if (!position(data)) return fail(ws, "invalid");
      Object.assign(p, { x, z, dir });
      ws.serializeAttachment(s);
      return this.broadcast({ type, id: p.id, x, z, dir }, ws);
    }
    if (!take(s, "events", 8, 18)) return fail(ws, "slow");
    ws.serializeAttachment(s);
    if (type === "profile") return this.profile(ws, s, data);
    if (type === "present" || type === "release") return this.teach(ws, s, data);
    if (type === "journal") return this.journal(ws, s, data);
    if (type === "buy") return this.buy(ws, s, data);
    if (type === "chat" || type === "note" || type === "remove") {
      if (!take(s, "social", 1, 5)) return fail(ws, "slow");
      ws.serializeAttachment(s);
      return this.social(ws, s, data);
    }
    if (type === "action") {
      if (!moves.has(data.action)) return fail(ws, "invalid");
      if (p.xp < moves.get(data.action)) return fail(ws, "locked");
      return this.broadcast({ type, id: p.id, action: data.action });
    }
    if (type === "mode") {
      if (!modes.has(data.mode)) return fail(ws, "invalid");
      p.mode = data.mode;
    } else if (type === "sit") {
      const chair = chairs.get(data.seat);
      if (!chair) return fail(ws, "invalid");
      if (p.seat === chair.id) return send(ws, { type: "player", player: this.visible(p) });
      // Atomic move to a free seat. A denied change preserves the old one.
      // The server resolves seat coordinates from the world map.
      for (const other of this.clients.values()) {
        if (other.player?.seat === chair.id && other.expires > Date.now()) return fail(ws, "taken");
      }
      Object.assign(p, { x: chair.x, z: chair.z, seat: chair.id, dir: +chair.id.slice(1) % 2 ? -1 : 1 });
    } else if (type === "stand") {
      // Standing up and travelling are one transition. A late chair echo
      // would otherwise pull the traveller back to the previous location.
      if (data.x !== undefined || data.z !== undefined || data.dir !== undefined) {
        if (!position(data)) return fail(ws, "invalid");
        Object.assign(p, { x: data.x, z: data.z, dir: data.dir });
      }
      p.seat = null;
    } else return fail(ws, "invalid");
    ws.serializeAttachment(s);
    this.publish(s);
  }

  disconnect(ws, reason, notify = true) {
    send(ws, { type: "logout", reason });
    this.drop(ws, notify);
    if (ws.readyState === 1) ws.close(1000, reason);
  }
  drop(ws, notify = true) {
    if (this.removed.has(ws)) return;
    this.removed.add(ws);
    const s = this.clients.get(ws) ?? ws.deserializeAttachment();
    this.clients.delete(ws);
    if (notify && s?.player) {
      for (const other of this.clients.values()) if (other.player?.id === s.player.id) return;
      // A device handoff uses notify=false and retains the live step.
      // An actual departure must not strand students in a stale lecture.
      if (s.player.role === "professor" && this.live) {
        this.live = null;
        this.kv.delete("live");
        this.broadcast({ type: "present", live: null });
      }
      this.broadcast({ type: "leave", id: s.player.id });
    }
  }
  webSocketClose(ws, code) {
    this.drop(ws);
    if (code !== 1006 && ws.readyState === 1) ws.close();
  }
  webSocketError(ws) {
    this.drop(ws);
    ws.close();
  }
  schedule() {
    const noteExpiry = this.notes.length ? this.notes[0].at + WEEK : Infinity;
    const next = Math.min(noteExpiry, this.clients.size ? Date.now() + 60000 : Infinity);
    if (Number.isFinite(next)) return this.ctx.storage.setAlarm(next);
  }
  async alarm() {
    const now = Date.now();
    for (const [ws, s] of this.clients) {
      const seen = Math.max(s.seen, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0);
      if (s.player && s.expires <= now) this.disconnect(ws, "expired");
      else if (ws.readyState !== 1 || (s.player ? now - seen > 150000 : now - s.joinedAt > 180000)) {
        this.drop(ws);
        if (ws.readyState === 1) ws.close(1001, "Connection expired");
      }
    }
    this.expireNotes();
    await this.schedule();
  }
}
