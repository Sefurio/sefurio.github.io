import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { germanPage } from '../tools/build-german.mjs';

const root = new URL('../', import.meta.url);
const english = readFileSync(new URL('index.html', root), 'utf8');
const german = readFileSync(new URL('de/index.html', root), 'utf8');

// Names and code that read the same in both languages.
const SAME = new Set(['Sefu', 'Swiftpath', 'Rust', 'Lua', 'Tauri, Rust, Svelte', 'Problem', 'Fix', 'Plugin', 'acp://', 'Cloud', 'Cleanup', 'oh-my-hermes', 'Sefurio/swiftpath-opensource', 'Sefu (@Sefurio)']);

const words = (html) => {
  const body = html.replace(/<script[\s\S]*?<\/script>|<pre[\s\S]*?<\/pre>/g, '');
  return [...body.matchAll(/>([^<]*[a-zA-Z]{2}[^<]*)</g), ...body.matchAll(/(?:alt|aria-label|og:title" content|description" content)="([^"]+)"/g)].map((m) => m[1].trim());
};

test('the German page is up to date', () => assert.equal(german, germanPage(english)));

test('no text stays English by accident', () => {
  const before = new Set(words(english));
  for (const text of words(german)) assert.ok(!before.has(text) || SAME.has(text) || /^(#\d+|src\/\S+)$/.test(text), text);
});

test('both pages name each other and every German file path resolves', () => {
  for (const page of [english, german]) for (const lang of ['en', 'de', 'x-default']) assert.ok(page.includes(`rel="alternate" hreflang="${lang}"`));
  assert.ok(english.includes('href="de/" lang="de"') && german.includes('href="../?en" lang="en"'));
  const paths = [...german.matchAll(/(?:href|src)="(\.\.\/assets\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(paths.length > 4);
  for (const path of paths) assert.ok(existsSync(new URL(path, new URL('de/', root))), path);
});

test('both pages keep the same links and structure', () => {
  const links = (html) => [...html.matchAll(/href="(https:\/\/github[^"]+)"/g)].map((m) => m[1]);
  const tags = (html) => [...html.replace(/<script id="language">[\s\S]*?<\/script>/, '').matchAll(/<([a-z0-9]+)/g)].map((m) => m[1]).join(' ');
  assert.deepEqual(links(german), links(english));
  assert.equal(tags(german), tags(english));
});
