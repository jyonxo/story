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

// selectable sound styles. Every melody note is drawn from the current chord's own pentatonic, so nothing can clash.
export const STYLES = {
  musicbox: { name: 'Music box', desc: 'Tinkling melody over soft harp', mel: 1, harp: 0.6, pad: 0.35, padWave: 'sine', partials: [[1, 1], [2, 0.28], [3, 0.1], [4, 0.05]], tempo: 1, spark: 0.2 },
  harp:     { name: 'Gentle harp', desc: 'Warm rolling harp, quiet bells', mel: 0.35, harp: 1.3, pad: 0.6, padWave: 'triangle', partials: [[1, 1], [2, 0.3], [3, 0.08]], tempo: 0.95, spark: 0.15 },
  dream:    { name: 'Dreamy strings', desc: 'Slow, glowing strings and twinkles', mel: 0.4, harp: 0.35, pad: 1.4, padWave: 'triangle', partials: [[1, 1], [2, 0.2], [4, 0.05]], tempo: 0.8, spark: 0.5 },
  celesta:  { name: 'Celesta lullaby', desc: 'Sparse, sleepy and very soft', mel: 0.65, harp: 0.25, pad: 0.7, padWave: 'sine', partials: [[1, 1], [2, 0.4], [4, 0.12]], tempo: 0.75, spark: 0.3 },
  classic:  { name: 'Original (fixed)', desc: 'The first sound, with the wrong notes removed', mel: 1, harp: 1, pad: 1, padWave: 'sawtooth', partials: [[1, 1], [2, 0.32], [4, 0.12]], tempo: 1, spark: 0.25 },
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
  setStyle(k) { if (STYLES[k]) { this.style = k; this.motif = []; } }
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

  // ----- sequencer: 3/4 waltz, one chord per bar
  tick() {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    while (this.next < c.currentTime + 0.5) { this.playBar(this.next); const M = MOODS[this.mood]; this.next += (60 / (M.bpm * STYLES[this.style].tempo)) * 3; this.bar++; }
  }
  playBar(t) {
    const M = MOODS[this.mood], S = STYLES[this.style], beat = 60 / (M.bpm * S.tempo), ch = M.prog[this.bar % M.prog.length];
    const notes = ch.map((o) => M.root - 12 + o);
    this.pad(notes.concat(M.root - 24 + ch[0]), t, beat * 3, 0.045 * M.pad * S.pad);
    // harp arpeggio: root-low, then up through the chord
    const arp = [ch[0] - 12, ch[1], ch[2], ch[0] + 12, ch[2], ch[1]];
    arp.forEach((o, i) => { if (Math.random() < 0.9 * M.harp * Math.min(1, S.harp) || i === 0) this.harp(M.root + o, t + (i * beat) / 2, (i === 0 ? 0.16 : 0.1) * Math.min(1.3, 0.5 + S.harp * 0.5)); });
    // melody: only the chord's own pentatonic (chord tones + 2nd/6th), so it always agrees with the harmony
    const minor = ch[1] - ch[0] === 3, pent = minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
    const pool = pent.map((n) => ch[0] + n).concat(pent.map((n) => ch[0] + n + 12));
    if (Math.random() < M.mel * S.mel) {
      if (this.motif.length < 3 || Math.random() < 0.3) this.motif = [0, 1, 2].map(() => Math.random());
      const rhythm = pickOf([[0, 1, 2], [0, 1.5, 2], [0.5, 1, 2.5], [0, 2]]);
      let prev = -1;
      rhythm.forEach((b, i) => {
        // anchor the first note of each bar on a chord tone; later ones may be any pentatonic tone, stepping near the last
        let idx = i === 0 ? pickOf([0, 2, 3, 5, 7]) : clampI(prev + pickOf([-2, -1, 1, 2]), 0, pool.length - 1);
        prev = idx; this.bell(M.root + pool[idx], t + b * beat, 0.11 + Math.random() * 0.06, 2.4);
      });
    }
    if (Math.random() < S.spark) this.bell(M.root + 24 + ch[0] + pickOf(pent), t + rnd(0.5, 2.5) * beat, 0.05, 3);   // distant sparkle, in key with the chord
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
