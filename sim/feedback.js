// REEL sim/feedback.js — recursive framebuffer feedback. The board writes one shader body that samples `tPrev`
// (last frame of this buffer) with any transform (zoom, rotate, warp, displacement by a field) and adds new light.
import { build } from "../glsl/chunks.js";
export class Feedback {
  constructor(gx, w, h, body, chunks = []) { this.gx = gx; this.pp = gx.pingpong(w, h, { half: true }); this.p = gx.program(build(`uniform sampler2D tPrev;\n${body}`, ["hash", "noise", ...chunks]), "feedback"); }
  get progs() { return [this.p]; }
  get tex() { return this.pp.read; }
  step(u) { this.gx.pass(this.p, this.pp.write, { ...u, tPrev: this.pp.read }); this.pp.swap(); return this.pp.read; }
}
