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
    there: 'There', back: 'Back', none: 'No way there under these rules.', steep: 'Too steep to stand on. Pick another spot.',
    drops: (n) => ['', ', plus one drop', ', plus two drops'][n] ?? `, plus ${n} drops`,
    searched: (n) => `${n} polygons searched.`,
    label: 'A 3D navigation mesh of a small island with a route on it.',
  },
  de: {
    there: 'Hin', back: 'Zurück', none: 'Mit diesen Regeln führt kein Weg dorthin.', steep: 'Zu steil zum Stehen. Bitte eine andere Stelle wählen.',
    drops: (n) => ['', ', plus ein Sprung', ', plus zwei Sprünge'][n] ?? `, plus ${n} Sprünge`,
    searched: (n) => `${n} Polygone durchsucht.`,
    label: 'Ein 3D-Navigationsnetz einer kleinen Insel mit einer Route darauf.',
  },
}[document.documentElement.lang];

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const SWEEP = 750;
let sweep = [];

function describe(route) {
  if (!route) return TEXT.none;
  return `${reversed ? TEXT.back : TEXT.there}: ${Math.round(route.yards)} yd${TEXT.drops(route.drops)}. ${TEXT.searched(route.searched.size)}`;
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
}

svg.addEventListener('click', (event) => {
  const index = shapes.indexOf(event.target);
  if (index < 0) return;
  const poly = terrain.order[index];
  if (terrain.kinds[poly] === BLOCKED) {
    readout.textContent = TEXT.steep;
    return;
  }
  const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const at = pick(terrain.polys[poly].map((v) => terrain.verts[v]), x, y);
  if (!at) return;
  goal = { poly, at, kind: terrain.kinds[poly] };
  show();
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
