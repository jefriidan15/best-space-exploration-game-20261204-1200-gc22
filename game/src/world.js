// Dustline Rover — the world: terrain height, sample placement, sites.
// Everything is derived from the seed, so the planet is the same every visit.

import { CONFIG, MINERALS, SITES, SAMPLE_LINES } from './config.js';
import { makeNoise1D, mulberry32, pick } from './random.js';

export function buildWorld(seed) {
  const noise = makeNoise1D(seed * 7919 + 13, 260);
  const noiseFine = makeNoise1D(seed * 104729 + 7, 90);
  const rand = mulberry32(seed * 31 + 5);

  // Terrain height at world x: a slow rolling dune field plus fine bumps.
  // The landing zone near x=240 is flattened so the lander sits level.
  function groundY(x) {
    const t = Math.max(0, Math.min(1, (x - 120) / 420));
    const rough = noise(x) * CONFIG.groundAmp + noiseFine(x) * 26;
    const flat = CONFIG.groundBase - 30;
    return flat + rough * t;
  }

  // Mineral samples scattered across the map, never within 160 px of the lander.
  const samples = [];
  let guard = 0;
  while (samples.length < 14 && guard++ < 400) {
    const x = 420 + rand() * (CONFIG.worldWidth - 620);
    if (samples.some((s) => Math.abs(s.x - x) < 150)) continue;
    const mineral = pick(rand, MINERALS);
    samples.push({
      id: samples.length,
      x,
      y: groundY(x) - 14,
      mineral,
      taken: false,
      bobPhase: rand() * Math.PI * 2,
    });
  }

  // Sites: the named landmarks, with live visited state.
  const sites = SITES.map((s) => ({
    ...s,
    y: groundY(s.x),
    visited: false,
  }));

  return {
    seed,
    groundY,
    samples,
    sites,
    lander: sites[0],
    sampleLine: () => pick(rand, SAMPLE_LINES),
  };
}

// Slope of the terrain at x, as dy/dx — used to tilt the rover and to slow climbs.
export function groundSlope(world, x) {
  const a = world.groundY(x - 4);
  const b = world.groundY(x + 4);
  return (b - a) / 8;
}
