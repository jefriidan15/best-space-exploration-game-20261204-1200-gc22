// Dustline Rover — deterministic randomness.
// A small mulberry32 PRNG plus 1-D value noise, both seeded from the URL (?seed=N),
// so every run with the same seed builds the same planet.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth 1-D value noise: random control points every `step` px, cosine-blended.
export function makeNoise1D(seed, step) {
  const rand = mulberry32(seed);
  const points = new Map();
  const pointAt = (i) => {
    if (!points.has(i)) points.set(i, rand() * 2 - 1);
    return points.get(i);
  };
  return function noise(x) {
    const fi = Math.floor(x / step);
    const t = (x - fi * step) / step;
    const s = (1 - Math.cos(t * Math.PI)) / 2; // smoothstep-ish blend
    const a = pointAt(fi);
    const b = pointAt(fi + 1);
    return a + (b - a) * s;
  };
}

// Pick an element from an array with a seeded random function.
export function pick(rand, arr) {
  return arr[Math.floor(rand() * arr.length)];
}
