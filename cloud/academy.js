import { DurableObject } from "cloudflare:workers";
import { validHeight } from "../docs/academy/flight-route.js";
import { addCompanion, walkWith } from "../docs/academy/companion-rules.js";
import { placeNote, changeNote } from "../docs/academy/wall-state.js";
import { restSeats, resting } from "../docs/academy/valley.js";
import { seats, worldBound } from "../docs/academy/land-map.js";
import { railway } from "../docs/academy/train-service.js";
import { indoorSeats, roomAt, furniture } from "../docs/academy/inn-map.js";
import { drinks, levels } from "../docs/academy/economy.js";
import { archivePage, awardPost, directMessage, postQuestion, postAnswer, questionLimit, removePost, validWeek } from "../docs/academy/question-board.js";
import { completion } from "../docs/academy/study-steps.js";
import { needsReviewSeat, atReviewSeat } from "../docs/academy/review-rule.js";
import { termWeek, observe, termInfo, termReport, closeReports, periodOK } from "./term.js";

// This object never joins an anonymous /ws room. The admission secret belongs
// in the Worker secret ACADEMY_CODES, never in wrangler.jsonc or a client URL.
const chairs = new Map(seats.map(s => [s.id, { ...s, dir: Number(s.id.slice(1)) % 2 ? -1 : 1 }]));
for (const chair of restSeats) chairs.set(chair.id, chair);
for (const chair of indoorSeats) {
  const drawing = furniture[chair.site].chairs.find(c => c.id === chair.id);
  chairs.set(chair.id, { ...chair, dir: drawing.angle < 0 ? -1 : 1 });
}
const entryKeys = ["professor", "ta1", "ta2", "A", "B"];
const avatars = new Set(["cat", "bunny", "dino", "sprout", "rice", "puff", "fox", "otter", "owl", "bear"]);
const preset = (avatar, staff) => avatars.has(avatar) || (staff && avatar === "staff");
const themes = new Set(["sage", "rose", "sky", "amber"]);
const modes = new Set(["focus", "chat", "question"]);
const rewards = new Map([["read", [15,5]], ["mission", [60,20]], ["makeup", [30,10]], ["quest",[40,15]]]);
const prices = new Map(drinks.map(([id,,,xp,cost]) => [id, [xp,cost]]));
const moves = new Map([["wave",levels[0]], ["jump",levels[2]], ["dance",levels[5]], ["hover",levels[19]]]);
const STUDY = 5 * 60000;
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
  const { id, nick, role, section, avatar, xp, drink, journal } = member;
  const entries = Object.values(journal);
  const progress = role === "student" ? entries.filter(j => j.mission).length : null;
  const quests = role === "student" ? entries.filter(j => j.quest).length : null;
  return { id, nick, role, section, avatar, xp, drink, progress, quests, companion: member.companion ?? null };
}
// Only affirmative milestones leave a student's journal. Keep the wire format
// independent of profile, identity, credentials, scores and free-form answers.
function standing({ id, nick, section, xp, journal }) {
  const units = [];
  for (const [key, record] of Object.entries(journal)) {
    const unit = Number(key);
    if (!isUnit(unit)) continue;
    const mask = completion(record);
    if (mask) units.push([unit, mask]);
  }
  return { id, nick, section, xp, units };
}
function normalize(member) {
  if (member.role === "professor") member.xp = member.coins = 9999;
  if (!member.appearance) {
    // Legacy clients drew a staff portrait even though they saved "cat".
    if (member.role !== "student" && member.avatar === "cat") member.avatar = "staff";
    member.appearance = 1;
  }
  member.notes ??= {};
  member.theme ??= "sage";
  member.studyMinutes ??= 0;
  member.collection ??= [];
  return member;
}
function privateFields({ journal, xp, coins, drink, theme, notes, studyMinutes, collection = [], albumComplete = false, companion = null }) {
  return { journal, xp, coins, drink, theme, notes, studyMinutes, collection, albumComplete, companion };
}
function send(ws, data) {
  if (ws.readyState !== 1) return;
  try { ws.send(typeof data === "string" ? data : JSON.stringify(data)); }
  catch { ws.close(); }
}
const fail = (ws, reason) => send(ws, { type: "error", reason });
const fresh = () => ({ read: false, mission: false, makeup: false, quest: false, attempts: 0, rating: null, score: null, note: "" });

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
    // Older rooms stored only the sorted list. Keep it intact for existing clients
    // while tracking the actual order in which still-open units were released.
    const order = this.read("releaseOrder");
    this.releaseOrder = order?.length === this.open.length && this.open.every(i => order.includes(i))
      ? order : [...this.open];
    this.live = this.read("live") ?? null;
    this.notes = this.read("notes") ?? [];
    this.week = this.read("classWeek") ?? 1;
    this.#loadQuestions();
    this.stats = this.read("stats");
    if (!this.stats) {
      // Existing users have made at least one visit. No historic login
      // telemetry is available, so count exactly one per existing account.
      let visitors = 0;
      for (const _ of this.kv.list({ prefix: "member:" })) visitors++;
      this.stats = { visitors, visits: visitors };
      this.write("stats", this.stats);
    }
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}'));
    for (const ws of ctx.getWebSockets()) {
      const session = ws.deserializeAttachment();
      if (session && ws.readyState === 1) {
        if (session.player && (session.version ?? 0) < 4) {
          // Older attachments may still carry null counters from a sharing preference.
          Object.assign(session.player, publicFields(this.member(session.player.id)));
          if (!session.version && session.player.seat && !resting(session.player.seat)) session.studySince = Date.now();
          session.player.hovering ??= false;
          session.version = 4;
          ws.serializeAttachment(session);
        }
        this.clients.set(ws, session);
      }
    }
    this.train = railway({
      restored: this.read("train"),
      players: () => {
        const players = [], now = Date.now();
        for (const [ws, s] of this.clients) {
          if (s.player && s.expires > now && ws.readyState === 1) players.push(s.player);
        }
        return players;
      },
      emit: event => this.broadcast(event),
      save: train => this.write("train", train),
      relocated: player => {
        for (const [ws, s] of this.clients) if (s.player === player) ws.serializeAttachment(s);
      }
    });
  }

  read(key) { return JSON.parse(this.kv.get(key) ?? "null"); }
  get current() { return this.releaseOrder.at(-1) ?? null; }
  member(id) { return normalize(this.read("member:" + id)); }
  // This RPC takes only the token supplied in the request header. Neither
  // credentials nor account fields are returned to the asset gateway.
  async #tokenMember(token) {
    if (!this.codes || typeof token !== "string" || !/^[a-f0-9]{32}\.[a-f0-9]{64}$/.test(token)) return null;
    const hash = await digest(token);
    const member = this.read("member:" + token.slice(0,32));
    return member?.access?.hash === hash && member.access.expires > Date.now() ? normalize(member) : null;
  }
  // Internal DO RPC. HTTP can only request already closed aggregate periods.
  finalizeTerm() { closeReports(this.kv); }
  closedReport(period) {
    const report = termReport(this.kv,period);
    return report?.status === "closed" ? report : null;
  }
  async verifyAccess(token, unit, slide) {
    if (!isUnit(unit) || !Number.isInteger(slide) || slide < 1 || slide > 60) return false;
    const member = await this.#tokenMember(token);
    if (!member) return false;
    if (member.role !== "student" || (this.live?.unit === unit && this.live.slide === slide)) return true;
    if (!this.open.includes(unit)) return false;
    if (unit === this.current) return true;
    // Only the authenticated student's live WebSocket can establish a review seat.
    for (const [ws, s] of this.clients) {
      if (s.player?.id !== member.id || ws.readyState !== 1 || s.expires !== member.access.expires) continue;
      return !needsReviewSeat(s.player, this.open, this.current, unit, "lecture", member.journal);
    }
    return false;
  }
  write(key, data) { this.kv.put(key, JSON.stringify(data)); }
  #standings;
  #writeMember(member) {
    this.write("member:" + member.id, normalize(member));
    if (this.#standings && member.role === "student") {
      this.#standings.set(member.id, standing(member));
    }
  }
  #leaderboard(ws) {
    // Cold read once per active room, then update this small, public projection
    // on each durable write. Never attach the full roster to every avatar update.
    if (!this.#standings) {
      const rows = new Map();
      for (const [, value] of this.kv.list({ prefix: "member:" })) {
        const member = JSON.parse(value);
        if (member.role === "student") rows.set(member.id, standing(member));
      }
      this.#standings = rows;
    }
    const members = [...this.#standings.values()].sort((a,b) => b.xp - a.xp || a.id.localeCompare(b.id));
    send(ws, { type: "leaderboard", members });
  }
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
  visible(p, owner = false) {
    const room = roomAt(p.x,p.z);
    const pos = !owner && room?.id === "home" ? { ...p, x: room.x, z: room.z, dir: 1, hovering: false } : p;
    return pos.avatar ? pos : { ...pos, avatar: this.kv.get("art:" + p.id) ?? "cat" };
  }
  publish(s, skip) {
    const visitor = this.visible(s.player);
    if (roomAt(s.player.x,s.player.z)?.id !== "home") return this.broadcast({ type: "player", player: visitor }, skip);
    for (const [ws, peer] of this.clients) {
      if (ws === skip || !peer.player || peer.expires <= Date.now()) continue;
      send(ws, { type: "player", player: peer === s ? this.visible(s.player, true) : visitor });
    }
  }
  save(ws, s, member, force = false) {
    // Keep all private progress and uploaded images outside WebSocket attachments.
    this.#writeMember(member);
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
        if (p.seat) s.studySince = session.studySince;
        this.disconnect(remote, "replaced", false);
        continue;
      }
      // Large custom portraits are delivered separately so the welcome
      // packet stays small in a classroom of 60 or more illustrated avatars.
      if (!p.avatar && bytes >= 420000) {
        players.push(this.visible({ ...p, avatar: "cat" }));
        supplements.push(p);
      } else {
        const view = this.visible(p);
        players.push(view);
        bytes += view.avatar.length;
      }
    }
    const initial = previous ?? { x: 0, z: 0, dir: 1, seat: null, mode: "focus" };
    s.player = { hovering: false, ...initial, ...publicFields(member) };
    s.version = 4;
    s.termWeek = termWeek();
    s.expires = member.access.expires;
    s.seen = Date.now();
    ws.serializeAttachment(s);
    players.push(this.visible(s.player, true));
    this.expireNotes();
    observe(this.kv,s.player,"visit");
    send(ws, { type: "welcome", ...termInfo(this.kv,s.player), id, token, players, private: privateFields(member), train: this.train.snapshot(),
      open: this.open, current: this.current, live: this.live, notes: this.notes, stats: this.stats,
      questions: this.questions.slice(-questionLimit), week: this.week });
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
        const member = await this.#tokenMember(token);
        if (!this.active(ws, s)) return;
        if (!member) return fail(ws, "expired");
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
        const staff = ticket !== "A" && ticket !== "B";
        avatar = data.avatar ?? (staff ? "staff" : "cat");
        if (!preset(avatar, staff)) {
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
          xp: 0, coins: 0, drink: null, journal: {}, appearance: 1 };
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
        member = this.member(id);
        this.kv.delete("misses:" + id);
        this.kv.delete("blocked:" + id);
      }
      member.access = { hash: key, expires: Date.now() + WEEK };
      this.#writeMember(member);
      this.stats.visits++;
      if (registering) this.stats.visitors++;
      this.write("stats", this.stats);
      this.broadcast({ type: "stats", stats: this.stats });
      this.join(ws, s, member, token);
    } finally {
      this.processing.delete(ws);
    }
  }

  async profile(ws, s, data) {
    const nick = data.nick === undefined ? s.player.nick : nickname(data.nick);
    const { avatar } = data;
    if (!nick || (avatar !== undefined && typeof avatar !== "string")) return fail(ws, "profile");
    if (this.processing.has(ws) || !this.guard.take(s, "profile", 1, 3)) return fail(ws, "slow");
    ws.serializeAttachment(s);
    const custom = avatar !== undefined && !preset(avatar, s.player.role !== "student");
    if (custom) {
      this.processing.add(ws);
      try {
        if (!await this.guard.validDrawing(avatar)) return fail(ws, "profile");
      } finally {
        this.processing.delete(ws);
      }
      if (!this.active(ws, s) || s.expires <= Date.now()) return;
    }
    const member = this.member(s.player.id);
    member.nick = nick;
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
      const items = new Set(this.releaseOrder);
      if (open) items.add(unit);
      else items.delete(unit);
      this.releaseOrder = [...items];
      this.open = [...items].sort((a,b) => a - b);
      this.write("releaseOrder", this.releaseOrder);
      this.write("open", this.open);
      return this.broadcast({ type: "release", open: this.open, current: this.current });
    }
    // A demonstration can precede release. Following it never counts as a
    // student's own attempt or unlocks student missions on the server.
    if (unit !== null && (!isUnit(unit) || !Number.isInteger(step) || step < 0 || step > 4096)) return fail(ws, "invalid");
    const next = unit === null ? null : { unit, step };
    if (next && data.slide != null) {
      if (!Number.isInteger(data.slide) || data.slide < 1 || data.slide > 60) return fail(ws, "invalid");
      next.slide = data.slide;
    }
    if (next && data.lab != null) {
      const { input, step: labStep } = data.lab;
      if (!Array.isArray(input) || !Number.isInteger(labStep)) return fail(ws, "invalid");
      const fields = input.slice(0,8);
      if (!fields.every(value => typeof value === "string")) return fail(ws, "invalid");
      const { topic, reveal } = data.lab;
      if (topic !== undefined && (!Number.isInteger(topic) || topic < -1 || topic > 127)) return fail(ws, "invalid");
      if (reveal !== undefined && typeof reveal !== "boolean") return fail(ws, "invalid");
      next.lab = { input: fields.map(value => [...value].slice(0,200).join("")),
        step: Math.max(0,Math.min(9999,labStep)) };
      // Replicate the selected explanation, never presentation markup.
      if (topic !== undefined) next.lab.topic = topic;
      if (reveal !== undefined) next.lab.reveal = reveal;
    }
    this.live = next;
    this.write("live", this.live);
    this.broadcast({ type: "present", live: this.live });
  }
  journal(ws, s, data) {
    const { unit, kind, rating, note, score } = data;
    if (!isUnit(unit)) return fail(ws, "invalid");
    if (s.player.role === "student" && !this.open.includes(unit)) return fail(ws, "closed");
    const member = this.member(s.player.id);
    if (needsReviewSeat(s.player, this.open, this.current, unit, kind, member.journal)) return fail(ws, "reviewSeat");
    const record = member.journal[unit] ?? fresh();
    if (kind === "work") {
      const answers = data.answers;
      if (!Array.isArray(answers) || answers.length !== 3 ||
          !answers.every(s => typeof s === "string" && s.length <= 800)) return fail(ws, "invalid");
      record.answers = answers.map(s => s.trim());
    } else if (kind === "assess") {
      if (rating == null && note === undefined) return fail(ws, "invalid");
      if (rating != null) {
        if (!Number.isInteger(rating) || rating < 1 || rating > 4) return fail(ws, "invalid");
        record.rating = rating;
      }
      if (note !== undefined) {
        if (typeof note !== "string" || note.length > 1200 || [...note].length > 600) return fail(ws, "invalid");
        record.note = note.trim();
      }
    } else if (kind === "quest") {
      // Field activities have their own reward and never overwrite the
      // last scored practice or a reflection on the underlying concept.
      if (score !== 100) return fail(ws, "invalid");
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
    const metric = kind === "read" ? "lab" : kind === "assess" ? "reflection" : kind === "work" ? "report" : kind;
    if (!(kind === "attempt" && data.practice && record.mission) && (kind !== "work" || record.answers.every(Boolean)) && (kind !== "assess" || record.rating || record.note)) {
      observe(this.kv, s.player, "journal", {unit, kind:metric});
    }
    this.save(ws, s, member);
  }
  buy(ws, s, { drink }) {
    const price = prices.get(drink);
    if (!price) return fail(ws, "invalid");
    const member = this.member(s.player.id);
    if (member.drink === drink) return send(ws, { type: "private", private: privateFields(member) });
    if (member.xp < price[0]) return fail(ws, "locked");
    if (member.coins < price[1]) return fail(ws, "coins");
    member.coins -= price[1];
    member.drink = drink;
    this.save(ws, s, member);
  }
  gift(ws, s, { id, drink }) {
    if (s.player.role !== "professor") return fail(ws, "forbidden");
    if (!prices.has(drink) || typeof id !== "string") return fail(ws, "invalid");
    for (const [receiver, peer] of this.clients) {
      if (peer.player?.id !== id || peer.expires <= Date.now() || receiver.readyState !== 1) continue;
      if (peer.player.role !== "student") return fail(ws, "forbidden");
      const member = this.member(id);
      member.drink = drink;
      this.save(receiver, peer, member);
      const notice = { type: "gift", from: s.player.id, to: id, drink };
      send(receiver, notice);
      return send(ws, notice);
    }
    return fail(ws, "away");
  }
  home(ws, s, { theme, date, text }) {
    if (theme === undefined && date === undefined) return fail(ws, "invalid");
    const member = this.member(s.player.id);
    if (theme !== undefined) {
      if (!themes.has(theme)) return fail(ws, "invalid");
      if (theme === "amber" && member.xp < levels[24]) return fail(ws, "locked");
      member.theme = theme;
    }
    if (date !== undefined || text !== undefined) {
      if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
          !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date ||
          typeof text !== "string" || text.length > 1200 || [...text].length > 600) return fail(ws, "invalid");
      if (!text.trim()) delete member.notes[date];
      else {
        if (!(date in member.notes) && Object.keys(member.notes).length >= 366) return fail(ws, "full");
        member.notes[date] = text.trim();
      }
    }
    this.save(ws, s, member);
  }
  credit(s, end) {
    if (!s.player?.seat || resting(s.player.seat) || !Number.isFinite(s.studySince)) return;
    const blocks = Math.floor((Math.min(end,s.expires) - s.studySince) / STUDY);
    if (blocks < 1) return;
    s.studySince += STUDY * blocks;
    const member = this.member(s.player.id);
    member.studyMinutes += blocks * 5;
    member.xp += blocks * 5;
    member.coins += blocks * 2;
    return normalize(member);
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
  // One ordered key per public thread. The sequence preserves insertion order
  // across hibernation even when several posts have the same timestamp.
  #threadKeys = new WeakMap();
  #lastThread = 0;
  #loadQuestions() {
    this.questions = [];
    for (const [key, value] of this.kv.list({ prefix: "thread:" })) {
      const q = JSON.parse(value);
      this.questions.push(q);
      this.#threadKeys.set(q, key);
      this.#lastThread = Math.max(this.#lastThread, Number(key.slice(7)));
    }
    // The old board had no week information. Keep all surviving entries in
    // an unfiled shelf until a staff member assigns their teaching week.
    const legacy = this.read("questions");
    if (!legacy) return;
    const authors = new Map();
    const entry = ({ id, author, nick, text, at }) => {
      if (!authors.has(author)) authors.set(author, this.read("member:" + author)?.role === "student");
      return { id, author, nick, text, at, student: authors.get(author) };
    };
    for (const row of legacy) {
      const q = { ...entry(row), week: 0, answers: (row.answers ?? []).map(entry) };
      this.questions.push(q);
      this.#storeThread(q);
    }
    this.kv.delete("questions");
  }
  #storeThread(q) {
    if (!this.#threadKeys.has(q)) {
      this.#threadKeys.set(q, "thread:" + String(++this.#lastThread).padStart(12, "0"));
    }
    this.write(this.#threadKeys.get(q), q);
  }
  #announceQuestions() {
    this.broadcast({ type: "questions", questions: this.questions.slice(-questionLimit), week: this.week });
  }
  #staffAction(ws, s, data) {
    const staff = s.player;
    if (!["professor","ta1","ta2"].includes(staff.role)) return fail(ws, "forbidden");
    if (data.type === "setWeek") {
      if (!validWeek(data.week)) return fail(ws, "invalid");
      this.week = data.week;
      this.write("classWeek", this.week);
      return this.#announceQuestions();
    }
    const q = this.questions.find(item => item.id === data.question);
    if (!q) return fail(ws, "missingQuestion");
    if (data.type === "fileQuestion") {
      if (!validWeek(data.week)) return fail(ws, "invalid");
      q.week = data.week;
      this.#storeThread(q);
      return this.#announceQuestions();
    }
    const target = data.answer === undefined ? q : q.answers.find(a => a.id === data.answer);
    if (!target) return fail(ws, "missingQuestion");
    const recipient = this.read("member:" + target.author);
    if (!recipient) return fail(ws, "notStudent");
    const reason = awardPost(q, data.answer, staff, recipient);
    if (reason) return fail(ws, reason);

    // No await between checking the award, writing the thread and crediting
    // its actual author. This works even when two staff select the same post.
    this.#storeThread(q);
    const live = [...this.clients].find(([remote, peer]) => peer.player?.id === target.author &&
      peer.expires > Date.now() && remote.readyState === 1);
    if (live) {
      const [remote, peer] = live;
      this.save(remote, peer, recipient);
      send(remote, { type: "featured", kind: target === q ? "question" : "answer", xp: target.award.xp, question: q.id });
    } else this.#writeMember(recipient);
    this.#announceQuestions();
  }

  // An author can later share the exact answer, never a whole conversation.
  // Sign a receipt for the author only. No message or private answer is stored.
  #receiptKey;
  #getReceiptKey() {
    if (!this.#receiptKey) {
      let key = this.kv.get("answer-signing-key");
      if (!key) {
        key = random(32);
        this.kv.put("answer-signing-key", key);
      }
      this.#receiptKey = crypto.subtle.importKey("raw", encoder.encode(key),
        { name: "HMAC", hash: "SHA-256" }, false, ["sign","verify"]);
    }
    return this.#receiptKey;
  }

  async #conversation(ws, s, data, text) {
    const p = s.player, type = data.type;
    const q = typeof data.question === "string" && this.questions.find(item => item.id === data.question);
    if (type === "removeQuestion") {
      if (!q) return fail(ws, "missingQuestion");
      if (!removePost(this.questions, q, p, data.answer)) return fail(ws, "forbidden");
      if (data.answer === undefined) this.kv.delete(this.#threadKeys.get(q));
      else {
        // A previously shared answer cannot be restored and rewarded again via
        // an old receipt after removal. Retain only its opaque ID.
        this.kv.put("removed-answer:" + data.answer, "1");
        this.#storeThread(q);
      }
      return this.#announceQuestions();
    }
    if (p.mode === "focus") return fail(ws, "focus");
    if (!text) return fail(ws, "invalid");
    if (type === "ask") {
      const week = data.week === undefined ? this.week : data.week;
      if (!validWeek(week)) return fail(ws, "invalid");
      const created = postQuestion(this.questions, crypto.randomUUID(), p, text, week);
      this.#storeThread(created);
      observe(this.kv,p,"ask");
      return this.#announceQuestions();
    }
    const answering = type === "answer" || type === "publishAnswer";
    if (answering) {
      if (!q) return fail(ws, "missingQuestion");
      if (q.author === p.id || data.to !== undefined) return fail(ws, "invalid");
    } else if (type !== "direct" || data.question !== undefined) return fail(ws, "invalid");

    // Public answers require an explicit audience. Missing visibility is private.
    if (type === "answer" && data.audience !== undefined && !["class","private"].includes(data.audience))
      return fail(ws, "invalid");
    const share = type === "publishAnswer";
    const privateAnswer = type === "answer" && data.audience !== "class";
    const answerId = share ? data.answer : crypto.randomUUID();
    let receipt;
    if (share || privateAnswer) {
      if (share && (data.audience !== "class" || typeof answerId !== "string" ||
          answerId.length !== 36 || typeof data.receipt !== "string" || !/^[0-9a-f]{64}$/.test(data.receipt)))
        return fail(ws, "invalid");
      const key = await this.#getReceiptKey();
      const bytes = encoder.encode(JSON.stringify([p.id, q.id, answerId, text]));
      if (share) {
        const signature = Uint8Array.from(data.receipt.match(/../g), piece => parseInt(piece,16));
        if (!await crypto.subtle.verify("HMAC", key, signature, bytes)) return fail(ws, "forbidden");
      } else receipt = hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, bytes)));
      if (!this.active(ws, s) || s.expires <= Date.now()) return;
      if (p.mode === "focus") return fail(ws, "focus");
      if (!this.questions.includes(q)) return fail(ws, "missingQuestion");
    }
    if (answering && !privateAnswer) {
      if (share && this.kv.get("removed-answer:" + answerId)) return fail(ws, "forbidden");
      if (!postAnswer(q, answerId, p, text)) return fail(ws, "invalid");
      observe(this.kv,p,"help");
      this.#storeThread(q);
      return this.#announceQuestions();
    }

    // Select the target from the public question when answering. A client
    // cannot supply a recipient override, impersonate an author, or get a
    // private acknowledgement echoed to a different connection.
    const to = privateAnswer ? q.author : data.to;
    if (typeof to !== "string" || !to || to === p.id) return fail(ws, "invalid");
    for (const [remote, peer] of this.clients) {
      if (peer.player?.id !== to || peer.expires <= Date.now() || remote.readyState !== 1) continue;
      if (peer.player.mode === "focus") return fail(ws, "quiet");
      const packet = directMessage(p, peer.player, text, privateAnswer ? q : null);
      if (privateAnswer) packet.answer = answerId;
      send(remote, packet);
      return send(ws, privateAnswer ? { ...packet, receipt } : packet);
    }
    fail(ws, "away");
  }

  social(ws, s, data) {
    const { id, nick, role, mode } = s.player;
    this.expireNotes();
    if (data.type === "remove" || data.type === "moveNote") {
      const reason = changeNote(this.notes, s.player, data);
      if (reason) return fail(ws, reason);
      return this.saveNotes();
    }
    const text = this.guard.cleanText(data.text);
    if (data.type === "chat") {
      if (mode === "focus") return fail(ws, "focus");
      // Never downgrade a targeted message to the class channel.
      if (!text || Object.keys(data).some(k => k !== "type" && k !== "text")) return fail(ws, "invalid");
      return this.broadcast({ type: "chat", id, nick, text });
    }
    if (data.type !== "note") return this.#conversation(ws, s, data, text);
    const sketch = this.guard.cleanSketch(data.sketch);
    if (!sketch || (!text && (!sketch.length || (data.text !== "" && data.text !== undefined)))) return fail(ws, "invalid");
    const reason = placeNote(this.notes, s.player, data, { id: crypto.randomUUID(), text, sketch });
    if (reason) return fail(ws, reason);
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
      const member = this.member(p.id);
      member.access = null;
      this.#writeMember(member);
      return this.disconnect(ws, "logout");
    }
    const restricted = this.train.restrict(p.id, data ?? {});
    if (restricted === "railClear") {
      return send(ws, { type: "move", id: p.id, x: p.x, z: p.z, dir: p.dir, rail: true });
    }
    if (restricted) return type === "move" ? undefined : fail(ws, restricted);
    if (type === "move") {
      if (p.seat || !take(s, "move", 14, 24)) return;
      const { x, z, dir } = data;
      if (!position(data)) return fail(ws, "invalid");
      const room = roomAt(x,z);
      const anonymous = room?.id === "home";
      const wasHome = roomAt(p.x,p.z)?.id === "home";
      if (data.altitude !== undefined) {
        if (!p.hovering || room || !validHeight(data.altitude)) return fail(ws, "invalid");
        p.altitude = data.altitude;
      }
      if (room) delete p.altitude;
      Object.assign(p, { x, z, dir });
      ws.serializeAttachment(s);
      if (anonymous && wasHome) return;
      // A private study never broadcasts gestures. Synchronize the public
      // pose when crossing its threshold, including landing while inside.
      if (wasHome || (anonymous && p.hovering)) return this.publish(s,ws);
      if (anonymous) return this.broadcast({ type, id: p.id, x: room.x, z: room.z, dir: 1 }, ws);
      return this.broadcast({ type, id: p.id, x, z, dir, altitude: p.altitude }, ws);
    }
    if (!take(s, "events", 8, 18)) return fail(ws, "slow");
    ws.serializeAttachment(s);
    if (type === "train") {
      if (!take(s, "train", 2, 6)) return fail(ws, "slow");
      ws.serializeAttachment(s);
      const reason = this.train.command(p, data.action);
      if (reason) fail(ws, reason);
      return;
    }
    if (type === "termReport") {
      if (p.role !== "professor") return fail(ws,"forbidden");
      if (!periodOK(data.period)) return fail(ws,"invalid");
      if (!take(s,"termReport",1,4)) return fail(ws,"slow");
      return send(ws,{type:"termReport",report:termReport(this.kv,data.period)});
    }
    if (type === "termPulse") {
      if (p.role !== "student") return fail(ws,"forbidden");
      const recorded = observe(this.kv,p,"pulse",data);
      return send(ws,{type:"termPulse",recorded,...termInfo(this.kv,p)});
    }
    if (type === "reviewAction") {
      // Validate the authenticated seat and release order. Ignore all client
      // metadata, timestamps and untrusted claims about nearby peers.
      const unit = data.unit, now = Date.now();
      if (p.role === "student" && isUnit(unit) && this.open.includes(unit) && unit !== this.current && atReviewSeat(p)) {
        const afterSeat = s.firstTable?.seat === p.seat && s.firstTable.week === termWeek(now)
          && now >= s.firstTable.at && now - s.firstTable.at <= 600000;
        observe(this.kv,p,"lab",{unit,afterSeat},now);
      }
      return;
    }
    if (type === "archive") {
      if (!Number.isSafeInteger(data.request) || data.request < 0) return fail(ws, "invalid");
      const page = archivePage(this.questions, data);
      if (!page) return fail(ws, "invalid");
      return send(ws, { type: "archive", request: data.request, ...page });
    }
    if (["setWeek","fileQuestion","award"].includes(type)) return this.#staffAction(ws, s, data);
    if (type === "leaderboard") {
      if (!take(s, "leaderboard", 1, 3)) return fail(ws, "slow");
      ws.serializeAttachment(s);
      return this.#leaderboard(ws);
    }
    if (type === "collect" || type === "companion") {
      const member = this.member(p.id);
      const reason = type === "collect" ? addCompanion(member, p, data.unit, this.open) : walkWith(member, data.unit);
      if (reason) return fail(ws, reason);
      return this.save(ws, s, member);
    }
    if (type === "profile") return this.profile(ws, s, data);
    if (type === "present" || type === "release") return this.teach(ws, s, data);
    if (type === "journal") return this.journal(ws, s, data);
    if (type === "buy") return this.buy(ws, s, data);
    if (type === "gift") return this.gift(ws, s, data);
    if (type === "home") return this.home(ws, s, data);
    if (["chat","direct","ask","answer","publishAnswer","removeQuestion","note","moveNote","remove"].includes(type)) {
      if (!take(s, "social", 1, 5)) return fail(ws, "slow");
      ws.serializeAttachment(s);
      return this.social(ws, s, data);
    }
    if (type === "action") {
      const { action, active } = data;
      const cancel = action === "cancel";
      const explicit = action === "hover" && active !== undefined;
      if (!cancel && !moves.has(action)) return fail(ws, "invalid");
      if (explicit && typeof active !== "boolean") return fail(ws, "invalid");
      if (!cancel && !(explicit && !active) && p.xp < moves.get(action)) return fail(ws, "locked");
      if (action === "hover" && active !== false && p.seat) return fail(ws, "invalid");
      const privateRoom = roomAt(p.x,p.z)?.id === "home";
      // Persistent flight is transient player state. The old action without
      // an active flag still triggers just the client's five-second animation.
      if (explicit || (cancel && p.hovering)) {
        const hovering = !cancel && active;
        const changed = hovering !== p.hovering;
        if (!hovering && p.hovering && data.landing != null) {
          const target = data.landing;
          if (!position(target) || !worldBound(target.x, target.z)) return fail(ws, "invalid");
          Object.assign(p, { x: target.x, z: target.z, dir: target.dir });
        }
        if (!hovering) delete p.altitude;
        p.hovering = hovering;
        ws.serializeAttachment(s);
        if (changed && !privateRoom) this.publish(s);
        else send(ws, { type: "player", player: this.visible(p,true) });
        if (explicit) return;
      }
      const event = { type, id: p.id, action };
      return privateRoom ? send(ws,event) : this.broadcast(event);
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
      // A study-to-study move keeps the timer. Rest settles completed
      // blocks at the old seat and can never start or extend a study timer.
      const earned = chair.rest && this.credit(s, Date.now());
      if (chair.rest) delete s.studySince;
      else if (!p.seat || resting(p.seat)) s.studySince = Date.now();
      delete p.altitude;
      Object.assign(p, { x: chair.x, z: chair.z, seat: chair.id, dir: chair.dir, hovering: false });
      delete s.firstTable;
      if (p.role === "student" && atReviewSeat(p) && termWeek()) {
        const now=Date.now(), space=roomAt(p.x,p.z)?.id;
        let near=false;
        for(const [other,session] of this.clients){
          const q=session.player;
          if(q?.role!=="student" || q.id===p.id || other.readyState!==1 || session.expires<=now || !atReviewSeat(q))continue;
          if(space===roomAt(q.x,q.z)?.id && Math.hypot(p.x-q.x,p.z-q.z)<=10){near=true;break}
        }
        if(observe(this.kv,p,"seat",{near},now))s.firstTable={seat:p.seat,week:termWeek(now),at:now};
      }
      if (earned) return this.save(ws, s, earned, true);
    } else if (type === "stand") {
      // Standing up and travelling are one transition. A late chair echo
      // would otherwise pull the traveller back to the previous location.
      if (data.x !== undefined || data.z !== undefined || data.dir !== undefined) {
        if (!position(data)) return fail(ws, "invalid");
        Object.assign(p, { x: data.x, z: data.z, dir: data.dir });
      }
      const earned = this.credit(s, Date.now());
      p.seat = null;
      delete s.firstTable;
      p.hovering = false;
      delete p.altitude;
      delete s.studySince;
      if (earned) return this.save(ws, s, earned, true);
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
      this.train.depart(s.player.id);
      if (s.player.seat) {
        const seen = Math.max(s.seen, this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0);
        const earned = this.credit(s, Date.now() - seen <= 45000 ? Date.now() : seen);
        if (earned) this.#writeMember(earned);
      }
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
      } else if (s.player && s.termWeek !== termWeek(now)) {
        s.termWeek = termWeek(now);
        delete s.firstTable;
        observe(this.kv,s.player,"visit",{},now);
        send(ws,{type:"termInfo",...termInfo(this.kv,s.player,now)});
        ws.serializeAttachment(s);
      } else if (s.player?.seat && now - seen <= 45000) {
        const earned = this.credit(s, now);
        if (earned) this.save(ws, s, earned);
      }
    }
    this.expireNotes();
    await this.schedule();
  }
}
