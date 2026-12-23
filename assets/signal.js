// The page behaves like a live signal: the portrait and the name drop out together now and then.
// Further down only the "Problem" pictures drop out. The "Fix" pictures never do.
import { FRAMES, LENGTH, VERTEX, FRAGMENT, mayDrop, wait, tearAt } from './glitch.js';

const hero = document.querySelector('.hero');
const holder = document.querySelector('.portrait');
const picture = holder.querySelector('img');
const name = document.getElementById('name');
const button = document.getElementById('motion');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const broken = [...document.querySelectorAll('.broken .pic')];
const inView = new Set();

let paused = false;
try { paused = localStorage.getItem('motion') === 'off'; } catch {}
let running = false, timer = 0, frame = 0;
let began = -Infinity, seed = 1;
const hand = { x: .5, y: .5, pull: 0 };
let draw = null;

const steps = (keyframes) => ({ frames: keyframes.map((k, i) => ({ ...k, offset: FRAMES.slice(0, i).reduce((sum, f) => sum + f.hold, 0) / LENGTH, easing: 'step-end' })), options: { duration: LENGTH } });
const play = (element, keyframes) => { const { frames, options } = steps(keyframes); element.animate(frames, options); };
const tear = (element) => play(element, [1, 2, 3].map((n) => ({ filter: `url(#tear-${n})` })));

// One tear on purpose, for pictures that change from Problem to Fix. Silent while the animation is paused.
export function tearNow(elements) {
  const now = performance.now();
  if (!running || !mayDrop(now, began)) return;
  began = now;
  elements.forEach(tear);
}

function dropout() {
  const now = performance.now();
  if (!mayDrop(now, began)) return;
  began = now;
  seed = Math.floor(Math.random() * 900) + 1;
  if (inView.has(hero)) {
    tear(name);
    play(holder.querySelector('svg'), [-14, 22, -5].map((x) => ({ transform: `translateX(${x}px)` })));
  }
  const visible = broken.filter((pic) => inView.has(pic));
  if (visible.length) tear(visible[Math.floor(Math.random() * visible.length)]);
}

function next(ms) {
  clearTimeout(timer);
  timer = setTimeout(() => { dropout(); next(wait()); }, ms);
}

let last = 0;
function tick(now) {
  frame = requestAnimationFrame(tick);
  if (now - last < 30) return; // 30 pictures a second are enough
  const past = Math.min(now - last, 100);
  last = now;
  hand.pull *= Math.exp(-past / 140);
  draw(now / 1000, tearAt(now - began), hand);
  holder.classList.add('live'); // only a drawn canvas may replace the image
}

// Start and stop everything in one place.
function update() {
  const live = !paused && !calm.matches && !document.hidden;
  if (live && !running) next(900);
  if (!live) clearTimeout(timer);
  running = live;
  cancelAnimationFrame(frame);
  if (!live || !draw) holder.classList.remove('live');
  if (live && draw && inView.has(hero)) frame = requestAnimationFrame(tick);
  button.hidden = calm.matches;
}

function canvasFor(image) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(gl.getAttribLocation(program, 'corner'));
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'corner'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  const at = Object.fromEntries(['time', 'tear', 'seed', 'hand'].map((key) => [key, gl.getUniformLocation(program, key)]));

  let latest = null;
  const paint = (time, { index, tear }, { x, y, pull }) => {
    gl.uniform1f(at.time, time);
    gl.uniform1f(at.tear, tear);
    gl.uniform1f(at.seed, seed + index * 31);
    gl.uniform3f(at.hand, x, y, pull);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const fit = () => {
    const box = holder.getBoundingClientRect();
    const size = Math.min(1254, Math.round(Math.max(box.width, box.height) * devicePixelRatio));
    if (size === canvas.width) return;
    canvas.width = canvas.height = size;
    gl.viewport(0, 0, size, size);
    if (latest) paint(...latest); // a new size empties the canvas, so fill it before it is shown
  };
  fit();
  new ResizeObserver(fit).observe(holder);
  canvas.addEventListener('webglcontextlost', () => { draw = null; canvas.remove(); update(); });
  holder.prepend(canvas);
  return (...state) => { latest = state; paint(...state); };
}

const observer = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) inView[isIntersecting ? 'add' : 'delete'](target);
  update();
}, { threshold: .2 });
for (const target of [hero, ...broken]) observer.observe(target);

// A mouse drags the rows it passes. A tap or click on the portrait makes the signal drop out.
// The text block lies over part of the portrait, so the whole header listens.
function place(event) {
  const box = holder.getBoundingClientRect();
  return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height, moved: event.movementX / box.width };
}
hero.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse' || !running) return;
  const { x, y, moved } = place(event);
  Object.assign(hand, { x, y, pull: Math.max(-.09, Math.min(.09, hand.pull + moved * .55)) });
});
hero.addEventListener('click', (event) => {
  const { x, y } = place(event);
  if (running && x > 0 && x < 1 && y > 0 && y < 1 && !event.target.closest('a, button')) dropout();
});

button.addEventListener('click', () => {
  paused = !paused;
  try { localStorage.setItem('motion', paused ? 'off' : 'on'); } catch {}
  label();
  update();
});
const words = { pause: button.textContent, play: button.dataset.play };
function label() { button.textContent = paused ? words.play : words.pause; }
label();
calm.addEventListener('change', update);
document.addEventListener('visibilitychange', update);
update();

// No waiting here: trail.js imports this file and must not hang on the portrait.
picture.decode().then(() => { draw = canvasFor(picture); update(); }).catch(() => {}); // Without WebGL the portrait simply stays a picture.
