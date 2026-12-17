// eXit live clips, round 1 (Clint 12/16 "Go" on his own Vague Unit / Sortof Yes refs; his brand, cleared for direct use).
// Palette: black, cream ink, orange + violet; holo thin-film colour lives only on the liquid chrome.
//   exSplash  — the star: a mirrored liquid-chrome splash creature (spine of drops, four teardrop arms a side, loose drops),
//               raymarched; holo thin-film over chrome, an orange/violet sun disc behind. kick = the bulbs swell, bass = scale,
//               bass notes = the arms curl, hats = glints, drop = the loose drops spray out and spring home, arms fling.
//               v%3 == 2: the engraved night version (cream/ink stipple, stars, a desert ridge).
//   exStickers — Clint's own sticker kit (wordmarks, concentric figure, drip snowflake, tube sigil) slapped onto the wall on the
//               bar; spring slap, drop shadow, the oldest peels off; drop = wipe + the sigil slams in big. Canvas2D at output size.
//   exFlourish — his flat 70s flourish grows out from the centre over the phrase (radial reveal with a cream rim), breathes on the
//               kick, hue drifts a little either side of orange/violet; v odd = the wordmark version.
import { build } from "../glsl/chunks.js";
import { STICKERS } from "../assets/img/exit-stickers.js";

const SPLASH = `uniform float uBulb, uScale, uCurl, uSpray, uFling, uHi, uBW, uT, uFl;
float rc(vec3 p, vec3 a, vec3 b, float ra, float rb){ return sdCone(p,a,b,ra,rb); }
vec3 armP(float i, float s){   /* arm i, point at s along a gentle arc (0 = root at the spine, 1 = the bulb) */
  float an=mix(.68,-.8,i/3.)+.06*sin(uT*.7+i*1.9)+uCurl*.5*s*(i<1.5?1.:-1.);
  float L=(1.15+.25*h11(i*3.1+.4))*(1.+.12*uFling);
  float a=an+(.22+.1*sin(uT*.5+i))*s*(i<1.5?-1.:1.)*(1.+uCurl);   /* the arc sweeps outward like thrown liquid */
  vec2 q=vec2(.06,-.05+.12*(1.5-i))+vec2(cos(mix(an,a,.5)),sin(mix(an,a,.5)))*L*s;
  return vec3(q, .1*sin(i*2.3)*s); }
vec2 map(vec3 p){ p/=uScale; p.x=abs(p.x);
  /* spine: three drops on a neck */
  float d=length(p-vec3(0.,.55,0.))-.24*(1.+.15*uBulb);
  d=smin(d,length(p-vec3(0.,-.02,0.))-.2,.18);
  d=smin(d,length((p-vec3(0.,-.62,0.))*vec3(1.,.8,1.))-.26*(1.+.12*uBulb),.2);
  d=smin(d,rc(p,vec3(0.,.55,0.),vec3(0.,-.95,0.),.11,.06),.14);
  d=smin(d,length(p-vec3(0.,-1.12,0.))-.09*(1.+.3*uBulb),.12);   /* bottom bead */
  d=smin(d,length(p-vec3(0.,1.02,0.))-.08,.14);   /* top bead */
  /* four arms a side: thin root, teardrop bulb */
  for(int k=0;k<4;k++){ float i=float(k);
    float rb=(.16+.06*h11(i*7.7))*(1.+.35*uBulb), r0=.035, da=1e3;
    vec3 a=armP(i,0.);
    for(int j=1;j<=3;j++){ float s1=float(j)/3., s0=s1-1./3.; vec3 b=armP(i,s1);   /* three segments on the arc: radius eases thin -> bulb */
      float ra=mix(r0,rb,pow(s0,2.2)), rr=mix(r0,rb,pow(s1,2.2)); da=min(da,rc(p,a,b,ra,rr)); a=b; }
    d=smin(d,da,.2); }
  /* loose drops: sit beyond the tips, spray out on the drop */
  for(int k=0;k<4;k++){ float i=float(k);
    vec3 b=armP(i+.5,1.); vec3 dir=normalize(vec3(b.xy,0.)+1e-4);
    vec3 c=b+dir*(.32+.9*uSpray*(.6+.5*h11(i*4.3)))+vec3(0.,.1*sin(uT*.9+i*2.),0.);
    d=min(d,length(p-c)-(.07+.035*h11(i*9.1))*(1.+.4*uBulb)); }
  return vec2(d*uScale*.8,1.); }
vec3 holo(float x){ vec3 c=.5+.5*cos(TAU*(x+vec3(0.,.33,.67))); return c*c*1.8; }
vec3 env(vec3 r){   /* a dark studio of hard strips: chrome is the reflection of contrast, so most of it stays black */
  vec3 c=vec3(.006,.005,.008);
  c+=softbox(r,normalize(vec3(0.,1.,.35)),vec2(1.3,.45),vec3(3.,2.8,2.5));          /* key: overhead cream softbox */
  c+=softbox(r,normalize(vec3(-1.,.25,.45)),vec2(.22,.9),vec3(3.2,1.05,.2));      /* orange strip, left */
  c+=softbox(r,normalize(vec3(1.,-.05,.35)),vec2(.2,.9),vec3(1.1,.4,3.));          /* violet strip, right */
  c+=vec3(2.4,2.2,2.)*smoothstep(.03,0.,abs(r.y-.42))*smoothstep(0.,.6,r.z);       /* thin cream band, upper front */
  c+=vec3(.9,.3,1.6)*smoothstep(.06,0.,abs(r.y+.28))*smoothstep(0.,.6,r.z);        /* violet band, lower front */
  c+=vec3(.06,.05,.05)*smoothstep(0.,1.,r.z);
  c+=vec3(2.2,.8,.15)*exp(-pow(length(r.xy-vec2(0.,.05))*2.5,2.))*smoothstep(0.,.5,-r.z);  /* the sun behind, on the rims */
  return c; }
void main(){ vec2 uv=UV(); vec3 ro=uCamPos, rd=camRay(uv), f=normalize(uCamTa-uCamPos);
  /* background: black + the orange/violet sun disc behind the creature */
  float r=length(uv-vec2(0.,.02));
  vec3 sun=mix(vec3(1.,.42,.05),vec3(.42,.08,.75),smoothstep(.38,-.36,uv.y));
  vec3 bg=vec3(.006,.005,.007)+sun*smoothstep(.405,.395,r)*.8*(1.-uBW);
  bg+=sun*exp(-max(r-.4,0.)*9.)*.08*(1.-uBW);
  float ring=smoothstep(.003,0.,abs(r-.47))*.4+smoothstep(.003,0.,abs(r-.52))*.18; bg+=vec3(1.,.5,.2)*ring*(1.-uBW);
  vec3 col=bg; float hit=0., lum=0.;
  float bb=dot(ro,rd), cc=dot(ro,ro)-9.*uScale*uScale, disc=bb*bb-cc;
  if(disc>0.){ float t=max(-bb-sqrt(disc),0.), t1=-bb+sqrt(disc);
    for(int i=0;i<110;i++){ float h=map(ro+rd*t).x; if(h<.0006*t){ hit=1.; break; } t+=h; if(t>t1) break; }
    if(hit>0.){ vec3 p=ro+rd*t, n=calcN(p,.002), R=reflect(rd,n); float ndv=max(dot(n,-rd),0.);
      float scr=.85+.15*h21(floor(vec2(dot(p.xy,vec2(.7,.7))*220.,p.z*9.)));   /* fine scratches */
      vec3 film=holo(ndv*1.6+.25*gnoise(p*3.+uT*.1)+.1*uT);
      vec3 c=env(R)*mix(vec3(1.,.96,.92),film,.55+.3*(1.-ndv))*scr;
      c*=.55+.45*fres(ndv,.6);
      c+=film*pow(1.-ndv,3.)*.9;                                                  /* holo rim */
      float gl=step(.9975-.004*uHi,h31(floor(p*60.)+floor(uT*14.)))*pow(max(R.y,0.),6.); c+=vec3(1.,.95,.9)*gl*uHi*5.;
      c+=uFl*vec3(1.,.7,.5)*.4;
      col=c*1.5; } }
  if(uBW>.5){   /* engraved night: stipple in cream on ink; stars; a desert ridge */
    float L=dot(col,vec3(.3,.55,.15)); L=L/(1.+L);
    float g=h21(floor(gl_FragCoord.xy/1.5)+floor(uT*8.));
    vec3 ink=vec3(.035,.03,.028), cream=vec3(.93,.88,.78);
    vec3 e=mix(ink,cream,step(g,pow(L,.8)*1.15));
    if(hit<.5){ float st=step(.9985,h21(floor(gl_FragCoord.xy/2.)))*(.5+.5*sin(uT*2.+h21(floor(gl_FragCoord.xy/2.))*40.));
      float ridge=-.33+.05*sin(uv.x*3.1+1.)+.03*sin(uv.x*7.3)+.015*sin(uv.x*17.);
      float land=step(uv.y,ridge); float sh=step(h21(floor(gl_FragCoord.xy/1.5)),.28*smoothstep(ridge-.25,ridge,uv.y));
      e=mix(ink+cream*st, mix(ink,cream*.8,sh), land);
      float rock=step(.993,h21(floor(gl_FragCoord.xy/vec2(9.,5.))))*step(uv.y,ridge-.08); e=mix(e,ink,rock); }
    col=pow(e,vec3(2.2)); }
  col=col*(1.+col/6.)/(1.+col);
  o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.); }`;

const FLOUR = `uniform sampler2D tF; uniform vec2 uAsp; uniform float uRev, uSc, uHue, uFl, uRim;
vec3 hueRot(vec3 c, float a){ const vec3 k=vec3(.57735); float co=cos(a); return c*co+cross(k,c)*sin(a)+k*dot(k,c)*(1.-co); }
void main(){ vec2 uv=UV();
  vec2 q=uv/uSc; vec2 tuv=vec2(q.x/uAsp.x, q.y/uAsp.y)+.5;
  vec3 c=vec3(0.);
  if(all(greaterThan(tuv,vec2(0.)))&&all(lessThan(tuv,vec2(1.)))) c=texture(tF,vec2(tuv.x,tuv.y)).rgb;
  float r=length(q*vec2(1.,1.6));
  float m=smoothstep(uRev,uRev-.04,r);
  float cr=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));            /* chroma: the cream stays cream */
  c=mix(c,hueRot(c,uHue),sat(cr*2.));
  vec3 o3=c*m;
  o3+=vec3(1.,.93,.82)*smoothstep(.02,0.,abs(r-uRev))*uRim*step(.02,max(c.r,max(c.g,c.b)));  /* cream growth rim on the art */
  o3=mix(o3,vec3(1.)-o3,uFl);
  o=vec4(o3,1.); }`;

export function ExitLive(gx) {
  const pS = gx.program(build(SPLASH, ["hash", "noise", "sdf", "rm", "cam", "light"]), "exSplash");
  const pF = gx.program(build(FLOUR, []), "exFlourish");
  const pC = gx.program(build(`uniform sampler2D tC; void main(){ o=vec4(texture(tC,vUv).rgb,1.); }`, []), "exCopy");
  const progs = [pS, pF, pC];
  const spr = (x, v, tgt, f, z, dt) => { const w = 6.283 * f; v += (-w * w * (x - tgt) - 2 * z * w * v) * dt; return [x + v * dt, v]; };
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  /* images: Clint's own art, embedded as data URLs */
  const IM = {}; let loaded = 0; const NAMES = Object.keys(STICKERS);
  for (const k of NAMES) { const im = new Image(); im.onload = () => { loaded++; }; im.src = STICKERS[k]; IM[k] = im; }
  const texF = {}; const flourTex = k => { if (!texF[k] && IM[k].complete && IM[k].naturalWidth) texF[k] = gx.texture(IM[k]); return texF[k]; };
  const cv = document.createElement("canvas"), g = cv.getContext("2d"), tex = gx.texture(null);
  let sp = null, sk = null, fl = null;
  const KIT = ["wordUnit", "wordApq", "figure", "flake", "sigil"];
  const grain = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), d = x.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 22; } x.putImageData(d, 0, 0); return c; })();
  const clips = {
    exSplash(T, a) { const S = a.S, t = a.now, bt = Math.floor(S.beat), hy = a.hy;
      if (!sp || sp.v !== a.v) sp = { v: a.v, lt: t, lb: bt, ld: S.drop, bu: 0, buv: 0, sc: 1, scv: 0, cu: 0, cuv: 0, spr: 0, sprv: 0, fli: 0, fliv: 0, yaw: 0, fl: 0, hi: 0 };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - sp.lt)); sp.lt = t;
      const blah = (S.noteK === "blah" || S.noteK === "hold") && S.note > .05, bass = S.bass || 0;
      if (bt !== sp.lb) { sp.lb = bt; sp.buv += 2.2 + 2.5 * hy; }
      if (S.drop < sp.ld - .5) { sp.sprv += 7; sp.fliv += 6; sp.buv += 6; sp.fl = 1; } sp.ld = S.drop;
      [sp.bu, sp.buv] = spr(sp.bu, sp.buv, .1 * bass, 3.2, .3, dt); sp.bu = Math.max(-.2, Math.min(.8, sp.bu));
      [sp.sc, sp.scv] = spr(sp.sc, sp.scv, .92 + .08 * bass + .06 * hy, 1.2, .6, dt);
      [sp.cu, sp.cuv] = spr(sp.cu, sp.cuv, blah ? .9 * S.note : .12 * Math.sin(t * .3), .8, .5, dt);
      [sp.spr, sp.sprv] = spr(sp.spr, sp.sprv, 0, .35, .45, dt); sp.spr = Math.max(-.2, sp.spr);
      [sp.fli, sp.fliv] = spr(sp.fli, sp.fliv, 0, .5, .4, dt); sp.fli = Math.max(-.2, sp.fli);
      sp.hi += ((S.high || 0) * (.5 + hy) + (S.hatP || 0) * .7 - sp.hi) * Math.min(1, dt * 12); sp.fl *= Math.exp(-dt * 4);
      sp.yaw += dt * (.05 + .12 * hy);
      const yaw = .32 * Math.sin(sp.yaw) + .04 * Math.sin(t * .41), el = .06 + .05 * Math.sin(t * .23), dist = 8.3 - .4 * hy;
      gx.pass(pS, T, { uRes: [T.w, T.h], uTime: t, uFrame: 0, uCamPos: [Math.sin(yaw) * dist, Math.sin(el) * dist, Math.cos(yaw) * dist], uCamTa: [0, .05, 0], uCamLens: [2.4, .02 * Math.sin(t * .13)],
        uBulb: sp.bu, uScale: sp.sc, uCurl: sp.cu, uSpray: Math.max(0, sp.spr), uFling: Math.max(0, sp.fli), uHi: sp.hi, uBW: a.v % 3 === 2 ? 1 : 0, uT: t, uFl: sp.fl }); },
    exStickers(T, a) { const S = a.S, t = a.now, bt = Math.floor(S.beat), hy = a.hy, W = Math.min(T.w, 1920), H = Math.round(W * T.h / T.w);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      if (!sk || sk.v !== a.v) { const R = rnd(a.v * 977 + 13); sk = { v: a.v, R, lb: bt, ld: S.drop, lt: t, list: [], peel: [], bg: [["#e8ff1a", "#0b0a0c"], ["#0b0a0c", "#f4ecd8"], ["#ff6a1a", "#0b0a0c"]][a.v % 3], slot: 0, big: null, kick: 0 };
        for (let i = 0; i < 2; i++) sk.list.push(newSt(sk, W, H, t - 1)); }
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - sk.lt)); sk.lt = t;
      if (bt !== sk.lb) { sk.lb = bt; sk.kick = 1; for (const s of sk.list) s.v += (s.sg = -(s.sg || 1)) * .9 * (.4 + hy);
        if (bt % 4 === 0 || (hy > .6 && bt % 2 === 0)) { sk.list.push(newSt(sk, W, H, t)); if (sk.list.length > 6) sk.peel.push(Object.assign(sk.list.shift(), { pt: t })); } }
      if (S.drop < sk.ld - .5) { for (const s of sk.list) sk.peel.push(Object.assign(s, { pt: t })); sk.list = []; sk.big = { t, k: "sigil" }; } sk.ld = S.drop;
      if (sk.big && t - sk.big.t > 16 * 60 / (S.bpm || 140)) { sk.big = null; sk.list.push(newSt(sk, W, H, t)); }
      sk.kick *= Math.exp(-dt * 8);
      const [bg, ink] = sk.bg; g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.fillStyle = ink; const dr = H * .012; for (const [x, y] of [[.03, .05], [.97, .05], [.03, .95], [.97, .95]]) { g.beginPath(); g.arc(x * W, y * H, dr, 0, 6.283); g.fill(); }
      const draw1 = (s, sc, alpha, extraRot) => { const im = IM[s.k]; if (!im.complete || !im.naturalWidth) return; const w = s.w * sc, h = w * im.naturalHeight / im.naturalWidth;
        g.save(); g.globalAlpha = alpha; g.translate(s.x, s.y); g.rotate(s.rot + extraRot);
        g.globalCompositeOperation = "multiply"; g.globalAlpha = alpha * .35; g.drawImage(im, -w / 2 + w * .025, -h / 2 + w * .03, w, h);   /* drop shadow */
        g.globalCompositeOperation = "source-over"; g.globalAlpha = alpha; g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); };
      for (const s of sk.list) { const age = t - s.t; [s.s, s.sv] = spr(s.s, s.sv, 1, 3.5, .35, dt); [s.wb, s.v] = spr(s.wb || 0, s.v || 0, 0, 2.5, .25, dt);
        draw1(s, s.s * (1 + .03 * sk.kick), Math.min(1, age * 12), .05 * s.wb); }
      sk.peel = sk.peel.filter(s => t - s.pt < .6); for (const s of sk.peel) { const q = (t - s.pt) / .6; draw1(s, s.s * (1 - .3 * q), 1 - q, q * .8 * (s.rot > 0 ? 1 : -1)); }
      if (sk.big) { const q = t - sk.big.t; sk.big.s = sk.big.s ?? 1.6; sk.big.sv = sk.big.sv ?? 0; [sk.big.s, sk.big.sv] = spr(sk.big.s, sk.big.sv, 1, 2.2, .3, dt);
        draw1({ k: "sigil", x: W / 2, y: H * .45, w: W * .78, rot: 0 }, sk.big.s * (1 + .04 * sk.kick), Math.min(1, q * 10), 0);
        if (q > 1) draw1({ k: "wordUnit", x: W / 2, y: H * .85, w: W * .26, rot: -.04 }, 1, Math.min(1, (q - 1) * 6), 0); }
      g.globalCompositeOperation = "overlay"; g.fillStyle = g.createPattern(grain, "repeat"); g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over";
      gx.upload(tex, cv); gx.pass(pC, T, { tC: tex }); },
    exFlourish(T, a) { const S = a.S, t = a.now, bt = Math.floor(S.beat), hy = a.hy, k = a.v % 2 ? "flourishUnit" : "flourish", tf = flourTex(k);
      if (!tf) return;
      if (!fl || fl.v !== a.v) fl = { v: a.v, b0: S.beat, lb: bt, ld: S.drop, lt: t, s: 1, sv: 0, fl: 0 };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - fl.lt)); fl.lt = t;
      if (bt !== fl.lb) { fl.lb = bt; fl.sv += .5 + .6 * hy; }
      if (S.drop < fl.ld - .5) { fl.sv += 2.5; fl.fl = 1; } fl.ld = S.drop; fl.fl *= Math.exp(-dt * 7);
      [fl.s, fl.sv] = spr(fl.s, fl.sv, 1 + .04 * (S.bass || 0), 2.6, .32, dt);
      const grow = Math.min(1, Math.max(0, (S.beat - fl.b0) / 16)), ease = Math.pow(grow, 1.4);
      const im = IM[k], asp = im.naturalWidth / im.naturalHeight, fh = k === "flourish" ? .9 : 1.18;
      gx.pass(pF, T, { uRes: [T.w, T.h], tF: tf, uAsp: [fh * asp, fh], uRev: .03 + 1.45 * ease, uSc: fl.s * (k === "flourish" ? 1 : .95), uHue: .35 * Math.sin(t * .11 + a.v), uFl: fl.fl * .6, uRim: 1 - ease * .85 }); },
  };
  function newSt(s, W, H, t) { const R = s.R; let k; do k = KIT[R() * KIT.length | 0]; while (s.list.length && s.list[s.list.length - 1].k === k);
    const cols = 3, rows = 2; s.slot = (s.slot + 1 + (R() * 2 | 0)) % (cols * rows); const cx = s.slot % cols, cy = (s.slot / cols) | 0;
    const wide = k === "sigil" || k === "wordUnit" || k === "wordApq";
    return { k, t, x: (.1 + .8 * (cx + .5 + (R() - .5) * .4) / cols) * W, y: (.12 + .76 * (cy + .5 + (R() - .5) * .35) / rows) * H, w: W * (wide ? .23 + R() * .06 : .12 + R() * .04), rot: (R() - .5) * .4, s: 1.45, sv: 0, wb: 0, v: 0 }; }
  const ok = n => progs.every(p => p.done && p.ok) && (n === "exSplash" || loaded >= NAMES.length);
  return { progs, ok, clips };
}
