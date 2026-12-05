// Dustline Rover — keyboard and mouse input.
// Keys: A/D or arrows drive, Space hops, E scans a nearby site, R restarts,
// Enter starts from the title screen. Mouse: click the on-screen buttons
// (Start, Scan, Restart) and the minimap to nudge the camera.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    left: false,
    right: false,
    hop: false, // edge-triggered: true only on the frame the key went down
    scan: false, // edge-triggered
    restart: false, // edge-triggered
    confirm: false, // edge-triggered (Enter)
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
  };

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'hop', ArrowUp: 'hop', KeyW: 'hop',
    KeyE: 'scan',
    KeyR: 'restart',
    Enter: 'confirm',
  };

  function press(action) {
    if (action === 'left') state.left = true;
    if (action === 'right') state.right = true;
    if (action === 'hop') state.hop = true;
    if (action === 'scan') state.scan = true;
    if (action === 'restart') state.restart = true;
    if (action === 'confirm') state.confirm = true;
  }

  function release(action) {
    if (action === 'left') state.left = false;
    if (action === 'right') state.right = false;
  }

  window.addEventListener('keydown', (e) => {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp'].includes(e.code)) e.preventDefault();
    if (!e.repeat) press(action);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    const action = KEYMAP[e.code];
    if (action) release(action);
    keys.delete(e.code);
  });

  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    state.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    state.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    state.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    state.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    state.mouse.clicked = true;
    state.mouse.clickX = state.mouse.x;
    state.mouse.clickY = state.mouse.y;
  });

  // Call once per frame after the game has read the edge-triggered flags.
  state.endFrame = () => {
    state.hop = false;
    state.scan = false;
    state.restart = false;
    state.confirm = false;
    state.mouse.clicked = false;
  };

  return state;
}
