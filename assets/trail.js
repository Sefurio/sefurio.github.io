// One red line from the name to the last button. It passes through every section and draws itself while you scroll.
import { startWith, onRoute } from './site.js';
import { createScene } from './scene.js';
import { tearNow } from './signal.js';

const motion = matchMedia('(prefers-reduced-motion: reduce)'), calm = motion.matches;
motion.addEventListener('change', () => location.reload()); // the two layouts differ from the ground up
const wide = matchMedia('(min-width: 62rem)');
const NS = 'http://www.w3.org/2000/svg';
const $ = (selector, root = document) => root.querySelector(selector);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const REACH = 0.7; // the line runs ahead to this height of the window
const START = 44; // this much of it shows before anybody scrolls, so the ring is never alone

const has = (name) => document.documentElement.classList.contains(name); // set in the head of the page
let scene = null;
if (has('scenic')) { startWith(2); scene = createScene(); }

const svg = document.createElementNS(NS, 'svg');
svg.id = 'trail';
svg.setAttribute('aria-hidden', 'true');
document.body.append(svg);

const head = make('circle', { class: 'tip', r: 6 });
let parts = [], marks = [], samples = [], total = 0, length = 0, seen = '';

function make(name, attributes) {
  const node = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  return node;
}

// Straight runs with cut corners, like the drawing behind the portrait.
function run(points, cut = 26) {
  let d = `M${points[0].join(' ')}`;
  for (let i = 1; i < points.length; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    if (!c) { d += `L${b.join(' ')}`; break; }
    const back = Math.hypot(a[0] - b[0], a[1] - b[1]), on = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(cut, back / 2, on / 2);
    if (!back || !on) continue;
    d += `L${b[0] + ((a[0] - b[0]) / back) * k} ${b[1] + ((a[1] - b[1]) / back) * k}L${b[0] + ((c[0] - b[0]) / on) * k} ${b[1] + ((c[1] - b[1]) / on) * k}`;
  }
  return d;
}

function build() {
  svg.replaceChildren();
  parts = []; marks = []; samples = []; total = 0;
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, right: r.right + scrollX, end: r.bottom + scrollY }; };
  svg.style.height = '0'; // or its old height would hold the page open
  const deep = document.documentElement.scrollHeight, across = document.documentElement.clientWidth;
  svg.setAttribute('viewBox', `0 0 ${across} ${deep}`);
  svg.style.height = `${deep}px`;
  const front = svg.appendChild(make('g', {}));

  const add = (d) => { const path = front.appendChild(make('path', { class: 'trail', d })), long = path.getTotalLength(); parts.push({ path, from: total, long, was: -1 }); total += long; };
  const ring = (x, y, r, cls) => marks.push({ node: front.appendChild(make('circle', { class: cls, cx: x, cy: y, r })), at: total });
  const wrap = box($('#contributions')), big = wide.matches, gutter = big ? wrap.x - Math.min(38, wrap.x / 2) : wrap.x * 0.38;
  const who = box($('.who')), stage = $('.scene').getBoundingClientRect().top + scrollY;

  // From the name to the first project.
  let at = [big ? wrap.x + 9 : gutter, big ? who.end + 30 : who.y + 12];
  ring(...at, big ? 8 : 5.5, 'stop open');
  if (scene) {
    const door = scene.doors(), low = big ? (who.end + door.y) / 2 + 30 : door.y - 44;
    if (big) add(run([at, [at[0], low], [door.x, low], [door.x, door.y]], 60));
    else add(run([at, [gutter, low], [door.x, low], [door.x, door.y]], 16));
    at = big ? [door.outX, door.outY] : null;
  } else { add(run([at, [at[0], stage - 70], [gutter, stage - 70], [gutter, stage]], 16)); at = [gutter, stage]; }

  // Past the fixes in the margin, with a stop at each of them, and on to the button.
  const stops = [...document.querySelectorAll('.project:not(.first) h2, #h-contrib, .fix h3')].map((h) => { const b = box(h); return b.y + Math.min(b.h, parseFloat(getComputedStyle(h).lineHeight)) * 0.46; });
  const button = box($('footer .button')), mid = button.y + button.h / 2;
  if (!at) { at = [gutter, stops[0]]; ring(...at, 5.5, 'stop open'); stops.shift(); }
  let first = scene && big ? [at, [at[0], at[1] + 40], [gutter, at[1] + 40]] : [at];
  for (const y of stops) { add(run([...first, [gutter, y]])); ring(gutter, y, big ? 9 : 6, 'stop done'); first = [[gutter, y]]; }
  add(run([...first, [gutter, mid], [button.x + 2, mid]], 20));

  front.append(...front.querySelectorAll('.open'), head); // the open rings lie on the line, not under it
  let far = 0, deepest = 0;
  for (const { path, long, from } of parts) for (let n = 0; n <= Math.ceil(long / 14); n++) {
    const on = Math.min(long, n * 14), y = path.getPointAtLength(on).y;
    deepest = Math.max(deepest, y); far = from + on;
    samples.push([deepest, far]);
  }
  length = Math.min(length, total);
}

function wanted(y) {
  let a = 0, b = samples.length - 1;
  if (!samples.length || y < samples[0][0]) return 0;
  while (a < b) { const m = (a + b + 1) >> 1; if (samples[m][0] <= y) a = m; else b = m - 1; }
  return samples[a][1];
}

function stroke(item, along) {
  const done = clamp(along, 0, item.long);
  if (done === item.was) return;
  item.was = done;
  item.path.style.visibility = done > 0 ? '' : 'hidden';
  item.path.style.strokeDasharray = `${done} ${item.long + 10}`;
}

function paintTrail() {
  for (const part of parts) stroke(part, length - part.from);
  for (const { node, at } of marks) node.classList.toggle('on', length >= at - 1);
  const part = parts.findLast((p) => length > p.from);
  if (!part || length >= total - 1) { head.style.visibility = 'hidden'; return; }
  const { x, y } = part.path.getPointAtLength(length - part.from);
  head.style.visibility = '';
  head.setAttribute('cx', x); head.setAttribute('cy', y);
}

// Problem first, then it tears once and holds as the fix. Both can be called back by hand.
const fixes = [...document.querySelectorAll(has('routed') ? '.fix' : '.none')].map((root) => {
  const fix = { root, shown: 'problem', hand: false, buttons: {} };
  for (const [key, cls] of [['problem', '.broken'], ['fix', '.mended']]) {
    const title = $(`${cls} h4`, root), button = document.createElement('button');
    button.type = 'button'; button.textContent = title.textContent;
    title.replaceChildren(button);
    $(`${cls} .say`, root).addEventListener('click', () => { fix.hand = true; turn(fix, key); });
    fix.buttons[key] = button;
  }
  return fix;
});
function turn(fix, key, quiet = false) {
  if (fix.shown === key && fix.root.dataset.shown) return;
  if (!quiet) tearNow([...fix.root.querySelectorAll('.pic')]);
  fix.shown = fix.root.dataset.shown = key;
  for (const [name, button] of Object.entries(fix.buttons)) button.setAttribute('aria-pressed', String(name === key));
}
for (const fix of fixes) turn(fix, calm ? 'fix' : 'problem', true);

let view = calm ? 1 : null, before = 0, drawnAt = '';
function frame(time) {
  requestAnimationFrame(frame);
  const past = Math.min(64, time - before), high = innerHeight, most = document.documentElement.scrollHeight - high;
  before = time;
  if (scene) {
    const box = scene.figure.getBoundingClientRect();
    if (box.top < high && box.bottom > 0) {
      const want = clamp(scene.progress(), 0, 99), playing = scene.replay(past);
      view = view === null ? want : Math.abs(want - view) < 0.0005 ? want : view + (want - view) * (1 - Math.exp(-past / 90));
      const reach = high * REACH - (box.bottom < high ? box.bottom - high : Math.max(0, box.top)), key = `${view.toFixed(4)} ${reach.toFixed(1)} ${seen}`;
      if (key !== drawnAt || playing) { scene.paint(view, reach); drawnAt = key; }
    }
  }
  if (!calm) {
    const closing = clamp((scrollY - most + high * 0.5) / (high * 0.5)), want = Math.max(START, wanted(scrollY + high * (REACH + (1 - REACH) * closing)));
    if (want !== length) { length = Math.abs(want - length) < 0.6 ? want : length + (want - length) * (1 - Math.exp(-past / 130)); paintTrail(); }
    for (const fix of fixes) {
      const box = fix.root.getBoundingClientRect();
      if (box.bottom < 0 || box.top > high) fix.hand = false;
      if (!fix.hand && box.top < high) turn(fix, box.top + Math.min(box.height, high) * 0.5 < high * 0.52 ? 'fix' : 'problem', box.bottom < 0);
    }
  }
}

function settle() {
  scene?.resize();
  build();
  if (calm) length = total;
  seen = `${performance.now()}`;
  paintTrail();
}
if (has('routed')) start();
function start() {
  settle();
  document.fonts.ready.then(settle);
  let across = innerWidth, deep = document.body.offsetHeight, waiting = 0;
  new ResizeObserver(() => {
    if (across === innerWidth && Math.abs(deep - document.body.offsetHeight) < 2) return;
    across = innerWidth; deep = document.body.offsetHeight;
    clearTimeout(waiting); waiting = setTimeout(settle, 60);
  }).observe(document.body);
  if (scene) onRoute(() => { seen = `${performance.now()}`; clearTimeout(waiting); waiting = setTimeout(settle, 0); });
  requestAnimationFrame(frame);
}
