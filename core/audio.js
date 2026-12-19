// REEL core/audio.js — music analysis → a small, stable control vector every board can read.
// Sources: an AnalyserNode (file / mic / game bus), an external feed (the game's own detector), or a synthetic clock.
// Output (AudioState): sub, bass, mid, high (0..1, auto-gained), level, kick (0/1 this frame), pulse (decays after kick),
// beat (count), phase (0..1 within beat), bpm, hype (slow energy vs. recent max), drop (seconds since last drop), flux.
export class AudioState {
  constructor() { Object.assign(this, { sub: 0, bass: 0, mid: 0, high: 0, level: 0, kick: 0, pulse: 0, beat: 0, phase: 0, bpm: 120, hype: 0, drop: 99, flux: 0, t: 0, note: 0, noteP: 0, noteK: "", noteA: 0, noteIn: 99, tease: 0, snare: 0, snareP: 0, hat: 0, hatP: 0, cue: 0, cKickA: 0, cSnareA: 0, cHatA: 0, cKick: 0, cKickP: 0, cSnare: 0, cSnareP: 0, cHat: 0, cHatP: 0, stD: 0, stB: 0, stV: 0, stO: 0, cSect: "", cSectP: 0 }); this.spec = new Float32Array(18); } // spec: 18 log bands 40 Hz..14 kHz, 0..1, fast attack / slow fall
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
    // snare and hat: spectral flux in 1.5–4 kHz and 7–14 kHz against their own running average (decaying envelopes snareP / hatP)
    const bf = (a, b) => { const i0 = Math.floor(a / (sr / 2) * n), i1 = Math.ceil(b / (sr / 2) * n); let x = 0; for (let i = i0; i <= i1; i++) x += Math.max(0, this.fq[i] / 255 - (this.pv2 ? this.pv2[i] : 0)); return x / (i1 - i0 + 1); };
    const fs = bf(1500, 4000), fh = bf(7000, 14000); this.pv2 = Float32Array.from(this.fq, v => v / 255);
    this.sA = (this.sA ?? fs) * .96 + fs * .04; this.hA = (this.hA ?? fh) * .95 + fh * .05;
    S.snare = fs > this.sA * 2.2 + .012 && t - (this.lastSn ?? -1) > .15 ? 1 : 0; if (S.snare) this.lastSn = t;
    S.hat = fh > this.hA * 2 + .008 && t - (this.lastHt ?? -1) > .07 ? 1 : 0; if (S.hat) this.lastHt = t;
    S.snareP = S.snare ? 1 : S.snareP * Math.exp(-dt * 6); S.hatP = S.hat ? 1 : S.hatP * Math.exp(-dt * 14);
    const kick = fl > this.fluxAvg * 1.9 + .02 && t - this.lastKick > .22; S.kick = kick ? 1 : 0;
    if (kick) { let iv = t - this.lastKick; this.lastKick = t;   // fold doubled/halved intervals onto the current tempo, so the clock can't swing an octave
      if (!this.map && iv > .2 && iv < 2.2) { while (iv > this.iv * 1.4) iv /= 2; while (iv < this.iv * .7) iv *= 2;
        if (Math.abs(iv / this.iv - 1) < .12) this.iv = Math.min(60 / 85, Math.max(60 / 180, this.iv * .9 + iv * .1)); } }
    this.clock(t, dt, kick);
    const e = (S.sub + S.bass) * .5 * .6 + S.mid * .25 + S.high * .15, raw = this.band(20, 16000);
    if (this.map && this.el) return this.mapped(dt, e);
    // live input (mic): normalise between a slow floor and a ceiling with a 30 s half-life, so the arc of a set still reads
    this.eSlow += (raw - this.eSlow) * dt * .6; this.eMax = Math.max(this.eSlow, this.eMax * Math.pow(.5, dt / 30)); this.eLo = Math.min(this.eSlow, (this.eLo ?? this.eSlow) + (this.eMax - (this.eLo ?? 0)) * dt / 60);
    const hy = Math.min(1, Math.max(0, (this.eSlow - this.eLo) / Math.max(1e-3, this.eMax - this.eLo))); this.quiet = hy < .45 ? this.quiet + dt : Math.max(0, this.quiet - dt * .5);
    if (S.hype < .55 && hy >= .7 && this.quiet > 4) { S.drop = 0; this.quiet = 0; } else S.drop += dt;
    S.hype = hy; S.level = e; S.t = t; return S;
  }
  // beat clock: phase-locked to kicks, free-runs through breakdowns
  // a pre-scanned track: tempo, phrase grid, energy arc and drops come from the whole file, read at the element's playhead
  setTrack(map, el) { this.map = map; this.el = el; this.lastBeatT = 0; }
  mapped(dt, e) { const S = this.S, M = this.map, tt = this.el.currentTime, bf = (tt - M.t0) / M.iv, bi = Math.floor(bf);
    S.beat = bi + M.shift; S.phase = bf - bi; S.bpm = 60 / M.iv; S.pulse = Math.exp(-S.phase * 5) * Math.min(1, .3 + S.bass * .9);
    const h = M.hype, x = Math.min(h.length - 1, Math.max(0, tt * M.hfps)), i0 = Math.floor(x), i1 = Math.min(h.length - 1, i0 + 1); S.hype = h[i0] + (h[i1] - h[i0]) * (x - i0);
    let d = -1, nx = 999; for (const q of M.drops) { if (q <= tt + 1e-3) d = q; else nx = Math.min(nx, q - tt); } S.drop = d < 0 ? 999 : tt - d; S.nextDrop = nx; S.tt = tt; S.dur = M.dur;
    // bass voice (scanTrack notes): note = envelope that swells for the whole held note, noteP = progress through it, noteK = kind,
    // noteIn = seconds to the next blah/tease (lets clips inhale on a setup), tease = decays after a setup that cut short
    let cur = null, nn = 99, lt = null; for (const q of M.notes || []) { if (q.t <= tt && tt < q.t + q.d + .35) cur = q; if (q.t > tt && (q.k === "blah" || q.k === "tease")) { nn = Math.min(nn, q.t - tt); } if (q.k === "tease" && q.t + q.d <= tt) lt = q; }
    if (cur) { const u = tt - cur.t; S.noteK = cur.k; S.noteA = cur.a; S.noteP = Math.min(1, u / cur.d); S.note = u < cur.d ? Math.min(1, u / .06) * (.55 + .45 * S.noteP) : Math.max(0, 1 - (u - cur.d) / .35); }
    else { S.note = 0; S.noteP = 0; S.noteK = ""; S.noteA = 0; }
    S.noteIn = nn; S.tease = lt ? Math.max(0, 1 - (tt - lt.t - lt.d) / 1.2) : 0;
    if (M.cue) this.cued(dt, tt);
    S.level = e; S.t = tt; S.track = tt; return S; }
  // cue sheet (tools/cue/make_cues.py, Demucs stems): exact kick/snare/hat hits, stem envelopes and section labels read at the
  // playhead. Fields are c*/st*; a board opts in to having them replace the live kick/snare/hat with def.cueHits (core/engine.js).
  cued(dt, tt) { const S = this.S, C = this.map.cue, P = this.cp || (this.cp = { k: 0, s: 0, h: 0, t: -1 });
    if (!C.kickA) { const d = C.env.d, at = t => { const i = Math.round(t * C.env.fps); let m = 0; for (let k = i - 1; k <= i + 2; k++) if (k >= 0 && k < d.length) m = Math.max(m, d[k]); return m / 255; };
      C.kickA = C.kicks.map(at); C.snareA = C.snares.map(at); C.hatA = C.hats.map(at); }   /* hit strength = drum-stem level at the hit: a quiet intro's percussion stays small */
    if (tt < P.t - .05 || tt - P.t > 1) { const f = a => { let i = 0; while (i < a.length && a[i] <= tt) i++; return i; }; P.k = f(C.kicks); P.s = f(C.snares); P.h = f(C.hats); }   /* seek or loop: re-find */
    const step = (a, A, key) => { let n = 0; while (P[key] < a.length && a[P[key]] <= tt) { n = Math.max(n, A[P[key]]); P[key]++; } return n; };   /* 0, or the strength of the hit just passed */
    const kA = step(C.kicks, C.kickA, "k"), sA = step(C.snares, C.snareA, "s"), hA = step(C.hats, C.hatA, "h"); P.t = tt;
    S.cKickA = kA; S.cSnareA = sA; S.cHatA = hA; S.cKick = kA > .4 ? 1 : 0; S.cSnare = sA > .4 ? 1 : 0; S.cHat = hA > .3 ? 1 : 0;   /* triggers only fire on full-strength hits */
    S.cKickP = kA ? Math.max(kA, S.cKickP) : S.cKickP * Math.exp(-dt * 8); S.cSnareP = sA ? Math.max(sA, S.cSnareP) : S.cSnareP * Math.exp(-dt * 6); S.cHatP = hA ? Math.max(hA, S.cHatP) : S.cHatP * Math.exp(-dt * 14);
    const E = C.env, x = Math.max(0, tt * E.fps), i0 = Math.min(E.d.length - 1, Math.floor(x)), i1 = Math.min(E.d.length - 1, i0 + 1), fr = x - Math.floor(x), ev = a => (a[i0] + (a[i1] - a[i0]) * fr) / 255;
    S.stD = ev(E.d); S.stB = ev(E.b); S.stV = ev(E.v); S.stO = ev(E.o); S.cue = 1;
    let sc = null; for (const q of C.sections) if (q.t <= tt && tt < q.e) { sc = q; break; }
    S.cSect = sc ? sc.k : ""; S.cSectP = sc ? (tt - sc.t) / Math.max(.01, sc.e - sc.t) : 0; }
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

// Whole-track scan (runs once when a file is loaded). Returns the tempo, a beat grid aligned so the first drop lands on a
// 16-beat phrase line, an energy arc normalised against the whole song (hype 0..1 at 10/s), and drop times in seconds.
export const SCAN_VERSION = 6;   // logged by the player, so a review can tell which scanner a browser actually ran
export function scanTrack(buf) {
  const sr = buf.sampleRate, n = buf.length, L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
  const hop = Math.round(sr / 100), F = Math.floor(n / hop), fps = sr / hop;
  const eAll = new Float32Array(F), eLow = new Float32Array(F), eHi = new Float32Array(F);
  const aL = 1 - Math.exp(-2 * Math.PI * 150 / sr), aH = 1 - Math.exp(-2 * Math.PI * 3000 / sr); let l1 = 0, l2 = 0, h1 = 0;
  for (let f = 0, i = 0; f < F; f++) { let sa = 0, sl = 0, sh = 0;
    for (let k = 0; k < hop; k++, i++) { const x = (L[i] + R[i]) * .5; l1 += aL * (x - l1); l2 += aL * (l1 - l2); h1 += aH * (x - h1); const hi = x - h1; sa += x * x; sl += l2 * l2; sh += hi * hi; }
    eAll[f] = Math.sqrt(sa / hop); eLow[f] = Math.sqrt(sl / hop); eHi[f] = Math.sqrt(sh / hop); }
  // onset strength: rises in low and high band log energy over the recent past
  const on = new Float32Array(F), lg = a => Math.log(a + 1e-4);
  for (let f = 3; f < F; f++) { const pl = (lg(eLow[f - 1]) + lg(eLow[f - 2]) + lg(eLow[f - 3])) / 3, ph = (lg(eHi[f - 1]) + lg(eHi[f - 2]) + lg(eHi[f - 3])) / 3;
    on[f] = Math.max(0, lg(eLow[f]) - pl) + .5 * Math.max(0, lg(eHi[f]) - ph); }
  let m = 0; for (let f = 0; f < F; f++) m += on[f]; m /= F; for (let f = 0; f < F; f++) on[f] = Math.max(0, on[f] - m);
  const at = x => { const i = Math.floor(x), fr = x - i; return i < 0 || i + 1 >= F ? 0 : on[i] * (1 - fr) + on[i + 1] * fr; };
  // tempo: autocorrelation over 80..185 BPM, folded by a preference for club tempos (log-gaussian around 128)
  const ac = bpm => { const lag = 60 * fps / bpm; let s = 0; for (let f = 0; f + lag + 1 < F; f += 2) s += on[f] * at(f + lag); return s; };
  let best = 120, bs = -1; for (let b = 80; b <= 185; b += .5) { const sc = (ac(b) + .5 * ac(b * 2) + .25 * ac(b / 2)) * Math.exp(-Math.pow(Math.log2(b / 128), 2) / (2 * .35 * .35)); if (sc > bs) { bs = sc; best = b; } }
  // phase + fine tempo: comb that sums onset strength on every beat of the grid
  const comb = (bpm, t0) => { const iv = 60 * fps / bpm; let s = 0; for (let x = t0; x < F; x += iv) s += at(x); return s; };
  let bpm = best, ph = 0; bs = -1;
  for (let b = best - 1.5; b <= best + 1.5; b += .05) { const iv = 60 * fps / b; for (let k = 0; k < 48; k++) { const t0 = iv * k / 48, sc = comb(b, t0); if (sc > bs) { bs = sc; bpm = b; ph = t0; } } }
  const iv = 60 / bpm; let t0 = ph / fps;
  // energy arc: 2 s window, bass-weighted, normalised between the 10th and 95th percentile of the whole song
  const e = new Float32Array(F); for (let f = 0; f < F; f++) e[f] = eAll[f] * .6 + eLow[f] * .8;
  const hfps = 10, H = Math.floor(F / (fps / hfps)), es = new Float32Array(H), W = Math.round(fps);
  const cs = new Float64Array(F + 1); for (let f = 0; f < F; f++) cs[f + 1] = cs[f] + e[f];
  for (let j = 0; j < H; j++) { const c = Math.round(j * fps / hfps), a = Math.max(0, c - W), b = Math.min(F, c + W); es[j] = (cs[b] - cs[a]) / Math.max(1, b - a); }
  const so = Array.from(es).sort((a, b) => a - b), lo = so[Math.floor(H * .1)], hi = so[Math.floor(H * .95)];
  const hype = new Float32Array(H); for (let j = 0; j < H; j++) hype[j] = Math.min(1, Math.max(0, (es[j] - lo) / Math.max(1e-6, hi - lo)));
  // drops: energy after (0..4 s) jumps over the quietest stretch before it (-10..-1 s); keep the strongest, 24 s apart, snapped to a beat
  const mean = (a, b) => { a = Math.max(0, a); b = Math.min(H, b); let s = 0; for (let j = a; j < b; j++) s += hype[j]; return b > a ? s / (b - a) : 0; };
  const cand = []; for (let j = 20; j < H - 40; j++) { let pre = 1; for (let k = j - 100; k < j - 10; k += 10) pre = Math.min(pre, mean(k, k + 20)); const post = mean(j, j + 40), d = post - pre;
    if (d > .35 && post > .6) cand.push([d, j]); }
  cand.sort((a, b) => b[0] - a[0]); const drops = [];
  // the arc is smoothed, so a candidate lands late: walk back to the sharpest 1 s energy step in the 5 s before it (+1 s after)
  const ce = new Float64Array(F + 1); for (let f = 0; f < F; f++) ce[f + 1] = ce[f] + e[f]; const win = Math.round(fps);
  const step = f => (ce[Math.min(F, f + win)] - ce[f]) / win - (ce[f] - ce[Math.max(0, f - win)]) / win;
  const sharpen = tt => { let bf = Math.round(tt * fps), bv = -1e9; for (let f = Math.max(win, Math.round((tt - 5) * fps)); f <= Math.min(F - win, Math.round((tt + 1) * fps)); f++) { const v = step(f); if (v > bv) { bv = v; bf = f; } } return bf / fps; };
  // breakbeat tracks put kicks on and off the beat, so the comb can lock half a beat off (MP3 and FLAC of one song disagreed).
  // The drops are what people see: pick the half-beat phase that puts the raw drop hits closest to a beat, then snap.
  // each energy step is then pinned to the biggest linear jump in bass level within ±0.6 s (the hit itself, not a riser's log-rise out of silence)
  const hit = tt => { let bf = Math.round(tt * fps), bv = -1; for (let f = Math.max(2, Math.round((tt - .6) * fps)); f <= Math.min(F - 1, Math.round((tt + .6) * fps)); f++) { const r = eLow[f] - eLow[f - 2]; if (r > bv) { bv = r; bf = f; } } return bf / fps; };
  const raw = []; for (const [d, j] of cand) { const tt = hit(sharpen(j / hfps)); if (raw.every(q => Math.abs(q - tt) > 24)) raw.push(tt); }
  const err = o => raw.reduce((a, tt) => { const x = (tt - t0 - o) / iv; return a + Math.abs(x - Math.round(x)); }, 0);
  if (raw.length && err(iv / 2) < err(0) - .1 * raw.length) t0 = (t0 + iv / 2) % iv;
  for (const tt0 of raw) { const tt = t0 + Math.round((tt0 - t0) / iv) * iv; if (drops.every(q => Math.abs(q - tt) > 24)) drops.push(tt); }
  drops.sort((a, b) => a - b);
  // phrase alignment: the first drop (or the loudest entry) sits on beat 0 mod 16; beats before the start stay non-negative
  const anchor = drops.length ? Math.round((drops[0] - t0) / iv) : 0, shift = ((16 - anchor % 16) % 16) + 16 * Math.ceil(Math.max(0, -anchor) / 16);
  return { bpm, iv, t0, shift, hype, hfps, drops, dur: n / sr, notes: bassNotes(eLow, fps) };
}
// Bass voice: notes rise out of a dip in the low band (80 ms smoothed) and last while they hold above 45% of their peak.
// Kinds: in a quiet stretch (peak < 40% of the song's loudest bass) a held note (≥ .9 s) is a "blah", a short one a "tease"
// (a setup that cuts off); in the full sections held notes are "hold" and short ones "bum".
export function bassNotes(eLow, fps) {
  const F = eLow.length, sm = new Float32Array(F), r = Math.round(fps * .04); let gmax = 1e-6;
  for (let f = 0; f < F; f++) { let s = 0, c = 0; for (let k = -r; k <= r; k++) if (f + k >= 0 && f + k < F) { s += eLow[f + k]; c++; } sm[f] = s / c; gmax = Math.max(gmax, sm[f]); }
  const out = [], back = Math.round(fps * .3);
  for (let f = back; f < F - 10; f++) { if (sm[f] < gmax * .08) continue; let pre = 1e9; for (let k = f - back; k < f; k++) pre = Math.min(pre, sm[k]);
    if (!(sm[f] > pre * 2.5 && sm[f] - sm[f - 3] > gmax * .02)) continue;
    let pk = sm[f], g = f; while (g < F - 1 && g < f + fps * .4 && sm[g + 1] >= sm[g] * .98) { g++; pk = Math.max(pk, sm[g]); }
    let e = g; while (e < F - 1 && sm[e] > pk * .45) e++;
    const d = (e - f) / fps, a = pk / gmax, solo = a < .4; if (d < .25) { f = e; continue; } out.push({ t: f / fps, d, a, k: solo ? (d >= .9 ? "blah" : "tease") : (d >= .9 ? "hold" : "bum") }); f = e; }
  return out;
}
