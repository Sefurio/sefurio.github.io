// Swiftpath as one scene: scrolling takes the same island through the five stages, then hands it over to play with.
import { createIsland, measure } from './island.js';
import { onRoute, choose, windowWords } from './site.js';

const scene = document.querySelector('.scene');
const figure = scene.querySelector('.terrain');
const stage = scene.querySelector('.stage');
const list = scene.querySelector('.stages');
const items = [...list.children];
const wide = matchMedia('(min-width: 62rem)');

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const HEART = [124, 78, 6];

// How long each moment lasts, in screen heights (their sum plus one is --screens in style.css), and how the island is seen during it.
const MOMENTS = [
  { name: 'intro', long: 0.8, yaw: -14, tilt: 0.63, zoom: 1 },
  { name: 'scan', long: 0.75, yaw: 4, tilt: 0.74, zoom: 1.02 },
  { name: 'mesh', long: 0.75, yaw: 22, tilt: 0.6, zoom: 1.02 },
  { name: 'search', long: 1, yaw: -4, tilt: 0.8, zoom: 1.02 },
  { name: 'arrow', long: 1.05, yaw: -40, tilt: 0.46, zoom: 2 },
  { name: 'stats', long: 0.85, yaw: -14, tilt: 0.63, zoom: 1 },
  { name: 'play', long: 0.45, yaw: -14, tilt: 0.63, zoom: 1 },
];
const LENGTH = MOMENTS.reduce((sum, m) => sum + m.long, 0);

export function createScene() {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  const still = document.getElementById('terrain');
  const island = createIsland(canvas, windowWords);
  let trip = null, dead = false, replay = 1, now = 0, shown = -1, moment = '';

  function at(v) {
    let i = 0;
    while (i < MOMENTS.length - 1 && v >= MOMENTS[i].long) v -= MOMENTS[i++].long;
    const t = clamp(v / MOMENTS[i].long), a = MOMENTS[Math.max(0, i - 1)], b = MOMENTS[i], turn = ease(clamp(t / 0.62)), k = ease(clamp(t / 0.7));
    const base = wide.matches ? 0.71 : 1.04;
    const s = { i, name: b.name, x: wide.matches ? mix(0.675, 0.715, b.name === 'arrow' ? turn : b.name === 'stats' ? 1 - turn : 0) : 0.5, y: wide.matches ? 0.52 : 0.56, mesh: 1, clear: 0, points: 0, search: 0, line: 0, arrow: 0, unroll: 0, solid: 1, sketch: 1, enter: 1, exit: 0 };
    for (const key of ['yaw', 'tilt']) s[key] = mix(a[key], b[key], turn);
    if (!wide.matches) s.tilt = Math.min(0.88, s.tilt + 0.16); // seen from higher up, the island fills an upright screen
    s.zoom = base * mix(a.zoom, b.zoom, turn);
    if (s.name === 'intro') s.yaw += (1 - t) * -5;
    if (s.name === 'scan') Object.assign(s, { mesh: 0, clear: k, points: k });
    if (s.name === 'mesh') Object.assign(s, { mesh: k, clear: 1, points: k < 1 ? 1 : 0 });
    if (s.name === 'search') Object.assign(s, { search: clamp(t / 0.6) * 1.3, line: ease(clamp((t - 0.38) / 0.45)) });
    if (s.name === 'arrow' || s.name === 'stats' || s.name === 'play') s.line = 1;
    let follow = 0;
    if (s.name === 'arrow') { s.arrow = Math.max(0.001, clamp((t - 0.12) / 0.84)); follow = turn; }
    if (s.name === 'stats') { s.unroll = k; s.solid = mix(1, 0.14, k); s.sketch = mix(1, 0.5, k); follow = 1 - turn; }
    if (s.name === 'play') { s.unroll = 1 - k; s.solid = mix(0.14, 1, k); s.sketch = mix(0.5, 1, k); }
    if (follow) s.focus = island.along(trip, s.arrow || 1).map((p, n) => mix(HEART[n], p, follow));
    return s;
  }

  // reach: how far down the red line of the page has come, in pixels from the top of the stage
  function paint(v, reach) {
    now = v;
    const s = at(v), high = stage.clientHeight;
    const pin = island.place(s, [...trip.points[0].at]);
    s.enter = s.name === 'intro' ? clamp(reach / pin[1]) : s.name === 'scan' ? 1 : 0;
    if (s.name === 'play' && replay < 1) { s.search = clamp(replay / 0.6) * 1.3; s.line = ease(clamp((replay - 0.4) / 0.6)); }
    if (s.name === 'play' && wide.matches) s.exit = clamp((reach - high * 0.7) / (high * 0.3));
    if (dead && s.name === 'play') s.line = s.exit = 0;
    island.draw(s, trip);
    if (s.i !== shown) {
      shown = s.i; moment = s.name; stage.dataset.moment = moment;
      items.forEach((item, n) => item.classList.toggle('now', n === s.i - 1));
    }
  }

  onRoute((route, label, fresh) => {
    canvas.setAttribute('aria-label', label);
    dead = !route;
    if (route) trip = measure(route);
    if (fresh && route) replay = 0;
  });

  canvas.addEventListener('click', (event) => {
    if (moment !== 'play') return;
    const box = canvas.getBoundingClientRect(), found = island.hit(event.clientX - box.left, event.clientY - box.top);
    if (found) choose(found.poly, found.at);
  });

  // Reached with the keyboard from elsewhere: go to where the buttons are shown.
  // Asked again until it worked, because a smooth scroll still on its way can win against the first jump.
  const play = scene.querySelector('.play');
  const bring = (tries) => {
    if (moment === 'play' || !tries || !play.contains(document.activeElement)) return;
    scrollTo({ top: figure.getBoundingClientRect().top + scrollY + LENGTH * stage.clientHeight, behavior: 'instant' });
    setTimeout(bring, 120, tries - 1);
  };
  play.addEventListener('focusin', () => bring(12));

  still.before(canvas);
  list.hidden = false;

  return {
    figure, paint,
    resize() { island.resize(); },
    progress: () => -figure.getBoundingClientRect().top / stage.clientHeight,
    replay(past) { if (replay >= 1) return false; replay = Math.min(1, replay + past / 1500); return true; },
    // Where the line of the page has to meet the island, and where it leaves it again.
    doors() {
      const left = canvas.getBoundingClientRect().left + scrollX, top = figure.getBoundingClientRect().top + scrollY;
      return { x: left + island.place(at(0), trip.points[0].at)[0], y: top, outX: left + island.place(at(LENGTH), trip.points.at(-1).at)[0], outY: top + figure.offsetHeight };
    },
    get now() { return now; },
  };
}
