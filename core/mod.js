// REEL core/mod.js — modulation: smoothing, springs, envelopes, loop-safe LFOs, audio routing.
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const easeOut = (x, p = 3) => 1 - Math.pow(1 - clamp(x), p);
export const easeInOut = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const bump = (x, c, w) => Math.exp(-((x - c) * (x - c)) / (w * w));
// frame-rate independent one-pole
export const damp = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));

export class Smooth { constructor(v = 0, up = 8, down = 3) { this.v = v; this.up = up; this.down = down; } step(x, dt) { return this.v = damp(this.v, x, x > this.v ? this.up : this.down, dt); } }
// critically damped spring (cinematic camera, object follow): k = stiffness
export class Spring { constructor(v = 0, k = 6) { this.v = v; this.vel = 0; this.k = k; }
  step(target, dt) { const w = this.k, x = this.v - target, a = -w * w * x - 2 * w * this.vel; this.vel += a * dt; this.v += this.vel * dt; return this.v; } }
export class Spring3 { constructor(v = [0, 0, 0], k = 6) { this.s = v.map(x => new Spring(x, k)); } step(t, dt) { return this.s.map((s, i) => s.step(t[i], dt)); } get v() { return this.s.map(s => s.v); } }

// value noise in JS for organic motion (camera handheld, drift)
const H = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise1 = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(H(i), H(i + 1), u) * 2 - 1; };
export const fbm1 = (x, o = 3) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise1(x + i * 17.3); x *= 2.03; a *= .5; } return s; };

// loop-safe LFO: with loop length L (seconds), period snaps to an integer divisor so t=0 and t=L match
export const lfo = (t, period, L = 0, phase = 0) => { const p = L ? L / Math.max(1, Math.round(L / period)) : period; return Math.sin((t / p + phase) * Math.PI * 2); };

// beat envelope: attack/decay on the beat phase
export const beatEnv = (phase, attack = .04, decay = .35) => phase < attack ? phase / attack : Math.exp(-(phase - attack) / decay);

// routing: declarative audio → parameter map. route({ zoom:[base, "bass", amt, curve] }, S) → { zoom: value }
export function route(spec, S) { const o = {}; for (const k in spec) { const [base, src, amt = 1, curve = 1] = spec[k]; const v = typeof src === "function" ? src(S) : S[src] || 0; o[k] = base + Math.pow(Math.max(0, v), curve) * amt; } return o; }
