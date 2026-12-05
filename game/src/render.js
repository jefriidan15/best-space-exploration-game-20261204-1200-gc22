// Dustline Rover — all canvas drawing: sky, terrain, lander, sites, samples,
// the rover, and the HUD (resource bar, discovery log, minimap, buttons).
// Nothing here mutates game state; it only reads it.

import { CONFIG } from './config.js';

const VIEW_W = CONFIG.viewWidth;
const VIEW_H = CONFIG.viewHeight;

// Button rectangles, recomputed each frame so clicks can be hit-tested.
// Exported so main.js can map a mouse click to an action.
export const buttons = {
  start: { x: VIEW_W / 2 - 110, y: 560, w: 220, h: 56 },
  scan: { x: VIEW_W - 250, y: VIEW_H - 64, w: 110, h: 40 },
  restart: { x: VIEW_W / 2 - 110, y: 560, w: 220, h: 56 },
  again: { x: VIEW_W / 2 - 110, y: 620, w: 220, h: 56 },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#0b1026');
  sky.addColorStop(0.55, '#3a2b4d');
  sky.addColorStop(0.8, '#8a4a3a');
  sky.addColorStop(1, '#c97e4a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Stars, fixed in the sky (not world) so they twinkle above the dunes.
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 90; i++) {
    const sx = (i * 173.3) % VIEW_W;
    const sy = (i * 97.7) % 300;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 0.001 + i));
    ctx.globalAlpha = tw * 0.9;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // The ringed gas giant hanging over the horizon.
  ctx.save();
  ctx.translate(1030, 150);
  ctx.fillStyle = '#d8a35a';
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b97f3e';
  ctx.beginPath();
  ctx.arc(0, 0, 62, Math.PI * 0.15, Math.PI * 0.55);
  ctx.lineTo(0, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,210,150,0.85)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 8, 92, 16, -0.18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Low sun on the left.
  const sun = ctx.createRadialGradient(150, 420, 4, 150, 420, 120);
  sun.addColorStop(0, 'rgba(255,220,150,0.95)');
  sun.addColorStop(0.35, 'rgba(255,170,90,0.55)');
  sun.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 280, 320, 300);
}

function drawMountains(ctx, camX) {
  ctx.fillStyle = '#4a2f45';
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const wx = x + camX * 0.35;
    const y = 470 - Math.abs(Math.sin(wx * 0.004)) * 90 - Math.abs(Math.sin(wx * 0.011 + 2)) * 40;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();
}

function drawTerrain(ctx, world, camX) {
  ctx.beginPath();
  ctx.moveTo(-20, VIEW_H + 20);
  for (let sx = -20; sx <= VIEW_W + 20; sx += 16) {
    const wx = sx + camX;
    ctx.lineTo(sx, world.groundY(wx) - 0 + 60); // terrain drawn 60px lower than world y so the HUD sits above it
  }
  ctx.lineTo(VIEW_W + 20, VIEW_H + 20);
  ctx.closePath();
  const dirt = ctx.createLinearGradient(0, 380, 0, VIEW_H);
  dirt.addColorStop(0, '#a8623c');
  dirt.addColorStop(0.4, '#7e4527');
  dirt.addColorStop(1, '#4a2413');
  ctx.fillStyle = dirt;
  ctx.fill();
  // Surface highlight line.
  ctx.strokeStyle = '#e8a06a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let sx = -20; sx <= VIEW_W + 20; sx += 16) {
    const wx = sx + camX;
    const y = world.groundY(wx) + 60;
    if (sx === -20) ctx.moveTo(sx, y);
    else ctx.lineTo(sx, y);
  }
  ctx.stroke();
  // Scattered rocks.
  ctx.fillStyle = '#5d3018';
  for (let i = 0; i < 46; i++) {
    const wx = Math.floor((i * 613.7) % worldWidthSafe());
    const sx = wx - camX;
    if (sx < -20 || sx > VIEW_W + 20) continue;
    const y = world.groundY(wx) + 60;
    ctx.beginPath();
    ctx.ellipse(sx, y + 4, 8 + (i % 5) * 3, 5 + (i % 3) * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function worldWidthSafe() { return CONFIG.worldWidth; }
}

function drawLander(ctx, world, camX) {
  const lx = world.lander.x - camX;
  const ly = world.groundY(world.lander.x) + 60;
  ctx.save();
  ctx.translate(lx, ly);
  // Legs.
  ctx.strokeStyle = '#8a8f98';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-26, -46); ctx.lineTo(-44, 0);
  ctx.moveTo(26, -46); ctx.lineTo(44, 0);
  ctx.moveTo(-44, 0); ctx.lineTo(-52, 0);
  ctx.moveTo(44, 0); ctx.lineTo(52, 0);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#d7dde6';
  roundRect(ctx, -34, -92, 68, 50, 8);
  ctx.fill();
  ctx.fillStyle = '#3f6fb5';
  roundRect(ctx, -34, -92, 68, 14, 8);
  ctx.fill();
  // Dish + beacon.
  ctx.strokeStyle = '#c9ced6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -92); ctx.lineTo(0, -116);
  ctx.stroke();
  ctx.fillStyle = '#ff5a4e';
  ctx.beginPath();
  ctx.arc(0, -120, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#20242c';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LZ-1', 0, -66);
  ctx.restore();
}

function drawSite(ctx, site, camX, time) {
  const sx = site.x - camX;
  if (sx < -80 || sx > VIEW_W + 80) return;
  const sy = site.y + 60;
  // Beacon light column.
  const pulse = 0.5 + 0.5 * Math.sin(time * 0.003 + site.x);
  ctx.fillStyle = site.visited ? 'rgba(120,255,170,0.20)' : `rgba(255,220,90,${0.10 + 0.14 * pulse})`;
  ctx.fillRect(sx - 2, sy - 150, 4, 150);
  ctx.fillStyle = site.visited ? '#78ffaa' : '#ffd95a';
  ctx.beginPath();
  ctx.arc(sx, sy - 150, 5 + 2 * pulse, 0, Math.PI * 2);
  ctx.fill();
  // Flag pole + label.
  ctx.strokeStyle = '#e8e2d0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(sx, sy); ctx.lineTo(sx, sy - 64);
  ctx.stroke();
  ctx.fillStyle = site.visited ? '#78ffaa' : '#ffd95a';
  ctx.beginPath();
  ctx.moveTo(sx, sy - 64);
  ctx.lineTo(sx + 26, sy - 56);
  ctx.lineTo(sx, sy - 48);
  ctx.closePath();
  ctx.fill();
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,10,20,0.65)';
  const w = ctx.measureText(site.name).width + 12;
  const lx = Math.max(w / 2 + 4, Math.min(VIEW_W - w / 2 - 4, sx));
  roundRect(ctx, lx - w / 2, sy - 108, w, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#fff3d0';
  ctx.fillText(site.name, lx, sy - 93);
}

function drawSample(ctx, sample, camX, time) {
  if (sample.taken) return;
  const sx = sample.x - camX;
  if (sx < -40 || sx > VIEW_W + 40) return;
  const bob = Math.sin(time * 0.003 + sample.bobPhase) * 4;
  const sy = sample.y + 60 + bob;
  const glow = ctx.createRadialGradient(sx, sy, 2, sx, sy, 26);
  glow.addColorStop(0, sample.mineral.glow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 26, sy - 26, 52, 52);
  ctx.globalAlpha = 1;
  // Crystal: a small faceted diamond.
  ctx.fillStyle = sample.mineral.color;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 14);
  ctx.lineTo(sx + 9, sy);
  ctx.lineTo(sx, sy + 12);
  ctx.lineTo(sx - 9, sy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.moveTo(sx, sy - 14);
  ctx.lineTo(sx + 4, sy - 2);
  ctx.lineTo(sx, sy + 2);
  ctx.lineTo(sx - 4, sy - 2);
  ctx.closePath();
  ctx.fill();
}

function drawRover(ctx, rover, camX, time) {
  const sx = rover.x - camX;
  const sy = rover.y + 60 - rover.airLift;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(rover.tilt);
  // Wheels.
  ctx.fillStyle = '#1c1e24';
  for (const wx of [-22, 0, 22]) {
    ctx.beginPath();
    ctx.arc(wx, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a6068';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(wx, 0, 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Chassis.
  ctx.fillStyle = '#e8b23a';
  roundRect(ctx, -34, -30, 68, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#c78d1e';
  ctx.fillRect(-34, -12, 68, 4);
  // Mast + camera head.
  ctx.strokeStyle = '#2c2f36';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(14, -30); ctx.lineTo(14, -48);
  ctx.stroke();
  ctx.fillStyle = '#2c2f36';
  roundRect(ctx, 6, -54, 18, 8, 3);
  ctx.fill();
  ctx.fillStyle = '#7fe7ff';
  ctx.fillRect(20, -52, 4, 4);
  // Antenna dish.
  ctx.strokeStyle = '#d7dde6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-20, -30); ctx.lineTo(-28, -46);
  ctx.stroke();
  ctx.fillStyle = '#d7dde6';
  ctx.beginPath();
  ctx.arc(-28, -48, 5, 0, Math.PI * 2);
  ctx.fill();
  // Headlight when driving in the dark half.
  if (rover.driving) {
    ctx.fillStyle = 'rgba(255,240,180,0.18)';
    ctx.beginPath();
    ctx.moveTo(34, -24);
    ctx.lineTo(90, -40);
    ctx.lineTo(90, -8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Scan ring while scanning.
  if (rover.scanPulse > 0) {
    ctx.strokeStyle = `rgba(127,231,255,${rover.scanPulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy - 20, (1 - rover.scanPulse) * 190 + 20, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function bar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(8,10,18,0.72)';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = color;
  const inner = Math.max(0, Math.min(1, frac)) * (w - 8);
  if (inner > 0) {
    roundRect(ctx, x + 4, y + 4, inner, h - 8, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 8, y + h / 2 + 4);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 8, y + h / 2 + 4);
}

function drawHud(ctx, game) {
  const g = game;
  // Top bar.
  ctx.fillStyle = 'rgba(8,10,18,0.78)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = '#ffd95a';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('DUSTLINE ROVER', 16, 26);
  ctx.fillStyle = '#9fb4c8';
  ctx.font = '13px monospace';
  ctx.fillText('Kevala-3 · Sol ' + g.sol, 16, 48);

  bar(ctx, 300, 14, 170, 20, g.battery / 100, g.battery < 25 ? '#ff5a4e' : '#7ee787', 'BATTERY', Math.round(g.battery) + '%');
  bar(ctx, 300, 38, 170, 20, g.oxygen / 100, g.oxygen < 25 ? '#ff5a4e' : '#7fd4ff', 'OXYGEN', Math.round(g.oxygen) + '%');
  bar(ctx, 490, 14, 170, 20, g.samplesCollected / CONFIG.samplesToWin, '#ffd95a', 'SAMPLES', g.samplesCollected + '/' + CONFIG.samplesToWin);
  bar(ctx, 490, 38, 170, 20, g.sitesVisited / CONFIG.sitesToWin, '#78ffaa', 'SITES', g.sitesVisited + '/' + CONFIG.sitesToWin);

  // Credits (the resource figure).
  ctx.fillStyle = 'rgba(8,10,18,0.72)';
  roundRect(ctx, 680, 10, 190, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd95a';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('CREDITS', 692, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(g.credits.toLocaleString('en-US') + ' cr', 692, 50);

  // Mission objective line.
  ctx.fillStyle = '#e8e2d0';
  ctx.font = '13px monospace';
  ctx.textAlign = 'left';
  const objective = g.phase === 'won'
    ? 'Mission complete — samples secured.'
    : g.phase === 'lost'
      ? 'Rover lost. Press R to try again.'
      : g.samplesCollected >= CONFIG.samplesToWin && g.sitesVisited >= CONFIG.sitesToWin
        ? 'All goals met — return to Lander LZ-1!'
        : '6 samples + 3 sites, then return to the lander.';
  ctx.fillText('▸ ' + objective, 890, 26);
  ctx.fillStyle = '#9fb4c8';
  ctx.fillText('A/D drive · Space hop · E scan · R restart', 890, 48);

  // Discovery log panel (right side).
  ctx.fillStyle = 'rgba(8,10,18,0.72)';
  roundRect(ctx, VIEW_W - 330, 76, 314, 210, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd95a';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', VIEW_W - 316, 98);
  ctx.fillStyle = '#d8e2ee';
  ctx.font = '12px monospace';
  const entries = g.log.slice(-9);
  entries.forEach((line, i) => {
    ctx.fillText(line, VIEW_W - 316, 120 + i * 17, 286);
  });
  if (entries.length === 0) ctx.fillText('No discoveries yet — drive east.', VIEW_W - 316, 120);

  // Minimap (bottom-left): the whole planet, sites, samples, rover.
  const mw = 260, mh = 54, mx = 16, my = VIEW_H - mh - 16;
  ctx.fillStyle = 'rgba(8,10,18,0.72)';
  roundRect(ctx, mx - 6, my - 6, mw + 12, mh + 12, 8);
  ctx.fill();
  const sx = (wx) => mx + (wx / CONFIG.worldWidth) * mw;
  ctx.fillStyle = '#7e4527';
  ctx.fillRect(mx, my, mw, mh);
  for (const site of g.world.sites) {
    ctx.fillStyle = site.visited ? '#78ffaa' : '#ffd95a';
    ctx.beginPath();
    ctx.arc(sx(site.x), my + mh / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of g.world.samples) {
    if (s.taken) continue;
    ctx.fillStyle = s.mineral.glow;
    ctx.fillRect(sx(s.x) - 1, my + mh / 2 - 6, 2, 4);
  }
  // Camera window + rover.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.strokeRect(sx(g.camX), my + 2, (VIEW_W / CONFIG.worldWidth) * mw, mh - 4);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(g.rover.x), my + mh / 2, 5, 0, Math.PI * 2);
  ctx.fill();

  // Scan button (bottom-right) while playing.
  if (g.phase === 'playing') {
    const b = buttons.scan;
    const near = g.nearestSite;
    ctx.fillStyle = near ? '#ffd95a' : 'rgba(120,128,140,0.6)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.fillStyle = '#10131c';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SCAN  [E]', b.x + b.w / 2, b.y + 26);
    if (near) {
      ctx.fillStyle = '#e8e2d0';
      ctx.font = '12px monospace';
      ctx.textAlign = 'right';
      ctx.fillText('Near: ' + near.name, b.x - 10, b.y + 26);
    }
  }
}

function overlay(ctx, title, lines, buttonLabel, buttonRect, accent) {
  ctx.fillStyle = 'rgba(6,8,16,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = accent;
  ctx.font = 'bold 44px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW_W / 2, 220);
  ctx.fillStyle = '#e8e2d0';
  ctx.font = '16px monospace';
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 280 + i * 28));
  if (buttonLabel) {
    ctx.fillStyle = accent;
    roundRect(ctx, buttonRect.x, buttonRect.y, buttonRect.w, buttonRect.h, 10);
    ctx.fill();
    ctx.fillStyle = '#10131c';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(buttonLabel, VIEW_W / 2, buttonRect.y + 36);
  }
}

export function render(ctx, game, time) {
  const camX = game.camX;
  drawSky(ctx, time);
  drawMountains(ctx, camX);
  drawTerrain(ctx, game.world, camX);
  drawLander(ctx, game.world, camX);
  for (const site of game.world.sites) {
    if (site.key !== 'lander') drawSite(ctx, site, camX, time);
  }
  for (const s of game.world.samples) drawSample(ctx, s, camX, time);
  drawRover(ctx, game.rover, camX, time);
  drawHud(ctx, game);

  if (game.phase === 'title') {
    overlay(ctx, 'DUSTLINE ROVER', [
      'A surface exploration game on planet Kevala-3.',
      'Drive the rover, collect ' + CONFIG.samplesToWin + ' mineral samples,',
      'visit ' + CONFIG.sitesToWin + ' named sites, and make it back to the lander',
      'before your battery or oxygen runs out.',
      '',
      'A / D or arrows — drive      Space — hop      E — scan a site',
      'Click Start or press Enter.',
    ], 'START MISSION', buttons.start, '#ffd95a');
  } else if (game.phase === 'won') {
    overlay(ctx, 'MISSION COMPLETE', [
      'The rover is home. ' + game.samplesCollected + ' samples secured, ' + game.sitesVisited + ' sites charted,',
      game.credits.toLocaleString('en-US') + ' credits of minerals in the hold.',
      'Kevala-3 is mapped — and it paid for the trip.',
      '',
      'Press R or click below to run it again.',
    ], 'DRIVE AGAIN', buttons.again, '#78ffaa');
  } else if (game.phase === 'lost') {
    overlay(ctx, game.lostReason === 'oxygen' ? 'OUT OF OXYGEN' : 'BATTERY DEAD', [
      game.lostReason === 'oxygen'
        ? 'The rover\'s tanks ran dry out on the dust.'
        : 'The rover went dark a long way from home.',
      game.samplesCollected + ' samples and ' + game.sitesVisited + ' sites were logged before it stopped.',
      '',
      'Press R or click below to try again.',
    ], 'TRY AGAIN', buttons.again, '#ff5a4e');
  }
}
