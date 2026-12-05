// Dustline Rover — configuration: world size, rover physics, resources, sites.
// All tuning lives here so the rest of the game reads plain numbers.

export const CONFIG = {
  // World: a side-on slice of planet Kevala-3, 4200 px wide, terrain drawn from noise.
  worldWidth: 4200,
  worldHeight: 720,
  groundBase: 520, // mean surface height (y, px from top)
  groundAmp: 130, // terrain relief
  gravity: 1500, // px/s^2 pulling the rover back to the ground
  driveAccel: 900, // px/s^2 while a drive key is held
  driveMaxSpeed: 260, // px/s
  drag: 0.92, // per-frame velocity retention on the ground (applied per second)
  hopImpulse: -520, // px/s upward when hopping
  hopBatteryCost: 2.5,
  driveBatteryDrain: 0.55, // per second while driving
  idleBatteryDrain: 0.08, // per second, always
  oxygenDrain: 0.45, // per second, always
  scanBatteryCost: 1.5,
  scanRange: 190, // px: how close the rover must be to scan a site
  collectRange: 34, // px: driving over a sample collects it
  siteReachRange: 120, // px: close enough to count a site as visited
  landerRange: 110, // px: close enough to the lander to dock / win / recharge
  samplesToWin: 6,
  sitesToWin: 3,
  batteryMax: 100,
  oxygenMax: 100,
  landerRechargeRate: 12, // battery + oxygen per second while docked
  startBattery: 100,
  startOxygen: 100,
  viewWidth: 1280,
  viewHeight: 800,
};

// Mineral types the rover can pick up. Value is in credits (the resource figure).
export const MINERALS = [
  { key: 'ferrite', name: 'Ferrite', value: 12, color: '#c98a4b', glow: '#ff9a3c' },
  { key: 'heliodor', name: 'Heliodor', value: 25, color: '#e8d44d', glow: '#ffe94d' },
  { key: 'xenocrystal', name: 'Xenocrystal', value: 60, color: '#7fe7ff', glow: '#4dd8ff' },
  { key: 'frostice', name: 'Frost Ice', value: 18, color: '#bfe8ff', glow: '#d8f4ff' },
];

// Named landmarks worth reaching. Each one logs a discovery the first time the
// rover gets close, and visiting enough of them is part of the win condition.
export const SITES = [
  { key: 'lander', name: 'Lander LZ-1', x: 240, note: 'Home base. Dock here to recharge and to finish the mission.' },
  { key: 'glass-crater', name: 'Glass Crater', x: 980, note: 'A bowl of fused sand — an old impact flash-melted the dunes.' },
  { key: 'iron-ridge', name: 'Iron Ridge', x: 1750, note: 'A spine of rust-red ore. Ferrite readings off the scale.' },
  { key: 'fossil-flats', name: 'Fossil Flats', x: 2560, note: 'Ripple-marked stone. Something once swam in this dry sea.' },
  { key: 'probe-wreck', name: 'Old Probe Wreck', x: 3300, note: 'A dead survey probe, half-buried. Its beacon still blinks.' },
  { key: 'dust-sea', name: 'Dust Sea Dunes', x: 3980, note: 'The far dunes. The horizon here never stops moving.' },
];

// Flavor lines the log can draw from when a sample is collected.
export const SAMPLE_LINES = [
  'Sample secured in the cargo rack.',
  'Spectrometer confirms the assay.',
  'Bagged and tagged for the return flight.',
  'Clean cut — the drill barely complained.',
];
