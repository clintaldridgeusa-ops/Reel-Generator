// Convex helper clip (Dec 2026): cxPlane, the infinite cymatic wave plane (Clint: "drop the circular cymatics container, make it an
// infinite plane, camera dips above and below the plane, rotates 360°, moves any way imaginable").
//   A black liquid-chrome plane runs to the horizon in a black studio (two overhead softbox strips, one tall key strip, orange and
//   violet bounce low on the horizon). Several coherent point sources ring outward; their rings interfere into stationary cymatic
//   nodal lines, phase-warped by slow noise so it never reads as a dot grid. A small chrome bead (the transducer) hovers over the
//   centre source and is the focal point. The camera is all springs and noise: a slow 360° orbit over ~32 beats, low glides, and a
//   periodic dip THROUGH the surface. Underneath: Snell's window overhead (the softboxes refracted into a bright rippling circle),
//   total internal reflection outside it, dark violet depth fog.
//   Audio: bass "blah"/held notes = a new source blooms and the field swells · kick = the bead taps the surface, a small ring leaves
//   the centre · highs/hats = glints on the crests · hype = camera speed and wander · drop = a huge ring leaves the centre and the
//   camera plunges under as it passes. Quiet sections stay a near-still black mirror.
//   Variants (a.v): v%2 = black chrome / bone milk; v%3 orbit direction and source layout.
import { build } from "../glsl/chunks.js";

const PLANE = `uniform vec3 uCamPos, uCamTa; uniform float uRoll, uFoc;
uniform vec4 uSrc[5]; uniform vec4 uRing[4];
uniform float uK, uW, uHmax, uHi, uMilk, uBallY, uFlash, uT, uWarp;
const float BR=.32;
/* the surface: coherent travelling rings from up to five sources (stationary interference, moving crests) + pulse rings */
float H(vec2 p, float lod){
  vec2 w=p+uWarp*vec2(sin(p.y*.21+uT*.19)+.5*sin(p.x*.13-uT*.11), sin(p.x*.17-uT*.15)+.5*sin(p.y*.11+uT*.13));
  float h=0.;
  for(int i=0;i<5;i++){ vec4 s=uSrc[i]; if(s.z<.0005) continue; float r=length(w-s.xy);
    float ph=uK*r-uW*uT+s.w; h+=s.z*(sin(ph)+.3*sin(2.*ph+1.3*s.w+.7))/sqrt(1.+r*.3); }
  for(int i=0;i<4;i++){ vec4 g=uRing[i]; if(g.w<.0005) continue; float r=length(p-g.xy), x=r-g.z*3.2;
    h+=g.w*exp(-x*x*.5)*cos(x*2.4)/(1.+r*.18); }
  return h*lod; }
float LOD(float t){ return exp(-t*.028); }
vec3 nrm(vec2 p, float t){ float e=.012+t*.004, l=LOD(t); vec2 d=vec2(e,0.);
  return normalize(vec3(-(H(p+d.xy,l)-H(p-d.xy,l))/(2.*e),1.,-(H(p+d.yx,l)-H(p-d.yx,l))/(2.*e))); }
/* marbled ink in the liquid (Clint 12/16: the surface like the hmInk marbling, in this board's colours): triple domain warp, sheared by a slow swirl,
   banded into sharp ink layers; world space, so it runs to the horizon with no seams */
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ float a=.5, s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
uniform float uMarT, uMarA;
vec3 marble(vec2 p, float t){ p*=.32; float r=length(p); p=rot(.5*sin(r*.9-uMarT*.6)+uMarT*.05)*p;   /* slow swirl: eddies wind up around the centre */
  vec2 cc=floor(p*.6+.5)/.6; vec2 dp=p-cc; float sw=2.6*exp(-dot(dp,dp)*2.2)*(h21(cc)-.5); p=cc+rot(sw*(1.+.4*sin(uMarT*.3)))*dp;   /* eddies: each cell winds its paint into a spiral */
  vec2 q=vec2(fb(p+uMarT*.07),fb(p+vec2(5.2,1.3)-uMarT*.05));
  vec2 w=vec2(fb(p+uMarA*q+vec2(1.7,9.2)+uMarT*.04),fb(p+uMarA*q+vec2(8.3,2.8)));
  float m=fb(p+uMarA*1.3*w);
  float b=fract(m*9.+w.x*1.4), e=smoothstep(.0,.06,b)*smoothstep(1.,.94,b);   /* thin dark seams between layers, like poured paint */
  float k=floor(m*9.+w.x*1.4); float sel=fract(k*.381966);
  vec3 c0=mix(vec3(.02,.01,.03),vec3(.85,.8,.72),uMilk), c1=vec3(1.,.36,.05), c2=vec3(.42,.14,1.), c3=mix(vec3(.95,.88,.76),vec3(.08,.06,.1),uMilk), c4=vec3(1.,.62,.12);
  vec3 c=sel<.22?c0:sel<.5?c1:sel<.7?c2:sel<.8?c3:c4;
  c=mix(c,c*.2,1.-e)*(.8+.6*w.y);
  return c*exp(-t*.012*(1.-uMilk)); }
/* the marbled floor under the water (Clint 12/16): the checker is the sky, the ink is the sea bed; seen when the camera dips under,
   and mirrored in the underside of the surface (total internal reflection) */
const float FD=4.5;
vec3 floorC(vec3 ro, vec3 rd){ if(rd.y>-.002) return vec3(0.); float tf=(-FD-ro.y)/rd.y; vec3 q=ro+rd*tf;
  vec3 c=marble(q.xz*1.4,tf)*(.55+.45*smoothstep(-.1,-.7,rd.y));
  float cau=pow(abs(sin(q.x*2.1+uT*.7+sin(q.z*1.7-uT*.5))*sin(q.z*2.3-uT*.6+sin(q.x*1.3))),3.);   /* caustic shimmer from the waves above */
  c*=1.+.9*cau;
  return c*exp(-tf*.07); }
/* black studio in world space: overhead strips, a tall key strip, orange/violet bounce on the horizon */
/* checker ceiling (Clint 12/16): an infinite box-filtered checker overhead, so the sky is never empty and the liquid mirrors it */
float chkC(vec2 p, vec2 w){ w=max(w,vec2(1e-4)); vec2 i=2.*(abs(fract((p-.5*w)*.5)-.5)-abs(fract((p+.5*w)*.5)-.5))/w; return .5-.5*i.x*i.y; }
vec3 ceilC(vec3 r){ if(r.y<.004) return vec3(0.); vec2 q=r.xz/r.y*2.6/.9+vec2(uT*.12,uT*.05);
  float w=.0035/(r.y*r.y)+.002, k=chkC(q,vec2(w));
  float fade=smoothstep(.006,.05,r.y)*(1.-smoothstep(.15,.5,w));
  vec3 lo=mix(vec3(.006,.005,.008),vec3(.03,.028,.026),uMilk), hi=mix(vec3(.2,.19,.18),vec3(.42,.4,.37),uMilk);
  return mix(lo,hi,k)*fade*(.7+.3*smoothstep(.1,.6,r.y)); }
vec3 env(vec3 r){
  vec3 c=vec3(.004,.0035,.005)+ceilC(r);
  if(r.y>.02){ vec2 q=r.xz/r.y;
    float s1=smoothstep(.12,.0,abs(q.x-1.1)), s2=smoothstep(.1,.0,abs(q.x+.9));
    float s=s1*(.6+.4*s1)*smoothstep(3.2,2.6,abs(q.y))+s2*(.6+.4*s2)*smoothstep(3.,2.4,abs(q.y-.3));
    c+=vec3(1.,.98,.95)*s*1.5;
    c+=vec3(1.,.96,.9)*smoothstep(.955,.975,r.y)*1.1; }
  float az=atan(r.z,r.x);
  float key=smoothstep(.13,.08,abs(az-.6))*smoothstep(-.02,.06,r.y)*smoothstep(.75,.6,r.y);
  c+=vec3(1.,.97,.92)*key*3.;
  float band=exp(-r.y*r.y*60.);
  c+=vec3(1.,.42,.1)*band*pow(max(0.,cos(az-2.4)),3.)*.9;
  c+=vec3(.5,.24,1.)*band*pow(max(0.,cos(az+1.)),3.)*.8;
  return c; }
vec3 haze(vec3 rd){ float az=atan(rd.z,rd.x), b=exp(-abs(rd.y)*14.);
  float b2=exp(-abs(rd.y)*40.);
  return vec3(.002,.0018,.003)+b2*(vec3(1.,.42,.1)*pow(max(0.,cos(az-2.4)),3.)*.06+vec3(.5,.24,1.)*pow(max(0.,cos(az+1.)),3.)*.06)+b*vec3(.006,.005,.009); }
float ball(vec3 ro, vec3 rd){ vec3 oc=ro-vec3(0.,uBallY,0.); float b=dot(oc,rd), c=dot(oc,oc)-BR*BR, h=b*b-c; if(h<0.) return -1.; float t=-b-sqrt(h); return t>1e-3?t:-1.; }
vec3 ballCol(vec3 p, vec3 rd){ vec3 n=normalize(p-vec3(0.,uBallY,0.)), r=reflect(rd,n);
  vec3 e=r.y>0.?env(r):env(vec3(r.x,-r.y,r.z))*mix(.35,.5,uMilk)+mix(vec3(0.),vec3(.5,.47,.42),uMilk)*.25*(-r.y);
  float fr=.6+.4*pow(1.-max(dot(-rd,n),0.),5.);
  return e*fr+vec3(1.,.5,.15)*pow(1.-max(dot(-rd,n),0.),3.)*(.12+.4*uFlash); }
void main(){ float asp=uRes.x/uRes.y; vec2 q=(vUv-.5)*vec2(asp,1.);
  vec3 ro=uCamPos, f=normalize(uCamTa-ro), rt=normalize(cross(vec3(0,1,0),f)), up=cross(f,rt);
  q=rot(uRoll)*q; vec3 rd=normalize(f*uFoc+rt*q.x+up*q.y);
  float sg=ro.y>H(ro.xz,1.)?1.:-1.;
  float Hm=uHmax+.002, S=uHmax*uK*.75+.04, tMax=90., t=0., hit=0.;
  bool go=true;
  if(sg*ro.y>Hm){ if(sg*rd.y>=0.) go=false; else t=(ro.y-sg*Hm)/-rd.y; }
  float tp=t, dp=1.;
  if(go){ for(int i=0;i<150;i++){ vec3 p=ro+rd*t; float l=LOD(t); float d=sg*(p.y-H(p.xz,l));
      if(d<.0015+t*.0006){ hit=1.; break; }
      if(sg*p.y>Hm&&sg*rd.y>=0.) break; if(t>tMax) break;
      tp=t; dp=d; t+=max(d/(abs(rd.y)+S*l),.004+t*.006); }
    if(hit<.5&&t<=tMax&&sg*rd.y<0.){ hit=1.; t=-ro.y/rd.y; }
    if(hit>.5&&t>tp){ float a=tp,b=t; for(int i=0;i<5;i++){ float m=(a+b)*.5; vec3 pm=ro+rd*m; if(sg*(pm.y-H(pm.xz,LOD(m)))>0.) a=m; else b=m; } t=b; } }
  float tb=ball(ro,rd);
  vec3 milk=vec3(.80,.76,.68), deep=mix(vec3(.045,.016,.09),vec3(.05,.04,.045),uMilk);
  vec3 c;
  if(tb>0.&&(hit<.5||tb<t)){ c=ballCol(ro+rd*tb,rd); if(sg<0.) c=mix(c*vec3(.7,.6,1.),deep,1.-exp(-tb*.18)); }
  else if(hit>.5){ vec3 p=ro+rd*t; vec3 n=nrm(p.xz,t); float l=LOD(t);
    if(sg>0.){
      vec3 r=reflect(rd,n); if(r.y<.005) r.y=.005+(.005-r.y)*.3; r=normalize(r);
      float cs=max(dot(-rd,n),0.), fr=mix(.3,.04,uMilk)+(1.-mix(.3,.04,uMilk))*pow(1.-cs,5.);
      vec3 rc=env(r); float tr=ball(p,r); if(tr>0.) rc=ballCol(p+r*tr,r);
      vec3 L=normalize(vec3(.8,.28,.3)); float ld=max(dot(n,L),0.);
      vec3 body=mix(vec3(.003,.0028,.004),milk*(.06+1.25*ld*ld)+milk*.1*max(dot(n,-L),0.)*vec3(1.,.8,.6),uMilk);
      c=body*(1.-fr)+rc*fr;
      float crest=sat((p.y/max(uHmax,.01))*1.2-.25);
      vec2 gc=p.xz*30., g=floor(gc); float sp=step(.985,h21(g+floor(uT*9.)))*smoothstep(.22,.04,length(fract(gc)-.5-(h22(g)-.5)*.4))*crest*uHi*exp(-t*.12);
      c+=vec3(1.,.93,.85)*sp*3.+vec3(1.,.95,.9)*pow(max(dot(r,normalize(vec3(.62,.32,.71))),0.),220.)*uHi*2.*crest;
      c+=vec3(1.,.45,.12)*uFlash*.25*exp(-length(p.xz)*.3);
      c=mix(c,haze(rd),1.-exp(-t*.03));
    } else {
      vec3 nn=-n; float ci=max(dot(-rd,nn),0.);
      vec3 tr=refract(rd,nn,1.33);
      float fr=.02+.98*pow(1.-ci,5.);
      vec3 under=deep*(.6+.4*exp(-t*.1));
      if(dot(tr,tr)<.5){ vec3 rr=reflect(rd,nn); c=under*.5+floorC(p,rr)*.85; }
      else { vec3 sky=env(tr)*2.2+vec3(.5,.42,.36)*smoothstep(.55,1.,tr.y)+vec3(1.,.5,.15)*.12*smoothstep(.2,.6,tr.y);   /* a bright window overhead so the dip reads */ float tbb=ball(p,tr); if(tbb>0.) sky=ballCol(p+tr*tbb,tr);
        if(uMilk>.5) sky=milk*(.25+.5*dot(sky,vec3(.3)))*vec3(1.,.9,.8);
        c=sky*(1.-fr)+(under*.4+floorC(p,reflect(rd,nn))*.8)*fr;
        float edge=smoothstep(.0,.08,dot(tr,tr)-.5)*smoothstep(.35,.0,ci); c+=vec3(.55,.3,1.)*edge*.25*(1.-uMilk); }
      c=mix(c,deep*.6,1.-exp(-t*.16));
    }
  } else {
    if(sg>0.) c=haze(rd)+ceilC(rd)+env(rd)*.025;
    else { float dn=sat(-rd.y); c=deep*(.25+.55*(1.-dn)); if(rd.y<-.002){ float tf=(-FD-ro.y)/rd.y; c=mix(floorC(ro,rd),deep*.6,1.-exp(-tf*.05)); }
      float sh=pow(max(0.,sin(rd.x*7.+uT*.3)*sin(rd.z*6.-uT*.23)),6.)*sat(rd.y+.3)*.15; c+=deep*sh*4.; }
  }
  if(sg<0.){ float ws=exp(-abs(ro.y-H(ro.xz,1.))*30.); c=mix(c,deep*1.5,ws*.4); }
  c+=vec3(.6,.3,1.)*uFlash*.04;
  c=1.-exp(-c*1.15);
  c*=1.-.35*dot(q*.8,q*.8);
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`;

export function ConvexPlane(gx) {
  const pP = gx.program(build(PLANE, ["hash"]), "cxPlane");
  const progs = [pP];
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const n1 = (x, s) => Math.sin(x * 1.13 + s) * .6 + Math.sin(x * 2.71 + s * 1.7) * .3 + Math.sin(x * 5.3 + s * 2.3) * .1;
  const src = new Float32Array(20), ring = new Float32Array(16);
  let st = null;
  const spr = (x, v, tgt, f, z, dt) => { const w = 6.283 * f; v += (-w * w * (x - tgt) - 2 * z * w * v) * dt; return [x + v * dt, v]; };
  const clips = {
    cxPlane(T, a) {
      const S = a.S, t = a.now, v = window.CX_PV ?? a.v, bt = Math.floor(S.beat), hy = a.hy, bpm = S.bpm || 143;
      if (!st || st.v !== v) {
        const R = rnd(v * 977 + 13);
        st = { v, R, lt: t, lb: bt, ld: S.drop, lblah: 0, dir: v % 3 === 1 ? -1 : 1, th: R() * 6.283, thV: 0, y: .6, yV: 0, rad: 5.5, radV: 0, ballY: .62, ballV: 0,
          amp: 0, ampV: 0, s: [], nx: 1, rings: [], ph: R() * 50, under: 0, roll: 0, lu: 0 };
        st.s.push({ x: 0, z: 0, a: .02, tg: .02, ph: 0 });
        for (let k = 1; k < 5; k++) { const an = R() * 6.283, r = 4 + R() * 6; st.s.push({ x: Math.cos(an) * r, z: Math.sin(an) * r, a: k < 3 ? .012 : 0, tg: k < 3 ? .012 : 0, ph: R() * 6.283 }); }
      }
      const R = st.R, dt = Math.min(1 / 20, Math.max(1 / 240, t - st.lt)); st.lt = t;
      // bass voice: a held note blooms a new source; the field swells with the bass
      const blah = (S.noteK === "blah" || S.noteK === "hold") && S.note > .05;
      if (blah && !st.lblah) { const k = st.nx; st.nx = st.nx % 4 + 1; const an = R() * 6.283, r = 3.5 + R() * 6.5, s = st.s[k];
        s.x = Math.cos(an) * r; s.z = Math.sin(an) * r; s.a = 0; s.ph = R() * 6.283; s.tg = .04 + .05 * S.note + .03 * hy; }
      st.lblah = blah ? 1 : 0;
      for (let k = 0; k < 5; k++) { const s = st.s[k];
        if (k === 0) s.tg = .016 + .022 * hy + (blah ? .025 * S.note : 0);
        else s.tg = Math.max(k < 3 ? .01 : 0, s.tg * Math.exp(-dt / 7));
        s.a += (s.tg - s.a) * (1 - Math.exp(-dt * 1.6)); }
      [st.amp, st.ampV] = spr(st.amp, st.ampV, .3 + .7 * (S.bass || 0) + .3 * hy, .5, .8, dt);
      const g = Math.max(.2, st.amp);
      // kick: the bead taps the surface, a small ring leaves the centre
      if (bt !== st.lb) { st.lb = bt; st.ballV -= .9 + .9 * hy; st.rings.push([0, 0, 0, .03 + .05 * hy + .03 * (S.bass || 0)]); }
      // drop: the one big event, a huge ring and the camera plunges under it
      if (S.drop < st.ld - .5) { st.rings.push([0, 0, 0, .3]); st.yV -= 2.2; st.ballV -= 3; }
      st.ld = S.drop;
      for (const r of st.rings) r[2] += dt;
      st.rings = st.rings.filter(r => r[2] < (r[3] > .2 ? 9 : 4)).slice(-4);
      [st.ballY, st.ballV] = spr(st.ballY, st.ballV, .62 + .08 * Math.sin(t * .7), 1.1, .35, dt);
      // camera: orbit 360° in ~32 beats (faster with hype), low glide, a dip through the surface every 32 beats, plunge on the drop
      const spd = 6.283 / (32 * 60 / bpm) * (.55 + .7 * hy);
      [st.thV] = spr(st.thV, 0, spd, .15, 1, dt); st.th += st.thV * dt * st.dir;
      const cyc = ((S.beat + st.ph) % 64 + 64) % 64, dip = window.CX_PDIP ?? (cyc > 40 && cyc < 47), dropU = S.drop < 5;
      st.under = dip || dropU ? 1 : 0;
      const yT = dropU ? -2.6 : dip ? -2.3 + .3 * n1(t * .2, 3) : .55 + .35 * (.5 + .5 * n1(t * .09, 1)) + .4 * hy * (.5 + .5 * n1(t * .13, 7));
      [st.y, st.yV] = spr(st.y, st.yV, yT, Math.abs(st.y) < .9 ? .5 : .22, .8, dt);   /* cross the surface fast: the in-between frames are a grey smear */
      [st.rad, st.radV] = spr(st.rad, st.radV, 5.2 + 2.2 * n1(t * .05 * (1 + hy), 5) + (dropU ? 1.5 : 0), .1, .9, dt);
      const wob = .4 * (.5 + hy), cx = Math.cos(st.th) * st.rad + wob * n1(t * .3, 11), cz = Math.sin(st.th) * st.rad + wob * n1(t * .27, 17);
      st.lu += ((st.y < .05 ? 1 : 0) - st.lu) * (1 - Math.exp(-dt * 1.2));
      const tx = .9 * n1(t * .07, 23) * (1 - st.lu) + cx * .25 * st.lu, tz = .9 * n1(t * .06, 29) * (1 - st.lu) + cz * .25 * st.lu, ty = .15 + .15 * n1(t * .11, 31) + st.lu * (4.4 + .6 * n1(t * .1, 41));
      st.roll += ((-.25 * st.thV * st.dir / Math.max(spd, .01) * .3 + .06 * n1(t * .17, 37)) - st.roll) * (1 - Math.exp(-dt * 1.5));
      for (let k = 0; k < 5; k++) { const s = st.s[k]; src.set([s.x, s.z, s.a * g, s.ph], k * 4); }
      ring.fill(0); let hm = 0; for (let k = 0; k < 5; k++) hm += src[k * 4 + 2];
      st.rings.forEach((r, k) => { ring.set([r[0], r[1], r[2], r[3] * Math.min(1, r[2] * 4) * Math.exp(-r[2] * (r[3] > .2 ? .35 : .45))], k * 4); hm += ring[k * 4 + 3]; });
      const hi = (S.high || 0) * (.4 + hy) + (S.hatP || 0) * .6;
      gx.pass(pP, T, { uRes: [T.w, T.h], uTime: t, uFrame: 0, uCamPos: [cx, st.y, cz], uCamTa: [tx, ty, tz], uRoll: st.roll, uFoc: 1.7 - .25 * hy - .55 * st.lu,
        uSrc: src, uRing: ring, uK: 4.4, uW: 2.4 + 1.2 * hy, uHmax: hm, uHi: hi, uMilk: v % 2, uBallY: st.ballY,
        uFlash: S.drop < 2 ? Math.exp(-S.drop * 2.5) : 0, uT: t, uWarp: .3 + .2 * hy, uMarT: (st.mt = (st.mt || 0) + dt * (.35 + .9 * hy + (S.drop < 3 ? 1.5 : 0))), uMarA: 2.2 + 1.4 * (S.bass || 0) + 1.2 * ((S.noteK === "blah" || S.noteK === "hold") ? S.note || 0 : 0) });
    },
  };
  const need = { cxPlane: [pP] };
  const ok = n => (need[n] || progs).every(p => p.done && p.ok);
  return { progs, ok, clips };
}
