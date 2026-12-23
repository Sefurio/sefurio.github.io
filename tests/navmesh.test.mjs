// Run: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createNavmesh, stepSeconds, dropSeconds, hpLost, FLOOR, STEEP, SLIDE, WATER, BLOCKED } from '../assets/navmesh.js';
import { project, pick, routeMarkup } from '../assets/draw.js';
import terrain from '../assets/terrain.js';

const mesh = createNavmesh(terrain);
// Routes hug corners, so a point on a shared edge counts as on the mesh.
const onMesh = ([x, y]) => terrain.polys.some((loop, p) => terrain.kinds[p] !== BLOCKED && loop.every((v, i) => {
  const a = terrain.verts[v], b = terrain.verts[loop[(i + 1) % loop.length]];
  return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) >= -1e-6 * Math.hypot(b[0] - a[0], b[1] - a[1]);
}));
const home = mesh.locate(...terrain.start);
const below = mesh.locate(...terrain.goals[0]);

test('the way down uses a drop, the way back walks around', () => {
  const out = mesh.solve(home, below), back = mesh.solve(below, home);
  assert.equal(out.drops, 1);
  assert.equal(back.drops, 0);
  assert.ok(back.yards > out.yards * 2);
});

test('drops never lead upwards', () => {
  for (const goal of terrain.goals) for (const [a, b] of [[home, mesh.locate(...goal)], [mesh.locate(...goal), home]]) {
    for (const leg of mesh.solve(a, b).legs) if (leg.kind === 'drop') assert.ok(leg.points[1][2] < leg.points[0][2]);
  }
});

test('no route enters blocked ground', () => {
  for (const goal of terrain.goals) for (const p of mesh.solve(home, mesh.locate(...goal)).polys) assert.notEqual(terrain.kinds[p], BLOCKED);
});

test('blocked or missing goals have no route', () => {
  const p = terrain.kinds.indexOf(BLOCKED);
  const [x, y] = terrain.polys[p].reduce((s, v) => [s[0] + terrain.verts[v][0], s[1] + terrain.verts[v][1]], [0, 0]).map((v) => v / terrain.polys[p].length);
  assert.equal(mesh.solve(home, mesh.locate(x, y)), null);
  assert.equal(mesh.locate(-500, 0), null);
  assert.equal(mesh.solve(home, null), null);
});

test('routes stay on the mesh and never cut across a blocked cliff', () => {
  for (const poly of terrain.polys.keys()) {
    if (terrain.kinds[poly] === BLOCKED) continue;
    const loop = terrain.polys[poly].map((v) => terrain.verts[v]);
    const spot = mesh.locate(...[0, 1].map((i) => loop.reduce((s, v) => s + v[i] / loop.length, 0)));
    const route = mesh.solve(home, spot);
    if (!route) continue;
    assert.ok(Number.isFinite(route.yards));
    for (const leg of route.legs) if (leg.kind === 'walk') for (let i = 1; i < leg.points.length; i++) {
      const [a, b] = [leg.points[i - 1], leg.points[i]];
      for (const t of [0.1, 0.5, 0.9]) assert.ok(onMesh([0, 1].map((k) => a[k] * (1 - t) + b[k] * t)), `route to polygon ${poly} leaves the mesh`);
    }
  }
});

test('cost rules: positive and negative', () => {
  const low = [0, 0, 0], up = [10, 0, 11], flat = [10, 0, 0];
  assert.equal(stepSeconds(FLOOR, low, [7, 0, 0]), 1);
  assert.equal(stepSeconds(WATER, low, [7, 0, 0]), 2);
  assert.equal(stepSeconds(STEEP, low, up), 50 * stepSeconds(STEEP, up, low));
  assert.equal(stepSeconds(SLIDE, low, up), Infinity);
  assert.equal(stepSeconds(SLIDE, low, flat), Infinity);
  assert.ok(Number.isFinite(stepSeconds(SLIDE, up, low)));
  assert.equal(stepSeconds(BLOCKED, low, flat), Infinity);
  assert.equal(hpLost(13), 0);
  assert.ok(dropSeconds(40) > dropSeconds(20));
});

test('a click on any ground lands exactly under the pointer, in the clicked polygon', () => {
  for (const poly of terrain.polys.keys()) {
    const corners = terrain.polys[poly].map((v) => terrain.verts[v]);
    const screen = corners.map((v) => project(v));
    const points = [screen.reduce((s, q) => [s[0] + q[0] / screen.length, s[1] + q[1] / screen.length], [0, 0])];
    for (const q of screen) points.push([0, 1].map((k) => q[k] * 0.8 + points[0][k] * 0.2));
    for (const [x, y] of points) {
      const at = pick(corners, x, y), [sx, sy] = project(at);
      assert.ok(Math.hypot(sx - x, sy - y) < 1.5, `polygon ${poly} is off by ${Math.hypot(sx - x, sy - y).toFixed(1)}`);
      if (terrain.kinds[poly] === BLOCKED) continue;
      const route = mesh.solve(home, { poly, at, kind: terrain.kinds[poly] });
      if (route) assert.equal(route.polys.at(-1), poly);
    }
  }
});

test('the page ships the same route the solver finds', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.equal(html.match(/<!--route-->([\s\S]*?)<!--\/route-->/)[1], routeMarkup(mesh.solve(home, below)));
});

test('the search covers the whole route and nothing it could not walk', () => {
  for (const [a, b] of [[home, below], [below, home]]) {
    const { searched, polys, seconds } = mesh.solve(a, b);
    for (const p of polys) assert.ok(searched.has(p) || p === b.poly, `polygon ${p} is on the route but was never searched`);
    for (const [p, at] of searched) {
      assert.notEqual(terrain.kinds[p], BLOCKED);
      assert.ok(at <= seconds);
    }
  }
});
