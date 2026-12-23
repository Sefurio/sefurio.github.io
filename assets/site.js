import { createNavmesh, BLOCKED } from './navmesh.js';
import { pick, routeMarkup } from './draw.js';
import terrain from './terrain.js';

const svg = document.getElementById('terrain');
const layer = document.getElementById('route');
const readout = document.getElementById('readout');
const bar = document.querySelector('.terrain-bar');
const mesh = createNavmesh(terrain);
const shapes = [...document.querySelectorAll('#mesh path')];

const home = mesh.locate(...terrain.start);
let goal = mesh.locate(...terrain.goals[0]);
let goalIndex = 0;
let reversed = false;

const TEXT = {
  en: {
    there: 'Outbound: {yards} yd{drops}. {polygons} polygons searched.',
    back: 'Return: {yards} yd{drops}. {polygons} polygons searched.',
    drops: ['', ', 1 one-way drop', ', 2 one-way drops', ', {n} one-way drops'],
    none: 'No route possible under these rules.',
    steep: 'That spot is too steep. Try another one.',
    label: '3D navmesh of a small island with an active route.',
    window: { title: 'Height profile (demo)', height: 'Height', distance: 'Distance' },
  },
  de: {
    there: 'Hinweg: {yards} Yards{drops}. {polygons} Polygone durchsucht.',
    back: 'Rückweg: {yards} Yards{drops}. {polygons} Polygone durchsucht.',
    drops: ['', ', 1 Sprung nach unten', ', 2 Sprünge nach unten', ', {n} Sprünge nach unten'],
    none: 'Unter diesen Regeln führt kein Weg dorthin.',
    steep: 'Hier ist es zu steil. Probier eine andere Stelle.',
    label: '3D-Navmesh einer kleinen Insel mit aktiver Route.',
    window: { title: 'Höhenprofil (Demo)', height: 'Höhe', distance: 'Strecke' },
  },
}[document.documentElement.lang];
export const windowWords = TEXT.window;

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const SWEEP = 750;
let sweep = [];
const listeners = [];

const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key]);
function describe(route) {
  if (!route) return TEXT.none;
  const drops = fill(TEXT.drops[Math.min(route.drops, 3)], { n: route.drops });
  return fill(reversed ? TEXT.back : TEXT.there, { yards: Math.round(route.yards), drops, polygons: route.searched.size });
}

// Light up each polygon in the order the solver reached it.
function showSearch({ searched, seconds }) {
  const colour = getComputedStyle(svg).getPropertyValue('--route');
  for (const [poly, at] of searched) {
    sweep.push(shapes[terrain.order.indexOf(poly)].animate([{ fill: colour }, { fill: colour, offset: 0.15 }, {}], { delay: (at / seconds) * SWEEP, duration: 650, easing: 'ease-out' }));
  }
}

function show(animate = true) {
  const route = reversed ? mesh.solve(goal, home) : mesh.solve(home, goal);
  for (const step of sweep.splice(0)) step.cancel();
  layer.innerHTML = routeMarkup(route);
  layer.classList.remove('drawn');
  if (animate && route && !calm.matches) {
    showSearch(route);
    layer.style.setProperty('--wait', `${SWEEP}ms`);
    layer.getBoundingClientRect();
    layer.classList.add('drawn');
  }
  const text = describe(route);
  readout.textContent = text;
  svg.setAttribute('aria-label', `${TEXT.label} ${text}`);
  latest = route;
  for (const listener of listeners) listener(route, `${TEXT.label} ${text}`, animate);
}

// For the scroll scene, which draws the same routes on its own canvas.
let latest = null;
export function onRoute(listener) {
  listeners.push(listener);
  listener(latest, svg.getAttribute('aria-label'), false);
}
export function choose(poly, at) {
  if (terrain.kinds[poly] === BLOCKED) {
    readout.textContent = TEXT.steep;
    return;
  }
  goal = { poly, at, kind: terrain.kinds[poly] };
  show();
}
export function startWith(index) {
  goalIndex = index;
  goal = mesh.locate(...terrain.goals[index]);
  show(false);
}

svg.addEventListener('click', (event) => {
  const index = shapes.indexOf(event.target);
  if (index < 0) return;
  const poly = terrain.order[index];
  const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const at = pick(terrain.polys[poly].map((v) => terrain.verts[v]), x, y);
  if (at) choose(poly, at);
});

document.getElementById('reverse').addEventListener('click', () => { reversed = !reversed; show(); });
document.getElementById('next').addEventListener('click', () => {
  goalIndex = (goalIndex + 1) % terrain.goals.length;
  goal = mesh.locate(...terrain.goals[goalIndex]);
  show();
});

bar.hidden = false;
document.getElementById('hint').hidden = false;
svg.classList.add('live');
show(false);
// Play the search once the terrain comes into view.
new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  show();
}, { threshold: 0.5 }).observe(svg);

// Remember a language chosen by hand.
document.querySelector('a[hreflang]').addEventListener('click', (event) => {
  try { localStorage.setItem('lang', event.currentTarget.hreflang); } catch {}
});
