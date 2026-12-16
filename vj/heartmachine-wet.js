// Heart Machine wet splat (Dec 2026, Clint: "maybe that ink can show up in this yellow ink blot splatter thing … go with the beat").
// Same stable-fluids engine as hmInk, a completely different costume: opaque screen-print ink thrown onto acid-yellow stock.
//   kick        a thrown hit: a dense core plus streaks flung in the throw direction (velocity splats along a line)
//   snare       a spray of fine droplets around one point
//   bass "blah" one blot swells for the whole held note, pushed outward from its centre; a tease starts a blot and gives up
//   drop        nine big hits at once from the centre, red misregistered underprint flashes under the black
// Display: the dye density is thresholded into solid ink; the thin fringe turns into a 45° halftone; the wet edge darkens
// and catches a glossy highlight. Variants swap paper and ink (black stock / yellow ink, red stock).
import { build } from "../glsl/chunks.js";
import { Fluid } from "../sim/fluid.js";

const FS = `uniform sampler2D tDye; uniform vec3 uPaper, uInk, uUnder; uniform float uP, uHy, uUnderA, uDot; uniform vec2 uOff;
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float dens(vec2 uv){ return texture(tDye,uv).r; }
void main(){ vec2 uv=vUv+uOff, e=1./vec2(textureSize(tDye,0));
  float d=dens(uv);
  float gx=dens(uv+vec2(e.x*1.5,0.))-dens(uv-vec2(e.x*1.5,0.)), gy=dens(uv+vec2(0.,e.y*1.5))-dens(uv-vec2(0.,e.y*1.5));
  // paper: flat stock with fibre and a little tooth
  vec2 px=vUv*uRes; float fib=vn(px*vec2(.04,.6))*.5+vn(px*.25)*.5;
  vec3 col=uPaper*(.9+.1*fib); col*=1.-.35*pow(length(vUv-.5)*1.3,2.5);
  // red underprint, misregistered, flashes on drops and swells
  float du=texture(tDye,uv+vec2(.006,-.009)).r; col=mix(col,uUnder,smoothstep(.16,.3,du)*uUnderA);
  // halftone fringe: dot area follows density below the solid threshold
  vec2 q=mat2(.7071,-.7071,.7071,.7071)*px/uDot; vec2 c=fract(q)-.5; float r=sqrt(clamp(d/.2,0.,1.))*.62;
  float dots=1.-smoothstep(r-.08,r+.08,length(c));
  float solid=smoothstep(.17,.24,d+.02*(fib-.5));
  float ink=max(solid,dots*step(.012,d));
  // wet edge: a darker rim where the density falls off, and a gloss highlight from the density slope
  float g=length(vec2(gx,gy)); vec3 n=normalize(vec3(-gx*14.,-gy*14.,1.));
  float spec=pow(max(dot(reflect(vec3(0,0,-1),n),normalize(vec3(-.5,.6,1.))),0.),40.)*solid*smoothstep(.0,.08,g);
  vec3 inkC=uInk*(1.-.5*smoothstep(.02,.12,g)*solid);
  col=mix(col,inkC,ink)+vec3(spec)*(.55+.6*uHy);
  o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.); }`;

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = c => c.map(x => Math.pow(x, 2.2));
const YEL = lin(hex("#ffd21e")), BLK = lin(hex("#0b0a09")), RED = lin(hex("#e81c1c")), BONE = lin(hex("#ece4d2"));
const LOOKS = [{ paper: YEL, ink: BLK, under: RED }, { paper: RED, ink: BLK, under: YEL }, { paper: BLK, ink: YEL, under: RED }, { paper: BONE, ink: BLK, under: RED }];

export function HeartMachineWet(gx) {
  const pWet = gx.program(build(FS, ["hash"]), "hmWet");
  const F = new Fluid(gx, 128, 58, 960, 432), progs = [pWet, ...F.progs];
  let st = null;
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ink = k => [k, k, k];
  function hit(c, R, x, y, size, hy) {   // a thrown ink hit: core + streaks flung along the throw direction
    const a = R() * 6.283, sp = 500 + 900 * hy;
    F.splat(c, x, y, Math.cos(a) * sp * .3, Math.sin(a) * sp * .3, ink(.9), .0011 * size);
    for (let k = 0; k < 5; k++) { const t = a + (R() - .5) * 1.1, d = (.02 + R() * .07) * size;
      F.splat(c, x + Math.cos(t) * d * .45, y + Math.sin(t) * d, Math.cos(t) * sp, Math.sin(t) * sp, ink(.5), .00012 * size); }
  }
  function spray(c, R, x, y) { for (let k = 0; k < 14; k++) { const a = R() * 6.283, d = .01 + R() * .09; F.splat(c, x + Math.cos(a) * d * .45, y + Math.sin(a) * d, Math.cos(a) * 80, Math.sin(a) * 80, ink(.6), .000025 + R() * .00006); } }
  const clips = {
    hmWet(T, a) { const S = a.S, c = { uRes: [128, 58], uTime: a.now, uFrame: 0 }, bt = Math.floor(S.beat);
      if (!st || st.v !== a.v) { st = { v: a.v, R: rnd(a.v * 977 + 13), lb: bt, ld: S.drop, ls: 0, blot: null, under: 0, look: LOOKS[[0, 0, 2, 1, 0, 3][a.v % 6]] };
        for (let k = 0; k < 8; k++) F.step(c, 1 / 60, { dyeDiss: 40, velDiss: 40, iters: 2 });   // wipe the previous print
        hit(c, st.R, .3 + st.R() * .4, .3 + st.R() * .4, 1.4, a.hy); }
      const R = st.R;
      if (S.drop < st.ld - .5) { for (let k = 0; k < 9; k++) { const an = k / 9 * 6.283 + R(); F.splat(c, .5, .5, Math.cos(an) * 1400, Math.sin(an) * 1400, ink(1.2), .003); } st.under = 1; }
      st.ld = S.drop;
      if (bt !== st.lb) { st.lb = bt; const n = S.sect === "peak" ? 2 : S.sect === "breakdown" ? (bt % 2 ? 0 : 1) : 1; for (let k = 0; k < n; k++) hit(c, R, .08 + R() * .84, .1 + R() * .8, .7 + R() * .9 * (.4 + a.hy), a.hy); }
      if (S.snare && !st.ls) spray(c, R, .1 + R() * .8, .15 + R() * .7); st.ls = S.snare ? 1 : 0;
      const big = (S.noteK === "blah" || S.noteK === "tease") && S.note > .05;
      if (big) { if (!st.blot) st.blot = [.3 + R() * .4, .3 + R() * .4];
        const [x, y] = st.blot, gr = S.noteK === "blah" ? .0015 + .012 * S.noteP : .0012 + .003 * S.noteP;
        F.splat(c, x, y, 0, 0, ink(.35 * S.note), gr);
        for (let k = 0; k < 6; k++) { const an = k / 6 * 6.283 + S.noteP * 2; F.splat(c, x + Math.cos(an) * .015, y + Math.sin(an) * .03, Math.cos(an) * 260 * S.note, Math.sin(an) * 260 * S.note, ink(0), .0018); }
        if (S.noteK === "blah") st.under = Math.max(st.under, .5 * S.note); }
      else st.blot = null;
      F.step(c, 1 / 60, { curl: 2 + 4 * a.hy, iters: 14, velDiss: 3, dyeDiss: S.sect === "breakdown" ? .5 : .12 + .3 * a.hy });   // low curl + fast velocity loss: hits fling and stop like real ink (hmInk is the swirling one)
      st.under *= .94;
      const sh = (a.P || 0) * .004 * a.hy, L = st.look;
      gx.pass(pWet, T, { uRes: [T.w, T.h], uTime: a.now, uFrame: 0, tDye: F.dye.read, uP: a.P, uHy: a.hy, uPaper: L.paper, uInk: L.ink, uUnder: L.under, uUnderA: st.under, uDot: Math.max(3, T.h / 140), uOff: [(Math.random() - .5) * sh, (Math.random() - .5) * sh] }); },
  };
  const ok = () => progs.every(p => p.done && p.ok);
  return { progs, ok, clips };
}
