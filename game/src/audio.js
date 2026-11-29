// audio.js — synthesized sound effects, no audio files and no network.
// A tiny WebAudio kit: thump for hits, tick for blocks, whoosh for the
// special, a low boom for the KO, and short jingles for round and win.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, gain, lowpass) {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t);
  }

  const sfx = {
    hit() { noise(0.12, 0.5, 900); tone(160, 0.12, 'square', 0.25, 60); },
    block() { tone(420, 0.07, 'square', 0.15, 300); noise(0.05, 0.15, 2400); },
    special() { noise(0.35, 0.3, 1600); tone(220, 0.3, 'sawtooth', 0.12, 660); },
    ko() { noise(0.5, 0.6, 500); tone(90, 0.5, 'sine', 0.5, 35); },
    round() { tone(523, 0.12, 'triangle', 0.25); setTimeout(() => tone(659, 0.12, 'triangle', 0.25), 130); },
    fight() { tone(784, 0.18, 'triangle', 0.3); tone(1046, 0.25, 'triangle', 0.25); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.25), i * 140));
    },
    select() { tone(880, 0.08, 'triangle', 0.2); },
  };

  return {
    play(name) { if (sfx[name]) sfx[name](); },
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } },
  };
}
