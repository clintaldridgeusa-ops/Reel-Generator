// Convex funnel live GPU clips (Dec 2026, Clint: "one that has more movement ... and another where we do a slow dive into that, and that becomes a transition").
// Same world as the Cycles film cx_funnel (tools/blender/convex.py): a glossy checker sphere in a black/white checker funnel, studio key,
// orange back rim, violet fill. The funnel is a surface of revolution y = H(r) over a bottomless tube (radius R0), sphere-traced with an
// analytic tube hit, box-filtered checkers (crisp at any distance, no moire).
//   cxFunnelMove: the floor moves with the music. Per 16-beat phrase it glides (springs) between two shapes: HALL, the checker rising up
//                 round the ball into tube walls, and WELL, the floor sinking away beneath the ball into a deep shaft. The pattern flows
//                 radially in a push per beat. kick = a ripple ring runs down the funnel + the ball dips · bass / "blah" note = the well
//                 deepens and stretches · highs + hats = glints on the ball · drop = the floor falls away fast, the ball hangs, then it all
//                 settles back. Variants: v % 3 == 1 = chrome ball, else the checker ball (as the film); v % 3 == 2 = spiral checker.
//   cxFunnelDive: the same world; over ~16 beats at the track tempo the camera swings over the axis and dives down the hole after the
//                 ball (which drops first), the throat grows to fill the frame, the tube walls rush past, and it ends near-black with a
//                 faint warm core, so it works as a transition. Progress is time since the clip started (reset per play); if it is held
//                 past the end it fades up into a new dive. kick = small camera push + ripple (first half), bass = rings flow faster.
import { build } from "../glsl/chunks.js";

const FUN = `uniform vec3 uEye, uFwd, uRgt, uUpv; uniform float uFl, uUr, uDw, uK, uR0, uOff, uScroll, uTwist, uSpiral, uSpin, uSpec, uRim, uFlash, uChrome, uFade, uHy, uAtt, uGlow;
uniform vec4 uRip, uRipA, uBall;
const float NC=48.;                 /* checker cells round the funnel */
const float KC=7.639;               /* NC/TAU: radial cells per log(r), square cells */
float chk(vec2 p, vec2 w){ w=max(w,vec2(1e-4)); vec2 i=2.*(abs(fract((p-.5*w)*.5)-.5)-abs(fract((p+.5*w)*.5)-.5))/w; return .5-.5*i.x*i.y; }
/* profile: throat at -uDw, far floor at uUr, ripple rings in log(r), global offset (the drop) */
float H(float r, out float dh){ float x=max(r-uR0,0.), q=1.+x*uK; float h=uUr-(uUr+uDw)/q; dh=r>uR0?(uUr+uDw)*uK/(q*q):0.;
  float s=log(max(r,uR0));
  for(int i=0;i<4;i++){ float z=(s-uRip[i])*4.; float g=uRipA[i]*exp(-z*z); h+=g; dh+=g*(-8.*z)/max(r,uR0); }
  return h+uOff; }
float yT(){ float d; return H(uR0,d); }
/* scene trace: kind 1 = funnel, 2 = tube wall, 0 = nothing (deep in the shaft / sky) */
float trace(vec3 ro, vec3 rd, int N, out int kind){ kind=0; float t=0., lt=0., th=yT();
  for(int i=0;i<160;i++){ if(i>=N) break; vec3 p=ro+rd*t; float r=length(p.xz);
    if(r<uR0 && p.y<th){ /* inside the shaft: analytic cylinder hit from here */
      vec2 o=p.xz, d=rd.xz; float a=dot(d,d), b=dot(o,d), c=dot(o,o)-uR0*uR0; if(a<1e-6){ t+=1e3; break; }
      float tc=(-b+sqrt(max(b*b-a*c,0.)))/a; vec3 ph=p+rd*tc; if(ph.y<th){ t+=tc; kind=2; return t; }
      t+=tc+.01; continue; }
    float dh, h=H(r,dh); float d=max(uR0-r,(p.y-h)/sqrt(1.+dh*dh));
    if(r>uR0 && p.y<h){ /* stepped through the sheet: bisect back to it (the solid is one sheet below the surface) */
      float a=t-lt, bb=t; for(int j=0;j<7;j++){ float m=(a+bb)*.5; vec3 pm=ro+rd*m; float rm=length(pm.xz), dm; if(rm>uR0 && pm.y<H(rm,dm)) bb=m; else a=m; }
      kind=1; return bb; }
    if(d<.0015*(1.+t*.15)){ kind=1; return t; }
    lt=max(d*.9,.003+.005*t); t+=lt; if(t>60.) return t; }
  kind=1; return t; }   /* out of steps on a grazing wall: call it a hit, never a hole */
vec3 nrmF(vec3 p){ float r=max(length(p.xz),1e-4), dh; H(r,dh); vec2 g=p.xz/r*dh; return normalize(vec3(-g.x,1.,-g.y)); }
float sphShadow(vec3 p, vec3 L, vec4 s){ vec3 oc=s.xyz-p; float b=dot(oc,L); if(b<0.) return 1.; float d=sqrt(max(dot(oc,oc)-b*b,0.))-s.w; return .35+.65*smoothstep(-.1,1.,d/(b*.18)); }
float sphOcc(vec3 p, vec3 n, vec4 s){ vec3 d=s.xyz-p; float l=length(d); return 1.-sat(dot(n,d/l))*s.w*s.w/(l*l)*.9; }
const vec3 OR=vec3(1.,.54,.16), VI=vec3(.6,.3,1.), BONE=vec3(.93,.91,.86);
const vec3 LK=vec3(-.47,.8,-.37);   /* key: big softbox upper left, toward camera */
vec3 sky(vec3 r){   /* the studio seen in the ball: dark cyc, the key softbox, a warm strip right, a violet strip left */
  vec3 c=vec3(.025)+vec3(.09)*sat(r.y);
  c+=vec3(2.6)*smoothstep(.86,.94,dot(r,normalize(LK)));
  c+=OR*1.4*exp(-pow((r.x-.8)*7.,2.))*smoothstep(-.1,.3,r.y)*smoothstep(.9,.3,r.y);
  c+=VI*.9*exp(-pow((r.x+.85)*7.,2.))*smoothstep(-.1,.3,r.y)*smoothstep(.9,.3,r.y);
  return c; }
vec3 light(vec3 p, vec3 n, vec3 rd, float alb, float kind){
  float th=yT(), dep=p.y-th; vec3 L=normalize(LK);
  float sh=sphShadow(p,L,uBall)*sphOcc(p,n,uBall);
  float dif=max(dot(n,L),0.)*.8+.32;
  float ao=kind>1.5?.16:1.-.84*exp(-max(dep,0.)*1.7);
  float att=exp(min(dep,0.)*uAtt);                                       /* light dies down the shaft */
  vec3 H2=normalize(L-rd); float sp=pow(max(dot(n,H2),0.),40.)*.35*sh;
  vec3 c=vec3(alb)*BONE*dif*sh*ao+vec3(sp*ao);
  c+=OR*pow(max(dot(n,normalize(vec3(.75,.3,.8))),0.),2.)*(.22+.5*uFlash)*ao*(.4+.6*alb);   /* warm back rim */
  c+=VI*max(dot(n,normalize(vec3(-.9,.2,-.5))),0.)*.1*ao;                                   /* violet fill */
  return c*att*exp(min(uOff,0.)*.42); }   /* the drop: the floor falls out of the ball's light */
vec2 cellsF(vec3 p, float kind, float useB){ float r=length(p.xz), th=yT();
  float a=useB>.5?atan(-p.z,-p.x)+PI:atan(p.z,p.x);
  float v=kind>1.5?KC*log(uR0)-(th-p.y)*NC/(TAU*uR0):KC*log(max(r,uR0));
  v+=uScroll; return vec2(a/TAU*NC+uTwist+uSpiral*v, v); }
vec3 shadeHit(vec3 ro, vec3 rd, float t, int kind, vec2 w){   /* used for reflections: one cell coord, glossy-blurred */
  if(kind==0) return rd.y>0.?sky(rd):OR*uGlow*.6;
  vec3 p=ro+rd*t; vec3 n=kind==2?vec3(-p.x,0.,-p.z)/uR0:nrmF(p);
  float alb=mix(.012,.86,chk(cellsF(p,float(kind),0.),w));
  return light(p,n,rd,alb,float(kind))*exp(-t*.03); }
void main(){ float asp=uRes.x/uRes.y; vec2 q=(vUv-.5)*vec2(asp,1.);
  vec3 ro=uEye, rd=normalize(uFwd*uFl+uRgt*q.x+uUpv*q.y);
  int kind; float t=trace(ro,rd,110,kind); vec3 p=ro+rd*t;
  /* sphere */
  vec3 oc=ro-uBall.xyz; float b=dot(oc,rd), c=dot(oc,oc)-uBall.w*uBall.w, hb=b*b-c, tb=hb>0.?-b-sqrt(hb):1e9; bool ball=tb>0.&&(tb<t||kind==0);
  /* cell coords with derivatives taken everywhere (uniform flow), two atan seams, footprint capped at one cell */
  vec2 cA=cellsF(p,float(kind),0.), cB=cellsF(p,float(kind),1.); vec2 w=min(vec2(min(fwidth(cA.x),fwidth(cB.x)),fwidth(cA.y)),vec2(1.));
  vec3 pb=ro+rd*min(tb,1e3), nb=(pb-uBall.xyz)/uBall.w; vec3 ns=nb; ns.xz=rot(uSpin)*ns.xz;
  float lon=atan(ns.z,ns.x), lon2=atan(-ns.z,-ns.x), lat=asin(clamp(ns.y,-1.,1.)); vec2 sq=vec2(lon,lat)*10./PI, sq2=vec2(lon2,lat)*10./PI;
  vec2 ws=min(vec2(min(fwidth(sq.x),fwidth(sq2.x)),fwidth(sq.y)),vec2(1.));
  vec3 col;
  if(kind==0) col=rd.y>0.?sky(rd):OR*uGlow*exp(-.02*t);   /* bottom of the shaft: a faint warm core, else black */
  else { vec3 n=kind==2?vec3(-p.x,0.,-p.z)/uR0:nrmF(p); float alb=mix(.012,.86,chk(cA,w)); col=light(p,n,rd,alb,float(kind));
    col=mix(col,vec3(.43,.42,.4)*exp(min(p.y-yT(),0.)*uAtt),smoothstep(14.,30.,t)); }
  if(ball){ vec3 n=nb; float fr=pow(1.-max(dot(-rd,n),0.),5.);
    vec3 rr=reflect(rd,n); int k2; float t2=trace(pb+n*.01,rr,44,k2); vec3 rc=shadeHit(pb+n*.01,rr,t2,k2,vec2(.35+2.*fr));
    vec3 L=normalize(LK), H2=normalize(L-rd); float dep=pb.y-yT(), att=exp(min(dep,0.)*uAtt);
    float sc=chk(sq,ws); float alb=mix(.03,.9,sc);
    float dif=max(dot(n,L),0.)*.75+.25; float ao=1.-.6*exp(-max(dep+uBall.w,0.)*1.5)*smoothstep(.2,-.6,n.y);
    float sp=pow(max(dot(n,H2),0.),180.)*(1.5+6.*uSpec)+pow(max(dot(n,H2),0.),18.)*.15*uSpec;
    vec3 rim=mix(OR,VI,smoothstep(-.6,.6,n.x+n.y))*pow(1.-max(dot(-rd,n),0.),3.)*uRim;
    vec3 sb=mix(vec3(alb)*BONE*dif*ao+rc*mix(.22,1.,fr), rc*vec3(.95,.93,.9)*mix(.65,1.,fr)*ao, uChrome)+sp+rim+uFlash*OR*.12;
    col=sb*att; }
  vec2 vq=vUv-.5; col*=1.-.35*dot(vq,vq)*1.6;
  o=vec4(pow(clamp(col*uFade,0.,1.),vec3(1./2.2)),1.); }`;

const R0 = .55, RB = .52;
const spr = (s, k, tgt, f, z, dt) => { const w = 6.283 * f; s[k + "v"] += (-w * w * (s[k] - tgt) - 2 * z * w * s[k + "v"]) * dt; s[k] += s[k + "v"] * dt; };
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function basis(f, upRef) { const r = norm(cross(upRef, f)), u = cross(f, r); return [r, u]; }

export function ConvexFunnel(gx) {
  const p = gx.program(build(FUN, []), "cxFunnel"), progs = [p];
  const states = new Map();
  /* per-play state keyed by variant; reset when the clip has not been drawn for a moment (a fresh play, or the mixer's warm-up) */
  const get = (key, a, init) => { let s = states.get(key); if (!s || a.now < s.last || a.now - s.last > .6) { s = init(); s.t0 = a.now; s.last = a.now; states.set(key, s); if (states.size > 8) states.delete(states.keys().next().value); } const dt = Math.min(1 / 20, Math.max(1 / 240, a.now - s.last)); s.last = a.now; return dt; };
  const base = (a) => ({ lb: Math.floor(a.S.beat), ld: a.S.drop, sc: 0, tw: 0, az: 0, rip: [9, 9, 9, 9], ripA: [0, 0, 0, 0], ri: 0, fl: 0,
    ur: 1.2, urv: 0, dw: .3, dwv: 0, k: 2.2, kv: 0, bd: 0, bdv: 0, off: 0, offv: 0, by: .55, byv: 0, el: .87, elv: 0, ds: 0, dsv: 0, spin: 0 });
  /* shared music drive: kicks fire ripples, the pattern flows in a push per beat */
  function drive(s, a, dt, ripOn) { const S = a.S, bt = Math.floor(S.beat), bps = (S.bpm || 143) / 60, hy = a.hy;
    let kick = false; if (bt !== s.lb) { s.lb = bt; kick = true;
      if (ripOn) { s.rip[s.ri] = Math.log(4.8); s.ripA[s.ri] = (.07 + .09 * hy + .05 * (S.bass || 0)) * ripOn; s.ri = (s.ri + 1) % 4; } }
    for (let i = 0; i < 4; i++) { s.rip[i] -= dt * bps * 1.6; if (s.rip[i] < Math.log(R0) - .4) s.ripA[i] = 0; else s.ripA[i] *= Math.exp(-dt * .5); }
    const ph = S.phase || 0; s.sc += dt * bps * (.35 + .55 * hy + .5 * (S.bass || 0)) * (.45 + 1.6 * Math.exp(-ph * 5));
    s.tw += dt * (.05 + .1 * hy); s.spin += dt * (.25 + .35 * hy); s.fl *= Math.exp(-dt * 3);
    return kick; }
  function uni(T, a, s, eye, fwd, upRef, o) { const [r, u] = basis(fwd, upRef), S = a.S;
    return { uRes: [T.w, T.h], uTime: a.now, uFrame: 0, uEye: eye, uFwd: fwd, uRgt: r, uUpv: u, uFl: o.fl ?? 2,
      uUr: s.ur, uDw: Math.max(-.2, s.dw + s.bd), uK: s.k, uR0: o.r0 ?? R0, uOff: s.off, uRip: s.rip, uRipA: s.ripA, uScroll: s.sc, uTwist: s.tw, uSpiral: o.spiral ?? 0,
      uBall: [0, s.by, 0, RB], uSpin: s.spin, uSpec: Math.min(1.5, .25 + 1.4 * (S.high || 0) + .6 * (S.hatP || 0)), uRim: .25 + .35 * (S.high || 0) + .4 * s.fl,
      uFlash: s.fl, uChrome: a.v % 3 === 1 ? 1 : 0, uFade: o.fade ?? 1, uHy: a.hy, uAtt: o.att ?? .35, uGlow: o.glow ?? 0 }; }

  const clips = {
    cxFunnelMove(T, a) { const S = a.S, hy = a.hy;
      const dt = get("m" + a.v, a, () => base(a)), s = states.get("m" + a.v);
      const kick = drive(s, a, dt, 1);
      const hall = (Math.floor(S.beat / 16) + a.v) % 2 === 0, blah = (S.noteK === "blah" || S.noteK === "hold") ? (S.note || 0) : 0;
      /* phrase shape: HALL = checker rises round the ball, WELL = floor sinks away beneath it. Slow springs: a glide, never a tween */
      spr(s, "ur", hall ? 2.4 : .55, .22, .85, dt); spr(s, "dw", hall ? .05 : 2.2 + 1.3 * blah, .22, .85, dt); spr(s, "k", hall ? 2.8 : 1.5, .22, .9, dt);
      spr(s, "bd", .7 * (S.bass || 0) + .5 * blah, 1.1, .6, dt);
      spr(s, "el", hall ? 1.12 : .84, .18, .9, dt);
      if (kick) { s.byv -= .35 + .4 * hy; s.dsv -= .3 + .4 * hy; }
      if (S.drop < s.ld - .5 && S.drop < 1) { s.offv -= 16; s.fl = 1.6; s.byv += .8; } s.ld = S.drop;   /* drop: the floor falls away, the ball hangs */
      spr(s, "off", 0, .16, .75, dt); spr(s, "by", hall ? .5 : .7, 1.6, .35, dt); spr(s, "ds", 0, 1.2, .5, dt);
      s.az += dt * (.05 + .07 * hy);
      const az = s.az + .18 * Math.sin(a.now * .11 + a.v), el = s.el + .025 * Math.sin(a.now * .23), dist = 5.9 + s.ds - .3 * hy;
      const ta = [0, s.by - .12 + .05 * s.off, 0], eye = [ta[0] + dist * Math.cos(el) * Math.sin(az), ta[1] + dist * Math.sin(el), ta[2] - dist * Math.cos(el) * Math.cos(az)];
      const fwd = norm([ta[0] - eye[0], ta[1] - eye[1], ta[2] - eye[2]]);
      gx.pass(p, T, uni(T, a, s, eye, fwd, [0, 1, 0], { spiral: a.v % 3 === 2 ? .06 : 0, att: .35 })); },

    cxFunnelDive(T, a) { const S = a.S, hy = a.hy;
      const dt = get("d" + a.v, a, () => Object.assign(base(a), { dw: .4, ur: 1.2, k: 2.2, loops: 0 })), s = states.get("d" + a.v);
      const dur = 16 * 60 / (S.bpm || 143); let pr = (a.now - s.t0) / dur;
      if (pr > 1.12) { s.t0 = a.now; s.loops++; s.by = .55; s.byv = 0; pr = 0; }   /* held past the end: fade up into a new dive */
      const P = Math.max(0, Math.min(1, pr));
      const kick = drive(s, a, dt, P < .45 ? 1 - P / .45 : 0);
      spr(s, "ur", 1.2, .3, .9, dt); spr(s, "dw", .4 + .5 * sstep(.1, .4, P), .3, .9, dt); spr(s, "k", 2.2, .3, .9, dt); spr(s, "bd", .25 * (S.bass || 0), 1.1, .6, dt);
      if (kick) s.dsv -= (.15 + .25 * hy) * (1 - P);
      spr(s, "ds", 0, 1.2, .5, dt);
      s.sc += dt * (S.bpm || 143) / 60 * 1.5 * sstep(.3, .9, P);   /* the rings pour down the shaft as we go */
      /* camera: swing over the axis (e1), then dive after the ball (e2, accelerating) */
      const e1 = sstep(0, .5, P), e2 = Math.pow(Math.max(0, P - .3) / .7, 2.2);
      s.az += dt * (.05 + .25 * e1);
      const az = s.az, el = .87 + (1.5 - .87) * e1, dist = (5.1 + s.ds) * (1 - .45 * e1);
      const ta0 = [0, .35, 0], eye = [dist * Math.cos(el) * Math.sin(az), ta0[1] + dist * Math.sin(el) - 22 * e2, -dist * Math.cos(el) * Math.cos(az)];
      const fd = norm([ta0[0] - eye[0], ta0[1] - eye[1], ta0[2] - eye[2]]), m = sstep(.25, .6, P);
      const fwd = eye[1] < ta0[1] + .5 ? [0, -1, 0] : norm([fd[0] * (1 - m), fd[1] * (1 - m) - m, fd[2] * (1 - m)]);
      const upRef = norm([Math.sin(az) * m, 1 - m, -Math.cos(az) * m + 1e-3]);
      /* the ball drops into the hole first and stays ahead of the camera, shrinking into the dark */
      const fall = Math.max(0, P - .26); s.by = Math.min(.55 - 55 * fall * fall, eye[1] - 2.2); if (P < .26) s.by = .55 - .04 * Math.exp(-(S.phase || 0) * 5);
      const fin = 1 - .88 * sstep(.82, 1, pr), fadeIn = s.loops ? sstep(0, .07, pr) : 1;
      gx.pass(p, T, uni(T, a, s, eye, fwd, upRef, { fl: 2 - .5 * e1, r0: R0 + .15 * sstep(.2, .6, P), att: .3, glow: .08 * sstep(.4, .8, P) * (1 - sstep(.92, 1.05, pr)), fade: fin * fadeIn })); },
  };
  const ok = () => progs.every(q => q.done && q.ok);
  return { progs, ok, clips };
}
