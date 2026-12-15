// VISCOUS (B side) — honey, oil and pigment under glass. A slow, heavy fluid; thin-film rainbows on the oil slick;
// on the drop, a comb drags the whole surface into feathers. Quiet master, so the board breathes slowly.
import { build } from "../glsl/chunks.js";
import { Fluid } from "../sim/fluid.js";
const OPS = build(`uniform sampler2D tSrc; uniform int uOp; uniform vec2 uC, uM; uniform float uR, uZ, uU, uSp, uAsp; uniform vec3 uCol;
void main(){ vec2 p=vUv*vec2(uAsp,1.), c=uC*vec2(uAsp,1.); vec2 src=p;
  if(uOp==1){ vec2 q=p-c; float d=length(q); if(d<uR){ o=vec4(uCol,1.); return; } src=c+q*sqrt(max(0.,1.-uR*uR/(d*d))); }
  else if(uOp==3){ vec2 q=p-c; float d=length(q); src=c+rot(uZ*exp(-d/uU))*q; }
  else if(uOp==2){ vec2 N=vec2(-uM.y,uM.x); float d=dot(p-c,N); d=abs(mod(d+uSp*.5,uSp)-uSp*.5); src=p-uM*uZ*uU/(d+uU); }
  else if(uOp==4){ float dx=p.x-c.x; src=p+vec2(0.,uZ*exp(-dx*dx/(uU*uU))*smoothstep(c.y-.6,c.y,p.y)); }
  o=texture(tSrc,src/vec2(uAsp,1.)); }`);
// dye channels: r = honey (thick amber), g = oil (thin dark film), b = cream
const RENDER = build(`uniform sampler2D tDye; uniform vec2 uTx; uniform vec3 uKey;
void main(){ vec2 uv=vUv; vec3 c=max(texture(tDye,uv).rgb,0.);
  float hx=dot(texture(tDye,uv+vec2(uTx.x,0)).rgb-texture(tDye,uv-vec2(uTx.x,0)).rgb,vec3(1.,.6,.8)), hy=dot(texture(tDye,uv+vec2(0,uTx.y)).rgb-texture(tDye,uv-vec2(0,uTx.y)).rgb,vec3(1.,.6,.8));
  vec3 n=normalize(vec3(-hx*1.4,-hy*1.4,1.)); vec3 v=vec3(0,0,1), L=normalize(uKey);
  vec3 base=vec3(.05,.025,.012);                                     // dark tray under everything
  vec3 honey=vec3(1.,.55,.08), cream=vec3(.95,.86,.7);
  vec3 col=base;
  col=mix(col,honey*(.35+.65*exp(-c.r*.6)),1.-exp(-c.r*2.2));        // honey: deeper colour where thicker
  col=mix(col,cream,1.-exp(-c.b*2.5));
  // oil: thin-film interference, the thickness is the dye itself
  vec3 film=thinFilm(dot(n,v),.8+c.g*2.4+fbm2(uv*6.+uTime*.01,3)*.6);
  col=mix(col,col*.25+film*.55,1.-exp(-c.g*3.));
  // the light through the honey (fake subsurface) and the wet specular
  col+=honey*.4*pow(max(dot(n,L),0.),2.)*(1.-exp(-c.r*1.5));
  col+=softbox(reflect(-v,n),L,vec2(.4,.25),vec3(1.,.95,.85))*fres(dot(n,v),.04)*3.;
  col+=vec3(1.)*pow(max(dot(reflect(-L,n),v),0.),160.)*1.5;
  o=vec4(col,0.); }`, ["hash", "noise", "light"]);
const FIELD = `uniform float uStir; vec2 fieldForce(vec2 uv){ return curl2(uv*vec2(1.8,1.)*1.3, uTime*.03)*(3.5+uStir*8.)+vec2(0.,-.6)*smoothstep(.7,1.,uv.y); }`;
const fr = x => x - Math.floor(x), rnd = n => fr(Math.sin(n * 12.9898) * 43758.5453);
export default {
  id: "viscous", n: "B5", title: "VISCOUS", track: "Viscous", energy: .3, phrase: 96,
  concept: "Honey, oil and cream poured into a dark tray under glass. Everything moves at the speed of syrup. Each phrase pours a new ribbon, the oil slick shimmers with thin-film colour, and on the drop a comb drags the whole surface into feathers that slowly melt back together.",
  tech: "stable-fluids current with heavy damping, exact pour (drop) and comb (tine) operators, vortex stirs, thin-film interference on oil, height-from-dye relief, subsurface fake, wet specular",
  post: { exposure: 1.05, bloom: .5, halation: .35, halTint: [1, .55, .15], vignette: .55, grain: .025, ca: .15, gain: [1.03, 1, .94], sat: 1 },
  create(E) { const gx = E.gx, pR = gx.program(RENDER, "viscousRender"), pO = gx.program(OPS, "viscousOps"); let fl = null, lastBeat = -1, asp = 16 / 9, comb = null, drip = null;
    const mk = (w, h) => { asp = w / h; fl = new Fluid(gx, Math.round(80 * asp), 80, Math.round(900 * asp), 900, { field: FIELD }); };
    const op = (c, u) => { gx.pass(pO, fl.dye.write, { ...c, tSrc: fl.dye.read, uAsp: asp, uC: [0, 0], uM: [1, 0], uR: 0, uZ: 0, uU: .1, uSp: .1, uCol: [0, 0, 0], ...u }); fl.dye.swap(); };
    const pour = (c, b, big) => { const x = .15 + .7 * rnd(b * 1.7), y = .15 + .7 * rnd(b * 3.1), kind = b % 3;
      const col = kind === 0 ? [1.6, 0, 0] : kind === 1 ? [0, 1.2, 0] : [0, 0, 1.2]; op(c, { uOp: 1, uC: [x, y], uR: (big ? .07 : .04) + .03 * rnd(b * 5.3), uCol: col }); };
    return { get progs() { return [pR, pO, ...(fl ? fl.progs : [])]; }, resize(w, h) { if (!fl) mk(w, h); },
      preroll(ctx) { if (!fl) mk(ctx.w, ctx.h); for (let b = 0; b < 14; b++) pour(ctx.c, b + 100, true); for (let i = 0; i < 6; i++) op(ctx.c, { uOp: 3, uC: [rnd(i * 4.4), rnd(i * 5.5)], uZ: (rnd(i * 6.6) - .5) * 6, uU: .15 });
        for (let i = 0; i < 360; i++) { const c = { ...ctx.c, uFrame: i + 2, uTime: i / 60 }; if (i % 40 === 0) pour(c, 200 + i, false); fl.step({ ...c, uStir: .3 }, 1 / 60, { curl: 3, iters: 10, velDiss: .7, dyeDiss: .002 }); } },
      frame(ctx, out) { const { c, S, dt } = ctx; if (!fl) mk(ctx.w, ctx.h);
        if (lastBeat < 0) lastBeat = S.beat;
        while (lastBeat < S.beat) { lastBeat++; if (lastBeat % 4 === 0) pour(c, lastBeat, S.hype > .6); if (lastBeat % 16 === 4) op(c, { uOp: 3, uC: [rnd(lastBeat * 7.7), rnd(lastBeat * 8.8)], uZ: (rnd(lastBeat * 6.6) - .5) * 4, uU: .12 }); }
        // drips: a honey thread hangs from the top edge and stretches down, one per phrase
        if (!drip && lastBeat % 16 === 10) { drip = { x: .1 + .8 * rnd(lastBeat * 2.3), k: 0 }; op(c, { uOp: 1, uC: [drip.x, .97], uR: .035, uCol: [1.6, 0, 0] }); }
        if (drip) { op(c, { uOp: 4, uC: [drip.x, 1], uZ: dt * .12, uU: .012 + .01 * drip.k }); drip.k += dt; if (drip.k > 4) drip = null; }
        // the crown: on the drop, a ring of beads is struck into the surface, then the comb drags it
        if (S.drop < .05 && !comb) { const cx = .3 + .4 * rnd(S.beat * 9.1), cy = .35 + .3 * rnd(S.beat * 4.7);
          for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; op(c, { uOp: 1, uC: [cx + Math.cos(a) * .16 / asp, cy + Math.sin(a) * .16], uR: .022, uCol: i % 2 ? [0, 0, 1.2] : [1.6, 0, 0] }); }
          op(c, { uOp: 1, uC: [cx, cy], uR: .06, uCol: [0, 1.2, 0] }); comb = { k: 0, ang: rnd(S.beat) * 6.28 }; }
        if (comb) { op(c, { uOp: 2, uC: [.5, .5], uM: [Math.cos(comb.ang), Math.sin(comb.ang)], uZ: .02, uU: .02, uSp: .09 }); comb.k += dt; if (comb.k > 1.2) comb = null; }
        op(c, { uOp: 3, uC: [.5 + .25 * Math.sin(ctx.t * .03), .5 + .2 * Math.cos(ctx.t * .027)], uZ: dt * (.06 + .2 * S.hype), uU: .4 });
        fl.step({ ...c, uStir: S.bass * S.hype }, dt, { curl: 2 + S.mid * 3, iters: 10, velDiss: .7, dyeDiss: .002 });
        gx.pass(pR, out, { ...c, tDye: fl.dye.read, uTx: [1.5 / fl.dye.w, 1.5 / fl.dye.h], uKey: [-.4 + .2 * Math.sin(ctx.t * .05), .5, .75] }); return out; } }; }
};
