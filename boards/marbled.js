// 03 SUMINAGASHI — floating ink. Exact marbling operators (drop + tine, after the mathematical-marbling literature,
// own implementation) applied to a dye field that also rides a slow stable-fluids current. Subtractive pigment on washi.
import { build } from "../glsl/chunks.js";
import { Fluid } from "../sim/fluid.js";
const OPS = build(`uniform sampler2D tSrc; uniform int uOp; uniform vec2 uC, uM; uniform float uR, uZ, uU, uSp, uAsp; uniform vec3 uCol;
void main(){ vec2 p=vUv*vec2(uAsp,1.), c=uC*vec2(uAsp,1.); vec2 src=p;
  if(uOp==1){ vec2 q=p-c; float d=length(q); if(d<uR){ o=vec4(uCol,1.); return; } src=c+q*sqrt(max(0.,1.-uR*uR/(d*d))); }
  else if(uOp==3){ vec2 q=p-c; float d=length(q); float a=uZ*exp(-d/uU); src=c+rot(a)*q; }
  else if(uOp==2){ vec2 N=vec2(-uM.y,uM.x); float d=dot(p-c,N); if(uSp>0.) d=abs(mod(d+uSp*.5,uSp)-uSp*.5); else d=abs(d); src=p-uM*uZ*uU/(d+uU); }
  o=texture(tSrc,src/vec2(uAsp,1.)); }`);
const RENDER = build(`uniform sampler2D tDye; uniform vec2 uDyeTexel; uniform vec3 uK0, uK1, uK2, uPaper;
void main(){ vec2 uv=vUv; vec2 p=UV();
  vec3 c=max(texture(tDye,uv).rgb,0.);
  vec3 cx=texture(tDye,uv+vec2(uDyeTexel.x,0)).rgb-texture(tDye,uv-vec2(uDyeTexel.x,0)).rgb, cy=texture(tDye,uv+vec2(0,uDyeTexel.y)).rgb-texture(tDye,uv-vec2(0,uDyeTexel.y)).rgb;
  float edge=length(cx)+length(cy);
  float fib=fbm2(p*vec2(3.,90.)*rot(.3),3)*.6+fbm2(p*vec2(80.,4.)*rot(-.2),3)*.4, pulp=fbm2(p*7.,4), tooth=h21(gl_FragCoord.xy);
  float gran=mix(.85,1.15,fbm2(p*170.,2)*.6+tooth*.4);
  vec3 A=(c.r*uK0+c.g*uK1+c.b*uK2)*gran+(uK0*.5+uK1*.3)*min(edge,1.)*.9;
  vec3 paper=uPaper*(.9+.08*pulp+.06*fib)*(1.-.03*tooth);
  vec3 col=paper*exp(-A*1.4);
  col+=vec3(.9,.92,1.)*.05*smoothstep(.05,.4,edge)*(.5+.5*fib);
  o=vec4(col,0.); }`, ["hash", "noise", "color"]);
const FIELD = `vec2 fieldForce(vec2 uv){ return curl2(uv*vec2(1.8,1.)*1.1, uTime*.03)*2.2; }`;
const fr = x => x - Math.floor(x), rnd = n => fr(Math.sin(n * 12.9898) * 43758.5453);
export default {
  id: "marbled", n: "03", title: "SUMINAGASHI", energy: .3, phrase: 64,
  concept: "Floating ink. Each kick drops pigment or clear water at the same spot, so the rings push outward the way they do on a real tray. On the peaks, a comb drags the surface into feathers while a slow current curls everything. Pigments mix subtractively on washi.",
  tech: "exact marbling drop + tine operators, stable-fluids current with vorticity, Beer-Lambert pigment model, procedural paper",
  post: { tonemap: 0, bloom: .03, halation: 0, vignette: .3, grain: .022, ca: .08, exposure: 1, sat: 1.05 },
  create(E) {
    const gx = E.gx, pR = gx.program(RENDER, "marbledRender"), pO = gx.program(OPS, "marbledOps"); let fl = null, lastBeat = -1, site = null, comb = null, n = 0, asp = 16 / 9;
    const INK = [[1.6, 0, 0], [0, 1.3, 0], [.25, 0, 1.1], [.5, .55, 0], [.35, 0, 0], [0, .45, .2]];
    const mk = (w, h) => { asp = w / h; fl = new Fluid(gx, Math.round(96 * asp), 96, Math.round(1024 * asp), 1024, { field: FIELD }); };
    const op = (c, u) => { gx.pass(pO, fl.dye.write, { ...c, tSrc: fl.dye.read, uAsp: asp, uC: [0, 0], uM: [1, 0], uR: 0, uZ: 0, uU: .1, uSp: 0, uCol: [0, 0, 0], ...u }); fl.dye.swap(); };
    return {
      get progs() { return [pR, pO, ...(fl ? fl.progs : [])]; },
      resize(w, h) { if (!fl) mk(w, h); },
      frame(ctx, out) { const { c, S, dt } = ctx; if (!fl) mk(ctx.w, ctx.h);
        // catch up on skipped beats when seeking (deterministic: the sheet is a function of the beat history)
        if (lastBeat < 0) lastBeat = Math.max(-1, S.beat - 48);
        while (lastBeat < S.beat) { lastBeat++; const b = lastBeat;
          if (!site || b % 6 === 0) site = { x: .1 + .8 * rnd(b * 1.7), y: .12 + .76 * rnd(b * 3.1), ink: (b / 6 | 0) };
          const clear = b % 3 === 2, r = (clear ? .03 : .045) + .05 * rnd(b * 5.3) + (S.hype > .6 ? .03 : 0);
          op(c, { uOp: 1, uC: [site.x + (rnd(b) - .5) * .04, site.y + (rnd(b * 9) - .5) * .04], uR: r, uCol: clear ? [0, 0, 0] : INK[(site.ink * 2 + b) % 6] });
          if (b % 4 === 3) op(c, { uOp: 3, uC: [rnd(b * 7.7), rnd(b * 8.8)], uZ: (rnd(b * 6.6) - .5) * 5, uU: .08 + .1 * rnd(b * 2.9) });
          if (S.hype > .7 && b % 16 === 8) comb = { k: 0, ang: rnd(b * 2.2) * 6.283, sp: .07 + .05 * rnd(b * 4.4) }; }
        if (comb) { const steps = 4; for (let i = 0; i < steps; i++) op(c, { uOp: 2, uC: [.5, .5], uM: [Math.cos(comb.ang), Math.sin(comb.ang)], uZ: .012, uU: .018, uSp: comb.sp }); comb.k += dt; if (comb.k > .5) comb = null; }
        if (S.drop < .05) op(c, { uOp: 2, uC: [.5, .5], uM: [0, 1], uZ: .25, uU: .05, uSp: .16 });
        op(c, { uOp: 3, uC: [.5 + .3 * Math.sin(ctx.t * .05), .5 + .25 * Math.cos(ctx.t * .043)], uZ: dt * (.15 + .4 * S.hype), uU: .35 });
        fl.step(c, dt, { curl: 4 + S.mid * 6, iters: 12, velDiss: .5, dyeDiss: .004 });
        gx.pass(pR, out, { ...c, tDye: fl.dye.read, uDyeTexel: [1 / fl.dye.w, 1 / fl.dye.h], uPaper: [.86, .80, .68], uK0: [1.5, 1.42, 1.3], uK1: [1.4, 1., .45], uK2: [.2, .75, 1.25] });
        return out; } }; }
};
