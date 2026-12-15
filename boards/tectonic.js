// 08 TECTONIC HYMN — a flyover of new crust. Domain-warped basalt, molten fissures that carry the bassline, ash-heavy air.
import { build } from "../glsl/chunks.js";
import { Particles } from "../sim/particles.js";
import { Camera } from "../core/camera.js";
const SCENE = build(`uniform float uFlow, uHeat;
float hgt(vec2 p, int oct){ vec2 q=p*.22; q+=.55*vec2(fbm2(q*1.3+3.1,4),fbm2(q*1.3+7.7,4)); float r=ridged3(vec3(q,1.3),oct); return r*2.6+fbm2(p*.6,3)*.25-.4; }
float crack(vec2 p){ vec2 q=p*.22; q+=.55*vec2(fbm2(q*1.3+3.1,4),fbm2(q*1.3+7.7,4)); vec2 w=worley3(vec3(q*2.4,.5)).xy; return w.y-w.x; }
vec2 map(vec3 p){ return vec2(p.y-hgt(p.xz,6),1.); }
void main(){ vec2 uv=UV(); vec3 ro=uCamPos, rd=camRay(uv); vec3 sun=normalize(vec3(-.6,.18,-.75));
  vec3 sky=mix(vec3(.32,.11,.05),vec3(.02,.02,.03),smoothstep(-.05,.35,rd.y)); sky+=vec3(1.,.4,.15)*pow(max(dot(rd,sun),0.),12.)*1.4+vec3(1.,.6,.3)*pow(max(dot(rd,sun),0.),200.)*4.;
  float t=.5; float hit=-1.; for(int i=0;i<160;i++){ vec3 p=ro+rd*t; float d=p.y-hgt(p.xz,5); if(d<.002*t){ hit=t; break; } t+=max(d*.45,.01*t); if(t>60.) break; }
  vec3 col=sky;
  if(hit>0.){ vec3 p=ro+rd*hit; vec2 e=vec2(.01*hit*.1+.004,0.); float hc=hgt(p.xz,7); vec3 n=normalize(vec3(hgt(p.xz-e.xy,7)-hgt(p.xz+e.xy,7),2.*e.x,hgt(p.xz-e.yx,7)-hgt(p.xz+e.yx,7)));
    float cr=crack(p.xz); float valley=smoothstep(1.6,.2,hc); float lava=smoothstep(.06,.0,cr)*(.35+.65*valley);
    float wave=.5+.5*sin(p.x*.4+p.z*.3-uFlow*2.); float glowL=smoothstep(.3,.0,cr)*valley;
    vec3 basalt=vec3(.05,.045,.045)*(.5+1.*fbm2(p.xz*3.,4)); basalt=mix(basalt,vec3(.12,.11,.1),smoothstep(.6,.9,n.y)*smoothstep(1.3,2.2,hc)*.6);   // ash on the ridges
    float sh=1.; { float tt=.05; for(int i=0;i<24;i++){ vec3 q=p+n*.01+sun*tt; float d=q.y-hgt(q.xz,4); sh=min(sh,10.*d/tt); tt+=clamp(d,.05,.6); if(sh<.01||tt>12.) break; } sh=sat(sh); }
    vec3 ember=mix(vec3(1.,.18,.02),vec3(1.,.75,.3),wave*uHeat);
    col=basalt*(max(dot(n,sun),0.)*sh*vec3(1.,.55,.3)*4.+vec3(.12,.1,.13)*(.5+.5*n.y)+vec3(1.,.45,.2)*.6*pow(1.-max(dot(n,-rd),0.),3.))+basalt*ember*glowL*(1.2+2.*uHeat);
    col+=ember*lava*(4.+10.*uHeat*wave);
    float fog=1.-exp(-hit*.028); col=mix(col,vec3(.3,.11,.06)*(.35+.65*pow(max(dot(rd,sun),0.),4.))+vec3(.025,.02,.03),fog); }
  // ash: drifting flakes in the air column
  float ash=0.; for(int i=0;i<3;i++){ float z=2.+float(i)*2.5; vec3 p=ro+rd*z; vec3 c=floor(p*3.); vec3 f=fract(p*3.)-.5; vec3 h=h33(c); ash+=step(.92,h.x)*smoothstep(.06,.0,length(f-(h-.5)*.6))*(1.-float(i)*.3); }
  col+=vec3(.5,.45,.4)*ash*.25;
  o=vec4(col,hit>0.?hit:60.); }`, ["hash", "noise", "rm", "cam"]);
export default {
  id: "tectonic", n: "08", title: "TECTONIC HYMN", energy: .75, phrase: 64,
  concept: "A flyover of crust a few hours old. Domain-warped basalt ridges and molten fissures carry the bassline outward like a pulse through veins. Ash hangs in a low red sun, and the camera banks the way a helicopter pilot would.",
  tech: "heightfield raymarching with domain-warped ridged noise, Worley fissure network, emissive lava with travelling waves, terrain soft shadows, aerial perspective, GPU embers, banking flight camera",
  post: { exposure: 1.1, bloom: 1, halation: .6, halTint: [1, .4, .12], vignette: .5, grain: .045, aperture: .25, focus: 14, gain: [1.05, .97, .9], lift: [.012, .006, .004], sat: 1, splitShadow: [.05, 0, .12], splitHigh: [.4, .15, 0] },
  create(E) { const gx = E.gx, pS = gx.program(SCENE, "tectonic"), cam = new Camera({ pos: [0, 4, 0], ta: [0, 2, -6], k: .9, hand: .02 });
    const P = new Particles(gx, { side: 128, chunks: ["cam"],
      spawn: `vec4 spawn(float s){ vec3 r=h33(vec3(s*91.,s*37.,s*13.)); vec3 f=normalize(uCamTa-uCamPos); return vec4(uCamPos+f*(3.+r.z*14.)+vec3((r.x-.5)*10.,-2.5-r.y*1.5,(r.y-.5)*4.),1.); }`,
      force: `vec3 force(vec3 p,vec3 v,float s,float l){ return curl3(p*.3+uTime*.05)*.8+vec3(0.,1.2,0.)-v*.9; }`,
      shade: `vec4 shadeP(vec3 p,vec3 v,float s,float l){ return vec4(vec3(1.,.4,.1)*(1.5+3.*h11(s*3.))*l,.012); }` });
    let z = 0, flow = 0, bank = 0;
    return { progs: [pS, ...P.progs],
      frame(ctx, out) { const { c, S, dt, t } = ctx; z -= dt * (1.4 + S.hype * 2.2); flow += dt * (.6 + S.bass * 3 * S.hype); const xs = Math.sin(t * .09) * 6, turn = Math.cos(t * .09) * .54; bank += (turn * .35 - bank) * dt;
        const U = { ...c, ...cam.update({ pos: [xs, 3.9 + Math.sin(t * .13) * .5, z], ta: [xs + turn * 4, 2.9 + Math.sin(t * .11) * .4, z - 8], focal: 1.5, roll: -bank }, t, dt, S) };
        gx.pass(pS, out, { ...U, uFlow: flow, uHeat: .3 + S.bass * S.hype });
        P.step(U, dt, .25); P.draw(out, U, .8); return out; } }; }
};
