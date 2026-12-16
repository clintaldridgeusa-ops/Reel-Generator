// Convex clip set — ported verbatim from the NOTHING REALLY MATTRESS game (Brack Box HD wall, v44-v45, game lines 1165-1248).
// Black, chrome, orange and violet: exploded diagrams of impossible optics, a checker sphere in a checker tunnel, ferrofluid spikes
// (spikes = spectrum), cymatics on a water dish, an iridescent glass torus, a lens ray trace (focal length = bass), a porous gyroid shell.
// The wrapper supplies the game globals (hx = the 2D context, HW/HH, hdVar = clip variant, lvl = beats/bass/spectrum; no live waveform tap).
export function ConvexClips() {
  const HW = 480, HH = 216; let hx = null, hdVar = 1; const lvl = { beats: 0, spec: new Float32Array(18), bass: 0 };
  const curSlot = () => null, anL = null, td = null;
  /* ---------- original game source (NRM lines 1165-1248) ---------- */
/* ===== CONVEX (tape 3): lenses, ferrofluid, op-art checker, cymatics, iridescent glass, exploded diagrams. Black, chrome, orange and violet. Made up for this game. ===== */
const MB = document.createElement("canvas"); MB.width = 240; MB.height = 108; const mbx = MB.getContext("2d"), mbd = mbx.createImageData(240, 108);
const OR = "#ff8a2a", VI = "#9a4dff", CH = "#f4f1e6";
function hudText(m, x, y, sz, c) { hx.font = (sz || 12) + "px VT323, monospace"; hx.fillStyle = c || "#cfcfe0"; hx.fillText(m, x, y); }
function cxGrid(c) { hx.strokeStyle = c || "rgba(255,255,255,.05)"; hx.lineWidth = 1; for (let x = 0; x < HW; x += 24) { hx.beginPath(); hx.moveTo(x + .5, 0); hx.lineTo(x + .5, HH); hx.stroke(); } for (let y = 0; y < HH; y += 24) { hx.beginPath(); hx.moveTo(0, y + .5); hx.lineTo(HW, y + .5); hx.stroke(); } }
function checker(P, hy, now, b) {   /* a checker sphere turning inside a checker tunnel */
  const d = mbd.data, R = 34 + b * 6 + P * 3, rot = now * .8, sp = now * (.6 + hy * 1.4), inv = hdVar % 2;
  for (let y = 0; y < 108; y++) for (let x = 0; x < 240; x++) { const X = x - 120, Y = y - 54, a = Math.atan2(Y, X), r0 = Math.hypot(X, Y), r = r0 * (1 + Math.sin(a * 3 + now * 2) * b * .08); let c, sh;
    if (r < R) { const z = Math.sqrt(R * R - r * r), lon = Math.atan2(X, z) + rot, lat = Math.asin(Math.max(-1, Math.min(1, Y / R))); c = (Math.floor(lon * 8 / Math.PI) + Math.floor(lat * 8 / Math.PI) + 1000) & 1; sh = .35 + .65 * (z / R); }
    else { const dd = 60 / r + sp; c = (Math.floor(a * 12 / Math.PI) + Math.floor(dd * 4) + 1000) & 1; sh = Math.min(1, (r - R) / 26) * (.4 + .6 * hy); }
    const v = (c ^ inv) ? 235 * sh : 12, i = (y * 240 + x) * 4; d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 255; }
  mbx.putImageData(mbd, 0, 0); hx.imageSmoothingEnabled = true; hx.drawImage(MB, 0, 0, HW, HH);
  hx.globalCompositeOperation = "lighter"; const ir = hx.createRadialGradient(HW / 2 - R, HH / 2 - R, 2, HW / 2, HH / 2, R * 2.4); ir.addColorStop(0, `rgba(255,138,42,${.25 * P})`); ir.addColorStop(.5, `rgba(154,77,255,${.2 * hy})`); ir.addColorStop(1, "rgba(0,0,0,0)"); hx.fillStyle = ir; hx.fillRect(0, 0, HW, HH); hx.globalCompositeOperation = "source-over";
}
function cymatic(P, hy, now, b) {   /* standing waves on a dish of water: the mode changes with the music */
  const d = mbd.data, n = 3 + (lvl.beats >> 3) % 5, m = 5 + (hdVar % 4), k1 = .35 + b * .25, k2 = .21 + (lvl.spec[9] || 0) * .2, Rm = 52;
  for (let y = 0; y < 108; y++) for (let x = 0; x < 240; x++) { const X = (x - 120) * .5, Y = y - 54, r = Math.hypot(X, Y), th = Math.atan2(Y, X), i = (y * 240 + x) * 4;
    if (r > Rm) { d[i] = d[i + 1] = d[i + 2] = 4; d[i + 3] = 255; continue; }
    const z = Math.cos(n * th + now * .4) * Math.sin(r * k1 - now * 3) + Math.cos(m * th - now * .3) * Math.sin(r * k2 + now * 2) * .7, v = Math.max(0, 1 - Math.abs(z) * (3.5 - P * 1.5)) * (.35 + .65 * hy) * (1 - (r / Rm) ** 6);
    const g2 = 10 + 235 * v; d[i] = g2; d[i + 1] = g2; d[i + 2] = g2 + 8 * v; d[i + 3] = 255; }
  mbx.putImageData(mbd, 0, 0); hx.imageSmoothingEnabled = true; hx.drawImage(MB, 0, 0, HW, HH);
  hx.strokeStyle = `rgba(244,241,230,${.3 + P * .5})`; hx.lineWidth = 2; hx.beginPath(); hx.ellipse(HW / 2, HH / 2, Rm * 4, Rm * 2, 0, 0, 7); hx.stroke();
}
function ferro(P, hy, now, b) {   /* a ferrofluid crown: the spikes stand up with the music */
  hx.fillStyle = "#050505"; hx.fillRect(0, 0, HW, HH);
  for (let k = 0; k < 4; k++) { const gx = HW / 2 + Math.cos(k * 1.6 + now * .2) * 150, gy = HH / 2 + Math.sin(k * 2.1) * 60, gg = hx.createRadialGradient(gx, gy, 5, gx, gy, 110); gg.addColorStop(0, `rgba(235,235,240,${.35 + hy * .25})`); gg.addColorStop(1, "rgba(0,0,0,0)"); hx.fillStyle = gg; hx.fillRect(0, 0, HW, HH); }
  const cx = HW / 2, cy = HH / 2 + 30, R = 62, N = 20, rot = now * .15;
  const spike = (a, R2, h, w) => { const bx = cx + Math.cos(a) * R2, by = cy + Math.sin(a) * R2 * .45, tx = cx + Math.cos(a) * (R2 + h * .7), ty = by - h, nx = -Math.sin(a) * w, ny = Math.cos(a) * w * .45;
    const gr = hx.createLinearGradient(bx - nx, by - ny, bx + nx, by + ny); gr.addColorStop(0, "#000"); gr.addColorStop(.45, "#2a2a30"); gr.addColorStop(.55, "#e8e8f0"); gr.addColorStop(.7, "#0a0a0c"); gr.addColorStop(1, "#000");
    hx.fillStyle = gr; hx.beginPath(); hx.moveTo(bx - nx, by - ny); hx.quadraticCurveTo(bx - nx * .3, by - h * .5, tx, ty); hx.quadraticCurveTo(bx + nx * .3, by - h * .5, bx + nx, by + ny); hx.closePath(); hx.fill(); };
  const S = []; for (let i = 0; i < N; i++) { const a = i / N * 6.283 + rot; S.push([Math.sin(a), a, R, 24 + (lvl.spec[i % 18] || 0) * 70 + P * 12 + b * 10, 20]); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 - rot * 1.3; S.push([Math.sin(a) - .01, a, R * .55, 14 + (lvl.spec[(i + 4) % 18] || 0) * 40 + P * 8, 14]); }
  S.sort((p, q) => p[0] - q[0]); const back = S.filter(p => p[0] < 0), front = S.filter(p => p[0] >= 0);
  hx.fillStyle = "#0b0b0e"; hx.beginPath(); hx.ellipse(cx, cy, R + 14, (R + 14) * .45, 0, 0, 7); hx.fill();
  for (const p of back) spike(p[1], p[2], p[3], p[4]);
  const hg = hx.createRadialGradient(cx, cy - 4, 4, cx, cy, 30); hg.addColorStop(0, "#000"); hg.addColorStop(.75, "#000"); hg.addColorStop(.9, "#d8d8e0"); hg.addColorStop(1, "#111"); hx.fillStyle = hg; hx.beginPath(); hx.ellipse(cx, cy, 30, 14, 0, 0, 7); hx.fill();
  for (const p of front) spike(p[1], p[2], p[3], p[4]);
}
function torus(P, hy, now, b) {   /* an iridescent glass flower, breathing */
  hx.fillStyle = "#030305"; hx.fillRect(0, 0, HW, HH); const n = 6 + hdVar % 4, cx = HW / 2, cy = HH / 2, rot = now * .25;
  hx.globalCompositeOperation = "lighter"; hx.lineWidth = 2.4;
  for (let k = 0; k < 16; k++) { const sc = .25 + k / 16 * .8 + b * .06, hue = (k * 22 + now * 40) % 360; hx.strokeStyle = `hsla(${hue},90%,${55 + (k % 3) * 10}%,${.18 + .3 * (k / 16) * (.5 + hy * .5)})`; hx.beginPath();
    for (let a = 0; a <= 6.3; a += .05) { const rr = 130 * sc * (1 + .2 * Math.cos(n * a + rot + k * .12) * (1 + P * .4)); hx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .55); } hx.stroke(); }
  hx.globalCompositeOperation = "source-over"; hx.fillStyle = "#000"; hx.beginPath(); hx.ellipse(cx, cy, 14 + P * 6, 8 + P * 3, 0, 0, 7); hx.fill();
  hx.strokeStyle = `rgba(255,255,255,${.5 + P * .4})`; hx.lineWidth = 2; for (let k = 0; k < n; k++) { const a = k / n * 6.283 + rot; hx.beginPath(); hx.arc(cx + Math.cos(a) * 70, cy + Math.sin(a) * 38, 22, a + 3.4, a + 4.2); hx.stroke(); }
}
function raytrace(P, hy, now, b) {   /* a convex lens bending light to a point; the focal length rides the bass */
  hx.fillStyle = "#040406"; hx.fillRect(0, 0, HW, HH); cxGrid(); const cx = 190, cy = 92, f = 150 - b * 90 - P * 20, fx2 = cx + f;
  for (let k = 0; k < 11; k++) { const y = cy - 60 + k * 12, gr = hx.createLinearGradient(0, 0, HW, 0); gr.addColorStop(0, OR); gr.addColorStop(1, VI); hx.strokeStyle = gr; hx.lineWidth = 1.6; hx.globalAlpha = .5 + .5 * hy;
    hx.setLineDash([10, 6]); hx.lineDashOffset = -now * 60; hx.beginPath(); hx.moveTo(0, y); hx.lineTo(cx, y); hx.lineTo(fx2, cy); hx.lineTo(fx2 + (fx2 - cx), cy + (cy - y)); hx.stroke(); }
  hx.setLineDash([]); hx.globalAlpha = 1; const lg = hx.createLinearGradient(cx - 12, 0, cx + 12, 0); lg.addColorStop(0, "rgba(180,200,255,.15)"); lg.addColorStop(.5, "rgba(255,255,255,.55)"); lg.addColorStop(1, "rgba(180,200,255,.15)");
  hx.fillStyle = lg; hx.beginPath(); hx.ellipse(cx, cy, 12, 72, 0, 0, 7); hx.fill(); hx.strokeStyle = CH; hx.lineWidth = 1.5; hx.stroke();
  const fg = hx.createRadialGradient(fx2, cy, 0, fx2, cy, 20 + P * 20); fg.addColorStop(0, "rgba(255,240,220,1)"); fg.addColorStop(.3, "rgba(255,138,42,.8)"); fg.addColorStop(1, "rgba(154,77,255,0)"); hx.fillStyle = fg; hx.fillRect(fx2 - 50, cy - 50, 100, 100);
  hudText("CONVEX ///", 12, 22, 22, CH); hudText("1/f = 1/do + 1/di", 12, 40, 13); hudText("f = " + (f / 10).toFixed(1) + " mm", 12, 54, 13, OR); hudText("FOCUS " + (P > .6 ? "LOCKED" : "SEEKING"), 12, 68, 13, P > .6 ? OR : "#8a8aa0");
  const L = curSlot(); hx.strokeStyle = VI; hx.lineWidth = 1.5; hx.beginPath(); if (anL && !(L && L.el)) anL.getFloatTimeDomainData(td); for (let x = 0; x < HW; x += 2) { const v = anL && !(L && L.el) ? (td[x] || 0) : Math.sin(x * .1 + now * 8) * b * .3; hx.lineTo(x, 196 + v * 40); } hx.stroke();
}
const GYR = (() => { const P2 = [], n = 46; for (let k = 0; k < n; k++) { const y = 1 - (k + .5) / n * 2, rr = Math.sqrt(1 - y * y), a = k * 2.39996; P2.push([Math.cos(a) * rr, y, Math.sin(a) * rr, .16 + (k * 37 % 10) / 100]); } return P2; })();
function gyroid(P, hy, now, b) {   /* a porous chrome shell; a hot core shows through the holes */
  hx.fillStyle = "#030304"; hx.fillRect(0, 0, HW, HH); const cx = HW / 2, cy = HH / 2, R = 88 + b * 6, ry = now * .4, rx = Math.sin(now * .3) * .4;
  const core = hx.createRadialGradient(cx, cy, 4, cx, cy, R); core.addColorStop(0, `rgba(255,220,180,${.7 + P * .3})`); core.addColorStop(.35, `rgba(255,120,30,${.55 + hy * .3})`); core.addColorStop(.8, "rgba(120,40,200,.3)"); core.addColorStop(1, "rgba(0,0,0,0)");
  hx.fillStyle = "#121216"; hx.beginPath(); hx.arc(cx, cy, R, 0, 7); hx.fill();
  const pts = GYR.map(([x, y, z, s2]) => { const x1 = x * Math.cos(ry) + z * Math.sin(ry), z1 = -x * Math.sin(ry) + z * Math.cos(ry), y1 = y * Math.cos(rx) - z1 * Math.sin(rx), z2 = y * Math.sin(rx) + z1 * Math.cos(rx); return [x1, y1, z2, s2]; }).filter(p => p[2] > 0).sort((p, q) => p[2] - q[2]);
  for (const [x, y, z, s2] of pts) { const px = cx + x * R, py = cy + y * R, rr = s2 * R * (1 + P * .15), sq = z; hx.save(); hx.translate(px, py); hx.rotate(Math.atan2(y, x)); hx.beginPath(); hx.ellipse(0, 0, rr * sq, rr, 0, 0, 7); hx.restore(); hx.save(); hx.clip(); hx.fillStyle = core; hx.fillRect(0, 0, HW, HH); hx.restore();
    hx.save(); hx.translate(px, py); hx.rotate(Math.atan2(y, x)); hx.strokeStyle = `rgba(235,235,245,${.4 + z * .5})`; hx.lineWidth = 2; hx.beginPath(); hx.ellipse(0, 0, rr * sq, rr, 0, 0, 7); hx.stroke(); hx.restore(); }
  const rim = hx.createRadialGradient(cx - R * .4, cy - R * .4, R * .1, cx, cy, R); rim.addColorStop(0, "rgba(255,255,255,.18)"); rim.addColorStop(.85, "rgba(255,255,255,0)"); rim.addColorStop(1, "rgba(255,255,255,.6)"); hx.fillStyle = rim; hx.beginPath(); hx.arc(cx, cy, R, 0, 7); hx.fill();
}
function exploded(P, hy, now, b) {   /* an exploded diagram of something that should not exist; it pulls apart on the bass */
  const paper = hdVar % 3 === 0, ink = paper ? "#3a2a1a" : CH, dim = paper ? "#c0392b" : OR;
  hx.fillStyle = paper ? "#efe3c8" : "#040406"; hx.fillRect(0, 0, HW, HH); cxGrid(paper ? "rgba(192,57,43,.12)" : undefined);
  const T = ["lens", "porous", "checker", "rings", "core", "spikes", "cap"], NM = ["OUTER LENS", "POROUS SHELL", "CHECKER FIELD", "RESONANT RINGS", "CORE", "SPIKE ARRAY", "CAP"], cy = 104, sp = 52 + b * 14 + P * 6, x0 = HW / 2 - sp * 3;
  hx.strokeStyle = dim; hx.setLineDash([6, 4]); hx.lineWidth = 1; hx.beginPath(); hx.moveTo(10, cy); hx.lineTo(HW - 10, cy); hx.stroke(); hx.setLineDash([]);
  T.forEach((t, k) => { const x = x0 + k * sp, h = 44 + Math.sin(k * 1.3) * 10 + (k === 4 ? P * 8 : 0), on = lvl.beats % 7 === k;
    hx.save(); hx.beginPath(); hx.ellipse(x, cy, h * .38, h, 0, 0, 7); hx.fillStyle = paper ? "rgba(120,90,60,.12)" : "rgba(40,40,60,.6)"; hx.fill(); hx.clip();
    if (t === "porous") for (let j = 0; j < 9; j++) { hx.fillStyle = paper ? "#efe3c8" : "#040406"; hx.beginPath(); hx.arc(x + (j % 3 - 1) * 9, cy + (j / 3 | 0) * 22 - 22, 6, 0, 7); hx.fill(); }
    if (t === "checker") for (let j = -6; j < 6; j++) for (let i = -2; i < 2; i++) if ((i + j + (now * 4 | 0)) & 1) { hx.fillStyle = paper ? ink : CH; hx.fillRect(x + i * 6, cy + j * 8, 6, 8); }
    if (t === "rings") for (let j = 1; j < 5; j++) { hx.strokeStyle = VI; hx.lineWidth = 2; hx.beginPath(); hx.ellipse(x, cy, h * .38 * j / 5, h * j / 5, 0, 0, 7); hx.stroke(); }
    if (t === "core") { const cg = hx.createRadialGradient(x, cy, 2, x, cy, h); cg.addColorStop(0, "#fff2d8"); cg.addColorStop(.3, OR); cg.addColorStop(1, "rgba(154,77,255,.2)"); hx.fillStyle = cg; hx.fillRect(x - h, cy - h, h * 2, h * 2); }
    hx.restore();
    if (t === "spikes") for (let j = 0; j < 9; j++) { const yy = cy - h + j * h / 4, L = 6 + (lvl.spec[j * 2] || 0) * 26; hx.fillStyle = ink; hx.beginPath(); hx.moveTo(x - 3, yy - 3); hx.lineTo(x + L, yy); hx.lineTo(x - 3, yy + 3); hx.fill(); }
    hx.strokeStyle = on ? dim : ink; hx.lineWidth = on ? 2.5 : 1.4; hx.beginPath(); hx.ellipse(x, cy, h * .38, h, 0, 0, 7); hx.stroke();
    hx.beginPath(); hx.moveTo(x, cy - h); hx.lineTo(x, 40); hx.stroke(); hx.fillStyle = on ? dim : ink; hx.beginPath(); hx.arc(x, 34, 6, 0, 7); hx.fill(); hudText(String(k + 1), x - 3, 38, 12, paper ? "#efe3c8" : "#040406"); hudText(NM[k], x - 26, k % 2 ? 22 : 12, 11, ink); });
  hx.strokeStyle = dim; hx.lineWidth = 1; hx.beginPath(); hx.moveTo(x0, 184); hx.lineTo(x0 + sp * 6, 184); hx.stroke(); hudText("L = " + (sp * 6 / 3.2).toFixed(1) + " mm", HW / 2 - 30, 200, 14, dim); hudText(paper ? "FIELD STUDY // CONVEX" : "CONVEX /// EXPLODED ASSEMBLY", 10, HH - 6, 12, ink);
}


  /* ---------- end of game source ---------- */
  return { W: HW, H: HH, scenes: { exploded, checker, ferro, cymatic, torus, raytrace, gyroid },
    hot: ["ferro", "checker", "cymatic", "torus"], first: "exploded",
    bind(ctx, variant, S) { hx = ctx; hdVar = variant; lvl.beats = S.beat; lvl.bass = S.bass; if (S.spec) lvl.spec = S.spec; } };
}
