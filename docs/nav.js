// Coordinates are feet on the painted floor. The clockwise outline folds around
// every furniture group, leaving a single walkable region without interior holes.
(() => {
  'use strict';
  let outline = [], corners = [], links = [];
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const eps = 1e-7;

  function canWalk(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    let inside = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const a = outline[j], b = outline[i];
      if ((a.y > y) !== (b.y > y) &&
          x < a.x + (y - a.y) * (b.x - a.x) / (b.y - a.y)) inside = !inside;
      if (x >= Math.min(a.x, b.x) && x <= Math.max(a.x, b.x) &&
          y >= Math.min(a.y, b.y) && y <= Math.max(a.y, b.y) &&
          Math.abs((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) < eps) return false;
    }
    return inside;
  }

  // Both endpoints are inside. Reject even a tangent at a furniture corner.
  function visible(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const c = outline[j], d = outline[i];
      const ex = d.x - c.x, ey = d.y - c.y;
      const denom = dx * ey - dy * ex;
      if (Math.abs(denom) < eps) continue;
      const rx = c.x - a.x, ry = c.y - a.y;
      const t = (rx * ey - ry * ex) / denom;
      if (t <= 0 || t >= 1) continue;
      const u = (rx * dy - ry * dx) / denom;
      if (u >= -eps && u <= 1 + eps) return false;
    }
    return true;
  }

  function init(room) {
    outline = room.floor.map(([x, y]) => ({x, y}));
    // Keep bends about six pixels off the furniture. This also gives us an
    // inner rim for clicks on the wall or on a table.
    const n = outline.length;
    const normals = outline.map((a, i) => {
      const b = outline[(i + 1) % n], size = dist(a, b);
      return {x: (a.y - b.y) / size, y: (b.x - a.x) / size};
    });
    corners = outline.map((p, i) => {
      const a = normals[(i + n - 1) % n], b = normals[i];
      const k = 6 / (1 + a.x * b.x + a.y * b.y);
      return {x: Math.round(p.x + k * (a.x + b.x)), y: Math.round(p.y + k * (a.y + b.y))};
    });
    links = corners.map(() => []);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < i; j++) {
        if (!visible(corners[i], corners[j])) continue;
        const length = dist(corners[i], corners[j]);
        links[i].push([j, length]);
        links[j].push([i, length]);
      }
    }
  }

  function nearest(x, y) {
    if (canWalk(x, y)) return {x, y};
    let best = corners[0], min = Infinity;
    for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
      const a = corners[j], b = corners[i], dx = b.x - a.x, dy = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
      const p = {x: Math.round(a.x + t * dx), y: Math.round(a.y + t * dy)};
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < min && canWalk(p.x, p.y)) { min = d; best = p; }
    }
    return {...best};
  }

  function path(x1, y1, x2, y2) {
    const start = nearest(x1, y1), goal = nearest(x2, y2);
    if (dist(start, goal) < eps) return [];
    if (visible(start, goal)) return [goal];
    // Dijkstra on the small precomputed visibility graph. Start and goal are
    // temporary, so clicks do not mutate the room graph.
    const n = corners.length;
    const cost = corners.map(p => visible(start, p) ? dist(start, p) : Infinity);
    const prev = Array(n).fill(-1), seen = Array(n).fill(false);
    let end = -1, shortest = Infinity;
    for (;;) {
      let next = -1, current = shortest;
      for (let i = 0; i < n; i++) {
        if (!seen[i] && cost[i] < current) { next = i; current = cost[i]; }
      }
      if (next < 0) break;
      seen[next] = true;
      const total = current + dist(corners[next], goal);
      if (total < shortest && visible(corners[next], goal)) { shortest = total; end = next; }
      for (const [i, length] of links[next]) {
        if (current + length < cost[i]) {
          cost[i] = current + length;
          prev[i] = next;
        }
      }
    }
    if (end < 0) return [];
    const route = [goal];
    for (let i = end; i >= 0; i = prev[i]) route.push({...corners[i]});
    route.reverse();
    // Skip unnecessary bends, including any collinear points.
    const smooth = [];
    let here = start;
    for (let first = 0; first < route.length;) {
      let last = route.length - 1;
      while (last > first && !visible(here, route[last])) last--;
      here = route[last];
      smooth.push(here);
      first = last + 1;
    }
    return smooth;
  }

  window.cafeNav = {init, canWalk, nearest, path};
})();
