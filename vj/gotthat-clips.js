// Got That clip set — ported verbatim from the NOTHING REALLY MATTRESS game (Brack Box video wall, v46–v58).
// Clint's six-dot world drawn in Canvas2D at the wall's native 480×216. The original code reads a few globals
// (hx = the 2D context, HW/HH, hdVar = clip variant, lvl = beat count + 18-band spectrum, rng); this wrapper supplies them.
export function GotThatClips() {
  const HW = 480, HH = 216; let hx = null, hdVar = 1; const lvl = { beats: 0, spec: new Float32Array(18), bass: 0 };
  const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  /* ---------- original game source (NRM v58 lines 1249-1359) ---------- */
/* ===== GOT THAT (tape 4): Clint's six-dot smiley world. Pastel purple and pink skies, orange hoodies, cream faces with six dots and a grin,
   the Y sigil, a tube dancer, a mug with headphones, pillar ghosts, a melting cube, a wave resonator. Drawn in code from his own characters. ===== */
const GT_INK = "#1a1422", GT_CRM = "#f3e6cf", GT_OR = "#ff8a2a", GT_PU = "#8a6ad8", GT_PK = "#ff8ac8";
function gtSky(top, bot) { const g2 = hx.createLinearGradient(0, 0, 0, HH); g2.addColorStop(0, top || "#8f8ae0"); g2.addColorStop(1, bot || "#ffb8d8"); hx.fillStyle = g2; hx.fillRect(0, 0, HW, HH); }
function inkLine(w) { hx.strokeStyle = GT_INK; hx.lineWidth = w || 3; hx.lineCap = "round"; hx.lineJoin = "round"; }
function face6(x, y, w, h, P, open) {   /* the six-dot smile */
  const dx = w * .13, dy = h * .12, rr = Math.max(2, w * .045) * (1 + P * .25); hx.fillStyle = GT_INK;
  for (let r2 = 0; r2 < 3; r2++) for (const sd of [-1, 1]) { const on = (lvl.beats + r2 * 2 + (sd > 0 ? 1 : 0)) % 6 === 0 && P > .3; hx.beginPath(); hx.arc(x + sd * dx, y - h * .22 + r2 * dy, on ? rr * 1.5 : rr, 0, 7); hx.fill(); }
  inkLine(Math.max(2, w * .05)); hx.beginPath(); if (open) { hx.ellipse(x, y + h * .2, w * .22, h * .1 + open * h * .1, 0, 0, Math.PI); hx.fillStyle = GT_INK; hx.fill(); } else { hx.arc(x, y + h * .02, w * .3, .35, Math.PI - .35); hx.stroke(); } }
function sigY(x, y, s2, prog) {   /* the Y sigil, drawn stroke by stroke */
  const S = [[-1, -1, 0, 0], [1, -1, 0, 0], [0, 0, 0, 1.3], [-.8, .45, .8, .45], [0, .85, .55, .85], [-.8, 1.3, .8, 1.3]]; inkLine(s2 * .12);
  S.forEach((q, k) => { const t = Math.max(0, Math.min(1, prog * S.length - k)); if (!t) return; hx.beginPath(); hx.moveTo(x + q[0] * s2, y + q[1] * s2); hx.lineTo(x + (q[0] + (q[2] - q[0]) * t) * s2, y + (q[1] + (q[3] - q[1]) * t) * s2); hx.stroke(); }); }
function smiley(P, hy, now, b) {   /* one big smiley; the dots light in turn; rings of the Y sigil orbit */
  gtSky(hdVar % 2 ? "#2a1a4a" : "#8f8ae0", hdVar % 2 ? "#ff8a2a" : "#ffb8d8"); const cx = HW / 2, cy = HH / 2, R = 78 + b * 10 + P * 6;
  for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283 + now * .3; hx.strokeStyle = k % 2 ? GT_OR : GT_PK; hx.lineWidth = 3; hx.globalAlpha = .4 + hy * .5; hx.beginPath(); hx.moveTo(cx + Math.cos(a) * (R + 12), cy + Math.sin(a) * (R + 12)); hx.lineTo(cx + Math.cos(a) * (R + 30 + P * 20), cy + Math.sin(a) * (R + 30 + P * 20)); hx.stroke(); } hx.globalAlpha = 1;
  hx.fillStyle = GT_CRM; hx.beginPath(); hx.arc(cx, cy, R, 0, 7); hx.fill(); inkLine(6); hx.stroke(); face6(cx, cy, R * 1.6, R * 1.6, P, P > .8 ? .6 : 0);
  for (let k = 0; k < 3; k++) { const a = now * .7 + k * 2.09; sigY(cx + Math.cos(a) * 170, cy + Math.sin(a) * 70, 12, 1); }
}
function tubeman(P, hy, now, b) {   /* the tube dancer flails on a little stage; three of them on a good drop */
  gtSky("#f3ecff", "#ffd8ec"); hx.fillStyle = "rgba(255,184,74,.45)"; hx.beginPath(); hx.arc(70, 70, 34 + P * 3, 0, 7); hx.fill(); hx.strokeStyle = "rgba(255,138,42,.6)"; hx.lineWidth = 2; hx.stroke();
  hx.fillStyle = "rgba(26,20,34,.06)"; for (let k = 0; k < 400; k++) hx.fillRect((k * 97) % HW, (k * 61) % HH, 2, 2);
  hx.fillStyle = "#e6d8f0"; hx.fillRect(0, 196, HW, 20); inkLine(2); hx.beginPath(); hx.moveTo(0, 196); hx.lineTo(HW, 196); hx.stroke(); hx.strokeStyle = "rgba(26,20,34,.2)"; hx.lineWidth = 1; for (let x = -40; x < HW; x += 24) { hx.beginPath(); hx.moveTo(x + 20, 196); hx.lineTo(x, HH); hx.stroke(); }
  const n = Math.max(1, 1 + (hy > .8 ? 2 : 0)); for (let j = 0; j < n; j++) { const cx = n > 1 ? 100 + j * 140 : HW / 2, ph = now * (3 + hy * 4) + j * 1.7, sc = n > 1 ? .75 : 1;
    hx.save(); hx.translate(cx, 206); hx.scale(sc, sc);
    hx.fillStyle = "rgba(26,20,34,.16)"; hx.beginPath(); hx.ellipse(0, -2, 40, 6, 0, 0, 7); hx.fill();
    inkLine(3); hx.fillStyle = "#c8c8d6"; hx.beginPath(); hx.roundRect(-22, -40, 18, 40, 4); hx.roundRect(4, -40, 18, 40, 4); hx.fill(); hx.stroke(); hx.fillStyle = GT_OR; hx.beginPath(); hx.roundRect(-30, -6, 28, 11, 5); hx.roundRect(2, -6, 28, 11, 5); hx.fill(); hx.stroke(); hx.fillStyle = "#fff"; hx.fillRect(-30, 1, 28, 3); hx.fillRect(2, 1, 28, 3);
    let x = 0, y = -40, a = -Math.PI / 2; const segs = [];
    for (let k = 0; k < 4; k++) { a = -Math.PI / 2 + Math.sin(ph + k * 1.1) * (.25 + b * .25) * (k + 1) * .6 + (k === 2 ? P * .5 : 0); const L = 30; const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L; segs.push([x, y, x2, y2]); x = x2; y = y2; }
    hx.lineCap = "round"; for (const [x1, y1, x2, y2] of segs) { hx.strokeStyle = GT_INK; hx.lineWidth = 30; hx.beginPath(); hx.moveTo(x1, y1); hx.lineTo(x2, y2); hx.stroke(); hx.strokeStyle = "#f6f2ea"; hx.lineWidth = 24; hx.stroke(); hx.strokeStyle = "rgba(138,106,216,.22)"; hx.lineWidth = 7; const nx = -(y2 - y1) / 30 * 6, ny = (x2 - x1) / 30 * 6; hx.beginPath(); hx.moveTo(x1 + nx, y1 + ny); hx.lineTo(x2 + nx, y2 + ny); hx.stroke(); }
    for (const [sx, sd] of [[segs[1][2], -1], [segs[1][2], 1]]) { let ax = sx, ay = segs[1][3], aa = sd > 0 ? -.3 : Math.PI + .3; for (let k = 0; k < 2; k++) { aa += Math.sin(ph * 1.3 + k + sd) * 1.1; const x2 = ax + Math.cos(aa) * 26, y2 = ay + Math.sin(aa) * 26; hx.strokeStyle = GT_INK; hx.lineWidth = 14; hx.beginPath(); hx.moveTo(ax, ay); hx.lineTo(x2, y2); hx.stroke(); hx.strokeStyle = "#f6f2ea"; hx.lineWidth = 9; hx.stroke(); ax = x2; ay = y2; }
      hx.strokeStyle = "rgba(26,20,34,.35)"; hx.lineWidth = 1.5; for (let m2 = 1; m2 <= 2; m2++) { hx.beginPath(); hx.arc(ax, ay, 10 + m2 * 6, aa + 2.2, aa + 2.9); hx.stroke(); }   /* motion lines */
      hx.fillStyle = "#fff"; hx.beginPath(); hx.arc(ax, ay, 8, 0, 7); hx.fill(); inkLine(2); hx.stroke(); for (let f2 = -1; f2 <= 1; f2++) { hx.beginPath(); hx.arc(ax + Math.cos(aa + f2 * .5) * 8, ay + Math.sin(aa + f2 * .5) * 8, 3, 0, 7); hx.fillStyle = "#fff"; hx.fill(); hx.stroke(); } }   /* white gloves */
    hx.save(); hx.translate(x, y); hx.rotate(a + Math.PI / 2); face6(0, 6, 26, 30, P, 0); hx.fillStyle = "rgba(255,138,200,.4)"; for (const sd of [-1, 1]) { hx.beginPath(); hx.ellipse(sd * 9, 9, 3.5, 2, 0, 0, 7); hx.fill(); }
    inkLine(2); for (let r2 = 0; r2 < 5; r2++) { hx.beginPath(); hx.moveTo(-6 + r2 * 3, -10); hx.quadraticCurveTo(-10 + r2 * 5 + Math.sin(ph * 5 + r2) * 6, -20, -8 + r2 * 4 + Math.sin(ph * 3 + r2) * 8, -30); hx.stroke(); } hx.restore();
    hx.restore(); }
  sigY(HW - 30, HH - 34, 10, 1);
}
function mughead(P, hy, now, b) {   /* the mug with headphones: spectrum sloshes inside, steam curls up, notes float off */
  gtSky("#efe8f6", "#e6dcf0"); const cx = HW / 2 + Math.sin(now * 2) * 8, cy = 120 + Math.abs(Math.sin(now * 4 + lvl.beats)) * -6 * (.3 + hy), tilt = Math.sin(now * 2) * .08;
  hx.fillStyle = "rgba(26,20,34,.12)"; hx.beginPath(); hx.ellipse(HW / 2, 210, 70 - (120 - cy) * 2, 7, 0, 0, 7); hx.fill();
  for (let k = 0; k < 3; k++) { inkLine(2.5); hx.strokeStyle = `rgba(26,20,34,${.5 - k * .1})`; hx.beginPath(); for (let y = 0; y < 50; y += 3) { const xx = cx + (k - 1) * 22 + Math.sin(y * .12 - now * 3 - k) * (6 + y * .12); y ? hx.lineTo(xx, cy - 62 - y) : hx.moveTo(xx, cy - 62 - y); } hx.stroke(); }   /* steam */
  hx.save(); hx.translate(cx, cy); hx.rotate(tilt);
  inkLine(7); hx.beginPath(); hx.arc(0, -40, 96, Math.PI * 1.05, Math.PI * 1.95); hx.stroke(); hx.strokeStyle = "#6a6a74"; hx.lineWidth = 2; hx.beginPath(); hx.arc(0, -40, 96, Math.PI * 1.12, Math.PI * 1.5); hx.stroke();   /* headband + shine */
  hx.fillStyle = "#f2efe8"; hx.beginPath(); hx.arc(66, 14, 30, -1.2, 1.2); hx.lineTo(60, 32); hx.arc(66, 14, 18, 1.1, -1.1, true); hx.closePath(); hx.fill(); inkLine(3.5); hx.stroke();   /* handle */
  hx.fillStyle = "#f2efe8"; hx.beginPath(); hx.moveTo(-70, -40); hx.lineTo(70, -40); hx.lineTo(56, 80); hx.quadraticCurveTo(0, 96, -56, 80); hx.closePath(); hx.fill();
  hx.save(); hx.clip(); hx.fillStyle = "rgba(138,106,216,.16)"; hx.beginPath(); hx.moveTo(30, -40); hx.lineTo(70, -40); hx.lineTo(56, 96); hx.lineTo(22, 96); hx.fill(); hx.fillStyle = "rgba(255,255,255,.7)"; hx.fillRect(-52, -30, 8, 90); hx.restore();   /* shade + glaze highlight */
  hx.beginPath(); hx.moveTo(-70, -40); hx.lineTo(70, -40); hx.lineTo(56, 80); hx.quadraticCurveTo(0, 96, -56, 80); hx.closePath(); inkLine(4); hx.stroke();
  hx.fillStyle = "#3a2a3a"; hx.beginPath(); hx.ellipse(0, -40, 70, 18, 0, 0, 7); hx.fill(); hx.stroke();
  hx.save(); hx.beginPath(); hx.ellipse(0, -40, 66, 15, 0, 0, 7); hx.clip(); for (let k = 0; k < 18; k++) { const v = lvl.spec[k] || 0; hx.fillStyle = k % 2 ? GT_PU : GT_PK; hx.fillRect(-66 + k * 7.4, -26 - v * 30, 6, 30); } hx.restore();
  face6(14, 30, 80, 100, P, 0); hx.fillStyle = "rgba(255,138,200,.35)"; for (const sd of [-1, 1]) { hx.beginPath(); hx.ellipse(14 + sd * 30, 36, 9, 5, 0, 0, 7); hx.fill(); }   /* blush */
  for (const sd of [-1, 1]) { const rx2 = 18 + P * 3, ry2 = 26 + P * 4; hx.fillStyle = "#2e2e36"; hx.beginPath(); hx.ellipse(sd * 80, -6, rx2 + 4, ry2 + 4, 0, 0, 7); hx.fill(); inkLine(3); hx.stroke();
    hx.fillStyle = "#4a4a52"; hx.beginPath(); hx.ellipse(sd * 80, -6, rx2 - 2, ry2 - 3, 0, 0, 7); hx.fill(); hx.fillStyle = "rgba(255,255,255,.18)"; hx.beginPath(); hx.ellipse(sd * 80 - 5, -16, 5, 9, -.3, 0, 7); hx.fill();
    hx.fillStyle = "#ff8a2a"; hx.beginPath(); hx.moveTo(sd * 80 - 8, 4); hx.lineTo(sd * 80, -12); hx.lineTo(sd * 80 + 8, 4); hx.closePath(); hx.fill(); inkLine(1.5); hx.stroke(); }
  hx.restore();
  for (let k = 0; k < 6; k++) { const p = (now * .5 + k / 6) % 1, nx = 80 + k * 60 + Math.sin(p * 6) * 10, ny = 200 - p * 160; hx.globalAlpha = 1 - p; hx.fillStyle = k % 2 ? GT_PU : GT_OR; hx.beginPath(); hx.ellipse(nx, ny, 5, 4, -.4, 0, 7); hx.fill(); inkLine(1.5); hx.stroke(); hx.fillStyle = GT_INK; hx.fillRect(nx + 3.5, ny - 17, 2, 17); if (k % 3 === 0) { hx.beginPath(); hx.moveTo(nx + 5, ny - 17); hx.quadraticCurveTo(nx + 12, ny - 12, nx + 10, ny - 6); hx.stroke(); } hx.globalAlpha = 1; }
}
function ghosts(P, hy, now, b) {   /* pillar ghosts at a pastel sunset; eyes on the beat; a scrawl of runes */
  gtSky("#9aa8f0", "#ffc8e8"); const sy = 176; hx.fillStyle = "#fff4f8"; hx.beginPath(); hx.arc(330, sy, 46 + b * 8, Math.PI, 0); hx.fill(); hx.setLineDash([2, 4]); inkLine(2); hx.beginPath(); hx.arc(330, sy, 50 + b * 8, Math.PI, 0); hx.stroke(); hx.setLineDash([]);
  hx.fillStyle = "#a8f0ee"; hx.fillRect(0, sy, HW, HH - sy); inkLine(2); hx.beginPath(); hx.moveTo(0, sy); hx.lineTo(HW, sy); hx.stroke();
  const G = [[40, 80, 1], [110, 60, 1.25], [200, 96, .8], [420, 70, 1.1]];
  G.forEach(([x, top, sc], k) => { const bob = Math.sin(now * 1.5 + k) * 3, h = HH - top; hx.fillStyle = "#ece8f6"; hx.beginPath(); hx.moveTo(x - 22 * sc, HH + 4); hx.lineTo(x - 18 * sc, top + 40 * sc + bob); hx.arc(x, top + 26 * sc + bob, 24 * sc, Math.PI * .85, Math.PI * .15); hx.lineTo(x + 22 * sc, HH + 4); hx.fill(); inkLine(3); hx.stroke();
    const on = (lvl.beats + k) % 4 === 0, er = (6 + (on ? P * 4 : 0)) * sc; for (const sd of [-1, 1]) { hx.fillStyle = on ? "#e8fffd" : "#b8f4f0"; hx.beginPath(); hx.ellipse(x + sd * 9 * sc, top + 26 * sc + bob, er, er * 1.2, 0, 0, 7); hx.fill(); inkLine(2); hx.stroke(); } });
  inkLine(4); const R = rng(hdVar), prog = ((lvl.beats % 16) + P) / 16; let x = 250, y = 30; hx.beginPath(); hx.moveTo(x, y); for (let k = 0; k < 9 * prog; k++) { x += 10 + R() * 18; y = 20 + R() * 50; hx.lineTo(x, y); } hx.stroke();
}
function shroom(x, y, sc, P, now, k, cap) {   /* a spotted mushroom: squashes on the kick, cap sways, gills, ink outline, ground shadow */
  const sq = 1 - P * .12, sw = Math.sin(now * 1.3 + k * 2) * .06; hx.save(); hx.translate(x, y); hx.scale(sc, sc);
  hx.fillStyle = "rgba(26,20,34,.16)"; hx.beginPath(); hx.ellipse(0, 2, 30, 5, 0, 0, 7); hx.fill();
  hx.rotate(sw); hx.scale(1 + P * .08, sq);
  hx.fillStyle = GT_CRM; hx.beginPath(); hx.moveTo(-7, 0); hx.quadraticCurveTo(-9, -18, -5, -34); hx.lineTo(5, -34); hx.quadraticCurveTo(9, -18, 7, 0); hx.closePath(); hx.fill(); inkLine(2.2); hx.stroke();
  hx.strokeStyle = "rgba(26,20,34,.35)"; hx.lineWidth = 1; hx.beginPath(); hx.moveTo(3, -4); hx.quadraticCurveTo(5, -18, 2, -30); hx.stroke();
  hx.fillStyle = "#e6d8c4"; hx.beginPath(); hx.ellipse(0, -34, 26, 5, 0, 0, Math.PI); hx.fill(); inkLine(1.6); hx.stroke();
  hx.strokeStyle = "rgba(26,20,34,.45)"; hx.lineWidth = 1; for (let g = -20; g <= 20; g += 5) { hx.beginPath(); hx.moveTo(g * .9, -33); hx.lineTo(g * .3, -31); hx.stroke(); }
  hx.fillStyle = cap; hx.beginPath(); hx.moveTo(-34, -34); hx.bezierCurveTo(-34, -64, 34, -64, 34, -34); hx.quadraticCurveTo(0, -28, -34, -34); hx.fill(); inkLine(2.5); hx.stroke();
  hx.fillStyle = "rgba(255,255,255,.35)"; hx.beginPath(); hx.ellipse(-12, -50, 9, 4, -.4, 0, 7); hx.fill();
  hx.fillStyle = GT_CRM; for (const [sx, sy, r] of [[-18, -42, 4], [-2, -52, 5], [14, -44, 4], [24, -38, 2.5], [-27, -37, 2.5], [6, -40, 2.5]]) { hx.beginPath(); hx.ellipse(sx, sy, r, r * .8, 0, 0, 7); hx.fill(); inkLine(1); hx.stroke(); }
  hx.restore(); }
function cube(P, hy, now, b) {   /* a melting cube of liquid colour, hanging over a mushroom meadow, dripping on the beat */
  gtSky("#f6eee4", "#efe4f4"); const cx = HW / 2, cy = 86, s2 = 54 + b * 6, ry = now * .5, rx = .5;
  hx.fillStyle = "#e8dcef"; hx.beginPath(); hx.moveTo(0, 188); for (let x = 0; x <= HW; x += 16) hx.lineTo(x, 186 + Math.sin(x * .03) * 4); hx.lineTo(HW, HH); hx.lineTo(0, HH); hx.fill(); inkLine(2); hx.beginPath(); for (let x = 0; x <= HW; x += 16) hx.lineTo(x, 186 + Math.sin(x * .03) * 4); hx.stroke();
  inkLine(1.4); for (let k = 0; k < 26; k++) { const gx2 = (k * 47 + 13) % HW, gy = 192 + (k * 13) % 20; hx.beginPath(); hx.moveTo(gx2 - 3, gy); hx.lineTo(gx2 - 5, gy - 6); hx.moveTo(gx2, gy); hx.lineTo(gx2, gy - 8 - Math.sin(now * 3 + k) * 1.5); hx.moveTo(gx2 + 3, gy); hx.lineTo(gx2 + 5, gy - 6); hx.stroke(); }
  for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; hx.strokeStyle = GT_INK; hx.lineWidth = 2; hx.globalAlpha = .3 + P * .5; hx.beginPath(); hx.moveTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90); hx.lineTo(cx + Math.cos(a) * (104 + P * 12), cy + Math.sin(a) * (104 + P * 12)); hx.stroke(); } hx.globalAlpha = 1;
  const V = []; for (const X of [-1, 1]) for (const Y of [-1, 1]) for (const Z of [-1, 1]) { const x1 = X * Math.cos(ry) + Z * Math.sin(ry), z1 = -X * Math.sin(ry) + Z * Math.cos(ry), y1 = Y * Math.cos(rx) - z1 * Math.sin(rx), z2 = Y * Math.sin(rx) + z1 * Math.cos(rx); V.push([cx + x1 * s2, cy + y1 * s2, z2]); }
  const F = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]].map(f => [f, f.reduce((a2, i) => a2 + V[i][2], 0)]).sort((p, q) => p[1] - q[1]);
  F.forEach(([f], k) => { hx.save(); hx.beginPath(); f.forEach((i, j) => j ? hx.lineTo(V[i][0], V[i][1]) : hx.moveTo(V[i][0], V[i][1])); hx.closePath(); hx.clip();
    for (let y = 0; y < 18; y++) { hx.strokeStyle = ["#ff5a8a", "#ffb84a", "#5ad8c8", "#6a5ad8", "#ff8ac8"][(y + k + (now * 2 | 0)) % 5]; hx.lineWidth = 7; hx.beginPath(); for (let x = cx - 90; x < cx + 90; x += 6) hx.lineTo(x, cy - 80 + y * 9 + Math.sin(x * .06 + now * 2 + y + k) * 8 * (1 + b)); hx.stroke(); } hx.restore();
    hx.beginPath(); f.forEach((i, j) => j ? hx.lineTo(V[i][0], V[i][1]) : hx.moveTo(V[i][0], V[i][1])); hx.closePath(); inkLine(3); hx.stroke(); });
  const low = Math.max(...V.map(v => v[1])); for (let k = 0; k < 7; k++) { const x = cx - 40 + k * 13, L = 10 + ((now * 30 + k * 23) % 60) * (.4 + hy * .6); hx.fillStyle = ["#ffb84a", "#ff8ac8", "#6a5ad8"][k % 3]; hx.beginPath(); hx.roundRect(x - 3, low - 6, 6, L, 3); hx.fill(); hx.beginPath(); hx.arc(x, low + L + 6 + P * 8, 3, 0, 7); hx.fill(); }
  const caps = ["#ff8ac8", "#ff8a2a", "#8a6ad8", "#ffb0c8"]; [[46, 196, 1.15, 0], [104, 204, .6, 1], [392, 200, .75, 2], [438, 196, 1, 3], [356, 208, .45, 1], [16, 210, .45, 2]].forEach(([x, y, sc, k]) => shroom(x, y, sc, (lvl.beats + k) % 2 ? P * .5 : P, now, k, caps[k]));
}
function resonator(P, hy, now, b) {   /* a technical sheet on blueprint grid: standing waves, node markers, a scanning probe, a live response plot */
  hx.fillStyle = "#f8f8fa"; hx.fillRect(0, 0, HW, HH);
  hx.strokeStyle = "rgba(42,120,240,.08)"; hx.lineWidth = 1; for (let x = 0; x < HW; x += 12) { hx.beginPath(); hx.moveTo(x, 0); hx.lineTo(x, HH); hx.stroke(); } for (let y = 0; y < HH; y += 12) { hx.beginPath(); hx.moveTo(0, y); hx.lineTo(HW, y); hx.stroke(); }
  hx.strokeStyle = "#c8ccd8"; hx.lineWidth = 1; hx.strokeRect(6, 6, HW - 12, HH - 12); hx.strokeRect(9, 9, HW - 18, HH - 18);
  hx.font = "20px VT323, monospace"; hx.fillStyle = "#14141c"; hx.fillText("HWR-1  HARMONIC WAVEFIELD RESONATOR", 16, 30); hx.font = "13px VT323, monospace"; hx.fillText("CONTROLLED INTERFERENCE / MODAL RESONANCE", 16, 44);
  hx.fillText("REV A", HW - 100, 44);
  hx.beginPath(); hx.arc(HW - 34, 30, 16, 0, 7); hx.strokeStyle = "#14141c"; hx.lineWidth = 2.5; hx.stroke(); hx.save(); hx.strokeStyle = "#14141c"; sigY(HW - 34, 24, 8, 1); hx.restore();
  const x0 = 60, x1 = HW - 60, yc = 112, n = 1 + (lvl.beats >> 2) % 6;
  hx.fillStyle = "#dfe3ec"; hx.fillRect(x0 - 26, yc - 18, 10, 36); hx.fillRect(x1 + 16, yc - 18, 10, 36); hx.strokeStyle = "#5a5e6a"; hx.lineWidth = 1.5; hx.strokeRect(x0 - 26, yc - 18, 10, 36); hx.strokeRect(x1 + 16, yc - 18, 10, 36);   /* end caps */
  const g = hx.createLinearGradient(0, yc - 40, 0, yc + 40); g.addColorStop(0, "#eef1f6"); g.addColorStop(.5, "#dde2ec"); g.addColorStop(1, "#eef1f6"); hx.fillStyle = g; hx.fillRect(x0 - 16, yc - 40, x1 - x0 + 32, 80);
  hx.strokeStyle = "#5a5e6a"; hx.lineWidth = 2; hx.strokeRect(x0 - 16, yc - 40, x1 - x0 + 32, 80);
  hx.globalCompositeOperation = "multiply"; hx.fillStyle = "rgba(42,120,240,.08)"; hx.fillRect(x0 - 16, yc - 40, x1 - x0 + 32, 80); hx.globalCompositeOperation = "source-over";
  for (let k = 0; k < 9; k++) { const A = (30 - k * 3) * (.3 + hy * .7) * Math.cos(now * 6 + k * .2) * (1 + P * .3); hx.strokeStyle = `rgba(40,120,240,${.25 + k * .07})`; hx.lineWidth = 1.5; hx.beginPath(); for (let x = x0; x <= x1; x += 3) hx.lineTo(x, yc + Math.sin((x - x0) / (x1 - x0) * Math.PI * n) * A); hx.stroke(); }
  for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n; hx.fillStyle = "#ff5a3a"; hx.beginPath(); hx.arc(x, yc, 3 + P * 1.5, 0, 7); hx.fill(); hx.strokeStyle = "rgba(255,90,58,.5)"; hx.lineWidth = 1; hx.setLineDash([2, 3]); hx.beginPath(); hx.moveTo(x, yc - 40); hx.lineTo(x, yc - 50); hx.stroke(); hx.setLineDash([]); }   /* nodes */
  const sx = x0 + ((now * .25) % 1) * (x1 - x0); hx.strokeStyle = "rgba(255,138,42,.85)"; hx.lineWidth = 1.5; hx.beginPath(); hx.moveTo(sx, yc - 44); hx.lineTo(sx, yc + 44); hx.stroke(); hx.fillStyle = "#ff8a2a"; hx.beginPath(); hx.moveTo(sx - 4, yc - 50); hx.lineTo(sx + 4, yc - 50); hx.lineTo(sx, yc - 44); hx.fill();   /* scanning probe */
  hx.strokeStyle = "#5a5e6a"; hx.lineWidth = 1; hx.beginPath(); hx.moveTo(x0, yc - 52); hx.lineTo(x1, yc - 52); hx.stroke(); for (const x of [x0, x1]) { hx.beginPath(); hx.moveTo(x, yc - 56); hx.lineTo(x, yc - 48); hx.stroke(); }
  hx.font = "11px VT323, monospace"; hx.fillStyle = "#f8f8fa"; hx.fillRect((x0 + x1) / 2 - 30, yc - 58, 60, 10); hx.fillStyle = "#5a5e6a"; hx.fillText("L = 0.50 m", (x0 + x1) / 2 - 24, yc - 49);
  hx.font = "13px VT323, monospace"; hx.fillStyle = "#14141c"; hx.fillText("n = " + n, x0, yc + 60); hx.fillText("f = n v / 2L", x0 + 60, yc + 60); hx.fillText("Q = " + (50 + hy * 950 | 0), x0 + 170, yc + 60);
  for (let k = 1; k <= 6; k++) { const bx = x1 - 132 + k * 22, on = k === n; hx.fillStyle = on ? "#2a78f0" : "#eef1f6"; hx.fillRect(bx, yc + 50, 18, 14); hx.strokeStyle = "#5a5e6a"; hx.strokeRect(bx, yc + 50, 18, 14); hx.fillStyle = on ? "#fff" : "#14141c"; hx.fillText(String(k), bx + 6, yc + 61); }   /* mode selector */
  for (let k = 0; k < 3; k++) { const fx2 = 120 + k * 120, hgt = 12 + (lvl.spec[k * 5 + 2] || 0) * 20; hx.beginPath(); hx.moveTo(fx2 - 40, 206); for (let x = -40; x <= 40; x += 2) hx.lineTo(fx2 + x, 206 - hgt / (1 + (x / 6) ** 2)); hx.lineTo(fx2 + 40, 206); hx.closePath();
    const pg = hx.createLinearGradient(0, 206 - hgt, 0, 206); pg.addColorStop(0, "rgba(42,120,240,.35)"); pg.addColorStop(1, "rgba(42,120,240,0)"); hx.fillStyle = pg; hx.fill();
    hx.strokeStyle = "#2a78f0"; hx.lineWidth = 2; hx.beginPath(); for (let x = -40; x <= 40; x += 2) hx.lineTo(fx2 + x, 206 - hgt / (1 + (x / 6) ** 2)); hx.stroke(); hx.font = "11px VT323, monospace"; hx.fillStyle = "#14141c"; hx.fillText("f" + (k + 1), fx2 + 8, 200); }
}
function koi(P, hy, now, b) {   /* a smiley rider on a flying koi, past a floating island; the fish swims with the bass */
  gtSky("#b8a8d8", "#f4dcc8"); const scroll = now * (20 + hy * 50);
  hx.fillStyle = "#f6e6c8"; hx.beginPath(); hx.arc(400, 44, 30, 0, 7); hx.fill(); inkLine(2); hx.stroke();
  for (let k = 0; k < 5; k++) { const x = ((k * 130 - scroll * .4) % 620 + 620) % 620 - 70, y = 30 + (k * 37) % 70; hx.fillStyle = "#fbf0e0"; hx.beginPath(); hx.arc(x, y, 12, 0, 7); hx.arc(x + 14, y - 6, 14, 0, 7); hx.arc(x + 30, y, 11, 0, 7); hx.fill(); inkLine(2); hx.stroke(); }
  const ix = ((380 - scroll * .25) % 640 + 640) % 640 - 80; hx.fillStyle = "#7a6a6a"; hx.beginPath(); hx.moveTo(ix - 50, 60); hx.lineTo(ix + 50, 60); hx.lineTo(ix + 10, 100); hx.lineTo(ix, 112); hx.lineTo(ix - 14, 96); hx.closePath(); hx.fill(); inkLine(2); hx.stroke();
  hx.fillStyle = "#a89aa8"; for (const [dx, r2] of [[-28, 10], [0, 16], [26, 9]]) { hx.beginPath(); hx.arc(ix + dx, 60, r2, Math.PI, 0); hx.fill(); hx.stroke(); } hx.fillStyle = "rgba(210,236,250,.9)"; hx.fillRect(ix - 4, 62, 7, 60 + Math.sin(now * 8) * 2);
  hx.fillStyle = "#9a8ab8"; hx.beginPath(); hx.moveTo(0, HH); for (let x = 0; x <= HW; x += 20) { const m = ((x + scroll * .6) % 160) / 160; hx.lineTo(x, 176 - Math.abs(m - .5) * -60 - 30 * Math.sin((x + scroll * .6) * .02)); } hx.lineTo(HW, HH); hx.fill();
  for (let k = 0; k < 16; k++) { const x = ((k * 37 - scroll) % 560 + 560) % 560 - 40, h2 = 22 + (k * 13) % 18; hx.fillStyle = k % 2 ? "#5a4a2a" : "#6a5a32"; hx.beginPath(); hx.moveTo(x, HH - h2 - 6); hx.lineTo(x + 9, HH); hx.lineTo(x - 9, HH); hx.fill(); inkLine(1.5); hx.stroke(); }
  const fx = HW / 2 - 10, fy = 138 + Math.sin(now * 1.6) * 6, sw = Math.sin(now * (4 + b * 4)) * (.12 + b * .2);
  hx.save(); hx.translate(fx, fy);
  hx.save(); hx.translate(-110, 0); hx.rotate(sw * 2); hx.fillStyle = "#f6d8a8"; hx.beginPath(); hx.moveTo(0, 0); hx.quadraticCurveTo(-40, -50, -60, -40); hx.quadraticCurveTo(-36, 0, -60, 40); hx.quadraticCurveTo(-40, 50, 0, 0); hx.fill(); inkLine(2.5); hx.stroke(); hx.restore();
  hx.fillStyle = "#fbefdc"; hx.beginPath(); hx.ellipse(0, 0, 112, 34, sw * .3, 0, 7); hx.fill(); inkLine(3); hx.stroke();
  hx.fillStyle = GT_OR; for (const [x, y, w2, h2] of [[-50, -14, 26, 14], [-6, -22, 22, 12], [40, -16, 24, 14], [-24, 10, 18, 10]]) { hx.beginPath(); hx.ellipse(x, y, w2 * (1 + P * .1), h2, 0, 0, 7); hx.fill(); }
  hx.fillStyle = GT_INK; for (const [x, y] of [[80, -10], [88, -4], [80, 2]]) { hx.beginPath(); hx.arc(x, y, 2.6, 0, 7); hx.fill(); }
  inkLine(2); for (const sd of [-1, 1]) { hx.beginPath(); hx.moveTo(104, 6); hx.bezierCurveTo(124, 14 + sd * 6, 120 + Math.sin(now * 3 + sd) * 8, 40, 136 + Math.sin(now * 2 + sd) * 10, 50 + sd * 6); hx.stroke(); }
  hx.fillStyle = "#f6d8a8"; hx.beginPath(); hx.moveTo(-10, 30); hx.quadraticCurveTo(0, 56 + sw * 30, 24, 34); hx.fill(); inkLine(2); hx.stroke();
  hx.restore();
  const rx = fx - 20, ry = fy - 34;   /* the rider */
  hx.fillStyle = "#d8b888"; hx.beginPath(); hx.moveTo(rx - 22, ry); hx.lineTo(rx + 20, ry); hx.lineTo(rx + 14, ry - 52); hx.lineTo(rx - 14, ry - 52); hx.fill(); inkLine(2.5); hx.stroke();
  hx.strokeStyle = GT_INK; hx.lineWidth = 2; for (let k = 0; k < 4; k++) { hx.beginPath(); hx.moveTo(rx - 16 + k * 9, ry - 8); hx.lineTo(rx - 12 + k * 9, ry - 14); hx.lineTo(rx - 8 + k * 9, ry - 8); hx.stroke(); }
  hx.strokeStyle = GT_OR; hx.lineWidth = 7; hx.beginPath(); hx.moveTo(rx - 8, ry - 52); for (let k = 1; k < 6; k++) hx.lineTo(rx - 8 - k * 16, ry - 50 + Math.sin(now * 9 + k) * 6 * (1 + b)); hx.stroke();
  inkLine(1.5); for (let k = 0; k < 7; k++) { hx.beginPath(); hx.moveTo(rx - 6, ry - 70 + k * 3); let x = rx - 6, y = ry - 70 + k * 3; for (let j = 1; j < 6; j++) { x -= 10; y += Math.sin(now * 7 + j + k) * 3; hx.lineTo(x, y); } hx.stroke(); }
  hx.fillStyle = GT_CRM; hx.beginPath(); hx.ellipse(rx + 4, ry - 66, 14, 17, 0, 0, 7); hx.fill(); inkLine(2.5); hx.stroke(); face6(rx + 6, ry - 66, 24, 28, P, 0);
  hx.fillStyle = GT_OR; hx.beginPath(); hx.ellipse(rx - 10, ry - 64, 6, 9, 0, 0, 7); hx.fill(); inkLine(2); hx.stroke(); hx.beginPath(); hx.arc(rx + 4, ry - 66, 17, Math.PI * 1.05, Math.PI * 1.75); hx.stroke();
  hx.fillStyle = GT_CRM; hx.fillRect(rx + 20, ry - 34, 10, 12); hx.strokeRect(rx + 20, ry - 34, 10, 12); for (let k = 0; k < 3; k++) { const p = (now * .8 + k / 3) % 1; hx.strokeStyle = `rgba(255,255,255,${1 - p})`; hx.lineWidth = 2; hx.beginPath(); hx.moveTo(rx + 25, ry - 36 - p * 24); hx.quadraticCurveTo(rx + 30 + Math.sin(p * 9) * 4, ry - 44 - p * 24, rx + 25, ry - 50 - p * 24); hx.stroke(); }
  const lx = fx - 74, ly = fy - 14; const lg = hx.createRadialGradient(lx, ly, 2, lx, ly, 30 + P * 20); lg.addColorStop(0, "rgba(255,230,120,.9)"); lg.addColorStop(1, "rgba(255,200,80,0)"); hx.fillStyle = lg; hx.fillRect(lx - 60, ly - 60, 120, 120);
  hx.fillStyle = "#ffe48a"; hx.fillRect(lx - 6, ly - 8, 12, 14); inkLine(2); hx.strokeRect(lx - 6, ly - 8, 12, 14); sigY(36, 30, 12, 1);
}
function peek(P, hy, now, b) {   /* four-eyed faces peek into the frame, fingers curled over the edge; they shout on the beat */
  const bgc = ["#fbe9f1", "#ece6fb", "#fff1e0"][hdVar % 3]; hx.fillStyle = "#fbfaf6"; hx.fillRect(0, 0, HW, HH); hx.fillStyle = bgc; hx.fillRect(70, 16, HW - 140, HH - 32);
  hx.strokeStyle = "rgba(26,20,34,.07)"; hx.lineWidth = 1; for (let k = 0; k < 30; k++) { hx.beginPath(); hx.moveTo(70 + k * 12, 16); hx.lineTo(70 + k * 12 - 40, HH - 16); hx.stroke(); }
  hx.fillStyle = "rgba(26,20,34,.1)"; hx.fillRect(76, 22, HW - 140, HH - 32); hx.fillStyle = bgc; hx.fillRect(70, 16, HW - 146, HH - 38);
  inkLine(4); hx.strokeRect(70, 16, HW - 140, HH - 32);
  const P2 = [[120, 60, -1.4, 1.1], [HW - 110, 40, 3.14, .8], [HW - 130, 150, 3.14, .6], [HW / 2, HH - 30, 0, 1]], hairs = [0, 1, 2, 1];
  P2.forEach(([x, y, rot, sc], k) => { const out = .5 + .5 * Math.sin(now * 1.2 + k * 1.7), sh = (lvl.beats + k) % 4 === 0 ? P : 0; hx.save(); hx.translate(x, y); hx.rotate(rot); hx.scale(sc, sc); hx.translate(0, 30 - out * 30);
    hx.fillStyle = "rgba(26,20,34,.14)"; hx.beginPath(); hx.ellipse(5, 6, 46, 54, 0, 0, 7); hx.fill();
    if (hairs[k] === 2) { hx.fillStyle = GT_OR; hx.beginPath(); hx.ellipse(0, -6, 60, 66, 0, 0, 7); hx.fill(); inkLine(3); hx.stroke(); hx.fillStyle = "rgba(26,20,34,.18)"; hx.beginPath(); hx.ellipse(0, -2, 50, 58, 0, 0, 7); hx.fill(); }   /* hood */
    hx.fillStyle = "#f6ecdc"; hx.beginPath(); hx.ellipse(0, 0, 46, 54, 0, 0, 7); hx.fill(); inkLine(3); hx.stroke();
    hx.fillStyle = "rgba(138,106,216,.14)"; hx.beginPath(); hx.ellipse(16, 4, 26, 46, 0, -1.4, 1.4); hx.fill();
    hx.fillStyle = GT_INK; if (hairs[k] === 0) { hx.beginPath(); hx.ellipse(0, -46, 40, 16, 0, Math.PI, 0); hx.fill(); } else if (hairs[k] === 1) { for (let h2 = -3; h2 <= 3; h2++) { inkLine(3); hx.beginPath(); hx.moveTo(h2 * 9, -50); hx.quadraticCurveTo(h2 * 12, -66, h2 * 14 + Math.sin(now * 4 + h2) * 4, -70); hx.stroke(); } }
    for (const sd of [-1, 1]) { hx.fillStyle = "#fff"; hx.beginPath(); hx.ellipse(sd * 16, -12, 12, 15 - sh * 3, 0, 0, 7); hx.fill(); inkLine(2.5); hx.stroke(); const lx = Math.sin(now * .9 + k) * 3; hx.fillStyle = GT_INK; for (let d2 = -1; d2 <= 1; d2++) { hx.beginPath(); hx.arc(sd * 16 + d2 * 4 + lx, -12, 1.9, 0, 7); hx.fill(); } }
    hx.fillStyle = "rgba(255,138,200,.4)"; for (const sd of [-1, 1]) { hx.beginPath(); hx.ellipse(sd * 30, 8, 8, 4, 0, 0, 7); hx.fill(); }
    hx.fillStyle = GT_INK; hx.beginPath(); hx.ellipse(0, 22, 16, 6 + sh * 12, 0, 0, 7); hx.fill(); hx.fillStyle = "#ff6a8a"; hx.beginPath(); hx.ellipse(0, 24 + sh * 8, 9, 3 + sh * 4, 0, 0, Math.PI); hx.fill(); hx.fillStyle = "#fff"; for (let t2 = -2; t2 <= 2; t2++) hx.fillRect(t2 * 6 - 2, 16, 4, 4);
    for (const sd of [-1, 1]) { const hxp = sd * 56; hx.fillStyle = "#f6ecdc"; hx.beginPath(); hx.roundRect(hxp - 10, -10, 20, 30, 6); hx.fill(); inkLine(2.5); hx.stroke();
      for (let f2 = 0; f2 < 4; f2++) { const fx3 = hxp - 8 + f2 * 5.3; hx.fillStyle = "#f6ecdc"; hx.beginPath(); hx.roundRect(fx3 - 2.4, -18, 4.8, 12, 2.4); hx.fill(); inkLine(1.6); hx.stroke(); } }   /* fingers curled over the edge */
    hx.restore(); });
}
  return { W: HW, H: HH, scenes: { smiley, tubeman, mughead, ghosts, cube, resonator, peek, koi },
    hot: ["smiley", "tubeman", "peek", "cube", "koi"], first: "smiley",
    bind(ctx, variant, S) { hx = ctx; hdVar = variant; lvl.beats = S.beat; lvl.bass = S.bass; if (S.spec) lvl.spec = S.spec; } };
}
