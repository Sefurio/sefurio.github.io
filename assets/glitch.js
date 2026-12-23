// The signal: timing of the dropouts and the shader that draws them over the portrait.
// One dropout is three held frames. At one every few seconds it stays far below the limit
// of three flashes in any second (WCAG 2.3.1), and tests/glitch.test.mjs keeps it there.
export const FRAMES = [{ hold: 90, tear: .6 }, { hold: 100, tear: 1 }, { hold: 80, tear: .3 }];
export const LENGTH = FRAMES.reduce((sum, { hold }) => sum + hold, 0);
export const GAP = [3200, 6800];
export const LEAST_GAP = 1000;

// However often someone clicks, dropouts keep this distance.
export const mayDrop = (now, began) => now - began >= LEAST_GAP;

export const wait = (random = Math.random) => GAP[0] + random() * (GAP[1] - GAP[0]);

// How strongly the picture is torn a given time after a dropout began.
export function tearAt(ms) {
  for (const [index, { hold, tear }] of FRAMES.entries()) {
    if (ms < hold) return { index, tear };
    ms -= hold;
  }
  return { index: -1, tear: 0 };
}

export const VERTEX = `
attribute vec2 corner;
varying vec2 at;
void main() {
  at = vec2(corner.x, -corner.y) * .5 + .5;
  gl_Position = vec4(corner, 0., 1.);
}`;

export const FRAGMENT = `
precision highp float;
varying vec2 at;
uniform sampler2D portrait;
uniform float time, tear, seed;
uniform vec3 hand; // pointer position, and how far it drags the picture sideways

const vec2 GLASSES = vec2(.46, .3);
const vec3 RED = vec3(1., .19, .22), VIOLET = vec3(.42, .23, .53);

float noise(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float light(vec2 p) { return dot(texture2D(portrait, p).rgb, vec3(.35, .5, .15)); }

// Some rows slip sideways, the rest stay where they are.
float slip(float y, float rows, float share) {
  float row = floor(y * rows + seed * .37);
  return step(1. - share, noise(vec2(row, seed))) * (noise(vec2(seed + 9., row)) - .5);
}

void main() {
  vec2 p = at;
  p.x += tear * (slip(p.y, 13., .34) * .24 + slip(p.y, 47., .22) * .1);
  vec2 cell = floor(at * vec2(8., 15.));
  if (noise(cell + seed) > 1. - .07 * tear) p += (vec2(noise(cell.yx + seed), noise(cell + seed + 5.)) - .5) * vec2(.3, .06);

  // Around the pointer the rows are pulled along and spring back.
  float near = exp(-pow((at.y - hand.y) * 8., 2.) - pow((at.x - hand.x) * 2.6, 2.));
  float pull = hand.z * near * (.25 + .75 * noise(vec2(floor(at.y * 64.), 3.)));
  p.x -= pull;

  vec3 c = texture2D(portrait, p).rgb;

  // The red lines carry pulses outwards from the glasses, each spoke at its own pace.
  float red = (c.r - max(c.g, c.b)) / max(c.r, .01);
  float ink = smoothstep(.55, .8, red) * smoothstep(.1, .3, c.r);
  vec2 away = p - GLASSES;
  float spoke = floor(atan(away.y, away.x) * 9.);
  float run = fract(length(away) * 1.15 - time * (.1 + .09 * noise(vec2(spoke, 1.))) + noise(vec2(spoke, 2.)));
  float pulse = smoothstep(.72, .97, run) * smoothstep(1., .97, run);
  c *= 1. + ink * (1.5 * pulse - .22);
  c += ink * pulse * vec3(.16, .07, .06);

  // Ghosts in the two colours the portrait already uses for its echo.
  float split = .022 * tear + abs(pull) * .3;
  if (split > .0005) {
    c = max(c, RED * light(p + vec2(split, 0.)) * .8);
    c = max(c, VIOLET * light(p - vec2(split * 1.5, 0.)) * 1.2);
  }
  gl_FragColor = vec4(c, 1.);
}`;
