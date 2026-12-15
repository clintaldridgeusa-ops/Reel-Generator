// GOT THAT (A side) — Clint's world at a pastel sunset. 65k birds keep finding his marks in the sky:
// the six-dot smiley, the Y sigil, the koi. Pillar ghosts stand on the horizon and watch.
import { build } from "../glsl/chunks.js";
import { Particles } from "../sim/particles.js";
import { Camera } from "../core/camera.js";
const FORM = `uniform float uForm, uMorph, uScatter;
float koi(vec3 p){ float t=uTime*1.2; vec3 q=p; q.y-=sin(q.x*1.3-t)*.35; float body=sdEll(q-vec3(.4,0.,0.),vec3(2.,.75,.35));
  vec3 tq=q-vec3(-1.9,0.,0.); tq.xy=rot(sin(t)*.4)*tq.xy; float tail=sdEll(tq-vec3(-.6,.45,0.),vec3(.8,.3,.08)); tail=min(tail,sdEll(tq-vec3(-.6,-.45,0.),vec3(.8,.3,.08)));
  float fin=sdEll(q-vec3(.6,-.8,0.),vec3(.5,.25,.06)); return min(min(body,tail),fin); }
float formD(vec3 p, float f){ vec3 q=(p-vec3(0.,2.1,0.))*1.45; q.xz=rot(sin(uTime*.2)*.25)*q.xz;
  if(f<.5){ // six-dot smiley: a ring, two eyes, a four-dot grin
    float d=abs(length(q.xy)-2.3)-.12; d=max(d,abs(q.z)-.25);
    d=min(d,length(q-vec3(-.75,.7,0.))-.32); d=min(d,length(q-vec3(.75,.7,0.))-.32);
    for(int i=0;i<4;i++){ float a=-2.35+float(i)*.52; d=min(d,length(q-vec3(cos(a)*1.3,sin(a)*1.3+.05,0.))-.26); } return d; }
  if(f<1.5){ float d=sdCap(q,vec3(0.,-2.,0.),vec3(0.,.2,0.),.22); d=min(d,sdCap(q,vec3(0.,.2,0.),vec3(-1.4,1.9,0.),.22)); d=min(d,sdCap(q,vec3(0.,.2,0.),vec3(1.4,1.9,0.),.22)); return d; }
  if(f<2.5) return koi(q);
  return length(q*vec3(.45,1.,.8))-1.2+.5*gnoise(q+uTime*.3); }`;
const SKY = build(`uniform sampler2D tDen; uniform vec3 uSun; uniform float uGlow, uSherm;
float ghost(vec2 p, float h){ float w=.034+h*.08; float body=sdBox2(p-vec2(0.,h*.5),vec2(w,h*.5)); body=min(body,length(p-vec2(0.,h))-w); float hem=p.y-.006*sin(p.x*300.); return max(body,-hem); }
void main(){ vec2 uv=UV(); float y=uv.y;
  vec3 top=vec3(.18,.12,.34), mid=vec3(.92,.45,.62), low=vec3(1.,.66,.38);
  vec3 sky=mix(low,mid,smoothstep(-.3,.08,y)); sky=mix(sky,top,smoothstep(.02,.55,y));
  float sd=length(uv-uSun.xy); sky+=vec3(1.,.7,.45)*(exp(-sd*6.)*1.1+exp(-sd*1.6)*.25); sky+=vec3(1.,.85,.6)*smoothstep(.07,.065,sd)*1.4;
  // sun bands: the retro cut through the disc
  float band=step(.5,fract((y-uSun.y)*38.+uTime*.15))*smoothstep(uSun.y+.01,uSun.y-.07,y)*smoothstep(.07,.065,sd); sky=mix(sky,mid*.9,band);
  float cl=fbm2(vec2(uv.x*1.4+uTime*.008,y*6.),5); sky=mix(sky,vec3(.75,.42,.65),smoothstep(.55,.75,cl)*smoothstep(.4,.05,abs(y-.25))*.6);
  float hz=-.3; vec3 col=sky; vec2 ruv=uv; bool refl=y<hz; if(refl){ ruv.y=2.*hz-y+.004*sin(uv.x*140.+uTime*2.)*(hz-y)*8.; }
  if(refl){ float ry=ruv.y; vec3 rs=mix(low,mid,smoothstep(-.3,.08,ry)); rs=mix(rs,top,smoothstep(.02,.55,ry)); float rsd=length(ruv-uSun.xy); rs+=vec3(1.,.7,.45)*(exp(-rsd*6.)*1.1+exp(-rsd*1.6)*.25); col=rs; }
  vec2 P=refl?ruv:uv;
  // pillar ghosts on the horizon, swaying, eyes lit when the room is loud
  for(int i=0;i<7;i++){ float fi=float(i); float x=-1.05+fi*.33+.04*sin(fi*7.); float h=.1+.08*h11(fi*3.1); vec2 gp=vec2(P.x-x,P.y-hz);
    gp.x-=sin(uTime*.6+fi*1.7)*.006*gp.y/h*3.;
    float g=ghost(gp,h); col=mix(col,vec3(.22,.12,.3)*(refl?.8:1.),smoothstep(.002,-.002,g));
    float eyes=min(length(gp-vec2(-.011,h-.005)),length(gp-vec2(.011,h-.005)))-.006; col=mix(col,vec3(1.,.8,.95)*(.4+uGlow*1.6),smoothstep(.002,-.002,eyes)); }
  // Sherm: the peacock shrimp on his totem pole, far right. He rises with the room and punches on the kick.
  if(uSherm>.01){ vec2 sp=(P-vec2(.77,hz))/1.1; float H=.1*uSherm;
    float tot=sdBox2(sp-vec2(0.,H*.5),vec2(.012,H*.5)); for(int k=0;k<3;k++){ float yk=(float(k)+.5)/3.*H; tot=min(tot,length((sp-vec2(0.,yk))*vec2(1.,2.2))-.026); }
    vec2 sh=sp-vec2(0.,H+.018); sh.x+=sin(uTime*1.5)*.003;
    float body=1e3; for(int k=0;k<7;k++){ float fk=float(k); vec2 c=vec2(-.05+fk*.016,.012*sin(fk*.55+.4)-.004*fk*fk*.1); body=min(body,length(sh-c)-.013+fk*.0006); }
    float tail=sdBox2(rot(.5)*(sh-vec2(-.06,.0)),vec2(.006,.014)); body=min(body,tail);
    float pk=uBeat.z; vec2 cb=vec2(.06+.025*pk,.0+.01*pk); float claw=min(sdSeg2(sh,vec2(.045,.0),vec2(.055,-.012))-.004,sdSeg2(sh,vec2(.055,-.012),cb)-.004); claw=min(claw,length(sh-cb)-.007);
    float stalk=min(sdSeg2(sh,vec2(.05,.01),vec2(.058,.032))-.0022,sdSeg2(sh,vec2(.045,.01),vec2(.046,.034))-.0022);
    float S=min(min(tot,body),min(claw,stalk)); col=mix(col,vec3(.2,.1,.28)*(refl?.8:1.),smoothstep(.0015,-.0015,S));
    float se=min(length(sh-vec2(.058,.034)),length(sh-vec2(.046,.036)))-.0045; col=mix(col,vec3(.4,1.,.85)*(.7+uGlow*2.),smoothstep(.0015,-.0015,se)); }
  if(refl){ col*=vec3(.55,.45,.65); col=mix(col,vec3(.16,.09,.22),smoothstep(0.,.35,hz-y)*.7); }
  col=mix(col,col*.8,smoothstep(.0015,0.,abs(y-hz)));
  float d=texture(tDen,vUv).r; col*=exp(-d*vec3(1.3,1.5,1.1)*1.5);
  o=vec4(col,6.); }`, ["hash", "noise", "sdf"]); // sdSeg2 lives in sdf
export default {
  id: "gotthat", n: "A4", title: "GOT THAT", track: "Got That", energy: .6, phrase: 64,
  concept: "Clint's world at a pastel sunset. 65,000 birds keep finding his marks in the sky: the six-dot smiley, then the Y sigil, then the koi, then they dissolve into a cloud before the next one. Pillar ghosts stand on the horizon, and their eyes light up when the track gets loud.",
  tech: "GPU flock bound to morphing SDF glyphs (smiley, Y, swimming koi), curl turbulence, density + Beer-Lambert ink, procedural sunset with banded sun, silhouette layer",
  post: { exposure: 1, bloom: .45, halation: .3, halTint: [1, .5, .7], vignette: .4, grain: .03, gain: [1.02, .98, 1.02], sat: 1.05 },
  create(E) { const gx = E.gx, cam = new Camera({ pos: [0, .8, 10], ta: [0, 1, 0], k: 1, hand: .01 }), pSky = gx.program(SKY, "gotthatSky");
    const P = new Particles(gx, { side: 256, chunks: ["cam"],
      spawn: `vec4 spawn(float s){ vec3 r=h33(vec3(s*91.,s*37.,s*13.)); return vec4((r-.5)*vec3(9.,4.,4.)+vec3(0.,2.1,0.),1.); }`,
      force: `${FORM}
vec3 gradF(vec3 p,float f){ const vec2 e=vec2(.04,0.); return vec3(formD(p+e.xyy,f)-formD(p-e.xyy,f),formD(p+e.yxy,f)-formD(p-e.yxy,f),formD(p+e.yyx,f)-formD(p-e.yyx,f))/.08; }
vec3 force(vec3 p,vec3 v,float s,float l){ float fa=floor(uForm), fb=mod(fa+1.,4.); float d=mix(formD(p,fa),formD(p,fb),uMorph); vec3 g=normalize(mix(gradF(p,fa),gradF(p,fb),uMorph)+1e-4);
  float inside=smoothstep(.0,-.15,d); vec3 pull=-g*clamp(d,-.5,3.)*7.; vec3 slide=cross(g,vec3(0.,0.,1.))*(.6+inside*1.5); vec3 turb=curl3(p*.7+uTime*.1)*(.35+uScatter*7.);
  vec3 f=pull*(1.-uScatter)+slide+turb-v*1.6; float sp=length(v); if(sp>4.) f-=v*(sp-4.); return f; }`,
      shade: `vec4 shadeP(vec3 p,vec3 v,float s,float l){ return vec4(vec3(.2+.1*h11(s*5.)), .03); }` });
    let den = null; const sherm = { v: 0 }; const mkDen = (w, h) => { den && den.dispose(); den = gx.target(w >> 1, h >> 1, { half: true }); };
    return { progs: [pSky, ...P.progs], resize(w, h) { mkDen(w, h); },
      preroll(ctx) { const U = { ...ctx.c, ...cam.out, uForm: 0, uMorph: 0, uScatter: 0 }; for (let i = 0; i < 300; i++) P.step({ ...U, uFrame: i + 1, uTime: i / 60 }, 1 / 60, .02); },
      frame(ctx, out) { const { c, S, dt, t } = ctx; if (!den) mkDen(ctx.w, ctx.h); sherm.v += ((S.hype > .55 ? 1 : 0) - sherm.v) * Math.min(1, dt * .8);
        const ph = (S.beat / 32) % 4, form = Math.floor(ph), morph = Math.min(1, Math.max(0, (ph - form - .75) / .25)), scatter = S.drop < 3 ? Math.max(0, 1 - S.drop / 3) : 0;
        const U = { ...c, ...cam.update({ pos: [Math.sin(t * .05) * 1.2, .7 + Math.sin(t * .07) * .3, 10.5 - S.hype * 1.2], ta: [0, 1.1, 0], focal: 1.65 }, t, dt, S), uForm: form, uMorph: morph, uScatter: scatter };
        P.step(U, dt * (.9 + S.hype * .3), .015); gx.clear(den); P.draw(den, U, 1.15);
        gx.pass(pSky, out, { ...U, tDen: den, uSun: [.0, -.22, 0], uGlow: S.hype * (.4 + S.pulse), uSherm: window.FORCE_SHERM ?? sherm.v }); return out; } }; }
};
