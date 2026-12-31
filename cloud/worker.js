import { DurableObject } from "cloudflare:workers";
import room from "../docs/room.json" with { type: "json" };

const seats = new Map(room.seats.map(seat => [seat.id, seat]));
const presets = new Set(["cat", "bunny", "dino", "sprout", "rice", "puff"]);
const DATA_PNG = "data:image/png;base64,";
const MAX_PLAYERS = 100;
const SWEEP_MS = 60_000;
const REACH = 225;

function originAllowed(origin) {
  return origin === "https://whlee-hgu.github.io" ||
    /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::[0-9]{1,5})?$/.test(origin);
}

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
    if (url.pathname === "/health") return new Response("ok", { headers: { "Cache-Control": "no-store" } });
    if (url.pathname !== "/ws") return new Response(null, { status: 404 });
    if (!originAllowed(request.headers.get("Origin"))) return new Response(null, { status: 403 });
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response(null, { status: 426 });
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
      Math.abs(w.x) > 39 || Math.abs(w.z) > 8) return null;
  return { x: Math.round(w.x * 100) / 100, z: Math.round(w.z * 100) / 100 };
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

export class CafeRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.clients = new Map();
    this.updating = new WeakSet();
    this.departed = new WeakSet();
    // Browser heartbeat can be answered while the room sleeps. The welcome
    // packet supplies the server clock used for the study timer.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"type":"ping"}', '{"type":"pong"}'));
    for (const ws of ctx.getWebSockets()) {
      const session = ws.deserializeAttachment();
      if (session && ws.readyState === 1) this.clients.set(ws, session);
    }
  }

  async fetch() {
    if (this.clients.size >= MAX_PLAYERS + 20) return new Response(null, { status: 503 });
    const [client, server] = Object.values(new WebSocketPair());
    const session = { id: crypto.randomUUID(), joinedAt: Date.now(), seen: Date.now(), limits: {}, player: null };
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment(session);
    this.clients.set(server, session);
    if (this.clients.size === 1) await this.ctx.storage.setAlarm(Date.now() + SWEEP_MS);
    return new Response(null, { status: 101, webSocket: client });
  }

  broadcast(event, skip) {
    const text = JSON.stringify(event);
    for (const [ws, session] of this.clients) {
      if (session.player && ws !== skip) send(ws, text);
    }
  }

  // Keep all frequent updates in socket attachments. Only custom drawings
  // exceed their size budget. Read the drawing on join, never on movement.
  present(player) {
    if (player.avatar !== null) return player;
    return { ...player, avatar: this.ctx.storage.kv.get("art:" + player.id) ?? "cat" };
  }

  async profile(ws, session, data) {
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
      for (const client of this.clients.values()) if (client.player) n++;
      if (n >= MAX_PLAYERS) return error(ws, "full");
      session.player = {
        id: session.id, seat: null, since: null, dir: 1,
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
      send(ws, JSON.stringify({ type: "welcome", id: player.id, now: Date.now(), lan: [], players }));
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
    const p = session.player;
    if (kind === "ping") return send(ws, JSON.stringify({ type: "pong", now: session.seen }));
    if (kind === (p ? "profile" : "join")) return this.profile(ws, session, data);
    if (!p) return error(ws, "invalid");
    if (kind === "move") {
      if (p.seat || !take(session, "moves", 12, 18)) return;
      if (!validPosition(data)) return error(ws, "invalid");
      const { x, y, dir } = data;
      const world = worldPosition(data);
      Object.assign(p, { x, y, dir, world });
      ws.serializeAttachment(session);
      return this.broadcast({ type: "move", id: p.id, x, y, dir, world }, ws);
    }
    if (!take(session, "actions", 4, 8)) return error(ws, "invalid");
    // No await between testing occupancy and committing the chair.
    if (kind === "sit") {
      const seat = seats.get(data.seat);
      if (!seat || p.seat) return error(ws, "invalid");
      for (const c of this.clients.values()) if (c.player?.seat === seat.id) return error(ws, "taken");
      if (Math.hypot(p.x - seat.x, p.y - seat.y) > REACH) return error(ws, "distance");
      Object.assign(p, { seat: seat.id, x: seat.x, y: seat.y, dir: seat.dir, since: Date.now(), world: null });
    } else if (kind === "stand") {
      if (!p.seat || !validPosition(data)) return error(ws, "invalid");
      if (Math.hypot(p.x - data.x, p.y - data.y) > REACH) return error(ws, "distance");
      Object.assign(p, { seat: null, since: null, x: data.x, y: data.y, dir: data.dir, world: worldPosition(data) });
    } else return error(ws, "invalid");
    ws.serializeAttachment(session);
    const { id, seat, since, x, y, dir, world } = p;
    this.broadcast({ type: "state", id, seat, since, x, y, dir, world });
  }

  drop(ws) {
    if (this.departed.has(ws)) return;
    this.departed.add(ws);
    const session = this.clients.get(ws) ?? ws.deserializeAttachment();
    this.clients.delete(ws);
    if (session?.player) {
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
    if (this.clients.size) {
      await this.ctx.storage.setAlarm(now + SWEEP_MS);
    } else {
      // If an isolate restarted abruptly, remove any drawings left without sockets.
      const kv = this.ctx.storage.kv;
      const keys = Array.from(kv.list({ prefix: "art:" }), ([key]) => key);
      for (const key of keys) kv.delete(key);
    }
  }
}
