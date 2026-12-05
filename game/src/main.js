// Dustline Rover — game state, loop, physics and rules.
// Drive the rover, collect samples, chart sites, mind battery + oxygen,
// and get back to the lander to win.

import { CONFIG } from './config.js';
import { buildWorld, groundSlope } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { render, buttons } from './render.js';
import { applyShot, autopilotSteer } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot') || '';
const autopilot = params.get('autopilot') === '1';

const input = createInput(canvas);
const audio = createAudio();
const world = buildWorld(seed);

const game = {
  phase: 'title', // title | playing | won | lost
  world,
  rover: {
    x: world.lander.x + 60,
    y: world.groundY(world.lander.x + 60),
    vx: 0,
    vy: 0,
    airLift: 0,
    tilt: 0,
    driving: false,
    scanPulse: 0,
  },
  camX: 0,
  battery: CONFIG.startBattery,
  oxygen: CONFIG.startOxygen,
  samplesCollected: 0,
  sitesVisited: 0,
  credits: 0,
  sol: 1,
  elapsed: 0,
  log: ['SOL 1 · 07:58 — Rover deployed at Lander LZ-1. Good hunting.'],
  lostReason: '',
  nearestSite: null,
  result: null, // set once when the game ends: { status, samples, sites, credits, seconds }
};

function logLine(text) {
  game.log.push(text);
  if (game.log.length > 40) game.log.shift();
}

function solClock() {
  const total = Math.floor(game.elapsed);
  const h = 7 + Math.floor(total / 3600);
  const m = 58 + Math.floor((total % 3600) / 60);
  const hh = String(h).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `SOL ${game.sol} · ${hh}:${mm}`;
}

function nearestUnvisitedSite() {
  let best = null;
  let bestD = Infinity;
  for (const site of world.sites) {
    if (site.key === 'lander' || site.visited) continue;
    const d = Math.abs(site.x - game.rover.x);
    if (d < bestD) {
      bestD = d;
      best = site;
    }
  }
  return bestD <= CONFIG.scanRange ? best : null;
}

function scanSite() {
  const site = nearestUnvisitedSite();
  if (!site) {
    logLine(solClock() + ' — Scan found nothing in range. Drive closer to a beacon.');
    audio.scan();
    return;
  }
  site.visited = true;
  game.sitesVisited++;
  game.battery = Math.max(0, game.battery - CONFIG.scanBatteryCost);
  logLine(solClock() + ' — ' + site.name + ' charted. ' + site.note);
  audio.discover();
  game.rover.scanPulse = 1;
}

function collectSamples() {
  for (const s of world.samples) {
    if (s.taken) continue;
    const dx = s.x - game.rover.x;
    const dy = s.y - game.rover.y;
    if (Math.abs(dx) < CONFIG.collectRange && Math.abs(dy) < 46) {
      s.taken = true;
      game.samplesCollected++;
      game.credits += s.mineral.value;
      logLine(solClock() + ' — ' + s.mineral.name + ' sample secured (+' + s.mineral.value + ' cr). ' + world.sampleLine());
      audio.collect();
    }
  }
}

function checkSites() {
  for (const site of world.sites) {
    if (site.key === 'lander' || site.visited) continue;
    if (Math.abs(site.x - game.rover.x) <= CONFIG.siteReachRange) {
      site.visited = true;
      game.sitesVisited++;
      logLine(solClock() + ' — Reached ' + site.name + '. ' + site.note);
      audio.discover();
    }
  }
}

function finish(status, reason) {
  if (game.phase === 'won' || game.phase === 'lost') return;
  game.phase = status === 'won' ? 'won' : 'lost';
  game.lostReason = reason || '';
  game.result = {
    status,
    reason: reason || '',
    samples: game.samplesCollected,
    sites: game.sitesVisited,
    credits: game.credits,
    seconds: Math.round(game.elapsed),
  };
  if (status === 'won') {
    logLine(solClock() + ' — Docked at Lander LZ-1. Mission complete.');
    audio.win();
  } else {
    logLine(solClock() + ' — Rover lost: ' + (reason === 'oxygen' ? 'oxygen depleted.' : 'battery depleted.'));
    audio.lose();
  }
}

function resetGame() {
  const fresh = buildWorld(seed);
  game.world = fresh;
  game.phase = 'playing';
  game.rover.x = fresh.lander.x + 60;
  game.rover.y = fresh.groundY(fresh.lander.x + 60);
  game.rover.vx = 0;
  game.rover.vy = 0;
  game.rover.airLift = 0;
  game.rover.tilt = 0;
  game.camX = 0;
  game.battery = CONFIG.startBattery;
  game.oxygen = CONFIG.startOxygen;
  game.samplesCollected = 0;
  game.sitesVisited = 0;
  game.credits = 0;
  game.elapsed = 0;
  game.log = ['SOL 1 · 07:58 — Rover deployed at Lander LZ-1. Good hunting.'];
  game.lostReason = '';
  game.result = null;
}

function pointIn(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function handleClicks() {
  if (!input.mouse.clicked) return;
  const { clickX, clickY } = input.mouse;
  audio.unlock();
  if (game.phase === 'title' && pointIn(buttons.start, clickX, clickY)) {
    game.phase = 'playing';
    audio.click();
    return;
  }
  if ((game.phase === 'won' || game.phase === 'lost') && pointIn(buttons.again, clickX, clickY)) {
    resetGame();
    audio.click();
    return;
  }
  if (game.phase === 'playing' && pointIn(buttons.scan, clickX, clickY)) {
    scanSite();
    return;
  }
  // Clicking the minimap jumps the camera to that stretch of planet.
  if (game.phase === 'playing' && clickX >= 10 && clickX <= 282 && clickY >= 714 && clickY <= 784) {
    const frac = (clickX - 16) / 260;
    game.camX = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, frac * CONFIG.worldWidth - CONFIG.viewWidth / 2));
  }
}

function step(dt) {
  handleClicks();

  if (input.confirm && game.phase === 'title') {
    game.phase = 'playing';
    audio.unlock();
  }
  if (input.restart && (game.phase === 'won' || game.phase === 'lost')) resetGame();
  if (input.restart && game.phase === 'playing') resetGame();

  if (game.phase !== 'playing') {
    input.endFrame();
    return;
  }

  game.elapsed += dt;
  const r = game.rover;

  // Steering: player keys, or the autopilot's decision.
  let dir = null;
  if (autopilot) dir = autopilotSteer(game);
  else if (input.left && !input.right) dir = 'left';
  else if (input.right && !input.left) dir = 'right';

  const slope = groundSlope(world, r.x);
  const onGround = r.airLift <= 0.01;
  r.driving = dir !== null && onGround;

  if (dir === 'right') r.vx += CONFIG.driveAccel * dt * (slope > 0.25 ? 0.55 : 1);
  if (dir === 'left') r.vx -= CONFIG.driveAccel * dt * (slope < -0.25 ? 0.55 : 1);
  // Downhill roll and drag.
  r.vx -= slope * 260 * dt;
  r.vx *= Math.pow(CONFIG.drag, dt * 60);
  r.vx = Math.max(-CONFIG.driveMaxSpeed, Math.min(CONFIG.driveMaxSpeed, r.vx));
  r.x = Math.max(40, Math.min(CONFIG.worldWidth - 40, r.x + r.vx * dt));

  // Hop: a short jump that costs battery.
  if (input.hop && onGround && game.battery > CONFIG.hopBatteryCost) {
    r.vy = CONFIG.hopImpulse;
    game.battery -= CONFIG.hopBatteryCost;
    audio.hop();
  }
  if (!onGround || r.vy < 0) {
    r.vy += CONFIG.gravity * dt;
    r.airLift += -r.vy * dt;
    if (r.airLift <= 0) {
      r.airLift = 0;
      r.vy = 0;
    }
  }

  // Settle onto the terrain; tilt follows the slope.
  const ground = world.groundY(r.x);
  r.y = ground;
  r.tilt += (Math.atan(slope) * 0.9 - r.tilt) * Math.min(1, dt * 8);

  // Resources.
  const docked = Math.abs(r.x - world.lander.x) <= CONFIG.landerRange && onGround;
  game.battery -= (CONFIG.idleBatteryDrain + (r.driving ? CONFIG.driveBatteryDrain : 0)) * dt;
  game.oxygen -= CONFIG.oxygenDrain * dt;
  if (docked) {
    game.battery = Math.min(100, game.battery + CONFIG.landerRechargeRate * dt);
    game.oxygen = Math.min(100, game.oxygen + CONFIG.landerRechargeRate * dt);
  }

  if (input.scan) scanSite();
  collectSamples();
  checkSites();
  game.nearestSite = nearestUnvisitedSite();
  if (r.scanPulse > 0) r.scanPulse = Math.max(0, r.scanPulse - dt * 1.4);

  // Win: goals met and back at the lander.
  if (docked && game.samplesCollected >= CONFIG.samplesToWin && game.sitesVisited >= CONFIG.sitesToWin) {
    finish('won');
  } else if (game.battery <= 0) {
    game.battery = 0;
    finish('lost', 'battery');
  } else if (game.oxygen <= 0) {
    game.oxygen = 0;
    finish('lost', 'oxygen');
  }

  // Camera follows the rover.
  const targetCam = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, r.x - CONFIG.viewWidth / 2));
  game.camX += (targetCam - game.camX) * Math.min(1, dt * 5);

  input.endFrame();
}

let last = performance.now();
let frameCount = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  frameCount++;
  // In autopilot mode the test only needs the rules, not the picture:
  // draw every 8th frame so software rendering doesn't throttle the clock.
  if (!autopilot || frameCount % 8 === 0) render(ctx, game, now);
  requestAnimationFrame(frame);
}

// Screenshot presets run before the first frame.
if (shot) applyShot(game, shot);
if (autopilot) game.phase = 'playing';

// Test hook: the play-test reads window.__dustline for the live state/result.
window.__dustline = game;
requestAnimationFrame(frame);
