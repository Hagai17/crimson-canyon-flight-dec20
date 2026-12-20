// Procedural WebAudio: radial-engine putter tied to throttle, wind rush with airspeed,
// ring chimes, stall horn, touchdown thump and a little banjo-pluck victory figure.
// Everything is synthesised — no audio files, nothing to load.
export function createAudio() {
  let ctx = null, engine = null, engineGain = null, wind = null, windGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 62;
    const engineFilter = ctx.createBiquadFilter(); engineFilter.type = 'lowpass'; engineFilter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(engineFilter).connect(engineGain).connect(ctx.destination); engine.start();
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    let seed = 12345;
    for (let i = 0; i < data.length; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; data[i] = seed / 0x40000000 - 1; }
    wind = ctx.createBufferSource(); wind.buffer = noise; wind.loop = true;
    const windFilter = ctx.createBiquadFilter(); windFilter.type = 'bandpass'; windFilter.frequency.value = 900;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    wind.connect(windFilter).connect(windGain).connect(ctx.destination); wind.start();
    return true;
  }
  function tone(freq, at, dur, type = 'sine', gain = 0.16) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime + at);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(ctx.currentTime + at); osc.stop(ctx.currentTime + at + dur + 0.02);
  }
  return {
    unlock: ensure,
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; if (windGain) windGain.gain.value = 0; return muted; },
    get muted() { return muted; },
    /** Per-frame engine/wind levels from throttle and airspeed. */
    update(plane) {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      engine.frequency.setTargetAtTime(48 + plane.throttle * 74 + (plane.boosting ? 18 : 0), t, 0.08);
      engineGain.gain.setTargetAtTime(0.028 + plane.throttle * 0.05, t, 0.1);
      windGain.gain.setTargetAtTime(Math.min(0.09, plane.speed / 1600), t, 0.15);
    },
    ring(centre) { tone(centre ? 1318 : 1046, 0, 0.34, 'triangle', 0.2); tone(centre ? 1975 : 1568, 0.07, 0.4, 'triangle', 0.16); },
    nearMiss() { tone(392, 0, 0.18, 'square', 0.07); tone(330, 0.12, 0.22, 'square', 0.07); },
    stallHorn() { tone(740, 0, 0.22, 'square', 0.06); },
    thump() { tone(68, 0, 0.3, 'sine', 0.3); },
    scrape() { tone(180, 0, 0.25, 'sawtooth', 0.12); tone(120, 0.05, 0.3, 'sawtooth', 0.1); },
    victory() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.42, 'triangle', 0.18)); },
    crash() { tone(52, 0, 0.7, 'sine', 0.34); tone(96, 0.03, 0.5, 'sawtooth', 0.14); },
  };
}
