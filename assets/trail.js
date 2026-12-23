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

const has = (name) => document.documentElement.classList.contains(name); // set in the head of the page
let scene = null;
if (has('scenic')) { startWith(2); scene = createScene(); }

const svg = document.createElementNS(NS, 'svg');
svg.id = 'trail';
svg.setAttribute('aria-hidden', 'true');
document.body.append(svg);

const head = make('circle', { class: 'tip', r: 6 });
let parts = [], marks = [], branches = [], samples = [], total = 0, length = 0, seen = '';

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
  parts = []; marks = []; branches = []; samples = []; total = 0;
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, right: r.right + scrollX, end: r.bottom + scrollY }; };
  svg.style.height = '0'; // or its old height would hold the page open
  const deep = document.documentElement.scrollHeight, across = document.documentElement.clientWidth;
  svg.setAttribute('viewBox', `0 0 ${across} ${deep}`);
  svg.style.height = `${deep}px`;
  const back = svg.appendChild(make('g', { class: 'plan' })), front = svg.appendChild(make('g', {}));

  const add = (d) => { const path = front.appendChild(make('path', { class: 'trail', d })), long = path.getTotalLength(); parts.push({ path, from: total, long, was: -1 }); total += long; };
  const mark = (node, at = total) => { front.append(node); marks.push({ node, at }); return node; };
  const ring = (x, y, r = 8, cls = 'stop') => mark(make('circle', { class: cls, cx: x, cy: y, r }));
  const arc = (x, y, r, from, to, alpha) => { const p = (a) => [x + r * Math.cos(a), y + r * Math.sin(a)]; back.append(make('path', { d: `M${p(from).join(' ')}A${r} ${r} 0 ${to - from > Math.PI ? 1 : 0} 1 ${p(to).join(' ')}`, opacity: alpha })); };
  const plan = (x, y, r, turn) => { // construction lines around a drawing
    for (const [k, from, span, alpha] of [[1.16, 0.2, 1.1, 0.5], [1.16, 2.9, 0.7, 0.35], [1.3, 3.6, 1.5, 0.35], [1.46, 5.6, 0.9, 0.28], [1.46, 1.5, 0.8, 0.22]]) arc(x, y, r * k, from + turn, from + turn + span, alpha);
    for (let i = 0; i < 26; i++) { const a = i * 2.399 + turn, near = r * (1.08 + ((i * 37) % 11) / 26), long = r * (0.06 + ((i * 53) % 7) / 40); back.append(make('path', { d: `M${x + near * Math.cos(a)} ${y + near * Math.sin(a)}L${x + (near + long) * Math.cos(a)} ${y + (near + long) * Math.sin(a)}`, opacity: 0.14 + ((i * 29) % 5) / 12 })); }
  };

  const wrap = box($('#contributions')), big = wide.matches, gutter = big ? wrap.x - Math.min(38, wrap.x / 2) : wrap.x / 2;
  const who = box($('.who')), steps = [...document.querySelectorAll('.way li')], spots = steps.map((li) => box($('.spot', li)));
  if (big) { const top = box($('#h-how')).y; spots[0].h = spots[0].end - top; spots[0].y = top; }

  // Step one: every repeat of the bug ends in the same point.
  let at = [big ? wrap.x + 9 : gutter, big ? who.end + 30 : who.y + 12];
  ring(...at, big ? 8 : 5.5, 'stop open');
  {
    const f = spots[0], r = Math.min(f.w * 0.34, f.h * 0.4), x = f.x + f.w * (big ? 0.56 : 0.5), y = f.y + f.h / 2 + r * 0.98;
    plan(x, y - r, r, 0.4);
    add(run([at, [at[0], y], [x, y]], big ? 60 : 16));
    for (const k of [1, 0.7, 0.4]) add(`M${x} ${y}A${r * k} ${r * k} 0 0 0 ${x} ${y - 2 * r * k}A${r * k} ${r * k} 0 0 0 ${x} ${y}`);
    ring(x, y, big ? 13 : 10, 'stop hit');
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0]]) mark(make('path', { class: 'note', d: `M${x + dx * 24} ${y + dy * 24}L${x + dx * 42} ${y + dy * 42}` }));
    at = [x, y];
    const side = x + r + (big ? 44 : 22), low = big ? (spots[0].end + spots[1].y) / 2 : f.end + 8;
    const to = big ? spots[1].x + spots[1].w / 2 : gutter;
    add(run([at, [side, y], [side, low], [to, low], [to, low + 40]]));
    at = [to, low + 40];
  }
  // Step two: one path has to get through, the other has to be stopped.
  {
    const f = spots[1], x = f.x + f.w / 2, d = Math.min(f.w * 0.24, f.h * 0.34), fork = f.y + f.h * 0.16, wall = f.y + f.h * 0.82;
    plan(x, f.y + f.h * 0.52, d * 1.5, 1.7);
    add(run([at, ...(big ? [] : [[gutter, f.y], [x, f.y]]), [x, fork]], big ? 26 : 16));
    ring(x, fork, 9);
    const from = total, stopped = front.appendChild(make('path', { class: 'trail', d: run([[x, fork], [x - d, fork + d], [x - d, wall - 16]], 0) }));
    branches.push({ path: stopped, from, long: stopped.getTotalLength(), was: -1 });
    marks.push({ node: front.appendChild(make('path', { class: 'wall', d: `M${x - d - 46} ${wall}H${x - d + 46}` })), at: from });
    marks.push({ node: front.appendChild(make('path', { class: 'wall', d: `M${x + d - 62} ${wall}H${x + d - 24}M${x + d + 24} ${wall}H${x + d + 62}` })), at: from });
    const low = big ? (f.end + spots[2].y) / 2 : f.end + 8, to = big ? spots[2].x + spots[2].w * 0.56 : gutter;
    add(run([[x, fork], [x + d, fork + d], [x + d, low], [to, low], [to, low + 40]]));
    at = [to, low + 40];
  }
  // Step three: a second pair of eyes looks at it from another side.
  const last = steps[2].getBoundingClientRect().bottom + scrollY;
  {
    const f = spots[2], x = f.x + f.w * (big ? 0.56 : 0.5), y = f.y + f.h / 2, r = Math.min(f.w * 0.32, f.h * 0.42);
    plan(x, y, r, 3.1);
    add(run([at, ...(big ? [] : [[gutter, f.y - 6], [x, f.y - 6]]), [x, y]], 16));
    const early = total - r;
    mark(make('circle', { class: 'lens', cx: x, cy: y, r }), early);
    mark(make('circle', { class: 'lens thin', cx: x, cy: y, r: r * 0.62 }), early);
    let ticks = '';
    for (let i = 0; i < 72; i++) { const a = (i * Math.PI) / 36, inner = r - (i % 6 ? 9 : 20); ticks += `M${x + inner * Math.cos(a)} ${y + inner * Math.sin(a)}L${x + (r - 3) * Math.cos(a)} ${y + (r - 3) * Math.sin(a)}`; }
    mark(make('path', { class: 'note', d: ticks }), early);
    mark(make('path', { class: 'note', d: `M${x - r - 26} ${y}H${x - 26}M${x + 26} ${y}H${x + r + 26}` }), early);
    ring(x, y, big ? 13 : 10, 'stop hit');
    if (scene) {
      const door = scene.doors(), low = big ? (last + door.y) / 2 : f.end + 8;
      if (big) add(run([[x, y], [x, low], [door.x, low], [door.x, door.y]]));
      else add(run([[x, y], [x, low], [gutter, low], [gutter, door.y - 44], [door.x, door.y - 44], [door.x, door.y]], 16));
      at = big ? [door.outX, door.outY] : null;
    } else { const low = big ? last + 60 : f.end + 8; add(run([[x, y], [x, low], [gutter, low], [gutter, low + 60]], big ? 26 : 16)); at = [gutter, low + 60]; }
  }

  // Past the fixes in the margin, with a stop at each of them, and on to the button.
  const stops = [...document.querySelectorAll('#h-contrib, .fix h3, #h-building')].map((h) => { const b = box(h); return b.y + Math.min(b.h, parseFloat(getComputedStyle(h).lineHeight)) * 0.46; });
  const button = box($('footer .button')), mid = button.y + button.h / 2;
  if (!at) { at = [gutter, stops[0]]; ring(...at, 5.5, 'stop open'); stops.shift(); }
  let first = scene && big ? [at, [at[0], at[1] + 40], [gutter, at[1] + 40]] : [at];
  for (const y of stops) { add(run([...first, [gutter, y]])); ring(gutter, y, big ? 9 : 6, 'stop done'); first = [[gutter, y]]; }
  add(run([...first, [gutter, mid], [button.x + 2, mid]], 20));

  front.append(head);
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
  for (const part of [...parts, ...branches]) stroke(part, length - part.from);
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
    const closing = clamp((scrollY - most + high * 0.5) / (high * 0.5)), want = wanted(scrollY + high * (REACH + (1 - REACH) * closing));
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
