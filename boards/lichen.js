// 06 LICHEN CLOCK — growth as memory. Feedback-driven accretion: fronts expand along a warped field, age, die back, regrow.
import { build } from "../glsl/chunks.js";
import { Feedback } from "../sim/feedback.js";
const GROW = `uniform vec4 uSpore; uniform float uRate;
void main(){ vec2 px=1./uRes; vec4 P=texture(tPrev,vUv); float d=P.r, age=P.g;
  if(uFrame<3){ float s=step(.9993,h21(floor(vUv*uRes))); o=vec4(s,0.,h21(vUv*91.),1.); return; }
  // look for live neighbours along a slowly warped field: anisotropic, branching fronts
  vec2 w=curl2(vUv*3.,uTime*.01)*.6; float g=0.;
  for(int i=0;i<6;i++){ float a=float(i)/6.*TAU+P.b*6.; vec2 dir=vec2(cos(a),sin(a))+w; g=max(g,texture(tPrev,vUv+dir*px*(1.+1.5*h21(vUv*uRes+float(i)))).r); }
  float chance=smoothstep(.35,.75,gnoise(vec3(vUv*uRes*.06,uTime*.15+P.b))*.5+.5+uRate*.25);
  float born=step(.5,g)*step(d,.5)*step(.72,chance);
  float nd=max(d,born); float na=nd>.5?age+1./1400.*(.6+uRate):0.;
  if(na>1.){ nd=0.; na=0.; }                                   // the oldest rings flake away
  float sp=uSpore.z>0.?smoothstep(uSpore.z,0.,length((vUv-uSpore.xy)*vec2(uRes.x/uRes.y,1.))):0.;
  if(sp>.5){ nd=1.; na=0.; }
  o=vec4(nd,na,P.b,1.); }`;
const RENDER = build(`uniform sampler2D tG; uniform vec2 uPx;
void main(){ vec2 uv=vUv; vec4 G=texture(tG,uv); vec2 p=UV();
  float rings=.5+.5*sin(G.g*90.); float h=G.r*(.55+.25*rings+.2*smoothstep(.0,.3,G.g)); float hx=texture(tG,uv+vec2(uPx.x,0)).r-texture(tG,uv-vec2(uPx.x,0)).r, hy=texture(tG,uv+vec2(0,uPx.y)).r-texture(tG,uv-vec2(0,uPx.y)).r;
  vec3 n=normalize(vec3(-hx*1.5,-hy*1.5,1.)); vec3 L=normalize(vec3(-.6,.5,.6));
  // stone: weathered granite
  float st=fbm2(p*6.,5), sp=step(.82,h21(floor(gl_FragCoord.xy*.5)))*.12; vec3 stone=vec3(.19,.19,.2)*(.7+.5*st)+sp*vec3(.3,.28,.25);
  // lichen by age: sulphur fresh edge → sage → bruised olive → charcoal
  float a=G.g; vec3 lc=a<.04?mix(vec3(1.,.9,.35),vec3(.95,.62,.12),a/.04):a<.35?mix(vec3(.95,.55,.1),vec3(.62,.66,.42),(a-.04)/.31):mix(vec3(.6,.64,.42),vec3(.16,.16,.13),(a-.35)/.65);
  lc*=.75+.3*rings;
  lc*=.8+.35*fbm2(uv*uRes*.08,3);
  vec3 alb=mix(stone,lc,smoothstep(.3,.7,G.r)); float dif=max(dot(n,L),0.);
  vec3 col=alb*(dif*1.25+.22); col+=vec3(1.,.9,.5)*.5*smoothstep(.3,.7,G.r)*(1.-smoothstep(0.,.03,a));   // the living edge glows faintly
  o=vec4(col,0.); }`, ["hash", "noise"]);
export default {
  id: "lichen", n: "06", title: "LICHEN CLOCK", energy: .25, phrase: 96,
  concept: "Growth as memory. Every kick lands a spore on granite. Colonies spread in branching fronts along a slow invisible current, age from sulphur to sage to charcoal, then flake away and leave room for the next. Each frame is built out of the one before it.",
  tech: "recursive framebuffer feedback as a growth automaton, curl-warped anisotropic neighbourhoods, age channel, relief lighting, procedural stone",
  post: { tonemap: 0, exposure: 1.05, bloom: .2, halation: .1, vignette: .45, grain: .03, sat: .9, lift: [.01, .012, .01] },
  create(E) { const gx = E.gx, pR = gx.program(RENDER, "lichenRender"); let fb = null, lb = -1;
    const mk = (w, h) => { fb = new Feedback(gx, Math.round(w * .6), Math.round(h * .6), GROW, ["curl"]); };
    const B = { get progs() { return [pR, ...(fb ? fb.progs : [])]; }, resize(w, h) { if (!fb) mk(w, h); },
      frame(ctx, out) { const { c, S } = ctx; if (!fb) mk(ctx.w, ctx.h); let sp = [0, 0, 0, 0];
        if (S.beat !== lb) { lb = S.beat; const r = Math.sin(S.beat * 12.9898) * 43758.5453, r2 = Math.sin(S.beat * 78.233) * 43758.5453; if (S.beat % 4 === 0) sp = [r - Math.floor(r), r2 - Math.floor(r2), .004 + .006 * S.bass, 0]; }
        const steps = 1 + Math.round(S.hype * 2); for (let i = 0; i < steps; i++) fb.step({ ...c, uSpore: i ? [0, 0, 0, 0] : sp, uRate: S.hype });
        gx.pass(pR, out, { ...c, tG: fb.tex, uPx: [1 / fb.pp.w, 1 / fb.pp.h] }); return out; },
      preroll(ctx) { if (!fb) mk(ctx.w, ctx.h); for (let i = 0; i < 400; i++) { const r = Math.sin(i * 3.7) * 43758.5453; fb.step({ ...ctx.c, uFrame: i + 1, uSpore: i % 60 === 0 ? [r - Math.floor(r), (r * 7.3) % 1, .006, 0] : [0, 0, 0, 0], uRate: .6 }); } } }; return B; }
};
