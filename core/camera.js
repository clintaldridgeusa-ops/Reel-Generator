// REEL core/camera.js — cinematic camera rigs. Output uniforms: uCamPos, uCamTa, uCamLens (focal, roll).
// Rigs compose: a base move (orbit / dolly / crane / path / follow) + handheld noise + beat push + springs on everything.
import { Spring3, Spring, fbm1, damp } from "./mod.js";
export class Camera {
  constructor(o = {}) { this.pos = new Spring3(o.pos || [0, 0, 5], o.k || 3); this.ta = new Spring3(o.ta || [0, 0, 0], o.k || 3); this.fl = new Spring(o.focal || 1.8, 2); this.roll = new Spring(0, 2);
    this.shake = 0; this.hand = o.hand ?? .015; this.seed = Math.random() * 100; this.out = { uCamPos: [0, 0, 5], uCamTa: [0, 0, 0], uCamLens: [1.8, 0] }; }
  // shot: { pos:[...], ta:[...], focal, roll } target values; springs ease into them (no hard pops unless cut())
  update(shot, t, dt, S) {
    const p = this.pos.step(shot.pos, dt), a = this.ta.step(shot.ta, dt), f = this.fl.step(shot.focal || 1.8, dt), r = this.roll.step(shot.roll || 0, dt);
    this.shake = damp(this.shake, 0, 6, dt); if (S && S.kick && S.hype > .6) this.shake += .5 * S.hype;
    const h = this.hand + this.shake * .03, s = this.seed;
    const hx = fbm1(t * .7 + s) * h, hy = fbm1(t * .6 + s + 40) * h, hz = fbm1(t * .5 + s + 80) * h;
    this.out.uCamPos = [p[0] + hx, p[1] + hy, p[2] + hz]; this.out.uCamTa = [a[0] + hx * .3, a[1] + hy * .3, a[2]]; this.out.uCamLens = [f * (1 + (S ? S.pulse * .015 * S.hype : 0)), r + fbm1(t * .4 + s + 9) * h * .5];
    return this.out; }
  cut(shot) { this.pos.s.forEach((s, i) => { s.v = shot.pos[i]; s.vel = 0; }); this.ta.s.forEach((s, i) => { s.v = shot.ta[i]; s.vel = 0; }); this.fl.v = shot.focal || this.fl.v; }
}
// shot generators — each returns a shot for time t (seconds in shot) — compose freely
export const Shots = {
  orbit: (c, r, h, speed, t, ph = 0) => ({ pos: [c[0] + Math.sin(t * speed + ph) * r, c[1] + h, c[2] + Math.cos(t * speed + ph) * r], ta: c }),
  dolly: (from, to, ta, k) => ({ pos: from.map((v, i) => v + (to[i] - v) * k), ta }),
  crane: (c, r, h0, h1, k, ang) => ({ pos: [c[0] + Math.sin(ang) * r, c[1] + h0 + (h1 - h0) * k, c[2] + Math.cos(ang) * r], ta: c }),
  fly: (z, sway, t) => ({ pos: [Math.sin(t * .31) * sway, Math.cos(t * .23) * sway * .6, z], ta: [Math.sin(t * .2) * sway * 1.5, Math.cos(t * .17) * sway, z - 4] })
};
