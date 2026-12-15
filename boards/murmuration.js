// 05 MURMURATION — 65k starlings at dusk. GPU flock bound to morphing SDF forms, rendered as Beer-Lambert ink against the sky.
import { build } from "../glsl/chunks.js";
import { Particles } from "../sim/particles.js";
import { Camera } from "../core/camera.js";
const FORM = `uniform float uForm, uMorph, uScatter;
float formD(vec3 p, float f){ float t=uTime*.15;
  if(f<.5){ vec3 q=p; q.xz=rot(t)*q.xz; return sdTorus(q.xzy,vec2(2.2,.45+.2*sin(q.x*2.+t*3.))); }
  if(f<1.5){ vec3 q=p; q.xy=rot(t*.7)*q.xy; return length(q*vec3(1.,1.7,1.))-2.+.35*sin(q.x*3.+t*4.)*sin(q.z*2.); }
  if(f<2.5){ vec3 q=p; float a=atan(q.z,q.x); return length(vec2(length(q.xz)-2.,q.y-sin(a*2.+t*2.)*1.1))-.35; }
  vec3 q=p; q.yz=rot(t*.6)*q.yz; return sdGyroid(q,1.1,.12)*1.4+max(0.,length(q)-2.6); }`;
const SKY = build(`uniform sampler2D tDen; uniform vec3 uSun;
void main(){ vec2 uv=UV(); float y=uv.y;
  vec3 top=vec3(.10,.13,.24), mid=vec3(.85,.42,.30), low=vec3(1.,.72,.42);
  vec3 sky=mix(low,mid,smoothstep(-.35,.05,y)); sky=mix(sky,top,smoothstep(0.,.6,y));
  float sd=length(uv-uSun.xy); sky+=vec3(1.,.75,.45)*(exp(-sd*7.)*1.3+exp(-sd*1.8)*.25); sky+=vec3(1.,.9,.7)*smoothstep(.045,.04,sd)*2.;
  // cloud bands catch the light from below
  float cl=fbm2(vec2(uv.x*1.6+uTime*.006,uv.y*7.),5); float band=smoothstep(.55,.75,cl)*smoothstep(.45,.0,abs(y-.18-.1*sin(uv.x*1.3)));
  sky=mix(sky,vec3(.55,.28,.3)*(.7+.6*smoothstep(.3,-.1,y-uSun.y)),band*.75);
  // far ridge + reed line
  float ridge=-.33+.05*fbm2(vec2(uv.x*2.,0.),4); float reeds=-.42+.03*h21(vec2(floor(uv.x*220.),3.))*step(.6,fbm2(vec2(uv.x*3.,1.),2));
  vec3 col=sky; col=mix(col,vec3(.07,.06,.09),smoothstep(ridge+.003,ridge-.003,y)); col=mix(col,vec3(.02,.018,.03),smoothstep(reeds+.003,reeds-.003,y));
  float d=texture(tDen,vUv).r; col*=exp(-d*vec3(1.1,1.2,1.3)*1.6);
  o=vec4(col,6.); }`, ["hash", "noise"]);
export default {
  id: "murmuration", n: "05", title: "MURMURATION", energy: .55, phrase: 64,
  concept: "65,000 starlings over a marsh at dusk. The flock is pulled toward shapes that morph every phrase (ring, cloud, wave, lattice) but never quite holds them. On the drop it scatters and finds the next one. The birds are drawn as ink: darker where they're dense, translucent at the edges.",
  tech: "GPU particle flock (float state textures), SDF attractor fields with morphing forms, curl-noise turbulence, density accumulation + Beer-Lambert compositing, procedural dusk sky",
  post: { exposure: 1, bloom: .35, halation: .25, vignette: .4, grain: .03, tonemap: 1, gain: [1.03, 1, .96], sat: .95 },
  create(E) { const gx = E.gx, cam = new Camera({ pos: [0, .3, 9], ta: [0, .4, 0], k: 1, hand: .01 }), pSky = gx.program(SKY, "sky");
    const P = new Particles(gx, { side: 256, chunks: ["cam"],
      spawn: `vec4 spawn(float s){ vec3 r=h33(vec3(s*91.,s*37.,s*13.)); return vec4((r-.5)*vec3(8.,3.,6.)+vec3(0.,1.,0.),1.); }`,
      force: `${FORM}
vec3 gradF(vec3 p,float f){ const vec2 e=vec2(.05,0.); return vec3(formD(p+e.xyy,f)-formD(p-e.xyy,f),formD(p+e.yxy,f)-formD(p-e.yxy,f),formD(p+e.yyx,f)-formD(p-e.yyx,f))/.1; }
vec3 force(vec3 p,vec3 v,float s,float l){ float fa=floor(uForm), fb=fa+1.; float d=mix(formD(p,fa),formD(p,mod(fb,4.)),uMorph); vec3 g=normalize(mix(gradF(p,fa),gradF(p,mod(fb,4.)),uMorph)+1e-4);
  vec3 pull=-g*clamp(d,-1.,3.)*4.5; vec3 swirl=cross(g,vec3(0.,1.,0.))*1.6; vec3 turb=curl3(p*.6+uTime*.08)*(.5+uScatter*6.);
  vec3 f=pull*(1.-uScatter)+swirl+turb-v*1.1; float sp=length(v); if(sp>3.5) f-=v*(sp-3.5); return f; }`,
      shade: `vec4 shadeP(vec3 p,vec3 v,float s,float l){ return vec4(vec3(.22+.1*h11(s*5.)), .022); }` });
    let den = null; const mkDen = (w, h) => { den && den.dispose(); den = gx.target(w >> 1, h >> 1, { half: true }); };
    return { progs: [pSky, ...P.progs], resize(w, h) { mkDen(w, h); },
      preroll(ctx) { const U = { ...ctx.c, ...cam.out, uForm: 0, uMorph: 0, uScatter: 0 }; for (let i = 0; i < 240; i++) P.step({ ...U, uFrame: i + 1, uTime: ctx.t - 4 + i / 60 }, 1 / 60, .02); },
      frame(ctx, out) { const { c, S, dt, t } = ctx; if (!den) mkDen(ctx.w, ctx.h);
        const ph = (S.beat / 32) % 4, form = Math.floor(ph), morph = Math.min(1, Math.max(0, (ph - form - .7) / .3)), scatter = S.drop < 4 ? Math.max(0, 1 - S.drop / 4) : 0;
        const U = { ...c, ...cam.update({ pos: [Math.sin(t * .05) * 2, .4 + Math.sin(t * .07) * .4, 9 - Math.sin(t * .04) * 1.5], ta: [0, .7, 0], focal: 1.6 }, t, dt, S), uForm: form, uMorph: morph, uScatter: scatter };
        P.step(U, dt * (.85 + S.hype * .4), .02); gx.clear(den); P.draw(den, U, 1.1);
        gx.pass(pSky, out, { ...U, tDen: den, uSun: [-.55 + .02 * Math.sin(t * .01), -.2, 0] }); return out; } }; }
};
