// The island as a real 3D scene on a canvas: the same mesh, seen from any side, in the ink of the portrait.
import terrain from './terrain.js';
import { FLOOR, STEEP, SLIDE, WATER, BLOCKED } from './navmesh.js';

const { verts, polys, kinds } = terrain;
const RAMP = { [FLOOR]: ['#6a5d5f', '#f1e7e4'], [STEEP]: ['#9a6238', '#e2a273'], [SLIDE]: ['#43090f', '#8e1722'], [WATER]: ['#392869', '#6a50ab'], [BLOCKED]: ['#040203', '#0e080a'] };
const GROUND = '#080406', RED = [255, 48, 56], PALE = '#e9dedb';
const SUN = [-0.55, -0.42, 0.72];
const CENTRE = [124, 78];
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const css = (c) => `rgb(${c.map(Math.round).join(' ')})`;
const across = (x) => (x + 10) / 274; // 0 on the west coast, 1 on the east coast

let seed = 7;
const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };

const faces = polys.map((loop, i) => {
  const p = loop.map((k) => verts[k]);
  const [a, b, c] = p, u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], len = Math.hypot(...n);
  const light = clamp((n.reduce((s, v, k) => s + (v / len) * SUN[k], 0) - 0.1) / 0.88);
  const [dark, bright] = RAMP[kinds[i]].map(hex), tone = dark.map((v, k) => mix(v, bright[k], kinds[i] === WATER ? 0.5 : light));
  const hatch = kinds[i] === BLOCKED || kinds[i] === WATER || light > 0.74 ? -1 : light > 0.6 ? 0 : light > 0.44 ? 1 : 2;
  return { i, p, tone, hatch, mid: [0, 1, 2].map((k) => p.reduce((s, v) => s + v[k] / p.length, 0)) };
});

// The scan: points spread evenly over every face.
const cloud = [];
for (const { p, i } of faces) for (let t = 1; t < p.length - 1; t++) {
  const [a, b, c] = [p[0], p[t], p[t + 1]], area = Math.hypot((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), (b[2] - a[2]) * 12) / 2;
  for (let n = Math.floor(area / 6.5 + random()); n > 0; n--) {
    let u = random(), v = random();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    cloud.push([...[0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * u + (c[k] - a[k]) * v), kinds[i]]);
  }
}

export function measure(route) {
  const points = [];
  let far = 0;
  for (const { kind, points: leg } of route.legs) leg.forEach((at, n) => {
    const from = points[points.length - 1]?.at;
    if (from) far += Math.hypot(...(kind === 'drop' ? [at[0] - from[0], at[1] - from[1]] : at.map((v, k) => v - from[k])));
    if (!from || n || kind === 'drop') points.push({ at, far, kind });
  });
  const top = Math.max(...route.searched.values());
  return { points, far, top, searched: route.searched };
}

export function createIsland(canvas, words) {
  const pen = canvas.getContext('2d');
  let wide = 0, high = 0, dpr = 1, view = null, tiles = [];

  function resize() {
    const box = canvas.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio, 2);
    wide = box.width; high = box.height;
    canvas.width = Math.round(wide * dpr); canvas.height = Math.round(high * dpr);
    tiles = [9, 6, 4].map((gap) => {
      const tile = document.createElement('canvas');
      tile.width = 8; tile.height = Math.round(gap * dpr * 1.1);
      const t = tile.getContext('2d');
      t.fillStyle = GROUND; t.fillRect(0, 0, 8, Math.max(1, 1.25 * dpr));
      const pattern = pen.createPattern(tile, 'repeat');
      pattern.setTransform(new DOMMatrix().rotate(52));
      return pattern;
    });
  }

  function camera({ yaw, tilt, zoom, x, y, focus }) {
    const turn = (yaw * Math.PI) / 180, cos = Math.cos(turn), sin = Math.sin(turn), lift = Math.sqrt(1 - tilt * tilt) * 1.28;
    const s = zoom * Math.min(wide * 0.0033, high * 0.0062), [fx, fy, fz] = focus ?? [...CENTRE, 6];
    return {
      s, sin, cos,
      at([px, py, pz]) { const a = px - fx, b = py - fy; return [x * wide + (a * cos - b * sin) * s, y * high + ((a * sin + b * cos) * tilt - (pz - fz) * lift) * s]; },
      depth([px, py]) { return px * sin + py * cos; },
    };
  }

  const trace = (points) => { pen.beginPath(); points.forEach(([x, y], n) => (n ? pen.lineTo(x, y) : pen.moveTo(x, y))); };
  const dot = ([x, y], r, fill, stroke, width) => { pen.beginPath(); pen.arc(x, y, r, 0, 7); if (fill) { pen.fillStyle = fill; pen.fill(); } if (stroke) { pen.strokeStyle = stroke; pen.lineWidth = width; pen.stroke(); } };

  // Construction lines around the island, like the ones behind the portrait.
  function sketch(alpha, yaw) {
    const [cx, cy] = view.at([...CENTRE, 0]), r0 = view.s * 150;
    pen.strokeStyle = css(RED); pen.lineWidth = 1.1;
    for (let k = 0; k < 5; k++) {
      const r = r0 * (1.02 + k * 0.2), from = (yaw / 57) * (k % 2 ? 0.7 : -0.5) + k * 1.9, span = [1.5, 0.8, 1.9, 0.6, 1.2][k];
      pen.globalAlpha = alpha * [0.34, 0.26, 0.2, 0.3, 0.16][k];
      pen.beginPath(); pen.ellipse(cx, cy, r, r * 0.66, 0, from, from + span); pen.stroke();
    }
    for (let k = 0; k < 44; k++) {
      const a = k * 0.5236 * 0.273 * 2.09 + yaw / 160, near = r0 * (1.04 + ((k * 37) % 11) / 16), len = r0 * (0.05 + ((k * 53) % 7) / 32);
      pen.globalAlpha = alpha * (0.12 + ((k * 29) % 5) / 14);
      trace([[cx + Math.cos(a) * near, cy + Math.sin(a) * near * 0.66], [cx + Math.cos(a) * (near + len), cy + Math.sin(a) * (near + len) * 0.66]]); pen.stroke();
    }
    pen.globalAlpha = 1;
  }

  function draw(state, trip) {
    view = camera(state);
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.clearRect(0, 0, wide, high);
    pen.lineJoin = pen.lineCap = 'round';
    const { mesh, clear, points, search, solid } = state;
    sketch(state.sketch, state.yaw);

    const shown = faces.map((f) => ({ f, ring: f.p.map(view.at), z: view.depth(f.mid), u: across(f.mid[0]) }))
      .filter(({ ring, u }) => (u < mesh * 1.12 || (clear < 1 && u > clear * 1.12)) && ring.reduce((s, [x, y], n) => { const [a, b] = ring[(n + 1) % ring.length]; return s + x * b - a * y; }, 0) > 0)
      .sort((a, b) => a.z - b.z);

    // Echo of the outline in the portrait's red and violet.
    if (shown.length && solid > 0.02) for (const [k, colour, alpha] of [[3, '#6a3a86', 0.75], [2, '#8a2450', 0.85], [1, '#c2202c', 1]]) {
      pen.save(); pen.translate([0, -7, -17, -30][k] * state.zoom, [0, -5, -11, -18][k] * state.zoom); pen.globalAlpha = alpha * solid;
      pen.beginPath(); for (const { ring } of shown) { ring.forEach(([x, y], n) => (n ? pen.lineTo(x, y) : pen.moveTo(x, y))); pen.closePath(); }
      pen.strokeStyle = colour; pen.lineWidth = 3; pen.stroke(); pen.globalAlpha = 1; pen.fillStyle = GROUND; pen.fill(); pen.restore();
    }

    pen.globalAlpha = solid;
    for (const { f, ring, u } of shown) {
      let tone = f.tone;
      // polygons glow where they are being built, and where the scan is about to take them
      let heat = u < mesh * 1.12 ? (mesh < 1 ? clamp(1 - (mesh * 1.12 - u) / 0.09) : 0) : clear > 0 ? clamp(1 - (u - clear * 1.12) / 0.07) : 0;
      if (search > 0 && trip.searched.has(f.i)) {
        const age = search * 1.25 - trip.searched.get(f.i) / trip.top;
        if (age > 0) heat = Math.max(heat, Math.exp(-age * 5.5) * clamp((1.25 - search) * 5));
      }
      if (heat > 0.02) tone = tone.map((v, k) => mix(v, RED[k], heat));
      trace(ring); pen.closePath();
      pen.fillStyle = css(tone); pen.fill();
      if (f.hatch >= 0 && heat < 0.6) { pen.fillStyle = tiles[f.hatch]; pen.fill(); }
      pen.strokeStyle = GROUND; pen.lineWidth = 1.4; pen.stroke();
    }
    pen.globalAlpha = 1;

    if (points > 0) {
      const edge = points * 1.12, size = clamp(view.s * 0.62, 1.2, 3);
      for (const p of cloud) {
        const u = across(p[0]);
        if (u > edge || u < mesh * 1.12) continue;
        const [x, y] = view.at(p), front = clamp(1 - (edge - u) / 0.07) * (points < 1 ? 1 : 0);
        pen.globalAlpha = 0.35 + 0.65 * clamp(p[2] / 30) + front * 0.5;
        pen.fillStyle = front > 0.1 ? css(RED) : p[3] === WATER ? '#8a6fd0' : p[3] === SLIDE || p[3] === BLOCKED ? '#ff5a60' : PALE;
        pen.fillRect(x, y, size + front * 2, size + front * 2);
        if (front > 0.5) { const [x0, y0] = view.at([p[0], p[1], p[2] + 26 * front]); pen.globalAlpha = 0.35; pen.strokeStyle = css(RED); pen.lineWidth = 1; trace([[x, y], [x0, y0]]); pen.stroke(); }
      }
      pen.globalAlpha = 1;
    }

    const pin = view.at(trip.points[0].at);
    if (state.enter > 0) { pen.strokeStyle = css(RED); pen.lineWidth = 3; trace([[pin[0], -4], [pin[0], mix(-4, pin[1], state.enter)]]); pen.stroke(); }
    route(state, trip, pin);
  }

  function route({ line, arrow, unroll, exit, zoom }, trip, pin) {
    // Unrolled, the route becomes its own height profile: distance to the right, height upwards.
    const left = wide * (wide > 900 ? 0.42 : 0.15), right = wide * (wide > 900 ? 0.94 : 0.9), base = high * (wide > 900 ? 0.68 : 0.62), up = Math.min(high * 0.011, wide * 0.0085);
    const place = ({ at, far }) => { const a = view.at(at); return unroll ? [mix(a[0], mix(left, right, far / trip.far), unroll), mix(a[1], base - at[2] * up, unroll)] : a; };
    if (unroll > 0) {
      const x = left - wide * 0.035, y = base - 34 * up - 84, w = right - left + wide * 0.07, h = base + 66 - y;
      pen.globalAlpha = unroll; pen.beginPath(); pen.roundRect(x, y, w, h, 8); pen.fillStyle = 'rgb(22 14 17 / .88)'; pen.fill(); pen.strokeStyle = '#8f767e'; pen.lineWidth = 1.5; pen.stroke();
      trace([[x, y + 32], [x + w, y + 32]]); pen.stroke();
      for (let n = 0; n < 3; n++) dot([x + 20 + n * 16, y + 16], 4, null, '#8f767e', 1.5);
      pen.strokeStyle = '#8f767e'; pen.fillStyle = '#c8b8ba'; pen.lineWidth = 1; pen.font = '400 15px Overpass, sans-serif';
      pen.textAlign = 'left'; pen.fillText(words.title, x + 72, y + 21); pen.fillText(words.height, left, y + 56);
      pen.textAlign = 'right'; pen.fillText(words.distance, right, base + 40);
      pen.globalAlpha = unroll * 0.28; for (let z = 10; z <= 30; z += 10) { trace([[left, base - z * up], [right, base - z * up]]); pen.stroke(); }
      for (let yd = 0; yd <= trip.far; yd += 25) { const x = mix(left, right, yd / trip.far); pen.globalAlpha = unroll * 0.5; trace([[x, base + 10], [x, base + 18]]); pen.stroke(); if (yd % 50 === 0) { pen.globalAlpha = unroll; pen.textAlign = yd ? 'center' : 'left'; pen.fillText(`${yd} yd`, x, base + 40); } }
      pen.globalAlpha = unroll * 0.5; trace([[left, base + 10], [right, base + 10]]); pen.stroke(); pen.globalAlpha = 1;
    }
    const w = clamp(4.2 * Math.sqrt(zoom), 3.5, 8);
    if (line > 0) {
      const reach = line * trip.far, legs = [];
      for (let n = 1; n < trip.points.length; n++) {
        const a = trip.points[n - 1], b = trip.points[n];
        if (a.far >= reach) break;
        const t = b.far > a.far ? clamp((reach - a.far) / (b.far - a.far)) : 1, p = place(a), q = place(b), end = p.map((v, k) => mix(v, q[k], t));
        const drop = b.kind === 'drop' && b.at[2] < a.at[2] - 8, last = legs[legs.length - 1];
        if (last && last.drop === drop) last.path.push(end); else legs.push({ drop, path: [p, end] });
      }
      for (const { path, drop } of legs) if (!drop) { trace(path); pen.strokeStyle = GROUND; pen.lineWidth = w * 2.3; pen.stroke(); }
      for (const { path, drop } of legs) { trace(path); pen.strokeStyle = css(RED); pen.lineWidth = w; pen.setLineDash(drop ? [0.1, w * 2.1] : []); pen.stroke(); pen.setLineDash([]); }
      const first = place(trip.points[0]), end = legs.at(-1).path.at(-1);
      dot(first, w * 1.7, GROUND, css(RED), w);
      if (line < 1 || arrow <= 0) dot(end, w * (line < 1 ? 1.2 : 1.9), css(RED), GROUND, line < 1 ? 0 : 3);
      if (exit > 0) { pen.strokeStyle = css(RED); pen.lineWidth = 3; trace([[end[0], end[1] + w * 2], [end[0], mix(end[1], high + 4, exit)]]); pen.stroke(); }
    } else if (pin) dot(pin, w * 1.7, GROUND, css(RED), w);

    if (arrow > 0) { // the waypoint arrow lies flat on the ground and turns with the terrain
      const here = along(trip, arrow), ahead = along(trip, Math.min(1, arrow + 0.03)), back = along(trip, Math.max(0, arrow - 0.03));
      const dir = Math.atan2(ahead[1] - back[1], ahead[0] - back[0]), c = Math.cos(dir), s = Math.sin(dir), size = 5.2;
      const shape = [[1.5, 0], [-1.1, 1.05], [-0.55, 0], [-1.1, -1.05]].map(([u, v]) => view.at([here[0] + (u * c - v * s) * size, here[1] + (u * s + v * c) * size, here[2] + 5]));
      const foot = view.at(here), tip = view.at([here[0], here[1], here[2] + 5]);
      pen.strokeStyle = css(RED); pen.lineWidth = 1.5; trace([foot, tip]); pen.stroke();
      trace(shape); pen.closePath(); pen.fillStyle = css(RED); pen.strokeStyle = GROUND; pen.lineWidth = 5; pen.stroke(); pen.fill();
      const goal = view.at(trip.points.at(-1).at); dot(goal, w * 1.9, css(RED), GROUND, 3);
      pen.font = `700 ${wide > 900 ? 34 : 24}px Overpass, sans-serif`; pen.textAlign = 'left'; pen.lineWidth = 8; pen.strokeStyle = GROUND; pen.fillStyle = '#f8f2f1';
      const label = `${Math.round(trip.far * (1 - arrow))} yd`, lx = Math.max(...shape.map(([x]) => x)) + 14, ly = tip[1] + 10;
      pen.strokeText(label, lx, ly); pen.fillText(label, lx, ly);
    }
  }

  function along(trip, t) {
    const goal = t * trip.far, n = Math.max(1, trip.points.findIndex((p) => p.far >= goal)), a = trip.points[n - 1], b = trip.points[n];
    const k = b.far > a.far ? (goal - a.far) / (b.far - a.far) : 0;
    return a.at.map((v, i) => mix(v, b.at[i], k));
  }

  // Which polygon lies under a point on the canvas, and where in the world that point is.
  function hit(x, y) {
    let best = null;
    for (const f of faces) for (let t = 1; t < f.p.length - 1; t++) {
      const tri = [f.p[0], f.p[t], f.p[t + 1]], [a, b, c] = tri.map(view.at), area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      if (area <= 1e-6) continue;
      const v = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / area, w = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area, u = 1 - v - w;
      if (u < 0 || v < 0 || w < 0) continue;
      const z = view.depth(f.mid);
      if (!best || z > best.z) best = { z, poly: f.i, at: [0, 1, 2].map((k) => tri[0][k] * u + tri[1][k] * v + tri[2][k] * w) };
    }
    return best;
  }

  return { resize, draw, hit, along, place: (state, at) => camera(state).at(at) };
}
