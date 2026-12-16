// Convex live GPU clips (Dec 2026, Clint: "You know what 95% takes now"). Three clips that sit between the Cycles films:
//   cxFerro  — the stable-fluids engine in a ferrofluid costume: black mirror liquid on bone stock (or black stock, studio strips).
//              A magnet wanders and pulls the liquid; the density field grows a hex field of spikes.
//              kick = spikes pop up · bass "blah" = the magnet drops in close, one crown stands for the whole note · snare = droplets thrown
//              highs = strip-light sparkle · drop = every spike at full height, the pool thrown outward
//   cxWater  — cymatics on a dish of water, shot from above with a ring light (the classic photo look, sharp at output res).
//              Standing-wave modes (n petals, k rings) crossfade on every bass note and every 8 bars; highs add fine ripples;
//              kick = amplitude punch; drop = a high mode slams in and rings down
//   cxPlate  — our own self-drawing sheet of the Convex Assembly (the 8-layer hero model): parts draw in on the beat, callouts land
//              on kicks, exploded spacing breathes with the bass, live spectrum + scope panels. Variants: cyanotype / parchment.
//              Drawn with Canvas2D at output size and uploaded, so the lines stay sharp at 1080p.
import { build } from "../glsl/chunks.js";
import { Fluid } from "../sim/fluid.js";

/* ---------------- cxFerro ---------------- */
const FERRO = `uniform sampler2D tDye; uniform float uSp, uHy, uHi, uDark, uGrid, uT; uniform vec2 uMagP;
// The pool is a height field over the dye texture, ray-marched from a low three-quarter camera so the spikes read as spikes.
float D(vec2 uv){ return texture(tDye,uv).r; }
vec2 hexg(vec2 p){ vec2 r=vec2(1.,1.732), h=r*.5; vec2 a=mod(p,r)-h, b=mod(p-h,r)-h; return dot(a,a)<dot(b,b)?a:b; }
const float ASP=2.2222;
float Hh(vec2 uv){ if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) return 0.; float d=D(uv); float pool=smoothstep(.06,.3,d);
  vec2 g=hexg(uv*vec2(ASP,1.)*uGrid); float r=length(g)*2.;                        // r: 0 at the cell centre, 1 at the edge
  float amp=sat((min(d,.9)-.16)*1.3)*uSp*smoothstep(.55,.25,length((uv-uMagP)*vec2(ASP,1.))); float cone=amp*pow(max(0.,1.-r),2.2);            // sharp cones that stand up with the field
  return pool*.025+d*.02+cone*.1; }
vec3 nrm(vec2 uv){ vec2 e=vec2(.0012,0.); float hx=Hh(uv+e.xy)-Hh(uv-e.xy), hz=Hh(uv+e.yx)-Hh(uv-e.yx); return normalize(vec3(-hx/(2.*e.x*ASP),1.,-hz/(2.*e.x))); }
vec3 envF(vec3 r){   // black studio, two tall softboxes left and right, one overhead strip, faint coloured bounce on black stock
  float sx=exp(-pow((r.x-.62)*5.,2.))*smoothstep(-.1,.4,r.y)*3.2+exp(-pow((r.x+.7)*6.,2.))*smoothstep(0.,.5,r.y)*2.;
  float top=exp(-pow((r.z-.35)*6.,2.))*smoothstep(.5,.9,r.y)*1.2;
  vec3 c=vec3(sx+top+.015); c+=mix(vec3(1.,.5,.15),vec3(.55,.25,1.),step(0.,r.x))*smoothstep(.2,-.1,r.y)*.25*uDark; return c; }
void main(){ float asp=uRes.x/uRes.y; vec2 q=(vUv-.5)*vec2(asp,1.);
  vec3 ta=vec3(.5*ASP,0.,.52), ro=ta+vec3(sin(uT*.07)*.15,.5,-.95); vec3 f=normalize(ta-ro), rt=normalize(cross(vec3(0,1,0),f)), up=cross(f,rt);
  vec3 rd=normalize(f*2.1+rt*q.x+up*q.y);
  float tf=-ro.y/rd.y; float t=max(0.,(ro.y-.17)/-rd.y), hit=0., ls=0.;   /* start at the top of the tallest spike */ vec3 p;
  for(int i=0;i<160;i++){ p=ro+rd*t; float h=Hh(vec2(p.x/ASP,p.z)); float dh=p.y-h; if(dh<.0006){ hit=1.; break; } if(t>tf) break; ls=clamp(dh*.2,.0005,.02); t+=ls; }
  if(hit>0.){ float a=t-ls,b=t; for(int i=0;i<7;i++){ float m=(a+b)*.5; vec3 pm=ro+rd*m; if(pm.y<Hh(vec2(pm.x/ASP,pm.z))) b=m; else a=m; } t=b; } else t=tf;
  p=ro+rd*t; vec2 uv=vec2(p.x/ASP,p.z); float d=D(uv);
  float m=smoothstep(.05,.09,d)*step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
  float sh=smoothstep(.02,.3,texture(tDye,uv+vec2(-.008,.02)).r);
  vec3 paper=mix(vec3(.84,.82,.78),vec3(.016,.015,.018),uDark); paper*=1.-sh*(.5-.3*uDark); paper*=exp(-t*.25)*1.15;
  vec3 n=nrm(uv), r=reflect(rd,n); float fr=.05+.95*pow(1.-max(dot(-rd,n),0.),5.);
  vec3 liq=vec3(.004)+envF(r)*(.12+.88*fr)*(.85+.5*uHi);
  vec3 c=mix(paper,liq,m);
  c+=uDark*vec3(1.,.45,.12)*exp(-length((uv-uMagP)*vec2(ASP,1.))*6.)*.1*(1.-m);
  c=mix(c,mix(vec3(.84,.82,.78),vec3(.016),uDark)*.7,smoothstep(1.2,2.4,t));   // far fog into the stock
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`;

/* ---------------- cxWater ---------------- */
const WATER = `uniform vec4 uMA, uMB; uniform float uMix, uAmp, uRip, uT, uHy, uRing, uTint, uDk;
// a standing mode: n petals, k rings, phase. Bessel-ish radial falloff
float mode(vec2 p, vec4 M){ float r=length(p), a=atan(p.y,p.x); return cos(M.y*1.4*r*6.2832-uT*M.z+(.5+.9*r)*cos(M.x*a+M.w+uT*.15))/sqrt(1.+r*M.y*3.); }   /* phase-modulated rings: continuous petal-wavy lines, like the photos */
float H(vec2 p){ float r=length(p); float h=mix(mode(p,uMA),mode(p,uMB),uMix)*uAmp;
  h+=mode(p*vec2(1.,-1.),vec4(uMA.x+3.,uMA.y*.55,-uMA.z*.7,1.))*uAmp*.35;   /* a second, slower mode beats against the first */
  h+=sin(r*48.-uT*10.)*uRip*.05/(1.+r*4.);   // highs: fine ring ripples
  h+=uDk*sin(r*40.-uDk*20.)*exp(-r*3.)*.6;
  return h*smoothstep(1.,.86,r); }
void main(){ float asp=uRes.x/uRes.y; vec2 p=(vUv-.5)*vec2(asp,1.)*2.15; float r=length(p);
  float e=1.5/uRes.y*2.15; float hx=H(p+vec2(e,0))-H(p-vec2(e,0)), hy=H(p+vec2(0,e))-H(p-vec2(0,e));
  vec3 n=normalize(vec3(-hx/e*.025,-hy/e*.025,1.));
  vec3 rr=reflect(vec3(0,0,-1),n);   // camera straight down
  float el=length(rr.xy);   // angle off vertical
  float ring=exp(-pow((el-uRing)*9.,2.))+.4*exp(-pow((el-uRing*.5)*12.,2.));            // the ring light: one bright band at one slope
  float fill=exp(-pow((el-.02)*30.,2.))*.25;           // flat water: dim centre highlight
  vec3 col=mix(vec3(1.),mix(vec3(1.,.62,.3),vec3(.72,.55,1.),step(.5,fract(uTint*.5+.25))),step(.5,uTint));
  vec3 c=col*(ring*(1.1+.6*uHy)+fill)+vec3(.004);
  // dish: a thin metal rim and the dark surround
  float rim=exp(-pow((r-1.)*60.,2.)); c=mix(c,vec3(.003),smoothstep(.995,1.01,r)); c+=vec3(.55)*rim*(.6+.4*uHy);
  c+=vec3(.025)*exp(-pow((r-1.08)*14.,2.));
  c*=1.-.25*smoothstep(.4,1.,r);
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`;

/* ---------------- cxPlate (Canvas2D at output size) ---------------- */
const PARTS = ["OBJECTIVE LENS", "POROUS SHELL", "CAPILLARY RING", "OP-ART SPHERE", "FERRO CROWN", "RESONATOR RINGS", "PLASMA CORE", "MENISCUS CAP"];
const GAP = [-4.6, -3.3, -2.25, -1.2, 0, 1.15, 2.2, 3.5];   // same layer stations as tools/blender/convex.py
const LOOK = [{ bg: "#0d2a52", bg2: "#081c3a", ink: "rgba(232,240,255,", acc: "#ff8a2a", grid: "rgba(160,200,255,.10)", font: "ui-monospace, Menlo, Consolas, monospace", it: "" },
  { bg: "#e9dcbd", bg2: "#d8c59c", ink: "rgba(58,36,18,", acc: "#a8321e", grid: "rgba(90,60,30,.10)", font: "Georgia, 'Times New Roman', serif", it: "italic " }];

function plateDraw(g, W, H, st, a) {
  const L = LOOK[window.CX_LOOK ?? st.look], S = a.S, u = H / 432, P = a.P, hy = a.hy;
  const ink = al => L.ink + al + ")";
  // stock
  const bg = g.createRadialGradient(W * .5, H * .45, H * .1, W * .5, H * .5, W * .7); bg.addColorStop(0, L.bg); bg.addColorStop(1, L.bg2); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  if (L === LOOK[1]) { for (const s of st.stains) { const sg = g.createRadialGradient(s[0] * W, s[1] * H, 0, s[0] * W, s[1] * H, s[2] * H); sg.addColorStop(0, "rgba(120,80,30,.10)"); sg.addColorStop(.8, "rgba(120,80,30,.04)"); sg.addColorStop(1, "rgba(120,80,30,0)"); g.fillStyle = sg; g.fillRect(0, 0, W, H); } }
  g.strokeStyle = L.grid; g.lineWidth = 1; const gs = 24 * u; g.beginPath(); for (let x = (W / 2) % gs; x < W; x += gs) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = (H / 2) % gs; y < H; y += gs) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
  // border + title block
  g.strokeStyle = ink(.7); g.lineWidth = 1.5 * u; g.strokeRect(14 * u, 14 * u, W - 28 * u, H - 28 * u); g.lineWidth = .7 * u; g.strokeRect(20 * u, 20 * u, W - 40 * u, H - 40 * u);
  const tbW = 300 * u, tbH = 62 * u, tbX = W - 20 * u - tbW, tbY = H - 20 * u - tbH; g.lineWidth = 1 * u; g.strokeRect(tbX, tbY, tbW, tbH); g.beginPath(); g.moveTo(tbX, tbY + 30 * u); g.lineTo(tbX + tbW, tbY + 30 * u); g.moveTo(tbX + 190 * u, tbY + 30 * u); g.lineTo(tbX + 190 * u, tbY + tbH); g.stroke();
  g.fillStyle = ink(.92); g.font = `${L.it}700 ${19 * u}px ${L.font}`; g.textBaseline = "middle"; g.fillText("CONVEX ASSEMBLY", tbX + 10 * u, tbY + 15 * u);
  g.font = `${L.it}${10 * u}px ${L.font}`; g.fillStyle = ink(.75); g.fillText(`SHEET 3/5  1:1  REV ${"ABCDEFG"[st.rev % 7]}`, tbX + 10 * u, tbY + 46 * u); g.fillText(`${(S.bpm || 143).toFixed(1)} BPM`, tbX + 200 * u, tbY + 46 * u);
  // the assembly: side elevation along a horizontal axis
  const cy = H * .47, sc = 64 * u, cx = W * .5 - 20 * u;
  st.ex += ((1 + .22 * P * hy + (S.noteK === "blah" ? .45 * S.note : 0) + (S.drop < 1.2 ? .8 * Math.exp(-S.drop * 2) : 0)) - st.ex) * .18;
  const X = i => cx + GAP[i] * sc * .92 * st.ex;
  const rev = i => Math.max(0, Math.min(1, st.draw * 9 - i));   // part i draws in over its own slice of the reveal
  const dash = (len, q) => { if (q >= 1) g.setLineDash([]); else g.setLineDash([len * q, 1e5]); };
  // axis
  g.strokeStyle = ink(.5); g.lineWidth = 1 * u; g.setLineDash([18 * u, 5 * u, 3 * u, 5 * u]); g.beginPath(); g.moveTo(40 * u, cy); g.lineTo(W - 40 * u, cy); g.stroke(); g.setLineDash([]);
  const R = [.95, .78, .7, .5, .82, .62, .5, .55];
  for (let i = 0; i < 8; i++) { const q = rev(i); if (q <= 0) continue; const x = X(i), r = R[i] * sc, pop = st.pop[i];
    g.save(); g.translate(x, cy - pop * 10 * u); g.strokeStyle = ink(.95); g.lineWidth = (1.6 + pop * 1.2) * u; dash(r * 12, q);
    g.beginPath();
    if (i === 0) { g.moveTo(0, -r); g.quadraticCurveTo(-r * .32, 0, 0, r); g.quadraticCurveTo(r * .32, 0, 0, -r); }   // biconvex lens
    else if (i === 1) { g.arc(0, 0, r, 0, 7); g.moveTo(r * .8, 0); g.arc(0, 0, r * .8, 0, 7); }
    else if (i === 2) { g.ellipse(0, 0, r * .18, r, 0, 0, 7); g.moveTo(r * .12, 0); g.ellipse(0, 0, r * .06, r * .9, 0, 0, 7); }
    else if (i === 3) { g.arc(0, 0, r, 0, 7); }
    else if (i === 4) { g.arc(0, 0, r * .55, 0, 7); }
    else if (i === 5) { for (let k = 0; k < 3; k++) { const rr = r * (1 - k * .22); g.moveTo(rr * .14, 0); g.ellipse(0, 0, rr * .14, rr, 0, 0, 7); } }
    else if (i === 6) { g.arc(0, 0, r, 0, 7); g.moveTo(r * .55, 0); g.arc(0, 0, r * .55, 0, 7); }
    else { g.moveTo(-r * .12, -r); g.quadraticCurveTo(r * .35, 0, -r * .12, r); g.lineTo(-r * .12, -r); }
    g.stroke(); g.setLineDash([]);
    if (q >= 1) {   // detail once the outline is in
      g.lineWidth = .8 * u; g.strokeStyle = ink(.6); g.beginPath();
      if (i === 1) for (let k = 0; k < 16; k++) { const an = k / 16 * 6.283 + st.spin * .3, rr = r * .9; g.moveTo(Math.cos(an) * rr + 4 * u, Math.sin(an) * rr); g.arc(Math.cos(an) * rr, Math.sin(an) * rr, 4 * u, 0, 7); }
      if (i === 3) { for (let k = 1; k < 6; k++) { const w = Math.abs(Math.cos(k / 6 * Math.PI + st.spin)) * r; g.moveTo(w, 0); g.ellipse(0, 0, w, r, 0, 0, 7); } for (let k = -2; k <= 2; k++) { const y = k / 3 * r, w = Math.sqrt(Math.max(0, r * r - y * y)); g.moveTo(-w, y); g.lineTo(w, y); } }
      if (i === 4) { for (let k = 0; k < 18; k++) { const an = k / 18 * 6.283 + st.spin, sp = r * (.55 + (.18 + .5 * ((S.spec && S.spec[k]) || 0)) * (1 + pop)); g.moveTo(Math.cos(an - .09) * r * .55, Math.sin(an - .09) * r * .55); g.lineTo(Math.cos(an) * sp, Math.sin(an) * sp); g.lineTo(Math.cos(an + .09) * r * .55, Math.sin(an + .09) * r * .55); } }
      if (i === 6) { for (let k = 0; k < 7; k++) { const an = k / 7 * 6.283 - st.spin * 2; g.moveTo(0, 0); g.lineTo(Math.cos(an) * r * .5, Math.sin(an) * r * .5); } }
      g.stroke();
      if (i === 6) { const cg = g.createRadialGradient(0, 0, 0, 0, 0, r * .55); cg.addColorStop(0, L.acc); cg.addColorStop(1, "rgba(0,0,0,0)"); g.globalAlpha = .25 + .5 * P; g.fillStyle = cg; g.beginPath(); g.arc(0, 0, r * .55, 0, 7); g.fill(); g.globalAlpha = 1; }
    }
    g.restore();
    // callout: leader up or down, numbered bubble, label. It lands on this part's kick.
    const cq = Math.max(0, Math.min(1, st.call[i])); if (cq <= 0) continue;
    const up = i % 2 === 0, ly = up ? cy - r - 40 * u - (i % 4 === 0 ? 26 * u : 0) : cy + r + 40 * u + (i % 4 === 1 ? 26 * u : 0), ty = cy + (up ? -r : r) - pop * 10 * u;
    g.strokeStyle = ink(.85); g.lineWidth = 1 * u; g.beginPath(); g.moveTo(x, ty); g.lineTo(x, ty + (ly - ty) * cq); g.stroke();
    g.fillStyle = ink(1); g.beginPath(); g.arc(x, ty, 2.4 * u, 0, 7); g.fill();
    if (cq >= 1) { g.beginPath(); g.arc(x, ly, 11 * u, 0, 7); g.fillStyle = L.bg; g.fill(); g.strokeStyle = st.flash[i] > .1 ? L.acc : ink(.95); g.lineWidth = (1.2 + st.flash[i] * 2) * u; g.stroke();
      g.fillStyle = ink(.95); g.textAlign = "center"; g.font = `${L.it}700 ${11 * u}px ${L.font}`; g.fillText(String(i + 1).padStart(2, "0"), x, ly + .5 * u);
      g.textAlign = "left"; g.font = `${L.it}${10.5 * u}px ${L.font}`; g.fillText(PARTS[i], x + 16 * u, ly + (up ? -4 : 4) * u); }
  }
  // dimension line between first and last station (ticks flash on hats)
  if (st.draw > .95) { const y = cy + 1.55 * sc, x0 = X(0), x1 = X(7); g.strokeStyle = ink(.7); g.lineWidth = 1 * u; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.moveTo(x0, y - 6 * u); g.lineTo(x0, y + 6 * u); g.moveTo(x1, y - 6 * u); g.lineTo(x1, y + 6 * u); g.stroke();
    for (let i = 0; i < 8; i++) { const x = X(i); g.strokeStyle = i === st.hatI ? L.acc : ink(.5); g.lineWidth = (i === st.hatI ? 2 : 1) * u; g.beginPath(); g.moveTo(x, y - 4 * u); g.lineTo(x, y + 4 * u); g.stroke(); }
    g.fillStyle = ink(.85); g.textAlign = "center"; g.font = `${L.it}${10 * u}px ${L.font}`; g.fillText(`${(8.1 * st.ex).toFixed(2)} u  OVERALL`, (x0 + x1) / 2, y + 13 * u); g.textAlign = "left"; }
  // panels: spectrum trace + scope (live)
  const pw = 190 * u, ph = 64 * u, px = 32 * u, py = H - 20 * u - ph;
  for (let k = 0; k < 2; k++) { const x = px + k * (pw + 12 * u); g.strokeStyle = ink(.6); g.lineWidth = 1 * u; g.strokeRect(x, py, pw, ph);
    g.fillStyle = ink(.7); g.font = `${L.it}${9 * u}px ${L.font}`; g.fillText(k ? "FIG. B  PRESSURE / TIME" : "FIG. A  RESPONSE / FREQ", x + 6 * u, py + 9 * u);
    g.strokeStyle = k ? L.acc : ink(.95); g.lineWidth = 1.4 * u; g.beginPath();
    for (let j = 0; j <= 60; j++) { const f = j / 60, yy = k ? Math.sin(f * 6.283 * (2 + (S.beat % 4)) + a.now * 6) * (.15 + .6 * (S.bass || 0)) * Math.sin(f * Math.PI) : ((S.spec && S.spec[Math.min(17, f * 18 | 0)]) || 0) * .85 - .4;
      const X2 = x + 6 * u + f * (pw - 12 * u), Y2 = py + ph * .58 - yy * ph * .4; j ? g.lineTo(X2, Y2) : g.moveTo(X2, Y2); } g.stroke(); }
  // drop: a red-pencil circle and a note around the core
  if (S.drop < 4 && st.draw > .95) { const q = Math.min(1, S.drop / .5), x = X(6); g.strokeStyle = L.acc; g.lineWidth = 2.4 * u; g.setLineDash([360 * u * q, 1e5]); g.beginPath(); g.ellipse(x, cy, 1.2 * sc, .9 * sc, -.2, 0, 6.6); g.stroke(); g.setLineDash([]);
    if (q >= 1) { g.fillStyle = L.acc; g.font = `${L.it}700 ${14 * u}px ${L.font}`; const msg = "CRITICAL  ·  DO NOT FOCUS HERE", mw = g.measureText(msg).width; g.fillText(msg, Math.min(x + 1.25 * sc, W - 34 * u - mw), cy - 1.05 * sc); } }
}

export function ConvexLive(gx) {
  const gl = gx.gl;
  const pF = gx.program(build(FERRO, ["hash"]), "cxFerro"), pW = gx.program(build(WATER, ["hash"]), "cxWater");
  const pC = gx.program(build(`uniform sampler2D tC; void main(){ o=vec4(texture(tC,vUv).rgb,1.); }`, []), "cxCopy");
  const F = new Fluid(gx, 128, 58, 960, 432, { field: `uniform vec2 uMag; uniform float uPull; uniform sampler2D tFeDye; vec2 fieldForce(vec2 uv){ float d=texture(tFeDye,uv).r; vec2 q=(uMag-uv)*vec2(2.22,1.); float l=length(q)+.03; return normalize(q)*uPull*min(d,1.2)/(l*l*6.+.4); }` });
  const progs = [pF, pW, pC, ...F.progs];
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  let fe = null, wa = null, pl = null;
  const cv = document.createElement("canvas"), g2 = cv.getContext("2d"), tex = gx.texture(null);
  const MODES = [[3, 2, 1.2], [5, 3, 1.6], [6, 4, 1.1], [8, 3, 2.], [4, 5, 1.4], [7, 2, 1.8], [9, 4, 1.3], [12, 5, 2.4], [6, 6, 1.5], [10, 3, 1.7]];
  const clips = {
    cxFerro(T, a) { const S = a.S, c = { uRes: [128, 58], uTime: a.now, uFrame: 0 }, bt = Math.floor(S.beat);
      if (!fe || fe.v !== a.v) { fe = { v: a.v, R: rnd(a.v * 811 + 7), lb: bt, ld: S.drop, ls: 0, sp: .3, spV: 0, mag: [.5, .5], dark: a.v % 3 === 2 ? 1 : 0 };
        for (let k = 0; k < 8; k++) F.step(c, 1 / 60, { dyeDiss: 40, velDiss: 40, iters: 2 });
        for (let k = 0; k < 5; k++) F.splat(c, .38 + fe.R() * .24, .35 + fe.R() * .3, 0, 0, [.9, .9, .9], .004); }
      const R = fe.R, t = a.now;
      const blah = (S.noteK === "blah" || S.noteK === "hold") && S.note > .05;
      const tx = blah ? .5 + .05 * Math.sin(S.noteP * 6.283) : .5 + .12 * Math.sin(t * .23) + .04 * Math.sin(t * .61), ty = blah ? .55 : .55 + .1 * Math.sin(t * .31 + 1.3);
      fe.mag[0] += (tx - fe.mag[0]) * .03; fe.mag[1] += (ty - fe.mag[1]) * .03;
      c.uMag = fe.mag; c.uPull = (blah ? 1400 : 600) * (.5 + a.hy); c.tFeDye = F.dye.read;
      // spike height: a spring kicked on the beat, held up by the bass note, maxed on the drop
      const want = .35 + .35 * a.hy + (blah ? .45 * S.note : 0) + (S.drop < 1.5 ? .6 : 0); if (bt !== fe.lb) { fe.lb = bt; fe.spV += .35 + .5 * a.hy; if (a.hy > .4 && R() < .5) F.splat(c, fe.mag[0] + (R() - .5) * .2, fe.mag[1] + (R() - .5) * .3, 0, 0, [.25, .25, .25], .0012); }
      fe.spV += (want - fe.sp) * .12; fe.spV *= .78; fe.sp = Math.max(.05, Math.min(1.25, fe.sp + fe.spV));
      if (S.drop < fe.ld - .5) for (let k = 0; k < 10; k++) { const an = k / 10 * 6.283 + R(); F.splat(c, fe.mag[0], fe.mag[1], Math.cos(an) * 900, Math.sin(an) * 900, [.5, .5, .5], .0025); }
      fe.ld = S.drop;
      if (S.snare && !fe.ls) for (let k = 0; k < 6; k++) { const an = R() * 6.283; F.splat(c, fe.mag[0] + Math.cos(an) * .12, fe.mag[1] + Math.sin(an) * .25, Math.cos(an) * 200, Math.sin(an) * 200, [.3, .3, .3], .00015); }
      fe.ls = S.snare ? 1 : 0;
      F.splat(c, fe.mag[0], fe.mag[1], 0, 0, [.012, .012, .012], .0035);   /* the magnet keeps its pool fed */
      F.step(c, 1 / 60, { curl: .5, iters: 14, velDiss: 4, dyeDiss: .18 });
      gx.pass(pF, T, { uRes: [T.w, T.h], uTime: t, uFrame: 0, tDye: F.dye.read, uSp: fe.sp, uHy: a.hy, uHi: (S.high || 0) * (.4 + a.hy) + (S.hatP || 0) * .5, uDark: fe.dark, uGrid: 17, uT: t, uMagP: fe.mag }); },
    cxWater(T, a) { const S = a.S, t = a.now, bt = Math.floor(S.beat);
      if (!wa || wa.v !== a.v) { wa = { v: a.v, R: rnd(a.v * 523 + 3), A: MODES[a.v % MODES.length], B: MODES[(a.v + 3) % MODES.length], mix: 1, amp: .5, lastK: "", lb: bt, ph: 0, ld: S.drop, dropT: 9 }; }
      const next = () => { wa.A = wa.B; wa.B = MODES[(wa.R() * MODES.length) | 0]; wa.mix = 0; };
      const nk = S.note > .05 ? S.noteK : ""; if (nk && nk !== wa.lastK) next(); wa.lastK = nk;
      if (bt !== wa.lb) { wa.lb = bt; if (bt % 32 === 0) next(); wa.amp += .35 + .4 * a.hy; }
      if (S.drop < wa.ld - .5) { wa.A = wa.B; wa.B = [14, 6, 3]; wa.mix = .6; wa.dropT = 0; } wa.ld = S.drop; wa.dropT += 1 / 60;
      wa.mix = Math.min(1, wa.mix + 1 / 60 / (nk === "blah" ? .5 : 1.2));
      const tgt = .35 + .45 * (S.bass || 0) + .3 * (nk ? S.note : 0); wa.amp += (tgt - wa.amp) * .08;
      const mx = wa.mix * wa.mix * (3 - 2 * wa.mix);
      gx.pass(pW, T, { uRes: [T.w, T.h], uTime: t, uFrame: 0, uMA: [wa.A[0], wa.A[1], wa.A[2], 0], uMB: [wa.B[0], wa.B[1], wa.B[2], 1.3], uMix: mx, uAmp: wa.amp, uRip: (S.high || 0) * (.5 + a.hy) + (S.hatP || 0) * .4, uT: t, uHy: a.hy, uRing: .3 + .04 * Math.sin(t * .2), uTint: a.v % 4, uDk: wa.dropT < 3 ? Math.exp(-wa.dropT * 1.2) : 0 }); },
    cxPlate(T, a) { const S = a.S, bt = Math.floor(S.beat), W = Math.min(T.w, 1920), H = Math.round(W * T.h / T.w);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      if (!pl || pl.v !== a.v) { const R = rnd(a.v * 331 + 9); pl = { v: a.v, R, look: a.v % 2, b0: S.beat, draw: 0, ex: 1, pop: new Array(8).fill(0), call: new Array(8).fill(0), flash: new Array(8).fill(0), lb: bt, spin: 0, hatI: -1, rev: a.v, stains: [0, 1, 2, 3].map(() => [R(), R(), .2 + R() * .4]) }; }
      pl.draw = Math.min(1, (S.beat - pl.b0 + (S.phase || 0)) / 12);   // the sheet draws itself in over 12 beats
      if (bt !== pl.lb) { pl.lb = bt; const i = bt % 8; pl.pop[i] = 1; if (pl.draw * 9 - i >= 1 && pl.call[i] === 0) pl.call[i] = .01; pl.flash[i] = 1; }
      for (let i = 0; i < 8; i++) { pl.pop[i] *= .86; pl.flash[i] *= .9; if (pl.call[i] > 0 && pl.call[i] < 1) pl.call[i] = Math.min(1, pl.call[i] + .12); }
      if (S.hat) pl.hatI = (pl.hatI + 1) % 8; pl.spin += .004 + .02 * a.hy;
      plateDraw(g2, W, H, pl, a);
      gx.upload(tex, cv); gx.pass(pC, T, { tC: tex }); },
  };
  const need = { cxFerro: [pF, ...F.progs], cxWater: [pW], cxPlate: [pC] };
  const ok = n => (need[n] || progs).every(p => p.done && p.ok);
  return { progs, ok, clips };
}
