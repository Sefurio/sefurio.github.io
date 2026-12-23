// Tiny route solver for the terrain on the page.
// It follows the cost rules documented in swiftpath-opensource:
//   0-45°   floor       walk at 7 yd/s
//   45-50°  steep       normal downhill, 50x cost uphill
//   50-70°  slide       downhill only, at least 10° down
//   > 70°   blocked     not part of the mesh
//   water   swim        2x cost
//   drops   one-way     fall damage adds up to 25 s of recovery

export const FLOOR = 0, STEEP = 1, SLIDE = 2, WATER = 3, BLOCKED = 4;

const RUN = 7;
const SWIM_COST = 2;
const STEEP_COST = 50;
const SLIDE_MIN = Math.tan((10 * Math.PI) / 180);
const RECOVERY = 25;

export const hpLost = (drop) => Math.min(1, Math.max(0, 0.018 * drop - 0.2426));
export const dropSeconds = (drop) => Math.sqrt((2 * drop) / 19.3) + hpLost(drop) * RECOVERY;

const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const flat = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

// Seconds from a to b across a surface of the given kind; Infinity if not allowed.
export function stepSeconds(kind, a, b) {
  const run = flat(a, b), rise = b[2] - a[2];
  const base = Math.hypot(run, rise) / RUN;
  if (kind === BLOCKED) return Infinity;
  if (kind === WATER) return base * SWIM_COST;
  if (kind === STEEP) return rise > 0 ? base * STEEP_COST : base;
  if (kind === SLIDE) return -rise >= run * SLIDE_MIN ? base : Infinity;
  return base;
}

export function createNavmesh({ verts, polys, kinds, drops }) {
  const edges = new Map();
  const polyEdges = polys.map(() => []);
  const nodes = [];

  polys.forEach((poly, p) => {
    if (kinds[p] === BLOCKED) return;
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length];
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      if (!edges.has(key)) {
        edges.set(key, nodes.length);
        nodes.push({ at: mid(verts[a], verts[b]), a, b, polys: [] });
      }
      const id = edges.get(key);
      nodes[id].polys.push(p);
      polyEdges[p].push(id);
    });
  });
  const edgeCount = nodes.length;
  for (const d of drops) {
    const from = edges.get(d.a < d.b ? `${d.a}_${d.b}` : `${d.b}_${d.a}`);
    nodes[from].drop = nodes.length;
    nodes.push({ at: d.to, polys: [d.poly], from });
  }

  function contains(p, x, y) {
    const loop = polys[p];
    for (let i = 0; i < loop.length; i++) {
      if (cross(verts[loop[i]], verts[loop[(i + 1) % loop.length]], [x, y]) < -1e-6) return false;
    }
    return true;
  }

  function heightIn(p, x, y) {
    const loop = polys[p], a = verts[loop[0]];
    let best = a[2], bestOff = Infinity;
    for (let i = 1; i < loop.length - 1; i++) {
      const b = verts[loop[i]], c = verts[loop[i + 1]];
      const area = cross(a, b, c);
      const u = cross(b, c, [x, y]) / area, v = cross(c, a, [x, y]) / area, w = 1 - u - v;
      const off = Math.max(0, -u, -v, -w);
      if (off < bestOff) { bestOff = off; best = u * a[2] + v * b[2] + w * c[2]; }
    }
    return best;
  }

  function locate(x, y) {
    for (let p = 0; p < polys.length; p++) {
      if (contains(p, x, y)) return { poly: p, at: [x, y, heightIn(p, x, y)], kind: kinds[p] };
    }
    return null;
  }

  // The fastest route, plus every polygon the search reached and after how many seconds of travel.
  function solve(start, goal) {
    if (!start || !goal || start.kind === BLOCKED || goal.kind === BLOCKED) return null;
    const S = nodes.length, G = S + 1;
    const cost = new Float64Array(S + 2).fill(Infinity);
    const prev = new Int32Array(S + 2).fill(-1);
    const via = new Int32Array(S + 2).fill(-1);
    const done = new Uint8Array(S + 2);
    const searched = new Map();
    const at = (n) => (n === S ? start.at : n === G ? goal.at : nodes[n].at);
    cost[S] = 0;

    for (;;) {
      let n = -1;
      for (let i = 0; i < cost.length; i++) if (!done[i] && cost[i] < Infinity && (n < 0 || cost[i] < cost[n])) n = i;
      if (n < 0) return null;
      if (n === G) break;
      done[n] = 1;
      const relax = (m, seconds, p) => {
        if (cost[n] + seconds < cost[m]) { cost[m] = cost[n] + seconds; prev[m] = n; via[m] = p; }
      };
      for (const p of n === S ? [start.poly] : nodes[n].polys) {
        if (!searched.has(p)) searched.set(p, cost[n]);
        if (p === goal.poly) relax(G, stepSeconds(kinds[p], at(n), goal.at), p);
        for (const m of polyEdges[p]) if (m !== n && !done[m]) relax(m, stepSeconds(kinds[p], at(n), at(m)), p);
      }
      const drop = n < edgeCount ? nodes[n].drop : undefined;
      if (drop !== undefined) relax(drop, dropSeconds(at(n)[2] - at(drop)[2]), -1);
    }

    const chain = [];
    for (let n = G; n >= 0; n = prev[n]) chain.unshift(n);

    // Split the chain at drops, then pull each walking leg tight through its portals.
    const legs = [];
    let leg = [chain[0]];
    for (let i = 1; i < chain.length; i++) {
      const n = chain[i];
      if (n >= edgeCount && n < S) {
        legs.push({ kind: 'walk', points: pull(leg) }, { kind: 'drop', points: [at(chain[i - 1]), at(n)] });
        leg = [n];
      } else leg.push(n);
    }
    legs.push({ kind: 'walk', points: pull(leg) });

    let yards = 0;
    for (const { kind, points } of legs) {
      if (kind === 'walk') for (let i = 1; i < points.length; i++) yards += Math.hypot(...points[i].map((c, k) => c - points[i - 1][k]));
    }
    return { legs, yards, seconds: cost[G], drops: legs.filter((l) => l.kind === 'drop').length, polys: chain.map((n) => via[n]).filter((p) => p >= 0), searched };

    function pull(ids) {
      const first = at(ids[0]), last = at(ids[ids.length - 1]);
      const portals = [];
      for (let i = 1; i < ids.length - 1; i++) {
        const { a, b } = nodes[ids[i]];
        const loop = polys[via[ids[i]]];
        const forward = loop[(loop.indexOf(a) + 1) % loop.length] === b;
        portals.push(forward ? [verts[b], verts[a]] : [verts[a], verts[b]]);
      }
      const corners = funnel(first, last, portals);
      const out = [first];
      let s = 0;
      for (const [l, r] of portals) {
        for (; s < corners.length - 1; s++) {
          const hit = meet(corners[s], corners[s + 1], l, r);
          if (hit) { out.push(hit); break; }
        }
        if (s === corners.length - 1) s = corners.length - 2;
      }
      out.push(last);
      return out;
    }
  }

  return { locate, solve, nodes, edgeCount };
}

// Simple stupid funnel: the shortest line through a row of [left, right] portals.
function funnel(start, goal, portals) {
  const gates = [...portals, [goal, goal]];
  const out = [start];
  let apex = start, left = start, right = start, li = -1, ri = -1;
  for (let i = 0; i < gates.length; i++) {
    const [l, r] = gates[i];
    if (cross(apex, right, r) >= 0) {
      if (same(apex, right) || cross(apex, left, r) < 0) { right = r; ri = i; }
      else { out.push(left); apex = left; i = li; right = apex; ri = i; continue; }
    }
    if (cross(apex, left, l) <= 0) {
      if (same(apex, left) || cross(apex, right, l) > 0) { left = l; li = i; }
      else { out.push(right); apex = right; i = ri; left = apex; li = i; continue; }
    }
  }
  out.push(goal);
  return out;
}

const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6;

function meet(p, q, l, r) {
  const dx = q[0] - p[0], dy = q[1] - p[1], ex = r[0] - l[0], ey = r[1] - l[1];
  const det = dx * ey - dy * ex;
  if (Math.abs(det) < 1e-9) return null;
  const t = ((l[0] - p[0]) * ey - (l[1] - p[1]) * ex) / det;
  const u = ((l[0] - p[0]) * dy - (l[1] - p[1]) * dx) / det;
  if (t < -1e-6 || t > 1 + 1e-6 || u < -1e-6 || u > 1 + 1e-6) return null;
  return [l[0] + ex * u, l[1] + ey * u, l[2] + (r[2] - l[2]) * u];
}
