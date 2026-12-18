// REEL core/engine.js — the runtime. Owns GL, post, transitions, the type layer, the clock, dynamic resolution,
// the board set and the auto-VJ director. Boards are plain objects (see boards/_template.js and CLAUDE.md).
import { GX } from "./gl.js";
import { Post, POST_DEFAULTS } from "../post/post.js";
import { Transitions, KINDS } from "../post/transitions.js";
import { MockAudio } from "./audio.js";

export class Engine {
  constructor(canvas, o = {}) {
    this.canvas = canvas; this.gx = new GX(canvas, o); this.post = new Post(this.gx); this.xf = new Transitions(this.gx);
    this.audio = o.audio || new MockAudio(o.bpm || 140); this.defs = {}; this.live = {}; this.scale = o.scale || .75; this.minScale = o.minScale || .4; this.maxScale = o.maxScale || 1;
    this.fixedScale = !!o.fixedScale; this.frameN = 0; this.t = 0; this.lastWall = 0; this.dtAvg = 16; this.loop = null; this.auto = o.auto ?? false;
    this.type = document.createElement("canvas"); this.typeCtx = this.type.getContext("2d"); this.typeTex = this.gx.texture(null);
    this.cur = null; this.nxt = null; this.x0 = 0; this.xd = 1; this.kind = "burn"; this.seed = 1; this.boardBeat0 = 0; this.hist = [];
    this.A = null; this.B = null; this.C = null; this.onFrame = null;
  }
  add(def) { this.defs[def.id] = def; return this; }
  // lazily instantiate a board (compiles its programs); returns the live instance
  get(id) { if (!this.live[id]) { const b = this.defs[id].create(this); b.def = this.defs[id]; this.live[id] = b; b.resize && b.resize(this.w, this.h); } return this.live[id]; }
  ready(id) { const b = this.get(id); const ps = [...(b.progs || []), ...this.post.progs, this.xf.p]; if (!ps.every(p => p.done)) return false; return ps.every(p => p.ok); }
  // boards that need a fixed composition declare `aspect`; the engine letterboxes them instead of cropping
  size() { let cw = this.canvas.width, ch = this.canvas.height; const asp = this.cur && this.defs[this.cur].aspect;
    if (asp && Math.abs(cw / ch - asp) > .01) { const vw = Math.min(cw, Math.round(ch * asp)), vh = Math.round(vw / asp); this.gx.vp = [(cw - vw) >> 1, (ch - vh) >> 1, vw, vh]; cw = vw; ch = vh; } else this.gx.vp = null;
    const sc = (this.cur && this.defs[this.cur].scale) || this.scale, w = Math.round(cw * sc), h = Math.round(ch * sc);   // mixer boards pin their scale: the GPU work is light, the clips are drawn on the CPU
    if (this.gx.vp && (this.type.width !== cw || this.type.height !== ch)) this.w = 0;
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; [this.A, this.B, this.C].forEach(t => t && t.dispose());
    this.A = this.gx.target(w, h); this.B = this.gx.target(w, h); this.C = this.gx.target(w, h); for (const k in this.live) this.live[k].resize && this.live[k].resize(w, h);
    this.type.width = cw; this.type.height = ch; if (this.gx.vp) this.gx.clear(null, [0, 0, 0, 1]); }
  start(id) { this.cur = id; this.nxt = null; this.boardT0 = this.t; this.boardBeat0 = this.audio.S.beat; this.hist = [id]; }
  go(id, kind, secs) { if (this.nxt || id === this.cur) return; this.get(id); this.nxt = id; this.x0 = this.t; this.xd = secs; this.kind = kind || KINDS[Math.random() * KINDS.length | 0]; this.seed = Math.random() * 100;
    this.hist.push(id); if (this.hist.length > 4) this.hist.shift(); }
  // seamless loop mode: time wraps at L seconds; MockAudio tempo snapped so L holds whole bars
  setLoop(L, fps = 60) { this.loop = L ? { L, fps, f: 0 } : null; if (L && this.audio.bpm) { const bars = Math.max(1, Math.round(L * this.audio.bpm / 240)); this.audio.bpm = bars * 240 / L; this.audio.arc = Math.max(4, Math.round(bars * 4)); } }
  common(S) { return { uTime: this.t, uFrame: this.frameN, uLoop: this.loop ? [(this.t % this.loop.L) / this.loop.L, this.loop.L] : [0, 0], ...S.uniforms() }; }
  frame(wall) {
    if (this.gx.lost) return false;
    let dt; if (this.loop) { dt = 1 / this.loop.fps; this.t = (this.loop.f++ / this.loop.fps); } else { dt = Math.min(.1, this.lastWall ? (wall - this.lastWall) / 1000 : 1 / 60); this.t += dt; }
    this.lastWall = wall; this.frameN++;
    // dynamic resolution: hold ~60fps by scaling the scene buffers (post stays full-res)
    this.dtAvg = this.dtAvg * .94 + dt * 1000 * .06;
    // the display's own frame time is the floor dt can reach (16.7 ms at 60 Hz, 6.9 at 144): learn it, then grow while within 10% of it
    this.refMs = Math.min((this.refMs || 16.7) + .0002, Math.max(6, this.dtAvg));
    if (!this.fixedScale && !this.loop && this.frameN % 40 === 0) { const s = this.dtAvg > this.refMs * 1.3 ? this.scale * .9 : this.dtAvg <= this.refMs * 1.1 ? this.scale * 1.05 : this.scale; this.scale = Math.min(this.maxScale, Math.max(this.minScale, s)); }
    this.size();
    const S = this.audio.update(this.t, dt), c = this.common(S);
    if (!this.cur || !this.ready(this.cur)) return false;
    if (S.cue && this.get(this.cur).def.cueHits) { S.kick = S.cKick; S.snare = S.cSnare; S.hat = S.cHat; S.snareP = S.cSnareP; S.hatP = S.cHatP; }   /* board opted in: stem-exact hits replace live detection */
    if (this.auto) this.director(S);
    const ctx = { t: this.t, dt, S, c, w: this.w, h: this.h, eng: this, beatsIn: S.beat - this.boardBeat0 + S.phase, loop: this.loop };
    const b = this.get(this.cur); let out = this.run(b, ctx, this.A), post = { ...b.def.post };
    if (this.nxt && this.ready(this.nxt)) { const nb = this.get(this.nxt), x = Math.min(1, (this.t - this.x0) / this.xd); const outB = this.run(nb, { ...ctx, beatsIn: S.beat - this.boardBeat0 }, this.B);
      this.xf.run(out, outB, this.C, x, this.kind, this.seed, c); out = this.C; post = lerpPost(b.def.post, nb.def.post, x);
      if (x >= 1) { this.cur = this.nxt; this.nxt = null; this.boardT0 = this.t; this.boardBeat0 = S.beat; } }
    if (b.post) Object.assign(post, b.post(ctx));
    post.flash = (post.flash || 0) + (S.drop < .25 ? (1 - S.drop / .25) * .35 : 0); post.ca = (post.ca ?? POST_DEFAULTS.ca) * (1 + S.pulse * S.hype * 1.5);
    let tt = null; const ov = this.get(this.cur).overlay; if (ov) { this.typeCtx.setTransform(1, 0, 0, 1, 0, 0); this.typeCtx.clearRect(0, 0, this.type.width, this.type.height); ov(this.typeCtx, ctx); this.gx.upload(this.typeTex, this.type); tt = this.typeTex; }
    this.post.run(out, post, c, tt); this.onFrame && this.onFrame(ctx); return true;
  }
  // per-board frame counter (sims initialise on their own frame 0) + one-time preroll so sims start developed
  run(b, ctx, target) { b.f = (b.f || 0) + 1; const c = { ...ctx.c, uFrame: b.f }, x = { ...ctx, c };
    if (b.f === 1 && b.preroll) { b.preroll(x); b.f = 1000; c.uFrame = b.f; } return b.frame(x, target); } // past the sims' init frames, so the preroll state survives
  // auto-VJ: phrase-aligned board changes, hot boards when energy is up, hard cuts on drops
  director(S) { const beats = S.beat - this.boardBeat0, len = this.get(this.cur).def.phrase || 64;
    if (S.drop < .05 && !this.nxt) { const hot = this.pick(1); if (hot) this.go(hot, "flash", .35); return; }
    if (!this.nxt && beats >= len && S.phase < .1) { const n = this.pick(S.hype); n && this.go(n, null, (60 / (S.bpm || 120)) * (S.hype > .7 ? 2 : 8)); } }
  pick(hy) { const ids = Object.keys(this.defs).filter(k => !this.hist.includes(k) && !this.defs[k].manual); if (!ids.length) return null;
    const w = ids.map(k => { const e = this.defs[k].energy ?? .5; return 1.2 - Math.abs(e - hy); }); let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < ids.length; i++) { r -= w[i]; if (r <= 0) return ids[i]; } return ids[0]; }
}
function lerpPost(a = {}, b = {}, x) { const A = { ...POST_DEFAULTS, ...a }, B = { ...POST_DEFAULTS, ...b }, o = {};
  for (const k in A) o[k] = Array.isArray(A[k]) ? A[k].map((v, i) => v + (B[k][i] - v) * x) : A[k] + (B[k] - A[k]) * x; return o; }
