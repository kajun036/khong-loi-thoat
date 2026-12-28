// Âm thanh tổng hợp bằng Web Audio — không cần tệp âm thanh bên ngoài.
export function createSound(isEnabled) {
  let ac = null, master = null, lastTick = 0;
  const ensure = () => {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ac = new AC(); master = ac.createGain(); master.gain.value = 0.24; master.connect(ac.destination); } catch { ac = null; }
    return ac;
  };
  const tone = (freq, dur = 0.08, type = 'sine', gain = 0.5, delay = 0, slideTo = null) => {
    if (!ac) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.03);
  };
  const noise = (dur = 0.2, gain = 0.4, freq = 900, delay = 0, q = 0.8) => {
    if (!ac) return;
    const t = ac.currentTime + delay, len = Math.max(1, Math.floor(ac.sampleRate * dur)), buf = ac.createBuffer(1, len, ac.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
    const src = ac.createBufferSource(); src.buffer = buf;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ac.createGain(); g.gain.value = gain;
    src.connect(f); f.connect(g); g.connect(master); src.start(t);
  };
  const seq = (notes, type = 'triangle', gain = 0.4, step = 0.09) => notes.forEach((f, i) => tone(f, step * 1.7, type, gain, i * step));

  return (name, arg) => {
    if (!isEnabled()) return;
    if (!ensure()) return;
    const now = performance.now();
    switch (name) {
      case 'tick': if (now - lastTick < 38) return; lastTick = now; tone(660 + Math.random() * 120, 0.035, 'square', 0.16); break;
      case 'click': tone(420, 0.055, 'triangle', 0.4); break;
      case 'ding': tone(880, 0.16, 'triangle', 0.42); tone(1320, 0.24, 'triangle', 0.32, 0.09); break;
      case 'bell': tone(1568, 0.35, 'sine', 0.32); tone(2093, 0.28, 'sine', 0.18, 0.05); break;
      case 'buzz': tone(150, 0.2, 'sawtooth', 0.28, 0, 110); break;
      case 'pop': tone(520, 0.09, 'sine', 0.5, 0, 130); noise(0.05, 0.25, 1800); break;
      case 'whoosh': noise(0.28, 0.35, 1000, 0, 0.5); break;
      case 'slide': noise(0.16, 0.28, 2400, 0, 1.2); break;
      case 'flip': tone(620, 0.05, 'triangle', 0.35, 0, 900); noise(0.05, 0.2, 2600); break;
      case 'cheer': seq([523, 659, 784, 1047, 1319], 'triangle', 0.36, 0.085); noise(0.5, 0.18, 1800, 0.05, 0.4); break;
      case 'win': seq([523, 659, 784, 1047], 'triangle', 0.38, 0.09); break;
      case 'drum': tone(95, 0.16, 'sine', 0.85, 0, 55); noise(0.08, 0.35, 260); break;
      case 'thunder': noise(0.9, 0.8, 170, 0, 0.5); tone(55, 0.7, 'sawtooth', 0.28, 0.05, 34); break;
      case 'rumble': noise(0.7, 0.5, 90, 0, 0.6); tone(48, 0.6, 'sine', 0.6, 0.05, 36); break;
      case 'boom': tone(85, 0.35, 'sine', 0.85, 0, 38); noise(0.45, 0.55, 500, 0, 0.5); break;
      case 'dice': for (let i = 0; i < 5; i++) noise(0.05, 0.35, 1400 + i * 150, i * 0.05, 2); break;
      case 'rattle': for (let i = 0; i < 8; i++) noise(0.04, 0.3, 2000 + Math.random() * 800, i * 0.08, 2); break;
      case 'crank': for (let i = 0; i < 7; i++) tone(180 + (i % 2) * 40, 0.045, 'square', 0.22, i * 0.11); break;
      case 'roll': noise(0.5, 0.2, 300, 0, 0.7); break;
      case 'piano': tone(440, 0.2, 'triangle', 0.3); break;
      case 'type': noise(0.025, 0.28, 2600 + Math.random() * 800, 0, 2); break;
      case 'paper': noise(0.2, 0.3, 3000, 0, 0.8); break;
      case 'pluck': tone(500, 0.07, 'triangle', 0.35, 0, 900); break;
      case 'splash': noise(0.35, 0.45, 700, 0, 0.5); tone(280, 0.15, 'sine', 0.3, 0, 120); break;
      case 'wave': noise(0.9, 0.5, 550, 0, 0.4); noise(0.7, 0.35, 900, 0.3, 0.4); break;
      case 'water': for (let i = 0; i < 4; i++) tone(700 + i * 130, 0.07, 'sine', 0.25, i * 0.08, 420); break;
      case 'rain': noise(0.7, 0.35, 3800, 0, 0.4); break;
      case 'magic': seq([1047, 1319, 1568, 2093], 'sine', 0.3, 0.055); break;
      case 'sparkle': seq([1568, 2093, 2637], 'sine', 0.24, 0.06); break;
      case 'chime': seq([784, 1047, 1319], 'sine', 0.3, 0.14); break;
      case 'music': seq([523, 659, 784, 659], 'triangle', 0.26, 0.11); break;
      case 'whistle': tone(1900, 0.16, 'sine', 0.3, 0, 2300); break;
      case 'horn': tone(330, 0.3, 'sawtooth', 0.22); tone(415, 0.3, 'sawtooth', 0.18, 0.02); break;
      case 'go': tone(800, 0.12, 'square', 0.4); tone(1200, 0.16, 'square', 0.3, 0.1); break;
      case 'hit': tone(220, 0.08, 'square', 0.35, 0, 90); noise(0.06, 0.3, 900); break;
      case 'bonk': tone(180, 0.12, 'sine', 0.65, 0, 70); noise(0.05, 0.3, 600); break;
      case 'squeak': tone(1200, 0.08, 'sine', 0.3, 0, 1700); tone(1400, 0.07, 'sine', 0.25, 0.09, 1000); break;
      case 'boing': tone(240, 0.22, 'sine', 0.45, 0, 720); break;
      case 'pull': tone(300, 0.25, 'sawtooth', 0.22, 0, 560); break;
      case 'zing': tone(1500, 0.15, 'sine', 0.3, 0, 500); break;
      case 'twang': noise(0.18, 0.4, 1900, 0, 1.5); tone(160, 0.25, 'triangle', 0.4, 0, 80); break;
      case 'clack': noise(0.04, 0.45, 2600, 0, 2.5); tone(700, 0.04, 'square', 0.25); break;
      case 'strike': noise(0.4, 0.55, 800, 0, 0.5); for (let i = 0; i < 4; i++) noise(0.05, 0.35, 2200, 0.08 + i * 0.05, 2); break;
      case 'gust': noise(0.5, 0.4, 500, 0, 0.4); tone(240, 0.45, 'sine', 0.18, 0.02, 580); break;
      case 'wind': noise(0.1, 0.18, 700, 0, 0.4); break;
      case 'blow': noise(0.25, 0.24, 600, 0, 0.4); break;
      case 'bump': tone(300, 0.06, 'sine', 0.4, 0, 520); noise(0.04, 0.25, 1600); break;
      case 'hop': tone(360, 0.07, 'sine', 0.35, 0, 620); break;
      case 'ribbit': tone(190, 0.08, 'square', 0.25, 0, 150); tone(230, 0.08, 'square', 0.25, 0.1, 170); break;
      case 'step': tone(150, 0.06, 'triangle', 0.4, 0, 110); noise(0.04, 0.2, 500); break;
      case 'land': tone(170, 0.14, 'sine', 0.5, 0, 80); noise(0.1, 0.25, 400); break;
      case 'launch': noise(0.6, 0.4, 500, 0, 0.5); tone(180, 0.55, 'sawtooth', 0.22, 0, 620); break;
      case 'sand': noise(0.25, 0.35, 1200, 0, 0.5); break;
      case 'ice': tone(1500, 0.12, 'sine', 0.25, 0, 2100); noise(0.12, 0.25, 3800, 0.05, 2); break;
      case 'glass': tone(1200, 0.12, 'sine', 0.25); tone(1700, 0.12, 'sine', 0.2, 0.06); break;
      case 'creak': tone(170, 0.35, 'sawtooth', 0.16, 0, 260); break;
      case 'lever': noise(0.1, 0.35, 900, 0, 1); tone(180, 0.18, 'square', 0.28, 0.08, 90); break;
      case 'flap': for (let i = 0; i < 5; i++) noise(0.07, 0.3, 600 + i * 60, i * 0.2, 0.6); break;
      case 'circus': seq([392, 523, 659, 784, 659, 523], 'square', 0.2, 0.07); break;
      case 'trip': tone(260, 0.3, 'sawtooth', 0.3, 0, 70); noise(0.15, 0.3, 700); break;
      case 'clock': tone(1800, 0.03, 'square', 0.2); break;
      case 'thud': tone(120, 0.1, 'sine', 0.6, 0, 60); noise(0.05, 0.3, 500); break;
      case 'scratch': noise(0.045, 0.22, 3200 + Math.random() * 900, 0, 1.4); break;
      case 'shuffle': noise(0.35, 0.3, 1700, 0, 0.6); break;
      case 'ring': tone(980, 0.22, 'sine', 0.3); tone(1220, 0.22, 'sine', 0.28, 0.24); break;
      case 'gong': tone(160, 0.7, 'triangle', 0.5); tone(242, 0.5, 'sine', 0.25, 0.02); break;
      default: tone(520, 0.05, 'triangle', 0.25);
    }
  };
}
