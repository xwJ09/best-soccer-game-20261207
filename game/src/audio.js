// Synthesised WebAudio sounds — no audio files, no network.
// Kick thump, referee whistle, goal cheer (rising arpeggio).
let ctx = null;
function audioCtx() {
  if (ctx) return ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    ctx = null;
  }
  return ctx;
}

function blip(freq, dur, type = 'sine', gain = 0.12, when = 0) {
  const ac = audioCtx();
  if (!ac) return;
  const t = ac.currentTime + when;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export function playKick(power = 0.5) {
  blip(140 + power * 80, 0.09, 'triangle', 0.16);
}

export function playWhistle() {
  blip(2350, 0.14, 'square', 0.05);
  blip(2350, 0.2, 'square', 0.05, 0.18);
}

export function playGoal() {
  [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.22, 'sine', 0.12, i * 0.09));
}

export function playSave() {
  blip(320, 0.12, 'sawtooth', 0.06);
  blip(210, 0.16, 'sawtooth', 0.06, 0.08);
}
