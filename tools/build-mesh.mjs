// Builds the demo terrain: writes assets/terrain.js and the static SVG inside index.html.
// Run: node tools/build-mesh.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { FLOOR, STEEP, SLIDE, WATER, BLOCKED, createNavmesh } from '../assets/navmesh.js';
import { project, routeMarkup } from '../assets/draw.js';

const root = new URL('../', import.meta.url);
let seed = 20;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const HILL = { x: 156, y: 66, h: 27 };
const LAKE = { x: 74, y: 104, rx: 25, ry: 15 };
const rimAt = (t) => 36 + 5 * Math.sin(2 * t + 0.6) + 3 * Math.sin(3 * t - 1);
// Width of the hillside per direction (screen-front is +90°): decides the slope band.
const SIDES = [[-180, 74], [-150, 74], [-126, 25.5], [-78, 25.5], [-64, 16], [-6, 16], [8, 7], [112, 7], [120, 16], [136, 16], [143, 25.5], [166, 25.5], [178, 74], [180, 74]];
function sideAt(t) {
  const deg = (t * 180) / Math.PI;
  for (let i = 1; i < SIDES.length; i++) {
    if (deg <= SIDES[i][0]) return mix(SIDES[i - 1][1], SIDES[i][1], (deg - SIDES[i - 1][0]) / (SIDES[i][0] - SIDES[i - 1][0]));
  }
  return 74;
}
const coastAt = (t) => 1 + 0.07 * Math.sin(3 * t + 1.2) + 0.05 * Math.sin(5 * t - 0.4) + 0.03 * Math.sin(8 * t);
const coastPoint = (t, k = 1) => [124 + 124 * k * coastAt(t) * Math.cos(t), 78 + 72 * k * coastAt(t) * Math.sin(t)];
const inLand = (x, y) => {
  const t = Math.atan2((y - 78) / 72, (x - 124) / 124);
  return Math.hypot((y - 78) / 72, (x - 124) / 124) <= coastAt(t) + 1e-3;
};
function height(x, y) {
  const t = Math.atan2(y - HILL.y, x - HILL.x), d = Math.hypot(x - HILL.x, y - HILL.y);
  const hill = HILL.h * clamp(1 - (d - rimAt(t)) / sideAt(t));
  const lake = clamp(1.25 - Math.hypot((x - LAKE.x) / LAKE.rx, (y - LAKE.y) / LAKE.ry)) * 9;
  const roll = 1.5 * Math.sin(x / 19 + 1) * Math.cos(y / 15) + 0.8 * Math.sin((x + y) / 11);
  const coast = clamp((1 - Math.hypot((y - 78) / 72, (x - 124) / 124) / coastAt(Math.atan2((y - 78) / 72, (x - 124) / 124))) * 6);
  return (5 + roll) * coast + hill - lake * (hill > 1 ? 0 : 1);
}

// Points: coast, rim and foot of the hill, lake shore, then blue noise.
const pts = [];
const far = (x, y, r) => pts.every((p) => Math.hypot(p[0] - x, p[1] - y) >= r);
const add = (x, y, r) => { if (inLand(x, y) && far(x, y, r)) pts.push([x, y]); };
for (let i = 0; i < 62; i++) pts.push(coastPoint((i / 62) * 2 * Math.PI - Math.PI));
for (const k of [0, 1]) for (let i = 0; i < 44; i++) {
  const t = (i / 44) * 2 * Math.PI - Math.PI, w = sideAt(t);
  if (k && w > 40) continue;
  const r = rimAt(t) + k * w;
  add(HILL.x + r * Math.cos(t), HILL.y + r * Math.sin(t), 3.4);
}
for (let i = 0; i < 20; i++) add(LAKE.x + LAKE.rx * Math.cos((i / 20) * 2 * Math.PI), LAKE.y + LAKE.ry * Math.sin((i / 20) * 2 * Math.PI), 5);
for (let i = 0; i < 9000; i++) add(rnd() * 262 - 8, rnd() * 164 - 6, 10.5);

const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function delaunay(p) {
  const n = p.length, all = [...p, [-2000, -2000], [2400, -2000], [120, 3000]];
  let tris = [[n, n + 1, n + 2]];
  for (let i = 0; i < n; i++) {
    const rim = new Map();
    tris = tris.filter((t) => {
      const [a, b, c] = t.map((k) => all[k]);
      const m = [a, b, c].map((q) => [q[0] - p[i][0], q[1] - p[i][1]]);
      const s = m.map((q) => q[0] ** 2 + q[1] ** 2);
      const det = m[0][0] * (m[1][1] * s[2] - s[1] * m[2][1]) - m[0][1] * (m[1][0] * s[2] - s[1] * m[2][0]) + s[0] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
      if (det <= 0) return true;
      for (let e = 0; e < 3; e++) {
        const u = t[e], v = t[(e + 1) % 3];
        if (!rim.delete(`${v}_${u}`)) rim.set(`${u}_${v}`, [u, v]);
      }
      return false;
    });
    for (const [u, v] of rim.values()) tris.push([u, v, i]);
  }
  return tris.filter((t) => t.every((k) => k < n));
}

const round = (v) => Math.round(v * 10) / 10;
const verts = pts.map(([x, y]) => [round(x), round(y), round(height(x, y))]);
const normal = (loop) => {
  const [a, b, c] = loop.map((k) => verts[k]);
  const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const len = Math.hypot(...n);
  return n.map((v) => v / len);
};
const inLake = (x, y) => Math.hypot((x - LAKE.x) / LAKE.rx, (y - LAKE.y) / LAKE.ry) < 0.97;
let faces = delaunay(verts).filter((t) => {
  const c = t.reduce((s, k) => [s[0] + verts[k][0] / 3, s[1] + verts[k][1] / 3], [0, 0]);
  return inLand(...c) && Math.abs(cross(...t.map((k) => verts[k]))) > 1.5;
}).map((loop) => {
  const n = normal(loop), deg = (Math.acos(n[2]) * 180) / Math.PI;
  const c = loop.reduce((s, k) => [s[0] + verts[k][0] / 3, s[1] + verts[k][1] / 3], [0, 0]);
  const kind = inLake(...c) ? WATER : deg > 70 ? BLOCKED : deg > 50 ? SLIDE : deg > 45 ? STEEP : FLOOR;
  return { loop, n, kind };
});

// Merge neighbours of one kind into convex polygons, the way Detour does.
for (let merged = true; merged;) {
  merged = false;
  const owner = new Map();
  faces.forEach((f, i) => f.loop.forEach((a, k) => owner.set(`${a}_${f.loop[(k + 1) % f.loop.length]}`, i)));
  const used = new Set(), next = [];
  for (let i = 0; i < faces.length; i++) {
    if (used.has(i)) continue;
    const f = faces[i];
    for (let k = 0; k < f.loop.length && !used.has(i); k++) {
      const a = f.loop[k], b = f.loop[(k + 1) % f.loop.length], j = owner.get(`${b}_${a}`);
      if (j === undefined || j === i || used.has(j) || faces[j].kind !== f.kind || f.loop.length + faces[j].loop.length > 8) continue;
      const g = faces[j];
      if (f.kind !== WATER && f.n[0] * g.n[0] + f.n[1] * g.n[1] + f.n[2] * g.n[2] < 0.988) continue;
      const m = g.loop.indexOf(a);
      const loop = [...f.loop.slice(k + 1), ...f.loop.slice(0, k + 1)];
      for (let s = 1; s < g.loop.length - 1; s++) loop.push(g.loop[(m + s) % g.loop.length]);
      const convex = loop.every((v, s) => cross(verts[v], verts[loop[(s + 1) % loop.length]], verts[loop[(s + 2) % loop.length]]) > 0.4);
      if (!convex || new Set(loop).size !== loop.length) continue;
      used.add(i).add(j);
      next.push({ loop, kind: f.kind, n: f.n.map((v, c) => (v + g.n[c]) / 2) });
      merged = true;
    }
    if (!used.has(i)) { used.add(i); next.push(f); }
  }
  faces = next;
}

// One-way drops: from the plateau rim straight out to the first floor below the cliff.
const polys = faces.map((f) => f.loop), kinds = faces.map((f) => f.kind);
const bare = createNavmesh({ verts, polys, kinds, drops: [] });
const drops = [];
for (const { a, b, at, polys: owners } of bare.nodes) {
  if (owners.length !== 1 || kinds[owners[0]] !== FLOOR || at[2] < HILL.h) continue;
  const t = Math.atan2(at[1] - HILL.y, at[0] - HILL.x);
  for (let d = 6; d < 16; d += 1) {
    const spot = bare.locate(at[0] + d * Math.cos(t), at[1] + d * Math.sin(t));
    if (spot && spot.kind === FLOOR && at[2] - spot.at[2] > 14) { drops.push({ a, b, poly: spot.poly, to: spot.at.map(round) }); break; }
  }
}

const start = [172, 60], goals = [[170, 124], [118, 128], [36, 74], [226, 84]];

// Static SVG, painted back to front.
const RAMP = { [FLOOR]: ['#6a5d5f', '#f1e7e4'], [STEEP]: ['#9a6238', '#e2a273'], [SLIDE]: ['#43090f', '#8e1722'], [WATER]: ['#392869', '#6a50ab'], [BLOCKED]: ['#040203', '#0e080a'] };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const tone = (kind, t) => { const [a, b] = RAMP[kind].map(hex); return `#${a.map((v, i) => Math.round(mix(v, b[i], t)).toString(16).padStart(2, '0')).join('')}`; };
const SUN = [-0.55, -0.42, 0.72];
const depth = (loop) => loop.reduce((s, k) => s + project(verts[k], true) / loop.length, 0);
const order = faces.map((f, i) => i).sort((i, j) => depth(polys[i]) - depth(polys[j]));
const terrain = { verts, polys, kinds, drops, start, goals, order };
writeFileSync(new URL('assets/terrain.js', root), `// Generated by tools/build-mesh.mjs. Synthetic terrain, not game data.\nexport default ${JSON.stringify(terrain)};\n`);
const shape = order.map((i) => {
  const light = clamp((faces[i].n[0] * SUN[0] + faces[i].n[1] * SUN[1] + faces[i].n[2] * SUN[2] - 0.1) / 0.88);
  const low = kinds[i] === WATER ? 0.5 : light;
  return `<path fill="${tone(kinds[i], low)}" d="M${polys[i].map((k) => project(verts[k]).map(Math.round).join(' ')).join('L')}Z"/>`;
}).join('');
// Ink: hatching on the darker faces, in three densities. Faces that something else covers stay clean.
const screens = polys.map((loop) => loop.map((k) => project(verts[k])));
const inside = (ring, x, y) => ring.reduce((odd, [ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length]; return (ay > y) !== (by > y) && x < ax + ((y - ay) * (bx - ax)) / (by - ay) ? !odd : odd; }, false);
const topAt = (x, y) => { for (let n = order.length - 1; n >= 0; n--) if (inside(screens[order[n]], x, y)) return order[n]; return -1; };
const hatch = [[], [], []];
faces.forEach(({ n }, i) => {
  if (kinds[i] === BLOCKED || kinds[i] === WATER) return;
  const light = clamp((n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2] - 0.1) / 0.88);
  const level = light > 0.74 ? -1 : light > 0.6 ? 0 : light > 0.44 ? 1 : 2;
  const ring = screens[i], c = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]);
  if (level < 0 || ring.some((p) => topAt(p[0] * 0.8 + c[0] * 0.2, p[1] * 0.8 + c[1] * 0.2) !== i)) return;
  hatch[level].push(`M${ring.map((p) => p.map(Math.round).join(' ')).join('L')}Z`);
});
const ink = hatch.map((paths, k) => `<path fill="url(#ink-${k + 1})" d="${paths.join('')}"/>`).join('');

// Echo: the outline of the whole terrain, traced on a grid and simplified.
const STEP = 2, filled = (gx, gy) => topAt(gx * STEP + 0.5, gy * STEP + 0.5) >= 0;
const outline = [];
{
  let gx = 0, gy = 170;
  while (!filled(gx, gy)) gx++;
  const first = [gx, gy];
  let dir = 0;
  const moves = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  // Walk along the cell corners with the terrain on the right hand side.
  const cell = (x, y, d) => [[x, y - 1], [x, y], [x - 1, y], [x - 1, y - 1]][d];
  do {
    outline.push([gx * STEP, gy * STEP]);
    for (const turn of [1, 0, 3, 2]) {
      const d = (dir + turn) % 4, right = cell(gx, gy, d), left = cell(gx, gy, (d + 3) % 4);
      if (filled(...right) && !filled(...left)) { dir = d; break; }
    }
    gx += moves[dir][0]; gy += moves[dir][1];
  } while (gx !== first[0] || gy !== first[1]);
}
const simplify = (line, eps) => {
  if (line.length < 3) return line;
  const [ax, ay] = line[0], [bx, by] = line[line.length - 1], len = Math.hypot(bx - ax, by - ay);
  let far = 0, at = 0;
  line.forEach(([x, y], i) => { const d = len ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / len : Math.hypot(x - ax, y - ay); if (d > far) { far = d; at = i; } });
  return far <= eps ? [line[0], line[line.length - 1]] : [...simplify(line.slice(0, at + 1), eps).slice(0, -1), ...simplify(line.slice(at), eps)];
};
const half = outline.length >> 1;
const ring = [...simplify(outline.slice(0, half + 1), 2.8), ...simplify(outline.slice(half), 2.8).slice(1)];
const echo = `<path id="edge" d="M${ring.map((p) => p.join(' ')).join('L')}Z"/>${[[-9, -6], [-21, -13], [-37, -21]].map(([x, y]) => `<use href="#edge" x="${x}" y="${y}"/>`).join('')}`;

const mesh = createNavmesh(terrain);
const route = mesh.solve(mesh.locate(...start), mesh.locate(...goals[0]));
const back = mesh.solve(mesh.locate(...goals[0]), mesh.locate(...start));
const say = (r) => (r ? `${Math.round(r.yards)} yd, ${Math.round(r.seconds)} s, ${r.drops} drop(s)` : 'none');
const count = (k) => kinds.filter((v) => v === k).length;
console.log({ verts: verts.length, polys: polys.length, floor: count(FLOOR), steep: count(STEEP), slide: count(SLIDE), water: count(WATER), blocked: count(BLOCKED), drops: drops.length, out: say(route), back: say(back) });
goals.forEach((g) => console.log(g, mesh.locate(...g)?.kind, 'out', say(mesh.solve(mesh.locate(...start), mesh.locate(...g))), '| back', say(mesh.solve(mesh.locate(...g), mesh.locate(...start)))));

const page = new URL('index.html', root);
if (existsSync(page)) {
  const html = readFileSync(page, 'utf8');
  const put = (text, name, body) => text.replace(new RegExp(`(<!--${name}-->)[\\s\\S]*?(<!--/${name}-->)`), `$1${body}$2`);
  writeFileSync(page, [['mesh', shape], ['ink', ink], ['echo', echo], ['route', routeMarkup(route)]].reduce((text, [name, body]) => put(text, name, body), html));
}
