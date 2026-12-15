// 04 RELIQUARY — the inside of a fractal shrine. A folded-box fractal as gilded architecture with enamel inlay.
import { build } from "../glsl/chunks.js";
import { Camera } from "../core/camera.js";
const SCENE = build(`uniform float uFold, uScale, uHeat;
vec4 trap; uniform vec3 uRot;
vec2 map(vec3 p){ float k=1.; trap=vec4(1e3); vec3 off=vec3(1.,.82,.62)*uFold;
  for(int i=0;i<4;i++){ p=abs(p); if(p.x<p.y)p.xy=p.yx; if(p.x<p.z)p.xz=p.zx; if(p.y<p.z)p.yz=p.zy;
    p.xy=rot(uRot.x)*p.xy; p.yz=rot(uRot.y)*p.yz;
    p=p*uScale-off*(uScale-1.); k*=uScale; trap=min(trap,vec4(abs(p),dot(p,p))); }
  float d=sdRBox(p,vec3(1.,.55,.5),.12)/k; return vec2(d,1.); }
void main(){ vec2 uv=UV(); vec3 ro=uCamPos, rd=camRay(uv);
  vec3 gold=vec3(1.,.66,.26), lapis=vec3(.04,.12,.5), verm=vec3(.75,.1,.04), iron=vec3(.16,.13,.11), warm=vec3(1.,.8,.55);
  vec2 h=march(ro,rd,12.,1.,170); vec3 col=vec3(.012,.01,.014)+warm*.02*(1.-uv.y);
  if(h.x>0.){ vec3 p=ro+rd*h.x; map(p); vec4 tr=trap; vec3 n=calcN(p,.0008*max(1.,h.x)); vec3 v=-rd;
    float ao=calcAO(p,n,.012); float cav=sat(tr.w*.6);
    // materials by orbit trap: gilt filigree, lapis and vermilion cloisonné, blackened iron in the recesses
    float gk=smoothstep(.5,.2,tr.x), lk=smoothstep(.45,.15,tr.y)*(1.-gk), vk=smoothstep(.4,.12,tr.z)*(1.-gk)*(1.-lk); gk=max(gk*.8,0.);
    vec3 alb=iron; alb=mix(alb,lapis,lk); alb=mix(alb,verm,vk); alb=mix(alb,gold,gk); float metal=gk, rough=mix(.5,.25,gk);
    vec3 L1=normalize(vec3(-.5,.8,.3)), L2=normalize(vec3(.7,-.2,-.6));
    float s1=softShadow(p+n*.002,L1,16.,3.);
    vec3 R=reflect(rd,n); float fr=fres(max(dot(n,v),0.),mix(.04,.9,metal));
    vec3 env=softbox(R,L1,vec2(.5,.3),warm*5.)+softbox(R,L2,vec2(.15,.6),vec3(.4,.6,1.)*1.5)+vec3(.02);
    vec3 dif=alb*(1.-metal)*(max(dot(n,L1),0.)*s1*warm*1.6+max(dot(n,L2),0.)*vec3(.3,.45,.8)*.4+.03);
    vec3 spec=env*mix(vec3(fr),alb*fr+alb*.4,metal)+warm*ggx(n,v,L1,rough)*s1*mix(.3,1.,metal);
    col=(dif+spec)*ao;
    // the inlay glows faintly when the room is loud
    col+=verm*vk*uHeat*.6+lapis*lk*uHeat*.4;
    col=mix(col,vec3(.03,.025,.02),1.-exp(-h.x*.25)); }
  o=vec4(col,h.x>0.?h.x:12.); }`, ["hash", "noise", "sdf", "rm", "cam", "light"]);
export default {
  id: "reliquary", n: "04", title: "RELIQUARY", energy: .65, phrase: 64,
  concept: "The inside of a shrine that folds into itself. One folded-box fractal reads as gilt filigree, lapis and vermilion cloisonné, and blackened iron. Every surface gets its material from where it lands in the fractal's orbit, and the fold limit breathes with the bass so the architecture rearranges itself.",
  tech: "Mandelbox-family distance estimator, orbit-trap material assignment, GGX + softbox environment, soft shadows, cavity AO, slow cinematic dolly with DOF",
  post: { exposure: 1.2, bloom: .7, halation: .4, halTint: [1, .6, .25], vignette: .5, grain: .03, aperture: .5, focus: 1.2, gain: [1.04, 1, .93], lift: [.01, .008, .012], sat: 1 },
  create(E) { const gx = E.gx, pS = gx.program(SCENE, "reliquary"), cam = new Camera({ pos: [0, 0, 3.4], ta: [0, 0, 0], k: 1.2, hand: .006 });
    return { progs: [pS],
      frame(ctx, out) { const { c, S, dt, t } = ctx; const O = window.RQ || {}; const a = t * .035 + (O.a || 0), r = (O.r || 4.6) + .25 * Math.sin(t * .05);
        if (O.cut) cam.cut({ pos: [Math.sin(a) * r, .35 * Math.sin(t * .03), Math.cos(a) * r], ta: [0, 0, 0] });
        const U = { ...c, ...cam.update({ pos: [Math.sin(a) * r, .35 * Math.sin(t * .03), Math.cos(a) * r], ta: [0, 0, 0], focal: 1.7, roll: Math.sin(t * .04) * .06 }, t, dt, S) };
        gx.pass(pS, out, { ...U, uFold: 1 + .04 * Math.sin(t * .07) + S.bass * S.hype * .03, uScale: (O.s || 2.) + .04 * Math.sin(t * .021), uRot: [.35 + .15 * Math.sin(t * .05) + S.pulse * S.hype * .02, .22 + .1 * Math.sin(t * .037), 0], uHeat: S.hype * (.4 + S.pulse) }); return out; },
      post(ctx) { return { focus: 1.4 }; } }; }
};
