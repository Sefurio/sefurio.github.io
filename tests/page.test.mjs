import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const css = readFileSync(new URL('assets/style.css', root), 'utf8');

test('every local file the page needs exists', () => {
  const files = [...html.matchAll(/(?:href|src)="(assets\/[^"]+)"/g)].map((m) => m[1]);
  files.push(...[...css.matchAll(/url\("([^"]+)"\)/g)].map((m) => `assets/${m[1]}`), 'assets/og.jpg', 'assets/og-de.jpg');
  for (const file of files) assert.ok(existsSync(new URL(file, root)), file);
});

test('every in-page link has a target, and ids are unique', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), id);
});

test('nothing is loaded from another host', () => {
  assert.doesNotMatch(html, /<(?:script|img|iframe)[^>]+src="https?:/);
  assert.doesNotMatch(css, /url\(["']?https?:/);
  for (const [tag] of html.matchAll(/<link[^>]+>/g)) if (!/rel="(canonical|alternate)"/.test(tag)) assert.doesNotMatch(tag, /https?:/);
});

const favicon = readFileSync(new URL('assets/favicon.svg', root), 'utf8');

test('no colour on the page is green', () => {
  const colours = new Set([html.replace(/href="[^"]*"|>[^<]*</g, ''), css, favicon].flatMap((text) => [...text.matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0])));
  assert.ok(colours.size > 20);
  for (const colour of colours) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
    assert.ok(g <= Math.max(r, b) + 6, colour);
  }
});

test('browser bar and favicon use the page ground', () => {
  const ground = css.match(/--ground: (#\w{6})/)[1];
  assert.ok(html.includes(`name="theme-color" content="${ground}"`));
  assert.ok(favicon.includes(`<rect width="32" height="32" rx="5" fill="${ground}"/>`));
});

test('the portrait carries no hidden metadata', () => {
  for (const file of ['assets/sefu.webp', 'assets/sefu-800.webp']) {
    const data = readFileSync(new URL(file, root));
    for (let at = 12; at < data.length; at += 8 + data.readUInt32LE(at + 4) + (data.readUInt32LE(at + 4) % 2)) {
      assert.ok(!['EXIF', 'XMP ', 'ICCP'].includes(data.toString('latin1', at, at + 4)), file);
    }
  }
});

test('the 404 page links only to files and pages that exist', () => {
  const lost = readFileSync(new URL('404.html', root), 'utf8');
  for (const [, path] of lost.matchAll(/href="\/([^"]*)"/g)) assert.ok(existsSync(new URL(path || 'index.html', root)), path);
});

test('the preview images carry nothing but their origin note', () => {
  for (const file of ['assets/og.jpg', 'assets/og-de.jpg']) {
    const data = readFileSync(new URL(file, root));
    for (let at = 2; data[at + 1] !== 0xda; at += 2 + data.readUInt16BE(at + 2)) {
      assert.ok(data[at + 1] < 0xe1 || data[at + 1] > 0xef, `${file} has an extra block`);
    }
  }
});

test('the preview images show the portrait', () => {
  for (const name of ['og.jpg', 'og-de.jpg']) assert.ok(readFileSync(new URL(`assets/${name}`, root)).length > 70_000, name);
});

test('the scroll scene and the still diagram say the same', () => {
  const plain = (text) => text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const drawing = plain(html.match(/<svg class="tall"[\s\S]*?<!--\/arch-->/)[0].replace(/<(title|desc)[\s\S]*?<\/\1>/g, ''));
  const stages = [...html.match(/<ol class="stages"[\s\S]*?<\/ol>/)[0].matchAll(/<h3>(.*?)<\/h3><div><p>(.*?)<\/p>.*?<p class="tag">(.*?)<\/p>/g)];
  assert.equal(stages.length, 5);
  for (const [, title, words, tag] of stages) assert.ok(drawing.includes(`${title} ${words} ${tag}`), title);
});

test('the page has its full height before the first paint', () => {
  const head = html.slice(0, html.indexOf('</head>'));
  assert.ok(head.includes("classList.add('routed'") && head.indexOf('id="layout"') < head.indexOf('rel="stylesheet"'));
  const read = (name) => readFileSync(new URL(`assets/${name}`, root), 'utf8');
  for (const name of ['signal.js', 'site.js', 'scene.js', 'trail.js']) assert.doesNotMatch(read(name), /^(?:try \{\s+)?await /m, name);
  const screens = [...read('scene.js').matchAll(/long: ([\d.]+)/g)].reduce((sum, m) => sum + Number(m[1]), 1);
  assert.equal(Number(css.match(/--screens: ([\d.]+)/)[1]).toFixed(3), screens.toFixed(3));
});

test('words and buttons of the scene are never taken from the keyboard or the screen reader', () => {
  for (const [rule] of css.matchAll(/^[^{\n]*(?:\.play|\.stages)[^{\n]*\{[^}]*\}/gm)) if (!rule.includes('[hidden]')) assert.doesNotMatch(rule, /visibility: hidden|display: none/, rule);
});
