// 07 ABYSSAL CHOIR — bioluminescent siphonophores and bells in the midnight zone. Emission-accumulation volume rendering.
import { build } from "../glsl/chunks.js";
import { Particles } from "../sim/particles.js";
import { Camera } from "../core/camera.js";
const SCENE = build(`uniform vec4 uJ0, uJ1, uJ2; uniform vec3 uPh; uniform float uRim;
// one medusa: scalloped bell, rim lights, oral arms, trailing tentacles. returns distance + glow colour weights
float medusa(vec3 p, float ph, float sc, out vec3 em){
  p/=sc; float pulse=.5+.5*sin(ph); float R=.62*(1.-.16*pulse), H=.42*(1.+.12*pulse);
  float a=atan(p.z,p.x), r=length(p.xz);
  float scal=.035*sin(a*16.); float bell=abs(length(p/vec3(R,H,R))-1.)*min(R,H)-.012; bell=max(bell,-(p.y+.02-scal));
  float rimD=length(vec2(r-R*.98,p.y+.02))-.025;
  float id; vec2 q=pmod(p.xz,14.,id); float y=p.y; float sw=sin(y*2.6-ph*.5+id)*.12*(-y)*.4+sin(y*7.+uTime*1.3+id*2.)*.02;
  float ten=y<0.?length(vec2(q.x-R*.9-sw, q.y))-.007:1e3; ten=max(ten,-y-3.2);
  vec2 q4=pmod(p.xz,4.,id); vec3 aq=vec3(q4.x,y,q4.y); aq.xz=rot(y*2.5+uTime*.3)*aq.xz; float arm=max(sdBox(vec3(aq.x-.08,aq.y+.7,aq.z),vec3(.07,.7,.008))-.01,-(y+1.6));
  float gon=sdTorus(vec3(q4.x-.18,y+.12,q4.y),vec2(.09,.022));
  float d=min(min(bell,ten),min(arm,gon));
  em=vec3(exp(-max(bell,0.)*70.), exp(-max(rimD,0.)*90.), exp(-max(min(ten,arm),0.)*120.)+3.*exp(-max(gon,0.)*80.));
  return d*sc; }
void main(){ vec2 uv=UV(); vec3 ro=uCamPos, rd=camRay(uv);
  vec3 cyan=vec3(.1,.85,1.), mag=vec3(.9,.2,.85), amb=vec3(1.,.55,.15), deep=vec3(.002,.008,.02);
  vec3 col=deep*(1.+uv.y)+vec3(.02,.06,.1)*exp(-length(uv-vec2(.2,.7))*2.);
  // god rays from a far surface
  col+=vec3(.05,.15,.22)*pow(sat(fbm2(vec2(uv.x*3.-uv.y*.8,uTime*.03),3)),3.)*smoothstep(-.2,.6,uv.y)*.6;
  vec3 acc=vec3(0.); float t=.2;
  for(int i=0;i<110;i++){ vec3 p=ro+rd*t; vec3 e0,e1,e2;
    float d0=medusa(p-uJ0.xyz,uPh.x,uJ0.w,e0), d1=medusa(p-uJ1.xyz,uPh.y,uJ1.w,e1), d2=medusa(p-uJ2.xyz,uPh.z,uJ2.w,e2);
    float d=min(d0,min(d1,d2)); float ds=max(d*.55,.012);
    vec3 e=e0+e1+e2; float yy=(p.y-uJ0.y);
    vec3 c=mix(cyan,mag,sat(.5+.6*sin(p.y*1.5+uTime*.2)))*e.x*.9 + (cyan*(.5+.5*sin(atan(p.z,p.x)*16.+uTime*3.))+mag*.3)*e.y*uRim*2.5 + mix(cyan*.8+mag*.2,amb,step(2.,e.z))*e.z*1.6;
    acc+=c*ds*exp(-t*.09); t+=ds; if(t>18.) break; }
  col+=acc;
  o=vec4(col,6.); }`, ["hash", "noise", "sdf", "cam"]);
export default {
  id: "abyssal", n: "07", title: "ABYSSAL CHOIR", energy: .35, phrase: 64,
  concept: "Midnight zone. Three medusae pulse in counterpoint, their bells contracting on the kick. Rim lights chase around each bell like a choir passing a note, and marine snow falls through faint light from a surface you'll never see. The only light in the frame is the creatures themselves.",
  tech: "distance-field emission accumulation (volumetric glow), polar-repeated tentacles and oral arms, phase-offset pulse choreography, GPU marine snow, deep DOF",
  post: { exposure: 1.3, bloom: 1.1, halation: .2, halTint: [.4, .8, 1], vignette: .55, grain: .04, aperture: .6, focus: 5, lift: [0, .005, .012], gain: [.95, 1, 1.06], sat: 1.05, splitShadow: [0, .1, .25] },
  create(E) { const gx = E.gx, pS = gx.program(SCENE, "abyssal"), cam = new Camera({ pos: [0, 0, 6], ta: [0, 0, 0], k: .8, hand: .02 });
    const P = new Particles(gx, { side: 128, chunks: ["cam"],
      spawn: `vec4 spawn(float s){ vec3 r=h33(vec3(s*91.,s*37.,s*13.)); return vec4(uCamPos+(r-.5)*vec3(9.,7.,9.)-vec3(0.,0.,3.),1.); }`,
      force: `vec3 force(vec3 p,vec3 v,float s,float l){ return curl3(p*.3+uTime*.02)*.08-v*.8+vec3(0.,-.04,0.); }`,
      shade: `vec4 shadeP(vec3 p,vec3 v,float s,float l){ return vec4(vec3(.25,.4,.45)*(.3+.7*h11(s*3.)),.008); }` });
    const ph = [0, 2.1, 4.2]; let y0 = 0;
    return { progs: [pS, ...P.progs],
      frame(ctx, out) { const { c, S, dt, t } = ctx; for (let i = 0; i < 3; i++) ph[i] += dt * (1.2 + S.hype * 1.6) + (S.kick && (S.beat + i) % 3 === 0 ? .9 : 0); y0 += dt * .06;
        const U = { ...c, ...cam.update({ pos: [Math.sin(t * .05) * 1.5, .3 + Math.sin(t * .04) * .5, 5.5 + Math.sin(t * .03)], ta: [0, -.4, -.8], focal: 1.45 }, t, dt, S) };
        const j = (x, y, z, s, k) => [x, Math.sin(y + y0 * (1 + k * .3)) * .9, z, s];
        gx.pass(pS, out, { ...U, uJ0: j(.2, .6, 0, 1.25, 0), uJ1: j(-1.9, 2.2, -2.5, .85, 1), uJ2: j(2., -1.2, -3.5, .95, 2), uPh: ph, uRim: .4 + S.high * 1.4 + S.pulse * S.hype });
        P.step(U, dt, .05); P.draw(out, U, .7); return out; },
      post(ctx) { return { focus: 5.2 }; } }; }
};
