// REEL sim/rd.js — Gray-Scott reaction-diffusion on a ping-pong float texture (r = A, g = B).
// The board injects `vec2 fk(vec2 uv)` (feed, kill per pixel) and `float seedB(vec2 uv)` (injection 0..1 per step).
import { build } from "../glsl/chunks.js";
export class ReactionDiffusion {
  constructor(gx, w, h, { fk, seed, chunks = [] }) { this.gx = gx; this.pp = gx.pingpong(w, h, { half: false, repeat: true });
    this.p = gx.program(build(`uniform sampler2D tS; uniform vec2 uDiff; uniform float uRate;
${fk}
${seed}
void main(){ vec2 px=1./uRes; vec2 s=texture(tS,vUv).rg; if(uFrame<2){ o=vec4(1.,seedB(vUv),0.,1.); return; }
  vec2 L=-s; L+=.2*(texture(tS,vUv+vec2(px.x,0)).rg+texture(tS,vUv-vec2(px.x,0)).rg+texture(tS,vUv+vec2(0,px.y)).rg+texture(tS,vUv-vec2(0,px.y)).rg);
  L+=.05*(texture(tS,vUv+px).rg+texture(tS,vUv-px).rg+texture(tS,vUv+vec2(px.x,-px.y)).rg+texture(tS,vUv-vec2(px.x,-px.y)).rg);
  vec2 f=fk(vUv); float ab2=s.x*s.y*s.y;
  vec2 n=s+uRate*vec2(uDiff.x*L.x-ab2+f.x*(1.-s.x), uDiff.y*L.y+ab2-(f.x+f.y)*s.y);
  n.y=max(n.y,seedB(vUv)); o=vec4(clamp(n,0.,1.),0.,1.); }`, ["hash", "noise", "sdf", ...chunks]), "rd"); }
  get progs() { return [this.p]; }
  get tex() { return this.pp.read; }
  step(common, n = 8, diff = [1, .5], rate = 1) { for (let i = 0; i < n; i++) { this.gx.pass(this.p, this.pp.write, { ...common, tS: this.pp.read, uDiff: diff, uRate: rate, uFrame: common.uFrame < 9999 ? common.uFrame * n + i : 99999 }); this.pp.swap(); } }
}
