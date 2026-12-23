import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FRAMES, LENGTH, GAP, FRAGMENT, mayDrop, wait, tearAt } from '../assets/glitch.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const signal = readFileSync(new URL('../assets/signal.js', import.meta.url), 'utf8');

test('no second holds more than three flashes, even when someone keeps clicking', () => {
  const changes = [];
  let before = -1;
  let began = -Infinity;
  for (let ms = 0; ms < 6000; ms++) {
    if (ms % 10 === 0 && mayDrop(ms, began)) began = ms; // a click every 10 ms
    const { index } = tearAt(ms - began);
    if (index !== before) changes.push(ms);
    before = index;
  }
  assert.ok(changes.length > 10);
  for (const from of changes) {
    const inOneSecond = changes.filter((ms) => ms >= from && ms < from + 1000).length;
    assert.ok(inOneSecond / 2 <= 3, `${inOneSecond} changes from ${from} ms`);
  }
  assert.match(signal, /function dropout\(\) \{\s+const now = performance\.now\(\);\s+if \(!mayDrop\(now, began\)\) return;/);
});

test('a dropout ends, and the page is calm most of the time', () => {
  assert.equal(tearAt(LENGTH).tear, 0);
  assert.equal(tearAt(-1).index, 0);
  assert.equal(FRAMES.length, html.match(/<filter id="tear-\d"/g).length);
  assert.equal(wait(() => 0), GAP[0]);
  assert.ok(LENGTH / GAP[0] < 0.1);
});

test('only the Problem pictures drop out, never a Fix', () => {
  const blocks = [...html.matchAll(/<div class="(broken|mended)"><div class="say"><h4>(\w+)<\/h4>.*?<\/div><!--/g)];
  assert.equal(blocks.length, 6);
  for (const [, kind, title] of blocks) assert.equal(kind === 'broken', title === 'Problem', title);
  assert.ok(signal.includes("querySelectorAll('.broken .pic')"));
});

test('the ghosts are red and violet, not green', () => {
  const colours = [...FRAGMENT.matchAll(/(?:RED|VIOLET) = vec3\(([^)]+)\)/g)].map((m) => m[1].split(',').map(Number));
  for (const [, values] of html.matchAll(/<feColorMatrix[^>]* values="([^"]+)"/g)) { const v = values.trim().split(/\s+/).map(Number); colours.push([v[4], v[9], v[14]]); }
  assert.equal(colours.length, 8);
  for (const [r, g, b] of colours) assert.ok(g < r && g <= b, `${r} ${g} ${b}`);
});

test('the portrait is never blank: image until the first drawing, and a new size is filled at once', () => {
  assert.match(signal, /draw\([^;]+;\s+holder\.classList\.add\('live'\)/);
  assert.equal(signal.match(/'live'/g).length, 2);
  assert.match(signal, /canvas\.width = canvas\.height = size;[^}]+paint\(\.\.\.latest\)/);
});
