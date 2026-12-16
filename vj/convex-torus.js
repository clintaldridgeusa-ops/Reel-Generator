// Convex helper clip (Dec 2026, Clint 12/16: "more chromatic... stretch the scene... slowly zoom into it as it's slowly rotating,
// turning into itself... movement within the movement... the little fans and ribbons rotating into themselves or on their own axis").
//   cxTorusZoom — a soap-film glass flower torus, framed wide, in an endless self-similar zoom: a smaller flower sits in the hole of
//   every flower, and as the camera sinks toward the hole the inner one grows to take over (seamless: every level keeps its own
//   absolute id, so nothing pops when the zoom wraps). Each level spins, precesses and nods (nutation); its tube rolls on its own
//   axis (fluted ridges spiral round it) and its petals twist; neighbouring levels turn in opposite directions.
//   The glass is a thin film: interference colour that shifts with thickness and view angle (orange / violet / teal-gold), seen
//   through up to five surfaces. The little lines: film glints are fed into a feedback buffer that drifts up and turns against the
//   flower, so each glint leaves a thin bright trail that pulls up and counter-rotates.
//   kick = petals flex · bass / "blah" = nutation swells and petals open · highs / hats = glints on the film edges (more trails)
//   hype = spin speed, zoom speed, trail length · drop = the zoom lunges through one whole level and the petals fling open
//   Variants (a.v): even = black studio, odd = bone stock; petal count 6..9.
import { build } from "../glsl/chunks.js";

const K = .45;   // scale of the flower inside the hole (self-similarity ratio)

const SCENE = `uniform mat3 uM[4]; uniform vec4 uL[4]; uniform vec4 uA[4]; uniform float uArcL, uArcI;
uniform float uExpo, uN, uBul, uOpen, uTw, uSpark, uBone, uCore, uT;
uniform vec3 uRo, uTa;
const float SX=1.16;                                        /* the stretch: every flower is a little wider than round */
/* one flower in its own frame: lobed torus, fluted tube that rolls (L.z), petals that twist (L.w) */
float flower(vec3 p, vec4 L, out vec3 info){
  float ph=atan(p.z,p.x); float pc=cos(uN*.5*ph+L.w*.2); float pe=abs(pc);   /* petals with crisp creases between them */
  float Rm=1.+uOpen*.045*(pe-.6);
  vec2 q=vec2(length(p.xz)-Rm, p.y);
  float th=atan(q.y,q.x);
  float tw=th+L.z+uTw*pc;                                   /* roll + each petal twisting on its own axis */
  float r=.22*(.42+.58*sqrt(pe)*(1.+uBul))*(1.-.07*abs(sin(3.*tw)));   /* six cut ridges spiral round the rolling tube */
  info=vec3(ph,tw,pe);
  return (length(q)-r)*.6; }
vec3 gInfo; float gW; float gS;
float map(vec3 p){ p.x/=SX; float d=1e5;
  for(int j=0;j<4;j++){ vec4 L=uL[j]; if(L.y<.004) continue; float s=L.x;
    float b=length(p)/s-1.65; if(b>.25){ d=min(d,b*s); continue; }   /* bounding sphere: cheap until near */
    vec3 inf; float dj=flower(p/s*uM[j],L,inf)*s;
    if(dj<d){ d=dj; gInfo=inf; gW=L.y; gS=s; } }
  return d*.86; }
vec3 calcN(vec3 p, float e){ vec2 k=vec2(1,-1); return normalize(k.xyy*map(p+k.xyy*e)+k.yyx*map(p+k.yyx*e)+k.yxy*map(p+k.yxy*e)+k.xxx*map(p+k.xxx*e)); }
/* studio: the key light is one long overhead softbox strip; an orange kicker low left, a violet kicker high right */
vec3 env(vec3 r){
  float key=smoothstep(.16,.12,abs(r.z+.1*r.x))*smoothstep(.2,.4,r.y)*3.2;            /* overhead strip */
  key+=smoothstep(.1,.07,abs(r.x-.55))*smoothstep(-.2,.1,r.y)*smoothstep(.9,.6,r.y)*1.6;   /* tall side box */
  vec3 c=vec3(1.,.97,.92)*key;
  c+=vec3(1.,.42,.1)*smoothstep(-.35,-.75,r.x+r.y*.6)*.8;
  c+=vec3(.5,.22,1.)*smoothstep(.45,.85,r.x-r.y*.2+r.z*.3)*.7;
  return c+.01; }
/* thin-film interference at three wavelengths (um): soap / oil colours from thickness d (nm) and the in-film angle */
vec3 film(float d, float ci){ float ct=sqrt(1.-(1.-ci*ci)/1.77); float od=2.*1.33*d*.001*ct;   /* optical path, um */
  vec3 ph=TAU*od/vec3(.65,.53,.45); vec3 raw=.5-.5*cos(ph);
  /* the board palette laid along the interference order: orange -> violet -> teal -> gold, cyclic */
  float x=fract(od/.56)*4.; vec3 P0=vec3(1.,.45,.1), P1=vec3(.55,.2,1.), P2=vec3(.1,.62,.6), P3=vec3(1.,.78,.3);
  vec3 pal=x<1.?mix(P0,P1,smoothstep(0.,1.,x)):x<2.?mix(P1,P2,smoothstep(1.,2.,x)):x<3.?mix(P2,P3,smoothstep(2.,3.,x)):mix(P3,P0,smoothstep(3.,4.,x));
  float br=.6+.4*dot(raw,vec3(.33));
  return mix(pal*br*1.2,raw,.25); }
void main(){ float asp=uRes.x/uRes.y; vec2 q=(vUv-.5)*vec2(asp,1.);
  vec3 f=normalize(uTa-uRo), rt=normalize(cross(f,vec3(0,1,0))), up=cross(rt,f);
  vec3 rd=normalize(f*2.75+rt*q.x+up*q.y), ro=uRo;
  vec3 bg=mix(vec3(.003,.003,.004)+vec3(.03,.012,.045)*exp(-dot(q,q)*5.)*.12, vec3(.80,.77,.71)*(1.-.35*dot(q,q)), uBone);
  vec3 acc=vec3(0.); float T=1.; float t=2.5, t0=1e5; int hits=0; float tmax=14.;
  float cool=0.;
  for(int i=0;i<150;i++){ vec3 p=ro+rd*t; float d=map(p); float ad=abs(d); float eps=.0012*t;
    if(ad<eps && cool<=0.){
      vec3 n=calcN(p,eps*.6); float bk=1.; if(dot(n,rd)>0.){ n=-n; bk=.35; }   /* exit faces read quieter: the front surface leads */ float ci=max(dot(-rd,n),0.);
      vec3 inf=gInfo; float w=gW;
      float fr=.04+.96*pow(1.-ci,5.);
      float th=360.+170.*sin(inf.x*uN*.5+inf.y*2.+uT*.35)+90.*sin(inf.y*3.-inf.x*2.+uT*.21)+60.*inf.z;   /* film thickness drifts like a bubble */
      vec3 tf=film(th,ci);
      vec3 rf=reflect(rd,n);
      vec3 col=env(rf)*tf*(.02+1.7*fr);
      col+=tf*(pow(1.-ci,3.)*.9+.04);                         /* the film itself: colour lives at the grazing edges */             /* film rim */
      float gl=pow(max(dot(rf,normalize(vec3(-.3,.85,.4))),0.),140.)*2.5;   /* the key's hot spot */
      vec2 cc=vec2(inf.x*48./TAU*uN/6.,inf.y*14./TAU); vec2 ce=floor(cc); float hh=fract(sin(dot(ce,vec2(12.9,78.2)))*43758.5);
      float dot2=length(fract(cc)-.5); float sp=step(.965-.12*uSpark,hh)*smoothstep(.1,.03,dot2)*pow(1.-ci,1.5);   /* pin-point glints along the film edges */
      col+=vec3(1.,.95,.85)*(gl+sp*(.4+5.*uSpark));
      if(hits==0) t0=t;
      acc+=T*w*bk*col*uExpo;
      T*=mix(1.,(1.-fr)*mix(.9,.5,uBone),w);
      hits++; if(hits>=4 || T<.04) break;
      cool=1.; t+=eps*3.; continue; }
    if(ad>eps*2.) cool=0.;
    t+=max(ad,eps*.6); if(t>tmax) break; }
  /* the hot core: a small orange point at the centre of every hole, the vanishing point of the zoom */
  vec3 oc=-ro; float tc=max(dot(oc,rd),0.); float dc=length(oc-rd*tc);
  vec3 core=vec3(1.,.5,.15)*exp(-dc*dc*900.)*uCore+vec3(1.,.55,.2)*exp(-dc*28.)*.08*uCore;
  vec3 c=acc+T*(bg+core*(1.-.7*uBone));
  /* the little lines: short arcs that lift off each flower's crown, pulling up and in while they turn against it.
     Each lives on a plane in its flower's frame; fwidth keeps them a constant hair's width on screen. */
  float ln=0.;
  for(int j=0;j<4;j++){ vec4 L=uL[j], A=uA[j]; float s=L.x;
    vec3 ol=(vec3(ro.x/SX,ro.y,ro.z)/s)*uM[j], dl=(vec3(rd.x/SX,rd.y,rd.z)/s)*uM[j];
    for(int k=0;k<7;k++){ float fk=float(k), hk=fract(sin(fk*91.7+A.z*13.)*4375.5);
      float u=fract(A.y+fk/7.+hk*.13);                        /* life: 0 = leaving the crown, 1 = gone */
      float h=.15+u*u*.9, R=1.05-u*.35+.06*hk;
      float tt=(h-ol.y)/dl.y; vec3 pl=ol+dl*tt;
      float rho=length(pl.xz), ang=atan(pl.z,pl.x);
      float a0=hk*TAU+A.x*(1.+u*.8)+fk*.9;                    /* turns against the flower, faster as it lifts */
      float da=mod(ang-a0+PI,TAU)-PI;                          /* signed angle along the arc */
      float len=uArcL*(.6+.6*hk);
      float along=smoothstep(-len,0.,da)*step(da,0.);           /* bright head, fading tail */
      float fw=max(fwidth(rho),1e-4);
      float lw=1.-smoothstep(.6*fw,1.6*fw,abs(rho-R));
      float vis=step(0.,tt)*sin(PI*u)*L.y;
      ln+=lw*along*along*vis*mix(1.,.45,step(t0,tt));          /* behind the glass: dimmer */
    } }
  o=vec4(c,ln*uArcI); }`;

/* trails: last frame drifts up and turns against the flower; only the film glints are fed in, so each glint draws a thin line */
const TRAIL = `uniform sampler2D tPrev, tS; uniform float uRotT, uUp, uDec, uExp; uniform vec2 uC; uniform vec3 uTint;
void main(){ vec2 as=vec2(uRes.x/uRes.y,1.); vec2 q=(vUv-uC)*as; q=rot(uRotT)*q; q*=1.-uExp; q.y-=uUp; vec2 uv=q/as+uC;
  vec3 pr=texture(tPrev,uv).rgb*vec3(uDec,pow(uDec,1.25),pow(uDec,1.6))*step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);   /* tails cool from bone to orange */
  float l=texture(tS,vUv).a;
  o=vec4(max(pr,uTint*l),1.); }`;

const COMP = `uniform sampler2D tS, tTr; uniform float uTk;
void main(){ vec3 c=texture(tS,vUv).rgb+texture(tTr,vUv).rgb*uTk;
  c=c/(1.+max(c-.75,0.)*.8);                                  /* soft shoulder: glints stay white, mids untouched */
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`;

export function ConvexTorus(gx) {
  const pS = gx.program(build(SCENE, []), "cxTorusScene"), pT = gx.program(build(TRAIL, []), "cxTorusTrail"), pC = gx.program(build(COMP, []), "cxTorusComp");
  const progs = [pS, pT, pC];
  let st = null, sc = null, tr = null, tw = 0, th = 0;
  // row-major world->local rotation, uploaded as-is and used as p*M in GLSL (= A p)
  const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; };
  const rotAx = (ax, a) => { const [x, y, z] = ax, c = Math.cos(a), s = Math.sin(a), C = 1 - c;
    return [c + x * x * C, x * y * C - z * s, x * z * C + y * s, y * x * C + z * s, c + y * y * C, y * z * C - x * s, z * x * C - y * s, z * y * C + x * s, c + z * z * C]; };
  const mul = (A, B) => { const R = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return R; };
  const tp = A => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];
  const spr = (x, v, tgt, f, z, dt) => { const w = 6.283 * f; v += (-w * w * (x - tgt) - 2 * z * w * v) * dt; return [x + v * dt, v]; };
  const clips = {
    cxTorusZoom(T, a) { if (window.CX_TV !== undefined) a = { ...a, v: window.CX_TV };   /* debug: force a variant */
      const S = a.S, t = a.now, bt = Math.floor(S.beat);
      if (!st || st.v !== a.v) st = { v: a.v, lt: t, lb: bt, ld: S.drop, Z: .35, Zv: 0, Zt: .35, spin: a.v * 1.3, roll: 0, pet: 0, nut: 0, nutV: 0, nutA: a.v, fx: 0, fxV: 0, op: 0, opV: 0, sp: 0, fl: 0, lift: 0, core: 1 };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - st.lt)); st.lt = t;
      const hy = a.hy, bass = S.bass || 0, blah = (S.noteK === "blah" || S.noteK === "hold") && S.note > .05 ? S.note : 0, hi = (S.high || 0) + (S.hatP || 0) * .6;
      // kick: petals flex (spring knock) + a breath of the core
      if (bt !== st.lb) { st.lb = bt; st.fxV += 1.6 + 2.2 * hy; st.core = 1.6 + .8 * hy; st.Zt += .004 + .01 * hy; }
      // drop: the zoom lunges through one whole level, petals fling open
      if (S.drop < st.ld - .5) { st.Zt += 1; st.opV += 9; st.fxV += 5; st.fl = 1; } st.ld = S.drop;
      const dropOn = S.drop < 3 ? Math.exp(-S.drop * 1.2) : 0;
      st.Zt += dt * (.03 + .05 * hy);
      [st.Z, st.Zv] = spr(st.Z, st.Zv, st.Zt, .35, .9, dt);
      [st.fx, st.fxV] = spr(st.fx, st.fxV, 0, 1.6, .22, dt);
      [st.op, st.opV] = spr(st.op, st.opV, .35 * bass + .8 * blah + .9 * dropOn, .45, .55, dt);
      [st.nut, st.nutV] = spr(st.nut, st.nutV, .04 + .1 * bass + .15 * blah + .04 * hy, .3, .7, dt);
      st.sp += (Math.min(1.5, hi * (.4 + hy)) - st.sp) * Math.min(1, dt * 12);
      st.spin += dt * (.1 + .22 * hy + .5 * dropOn); st.roll += dt * (.28 + .45 * hy); st.pet += dt * (.35 + .5 * hy); st.lift += dt * (.1 + .18 * hy + .3 * dropOn); st.nutA += dt * (.55 + .4 * hy);
      st.core += (1 - st.core) * Math.min(1, dt * 5); st.fl *= Math.exp(-dt * 3);
      // levels by absolute id n: everything about a level is a function of n and time, so the wrap is invisible
      if (window.CX_Z !== undefined) st.Z = window.CX_Z;   /* debug: hold the zoom */
      const M = [], L = [], A = [], fz = Math.floor(st.Z);
      for (let j = 0; j < 4; j++) { const n = fz + j - 1, s = Math.pow(K, n - st.Z), sg = n % 2 === 0 ? 1 : -1;
        const w = Math.min(1, Math.max(0, (1 / K - s) / (.9 * (1 / K - 1)))) * Math.min(1, Math.max(0, (s - K ** 3) / (K * K - K ** 3)));   /* and the incoming one grows in from nothing: no pop at the wrap */   // the outgoing flower fades as it slides off frame
        const tilt = st.nut * Math.min(1, Math.max(0, (1 / K - s) / (1 / K - 1))) + .06, ta = st.nutA * sg + n * 2.1;
        const R = mul(rotAx([Math.cos(ta), 0, Math.sin(ta)], tilt), rotY(st.spin * sg + n * 1.7));
        M.push(...tp(R));   // world->local
        L.push(s, w, st.roll * sg + n * .9, st.pet * -sg + n * 1.3);
        A.push(-st.spin * 2.4 * sg, st.lift + n * .37, n, 0); }
      const ROc = [Math.sin(.25 * Math.sin(t * .05 + a.v)) * 4.95, 1.85 + .12 * Math.sin(t * .071), Math.cos(.25 * Math.sin(t * .05 + a.v)) * 4.95];
      if (!sc || tw !== T.w || th !== T.h) { sc && sc.dispose(); tr && tr.dispose(); tw = T.w; th = T.h; sc = gx.target(tw, th, { half: true }); tr = gx.pingpong(tw, th, { half: true }); gx.clear(tr.a); gx.clear(tr.b); }
      gx.pass(pS, sc, { uTime: t, uFrame: 0, uM: M, uL: L, uN: 8 + (a.v >> 1) % 4, uBul: .25 * st.fx + .5 * st.op, uOpen: 1 + 1.2 * st.op + .5 * st.fx, uTw: .35 + .2 * hy + .3 * st.op,
        uSpark: st.sp, uExpo: .5 + .45 * hy + .25 * st.fl + .1 * Math.max(0, st.fx), uBone: a.v % 2, uCore: st.core * (.6 + .4 * hy), uT: t, uRo: ROc, uA: A, uArcL: .5 + .9 * hy + 1.2 * dropOn, uArcI: (.8 + .7 * hy) * (1 + .5 * st.fl), uTa: [0, -.12, 0] });
      // trails: counter-rotate (against the flower's spin) and pull up; longer with hype
      const tau = .12 + .35 * hy + .4 * dropOn;
      gx.pass(pT, tr.write, { tPrev: tr.read, tS: sc, uRotT: -dt * (.25 + .3 * hy), uUp: dt * (.03 + .04 * hy), uDec: Math.exp(-dt / tau), uExp: dt * .015, uC: [.5, .5], uTint: [1, .93, .82] });
      tr.swap();
      gx.pass(pC, T, { tS: sc, tTr: tr.read, uTk: (a.v % 2 ? -.6 : 1) * (window.CX_TRK ?? 1) }); },
  };
  const ok = n => progs.every(p => p.done && p.ok);
  return { progs, ok, clips };
}
