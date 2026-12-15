// CONVEX (A side) — an optical bench. A chrome ferrofluid sphere grows spikes from the music, seen through a slowly
// turning glass torus lens, over an op-art checker floor that ripples like a cymatics plate. Orange key, violet rim.
import { build } from "../glsl/chunks.js";
import { Camera } from "../core/camera.js";
const SCENE = build(`uniform vec4 uSpk; uniform float uLensA, uRip, uBurst; uniform vec3 uKey;
const vec3 ORANGE=vec3(1.,.42,.08), VIOLET=vec3(.45,.2,1.);
vec2 oct(vec3 n){ n/=abs(n.x)+abs(n.y)+abs(n.z); vec2 p=n.xz; if(n.y<0.) p=(1.-abs(p.yx))*sign(p); return p; }
// ferrofluid: octahedral spike lattice on a sphere; each spike listens to one band
float spikes(vec3 n){ vec2 u=oct(n)*7.; vec2 id=floor(u), f=fract(u)-.5; float hsh=h21(id+3.); int b=int(hsh*4.);
  float a=b==0?uSpk.x:b==1?uSpk.y:b==2?uSpk.z:uSpk.w; float r=length(f); return pow(sat(1.-r*2.1),2.2)*(.12+a*.55)*(.6+.6*hsh); }
float ferro(vec3 p){ vec3 q=p-vec3(0.,.15,0.); q.xz=rot(uTime*.1)*q.xz; float r=length(q); return (r-.62-spikes(q/r)*(1.+uBurst))*.4; }
uniform vec3 uLensP; float lens(vec3 p){ vec3 ax=normalize(uLensP-vec3(0.,.15,0.)); ax.xz=rot(.45*sin(uLensA*.7))*ax.xz; vec3 x=normalize(cross(ax,vec3(0.,1.,0.))), z=cross(x,ax);
  vec3 q=p-uLensP; q=vec3(dot(q,x),dot(q,ax),dot(q,z)); q.xz=rot(uLensA)*q.xz; return length(vec2(length(q.xz)-.36,q.y))-.11; }
bool GL=true, IN=false;
vec2 map(vec3 p){ vec2 r=vec2(ferro(p),1.); if(GL){ float l=lens(p); if(IN) l=-l; if(l<r.x) r=vec2(l,2.); } return r; }
// op-art floor: a checker bent around the sphere, rippling outward on every kick
vec3 floorAt(vec3 p){ vec2 q=p.xz; float r=length(q); float bend=1./(1.+1.6/(r*r+.2)); vec2 w=q*mix(1.,bend,.8);
  float rip=sin(r*9.-uRip)*exp(-r*.4)*.15; w+=normalize(q+1e-4)*rip; vec2 c=floor(w*2.6); float ck=mod(c.x+c.y,2.);
  vec3 col=mix(vec3(.006,.005,.008),vec3(.8,.78,.76),ck); float fall=exp(-r*.22); return col*fall; }
vec3 env(vec3 ro, vec3 d){ vec3 c=mix(vec3(.004,.003,.008),VIOLET*.015,sat(d.y*1.5)); c+=softbox(d,normalize(uKey),vec2(.3,.18),ORANGE*9.);
  c+=softbox(d,normalize(vec3(-uKey.x,.25,-uKey.z)),vec2(.08,.5),VIOLET*5.); c+=softbox(d,vec3(0.,1.,0.),vec2(.35,.35),vec3(.6,.55,.65)*.25);
  if(d.y<-.001){ float t=(-.55-ro.y)/d.y; if(t>0.){ vec3 fp=ro+d*t; c=floorAt(fp)*(.25+ORANGE*.6*exp(-length(fp.xz-normalize(uKey).xz*1.2)*.6)); } } return c; }
vec3 shadeFerro(vec3 p, vec3 rd){ GL=false; vec3 n=calcN(p,.0015); GL=true; float c=max(dot(-rd,n),0.); vec3 rf=reflect(rd,n);
  return env(p,rf)*mix(vec3(.55,.52,.6),vec3(1.),fres(c,.6))+ORANGE*.02; }
void main(){ vec2 uv=UV(); vec3 ro=uCamPos, rd=camRay(uv); vec3 col=env(ro,rd); float depth=30.;
  if(rd.y<0.){ float t=(-.55-ro.y)/rd.y; depth=t; }
  vec2 h=march(ro,rd,12.,.85,150);
  if(h.x>0.){ vec3 p=ro+rd*h.x; depth=h.x;
    if(h.y==1.) col=shadeFerro(p,rd);
    else { // glass torus: refract in, march the inside, refract out, then see the bench through it (per-channel IOR)
      vec3 n=calcN(p,.001); float c=max(dot(-rd,n),0.); float fr=fres(c,.04); vec3 acc=env(p,reflect(rd,n))*fr; vec3 tr=vec3(0.);
      for(int k=0;k<3;k++){ float ior=1.45+.035*float(k); vec3 r1=refract(rd,n,1./ior); IN=true; vec2 h2=march(p-n*.003,r1,2.,.9,48); IN=false;
        vec3 ex=p+r1*max(h2.x,.02); vec3 n2=-calcN(ex,.001); vec3 r2=refract(r1,n2,ior); if(dot(r2,r2)<.01) r2=reflect(r1,n2);
        GL=false; vec2 h3=march(ex+r2*.01,r2,10.,.85,90); GL=true; vec3 e=h3.x>0.?shadeFerro(ex+r2*(h3.x+.01),r2):env(ex,r2); tr[k]=e[k]; }
      col=acc+tr*(1.-fr)*vec3(.96,.97,1.); col+=VIOLET*pow(1.-c,5.)*.8; }
  }
  o=vec4(col,depth); }`, ["hash", "noise", "rm", "cam", "light"]);
export default {
  id: "convex", n: "A3", title: "CONVEX", track: "Convex", energy: .55, phrase: 64,
  concept: "An optical bench lit like a product shot. A chrome ferrofluid sphere grows its spikes from the music, seen through a slowly turning glass torus lens that splits it into colour, over an op-art checker floor that ripples like a cymatics plate on every kick. Orange key, violet rim.",
  tech: "octahedral spike lattice on an SDF sphere (one band per spike), chrome reflection with analytic floor, glass torus with inside/outside marching + per-channel IOR dispersion, warped checker floor with kick ripples",
  post: { exposure: .95, bloom: .8, halation: .3, halTint: [1, .5, .2], vignette: .55, grain: .03, aperture: .9, focus: 3.6, sat: 1.05, splitShadow: [.012, .004, .03], splitHigh: [.03, .012, 0] },
  create(E) { const gx = E.gx, pS = gx.program(SCENE, "convex"), cam = new Camera({ pos: [0, .5, 4.2], ta: [0, .15, 0], k: 1, hand: .01 });
    const sp = [0, 0, 0, 0]; let rip = 0, lensA = 0;
    return { progs: [pS],
      frame(ctx, out) { const { c, S, dt, t } = ctx; const bands = [S.sub, S.bass, S.mid, S.high];
        for (let i = 0; i < 4; i++) sp[i] += (bands[i] * (.4 + S.hype) - sp[i]) * Math.min(1, dt * (bands[i] > sp[i] ? 14 : 3));
        rip += dt * (2 + S.pulse * 14 * S.hype); lensA += dt * (.12 + S.hype * .25 + (S.drop < 2 ? (2 - S.drop) : 0));
        const a = t * .06, R = 4.1 - S.hype * .6;
        const U = { ...c, ...cam.update({ pos: [Math.sin(a) * R, .45 + .25 * Math.sin(t * .05), Math.cos(a) * R], ta: [0, .1, 0], focal: 2.1 }, t, dt, S) };
        const cp = U.uCamPos, L = Math.hypot(cp[0], cp[2]), off = .55 + Math.sin(t * .045) * .25;
        gx.pass(pS, out, { ...U, uLensP: [cp[0] / L * 1.5 + Math.cos(a) * off, .2 + .15 * Math.sin(t * .07), cp[2] / L * 1.5 - Math.sin(a) * off], uSpk: sp, uRip: rip, uLensA: lensA, uBurst: S.drop < 1.5 ? (1.5 - S.drop) * .8 : 0, uKey: [Math.sin(t * .03 + 1), .8, Math.cos(t * .03 + 1)] }); return out; },
      post(ctx) { return { focus: 4.1 - ctx.S.hype * .6 }; } }; }
};
