import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
const css = readFileSync(new URL('assets/style.css', root), 'utf8');

test('every local file the page needs exists', () => {
  const files = [...html.matchAll(/(?:href|src)="(assets\/[^"]+)"/g)].map((m) => m[1]);
  files.push(...[...css.matchAll(/url\("([^"]+)"\)/g)].map((m) => `assets/${m[1]}`), 'assets/og.png');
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
  for (const [tag] of html.matchAll(/<link[^>]+>/g)) if (!tag.includes('canonical')) assert.doesNotMatch(tag, /https?:/);
});
