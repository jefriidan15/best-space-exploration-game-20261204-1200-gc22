// Dustline Rover — screenshot presets and the autopilot.
// `?shot=start|play|discovery|end&seed=N` puts the game into a fixed, readable
// state for a screenshot; `?autopilot=1` plays the real rules to completion
// so a headless run can prove the game is winnable.

import { CONFIG } from './config.js';

// Drive the game into one of its four showcase states. Called once at load.
export function applyShot(game, shot) {
  if (shot === 'start') {
    game.phase = 'title';
    return;
  }
  if (shot === 'play') {
    game.phase = 'playing';
    // Mid-mission: rover halfway across the map, a few finds already logged.
    teleportRover(game, 1500);
    collectNearestSamples(game, 3);
    visitSite(game, 'glass-crater');
    game.log.push('SOL 1 · 08:12 — Glass Crater charted. Fused sand, old impact.');
    game.log.push('SOL 1 · 08:20 — Ferrite sample secured (+12 cr).');
    game.log.push('SOL 1 · 08:26 — Heliodor sample secured (+25 cr).');
    game.log.push('SOL 1 · 08:31 — Frost Ice sample secured (+18 cr).');
    game.battery = 71;
    game.oxygen = 82;
    return;
  }
  if (shot === 'discovery') {
    game.phase = 'playing';
    // Rover parked at the probe wreck, log full of finds.
    teleportRover(game, 3300);
    collectNearestSamples(game, 5);
    visitSite(game, 'glass-crater');
    visitSite(game, 'iron-ridge');
    visitSite(game, 'probe-wreck');
    game.log.push('SOL 1 · 08:12 — Glass Crater charted. Fused sand, old impact.');
    game.log.push('SOL 1 · 08:20 — Ferrite sample secured (+12 cr).');
    game.log.push('SOL 1 · 08:31 — Frost Ice sample secured (+18 cr).');
    game.log.push('SOL 1 · 08:44 — Iron Ridge charted. Ore spine, rust-red.');
    game.log.push('SOL 1 · 08:52 — Heliodor sample secured (+25 cr).');
    game.log.push('SOL 1 · 09:03 — Xenocrystal sample secured (+60 cr).');
    game.log.push('SOL 1 · 09:11 — Old Probe Wreck charted. Beacon still blinks.');
    game.log.push('SOL 1 · 09:12 — Scanning the wreck… survey data recovered.');
    game.battery = 58;
    game.oxygen = 74;
    return;
  }
  if (shot === 'end') {
    game.phase = 'won';
    teleportRover(game, game.world.lander.x);
    collectNearestSamples(game, 6);
    visitSite(game, 'glass-crater');
    visitSite(game, 'iron-ridge');
    visitSite(game, 'fossil-flats');
    game.log.push('SOL 1 · 08:12 — Glass Crater charted. Fused sand, old impact.');
    game.log.push('SOL 1 · 08:44 — Iron Ridge charted. Ore spine, rust-red.');
    game.log.push('SOL 1 · 09:20 — Fossil Flats charted. Ripple stone, dry sea.');
    game.log.push('SOL 1 · 09:31 — Xenocrystal sample secured (+60 cr).');
    game.log.push('SOL 1 · 09:47 — Heliodor sample secured (+25 cr).');
    game.log.push('SOL 1 · 09:58 — Final sample aboard. Returning to LZ-1.');
    game.log.push('SOL 1 · 10:04 — Docked at Lander LZ-1. Mission complete.');
    game.battery = 41;
    game.oxygen = 63;
    return;
  }
}

function teleportRover(game, x) {
  game.rover.x = x;
  game.rover.y = game.world.groundY(x);
  game.rover.vx = 0;
  game.rover.vy = 0;
  game.rover.airLift = 0;
  game.camX = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, x - CONFIG.viewWidth / 2));
}

function collectNearestSamples(game, n) {
  const sorted = [...game.world.samples]
    .filter((s) => !s.taken)
    .sort((a, b) => Math.abs(a.x - game.rover.x) - Math.abs(b.x - game.rover.x));
  for (const s of sorted.slice(0, n)) {
    s.taken = true;
    game.samplesCollected++;
    game.credits += s.mineral.value;
  }
}

function visitSite(game, key) {
  const site = game.world.sites.find((s) => s.key === key);
  if (site && !site.visited) {
    site.visited = true;
    game.sitesVisited++;
  }
}

// Autopilot: a simple driver that plays by the real rules — steer toward the
// nearest uncollected sample, then the nearest unvisited site, then home.
// Returns 'left' | 'right' | null for the current frame.
export function autopilotSteer(game) {
  const targets = [];
  for (const s of game.world.samples) {
    if (!s.taken) targets.push({ x: s.x, kind: 'sample' });
  }
  const needSamples = game.samplesCollected < CONFIG.samplesToWin;
  const needSites = game.sitesVisited < CONFIG.sitesToWin;
  if (needSamples) {
    // Nearest remaining sample wins.
    targets.sort((a, b) => Math.abs(a.x - game.rover.x) - Math.abs(b.x - game.rover.x));
    return steerToward(game, targets[0].x);
  }
  if (needSites) {
    const site = game.world.sites
      .filter((s) => s.key !== 'lander' && !s.visited)
      .sort((a, b) => Math.abs(a.x - game.rover.x) - Math.abs(b.x - game.rover.x))[0];
    if (site) return steerToward(game, site.x);
  }
  return steerToward(game, game.world.lander.x);
}

function steerToward(game, targetX) {
  const dx = targetX - game.rover.x;
  // Slow down when close so we don't overshoot and oscillate.
  if (Math.abs(dx) < 12) return null;
  if (Math.abs(dx) < 60 && Math.abs(game.rover.vx) > 60) return null;
  return dx > 0 ? 'right' : 'left';
}
