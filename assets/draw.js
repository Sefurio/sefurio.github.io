// Projection and route drawing, shared by the page and tools/build-mesh.mjs.
const TURN = (-14 * Math.PI) / 180, SCALE = 3.75, TILT = 0.63, LIFT = 1.02;

export function project([x, y, z], depthOnly = false) {
  const cx = x - 124, cy = y - 78;
  const rx = cx * Math.cos(TURN) - cy * Math.sin(TURN), ry = cx * Math.sin(TURN) + cy * Math.cos(TURN);
  if (depthOnly) return ry;
  return [500 + rx * SCALE, 330 + (ry * TILT - z * LIFT) * SCALE];
}

// Terrain position under a screen point inside one drawn polygon. The projection is
// affine, so the weights of the screen triangle also hold for its corners in 3D.
export function pick(corners, px, py) {
  let best = null, bestOff = Infinity;
  for (let i = 1; i < corners.length - 1; i++) {
    const tri = [corners[0], corners[i], corners[i + 1]];
    const [a, b, c] = tri.map((v) => project(v));
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(area) < 1e-6) continue;
    const v = ((px - a[0]) * (c[1] - a[1]) - (py - a[1]) * (c[0] - a[0])) / area;
    const w = ((b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])) / area;
    let weights = [1 - v - w, v, w];
    const off = Math.max(0, ...weights.map((k) => -k));
    if (off >= bestOff) continue;
    weights = weights.map((k) => Math.max(0, k));
    const sum = weights[0] + weights[1] + weights[2];
    bestOff = off;
    best = [0, 1, 2].map((k) => tri.reduce((s, p, n) => s + (p[k] * weights[n]) / sum, 0));
  }
  return best;
}

const line = (points) => `M${points.map((p) => project(p).map((v) => v.toFixed(1)).join(' ')).join('L')}`;

export function routeMarkup(route) {
  if (!route) return '';
  const paths = route.legs.map(({ kind, points }) => {
    if (kind === 'walk') return `<path class="r-case" d="${line(points)}"/><path class="r-walk" pathLength="1" d="${line(points)}"/>`;
    const [a, b] = points.map((p) => project(p));
    const c = [(a[0] + b[0]) / 2 + (b[0] >= a[0] ? 10 : -10), Math.min(a[1], b[1]) - 16];
    return `<path class="r-drop" d="M${a.map(Math.round).join(' ')}Q${c.map(Math.round).join(' ')} ${b.map(Math.round).join(' ')}"/>`;
  });
  const first = project(route.legs[0].points[0]), lastLeg = route.legs[route.legs.length - 1].points;
  const last = project(lastLeg[lastLeg.length - 1]);
  const pin = (p, cls) => `<circle class="${cls}" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="8"/>`;
  return paths.join('') + pin(first, 'r-from') + pin(last, 'r-to');
}
