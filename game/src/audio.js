// Dustline Rover — tiny synthesized sounds, no audio files.
// Everything is a WebAudio oscillator blip, so the game stays fully offline.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function blip(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    collect() { blip(660, 0.14, 'sine', 0.12, 990); },
    discover() { blip(392, 0.22, 'triangle', 0.14, 784); setTimeout(() => blip(523, 0.26, 'triangle', 0.12, 1046), 90); },
    scan() { blip(880, 0.1, 'square', 0.05, 440); },
    hop() { blip(220, 0.12, 'sine', 0.08, 330); },
    win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'triangle', 0.13), i * 130)); },
    lose() { blip(330, 0.5, 'sawtooth', 0.08, 110); },
    click() { blip(520, 0.06, 'sine', 0.08); },
  };
}
