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

function describe(route) {
  if (!route) return 'No way there under these rules.';
  const drops = ['', ', plus one drop', ', plus two drops'][route.drops] ?? `, plus ${route.drops} drops`;
  return `${reversed ? 'Back' : 'There'}: ${Math.round(route.yards)} yd${drops}`;
}

function show() {
  const route = reversed ? mesh.solve(goal, home) : mesh.solve(home, goal);
  layer.innerHTML = routeMarkup(route);
  layer.classList.remove('drawn');
  layer.getBoundingClientRect();
  layer.classList.add('drawn');
  const text = describe(route);
  readout.textContent = text;
  svg.setAttribute('aria-label', `A 3D navigation mesh of a small island with a route on it. ${text}.`);
}

svg.addEventListener('click', (event) => {
  const index = shapes.indexOf(event.target);
  if (index < 0) return;
  const poly = terrain.order[index];
  if (terrain.kinds[poly] === BLOCKED) {
    readout.textContent = 'Too steep to stand on. Pick another spot.';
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
show();
// Draw the route again once the terrain comes into view.
new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  show();
}, { threshold: 0.5 }).observe(svg);
