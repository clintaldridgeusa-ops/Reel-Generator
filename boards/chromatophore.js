// 02 CHROMATOPHORE — cephalopod skin at macro scale. Reaction-diffusion as living pigment, thin-film iridophores, shallow DOF.
import { build } from "../glsl/chunks.js";
import { ReactionDiffusion } from "../sim/rd.js";
const RENDER = build(`uniform sampler2D tRD; uniform vec2 uPx; uniform float uOpen, uPan;
void main(){ vec2 p=UV(); vec2 uv=vUv;
  // macro lens: slow drift + barrel bulge, sim tiles seamlessly
  vec2 q=(uv-.5); q*=1.-.12*dot(q,q); vec2 s=q*vec2(uRes.x/uRes.y,1.)*.8+vec2(uPan,uPan*.37)+.5;
  float B=texture(tRD,s).g; float bx=texture(tRD,s+vec2(uPx.x,0)).g-texture(tRD,s-vec2(uPx.x,0)).g, by=texture(tRD,s+vec2(0,uPx.y)).g-texture(tRD,s-vec2(0,uPx.y)).g;
  vec3 n=normalize(vec3(-bx*9.,-by*9.,1.)); vec3 v=vec3(0,0,1); vec3 L=normalize(vec3(-.5,.6,.65));
  // chromatophores open on the kick: the pigment threshold slides
  float pig=smoothstep(.27-uOpen*.04,.31-uOpen*.04,B), core=smoothstep(.29,.33,B), deep=smoothstep(.335,.37,B);
  vec3 oxb=vec3(.28,.025,.02), saff=vec3(.95,.45,.07), ink=vec3(.015,.006,.01), gold=vec3(1.,.72,.25);
  vec3 skin=vec3(.42,.3,.24)*.5;
  vec3 irid=thinFilm(dot(n,v), 1.4+fbm2(s*12.,3)*2.5)*vec3(.2,.75,.8);
  float glint=smoothstep(.55,.8,fbm2(s*9.+uTime*.02,3)); vec3 alb=mix(skin+irid*.25*glint, mix(saff,oxb,core), pig); alb=mix(alb,ink,deep);
  float wrap=max((dot(n,L)+.4)/1.4,0.); vec3 col=alb*(wrap*1.3+.08);
  col+=vec3(1.,.55,.4)*.12*(1.-pig)*pow(1.-dot(n,v),2.);                 // subsurface glow of thin skin
  col+=softbox(reflect(-v,n),normalize(vec3(-.4,.5,.75)),vec2(.35,.2),vec3(1.))*fres(dot(n,v),.03)*2.5; // wet mucus highlight
  col+=gold*.5*core*pow(fbm2(s*90.+uTime*.1,2),3.);                       // reflective flecks
  o=vec4(col, 1.2+abs(p.y+.05*sin(uTime*.2))*2.2); }`, ["hash", "noise", "light"]);
export default {
  id: "chromatophore", n: "02", title: "CHROMATOPHORE", energy: .5, phrase: 64,
  concept: "Cuttlefish skin at macro scale. A reaction-diffusion field is the living pigment. The kick opens the chromatophores, the bass pushes the pattern between spots, stripes and labyrinth, and iridescent cells shimmer wherever the pigment thins.",
  tech: "Gray-Scott reaction-diffusion (spatially varying feed/kill), relief normals from the field, thin-film interference, wet specular, macro lens drift + tilt DOF",
  post: { exposure: 1.1, bloom: .5, halation: .3, halTint: [1, .4, .2], vignette: .5, grain: .03, aperture: .7, focus: 1.2, gain: [1.05, .98, .93], sat: 1.05 },
  create(E) { const gx = E.gx, pR = gx.program(RENDER, "chromaRender");
    const rd = new ReactionDiffusion(gx, 512, 512, {
      fk: `uniform float uBias, uKill; vec2 fk(vec2 uv){ float n=fbm2(uv*3.+uTime*.01,3); float m=fbm2(uv*2.-7.+uTime*.008,2); return vec2(.026+.03*n+uBias*.008, .057+.006*m+uKill); }`,
      seed: `uniform vec3 uSeed; float seedB(vec2 uv){ if(uFrame<2) return step(.97,h21(floor(uv*90.)))*.7; vec2 d=uv-uSeed.xy; return uSeed.z*smoothstep(.012,.0,length(d)); }` });
    let pan = 0, open = 0, lb = -1;
    return { rd, progs: [pR, ...rd.progs],
      frame(ctx, out) { const { c, S, dt, t } = ctx; open += ((S.kick ? 1 : 0) - open * 4) * dt * 6 + (S.kick ? .9 : 0); open = Math.min(1, Math.max(0, open)); pan += dt * (.004 + .01 * S.hype);
        let seed = [0, 0, 0]; if (S.beat !== lb) { lb = S.beat; const r = Math.sin(S.beat * 12.9898) * 43758.5453; seed = [r - Math.floor(r), (r * 7.1) % 1, .8]; }
        rd.step({ ...c, uFrame: 9999, uBias: S.bass * S.hype, uKill: -S.drop < 0 && S.drop < 3 ? -.003 : 0, uSeed: seed }, 12, [1, .5], 1);
        gx.pass(pR, out, { ...c, tRD: rd.tex, uPx: [1 / 512, 1 / 512], uOpen: Math.max(open, S.pulse * S.hype), uPan: pan }); return out; },
      preroll(ctx) { for (let i = 0; i < 160; i++) rd.step({ ...ctx.c, uFrame: i, uBias: 0, uKill: 0, uSeed: [0, 0, 0] }, 12, [1, .5], 1); },
      post(ctx) { return { focus: 1.2 + .3 * Math.sin(ctx.t * .15) }; } }; }
};
