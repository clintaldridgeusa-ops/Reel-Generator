// REEL core/audio.js — music analysis → a small, stable control vector every board can read.
// Sources: an AnalyserNode (file / mic / game bus), an external feed (the game's own detector), or a synthetic clock.
// Output (AudioState): sub, bass, mid, high (0..1, auto-gained), level, kick (0/1 this frame), pulse (decays after kick),
// beat (count), phase (0..1 within beat), bpm, hype (slow energy vs. recent max), drop (seconds since last drop), flux.
export class AudioState {
  constructor() { Object.assign(this, { sub: 0, bass: 0, mid: 0, high: 0, level: 0, kick: 0, pulse: 0, beat: 0, phase: 0, bpm: 120, hype: 0, drop: 99, flux: 0, t: 0 }); this.spec = new Float32Array(18); } // spec: 18 log bands 40 Hz..14 kHz, 0..1, fast attack / slow fall
  uniforms() { return { uAud: [this.sub, this.bass, this.mid, this.high], uBeat: [this.beat, this.phase, this.pulse, this.hype], uDrop: this.drop }; }
}

class Follower { // asymmetric smoothing + running max for auto gain
  constructor(att = .5, rel = .08, mx = .995) { this.v = 0; this.m = 1e-3; this.att = att; this.rel = rel; this.mx = mx; }
  step(x) { this.m = Math.max(x, this.m * this.mx, 1e-3); const n = x / this.m; this.v += (n - this.v) * (n > this.v ? this.att : this.rel); return this.v; }
}

export class Analyzer {
  constructor(analyser) {
    this.an = analyser; this.an.fftSize = 2048; this.an.smoothingTimeConstant = .2;
    this.fq = new Uint8Array(this.an.frequencyBinCount); this.prev = new Float32Array(this.fq.length);
    this.S = new AudioState(); this.F = { sub: new Follower(.6, .1), bass: new Follower(.6, .1), mid: new Follower(.5, .1), high: new Follower(.5, .12) };
    this.fluxAvg = 0; this.lastKick = -1; this.iv = .5; this.lastBeatT = 0; this.eSlow = 0; this.eMax = 1e-3; this.quiet = 0;
  }
  band(a, b) { const sr = this.an.context.sampleRate, n = this.fq.length, i0 = Math.max(1, Math.floor(a / (sr / 2) * n)), i1 = Math.min(n - 1, Math.ceil(b / (sr / 2) * n)); let s = 0; for (let i = i0; i <= i1; i++) s += this.fq[i]; return s / (i1 - i0 + 1) / 255; }
  update(t, dt) {
    const S = this.S; this.an.getByteFrequencyData(this.fq);
    S.sub = this.F.sub.step(this.band(20, 60)); S.bass = this.F.bass.step(this.band(60, 160)); S.mid = this.F.mid.step(this.band(400, 2500)); S.high = this.F.high.step(this.band(5000, 14000));
    // spectral flux in the low end drives kick detection
    const sr = this.an.context.sampleRate, n = this.fq.length, lim = Math.ceil(180 / (sr / 2) * n); let fl = 0;
    for (let i = 1; i < lim; i++) { const v = this.fq[i] / 255; fl += Math.max(0, v - this.prev[i]); }
    for (let i = 0; i < n; i++) this.prev[i] = this.fq[i] / 255;
    for (let k = 0; k < 18; k++) { const a = 40 * Math.pow(350, k / 18), b = 40 * Math.pow(350, (k + 1) / 18), m = this.band(a, b) * 1.6; S.spec[k] = Math.max(Math.pow(Math.min(1, m), 1.6), S.spec[k] - dt * 1.4); }
    this.fluxAvg = this.fluxAvg * .97 + fl * .03; S.flux = fl;
    const kick = fl > this.fluxAvg * 1.9 + .02 && t - this.lastKick > .22; S.kick = kick ? 1 : 0;
    if (kick) { const iv = t - this.lastKick; if (iv > .28 && iv < 1.1) this.iv = this.iv * .85 + iv * .15; this.lastKick = t; }
    this.clock(t, dt, kick);
    const e = (S.sub + S.bass) * .5 * .6 + S.mid * .25 + S.high * .15, raw = this.band(20, 16000);
    this.eSlow += (raw - this.eSlow) * dt * .6; this.eMax = Math.max(this.eSlow, this.eMax * Math.pow(.98, dt));
    const hy = Math.min(1, this.eSlow / this.eMax); this.quiet = hy < .45 ? this.quiet + dt : Math.max(0, this.quiet - dt * .5);
    if (S.hype < .55 && hy >= .7 && this.quiet > 4) { S.drop = 0; this.quiet = 0; } else S.drop += dt;
    S.hype = hy; S.level = e; S.t = t; return S;
  }
  // beat clock: phase-locked to kicks, free-runs through breakdowns
  clock(t, dt, kick) { const S = this.S; S.bpm = 60 / this.iv;
    const ph = (t - this.lastBeatT) / this.iv;
    if (kick && ph > .5) { S.beat++; this.lastBeatT = t; } else if (ph >= 1.25) { S.beat++; this.lastBeatT += this.iv; }
    S.phase = Math.min(1, (t - this.lastBeatT) / this.iv); S.pulse = Math.exp(-S.phase * 5); }
}

// Synthetic clock for demos, headless renders and seamless-loop export: deterministic, tempo-true.
export class MockAudio {
  constructor(bpm = 140, seed = 1) { this.bpm = bpm; this.S = new AudioState(); this.seed = seed; this.arc = 64; } // arc = beats per energy cycle (build → drop → breakdown)
  update(t) { const S = this.S, bt = t * this.bpm / 60, ph = bt % 1, b = Math.floor(bt), bar = Math.floor(bt / 4), cyc = (bt % this.arc) / this.arc;
    const hy = cyc < .5 ? .25 + cyc * 1.1 : cyc < .55 ? .3 : cyc < .9 ? .95 : .4;
    S.beat = b; S.phase = ph; S.pulse = Math.exp(-ph * 5) * (hy > .5 ? 1 : .5); S.kick = ph < 1 / 60 ? 1 : 0; S.bpm = this.bpm;
    S.sub = S.pulse * hy; S.bass = Math.max(S.pulse, .25) * hy; S.mid = (.35 + .3 * Math.sin(bt * .7)) * hy; S.high = ((bt * 2) % 1 < .1 ? .8 : .3) * hy;
    S.hype = hy; const dropB = Math.floor(bt / this.arc) * this.arc + this.arc * .55; S.drop = bt >= dropB ? (bt - dropB) * 60 / this.bpm : (bt + this.arc * .45) * 60 / this.bpm;
    for (let k = 0; k < 18; k++) { const f = k / 17; S.spec[k] = Math.max(0, Math.min(1, (f < .3 ? S.bass : f < .7 ? S.mid : S.high) * (.6 + .4 * Math.sin(bt * 1.3 + k * 1.7)) + (Math.sin(bt * 7.1 + k * k) * .5 + .5) * .15 * hy)); }
    S.level = (S.bass + S.mid + S.high) / 3; S.t = t; return S; }
}

// External feed (e.g. the game's detector) — pass a function returning partial AudioState fields each frame.
export class FeedAudio { constructor(fn) { this.fn = fn; this.S = new AudioState(); } update(t) { Object.assign(this.S, this.fn(t)); this.S.t = t; return this.S; } }
