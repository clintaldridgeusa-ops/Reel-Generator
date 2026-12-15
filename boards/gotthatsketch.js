// GOT THAT (A side) — a living sketchbook. Clint's ink world (six-dot faces, headphone mug, tube dancer, melting cube,
// koi rider, pillar ghosts, peeking screamers, the Convex Organism sheet) is drawn by hand on paper, boils like
// pencil animation, and takes watercolour washes in pastel purple, pink, orange and cyan. Pages turn on the phrase
// with an ink-bleed wipe; the drop stamps the six-dot smiley across the page.
// Drawing happens on two 2D canvases (ink + wash); the shader turns them into paper, pigment and ink.
import { build } from "../glsl/chunks.js";

const W = 1280, H = 720, TAU = Math.PI * 2;
const PAGE = build(`uniform sampler2D tInk, tWash, tInk0, tWash0; uniform float uMix, uStamp; uniform vec2 uTx;
vec3 page(sampler2D ink, sampler2D wash, vec2 uv){
  float g=fbm2(uv*vec2(16.,9.)*5.,4); vec3 paper=vec3(.968,.952,.918)*(1.-.06*g); paper*=1.-.012*smoothstep(.7,.95,vnoise(uv*vec2(300.,10.)));
  vec4 w=texture(wash,uv); float bl=0.; for(int i=0;i<8;i++){ float a=float(i)*.785; bl+=texture(wash,uv+vec2(cos(a),sin(a))*uTx*4.).a; } bl/=8.;
  float edge=max(w.a-bl,0.)*3.+max(bl-w.a,0.)*.6;                       // pigment pools at the edge of a wash
  float gran=.8+.4*fbm2(uv*vec2(16.,9.)*28.,3);                          // granulation in the paper tooth
  float d=sat(w.a*(.85+edge)*gran); vec3 col=paper*mix(vec3(1.),w.rgb,d);
  float ia=texture(ink,uv).a; float ib=0.; for(int i=0;i<4;i++){ float a=float(i)*1.571+.4; ib+=texture(ink,uv+vec2(cos(a),sin(a))*uTx*1.2).a; } ib*=.25;
  ia=max(ia,ib*.55); vec3 inkC=vec3(.075,.065,.085)*(.9+.2*vnoise(uv*300.));
  return mix(col,inkC,sat(ia)); }
void main(){ vec2 uv=vUv; vec3 c=page(tInk,tWash,uv);
  if(uMix<1.){ vec3 p=page(tInk0,tWash0,uv); float n=fbm2(uv*vec2(4.,2.25),5)*.55+(1.-uv.x)*.6; float th=uMix*1.4-.2;
    float m=smoothstep(th,th+.03,n); c=mix(c,p,m); c*=1.-.75*smoothstep(.05,0.,abs(n-th-.015))*step(.001,uMix); }
  c*=1.-uStamp*.08*smoothstep(.2,.9,length(uv-.5));
  o=vec4(c,0.); }`, ["hash", "noise"]);

// ---------- pen ----------
function Pen(g, w) {
  let seed = 0, amp = 1.4;
  const wob = (x, y) => [Math.sin(x * .031 + seed * 1.7) * Math.sin(y * .027 + seed * 2.3) + .6 * Math.sin((x - y) * .019 + seed * 3.1),
    Math.sin(y * .029 + seed * 2.9) * Math.sin(x * .023 + seed * 1.3) + .6 * Math.sin((x + y) * .021 + seed * .7)];
  const J = (x, y) => { const o = wob(x, y); return [x + o[0] * amp, y + o[1] * amp]; };
  const P = {
    set seed(s) { seed = s; }, set amp(a) { amp = a; }, g, w,
    path(pts, close) { g.beginPath(); pts.forEach((p, i) => { const q = J(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); if (close) g.closePath(); },
    line(pts, wd = 3, close = false) { wd *= 1.3; g.lineWidth = wd; P.path(pts, close); g.stroke(); g.save(); g.globalAlpha = .45; g.lineWidth = wd * .45; g.translate(.8, -.6); P.path(pts, close); g.stroke(); g.restore(); },
    erase(pts) { g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); g.restore(); },
    fill(pts) { P.path(pts, true); g.fill(); },
    dot(x, y, r) { const q = J(x, y); g.beginPath(); g.ellipse(q[0], q[1], r * (1 + .08 * Math.sin(seed + x)), r, .3, 0, TAU); g.fill(); },
    hatch(pts, ang = .8, sp = 7, wd = 1.2) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2 + 4, ca = Math.cos(ang), sa = Math.sin(ang);
      g.save(); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.clip(); g.lineWidth = wd; g.beginPath();
      for (let s = -R; s < R; s += sp) { const a = J(cx + ca * -R - sa * s, cy + sa * -R + ca * s), b = J(cx + ca * R - sa * s, cy + sa * R + ca * s); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke(); g.restore(); },
    wash(pts, col, a = .8) { w.save(); w.globalAlpha = a; w.fillStyle = col; w.beginPath(); pts.forEach((p, i) => { const q = J(p[0] * 1.002, p[1]); i ? w.lineTo(q[0], q[1]) : w.moveTo(q[0], q[1]); }); w.closePath(); w.fill(); w.restore(); },
    text(s, x, y, size = 20, font = "Georgia, serif", style = "italic 600") { g.font = `${style} ${size}px ${font}`; const q = J(x, y); g.fillText(s, q[0], q[1]); },
  };
  return P;
}
const blot = (P, cx, cy, rx, ry, col, a, sd = 0) => { for (let L = 0; L < 3; L++) { const pts = []; for (let i = 0; i < 40; i++) { const t = i / 40 * TAU, k = 1 + .14 * Math.sin(t * 3 + sd + L) + .08 * Math.sin(t * 7 + sd * 2.3 + L * 2) + .05 * Math.sin(t * 13 + L); pts.push([cx + Math.cos(t) * rx * k * (1 - L * .12), cy + Math.sin(t) * ry * k * (1 - L * .12)]); } P.wash(pts, col, a * (L ? .45 : .7)); } };
function doodles(P, T, n, sd = 0, avoid = null) { for (let i = 0; i < n; i++) { const r0 = rnd(i * 1.7 + sd), x = (r0 * W + T.t * (5 + (i % 3) * 4)) % (W + 60) - 30, y = (rnd(i * 2.9 + sd) * H + Math.sin(T.t * .3 + i) * 10); if (avoid && Math.hypot((x - avoid[0]) / avoid[2], (y - avoid[1]) / avoid[3]) < 1) continue;
    const k = Math.floor(rnd(i * 5.3 + sd) * 7), r = 6 + 9 * rnd(i * 7.7 + sd), tw = 1 + .3 * Math.sin(T.t * 3 + i);
    if (k === 0) star(P, x, y, r * tw); else if (k === 1) { P.g.fillStyle = "#000"; P.dot(x, y, 2.5); } else if (k === 2) { P.line(ell(x, y, r, r), 1.6, true); P.line(ell(x, y, r * 2, r * .45, 0, TAU, 28, -.3), 1.2, true); }
    else if (k === 3) { P.line([[x - r, y], [x + r, y]], 1.4); P.line([[x, y - r], [x, y + r]], 1.4); } else if (k === 4) { const pts = []; for (let j = 0; j < 14; j++) { const a = j * .7; pts.push([x + Math.cos(a) * j * .9, y + Math.sin(a) * j * .9]); } P.line(pts, 1.4); }
    else if (k === 5) ysig(P, x, y, r * .9); else { const pts = []; for (let j = 0; j < 7; j++) pts.push([x - r * 1.6 + j * r * .55, y + (j % 2 ? -r * .5 : 0)]); P.line(pts, 1.4); } } }
const ell = (cx, cy, rx, ry, a0 = 0, a1 = TAU, n = 48, rot = 0) => { const o = [], c = Math.cos(rot), s = Math.sin(rot); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, x = Math.cos(a) * rx, y = Math.sin(a) * ry; o.push([cx + x * c - y * s, cy + x * s + y * c]); } return o; };
const xf = (pts, cx, cy, s = 1, r = 0) => { const c = Math.cos(r), sn = Math.sin(r); return pts.map(([x, y]) => [cx + (x * c - y * sn) * s, cy + (x * sn + y * c) * s]); };
const fr = x => x - Math.floor(x), rnd = n => fr(Math.sin(n * 12.9898) * 43758.5453);
// the six-dot face: two columns of three dots and a wide smile
function face(P, cx, cy, s, rot = 0, squash = 1) { const g = P.g; g.fillStyle = "#000";
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const p = xf([[sx * .2 * s, (-.42 + k * .24) * s * squash]], cx, cy, 1, rot)[0]; P.dot(p[0], p[1], .065 * s); }
  P.line(xf(ell(0, .02 * s * squash, .44 * s, .4 * s * squash, .35, Math.PI - .35, 24), cx, cy, 1, rot), Math.max(2.5, s * .06)); }
// six-dot mask head (oval face, used for riders and characters)
function maskHead(P, cx, cy, s, rot = 0) { const o = xf(ell(0, 0, .42 * s, .55 * s, 0, TAU, 40), cx, cy, 1, rot); P.erase(o); P.wash(o, "#efe9f2", .9); P.line(o, 3, true); face(P, cx, cy + .05 * s, .62 * s, rot); return o; }
function star(P, x, y, r) { P.line([[x - r, y], [x + r, y]], 2); P.line([[x, y - r], [x, y + r]], 2); P.line([[x - r * .7, y - r * .7], [x + r * .7, y + r * .7]], 1.5); P.line([[x - r * .7, y + r * .7], [x + r * .7, y - r * .7]], 1.5); }
function ysig(P, x, y, s, ring = false) { P.line([[x - .5 * s, y - .6 * s], [x, y], [x + .5 * s, y - .6 * s]], 3); P.line([[x, y], [x, y + .75 * s]], 3); P.line([[x - .35 * s, y + .12 * s], [x + .35 * s, y + .12 * s]], 3); P.line([[x - .4 * s, y + .75 * s], [x + .4 * s, y + .75 * s]], 3); P.line([[x, y + .42 * s], [x + .25 * s, y + .42 * s]], 2.5); if (ring) P.line(ell(x, y + .1 * s, s, s), 3.5, true); }
function mushroom(P, x, y, s, col = "#f2a4c8") { const cap = [...ell(x, y - s, s * .9, s * .55, Math.PI, TAU, 24), [x + s * .9, y - s], [x - s * .9, y - s]]; P.erase(cap); P.wash(cap, col, .75); P.line(cap, 2.5, true);
  P.line([[x - s * .2, y - s], [x - s * .25, y], [x + s * .25, y], [x + s * .2, y - s]], 2.5); for (let i = 0; i < 3; i++) P.dot(x + (i - 1) * s * .4, y - s * 1.25 + Math.abs(i - 1) * s * .12, s * .09); }

// ---------- scenes ----------
const SC = {};
// 1. pillar ghosts at the pastel sunset, the scrawl writing itself across the sky
SC.ghosts = (P, T) => { const { g, w } = P; const gr = w.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#9fb0f2"); gr.addColorStop(.62, "#f4c4e6"); gr.addColorStop(.86, "#fbe2ee");
  w.save(); w.globalAlpha = .85; w.fillStyle = gr; w.fillRect(0, 0, W, H * .86); w.fillStyle = "#b5eef3"; w.fillRect(0, H * .86, W, H); w.restore();
  const sx = 930, sy = H * .86; P.wash(ell(sx, sy, 105, 105, Math.PI, TAU), "#fff1f8", .95); blot(P, 300, 160, 260, 70, "#c7b8f3", .35, 17); blot(P, 1050, 250, 220, 50, "#f8cde6", .4, 18);
  for (let i = 0; i < 12 + T.hype * 10; i++) { const x = rnd(i * 4.1) * W, y = rnd(i * 6.3) * H * .5; star(P, x, y, 3 + 5 * rnd(i) * (1 + .4 * Math.sin(T.t * 4 + i))); } g.fillStyle = "#000"; for (let a = Math.PI; a <= TAU + .01; a += .055) P.dot(sx + Math.cos(a) * 108, sy + Math.sin(a) * 108, 2.4);
  P.line([[0, sy], [W, sy]], 2.5); for (let i = 0; i < 9; i++) { const x = (i * 157 + T.t * 18) % (W + 80) - 40; P.line([[x, sy + 18 + (i % 3) * 14], [x + 40, sy + 18 + (i % 3) * 14]], 1.4); }
  // the scrawl: strokes appear over 8 beats, then hold
  const SCR = [[[0, 20], [45, 95], [95, 0]], [[45, 95], [20, 170]], [[70, 110], [120, 40], [135, 150], [190, 30]], [[190, 30], [215, 110], [255, 60]]], rev = Math.min(1, (T.pb % 32) / 8);
  let total = 0; SCR.forEach(s => s.forEach((p, i) => { if (i) total += Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]); })); let budget = total * rev;
  for (const s of SCR) { const out = [xf([s[0]], 760, 70, 1.15)[0]]; for (let i = 1; i < s.length && budget > 0; i++) { const a = s[i - 1], b = s[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(1, budget / L); budget -= L;
      out.push(xf([[a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]], 760, 70, 1.15)[0]); } if (out.length > 1) P.line(out, 6); }
  if (rev >= 1) { g.fillStyle = "#000"; P.dot(760 + 272 * 1.15, 70 + 28, 6); }
  // the ghosts: tall pills with hollow cyan eyes; they sway, bob on the kick and blink
  const n = 3 + Math.round(T.hype * 3), xs = [120, 330, 520, 1120, 700, 230, 1010];
  for (let i = n - 1; i >= 0; i--) { const x = xs[i], hgt = 300 + 90 * rnd(i * 3.3) - (i > 2 ? 120 : 0), wd = 92 + 30 * rnd(i * 7.1) - (i > 2 ? 30 : 0), sw = Math.sin(T.t * .8 + i * 1.7) * 7, bob = T.pulse * 10 * (i % 2 ? 1 : -.5);
    const top = sy - hgt + bob, body = [[x - wd / 2, sy + 40], ...ell(x + sw, top + wd / 2, wd / 2, wd / 2, Math.PI, TAU, 28), [x + wd / 2, sy + 40]];
    P.erase(body); P.wash(body, i > 2 ? "#e4e1fb" : "#f3f1ff", .95); P.wash([[x + wd * .15, sy + 40], [x + wd * .15 + sw, top + wd * .5], [x + wd / 2 + sw, top + wd / 2], [x + wd / 2, sy + 40]], "#b9b2e6", .45); P.line(body, 3.2);
    const blink = fr(T.t * .23 + i * .37) < .03; for (const ex of [-.2, .2]) { const e = ell(x + sw + ex * wd, top + wd * .55, wd * .13, wd * .17, 0, TAU, 20);
      if (blink) P.line([[x + sw + ex * wd - wd * .12, top + wd * .55], [x + sw + ex * wd + wd * .12, top + wd * .55]], 3); else { P.wash(e, "#bdf7f5", 1); P.line(e, 3, true); } } } };
// 2. the headphone mug: steam curls on the beat, the mug squashes on the kick, the world's doodles drift behind it
SC.mug = (P, T) => { const { g, w } = P; blot(P, 640, 390, 470, 290, "#e2d2f6", .7, 1); blot(P, 330, 210, 210, 150, "#ffd2b8", .6, 2); blot(P, 980, 560, 200, 120, "#c9f2f2", .5, 3); doodles(P, T, 10 + Math.round(T.hype * 10), 4, [640, 420, 300, 290]);
  for (let i = 0; i < 14; i++) { const x = (rnd(i) * W + T.t * (8 + i % 4 * 6)) % (W + 100) - 50, y = rnd(i * 2.3) * H, k = i % 4, r = 10 + 8 * rnd(i * 5.1);
    if (k === 0) star(P, x, y, r); else if (k === 1) ysig(P, x, y, r * 1.2); else if (k === 2) { P.line(ell(x, y, r, r), 2, true); P.line(ell(x, y, r * 2, r * .45, 0, TAU, 32, -.3), 1.6, true); } else mushroom(P, x, y, r * 1.4); }
  const sq = 1 - T.pulse * .07, cx = 640, top = 330 + T.pulse * 18, bot = 590, rx = 170, s2 = 1 / sq;
  const body = [...ell(cx, top, rx * s2, 40, Math.PI, 0, 30), [cx + rx * .86 * s2, bot - 20], ...ell(cx, bot - 20, rx * .86 * s2, 34, 0, Math.PI, 30)];
  const handle = ell(cx + rx * s2 + 18, (top + bot) / 2 - 10, 55, 80, -1.4, 1.4, 20); P.line(handle, 9); P.line(ell(cx + rx * s2 + 18, (top + bot) / 2 - 10, 30, 52, -1.3, 1.3, 20), 3);
  P.erase(body); P.wash(body, "#e9e6ee", .95); P.wash([[cx - rx * s2, top], [cx - rx * .55, top + 10], [cx - rx * .5, bot - 10], [cx - rx * .86 * s2, bot - 20]], "#b8b3c8", .6);
  P.hatch([[cx - rx * s2, top + 30], [cx - rx * .7, top + 30], [cx - rx * .62, bot - 30], [cx - rx * .86 * s2, bot - 30]], 1.1, 6); P.line(body, 3.5, true);
  const rim = ell(cx, top, rx * s2, 40); P.erase(rim); P.wash(rim, "#4d342c", .9); P.line(rim, 3.5, true); P.line(ell(cx, top + 3, rx * .82 * s2, 28, .2, 2.9, 20), 1.5);
  face(P, cx - 10, (top + bot) / 2 + 30, 170 * (.95 + T.pulse * .05), 0, sq);
  // headphones: band over the top, cups on the sides (one with the triangle)
  const band = ell(cx, top - 20, rx * s2 + 40, 150 + T.pulse * 10, Math.PI + .15, TAU - .15, 30); P.line(band, 12); P.line(band.map(p => [p[0], p[1] + 9]), 2.5);
  for (const sd of [-1, 1]) { const cxp = cx + sd * (rx * s2 + 26), cup = ell(cxp, top + 70, 34, 62); P.erase(cup); P.wash(cup, "#7c7489", .85); P.line(cup, 4, true); P.line(ell(cxp + sd * 6, top + 70, 22, 46), 2, true);
    if (sd < 0) P.line([[cxp - 10, top + 85], [cxp, top + 58], [cxp + 10, top + 85], [cxp - 10, top + 85]], 3); }
  // steam: three ribbons, phase locked to the beat
  for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i < 26; i++) { const u = i / 25; pts.push([cx - 60 + k * 60 + Math.sin(u * 7 - T.beatF * 1.6 + k * 2) * (14 + u * 26), top - 30 - u * 240]); } P.line(pts, 3 - k * .4); } };
// 3. the inflatable tube dancer: a spring chain that flails on the kick
SC.tube = (P, T, st) => { const { g, w } = P; blot(P, 640, 690, 240, 30, "#b8a9ec", .8, 5); blot(P, 640, 330, 480, 300, "#fdd9c6", .55, 6); blot(P, 300, 160, 160, 110, "#d8cdfa", .5, 7); doodles(P, T, 12 + Math.round(T.hype * 12), 8, [640, 360, 260, 360]);
  for (let i = 0; i < 5; i++) { const a = -2.6 + i * .3 + Math.sin(T.t * 2) * .05; P.line([[640 + Math.cos(a) * 300, 300 + Math.sin(a) * 300], [640 + Math.cos(a) * (330 + T.pulse * 40), 300 + Math.sin(a) * (330 + T.pulse * 40)]], 2); P.line([[640 - Math.cos(a) * 300, 300 + Math.sin(a) * 300], [640 - Math.cos(a) * (330 + T.pulse * 40), 300 + Math.sin(a) * (330 + T.pulse * 40)]], 2); }
  if (!st.tube) st.tube = { a: new Float32Array(7), v: new Float32Array(7), arm: [new Float32Array(4), new Float32Array(4)], av: [new Float32Array(4), new Float32Array(4)] }; const S = st.tube, dt = Math.min(T.dt, 1 / 30);
  for (let i = 0; i < 7; i++) { const tg = Math.sin(T.t * (1.7 + i * .35) + i) * (.12 + T.hype * .4) * (i / 6 + .2); S.v[i] += ((tg - S.a[i]) * 60 - S.v[i] * 5) * dt + (T.kick ? (rnd(T.beat + i) - .5) * 9 : 0); S.a[i] += S.v[i] * dt; }
  for (let s = 0; s < 2; s++) for (let i = 0; i < 4; i++) { const tg = Math.sin(T.t * (3 + i) + s * 3) * (.5 + T.hype * .9); S.av[s][i] += ((tg - S.arm[s][i]) * 80 - S.av[s][i] * 4) * dt + (T.kick ? (rnd(T.beat * 3 + i + s) - .5) * 22 : 0); S.arm[s][i] += S.av[s][i] * dt; }
  // pants + sneakers
  const hip = [640, 455], fl = [585, 665], frt = [700, 668]; for (const f of [fl, frt]) { const leg = [[hip[0] - 40 + (f === frt ? 45 : 0), hip[1]], [hip[0] + 5 + (f === frt ? 45 : 0), hip[1]], [f[0] + 22, f[1] - 10], [f[0] - 22, f[1] - 10]];
      P.erase(leg); P.wash(leg, "#d8d4df", .9); P.hatch(leg, .3, 9, 1); P.line(leg, 3, true); const shoe = ell(f[0] + 8, f[1] + 6, 42, 18); P.erase(shoe); P.wash(shoe, "#f5f2f7", 1); P.line(shoe, 3, true); P.line([[f[0] - 30, f[1] + 12], [f[0] + 48, f[1] + 12]], 2); }
  P.line([[hip[0] - 48, hip[1] - 4], [hip[0] + 98, hip[1] - 4]], 3);
  // the tube: integrate the spring angles into a spine, then draw its two edges
  let ang = -Math.PI / 2, x = hip[0] + 25, y = hip[1] - 4; const sp = [[x, y]], seg = 46; for (let i = 0; i < 7; i++) { ang += S.a[i]; x += Math.cos(ang) * seg; y += Math.sin(ang) * seg; sp.push([x, y]); }
  const L = [], R = []; sp.forEach((p, i) => { const q = sp[Math.min(i + 1, 7)], o = sp[Math.max(i - 1, 0)], dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy) || 1, wdh = 36 - i * 1.2; L.push([p[0] - dy / d * wdh, p[1] + dx / d * wdh]); R.push([p[0] + dy / d * wdh, p[1] - dx / d * wdh]); });
  const head = sp[7], hd = Math.atan2(sp[7][1] - sp[6][1], sp[7][0] - sp[6][0]); const cap = ell(head[0], head[1], 28, 28, hd - Math.PI / 2, hd + Math.PI / 2, 16);
  const tube = [...L, ...cap, ...R.slice().reverse()];
  // arms from the shoulder segment, drawn behind the body
  for (let s = 0; s < 2; s++) { const sh = sp[4], sd = s ? 1 : -1; let a = hd + sd * 1.4, ax = sh[0], ay = sh[1]; const arm = [[ax, ay]]; for (let i = 0; i < 4; i++) { a += S.arm[s][i] * sd; ax += Math.cos(a) * 34; ay += Math.sin(a) * 34; arm.push([ax, ay]); }
    const aL = [], aR = []; arm.forEach((p, i) => { const q = arm[Math.min(i + 1, 4)], o = arm[Math.max(i - 1, 0)], dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy) || 1, wdh = 13 - i; aL.push([p[0] - dy / d * wdh, p[1] + dx / d * wdh]); aR.push([p[0] + dy / d * wdh, p[1] - dx / d * wdh]); });
    const ap = [...aL, ...aR.reverse()]; P.erase(ap); P.wash(ap, "#efedf3", 1); P.line(ap, 2.6, true); for (let f = 0; f < 4; f++) { const fa = a + (f - 1.5) * .5 + Math.sin(T.t * 9 + f) * .3, l = 22 + 6 * rnd(f + s); const pts = []; for (let k = 0; k <= 6; k++) pts.push([ax + Math.cos(fa) * l * k / 6 + Math.sin(k * 1.4 + T.t * 6) * 3, ay + Math.sin(fa) * l * k / 6]); P.line(pts, 1.8); } }
  P.erase(tube); P.wash(tube, "#f2f0f6", 1); P.wash([...L.slice(0, 7), ...sp.slice(0, 7).reverse()], "#c6c0d6", .5); P.line(tube, 3.2, true);
  for (let i = 1; i < 7; i++) P.line([L[i], [(L[i][0] + sp[i][0]) / 2, (L[i][1] + sp[i][1]) / 2 + 3]], 1.2);
  face(P, head[0] - Math.cos(hd) * 40, head[1] - Math.sin(hd) * 40, 62, hd + Math.PI / 2);
  for (let f = 0; f < 6; f++) { const fa = hd + (f - 2.5) * .28, pts = []; for (let k = 0; k <= 8; k++) pts.push([head[0] + Math.cos(fa) * (26 + k * 6) + Math.sin(k + T.t * 8 + f) * 4, head[1] + Math.sin(fa) * (26 + k * 6)]); P.line(pts, 2); } };
// 4. the melting cube: drips grow with the bass, mushrooms sprout with the hype, light rays on the kick
SC.cube = (P, T, st) => { const { g, w } = P; blot(P, 640, 360, 520, 320, "#f6cde6", .55, 9); blot(P, 640, 300, 260, 230, "#fff1c8", .55, 10); doodles(P, T, 10 + Math.round(T.hype * 10), 11, [640, 380, 340, 330]); const cx = 640, cy = 330, s = 150;
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + T.t * .05, r0 = 260, r1 = 290 + T.pulse * 60 + (i % 2) * 20; P.line([[cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]], 2); }
  const iso = (x, y, z) => [cx + (x - z) * .87 * s, cy + (x + z) * .5 * s - y * s];
  const top = [iso(-.5, .5, -.5), iso(.5, .5, -.5), iso(.5, .5, .5), iso(-.5, .5, .5)], lf = [iso(-.5, .5, .5), iso(.5, .5, .5), iso(.5, -.5, .5), iso(-.5, -.5, .5)], rt = [iso(.5, .5, .5), iso(.5, .5, -.5), iso(.5, -.5, -.5), iso(.5, -.5, .5)];
  if (!st.drips) st.drips = Array.from({ length: 9 }, (_, i) => ({ u: (i + .5) / 9, l: 20 + rnd(i) * 40, v: 0 })); for (const d of st.drips) { d.v += (T.bass * 50 - d.l * .25) * Math.min(T.dt, .05); d.l = Math.max(10, Math.min(260, d.l + d.v * Math.min(T.dt, .05) * 6)); }
  // roots under the cube
  for (let i = 0; i < 6; i++) { const bx = cx - 110 + i * 44, pts = []; for (let k = 0; k <= 10; k++) pts.push([bx + Math.sin(k * .7 + T.t * 1.3 + i) * 12, cy + 160 + k * 20]); P.line(pts, 1.6); }
  // drips hang off the two bottom edges
  const dripF = []; st.drips.forEach((d, i) => { const e = i < 5 ? [lf[3], lf[2]] : [rt[3], rt[2]], u = i < 5 ? (i + .5) / 5 : (i - 4.5) / 4; const bx = e[0][0] + (e[1][0] - e[0][0]) * u, by = e[0][1] + (e[1][1] - e[0][1]) * u, wd = 9 + 5 * rnd(i * 2.2), len = d.l * (.8 + rnd(i * 4.4));
    dripF.push([[bx - wd, by - 4], [bx - wd * .7, by + len * .7], ...ell(bx, by + len, wd * .85, wd, Math.PI, 0, 12), [bx + wd * .7, by + len * .7], [bx + wd, by - 4]]); });
  for (const d of dripF) { P.erase(d); P.wash(d, "#f6b7d8", .85); P.line(d, 2.6); }
  for (const [f, cols] of [[lf, ["#f6b7d8", "#b9a5f5", "#9ee7f2", "#ffd2a6"]], [rt, ["#c6b4ff", "#9ee7f2", "#ffc4dc", "#fbe3a0"]], [top, ["#fff0f7", "#e3dbff", "#d3f6fb", "#ffe8d2"]]]) {
    P.erase(f); w.save(); w.beginPath(); f.forEach((p, i) => i ? w.lineTo(p[0], p[1]) : w.moveTo(p[0], p[1])); w.closePath(); w.clip(); w.globalAlpha = .85;
    for (let b = 0; b < 12; b++) { w.fillStyle = cols[b % 4]; w.beginPath(); w.moveTo(cx - 300, cy + 400); for (let k = 0; k <= 30; k++) { const x = cx - 300 + k * 20; w.lineTo(x, cy - 300 + b * 50 + Math.sin(x * .02 + T.t * .7 + b) * 24); } w.lineTo(cx + 300, cy + 400); w.fill(); } w.restore(); P.line(f, 3.5, true); }
  // the face sits on the front-left face, sheared to its plane
  { const o = iso(0, 0, .5), u = [(lf[1][0] - lf[0][0]) / s, (lf[1][1] - lf[0][1]) / s]; g.save(); g.setTransform(u[0], u[1], 0, 1, o[0], o[1]); const P2 = P; face(P2, 0, 0, 120); g.restore(); }
  const nm = 1 + Math.round(T.hype * 3); for (let i = 0; i < nm; i++) { const p = iso(-.3 + i * .22, .5, -.2 + (i % 2) * .3); mushroom(P, p[0], p[1], 20 + 10 * rnd(i * 6.1) + T.hype * 10, ["#f2a4c8", "#ffd08a", "#b6a4f2", "#9ee7f2"][i % 4]); } };
// 5. the koi rider: a masked traveller on a flying koi past the floating waterfall city
SC.koi = (P, T) => { const { g, w } = P; const gr = w.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#c9b6ee"); gr.addColorStop(.6, "#f6d3e4"); gr.addColorStop(1, "#f9e7d2"); w.save(); w.globalAlpha = .8; w.fillStyle = gr; w.fillRect(0, 0, W, H); w.restore();
  const sc = T.t * 30; // parallax: mountains, pines
  for (let i = 0; i < 5; i++) { const x = ((i * 300 - sc * .2) % 1500 + 1500) % 1500 - 200, m = [[x, 640], [x + 150, 470 - 40 * rnd(i)], [x + 230, 520], [x + 330, 450 - 30 * rnd(i + 3)], [x + 480, 640]]; P.wash(m, "#a99ad6", .5); P.line(m, 2); P.hatch([[x + 150, 470 - 40 * rnd(i)], [x + 230, 520], [x + 200, 640], [x + 150, 640]], 1, 8, 1); }
  for (let i = 0; i < 16; i++) { const x = ((i * 90 - sc) % 1440 + 1440) % 1440 - 80, hh = 70 + 40 * rnd(i * 9), tr = [[x, 700], [x + 25, 700 - hh], [x + 50, 700]]; P.erase(tr); P.wash(tr, "#5f6e52", .7); P.line(tr, 2, true); P.line([[x + 25, 700 - hh], [x + 25, 715]], 1.5); }
  P.line([[0, 700], [W, 700]], 2); P.wash([[0, 690], [W, 690], [W, H], [0, H]], "#b4dfe0", .7);
  const ix = 1020, iy = 140 + Math.sin(T.t * .4) * 8, isl = [[ix - 140, iy], [ix + 140, iy], [ix + 90, iy + 50], [ix + 20, iy + 90], [ix - 60, iy + 60]];
  for (let k = 0; k < 6; k++) { const x = ix + 40 + k * 6, off = (T.t * 120 + k * 37) % 40; P.line([[x, iy + 50 + off * .3], [x + 2, iy + 330]], 1.3); } P.wash([[ix + 36, iy + 45], [ix + 78, iy + 45], [ix + 82, iy + 340], [ix + 32, iy + 340]], "#c9f0f6", .8);
  P.erase(isl); P.wash(isl, "#9b7f6a", .8); P.hatch(isl, .5, 6); P.line(isl, 3, true);
  const dome = ell(ix - 20, iy, 60, 50, Math.PI, TAU, 20); P.erase([...dome, [ix + 40, iy]]); P.wash(dome, "#e8e2f4", .9); P.line(dome, 2.5); for (let k = -2; k <= 2; k++) P.line([[ix - 20 + k * 24, iy], [ix - 20 + k * 12, iy - 46]], 1.2);
  P.line([[ix + 70, iy], [ix + 70, iy - 70]], 3); P.line(ell(ix + 70, iy - 76, 10, 6), 2, true);
  // the koi
  const bob = Math.sin(T.t * 1.1) * 12 + T.pulse * 6, spine = []; for (let i = 0; i <= 30; i++) { const u = i / 30, x = 880 - u * 560; spine.push([x, 400 + bob + Math.sin(u * 5 - T.t * 3) * 16 * u]); }
  const prof = u => u < .15 ? 30 + u / .15 * 45 : 75 * (1 - Math.pow((u - .15) / .85, 1.6)) + 8; const top = [], bot = []; spine.forEach((p, i) => { const r = prof(i / 30); top.push([p[0], p[1] - r]); bot.push([p[0], p[1] + r * .9]); });
  const tl = spine[30], tail = [[tl[0] + 10, tl[1]], [tl[0] - 90, tl[1] - 70 + Math.sin(T.t * 3) * 20], [tl[0] - 60, tl[1]], [tl[0] - 95, tl[1] + 70 + Math.sin(T.t * 3) * 20]]; P.erase(tail); P.wash(tail, "#ffb27a", .8); P.line(tail, 2.6, true); for (let k = -2; k <= 2; k++) P.line([[tl[0], tl[1]], [tl[0] - 80, tl[1] + k * 24]], 1);
  const fin = [spine[10], [spine[12][0] - 30, spine[12][1] + 120 + Math.sin(T.t * 4) * 15], spine[16]]; P.erase(fin); P.wash(fin, "#ffc89e", .7); P.line(fin, 2.4, true);
  const body = [...top, ...bot.reverse()]; P.erase(body); P.wash(body, "#fbefe2", .95);
  g.save(); g.beginPath(); body.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.clip(); for (let i = 6; i < 28; i += 2) for (let j = -2; j <= 2; j++) { const p = spine[i]; P.line(ell(p[0] + (j % 2) * 8, p[1] + j * 20, 11, 10, -1.2, 1.2, 6), 1); } P.hatch(bot.slice(0, 31).concat(spine.slice().reverse()), 2.2, 7, 1); g.restore(); for (let k = 0; k < 4; k++) P.wash(ell(spine[6 + k * 5][0], spine[6 + k * 5][1] - 25, 40, 26, 0, TAU, 16, .3), "#ff9a5c", .75); P.line(body, 3.2, true);
  for (let k = 0; k < 7; k++) P.line(ell(spine[8 + k * 2][0], spine[8 + k * 2][1], 18, 40, -1, 1, 8), 1);
  const hd = spine[0]; P.line([[hd[0] - 10, hd[1] + 10], [hd[0] + 60, hd[1] + 40 + Math.sin(T.t * 5) * 10], [hd[0] + 110, hd[1] + 20]], 2); P.line([[hd[0] - 8, hd[1] + 18], [hd[0] + 40, hd[1] + 70], [hd[0] + 80, hd[1] + 80]], 2);
  face(P, hd[0] - 45, hd[1] - 8, 46, 0, .8);
  // the rider: poncho, mask head, headphones, scarf in the wind, lantern and a mug
  const rx = spine[11][0], ry = spine[11][1] - 75; g.save(); g.translate(rx, ry + 60); g.scale(1.35, 1.35); g.translate(-rx, -ry - 60); w.save(); w.translate(rx, ry + 60); w.scale(1.35, 1.35); w.translate(-rx, -ry - 60); const scarf = []; for (let i = 0; i <= 16; i++) scarf.push([rx - 10 - i * 16, ry - 70 + Math.sin(i * .7 - T.t * 8) * (4 + i)]);
  w.save(); w.globalAlpha = .9; w.strokeStyle = "#ff7a3d"; w.lineWidth = 14; w.lineCap = "round"; w.beginPath(); scarf.forEach((p, i) => i ? w.lineTo(p[0], p[1] + 5) : w.moveTo(p[0], p[1] + 5)); w.stroke(); w.restore(); P.line(scarf, 2.5); P.line(scarf.map(p => [p[0], p[1] + 12]), 2.5);
  const pon = [[rx - 70, ry + 60], [rx, ry - 50], [rx + 75, ry + 60]]; P.erase(pon); P.wash(pon, "#e0b484", .9); for (let k = 0; k < 3; k++) P.line([[rx - 50 + k * 12, ry + 30 - k * 20], [rx + 50 - k * 12, ry + 30 - k * 20]], 1.5); P.line(pon, 3, true); ysig(P, rx, ry + 8, 16);
  const leg = [[rx - 10, ry + 55], [rx + 60, ry + 70], [rx + 70, ry + 105], [rx + 45, ry + 108]]; P.erase(leg); P.wash(leg, "#8a8ea8", .8); P.line(leg, 2.5, true);
  for (let i = 0; i < 9; i++) { const pts = []; for (let k = 0; k <= 8; k++) pts.push([rx - 18 - k * 10, ry - 82 + i * 6 + Math.sin(k * .8 - T.t * 7 + i) * 5]); P.line(pts, 2.2); }
  maskHead(P, rx + 4, ry - 72, 66); P.line(ell(rx + 4, ry - 78, 38, 42, Math.PI + .2, TAU - .2, 16), 6); const cup = ell(rx - 26, ry - 80, 10, 16); P.erase(cup); P.wash(cup, "#ff8a4c", .9); P.line(cup, 3, true);
  const lan = [rx - 60, ry + 75]; P.line([[rx - 50, ry + 40], lan], 1.5); const lb = [[lan[0] - 12, lan[1]], [lan[0] + 12, lan[1]], [lan[0] + 9, lan[1] + 26], [lan[0] - 9, lan[1] + 26]]; P.wash(ell(lan[0], lan[1] + 13, 30 + T.pulse * 20, 30 + T.pulse * 20), "#ffe28a", .6); P.erase(lb); P.wash(lb, "#ffd25c", 1); P.line(lb, 2, true);
  const mug = [[rx + 52, ry - 10], [rx + 72, ry - 10], [rx + 70, ry + 14], [rx + 54, ry + 14]]; P.erase(mug); P.wash(mug, "#ffffff", 1); P.line(mug, 2.2, true); for (let k = 0; k < 2; k++) { const pts = []; for (let i = 0; i < 10; i++) pts.push([rx + 58 + k * 8 + Math.sin(i * .9 - T.t * 4 + k) * 4, ry - 16 - i * 5]); P.line(pts, 1.4); } g.restore(); w.restore(); };
// 6. the peek frame: four screamers grip a square and lean in; mouths open on the beat
SC.peek = (P, T, st) => { const { g, w } = P; const cx = 640, cy = 360, R = 260; const sq = [[cx - R, cy - R], [cx + R, cy - R], [cx + R, cy + R], [cx - R, cy + R]];
  blot(P, cx, cy, 520, 330, "#ecd4f8", .6, 12); doodles(P, T, 16, 13, [cx, cy, 380, 380]);
  P.erase(sq); w.save(); w.globalCompositeOperation = "destination-out"; w.beginPath(); sq.forEach((p, i) => i ? w.lineTo(p[0], p[1]) : w.moveTo(p[0], p[1])); w.closePath(); w.fill(); w.restore();
  blot(P, cx + 30, cy + 20, 180, 150, "#fff4d8", .5, 19); ysig(P, cx, cy - 30, 46, true);
  if (!st.peek) st.peek = [0, 0, 0, 0].map(() => ({ x: 0, v: 0 })); const order = [0, 2, 1, 3], dt = Math.min(T.dt, 1 / 30);
  for (const c of [g, w]) { c.save(); c.beginPath(); sq.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.clip(); }
  order.forEach((k, j) => { const p = st.peek[k], tg = (Math.floor(T.beat / 2) + j) % 4 < 3 || T.hype > .6 ? 1 : .3; p.v += ((tg - p.x) * 70 - p.v * 9) * dt; p.x += p.v * dt;
    const rot = k * Math.PI / 2, open = Math.max(0, Math.sin(((T.beatF + j * .5) % 2) * Math.PI)) * (k === 2 ? 1 : .6 + .4 * T.hype), hood = k === 1;
    const loc = (x, y) => xf([[x, y]], cx, cy, 1, rot)[0], dep = -R - 30 + p.x * 95; // head centre: just outside the edge, leaning in
    const hc = loc(0, dep), head = xf(ell(0, 0, 105, 100, 0, TAU, 40), hc[0], hc[1], 1, rot);
    if (hood) { const hd = xf(ell(0, -8, 132, 128, 0, TAU, 40), hc[0], hc[1], 1, rot); P.erase(hd); P.wash(hd, "#ff9257", .95); P.line(hd, 3, true); P.line(xf([[-30, 118], [-34, 170]], hc[0], hc[1], 1, rot), 2); P.line(xf([[30, 118], [34, 170]], hc[0], hc[1], 1, rot), 2); }
    P.erase(head); P.wash(head, "#f7efe9", 1); P.line(head, 3, true);
    if (!hood) { const hair = xf([...ell(0, 0, 107, 102, Math.PI * 1.02, Math.PI * 1.98, 24), [70, -40], [10, -20], [-60, -45]], hc[0], hc[1], 1, rot); g.fillStyle = "#111"; P.fill(hair); }
    for (const ex of [-1, 1]) { const ec = loc(ex * 38, dep + 20), eo = xf(ell(0, 0, 24, 32, 0, TAU, 20), ec[0], ec[1], 1, rot); P.wash(eo, "#ffffff", 1); P.line(eo, 2.5, true); g.fillStyle = "#000"; for (let d = -1; d <= 1; d++) { const q = loc(ex * 38, dep + 20 + d * 14); P.dot(q[0], q[1], 4.5); } }
    if (hood) { for (const ex of [-1, 1]) { const ec = loc(ex * 38, dep + 20); P.line(xf(ell(0, 0, 32, 36, 0, TAU, 24), ec[0], ec[1], 1, rot), 3, true); } P.line(xf([[-6, 20], [6, 20]], hc[0], hc[1], 1, rot), 3); }
    const mc = loc(0, dep + 72), mo = xf([...ell(0, 0, 46, 8 + 34 * open, 0, Math.PI, 20), ...ell(0, 0, 46, 7, Math.PI, TAU, 10)], mc[0], mc[1], 1, rot); P.erase(mo); P.wash(mo, "#5a2030", .95); P.line(mo, 3, true);
    if (open > .2) { const te = xf([[-36, 3], [36, 3], [30, 12], [-30, 12]], mc[0], mc[1], 1, rot); P.erase(te); P.line(te, 1.6, true); } });
  g.restore(); w.restore(); P.line([...sq, sq[0]], 8);
  order.forEach((k) => { const p = st.peek[k], rot = k * Math.PI / 2; if (p.x < .55) return; for (const hx of [-1, 1]) { const hc = xf([[hx * 150, -R]], cx, cy, 1, rot)[0];
      for (let f = 0; f < 4; f++) { const fx = (f - 1.5) * 15 * hx, fo = xf([[fx - 7, -30], [fx + 7, -30], [fx + 7, 22], [fx - 7, 22]], hc[0], hc[1], 1, rot); P.erase(fo); P.wash(fo, "#f6ece6", 1); P.line(fo, 2, true); P.wash(xf(ell(fx, 15, 6, 7), hc[0], hc[1], 1, rot), "#6fdcef", 1); P.line(xf(ell(fx, 15, 6, 7), hc[0], hc[1], 1, rot), 1.2, true); } } }); };
// 7. the stamp: the six-dot smiley pressed onto the page, ink spatter, the Y seal in the corners
SC.smiley = (P, T) => { const { g } = P; const k = Math.max(0, 1 - T.since / .35), sc = 1 + k * k * .35, cx = 640, cy = 360, r = 250 * sc;
  blot(P, cx, cy, r * 1.3, r * 1.25, "#ffc9e1", .7, 14); blot(P, cx + 50, cy - 40, r * .9, r * .8, "#d2c3ff", .6, 15); blot(P, cx - 90, cy + 70, r * .6, r * .5, "#ffd9a8", .5, 16);
  g.fillStyle = "#000"; for (let i = 0; i < 40; i++) { const a = rnd(i * 3.7 + T.stampN) * TAU, d = r * (1.05 + rnd(i * 1.3 + T.stampN) * .5) * (1 + (1 - k) * .1); P.dot(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2 + rnd(i * 9.1) * 7); }
  P.line(ell(cx, cy, r, r, 0, TAU, 64), 16, true); face(P, cx, cy + r * .08, r * 1.15);
  for (const [x, y] of [[110, 110], [1170, 110], [110, 610], [1170, 610]]) ysig(P, x, y - 10, 34 + T.pulse * 4, true); };
// 8. the Convex Organism, exploded view: six discs separate on the bass and blow apart on the drop
SC.organism = (P, T) => { const { g, w } = P; w.save(); w.globalAlpha = .75; w.fillStyle = "#f4e6cf"; w.fillRect(0, 0, W, H); w.restore();
  g.fillStyle = "#1a1418"; P.text("THE CONVEX ORGANISM", 60, 74, 40, "Georgia, serif", "600"); P.text("an exploded view, as drawn", 62, 104, 20);
  const ex = .15 + T.bass * .25 + Math.max(0, 1 - T.drop / 4) * .8, names = ["perceptual shell", "lens matrix", "phase membrane", "resonant core", "topological lattice", "recursive array"];
  const cols = ["#efe6f4", "#c7d7ff", "#ffc7dc", "#ffd9a0", "#bff0ea", "#d9c6ff"]; P.line([[60, 400], [W - 60, 400]], 1.2);
  for (let i = 5; i >= 0; i--) { const x = 230 + i * 150 * (1 + ex * .6) - ex * 180, ry = 150 - Math.abs(i - 2.5) * 10, rx = 34 + i * 4, rot = Math.sin(T.t * .5 + i) * .05; const d = ell(x, 400, rx, ry, 0, TAU, 40, rot);
    P.erase(d); P.wash(d, cols[i], .9); P.line(d, 3, true); P.line(ell(x + rx * .3, 400, rx * .7, ry * .92, 0, TAU, 32, rot), 1.4, true);
    if (i === 0) { g.fillStyle = "#000"; for (const c of [-1, 1]) for (let k = 0; k < 3; k++) P.dot(x + c * 9, 330 + k * 26, 6); P.line(ell(x, 400, rx * .55, 70, .5, 2.6, 12), 3); }
    if (i === 1) { g.fillStyle = "#222"; for (let a = -3; a <= 3; a++) for (let b = -6; b <= 6; b++) if (((a + b) % 2 + 2) % 2 === 0) { const px = x + a * rx * .22, py = 400 + b * ry * .14; if (((px - x) / rx) ** 2 + ((py - 400) / ry) ** 2 < .8) g.fillRect(px - 4, py - 6, 8, 12); } }
    if (i === 2) for (let k = 0; k < 14; k++) { const a = rnd(k + i) * TAU, rr = Math.sqrt(rnd(k * 2.1)) * .75; P.line(ell(x + Math.cos(a) * rr * rx, 400 + Math.sin(a) * rr * ry, 5 + 7 * rnd(k * 3.3), 8 + 10 * rnd(k * 4.4)), 1.5, true); }
    if (i === 3) for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + T.t * .4; P.line([[x, 400], [x + Math.cos(a) * rx * .8, 400 + Math.sin(a) * ry * .8 * (1 + T.pulse * .2)]], 2); }
    if (i === 4) for (let a = -2; a <= 2; a++) for (let b = -5; b <= 5; b++) { const px = x + a * rx * .3 + (b % 2) * rx * .15, py = 400 + b * ry * .16; if (((px - x) / rx) ** 2 + ((py - 400) / ry) ** 2 < .7) P.line(ell(px, py, rx * .12, ry * .07, 0, TAU, 6), 1.2, true); }
    if (i === 5) for (let k = 1; k < 5; k++) P.line(ell(x, 400, rx * k / 5, ry * k / 5, 0, TAU, 24), 1.2, true);
    const below = i % 2 === 1, ty = below ? 400 + ry + 70 : 400 - ry - 40; P.line([[x, below ? 400 + ry : 400 - ry], [x, below ? ty - 24 : ty + 10]], 1);
    g.fillStyle = "#1a1418"; P.line(ell(x - 64, ty - 6, 11, 11), 1.4, true); P.text(String(i + 1), x - 69, ty, 15, "Georgia, serif", "600"); P.text(names[i], x - 48, ty, 18); }
  face(P, 1160, 640, 70); };

const ORDER = ["ghosts", "mug", "tube", "cube", "koi", "peek", "organism"];
export default {
  id: "gotthatsketch", n: "LAB", title: "GOT THAT · SKETCHBOOK", energy: .6, phrase: 64, aspect: 16 / 9,
  concept: "A living sketchbook. Clint's ink world is drawn by hand on paper and boils like pencil animation: pillar ghosts at the pastel sunset, the headphone mug, the tube dancer, the melting cube, the koi rider, the peeking screamers and the Convex Organism sheet. Watercolour washes pool and granulate; pages turn on the phrase with an ink-bleed wipe, and the drop stamps the six-dot smiley across the page.",
  tech: "Canvas2D ink renderer (boiling wobble pen, hatching, occlusion by erasure) + watercolour wash layer; shader paper (fibre, tooth), pigment edge-pooling and granulation, ink bleed; spring-chain tube dancer, drip springs, peek springs; noise-front ink-bleed page transitions",
  post: { exposure: 1, tonemap: 0, gamma: [.4545, .4545, .4545], bloom: .08, halation: 0, vignette: .25, grain: .035, ca: .05, sat: 1 },
  create(E) { const gx = E.gx, pP = gx.program(PAGE, "gotthatPage");
    const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
    const cI = mk(), cW = mk(), cI0 = mk(), cW0 = mk(); const gI = cI.getContext("2d"), gW = cW.getContext("2d");
    const P = Pen(gI, gW); const tI = gx.texture(null), tW = gx.texture(null), tI0 = gx.texture(null), tW0 = gx.texture(null);
    let lastPhrase = -1, lastDrop = -1, scene = "ghosts", hist = [], lastSwitch = -1, mix = 1, stampAt = -99, stampN = 0, st = {}, back = null;
    const go = (n, b) => { const a = cI0.getContext("2d"), bb = cW0.getContext("2d"); a.clearRect(0, 0, W, H); a.drawImage(cI, 0, 0); bb.clearRect(0, 0, W, H); bb.drawImage(cW, 0, 0);
      gx.upload(tI0, cI0); gx.upload(tW0, cW0); scene = n; mix = 0; lastSwitch = b; hist = [n, ...hist].slice(0, 3); };
    const pickNext = () => { const c = ORDER.filter(s => !hist.includes(s) && s !== scene); return c[Math.floor(Math.random() * c.length)] || "mug"; };
    gx.upload(tI0, cI0); gx.upload(tW0, cW0);
    return { progs: [pP],
      frame(ctx, out) { const { c, S, dt, t } = ctx; const beatF = S.beat + S.phase;
        const phrase = Math.floor(S.beat / 16);
        if (lastSwitch < 0) { lastSwitch = phrase * 16; lastPhrase = phrase; scene = window.GT_SCENE || ORDER[phrase % ORDER.length]; }
        if (window.GT_SCENE && scene !== window.GT_SCENE) scene = window.GT_SCENE;
        const dropped = lastDrop >= 0 && S.drop < lastDrop - .5; lastDrop = S.drop;
        if (dropped && t - stampAt > 2) { stampAt = t; stampN++; back = scene; go("smiley", S.beat); mix = .85; }
        else if (scene === "smiley" && S.beat - lastSwitch >= 8) go(back && back !== "smiley" ? back : pickNext(), S.beat);
        else if (!window.GT_SCENE && scene !== "smiley" && phrase !== lastPhrase) go(pickNext(), S.beat);
        lastPhrase = phrase;
        mix = Math.min(1, mix + dt / (60 / (S.bpm || 120) * 1.5));
        P.seed = Math.floor(t * (8 + S.hype * 4)); P.amp = 1.2 + S.hype * .8 + S.pulse * .6;
        gI.clearRect(0, 0, W, H); gW.clearRect(0, 0, W, H); gI.strokeStyle = gI.fillStyle = "#000"; gI.lineCap = gI.lineJoin = "round";
        const T = { t, dt, beat: S.beat, beatF, pb: beatF - lastSwitch, pulse: S.pulse, kick: S.kick, hype: S.hype, bass: S.bass, drop: S.drop, since: t - stampAt, stampN };
        SC[scene](P, T, st);
        gx.upload(tI, cI); gx.upload(tW, cW);
        gx.pass(pP, out, { ...c, tInk: tI, tWash: tW, tInk0: tI0, tWash0: tW0, uMix: mix, uStamp: Math.max(0, 1 - (t - stampAt) / .5), uTx: [1 / W, 1 / H] }); return out; } }; }
};
