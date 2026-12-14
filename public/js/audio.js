// Fully synthesised fairy-tale music (WebAudio, no files): music-box melody, harp arpeggios, soft string pad.
// The mood follows the story page. Starts only after a user tap (browser rule).
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const rnd = (a, b) => a + Math.random() * (b - a);
const clampI = (v, a, b) => Math.max(a, Math.min(b, v));
const pickOf = (a) => a[(Math.random() * a.length) | 0];

// chord = semitone offsets from the root; scale = melody notes
const MOODS = {
  wonder:    { root: 62, bpm: 70, scale: [0, 2, 4, 6, 7, 9, 11], prog: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], mel: 0.7, harp: 1, pad: 0.6 },   // lydian sparkle
  tender:    { root: 57, bpm: 56, scale: [0, 2, 3, 5, 7, 8, 10], prog: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]], mel: 0.5, harp: 0.9, pad: 0.8 },
  adventure: { root: 60, bpm: 92, scale: [0, 2, 4, 5, 7, 9, 10], prog: [[0, 4, 7], [10, 14, 17], [5, 9, 12], [7, 10, 14]], mel: 0.85, harp: 1.1, pad: 0.5 },
  mystery:   { root: 58, bpm: 62, scale: [0, 2, 3, 5, 7, 9, 10], prog: [[0, 3, 7], [5, 8, 12], [0, 3, 7], [7, 10, 14]], mel: 0.45, harp: 0.8, pad: 0.9 },
  sleepy:    { root: 55, bpm: 46, scale: [0, 2, 4, 7, 9], prog: [[0, 4, 7], [5, 9, 12], [0, 4, 7], [7, 11, 14]], mel: 0.3, harp: 0.6, pad: 1 },
};

// Selectable pieces. Each one is a genuinely different tune: its own key, mode, meter, tempo, chords, instruments and rhythm.
// Every melody note is drawn from the pentatonic of the chord sounding at that moment, so nothing clashes.
const TRIAD = { M: [0, 4, 7], m: [0, 3, 7] }, PENT = { M: [0, 2, 4, 7, 9], m: [0, 3, 5, 7, 10] };
const CT = { M: [0, 2, 3, 5], m: [0, 1, 3, 5] };         // indexes of chord tones inside the melody pool
const MOODT = { wonder: 1, tender: 0.93, adventure: 1.08, mystery: 0.95, sleepy: 0.82 };
export const STYLES = {
  musicbox: { name: 'Music box waltz', desc: '3/4 · tinkling bells over rolling harp', kind: 'musicbox', root: 62, steps: 6, step: 0.43, prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M']], melUp: 12, rhy: [[0, 2, 4], [0, 3, 4], [1, 2, 4], [0, 4]], mel: 0.9, padWave: 'sine', partials: [[1, 1], [2, 0.28], [3, 0.1], [4, 0.05]] },
  folk:     { name: 'Folk lullaby', desc: '6/8 · plucked guitar with a soft flute tune', kind: 'folk', root: 55, steps: 6, step: 0.3, prog: [[0, 'M'], [7, 'M'], [9, 'm'], [5, 'M'], [0, 'M'], [5, 'M'], [7, 'M'], [0, 'M']], melUp: 12, rhy: [[0, 1.5, 3, 4], [0, 3, 4.5], [0, 2, 3, 5], [1.5, 3, 4]], mel: 1, padWave: 'triangle', partials: [[1, 1], [2, 0.3]] },
  march:    { name: 'Adventure trail', desc: '4/4 · bouncy pizzicato, woodblock and flute', kind: 'march', root: 60, steps: 8, step: 0.25, prog: [[0, 'M'], [0, 'M'], [5, 'M'], [7, 'M'], [0, 'M'], [9, 'm'], [5, 'M'], [7, 'M']], melUp: 12, rhy: [[0, 2, 3, 4, 6], [0, 1, 2, 4, 5], [0, 3, 4, 6, 7], [0, 2, 4, 6]], mel: 1, padWave: 'triangle', partials: [[1, 1], [2, 0.3], [3, 0.08]] },
  ambient:  { name: 'Floating dream', desc: 'No beat · slow glowing chords and drifting bells', kind: 'ambient', root: 60, steps: 1, step: 9, prog: [[0, 'M'], [2, 'M'], [7, 'M'], [9, 'm']], melUp: 12, rhy: [[0]], mel: 0.5, padWave: 'sine', partials: [[1, 1], [2, 0.2], [4, 0.04]] },
  mystery:  { name: 'Moonlit mystery', desc: 'Minor key · hushed celesta pattern over a deep drone', kind: 'mystery', root: 57, steps: 8, step: 0.46, prog: [[0, 'm'], [5, 'm'], [8, 'M'], [7, 'M']], melUp: 12, rhy: [[0]], mel: 0, padWave: 'triangle', partials: [[1, 1], [2, 0.4], [4, 0.12]] },
};

export class Music {
  constructor() { this.ctx = null; this.on = true; this.mood = 'wonder'; this.bar = 0; this.next = 0; this.timer = null; this.voices = 0; this.motif = []; this.style = 'musicbox'; }
  get ready() { return !!this.ctx; }

  async start() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const c = (this.ctx = new AC({ latencyHint: 'playback' }));
      this.master = c.createGain(); this.master.gain.value = 0;
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
      this.master.connect(comp); comp.connect(c.destination);
      this.rev = c.createConvolver(); this.rev.buffer = this.impulse(3.6, 2.2);
      const rg = c.createGain(); rg.gain.value = 0.85; this.rev.connect(rg); rg.connect(this.master);
      this.dry = c.createGain(); this.dry.gain.value = 0.8; this.dry.connect(this.master);
      this.send = c.createGain(); this.send.gain.value = 0.7; this.send.connect(this.rev);
      this.delay = c.createDelay(1.5); this.delay.delayTime.value = 0.43;
      const fb = c.createGain(); fb.gain.value = 0.33; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
      this.delay.connect(lp); lp.connect(fb); fb.connect(this.delay); lp.connect(this.send);
      this.noise = this.noiseBuf(1.5);
      document.addEventListener('visibilitychange', () => { if (document.hidden) c.suspend(); else if (this.on) c.resume(); });
    }
    await this.ctx.resume().catch(() => {});
    if (this.on) { this.master.gain.cancelScheduledValues(0); this.master.gain.setTargetAtTime(0.85, this.ctx.currentTime, 1.2); }
    if (!this.timer) { this.next = this.ctx.currentTime + 0.2; this.timer = setInterval(() => this.tick(), 120); }
  }
  setOn(on) {
    this.on = on; if (!this.ctx) return;
    this.master.gain.cancelScheduledValues(0); this.master.gain.setTargetAtTime(on ? 0.85 : 0, this.ctx.currentTime, 0.4);
    if (on) this.ctx.resume();
  }
  setMood(m) { if (MOODS[m]) this.mood = m; }
  setStyle(k) { if (STYLES[k]) { this.style = k; this.phrase = null; this.seed = []; this.bar = 0; } }
  preview() {            // restart the sequencer now so a newly chosen style is heard straight away
    if (!this.ctx) return; this.bar = 0; this.next = this.ctx.currentTime + 0.1;
  }

  impulse(sec, decay) {
    const c = this.ctx, n = c.sampleRate * sec, b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return b;
  }
  noiseBuf(sec) { const c = this.ctx, b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }

  // ----- instruments
  bell(m, t, v = 0.2, len = 1.8) {          // music-box / celesta
    const c = this.ctx, f = mtof(m), g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    STYLES[this.style].partials.forEach(([k, a], i) => {
      const o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.value = f * k; og.gain.value = a;
      if (i > 1) og.gain.setValueAtTime(a, t), og.gain.exponentialRampToValueAtTime(0.0005, t + len * 0.25);
      o.connect(og); og.connect(g); o.start(t); o.stop(t + len + 0.1);
    });
    g.connect(this.dry); g.connect(this.send); g.connect(this.delay);
  }
  harp(m, t, v = 0.14) {                    // soft plucked string
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = mtof(m); o2.frequency.value = mtof(m) * 2;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(500, t + 1.4);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + 1.9);
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(this.dry); g.connect(this.send);
    o.start(t); o2.start(t); o.stop(t + 2); o2.stop(t + 2);
  }
  pad(notes, t, len, v = 0.05) {            // warm strings
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = STYLES[this.style].padWave === 'sawtooth' ? 900 : 1500; lp.Q.value = 0.4;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + len * 0.45); g.gain.linearRampToValueAtTime(0.0001, t + len * 1.35);
    lp.connect(g); g.connect(this.dry); g.connect(this.send);
    for (const m of notes) for (const det of [-6, 6]) { const o = c.createOscillator(); o.type = STYLES[this.style].padWave; o.frequency.value = mtof(m); o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + len * 1.4); }
  }

  flute(m, t, len = 1, v = 0.1) {
    const c = this.ctx, f = mtof(m), g = c.createGain(), o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    o.type = 'sine'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2; g2.gain.value = 0.1;
    lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.005, t + Math.min(0.5, len)); lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.08); g.gain.setValueAtTime(v * 0.9, t + Math.max(0.1, len - 0.15)); g.gain.exponentialRampToValueAtTime(0.0005, t + len + 0.25);
    o.connect(g); o2.connect(g2); g2.connect(g);
    const n = c.createBufferSource(), bp = c.createBiquadFilter(), ng = c.createGain(); n.buffer = this.noise; bp.type = 'bandpass'; bp.frequency.value = Math.min(6000, f * 3); bp.Q.value = 2; ng.gain.value = 0.18; n.connect(bp); bp.connect(ng); ng.connect(g);
    g.connect(this.dry); g.connect(this.send);
    [o, o2, lfo].forEach((x) => { x.start(t); x.stop(t + len + 0.35); }); n.start(t, 0, len + 0.3);
  }
  pluck(m, t, v = 0.12, len = 0.8, bright = 2600) {   // guitar / pizzicato
    const c = this.ctx, f = mtof(m), o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(bright, t); lp.frequency.exponentialRampToValueAtTime(350, t + len * 0.7);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(this.dry); g.connect(this.send);
    o.start(t); o2.start(t); o.stop(t + len + 0.1); o2.stop(t + len + 0.1);
  }
  tone(m, t, len, v = 0.08) {               // deep sustained sine (drone / bass)
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = mtof(m);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(1.5, len * 0.3)); g.gain.linearRampToValueAtTime(0.0001, t + len * 1.2);
    o.connect(g); g.connect(this.dry); o.start(t); o.stop(t + len * 1.25);
  }
  shaker(t, v = 0.03) {
    const c = this.ctx, s = c.createBufferSource(), hp = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; hp.type = 'highpass'; hp.frequency.value = 6500;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.09);
    s.connect(hp); hp.connect(g); g.connect(this.dry); s.start(t, rnd(0, 0.5), 0.12);
  }
  wood(t, v = 0.07) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(1050, t); o.frequency.exponentialRampToValueAtTime(700, t + 0.05);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.09);
    o.connect(g); g.connect(this.dry); g.connect(this.send); o.start(t); o.stop(t + 0.12);
  }

  // ----- sequencer: each style plays its own pattern over its own chord loop
  tick() {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    while (this.next < c.currentTime + 0.5) { const S = STYLES[this.style]; this.playBar(this.next); this.next += (S.steps * S.step) / (MOODT[this.mood] || 1); this.bar++; }
  }
  makePhrase(S) {
    const bars = [0, 1, 2, 3].map((k) => {
      const rhythm = pickOf(S.rhy); let prev = 0;
      return rhythm.map((st, j) => {
        const nxt = rhythm[j + 1] ?? S.steps;
        return { st, l: nxt - st, tone: j === 0 || (k === 3 && j === rhythm.length - 1), step: pickOf([-2, -1, 1, 2]) };
      });
    });
    return bars;
  }
  // phrase = list of bars, each a list of {st, l, tone, step}; indices are resolved against the sounding chord every time
  melody(t, st, ch, S, play) {
    if (!this.phrase || this.bar % 8 === 0) this.phrase = this.makePhrase(S);
    const pos = this.bar % 8, src = this.phrase[pos % 4]; if (!src || Math.random() > S.mel + 0.12) return;
    const pool = PENT[ch.q].concat(PENT[ch.q].slice(0, 2).map((n) => n + 12)); let prev = pickOf(CT[ch.q]);
    this.seed = this.seed || [];
    src.forEach((n, j) => {
      const key = (pos % 4) * 8 + j; if (pos < 4 || this.seed[key] === undefined) this.seed[key] = n.tone ? pickOf(CT[ch.q]) : clampI(prev + n.step, 0, pool.length - 1);
      let i = this.seed[key]; if (pos === 7 && j === src.length - 1) i = 0;     // the second statement ends by coming home
      i = clampI(i, 0, pool.length - 1); prev = i;
      play(ch.r + S.melUp + pool[i], t + n.st * st, n.l * st);
    });
  }
  playBar(t) {
    const S = STYLES[this.style], st = S.step / (MOODT[this.mood] || 1), ci = S.prog[this.bar % S.prog.length];
    const ch = { r: S.root + ((ci[0] + 5) % 12) - 5, q: ci[1] }, T = TRIAD[ch.q], pent = PENT[ch.q];
    const R = ch.r, bar = S.steps * st;
    if (S.kind === 'musicbox') {
      this.pad(T.map((o) => R - 12 + o).concat(R - 24), t, bar, 0.03);
      [-12, T[1], T[2], 12, T[2], T[1]].forEach((o, i) => this.harp(R + o, t + i * st, i === 0 ? 0.15 : 0.09));
      this.melody(t, st, ch, S, (m, tt) => this.bell(m, tt, 0.11 + Math.random() * 0.05, 2.4));
      if (Math.random() < 0.2) this.bell(R + 24 + pickOf(pent), t + rnd(1, 5) * st, 0.045, 3);
    } else if (S.kind === 'folk') {
      this.pluck(R - 12, t, 0.17, 1.2, 1800); this.pluck(R - 12 + T[2], t + 3 * st, 0.12, 1, 1800);
      [1, 2, 4, 5].forEach((k, i) => this.pluck(R + T[[1, 2, 1, 2][i] % 3] - (i > 1 ? 0 : 0), t + k * st, 0.085, 0.9, 2400));
      if (this.bar % 4 === 0) this.pad(T.map((o) => R - 12 + o), t, bar * 4, 0.018);
      this.melody(t, st, ch, S, (m, tt, len) => this.flute(m, tt, Math.max(0.35, len * 0.95), 0.1));
    } else if (S.kind === 'march') {
      [0, 2, 4, 6].forEach((k, i) => this.pluck(R - 12 + (i % 2 ? T[2] : 0), t + k * st, 0.17, 0.3, 1500));
      [1, 3, 5, 7].forEach((k, i) => this.pluck(R + [T[1], T[2], 12, T[2]][i], t + k * st, 0.08, 0.35, 3000));
      [2, 6].forEach((k) => this.wood(t + k * st, 0.06)); for (let k = 0; k < 8; k++) this.shaker(t + k * st, k % 2 ? 0.028 : 0.018);
      this.melody(t, st, ch, S, (m, tt, len) => this.flute(m, tt, Math.max(0.2, len * 0.8), 0.105));
    } else if (S.kind === 'ambient') {
      this.pad(T.map((o) => R - 12 + o).concat(R - 24), t, bar, 0.05); this.pad(T.map((o) => R + o), t + bar * 0.1, bar, 0.022);
      this.tone(R - 24, t, bar, 0.07);
      const n = pickOf([2, 3, 3, 4]); for (let i = 0; i < n; i++) this.bell(R + 12 + pickOf(pent) + pickOf([0, 12, 12]), t + rnd(0.5, 8) , 0.06, 4.5);
      if (Math.random() < 0.45) this.flute(R + 12 + pickOf(pent), t + rnd(1, 5), 4, 0.05);
    } else if (S.kind === 'mystery') {
      this.tone(R - 24, t, bar, 0.09); this.tone(R - 24 + T[2], t + 4 * st, bar / 2, 0.04);
      this.pad(T.map((o) => R - 24 + o), t, bar, 0.04);
      const pat = [0, 1, 2, 3, 2, 1, 2, 1], tn = T.concat(12);
      pat.forEach((p, i) => this.bell(R + 12 + tn[p], t + i * st, i === 0 ? 0.095 : 0.055, 2.2));
      if (Math.random() < 0.35) this.flute(R + pickOf(pent), t + rnd(2, 6) * st, 3, 0.04);
    }
  }

  // ----- sound effects
  swish() {
    if (!this.ctx || !this.on) return; const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noise; const bp = c.createBiquadFilter(), g = c.createGain(); bp.type = 'bandpass'; bp.Q.value = 0.9;
    bp.frequency.setValueAtTime(500, t); bp.frequency.exponentialRampToValueAtTime(3200, t + 0.35);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.12); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    s.connect(bp); bp.connect(g); g.connect(this.dry); s.start(t, rnd(0, 0.5), 0.6);
    this.chimeRun(t + 0.18, 3);
  }
  chimeRun(t, n = 4) { const M = MOODS[this.mood]; for (let i = 0; i < n; i++) this.bell(M.root + 24 + [0, 2, 4, 7, 9][(i * 2 + 1) % 5] + (i > 2 ? 12 : 0), t + i * 0.07, 0.09, 1.6); }
  tap() { if (!this.ctx || !this.on) return; this.chimeRun(this.ctx.currentTime, 2); }
  good() { if (!this.ctx || !this.on) return; const t = this.ctx.currentTime, M = MOODS.wonder; [0, 4, 7, 12].forEach((o, i) => this.bell(M.root + 24 + o, t + i * 0.09, 0.13, 1.8)); }
  oops() { if (!this.ctx || !this.on) return; const t = this.ctx.currentTime; this.bell(this.mood === 'wonder' ? 67 : 64, t, 0.1, 1.2); this.bell(62, t + 0.12, 0.09, 1.4); }
  magic() { if (!this.ctx || !this.on) return; const t = this.ctx.currentTime; for (let i = 0; i < 9; i++) this.bell(74 + [0, 2, 4, 7, 9][i % 5] + (i > 4 ? 12 : 0), t + i * 0.09, 0.09, 2.2); }
}
