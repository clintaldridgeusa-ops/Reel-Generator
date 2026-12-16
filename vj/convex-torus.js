// Convex helper clip (Dec 2026, rebuilt 12/16 after Clint: "love it except the soap bubbles").
//   cxTorusZoom — the game's torus() line-art flower, upgraded: nested rose-curve rings (r = R(1 + A cos(n a + phase))) drawn as
//   thin, anti-aliased, additive coloured strokes on black, lying in a real 3D plane seen in perspective (not a y-squash).
//   Endless zoom: rings are spaced geometrically (log radius) and scroll outward; each is born under the dark hole and fades past
//   the frame edge. Every ring keeps an absolute id (colour, twist, wobble), so nothing pops when the scroll wraps.
//   Movement within movement: the whole ring plane spins, precesses (the ellipse rolls a little) and nutates (nods); each ring
//   wobbles on its own tilt and its lobes twist against its neighbours (petals turning on their own axes).
//   Small dark hole + n white arcs round it (same plane), as in the game. Trails: a feedback buffer turns the last frame against
//   the spin, pulls it in a touch and lifts it, so lines leave counter-rotating, rising tails.
//   kick = rings breathe (lobe amplitude spring) · bass / "blah" notes = nutation swells, lobes open · highs / hats = sparkle along
//   the lines · hype = spin, zoom, trail length, brightness, ring count · drop = zoom lunges one ring spacing + flash.
//   Variants (a.v): even = black, odd = bone paper with ink lines; lobes 6..9.
import { build } from "../glsl/chunks.js";

const NR = 22;   // rings in flight

const SCENE = `uniform float uZf, uZi, uG, uRmin, uN, uAmp, uSpin, uTw, uTh, uRoll, uWob, uWobPh, uBowl;
uniform float uVis, uBri, uSpark, uFlash, uHole, uArcR, uArcI, uHue, uSX, uLw, uCA;
/* palette ramp, cyclic: orange -> gold -> teal -> violet (linear light) */
vec3 pal(float x){ x=fract(x)*4.; vec3 A=vec3(1.,.27,.035), B=vec3(1.,.62,.12), C=vec3(.05,.62,.55), D=vec3(.36,.1,1.);
  return x<1.?mix(A,B,smoothstep(0.,1.,x)):x<2.?mix(B,C,smoothstep(1.,2.,x)):x<3.?mix(C,D,smoothstep(2.,3.,x)):mix(D,A,smoothstep(3.,4.,x)); }
float h11(float x){ return fract(sin(x*127.1+.3)*43758.55); }
/* ray / tilted plane: returns plane coords and the ray distance */
vec2 onPlane(vec3 ro, vec3 rd, float th, float rl, float h, out float t){
  float ct=cos(th), st=sin(th), cr=cos(rl), sr=sin(rl);
  vec3 E1=vec3(cr,sr,0.), E2=vec3(-sr*ct,cr*ct,st), N=vec3(sr*st,-cr*st,ct);   /* Rz(roll)·Rx(tilt) of x, y, z */
  vec3 c=-N*h; t=dot(c-ro,N)/dot(rd,N); vec3 p=ro+rd*t-c; return vec2(dot(p,E1),dot(p,E2)); }
float prof(float d, float w){ return exp(-d*d/(w*w))+.022*exp(-abs(d)/(4.*w)); }
void main(){ float asp=uRes.x/uRes.y; vec2 q=(vUv-.5)*vec2(asp,1.);
  vec3 ro=vec3(0.,0.,-3.), rd=normalize(vec3(q.x/uSX,q.y,1.6));
  vec3 acc=vec3(0.); float px=uRes.y/1080.;
  for(int j=0;j<${NR};j++){ float x=float(j)+uZf; float m=float(j)-uZi;          /* m: absolute ring id */
    float R=uRmin*exp(uG*x);
    float hm=h11(m), hm2=h11(m+31.7);
    float th=uTh+uWob*sin(uWobPh+m*.73), rl=uRoll+uWob*.55*cos(uWobPh*.83+m*.73);
    float t; vec2 uv=onPlane(ro,rd,th,rl,uBowl*R,t);
    float rho=max(length(uv),1e-4), ang=atan(uv.y,uv.x);
    float as=ang-uSpin*(1.+.12*sin(m*1.3));
    float ph=uN*as+m*uTw;
    float A=uAmp*(.85+.3*hm2);
    float cp=cos(ph), sp=sin(ph);
    float f=rho-R*(1.+A*cp);
    vec2 rh=uv/rho, ah=vec2(-uv.y,uv.x)/rho;
    vec2 gr=rh+(R*A*uN*sp/rho)*ah;                                  /* grad of f in the plane */
    vec2 dx=dFdx(uv), dy=dFdy(uv);
    float pg=max(length(vec2(dot(gr,dx),dot(gr,dy))),1e-6);
    float d=f/pg;                                                   /* signed distance in pixels */
    float w=smoothstep(.3,4.,x)*smoothstep(float(${NR})-.2,float(${NR})-5.,x);   /* born under the hole, gone past the frame */
    w*=smoothstep(hm-.18,hm,uVis)*(.55+.45*smoothstep(-.4,.6,sin(m*2.1+uHue*3.)));
    w*=step(0.,t)*smoothstep(2.5,7.,R*uG/pg);                       /* LOD: rings crowded by perspective fade, no moire */
    float lw=uLw*max(px,.8)*clamp(3.2/t,.75,1.5);                   /* nearer lines are a touch heavier */
    float ca=uCA*px*(.3+1.4*x/float(${NR}));
    vec3 ln=vec3(prof(d+ca,lw),prof(d,lw),prof(d-ca,lw));
    vec3 hc=pal(m*.137+uHue+.22*sin(as+m*.9));
    float spk=pow(.5+.5*sin(as*(13.+4.*hm)+uTime*(2.+3.*hm2)+m*5.),24.)*uSpark;   /* hats: glints run along the line */
    acc+=w*(ln*hc*uBri*(1.+.6*(1.-cp)*.5)+ln.g*spk*vec3(1.,.95,.85)*1.6); }
  /* the hole and its arcs, in the base plane */
  float t0; vec2 uv=onPlane(ro,rd,uTh,uRoll,0.,t0); float rho=length(uv), ang=atan(uv.y,uv.x);
  vec2 dx=dFdx(uv), dy=dFdy(uv); float pp=max(length(vec2(length(dx),length(dy)))*.7071,1e-6);
  float hole=smoothstep(uHole+pp,uHole-pp,rho);
  float rim=prof((rho-uHole)/pp,.9*max(px,.8));
  acc+=rim*vec3(.9,.86,.8)*.35*uBri;
  float sec=6.283/uN, a0=ang-uSpin, k=floor(a0/sec+.5);
  for(int i=-1;i<=1;i++){ float ak=(k+float(i))*sec; vec2 cc=uArcR*vec2(cos(ak+uSpin),sin(ak+uSpin));
    vec2 dv=uv-cc; float dd=(length(dv)-uArcR*.32)/pp;
    float ar=atan(dv.y,dv.x)-(ak+uSpin)-3.8; ar=mod(ar+PI,TAU)-PI;   /* the game's arc: a+3.4 .. a+4.2 */
    float am=smoothstep(.42,.3,abs(ar));
    acc+=prof(dd,1.3*max(px,.8))*am*vec3(1.,.97,.92)*uArcI; }
  acc+=uFlash*(vec3(1.,.8,.6)*exp(-rho*1.2)*.5);
  o=vec4(acc,hole); }`;

/* trails: last frame turns against the spin, pulls in a touch, lifts, decays; the current lines are fed in */
const TRAIL = `uniform sampler2D tPrev, tS; uniform float uRotT, uUp, uDec, uIn; uniform vec3 uFade;
void main(){ vec2 as=vec2(uRes.x/uRes.y,1.); vec2 q=(vUv-.5)*as; q=rot(uRotT)*q; q*=1.+uIn; q.y-=uUp; vec2 uv=q/as+.5;
  vec3 pr=texture(tPrev,uv).rgb*pow(vec3(uDec),uFade)*step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  vec4 s=texture(tS,vUv); vec3 cur=s.rgb*.4*(1.-s.a);
  o=vec4(max(pr,cur),1.); }`;

const COMP = `uniform sampler2D tS, tTr; uniform float uTk, uBone, uFlash;
void main(){ vec4 s=texture(tS,vUv); vec3 tr=texture(tTr,vUv).rgb;
  vec3 c=s.rgb+max(tr-s.rgb*.4,0.)*uTk;
  float hole=s.a;
  float L=dot(c,vec3(.3,.55,.15));
  vec3 dk=1.-exp(-c*1.15); dk=mix(dk,vec3(1.,.97,.92),smoothstep(1.5,3.5,L)*.8);   /* white-hot where lines cross */
  dk*=1.-hole; dk+=uFlash*.12*vec3(1.,.85,.7);
  vec2 q=vUv-.5; vec3 paper=vec3(.86,.82,.74)*(1.-.45*dot(q,q))*(.97+.03*fract(sin(dot(floor(vUv*uRes),vec2(12.9,78.2)))*43758.5));
  float mx=max(c.r,max(c.g,c.b)); vec3 bn=paper*exp(-(.9*L+1.3*(mx-c))*2.2);   /* ink: each line absorbs its complement, so it prints in its own hue; crossings go dark */
  bn=mix(bn,vec3(.05,.045,.05),hole);
  o=vec4(pow(clamp(mix(dk,bn,uBone),0.,1.),vec3(1./2.2)),1.); }`;

export function ConvexTorus(gx) {
  const pS = gx.program(build(SCENE, []), "cxTorusScene"), pT = gx.program(build(TRAIL, []), "cxTorusTrail"), pC = gx.program(build(COMP, []), "cxTorusComp");
  const progs = [pS, pT, pC];
  let st = null, sc = null, tr = null, tw = 0, th = 0;
  const spr = (x, v, tgt, f, z, dt) => { const w = 6.283 * f; v += (-w * w * (x - tgt) - 2 * z * w * v) * dt; return [x + v * dt, v]; };
  const Rmin = .085, Rmax = 3.9, G = Math.log(Rmax / Rmin) / NR;
  const clips = {
    cxTorusZoom(T, a) { if (window.CX_TV !== undefined) a = { ...a, v: window.CX_TV };   /* debug: force a variant */
      const S = a.S, t = a.now, bt = Math.floor(S.beat || 0);
      if (!st || st.v !== a.v) st = { v: a.v, lt: t, lb: bt, ld: S.drop, Z: a.v * 3.7, Zv: 0, Zt: a.v * 3.7, spin: a.v * 1.3, br: 0, brV: 0, op: 0, opV: 0, nut: .05, nutV: 0, nutA: a.v,
        tw: 0, wob: a.v * 2, sp: 0, fl: 0, vis: .4, hue: a.v * .31, rl: 0, rlV: 0 };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - st.lt)); st.lt = t;
      const hy = a.hy || 0, bass = S.bass || 0, blah = (S.noteK === "blah" || S.noteK === "hold") && S.note > .05 ? S.note : 0, hi = (S.high || 0) + (S.hatP || 0) * .6;
      // kick: the rings breathe (a knock on the lobe-amplitude spring)
      if (bt !== st.lb) { st.lb = bt; st.brV += 2.2 + 2.5 * hy; }
      // drop: the zoom lunges one ring spacing, flash
      if (S.drop < st.ld - .5) { st.Zt += 1; st.opV += 4; st.fl = 1; } st.ld = S.drop;
      const dropOn = S.drop < 4 ? Math.exp(-S.drop * .9) : 0;
      st.Zt += dt * (.1 + .32 * hy + .4 * dropOn);
      [st.Z, st.Zv] = spr(st.Z, st.Zv, st.Zt, .4, .85, dt);
      [st.br, st.brV] = spr(st.br, st.brV, 0, 1.7, .3, dt);
      [st.op, st.opV] = spr(st.op, st.opV, .5 * bass + .8 * blah + .5 * dropOn, .5, .6, dt);
      [st.nut, st.nutV] = spr(st.nut, st.nutV, Math.min(.2, .05 + .1 * bass + .14 * blah + .04 * hy), .3, .7, dt);
      [st.rl, st.rlV] = spr(st.rl, st.rlV, .16 * Math.sin(t * .061 + a.v) + .06 * Math.sin(t * .17), .2, .8, dt);   // precession: the ellipse rolls a little
      st.sp += (Math.min(1.4, hi * (.5 + hy)) - st.sp) * Math.min(1, dt * 12);
      st.vis += (Math.min(1, .45 + .7 * hy + .3 * dropOn) - st.vis) * Math.min(1, dt * 1.5);
      const spinR = .1 + .3 * hy + .4 * dropOn;
      st.spin += dt * spinR; st.nutA += dt * (.5 + .5 * hy); st.wob += dt * (.35 + .5 * hy); st.hue += dt * (.012 + .03 * hy);
      st.tw += dt * (.25 + .35 * hy); const twist = .14 + .16 * Math.sin(st.tw * .2 + a.v * 1.7);   // the lobes wind and unwind across the rings (bounded)
      st.fl *= Math.exp(-dt * 2.5);
      if (window.CX_Z !== undefined) st.Z = window.CX_Z;   /* debug: hold the zoom */
      const Zi = Math.floor(st.Z), Zf = st.Z - Zi;
      if (!sc || tw !== T.w || th !== T.h) { sc && sc.dispose(); tr && tr.dispose(); tw = T.w; th = T.h; sc = gx.target(tw, th, { half: true }); tr = gx.pingpong(tw, th, { half: true }); gx.clear(tr.a); gx.clear(tr.b); }
      const n = 6 + (a.v >> 1) % 4, P = a.P || 0, bone = a.v % 2;
      gx.pass(pS, sc, { uTime: t, uZf: Zf, uZi: Zi, uG: G, uRmin: Rmin, uN: n, uAmp: .17 * Math.min(1.9, 1 + .45 * st.br + .55 * st.op + .15 * P), uSpin: st.spin, uTw: twist + .12 * st.op,
        uTh: 1.0 + st.nut * Math.sin(st.nutA), uRoll: st.rl + st.nut * .4 * Math.cos(st.nutA * .7), uWob: .035 + .05 * hy + .06 * blah, uWobPh: st.wob, uBowl: -.05,
        uVis: st.vis, uBri: (.3 + .45 * hy + .2 * Math.max(0, st.br)) * (1 + 1.2 * st.fl) * (bone ? 1.3 : 1), uSpark: st.sp, uFlash: st.fl, uHole: .13 + .015 * P,
        uArcR: .3, uArcI: 1.6 + 1.2 * P + .6 * hy, uHue: st.hue, uSX: 1.22, uLw: 1.05, uCA: .9 + .8 * hy });
      // trails: turn against the spin, pull in a touch, lift; longer with hype
      const tau = .06 + .1 * hy + .05 * dropOn;   /* short tails after the drop: long ones turned the frame to hatching */
      gx.pass(pT, tr.write, { tPrev: tr.read, tS: sc, uRotT: dt * (.35 + .5 * spinR), uUp: dt * (.025 + .035 * hy), uDec: Math.exp(-dt / tau), uIn: dt * .02, uFade: bone ? [1, 1, 1] : [1.6, 1.25, 1] });
      tr.swap();
      gx.pass(pC, T, { tS: sc, tTr: tr.read, uTk: (window.CX_TRK ?? 1) * (bone ? .35 : .8), uBone: bone, uFlash: st.fl }); },
  };
  const ok = () => progs.every(p => p.done && p.ok);
  return { progs, ok, clips };
}
