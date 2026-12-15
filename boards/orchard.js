// 09 GLASS ORCHARD — a geode of growing crystal. Two-interface refraction with spectral dispersion, caustic floor.
import { build } from "../glsl/chunks.js";
import { Camera } from "../core/camera.js";
const SCENE = build(`uniform float uGrow, uSpin; uniform vec3 uKey, uKeyC;
float sdHexPrism(vec3 p,vec2 h){ const vec3 k=vec3(-.8660254,.5,.57735); p=abs(p); p.xy-=2.*min(dot(k.xy,p.xy),0.)*k.xy; vec2 d=vec2(length(p.xy-vec2(clamp(p.x,-k.z*h.x,k.z*h.x),h.x))*sign(p.y-h.x),p.z-h.y); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
float crystal(vec3 p, vec3 dir, float len, float rad){ vec3 z=normalize(dir), x=normalize(cross(z,vec3(.3,1.,.1))), y=cross(z,x); vec3 q=vec3(dot(p,x),dot(p,y),dot(p,z));
  float body=sdHexPrism(q-vec3(0,0,len*.5),vec2(rad,len*.5)); float tip=dot(vec3(abs(q.x)*.866+abs(q.y)*.5, abs(q.y), q.z-len), normalize(vec3(1.,.0,.55)))-rad*.25;
  return max(body,max(tip, dot(vec3(abs(q.y),0.,q.z-len),normalize(vec3(1.,0.,.55)))-rad*.25)); }
bool INSIDE=false;
vec2 map(vec3 p){ float d=1e3; for(int i=0;i<11;i++){ float fi=float(i); vec3 h=h33(vec3(fi*7.1,fi*3.3,1.)); vec3 dir=normalize(vec3((h.x-.5)*1.6,.55+h.y*.9,(h.z-.5)*1.6));
    float g=sat(uGrow*1.2-h.x*.25); float len=(.6+1.4*h.y)*g; d=min(d,crystal(p-vec3((h.z-.5)*.5,-.4,(h.x-.5)*.5),dir,len,.08+.14*h.z)); }
  vec2 r=vec2(INSIDE?-d:d,1.); float fl=p.y+.45; if(!INSIDE&&fl<r.x) r=vec2(fl,2.); return r; }
vec3 env(vec3 d){ vec3 c=vec3(.004,.004,.006); c+=softbox(d,normalize(uKey),vec2(.35,.2),uKeyC*7.); c+=softbox(d,normalize(vec3(-uKey.x,.3,-uKey.z)),vec2(.1,.5),vec3(.5,.7,1.)*2.);
  c+=softbox(d,vec3(0.,1.,0.),vec2(.6,.6),vec3(.06)); return c; }
vec3 floorCol(vec3 p){ vec2 pq=p.xz*2.4+.35*vec2(fbm2(p.xz*1.5+uTime*.05,3),fbm2(p.xz*1.5+4.,3)); vec2 w=worley3(vec3(pq,uTime*.12)).xy; float caus=pow(smoothstep(.22,.0,w.y-w.x),3.)*smoothstep(.2,1.,fbm2(p.xz*4.,3)+.5);
  float spot=exp(-dot(p.xz,p.xz)*3.5); vec3 prism=.5+.5*cos(TAU*(p.x*1.3+p.z*.7+vec3(0.,.33,.67)+uSpin*.1));
  float vel=fbm2(p.xz*40.,3); return vec3(.004)*(.6+.8*vel)+(uKeyC*.5+prism*.6)*caus*spot*1.6; }
void main(){ vec2 uv=UV(); vec3 ro=uCamPos, rd=camRay(uv); vec3 col=env(rd)*.15;
  vec2 h=march(ro,rd,20.,.9,140);
  if(h.x>0.){ vec3 p=ro+rd*h.x;
    if(h.y==2.){ col=floorCol(p)*exp(-h.x*.08); }
    else { vec3 n=calcN(p,.001); float c=max(dot(-rd,n),0.); float fr=fres(c,.05); vec3 refl=env(reflect(rd,n));
      vec3 tr=vec3(0.); for(int k=0;k<3;k++){ float ior=1.5+.03*float(k); vec3 r1=refract(rd,n,1./ior); INSIDE=true; vec2 h2=march(p-n*.004,r1,4.,.9,60); INSIDE=false;
        vec3 ex=p+r1*max(h2.x,.05); vec3 n2=-calcN(ex,.001); vec3 r2=refract(r1,n2,ior); if(dot(r2,r2)<.01) r2=reflect(r1,n2);
        vec3 e=env(r2)+floorCol(ex+r2*max(0.,(-.45-ex.y)/min(r2.y,-.01)))*step(r2.y,0.)*2.; tr[k]=e[k]*exp(-max(h2.x,0.)*.4); }
      col=refl*fr+tr*(1.-fr)*vec3(.95,.98,1.); col+=uKeyC*pow(1.-c,4.)*.3; }
  }
  o=vec4(col,h.x>0.?h.x:20.); }`, ["hash", "noise", "rm", "cam", "light"]);
export default {
  id: "orchard", n: "09", title: "GLASS ORCHARD", energy: .4, phrase: 64,
  concept: "A geode, lit like a jewellery shoot. Quartz grows slowly across the track. A single key light circles it and changes colour on each phrase, so the crystals split it into spectra and throw caustics onto the black velvet below.",
  tech: "hexagonal-prism SDFs, two-interface refraction (inside/outside marching), per-channel IOR dispersion, total internal reflection, procedural caustic floor, orbiting key light",
  post: { exposure: 1.2, bloom: .9, halation: .25, vignette: .55, grain: .03, aperture: .8, focus: 3.2, sat: 1.1 },
  create(E) { const gx = E.gx, pS = gx.program(SCENE, "orchard"), cam = new Camera({ pos: [0, .6, 3.2], ta: [0, .2, 0], k: 1, hand: .008 });
    const KEYS = [[1, .85, .7], [.7, .85, 1], [1, .55, .35], [.85, .7, 1]];
    return { progs: [pS],
      frame(ctx, out) { const { c, S, dt, t } = ctx; const a = t * .08, ka = t * .25 + S.beat * .05; const kc = KEYS[(S.beat >> 5) % 4];
        const U = { ...c, ...cam.update({ pos: [Math.sin(a) * 3.1, .5 + .3 * Math.sin(t * .06), Math.cos(a) * 3.1], ta: [0, .05, 0], focal: 2. }, t, dt, S) };
        gx.pass(pS, out, { ...U, uGrow: .35 + .65 * ((t / 90) % 1), uSpin: t, uKey: [Math.sin(ka), .7, Math.cos(ka)], uKeyC: kc.map(v => v * (.8 + S.pulse * S.hype * .8)) }); return out; } }; }
};
