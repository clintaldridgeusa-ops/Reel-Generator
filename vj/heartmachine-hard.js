// Heart Machine, hard set (Dec 2026): Clint's second ref pass. Black and bone, one violent accent per pass (blood red, acid yellow, rust),
// everything printed and beaten up: halftone, woodcut, ink splatter, embossed metal, scratched vinyl, plus a live laser figure.
// All drawn here from scratch; the refs set the mood only (no logos, no label text, no copied figures).
// Same contract as vj/heartmachine-clips.js: scenes(P, hy, now, b) draw on a 480x216 2D context bound by bind().
const HV = typeof document === "undefined" ? null : Object.assign(document.createElement("video"), { src: "assets/video/hm_heart2.mp4", muted: true, loop: true, playsInline: true, preload: "auto" });   /* the glass-box heart film, behind the octopus doors */
const HEART = (() => { const ld = n => { const i = new Image(); i.src = `assets/img/hm_heart_${n}.png`; return i; }; return typeof Image === "undefined" ? { rest: {}, beat: {} } : { rest: ld("rest"), beat: ld("beat") }; })();
export function HeartMachineHard() {
  const W = 480, H = 216; let g = null, v = 1; const L = { beat: 0, phase: 0, bass: 0, drop: 999, hype: 0, sect: "" };
  const BLK = "#0b0a09", BONE = "#ece4d2", RED = "#e81c1c", YEL = "#ffd21e", RUST = "#ff5a1a";
  const ACC = [RED, YEL, RUST, RED, YEL], acc = () => ACC[v % ACC.length];
  const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const cnv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const dropEnv = (a, d) => L.drop < 900 ? Math.max(0, 1 - L.drop / d) ** a : 0;   // 1 at the drop, fading to 0 over d seconds
  const grit = (n, a) => { const R = rng((v * 31 + (L.beat >> 1)) | 0); g.fillStyle = `rgba(236,228,210,${a})`; for (let k = 0; k < n; k++) g.fillRect(R() * W, R() * H, R() * 2 + .5, R() * 2 + .5); };
  const scratches = a => { const R = rng(v * 17 + 3); g.strokeStyle = `rgba(236,228,210,${a})`; g.lineWidth = .6; for (let k = 0; k < 14; k++) { const x = R() * W, y = R() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 160, y + (R() - .5) * 60); g.stroke(); } };

  /* ---------- 1. LASER FIGURE: outline-only light on a dark wall, a robot that dances and rebuilds itself on the kick ---------- */
  const GRN = "#3dff3a", BLU = "#3050ff", PNK = "#ff2aa0";
  function hmLaser(P, hy, now, b) {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#0c1416"); bg.addColorStop(1, "#050708"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(160,200,210,.035)"; g.fillRect(0, 0, W, 62); g.strokeStyle = "rgba(200,230,240,.08)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 120); g.lineTo(W, 104); g.stroke();   // wall + rail
    const ex = dropEnv(2, 2.4), ph = L.phase, kick = Math.exp(-ph * 6), ang = now * .5 + Math.sin(now * .23) * .8, cs = Math.cos(ang), sn = Math.sin(ang);
    const fx = W * .5 + Math.sin(now * .31) * 60, fy = H * .97, S = H * .66 * (1 + kick * .05 * hy);
    const pr = (x, y, z) => { const X = x * cs + z * sn, Z = -x * sn + z * cs, k = 2.6 / (2.6 - Z * .6); return [fx + X * S * k, fy - y * S * k]; };
    const up = L.sect === "peak" ? 1 : hy, sw = Math.sin(L.beat * Math.PI / 2 + ph * Math.PI / 2), bob = kick * .05 * (.4 + up);
    const J = { pel: [0, .38 - bob, 0], ch: [0, .78 - bob, 0], nk: [0, .9 - bob, 0] };
    for (const s of [-1, 1]) { const raise = ex > .1 ? 1.2 : up * (.5 + .5 * s * sw);
      J["sh" + s] = [s * .17, .86 - bob, 0]; J["el" + s] = [s * (.32 + .05 * raise), .86 - bob - .18 + raise * .24, .06]; J["ha" + s] = [s * (.36 + .12 * raise), .86 - bob - .3 + raise * .5, .1];
      J["hp" + s] = [s * .09, .38 - bob, 0]; J["kn" + s] = [s * .12, .2 - bob * 1.6 + (s * sw > 0 ? .05 * up : 0), .07]; J["ft" + s] = [s * .14, 0, 0]; }
    const segs = [], add = (a, b2, c, w) => segs.push([a, b2, c, w || 1]);
    for (const s of [-1, 1]) { add("sh" + s, "el" + s, BLU); add("el" + s, "ha" + s, BLU); add("hp" + s, "kn" + s, BLU); add("kn" + s, "ft" + s, BLU); add("nk", "sh" + s, BLU); }
    add("ch", "pel", BLU);
    const R = rng(L.beat * 7 + 1), off = () => [(R() - .5) * ex * 1.2, (R() - .5) * ex * 1.2, (R() - .5) * ex * .6];
    const lit = (c, w) => { g.strokeStyle = c; g.globalAlpha = .14; g.lineWidth = 9 * w; g.stroke(); g.globalAlpha = .35; g.lineWidth = 4 * w; g.stroke(); g.globalAlpha = 1; g.lineWidth = 1.6 * w; g.stroke(); };
    g.globalCompositeOperation = "lighter"; g.lineCap = "round"; g.lineJoin = "round";
    const build = Math.min(1, ph * 3 + (1 - kick) * .5 + (L.sect === "peak" ? 0 : .6));   // the figure redraws itself on each beat
    segs.forEach(([a, b2, c], i) => { if (i / segs.length > build + .15) return; const o = off(), A = J[a], B = J[b2];
      for (let k = -1; k <= 1; k++) { const d = k * .012, p1 = pr(A[0] + o[0] + d, A[1] + o[1], A[2] + o[2]), p2 = pr(B[0] + o[0] + d, B[1] + o[1], B[2] + o[2]); g.beginPath(); g.moveTo(...p1); g.lineTo(...p2); lit(c, .8); } });
    // the cage torso: rings and bars in green, the bass swells it
    const tw = .17 + b * .03, o1 = off();
    for (let r = 0; r < 7; r++) { const y = .42 + r * .06 - bob, rad = tw * (1 - Math.abs(r - 3) * .04); g.beginPath();
      for (let k = 0; k <= 20; k++) { const a = k / 20 * Math.PI * 2, p = pr(Math.cos(a) * rad + o1[0], y + o1[1], Math.sin(a) * rad * .7 + o1[2]); k ? g.lineTo(...p) : g.moveTo(...p); } lit(GRN, .8); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + now * .3; g.beginPath(); g.moveTo(...pr(Math.cos(a) * tw + o1[0], .42 - bob + o1[1], Math.sin(a) * tw * .7 + o1[2])); g.lineTo(...pr(Math.cos(a) * tw + o1[0], .78 - bob + o1[1], Math.sin(a) * tw * .7 + o1[2])); lit(GRN, .6); }
    // hands and feet: green pods
    for (const s of [-1, 1]) for (const j of ["ha", "ft"]) { const p = J[j + s], c = pr(p[0], p[1], p[2]); g.beginPath(); g.ellipse(c[0], c[1], 6, j === "ft" ? 4 : 7, 0, 0, 7); lit(j === "ft" ? GRN : BLU, .9); }
    // the screen head: a box with a pixel grid that flickers with the highs
    const hc = [0, 1.05 - bob, 0], o2 = off(), hw = .17, hh = .13, hd = .05, nod = Math.sin(now * 2) * .04 + kick * .03;
    const hp = (x, y, z) => pr(hc[0] + x + o2[0], hc[1] + y + o2[1] + z * nod, hc[2] + z + o2[2]);
    const box = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
    for (const z of [-hd, hd]) { g.beginPath(); box.forEach(([x, y], i) => i ? g.lineTo(...hp(x, y, z)) : g.moveTo(...hp(x, y, z))); g.closePath(); lit(z > 0 ? PNK : BLU, 1); }
    box.forEach(([x, y]) => { g.beginPath(); g.moveTo(...hp(x, y, -hd)); g.lineTo(...hp(x, y, hd)); lit(BLU, .7); });
    const RR = rng(Math.floor(now * 8) + v), cells = 5;
    for (let i = 0; i < cells; i++) for (let j = 0; j < 4; j++) { if (RR() > .35 + b * .4) continue; const x0 = -hw + (i + .15) * hw * 2 / cells, y0 = -hh + (j + .15) * hh * 2 / 4, x1 = x0 + hw * 2 / cells * .7, y1 = y0 + hh * 2 / 4 * .7;
      g.beginPath(); [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([x, y], k) => k ? g.lineTo(...hp(x, y, hd)) : g.moveTo(...hp(x, y, hd))); g.closePath(); g.fillStyle = RR() < .3 ? PNK : RR() < .5 ? GRN : BLU; g.globalAlpha = .55; g.fill(); g.globalAlpha = 1; }
    g.beginPath(); g.moveTo(...pr(0, .9 - bob, 0)); g.lineTo(...hp(0, -hh, 0)); lit(GRN, .7);
    // room beams: two laser sheets from the sides that open with the hype and fire on the kick
    for (const s of [-1, 1]) { const ox = s < 0 ? 0 : W, oy = 118 - s * 8; for (let k = 0; k < 5; k++) { const a = (s < 0 ? 0 : Math.PI) + s * (-.12 + k * .05 * (.4 + hy) + Math.sin(now * .7 + k) * .05);
      g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.cos(a) * 520, oy + Math.sin(a) * 520); g.strokeStyle = k % 2 ? GRN : "#d8f0ff"; g.globalAlpha = (.12 + kick * .5 * hy) * (k % 2 ? 1 : .5); g.lineWidth = 1.4; g.stroke(); } }
    g.globalAlpha = 1;
    // white scribble sparks thrown off on the kick
    const SR = rng(L.beat * 13 + v); for (let k = 0; k < 6; k++) { const x = SR() * W, y = 40 + SR() * 150, r = 2 + SR() * 5 * kick; g.fillStyle = `rgba(230,240,240,${.15 + .6 * kick})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.globalCompositeOperation = "source-over"; }

  /* ---------- 2. HALFTONE SKULL: red newsprint skull, black visor band across the eyes, the jaw bites on the kick ---------- */
  const sk = cnv(160, 72), skg = sk.getContext("2d", { willReadFrequently: true });
  function skullInto(c, w, h, jaw, P) {   // drawn in luminance only (160x72 grid); the halftone pass turns it into dots
    c.fillStyle = "#000"; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, 4); c.scale(.78, .92);
    const cr = c.createRadialGradient(-10, 10, 2, 0, 24, 52); cr.addColorStop(0, "#fff"); cr.addColorStop(.5, "#c8c8c8"); cr.addColorStop(1, "#3a3a3a"); c.fillStyle = cr;
    c.beginPath(); c.moveTo(-40, 40); c.bezierCurveTo(-46, 10, -30, -4, 0, -4); c.bezierCurveTo(30, -4, 46, 10, 40, 40);   // dome
    c.bezierCurveTo(40, 46, 36, 48, 30, 50); c.lineTo(22, 58); c.lineTo(-22, 58); c.lineTo(-30, 50); c.bezierCurveTo(-36, 48, -40, 46, -40, 40); c.closePath(); c.fill();
    c.fillStyle = "#9a9a9a"; c.beginPath(); c.moveTo(-24, 58 + jaw); c.lineTo(24, 58 + jaw); c.bezierCurveTo(24, 66 + jaw, 16, 71 + jaw, 0, 71 + jaw); c.bezierCurveTo(-16, 71 + jaw, -24, 66 + jaw, -24, 58 + jaw); c.closePath(); c.fill();   // jaw
    c.fillStyle = "#e8e8e8"; for (let k = -5; k <= 5; k++) { c.fillRect(k * 3.9 - 1.5, 51, 3, 7); c.fillRect(k * 3.6 - 1.4, 58 + jaw, 2.8, 6); }   // teeth
    c.fillStyle = "#000"; c.beginPath(); c.moveTo(0, 38); c.lineTo(-5, 49); c.quadraticCurveTo(0, 51, 5, 49); c.closePath(); c.fill();   // nose
    const sh = c.createLinearGradient(-44, 0, 44, 0); sh.addColorStop(0, "rgba(0,0,0,.45)"); sh.addColorStop(.35, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,.25)"); c.fillStyle = sh; c.fillRect(-48, -6, 96, 80);
    c.fillStyle = "#000"; c.fillRect(-60, 24, 120, 12);   // the visor band
    c.restore(); }
  function hmSkull(P, hy, now, b) {
    const A = v % 3 === 1 ? YEL : RED, kick = Math.exp(-L.phase * 7), ex = dropEnv(1.5, 3);
    g.fillStyle = v % 3 === 1 ? "#1a1500" : "#160303"; g.fillRect(0, 0, W, H);
    skullInto(skg, 160, 72, kick * 4 * (.3 + hy) + ex * 8, P);
    const d = skg.getImageData(0, 0, 160, 72).data, cell = 3, sc = 1 + b * .06 + ex * .25, ox = W / 2 - 80 * cell * sc, oy = H / 2 - 36 * cell * sc + 6, tear = L.sect === "peak" ? kick * 14 : 0;
    g.fillStyle = A; g.beginPath();
    for (let j = 0; j < 72; j += 2) { const shift = (j > 20 && j < 40) ? tear * ((j >> 1) % 3 - 1) : 0; for (let i = (j >> 1) % 2; i < 160; i += 2) { const l = d[(j * 160 + i) * 4] / 255; if (l < .06) continue;
      const r = Math.sqrt(l) * cell * 1.15 * sc * (1 + b * .2), x = ox + (i + .5) * cell * sc + shift, y = oy + (j + .5) * cell * sc; if (y > H + 4 || y < -4) continue; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } }
    g.fill();
    g.globalCompositeOperation = "screen"; const R = rng(v * 5); g.strokeStyle = "rgba(236,228,210,.18)"; g.lineCap = "round";
    for (let k = 0; k < 9; k++) { const y = oy + (2 + R() * 18) * cell * sc; g.lineWidth = 2 + R() * 6; g.beginPath(); g.moveTo(W / 2 - 110 + R() * 30, y); g.lineTo(W / 2 + 80 + R() * 40, y + (R() - .5) * 10); g.stroke(); }
    g.globalCompositeOperation = "source-over";
    { const tY = oy + (4 + 51 * .92) * cell * sc, tw2 = 3.9 * .78 * cell * sc, jw = (kick * 4 * (.3 + hy) + ex * 8) * .92 * cell * sc; g.fillStyle = BONE;
      for (let k = -5; k <= 5; k++) { const x = W / 2 + k * tw2; g.fillRect(x - tw2 * .36, tY, tw2 * .72, 6.5 * .92 * cell * sc * .9); g.fillRect(x * .98 + W / 2 * .02 - tw2 * .33, tY + 7 * .92 * cell * sc + jw, tw2 * .66, 5.5 * .92 * cell * sc * .9); } }
    g.fillStyle = "rgba(0,0,0,.85)"; g.fillRect(0, oy + 24 * cell * sc, W, 12 * cell * sc * (1 - .25 * kick));   // the band runs edge to edge
    g.strokeStyle = A; g.lineWidth = 1; g.beginPath(); g.moveTo(0, oy + 24 * cell * sc); g.lineTo(W, oy + 24 * cell * sc); g.stroke();
    { /* mean eyes in the visor (Clint 12/15): each one is the board's triangle-and-eye sigil, brow edge slanted down to the nose; pupils narrow on the kick, flare on the drop */
      const u = cell * sc, ey = oy + 30 * u, glow = .55 + .45 * kick + ex;
      for (const sd of [-1, 1]) { const cx = W / 2 + sd * 23 * u;
        g.save(); g.translate(cx, ey); g.scale(sd, 1);   // drawn for the right eye, mirrored for the left
        const tri = () => { g.beginPath(); g.moveTo(-15 * u, -2.2 * u); g.lineTo(13 * u, -6.5 * u); g.lineTo(2 * u, 5.8 * u); g.closePath(); };
        g.shadowColor = A; g.shadowBlur = 18 * glow; g.fillStyle = A; tri(); g.fill(); g.shadowBlur = 0;
        g.strokeStyle = BONE; g.lineWidth = 1.2 + ex * 2; tri(); g.stroke();
        g.fillStyle = BLK; g.beginPath(); g.ellipse(-.5 * u, -1.3 * u, 4.6 * u, 3 * u, -.15, 0, 7); g.fill();   // the eye inside the triangle
        g.fillStyle = ex > .2 ? BONE : A; const pw = Math.max(.35, 1.4 - kick * .9 - b * .3) * u; g.beginPath(); g.ellipse(-.5 * u, -1.3 * u, pw, 2.6 * u, 0, 0, 7); g.fill();   // slit pupil
        g.restore(); } }
    grit(120, .12); scratches(.06); }

  /* ---------- 3. WOODCUT MANDALA: thorn rings, tendrils and little skulls round a hex, a triangle and an eye that dilates on the bass ---------- */
  function skullIcon(x, y, s, rot, col) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.fillStyle = col; g.beginPath(); g.arc(0, -2, 9, Math.PI, 0); g.lineTo(9, 3); g.lineTo(5, 6); g.lineTo(5, 11); g.lineTo(-5, 11); g.lineTo(-5, 6); g.lineTo(-9, 3); g.closePath(); g.fill();
    g.fillStyle = BLK; g.beginPath(); g.ellipse(-4, 1, 2.8, 3.2, 0, 0, 7); g.ellipse(4, 1, 2.8, 3.2, 0, 0, 7); g.fill(); g.fillRect(-.8, 5, 1.6, 3); for (let k = -2; k <= 2; k++) g.fillRect(k * 2 - .4, 8, .8, 3); g.restore(); }
  function thorn(r, n, rot, w, len) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); for (let k = 0; k < n; k++) { const a = rot + k / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), t = Math.cos(a + .25), u = Math.sin(a + .25);
    g.beginPath(); g.moveTo(c * r, s * r); g.lineTo(t * (r + len), u * (r + len)); g.lineTo(Math.cos(a + .08) * r, Math.sin(a + .08) * r); g.fill(); } }
  function hmMandala(P, hy, now, b) {
    const inv = L.sect === "peak" && L.beat % 4 === 0 && L.phase < .25, fg = inv ? BLK : BONE, bk = inv ? BONE : BLK, A = acc(), ex = dropEnv(1.5, 3);
    g.fillStyle = bk; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2); g.strokeStyle = fg; g.fillStyle = fg; g.lineCap = "round";
    // tendrils: tapered spiral curls with a thorn, mirrored four ways like a woodcut
    const curl = (x0, y0, a0, size, dir, ph) => { let x = x0, y = y0, a = a0; for (let q = 0; q < 26; q++) { const l = size * Math.exp(-q * .09) * .5, x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
        g.lineWidth = Math.max(1, size * .22 * Math.exp(-q * .08)); g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (q === 6) { g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 + Math.cos(a - dir * 1.6) * size * .5, y2 + Math.sin(a - dir * 1.6) * size * .5); g.lineTo(x2 + Math.cos(a) * 3, y2 + Math.sin(a) * 3); g.fill(); }
        x = x2; y = y2; a += dir * (.1 + q * .012) * (1 + .15 * Math.sin(ph)); } };
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { g.save(); g.scale(sx, sy); const ph = now * 1.2 + b * 2;
      curl(100 + ex * 30, 20, -.3, 22 + b * 4, 1, ph); curl(118 + ex * 30, 70, -1.2, 18, -1, ph + 1); curl(150 + ex * 30, 30, .4, 16, -1, ph + 2); curl(200 + ex * 30, 86, -1.8, 20, 1, ph + 3); curl(214, 8, -.9, 14, 1, ph + 4); g.restore(); }
    g.globalAlpha = 1;
    for (const s of [-1, 1]) for (const t of [-1, 1]) skullIcon(s * (150 + ex * 30), t * 66, 1.5 + b * .2, s * .3 + Math.sin(now + s + t) * .1, fg);
    // thorn rings counter-rotating
    g.save(); g.scale(1 + kickPop() * .05 + ex * .2, 1 + kickPop() * .05 + ex * .2); thorn(92, 18, now * .2, 4, 10); thorn(78, 12, -now * .3, 2.5, 7); g.restore();
    g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 70, 0, 7); g.stroke();
    // nested hexagons, then rays in a triangle, then the eye
    for (let k = 0; k < 3; k++) { const r = 62 - k * 5; g.lineWidth = k ? 1.5 : 3; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6 + now * .05; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); }
    g.save(); g.beginPath(); for (let i = 0; i <= 3; i++) { const a = i / 3 * Math.PI * 2 - Math.PI / 2; i ? g.lineTo(Math.cos(a) * 46, Math.sin(a) * 46 + 4) : g.moveTo(Math.cos(a) * 46, Math.sin(a) * 46 + 4); } g.closePath(); g.lineWidth = 3; g.stroke(); g.clip();
    g.lineWidth = 1.2; for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2 + now * .1; g.beginPath(); g.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); g.lineTo(Math.cos(a) * 60, Math.sin(a) * 60); g.stroke(); } g.restore();
    const ew = 22, eh = 11 + b * 3; g.fillStyle = bk; g.beginPath(); g.moveTo(-ew, 6); g.quadraticCurveTo(0, 6 - eh * 2, ew, 6); g.quadraticCurveTo(0, 6 + eh * 2, -ew, 6); g.fill(); g.lineWidth = 2; g.stroke();
    g.fillStyle = ex > .05 || inv ? A : fg; g.beginPath(); g.arc(0, 6, 8, 0, 7); g.fill(); g.fillStyle = bk; g.beginPath(); g.arc(0, 6, 3 + b * 4 + kickPop() * 2, 0, 7); g.fill();
    g.restore(); if (!inv) grit(160, .06); }
  const kickPop = () => Math.exp(-L.phase * 8);

  /* ---------- 4. THE MAW: a round black disc with a face, two rows of fangs that chomp on the kick, flame petals and crystals turning round it ---------- */
  function petal(c) { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-10, -6, -10, -22, 0, -30); g.bezierCurveTo(-4, -18, 6, -10, 8, -4); g.closePath(); g.fill(); }
  function crystal() { g.beginPath(); g.moveTo(0, -14); g.lineTo(5, 0); g.lineTo(0, 14); g.lineTo(-5, 0); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(-5, 0); g.lineTo(5, 0); g.moveTo(0, -14); g.lineTo(0, 14); g.stroke(); }
  function hmMaw(P, hy, now, b) {
    const A = acc(), kick = kickPop(), ex = dropEnv(1.4, 2.5), bgR = v % 2 === 0;
    if (bgR) { const bg = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 300); bg.addColorStop(0, "#5a1006"); bg.addColorStop(1, "#120302"); g.fillStyle = bg; } else g.fillStyle = BLK; g.fillRect(0, 0, W, H); grit(220, bgR ? .1 : .05);
    const cx = W / 2, cy = H / 2, R = 100 * (1 + ex * .12 + b * .03);
    g.save(); g.translate(cx, cy); g.rotate(Math.sin(now * .4) * .04 + (L.sect === "peak" ? (Math.random() - .5) * kick * .03 : 0));
    g.fillStyle = "#121212"; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.strokeStyle = "rgba(236,228,210,.07)"; g.lineWidth = .8; const SR = rng(v + 9); for (let k = 0; k < 24; k++) { const a = SR() * 7, r = SR() * R; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * r + (SR() - .5) * 60, Math.sin(a) * r + (SR() - .5) * 40); g.stroke(); }
    g.fillStyle = BONE; g.strokeStyle = BONE; g.lineWidth = 1.2;
    for (let k = 0; k < 8; k++) { g.save(); g.rotate(k / 8 * Math.PI * 2 + now * .1 + Math.PI / 8); g.translate(0, -R * .82); g.scale(.8 + b * .2, .8 + b * .2); if (k % 2) petal(); else { g.scale(1.4, 1); g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(0, -8, 12, -2); g.lineWidth = 3; g.stroke(); } g.restore(); }
    for (let k = 0; k < 4; k++) { g.save(); g.rotate(k / 4 * Math.PI * 2 + now * .1); g.translate(0, -R * .88); g.lineWidth = 1; crystal(); g.restore(); }
    g.save(); g.scale(1.45, 1.45);
    // the starburst on the forehead
    g.lineWidth = .8; for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2, l = 10 + (k % 2) * 6 + kick * 6; g.beginPath(); g.moveTo(Math.cos(a) * 4, -48 + Math.sin(a) * 4); g.lineTo(Math.cos(a) * l, -48 + Math.sin(a) * l); g.stroke(); }
    g.beginPath(); g.moveTo(0, -52); g.quadraticCurveTo(4, -44, 0, -26); g.quadraticCurveTo(-4, -44, 0, -52); g.fill();
    // eyes: angry almonds that narrow on the kick
    for (const s of [-1, 1]) { g.save(); g.translate(s * 34, -14); g.scale(s, 1); const op = 1 - kick * .5; g.beginPath(); g.moveTo(-12, 2); g.quadraticCurveTo(0, -10 * op, 12, -6); g.quadraticCurveTo(4, 6 * op, -12, 2); g.fill();
      g.fillStyle = ex > .05 ? A : "#121212"; g.beginPath(); g.arc(2, -1, 3, 0, 7); g.fill(); g.fillStyle = BONE; g.lineWidth = 1; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-14, 8 + k * 3); g.quadraticCurveTo(-4, 6 + k * 3, 8, 10 + k * 2); g.stroke(); } g.restore(); }
    // fangs: jaw opens on the bass and the build, snaps shut on the kick
    const open = Math.max(8, 20 + b * 12 + ex * 14 + hy * 6 - kick * 12 * hy);
    if (open > 4) { g.save(); g.fillStyle = ex > .05 ? "#5a0c06" : "#240402"; g.globalAlpha = Math.min(1, (open - 4) / 8); g.beginPath(); g.ellipse(0, 18, 36, Math.max(0, open) * .45, 0, 0, 7); g.fill(); g.globalAlpha = 1; g.restore(); }
    g.fillStyle = BONE; for (const row of [-1, 1]) { const y0 = 18 + row * Math.max(0, open) * .5; for (let k = -10; k <= 10; k++) { const x = k * 3.9, l = (13 - Math.abs(k) * .45) * (row < 0 ? 1 : .85), cur = k * .04;
      g.beginPath(); g.moveTo(x - 1.6, y0); g.quadraticCurveTo(x + cur * 20, y0 - row * l * .6, x + cur * 10, y0 - row * l); g.quadraticCurveTo(x + 1.6 + cur * 10, y0 - row * l * .5, x + 1.6, y0); g.fill(); } }
    g.restore(); g.restore(); }

  /* ---------- 5. SPLATTER: acid yellow paper, black ink thrown on every kick, a full-frame burst on the drop ---------- */
  const sp = cnv(W, H), spg = sp.getContext("2d"), tint = cnv(W, H), tg = tint.getContext("2d"); let spBeat = -1, spDrop = 999;
  function blob(c, x, y, r, R) { c.beginPath(); const n = 14; for (let k = 0; k <= n; k++) { const t = k / n * Math.PI * 2, q = r * (.7 + R() * .5); k ? c.lineTo(x + Math.cos(t) * q, y + Math.sin(t) * q) : c.moveTo(x + Math.cos(t) * q, y + Math.sin(t) * q); } c.fill(); }
  function splat(c, x, y, s, R, a) {   // a thrown ink hit: ragged core, a fan of streaks in the throw direction, spray, and a dry-brush drag
    c.fillStyle = "#000"; c.strokeStyle = "#000"; blob(c, x, y, s * .55, R); for (let k = 0; k < 5; k++) blob(c, x + (R() - .5) * s * .7, y + (R() - .5) * s * .5, s * (.2 + R() * .25), R);
    for (let k = 0; k < 6; k++) { const t = a + (R() - .5) * 1.1, d = s * (.7 + R() * 2), w = s * (.05 + R() * .1), nx = -Math.sin(t) * w, ny = Math.cos(t) * w, ex2 = x + Math.cos(t) * d, ey = y + Math.sin(t) * d;
      c.beginPath(); c.moveTo(x + nx, y + ny); c.quadraticCurveTo((x + ex2) / 2 + nx * .3, (y + ey) / 2 + ny * .3, ex2, ey); c.quadraticCurveTo((x + ex2) / 2 - nx * .3, (y + ey) / 2 - ny * .3, x - nx, y - ny); c.fill(); if (R() < .6) blob(c, ex2 + Math.cos(t) * w * 2, ey + Math.sin(t) * w * 2, w * .6, R); }
    for (let k = 0; k < 60; k++) { const t = a + (R() - .5) * 2.4, d = s * (.6 + R() * 3.2); c.beginPath(); c.arc(x + Math.cos(t) * d, y + Math.sin(t) * d, R() * 1.6 + .2, 0, 7); c.fill(); }
    c.globalAlpha = .5; c.lineWidth = .6; for (let k = 0; k < 16; k++) { const o = (R() - .5) * s * .8; c.beginPath(); c.moveTo(x - Math.sin(a) * o, y + Math.cos(a) * o); c.lineTo(x - Math.sin(a) * o - Math.cos(a) * s * (1 + R() * 1.5), y + Math.cos(a) * o - Math.sin(a) * s * (1 + R() * 1.5)); c.stroke(); } c.globalAlpha = 1; }
  function hmSplat(P, hy, now, b) {
    const neg = v % 3 === 2, A = v % 4 === 1 ? RED : YEL, bt = Math.floor(L.beat);
    if (L.drop < spDrop - .5) { spg.clearRect(0, 0, W, H); const R = rng(bt * 3 + 1); for (let k = 0; k < 9; k++) splat(spg, W / 2 + (R() - .5) * 300, H / 2 + (R() - .5) * 120, 26 + R() * 30, R, R() * 7); }
    spDrop = L.drop;
    if (bt !== spBeat) { spBeat = bt; const R = rng(bt * 7 + v); const n = L.sect === "peak" ? 2 : L.sect === "build" ? 1 : (bt % 2 ? 0 : 1);
      for (let k = 0; k < n; k++) splat(spg, R() * W, R() * H, 8 + R() * 22 * (.4 + hy), R, R() * 7);
      spg.globalCompositeOperation = "destination-out"; spg.fillStyle = `rgba(0,0,0,${L.sect === "breakdown" ? .2 : .045})`; spg.fillRect(0, 0, W, H); spg.globalCompositeOperation = "source-over"; }
    tg.globalCompositeOperation = "copy"; tg.drawImage(sp, 0, 0); tg.globalCompositeOperation = "source-in"; tg.fillStyle = neg ? A : "#0a0a0a"; tg.fillRect(0, 0, W, H);
    g.fillStyle = neg ? BLK : A; g.fillRect(0, 0, W, H); const sh = kickPop() * 3 * hy; g.drawImage(tint, (Math.random() - .5) * sh, (Math.random() - .5) * sh, W, H);
    // print grain in the paper
    const R = rng(Math.floor(now * 12)); g.fillStyle = neg ? "rgba(255,210,30,.08)" : "rgba(0,0,0,.18)"; for (let k = 0; k < 260; k++) g.fillRect(R() * W, R() * H, 1, 1); }

  /* ---------- 6. THE DOORS: embossed black double doors, our own one-eyed octopus split down the middle; they part on the drop and a red heart is behind them ---------- */
  function heartPath(x, y, s) { g.beginPath(); g.moveTo(x, y + s * .9); g.bezierCurveTo(x - s * 1.4, y - s * .1, x - s * .7, y - s * 1.1, x, y - s * .45); g.bezierCurveTo(x + s * .7, y - s * 1.1, x + s * 1.4, y - s * .1, x, y + s * .9); g.closePath(); }
  function emb(path, w) { g.lineWidth = w + 1; g.strokeStyle = "#000"; g.save(); g.translate(.8, .8); path(); g.stroke(); g.restore(); g.lineWidth = w; g.strokeStyle = "#9a9a9a"; path(); g.stroke(); g.lineWidth = Math.max(.5, w * .4); g.strokeStyle = "#d8d8d8"; g.save(); g.translate(-.4, -.4); path(); g.stroke(); g.restore(); }
  function octo(cx, cy, s, now, b) {   // round head, one eye low on the face, eight tentacles curling out and up
    for (let k = 0; k < 8; k++) { const sd = k < 4 ? -1 : 1, j = k % 4; let a = Math.PI / 2 - sd * (.4 + j * .42), x = cx + sd * (6 + j * 3) * s / 20, y = cy + 12 * s / 20; g.lineCap = "round";
      for (let q = 0; q < 12; q++) { a += sd * (.05 + .09 * Math.sin(now * 1.6 + k + q * .4) * (1 + b)) - sd * (q > 7 ? .18 : 0); const l = 4.2 * s / 20, x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
        g.lineWidth = (9 - q * .65) * s / 20; g.strokeStyle = "#7a7a7a"; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); g.lineWidth *= .6; g.strokeStyle = "#cfcfcf"; g.stroke(); x = x2; y = y2; } }
    const hg = g.createRadialGradient(cx - s * .3, cy - s * .9, 2, cx, cy - s * .4, s * 1.1); hg.addColorStop(0, "#f0f0f0"); hg.addColorStop(1, "#7a7a7a"); g.fillStyle = hg;
    g.beginPath(); g.ellipse(cx, cy - s * .55, s * .62, s * .78, 0, 0, 7); g.fill();
    g.fillStyle = "#1a1a1a"; g.beginPath(); g.ellipse(cx, cy + s * .02, s * .2, s * .14, 0, 0, 7); g.fill(); g.strokeStyle = "#e0e0e0"; g.lineWidth = s * .04; g.stroke(); g.fillStyle = "#e0e0e0"; g.beginPath(); g.arc(cx, cy + s * .02, s * .07, 0, 7); g.fill(); }
  function hmDoors(P, hy, now, b) {
    const ex = L.drop < 900 ? L.drop : 99, open = (ex < 1.2 ? 1 - (1 - ex / 1.2) ** 3 : ex < 7 ? 1 : ex < 9 ? 1 - (ex - 7) / 2 : 0) * .85 + (L.sect === "peak" ? .1 : 0) + kickPop() * .02 * hy + b * .02;
    const gap = Math.min(1, open) * W * .36, A = acc(), kp = kickPop();
    // behind the doors: the glass-box heart itself (the Cycles film, playing live), pushed in a little on every kick
    g.fillStyle = "#050101"; g.fillRect(0, 0, W, H);
    if (gap > 1) { if (HV && HV.paused) HV.play().catch(() => {});
      if (HV && HV.readyState >= 2) { const z = 1.04 + kp * .05 * (.5 + hy); g.drawImage(HV, W / 2 - W * z / 2, H / 2 - H * z / 2, W * z, H * z); }
      // aggressive light: jagged bolts that crack out of the seam on the kick, re-drawn every beat
      const R = rng((L.beat | 0) * 13 + 7), n = 7 + (hy * 6 | 0); g.save(); g.globalCompositeOperation = "lighter"; g.lineJoin = "miter";
      for (let k = 0; k < n; k++) { const sd = k % 2 ? 1 : -1, y0 = H * (.12 + R() * .76); let x = W / 2 + sd * (gap - 2), y = y0; const len = (40 + R() * 90) * (.35 + kp * .9 + b * .4);
        g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 6; q++) { x += sd * len / 6; y += (R() - .5) * 22; g.lineTo(x, y); }
        g.strokeStyle = `rgba(255,40,20,${.35 + kp * .5})`; g.lineWidth = 3.2; g.stroke(); g.strokeStyle = `rgba(255,230,210,${.25 + kp * .65})`; g.lineWidth = 1; g.stroke(); }
      g.restore(); }
    else if (HV && !HV.paused) HV.pause();
    for (const sd of [-1, 1]) { g.save(); const x0 = sd < 0 ? -gap : W / 2 + gap; g.beginPath(); g.rect(x0, 0, W / 2, H); g.clip(); g.translate(sd < 0 ? -gap : gap, 0);
      // machined steel: dark base, vertical brushing, a soft top light
      const base = g.createLinearGradient(0, 0, 0, H); base.addColorStop(0, "#26272b"); base.addColorStop(.45, "#121316"); base.addColorStop(1, "#08080a"); g.fillStyle = base; g.fillRect(0, 0, W, H);
      const Rb = rng(9 + (sd > 0 ? 1 : 0)); g.globalAlpha = .06; for (let k = 0; k < 140; k++) { g.fillStyle = Rb() < .5 ? "#fff" : "#000"; g.fillRect(Rb() * W, 0, .6, H); } g.globalAlpha = 1;
      const cx = W / 2, cy = H / 2;
      // panel frames: a deep outer bevel and an inner raised plate per leaf
      for (const [x, w] of [[4, W / 2 - 8], [W / 2 + 4, W / 2 - 8]]) { g.lineWidth = 2; g.strokeStyle = "#000"; g.strokeRect(x + 1, 5, w, H - 10); g.strokeStyle = "#5c5e64"; g.strokeRect(x, 4, w, H - 10);
        g.lineWidth = 1; g.strokeStyle = "#2c2d31"; g.strokeRect(x + 9, 13, w - 18, H - 26); g.strokeStyle = "#7a7c83"; g.beginPath(); g.moveTo(x + 9, H - 13); g.lineTo(x + 9, 13); g.lineTo(x + w - 9, 13); g.stroke();
        g.fillStyle = "#3a3b40"; for (let k = 0; k < 14; k++) for (const yy of [8.5, H - 8.5]) { const rx = x + 8 + k * (w - 16) / 13; g.beginPath(); g.arc(rx, yy, 1.5, 0, 7); g.fill(); g.fillStyle = "#9a9ca3"; g.beginPath(); g.arc(rx - .4, yy - .4, .6, 0, 7); g.fill(); g.fillStyle = "#3a3b40"; } }
      // the seal: concentric machined rings with a tick scale, a red status ring that pulses with the kick
      for (const [r, w, c] of [[100, 3, "#6d6f76"], [94, 1, "#1c1d20"], [88, 1.4, "#8b8d94"], [72, 1, "#55575e"]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
      g.strokeStyle = `rgba(232,28,28,${.35 + kp * .6 * (.4 + hy)})`; g.lineWidth = 1.6; g.beginPath(); g.arc(cx, cy, 80, 0, 7); g.stroke();
      g.strokeStyle = "#6d6f76"; g.lineWidth = .8; for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2, l = k % 6 ? 4 : 9; g.beginPath(); g.moveTo(cx + Math.cos(a) * 102, cy + Math.sin(a) * 102); g.lineTo(cx + Math.cos(a) * (102 + l), cy + Math.sin(a) * (102 + l)); g.stroke(); }
      // locking dogs: four bolted clamps on the seal
      for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4; g.save(); g.translate(cx + Math.cos(a) * 112, cy + Math.sin(a) * 112); g.rotate(a);
        g.fillStyle = "#2a2b2f"; g.fillRect(-10, -6, 20, 12); g.strokeStyle = "#8b8d94"; g.lineWidth = .8; g.strokeRect(-10, -6, 20, 12); g.fillStyle = "#9a9ca3"; g.beginPath(); g.arc(-5, 0, 2, 0, 7); g.arc(5, 0, 2, 0, 7); g.fill(); g.restore(); }
      octo(cx, cy + 6, 40, now, b);
      // seam edge strips (steel lip on each leaf)
      g.fillStyle = "#5c5e64"; g.fillRect(W / 2 - 2.5, 0, 1.2, H); g.fillStyle = "#000"; g.fillRect(W / 2 - 1.3, 0, 2.6, H); g.fillStyle = "#8b8d94"; g.fillRect(W / 2 + 1.3, 0, 1.2, H);
      g.restore(); }
    g.fillStyle = A; g.globalAlpha = .06 + .14 * kp * hy; g.fillRect(W / 2 - gap - 2, 0, gap * 2 + 4, H); g.globalAlpha = 1; }

  /* ---------- 7. WHITE LABEL: a test pressing spinning under the needle; backspins into the drop, crawls in the breaks ---------- */
  let spin = 0, lastNow = 0;
  function hmVinyl(P, hy, now, b) {
    const dt = Math.min(.1, Math.max(0, now - lastNow)); lastNow = now; const ex = L.drop < 900 ? L.drop : 99;
    const rate = ex < .5 ? -14 : L.sect === "breakdown" ? 1.2 : L.sect === "intro" ? 2.4 : 3.5 + hy; spin += rate * dt;
    g.fillStyle = BLK; g.fillRect(0, 0, W, H); const cx = 170, cy = 118, R = 196;
    g.fillStyle = "#070707"; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    g.strokeStyle = "rgba(236,228,210,.18)"; g.lineWidth = .7; for (let r = 70; r < R; r += 4.5 + (r % 9 < 2 ? 3 : 0)) { g.beginPath(); g.arc(cx, cy, r, spin + r * .03, spin + r * .03 + 4.6); g.stroke(); }
    const sh = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); sh.addColorStop(.4, "rgba(255,255,255,0)"); sh.addColorStop(.5, `rgba(255,255,255,${.06 + b * .06})`); sh.addColorStop(.6, "rgba(255,255,255,0)"); g.fillStyle = sh; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    g.save(); g.translate(cx, cy); g.rotate(spin); g.fillStyle = "#d8d4cc"; g.beginPath(); g.arc(0, 0, 66, 0, 7); g.fill();
    g.strokeStyle = "#555"; g.lineWidth = .8; g.beginPath(); g.arc(0, 0, 28, Math.PI * .7, Math.PI * 1.9); g.stroke();
    g.fillStyle = "#151515"; g.font = "bold 15px 'Marker Felt','Comic Sans MS',cursive"; g.textAlign = "center"; g.fillText("HEART MACHINE", 0, -40); g.font = "bold 12px 'Marker Felt','Comic Sans MS',cursive"; g.fillText("TEST PRESS — PLAY IT LOUD", 0, -26);
    g.font = "10px Georgia,serif"; g.fillText("Side A", -40, 4); g.textAlign = "left";
    const R2 = rng(11); g.strokeStyle = "#151515"; g.lineWidth = 1.4; g.beginPath(); for (let k = 0; k < 40; k++) g.lineTo(-24 + R2() * 48, 36 + R2() * 14); g.stroke();
    g.save(); g.translate(30, 10); g.rotate(-.12); g.fillStyle = "#111"; g.fillRect(-2, -14, 64, 30); g.strokeStyle = "#d8d4cc"; g.lineWidth = 1; g.strokeRect(1, -11, 58, 24); g.fillStyle = "#d8d4cc"; g.font = "bold 9px Arial,sans-serif"; g.fillText("NOT FOR THE", 5, -1); g.fillText("FAINT HEARTED", 3, 9); g.restore();
    g.fillStyle = "#000"; g.beginPath(); g.arc(0, 0, 4.5, 0, 7); g.fill(); g.restore();
    // tone arm
    const ax = 420, ay = 30, ta = 2.05 + Math.sin(now * .5) * .01 + kickPop() * .004; g.strokeStyle = "#b8b8b8"; g.lineWidth = 4; g.beginPath(); g.moveTo(ax, ay); g.lineTo(ax + Math.cos(ta) * 150, ay + Math.sin(ta) * 150); g.stroke();
    g.fillStyle = "#333"; g.beginPath(); g.arc(ax, ay, 16, 0, 7); g.fill(); g.strokeStyle = "#888"; g.lineWidth = 1.5; g.stroke(); g.fillStyle = acc(); g.fillRect(ax + Math.cos(ta) * 150 - 6, ay + Math.sin(ta) * 150 - 4, 14, 9);
    scratches(.1); grit(140, .08); }


  /* ---------- 8. ENGRAVED PRINT: an exploded horn speaker engraved on acid-yellow stock; the parts spread along the axis with the bass ---------- */
  function hatch(path, ang, gap, w, col) { g.save(); path(); g.clip(); g.strokeStyle = col || BLK; g.lineWidth = w || .7; const c = Math.cos(ang), s = Math.sin(ang);
    g.beginPath(); for (let k = -W; k < W * 1.5; k += gap) { g.moveTo(k * c - (-H) * s, k * s + (-H) * c); g.lineTo(k * c - (H * 2) * s, k * s + (H * 2) * c); } g.stroke(); g.restore(); }
  function hmEngrave(P, hy, now, b) {
    const PAP = v % 2 ? "#f3c614" : "#ffd21e"; g.fillStyle = PAP; g.fillRect(0, 0, W, H);
    const dE = dropEnv(1.5, 3), ex = .12 + b * .55 + kickPop() * .12 * hy + dE * .9, ph = L.phase;
    const ox = 40 + Math.sin(now * .09) * 8, oy = 140 + Math.sin(now * .13) * 5, ang = -.2, ca = Math.cos(ang), sa = Math.sin(ang);
    const at = d => [ox + d * ca, oy + d * sa];
    g.save(); g.setLineDash([6, 4, 1, 4]); g.strokeStyle = "rgba(11,10,9,.55)"; g.lineWidth = .7; g.beginPath(); g.moveTo(...at(-30)); g.lineTo(...at(560)); g.stroke(); g.restore();   // the construction axis
    const parts = [], step = 38 + 30 * Math.min(1.3, ex);
    const put = (i, fn) => { const [x, y] = at(20 + i * step); g.save(); g.translate(x, y); g.rotate(ang); fn(); g.restore(); parts.push([x, y]); };
    // 1 cabinet back: an open box in profile with hatched walls
    put(0, () => { const r = () => { g.beginPath(); g.rect(-30, -58, 22, 116); }; hatch(r, .8, 3, .6); g.strokeStyle = BLK; g.lineWidth = 1.6; r(); g.stroke(); g.lineWidth = .8; g.strokeRect(-26, -54, 14, 108); });
    // 2 magnet: stacked rings, crosshatched
    put(1, () => { for (let k = 0; k < 3; k++) { const r = () => { g.beginPath(); g.rect(-9 + k * 7, -30 + k * 2, 6, 60 - k * 4); }; hatch(r, k % 2 ? .6 : -.6, 2.2, .6); g.strokeStyle = BLK; g.lineWidth = 1.2; r(); g.stroke(); } });
    // 3 cone: the 15in driver in profile, an ellipse face with surround rings
    put(2, () => { g.strokeStyle = BLK; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-14, -10); g.lineTo(10, -46); g.moveTo(-14, 10); g.lineTo(10, 46); g.stroke();
      const e = () => { g.beginPath(); g.ellipse(10, 0, 9, 46, 0, 0, 7); }; hatch(e, 1.2, 2.6, .5); g.lineWidth = 1.6; e(); g.stroke(); g.lineWidth = .7; for (let r = 1; r < 4; r++) { g.beginPath(); g.ellipse(10, 0, 9 - r * 2, 46 - r * 11, 0, 0, 7); g.stroke(); }
      g.fillStyle = BLK; g.beginPath(); g.ellipse(-12, 0, 4, 10, 0, 0, 7); g.fill(); });
    // 4 compression driver: a can with fins, the one part that takes the accent on the drop
    put(3, () => { const r = () => { g.beginPath(); g.rect(-12, -18, 24, 36); }; if (dE > .05 || hy > .7) { g.fillStyle = v % 3 === 1 ? RUST : RED; g.globalAlpha = Math.max(dE, (hy - .7) * 2 * kickPop()); r(); g.fill(); g.globalAlpha = 1; }
      hatch(r, 0, 2.4, .6); g.strokeStyle = BLK; g.lineWidth = 1.5; r(); g.stroke(); for (let k = -15; k <= 15; k += 5) { g.beginPath(); g.moveTo(-16, k); g.lineTo(-12, k); g.stroke(); } g.strokeRect(12, -6, 8, 12); });
    // 5 horn: a flaring waveguide drawn with engraved contour lines
    put(4, () => { g.strokeStyle = BLK; g.lineWidth = 1.5; const fl = x => 6 + Math.pow(x / 70, 2.2) * 44; g.beginPath(); for (let x = 0; x <= 70; x += 2) g.lineTo(x, -fl(x)); for (let x = 70; x >= 0; x -= 2) g.lineTo(x, fl(x)); g.closePath(); g.stroke();
      g.lineWidth = .6; for (let x = 4; x < 70; x += 4) { g.beginPath(); g.moveTo(x, -fl(x)); g.quadraticCurveTo(x + 3, 0, x, fl(x)); g.stroke(); } });
    // 6 grille: perforated plate seen edge-on plus a face-on inset
    put(5.4, () => { g.strokeStyle = BLK; g.lineWidth = 1.4; g.strokeRect(-3, -60, 6, 120); g.fillStyle = BLK; for (let y = -54; y < 56; y += 7) for (let x = 10; x < 46; x += 7) { g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); } g.strokeRect(6, -58, 44, 116); });
    // callouts: numbered circles on leader lines, numbers only
    g.font = "bold 10px Georgia,serif"; g.textAlign = "center"; g.textBaseline = "middle";
    parts.forEach(([x, y], i) => { const up = i % 2 === 0, lx = x + 14, ly = up ? Math.max(22, y - 76) : Math.min(H - 22, y + 76); g.strokeStyle = BLK; g.lineWidth = .6; g.beginPath(); g.moveTo(x, y + (up ? -30 : 30)); g.lineTo(lx, ly + (up ? 8 : -8)); g.stroke();
      g.beginPath(); g.arc(lx, ly, 8, 0, 7); g.fillStyle = PAP; g.fill(); g.stroke(); g.fillStyle = BLK; g.fillText(String(i + 1), lx, ly + .5); });
    g.textAlign = "left"; g.textBaseline = "alphabetic";
    // plate border, registration ticks, and a dimension line that stretches with the explode
    g.strokeStyle = BLK; g.lineWidth = 2; g.strokeRect(6, 6, W - 12, H - 12); g.lineWidth = .6; g.strokeRect(10, 10, W - 20, H - 20);
    const [x0, y0] = at(-10), [x1, y1] = at(20 + 5.4 * step + 50); g.beginPath(); g.moveTo(x0, y0 + 30); g.lineTo(x1, y1 + 30); g.stroke();
    for (const [x, y] of [[x0, y0], [x1, y1]]) { g.beginPath(); g.moveTo(x, y + 24); g.lineTo(x, y + 36); g.stroke(); }
    // ink sits a little heavy on the downbeat, like a press
    g.fillStyle = `rgba(11,10,9,${.03 + .05 * Math.exp(-ph * 7) * hy})`; g.fillRect(0, 0, W, H); grit(120, .12); }

  return { W, H, scenes: { hmLaser, hmSkull, hmMandala, hmMaw, hmSplat, hmDoors, hmVinyl, hmEngrave },
    hot: ["hmLaser", "hmSkull", "hmMaw", "hmSplat", "hmDoors", "hmMandala", "hmEngrave"],
    bind(ctx, variant, S) { g = ctx; v = variant; L.beat = S.beat; L.phase = S.phase ?? 0; L.bass = S.bass; L.drop = S.drop; L.hype = S.hype; L.sect = S.sect || ""; } };
}
