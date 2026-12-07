// All sound is synthesized with WebAudio — no audio files, no network.
// A kick is a short low thump, a goal is a rising cheer of filtered noise,
// the whistle is two tones. The context is created on the first user gesture,
// so browsers never block it, and a failed context never breaks the game.
let ctx = null;
let muted = false;

function ensure() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

export function unlockSound() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

export function setMuted(value) {
  muted = value;
}

function thump() {
  const c = ensure();
  if (!c || muted) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, c.currentTime);
  osc.frequency.exponentialRampToValueAtTime(55, c.currentTime + 0.12);
  gain.gain.setValueAtTime(0.5, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.14);
  osc.connect(gain).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + 0.15);
}

function whistle(times) {
  const c = ensure();
  if (!c || muted) return;
  for (let i = 0; i < times; i += 1) {
    const start = c.currentTime + i * 0.35;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2350, start);
    osc.frequency.setValueAtTime(2100, start + 0.08);
    osc.frequency.setValueAtTime(2350, start + 0.16);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
    gain.gain.setValueAtTime(0.12, start + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
    osc.connect(gain).connect(c.destination);
    osc.start(start);
    osc.stop(start + 0.32);
  }
}

function cheer() {
  // Filtered noise for the crowd, plus a little rising chord underneath it.
  const c = ensure();
  if (!c || muted) return;
  const length = Math.floor(c.sampleRate * 1.6);
  const buffer = c.createBuffer(1, length, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }
  const noise = c.createBufferSource();
  noise.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(600, c.currentTime);
  filter.frequency.linearRampToValueAtTime(1400, c.currentTime + 0.4);
  filter.frequency.linearRampToValueAtTime(700, c.currentTime + 1.5);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.35, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 1.6);
  noise.connect(filter).connect(gain).connect(c.destination);
  noise.start();
  // A little rising chord under the crowd.
  const notes = [523.25, 659.25, 783.99];
  notes.forEach((freq, i) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, c.currentTime + i * 0.08);
    g.gain.exponentialRampToValueAtTime(0.1, c.currentTime + i * 0.08 + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 1.2);
    osc.connect(g).connect(c.destination);
    osc.start(c.currentTime + i * 0.08);
    osc.stop(c.currentTime + 1.25);
  });
}

export const sound = {
  kick: thump,
  goal: cheer,
  whistle: () => whistle(1),
  fullTime: () => whistle(3),
};
