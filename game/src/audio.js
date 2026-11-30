// audio.js — every sound is synthesized with WebAudio: no audio files,
// no network, nothing copyrighted. A thud for hits, a swipe for whiffs,
// a meow for the cat, a bark for the dog, and a bell for the round.
// The context is created on the first key press (browsers block audio
// before any user gesture) and stays silent in screenshot mode.

export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  /** Call from any user gesture so the browser unlocks audio. */
  function unlock() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freqStart, freqEnd, duration, type, gainValue, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + duration);
    gain.gain.setValueAtTime(gainValue, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noiseBurst(duration, gainValue, lowFreq) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq;
    const gain = ctx.createGain();
    gain.gain.value = gainValue;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  }

  return {
    unlock,
    setMuted(value) { muted = value; },
    /** A fist/paw landing: low thud + noise snap. */
    hit(heavy) {
      noiseBurst(heavy ? 0.16 : 0.09, heavy ? 0.5 : 0.32, heavy ? 700 : 1200);
      tone(heavy ? 130 : 180, 55, heavy ? 0.2 : 0.12, 'sine', 0.5);
    },
    /** A paw cutting air: quick filtered whoosh. */
    swipe() {
      noiseBurst(0.08, 0.14, 2600);
    },
    /** The cat's meow: a rising-then-falling sine chirp. */
    meow() {
      tone(620, 940, 0.16, 'sine', 0.22);
      tone(940, 420, 0.22, 'sine', 0.2, 0.15);
    },
    /** The dog's bark: two short square blips. */
    bark() {
      tone(210, 140, 0.09, 'square', 0.22);
      tone(190, 120, 0.1, 'square', 0.2, 0.12);
    },
    /** The round bell: a bright double ring. */
    bell() {
      tone(880, 880, 0.5, 'sine', 0.3);
      tone(1318, 1318, 0.4, 'sine', 0.18, 0.02);
    },
    /** The KO sting: a low falling note. */
    ko() {
      tone(320, 70, 0.7, 'sawtooth', 0.22);
      noiseBurst(0.4, 0.25, 500);
    },
    /** A block: a short metallic tick. */
    block() {
      tone(1200, 900, 0.06, 'triangle', 0.25);
    },
  };
}
