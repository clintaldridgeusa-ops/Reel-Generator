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
function tubeman(P, hy, now, b) {   /* the tube dancer flails; three of them on a good drop */
  gtSky("#f3ecff", "#ffd8ec"); hx.fillStyle = "rgba(26,20,34,.06)"; for (let k = 0; k < 400; k++) hx.fillRect((k * 97) % HW, (k * 61) % HH, 2, 2);
  const n = Math.max(1, 1 + (hy > .8 ? 2 : 0)); for (let j = 0; j < n; j++) { const cx = n > 1 ? 100 + j * 140 : HW / 2, ph = now * (3 + hy * 4) + j * 1.7, sc = n > 1 ? .75 : 1;
    hx.save(); hx.translate(cx, 206); hx.scale(sc, sc);
    inkLine(3); hx.fillStyle = "#dcdce4"; hx.fillRect(-22, -40, 18, 40); hx.fillRect(4, -40, 18, 40); hx.strokeRect(-22, -40, 18, 40); hx.strokeRect(4, -40, 18, 40); hx.fillStyle = "#fff"; hx.beginPath(); hx.roundRect(-28, -4, 26, 10, 4); hx.roundRect(2, -4, 26, 10, 4); hx.fill(); hx.stroke();
    let x = 0, y = -40, a = -Math.PI / 2; const segs = [];
    for (let k = 0; k < 4; k++) { a = -Math.PI / 2 + Math.sin(ph + k * 1.1) * (.25 + b * .25) * (k + 1) * .6 + (k === 2 ? P * .5 : 0); const L = 30; const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L; segs.push([x, y, x2, y2]); x = x2; y = y2; }
    hx.lineCap = "round"; for (const [x1, y1, x2, y2] of segs) { hx.strokeStyle = GT_INK; hx.lineWidth = 30; hx.beginPath(); hx.moveTo(x1, y1); hx.lineTo(x2, y2); hx.stroke(); hx.strokeStyle = "#f6f2ea"; hx.lineWidth = 24; hx.stroke(); }
    for (const [sx, sd] of [[segs[1][2], -1], [segs[1][2], 1]]) { let ax = sx, ay = segs[1][3], aa = sd > 0 ? -.3 : Math.PI + .3; for (let k = 0; k < 2; k++) { aa += Math.sin(ph * 1.3 + k + sd) * 1.1; const x2 = ax + Math.cos(aa) * 26, y2 = ay + Math.sin(aa) * 26; hx.strokeStyle = GT_INK; hx.lineWidth = 14; hx.beginPath(); hx.moveTo(ax, ay); hx.lineTo(x2, y2); hx.stroke(); hx.strokeStyle = "#f6f2ea"; hx.lineWidth = 9; hx.stroke(); ax = x2; ay = y2; }
      inkLine(2); for (let r2 = 0; r2 < 4; r2++) { hx.beginPath(); hx.moveTo(ax, ay); hx.quadraticCurveTo(ax + Math.cos(aa + r2) * 8, ay + Math.sin(aa + r2) * 8, ax + Math.cos(aa + r2 * .4 - .6 + Math.sin(ph * 4)) * 14, ay + Math.sin(aa + r2 * .4 - .6) * 14); hx.stroke(); } }
    hx.save(); hx.translate(x, y); hx.rotate(a + Math.PI / 2); face6(0, 6, 26, 30, P, 0); inkLine(2); for (let r2 = 0; r2 < 5; r2++) { hx.beginPath(); hx.moveTo(-6 + r2 * 3, -10); hx.quadraticCurveTo(-10 + r2 * 5 + Math.sin(ph * 5 + r2) * 6, -20, -8 + r2 * 4 + Math.sin(ph * 3 + r2) * 8, -30); hx.stroke(); } hx.restore();
    hx.restore(); }
  sigY(HW - 30, HH - 34, 10, 1);
}
function mughead(P, hy, now, b) {   /* the mug with headphones: the spectrum sloshes inside it */
  gtSky("#efe8f6", "#e6dcf0"); const cx = HW / 2 + Math.sin(now * 2) * 8, cy = 120 + Math.abs(Math.sin(now * 4 + lvl.beats)) * -6 * (.3 + hy), tilt = Math.sin(now * 2) * .08;
  hx.save(); hx.translate(cx, cy); hx.rotate(tilt);
  inkLine(5); hx.beginPath(); hx.arc(0, -40, 96, Math.PI * 1.05, Math.PI * 1.95); hx.stroke();   /* headband */
  hx.fillStyle = "#f2efe8"; hx.beginPath(); hx.moveTo(-70, -40); hx.lineTo(70, -40); hx.lineTo(56, 80); hx.quadraticCurveTo(0, 96, -56, 80); hx.closePath(); hx.fill(); inkLine(4); hx.stroke();
  hx.fillStyle = "#3a2a3a"; hx.beginPath(); hx.ellipse(0, -40, 70, 18, 0, 0, 7); hx.fill(); hx.stroke();
  hx.save(); hx.beginPath(); hx.ellipse(0, -40, 66, 15, 0, 0, 7); hx.clip(); for (let k = 0; k < 18; k++) { const v = lvl.spec[k] || 0; hx.fillStyle = k % 2 ? GT_PU : GT_PK; hx.fillRect(-66 + k * 7.4, -26 - v * 30, 6, 30); } hx.restore();
  face6(14, 30, 80, 100, P, 0);
  for (const sd of [-1, 1]) { hx.fillStyle = "#4a4a52"; hx.beginPath(); hx.ellipse(sd * 78, -6, 18 + P * 3, 26 + P * 4, 0, 0, 7); hx.fill(); inkLine(3); hx.stroke(); if (sd < 0) { hx.strokeStyle = "#e8c35a"; hx.lineWidth = 3; hx.beginPath(); hx.moveTo(sd * 78 - 6, 4); hx.lineTo(sd * 78, -10); hx.lineTo(sd * 78 + 6, 4); hx.stroke(); } }
  hx.restore();
  for (let k = 0; k < 6; k++) { const p = (now * .5 + k / 6) % 1; hx.fillStyle = `rgba(138,106,216,${1 - p})`; const nx = 80 + k * 60 + Math.sin(p * 6) * 10, ny = 200 - p * 160; hx.beginPath(); hx.ellipse(nx, ny, 5, 4, -.4, 0, 7); hx.fill(); hx.fillRect(nx + 3, ny - 16, 2, 16); }
}
function ghosts(P, hy, now, b) {   /* pillar ghosts at a pastel sunset; eyes on the beat; a scrawl of runes */
  gtSky("#9aa8f0", "#ffc8e8"); const sy = 176; hx.fillStyle = "#fff4f8"; hx.beginPath(); hx.arc(330, sy, 46 + b * 8, Math.PI, 0); hx.fill(); hx.setLineDash([2, 4]); inkLine(2); hx.beginPath(); hx.arc(330, sy, 50 + b * 8, Math.PI, 0); hx.stroke(); hx.setLineDash([]);
  hx.fillStyle = "#a8f0ee"; hx.fillRect(0, sy, HW, HH - sy); inkLine(2); hx.beginPath(); hx.moveTo(0, sy); hx.lineTo(HW, sy); hx.stroke();
  const G = [[40, 80, 1], [110, 60, 1.25], [200, 96, .8], [420, 70, 1.1]];
  G.forEach(([x, top, sc], k) => { const bob = Math.sin(now * 1.5 + k) * 3, h = HH - top; hx.fillStyle = "#ece8f6"; hx.beginPath(); hx.moveTo(x - 22 * sc, HH + 4); hx.lineTo(x - 18 * sc, top + 40 * sc + bob); hx.arc(x, top + 26 * sc + bob, 24 * sc, Math.PI * .85, Math.PI * .15); hx.lineTo(x + 22 * sc, HH + 4); hx.fill(); inkLine(3); hx.stroke();
    const on = (lvl.beats + k) % 4 === 0, er = (6 + (on ? P * 4 : 0)) * sc; for (const sd of [-1, 1]) { hx.fillStyle = on ? "#e8fffd" : "#b8f4f0"; hx.beginPath(); hx.ellipse(x + sd * 9 * sc, top + 26 * sc + bob, er, er * 1.2, 0, 0, 7); hx.fill(); inkLine(2); hx.stroke(); } });
  inkLine(4); const R = rng(hdVar), prog = ((lvl.beats % 16) + P) / 16; let x = 250, y = 30; hx.beginPath(); hx.moveTo(x, y); for (let k = 0; k < 9 * prog; k++) { x += 10 + R() * 18; y = 20 + R() * 50; hx.lineTo(x, y); } hx.stroke();
}
function cube(P, hy, now, b) {   /* a melting cube of liquid colour, hanging in the air, dripping */
  gtSky("#f6eee4", "#efe4f4"); const cx = HW / 2, cy = 90, s2 = 54 + b * 6, ry = now * .5, rx = .5;
  for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283; hx.strokeStyle = GT_INK; hx.lineWidth = 2; hx.globalAlpha = .3 + P * .5; hx.beginPath(); hx.moveTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90); hx.lineTo(cx + Math.cos(a) * (104 + P * 12), cy + Math.sin(a) * (104 + P * 12)); hx.stroke(); } hx.globalAlpha = 1;
  const V = []; for (const X of [-1, 1]) for (const Y of [-1, 1]) for (const Z of [-1, 1]) { const x1 = X * Math.cos(ry) + Z * Math.sin(ry), z1 = -X * Math.sin(ry) + Z * Math.cos(ry), y1 = Y * Math.cos(rx) - z1 * Math.sin(rx), z2 = Y * Math.sin(rx) + z1 * Math.cos(rx); V.push([cx + x1 * s2, cy + y1 * s2, z2]); }
  const F = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]].map(f => [f, f.reduce((a2, i) => a2 + V[i][2], 0)]).sort((p, q) => p[1] - q[1]);
  F.forEach(([f], k) => { hx.save(); hx.beginPath(); f.forEach((i, j) => j ? hx.lineTo(V[i][0], V[i][1]) : hx.moveTo(V[i][0], V[i][1])); hx.closePath(); hx.clip();
    for (let y = 0; y < 18; y++) { hx.strokeStyle = ["#ff5a8a", "#ffb84a", "#5ad8c8", "#6a5ad8", "#ff8ac8"][(y + k + (now * 2 | 0)) % 5]; hx.lineWidth = 7; hx.beginPath(); for (let x = cx - 90; x < cx + 90; x += 6) hx.lineTo(x, cy - 80 + y * 9 + Math.sin(x * .06 + now * 2 + y + k) * 8 * (1 + b)); hx.stroke(); } hx.restore();
    hx.beginPath(); f.forEach((i, j) => j ? hx.lineTo(V[i][0], V[i][1]) : hx.moveTo(V[i][0], V[i][1])); hx.closePath(); inkLine(3); hx.stroke(); });
  const low = Math.max(...V.map(v => v[1])); for (let k = 0; k < 7; k++) { const x = cx - 40 + k * 13, L = 10 + ((now * 30 + k * 23) % 60) * (.4 + hy * .6); hx.fillStyle = ["#ffb84a", "#ff8ac8", "#6a5ad8"][k % 3]; hx.beginPath(); hx.roundRect(x - 3, low - 6, 6, L, 3); hx.fill(); hx.beginPath(); hx.arc(x, low + L + 6 + P * 8, 3, 0, 7); hx.fill(); }
  for (const [x, sc] of [[50, 1], [430, .8]]) { hx.fillStyle = "#ffb0c8"; hx.beginPath(); hx.ellipse(x, 186, 34 * sc, 16 * sc, 0, Math.PI, 0); hx.fill(); inkLine(2); hx.stroke(); hx.fillStyle = GT_CRM; hx.fillRect(x - 6 * sc, 186, 12 * sc, 30); hx.strokeRect(x - 6 * sc, 186, 12 * sc, 30); }
}
function resonator(P, hy, now, b) {   /* a clean technical sheet: a resonator with standing waves; the mode number follows the music */
  hx.fillStyle = "#f8f8fa"; hx.fillRect(0, 0, HW, HH); hx.strokeStyle = "#c8ccd8"; hx.lineWidth = 1; hx.strokeRect(6, 6, HW - 12, HH - 12);
  hx.font = "22px VT323, monospace"; hx.fillStyle = "#14141c"; hx.fillText("HWR-1  HARMONIC WAVEFIELD RESONATOR", 16, 30); hx.font = "13px VT323, monospace"; hx.fillText("CONTROLLED INTERFERENCE / MODAL RESONANCE", 16, 44);
  hx.beginPath(); hx.arc(HW - 34, 30, 16, 0, 7); hx.strokeStyle = "#14141c"; hx.lineWidth = 2.5; hx.stroke(); hx.save(); hx.strokeStyle = "#14141c"; sigY(HW - 34, 24, 8, 1); hx.restore();
  const x0 = 60, x1 = HW - 60, yc = 112, n = 1 + (lvl.beats >> 2) % 6; hx.fillStyle = "#e6e8ee"; hx.fillRect(x0 - 20, yc - 40, x1 - x0 + 40, 80); hx.strokeStyle = "#5a5e6a"; hx.lineWidth = 2; hx.strokeRect(x0 - 20, yc - 40, x1 - x0 + 40, 80);
  for (let k = 0; k < 9; k++) { const A = (30 - k * 3) * (.3 + hy * .7) * Math.cos(now * 6 + k * .2) * (1 + P * .3); hx.strokeStyle = `rgba(40,120,240,${.25 + k * .07})`; hx.lineWidth = 1.5; hx.beginPath(); for (let x = x0; x <= x1; x += 3) hx.lineTo(x, yc + Math.sin((x - x0) / (x1 - x0) * Math.PI * n) * A); hx.stroke(); }
  hx.font = "13px VT323, monospace"; hx.fillStyle = "#14141c"; hx.fillText("n = " + n, x0, yc + 56); hx.fillText("f = n v / 2L", x0 + 60, yc + 56); hx.fillText("Q = " + (50 + hy * 950 | 0), x0 + 170, yc + 56);
  for (let k = 0; k < 3; k++) { const fx2 = 120 + k * 120, hgt = 24 + (lvl.spec[k * 5 + 2] || 0) * 30; hx.strokeStyle = "#2a78f0"; hx.lineWidth = 2; hx.beginPath(); for (let x = -40; x <= 40; x += 2) hx.lineTo(fx2 + x, 206 - hgt / (1 + (x / 6) ** 2)); hx.stroke(); }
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
function peek(P, hy, now, b) {   /* faces with four eyes peek into the frame, holding the edges; they shout on the beat */
  hx.fillStyle = "#fbfaf6"; hx.fillRect(0, 0, HW, HH); inkLine(4); hx.strokeRect(70, 16, HW - 140, HH - 32);
  const P2 = [[120, 60, -1.4, 1.1], [HW - 110, 40, 3.14, .8], [HW - 130, 150, 3.14, .6], [HW / 2, HH - 30, 0, 1]];
  P2.forEach(([x, y, rot, sc], k) => { const out = .5 + .5 * Math.sin(now * 1.2 + k * 1.7), sh = (lvl.beats + k) % 4 === 0 ? P : 0; hx.save(); hx.translate(x, y); hx.rotate(rot); hx.scale(sc, sc); hx.translate(0, 30 - out * 30);
    hx.fillStyle = "#fbfaf6"; hx.beginPath(); hx.ellipse(0, 0, 46, 54, 0, 0, 7); hx.fill(); inkLine(3); hx.stroke(); hx.fillStyle = GT_INK; hx.beginPath(); hx.ellipse(0, -46, 40, 16, 0, Math.PI, 0); hx.fill();
    for (const sd of [-1, 1]) { hx.fillStyle = "#fff"; hx.beginPath(); hx.ellipse(sd * 16, -12, 12, 15, 0, 0, 7); hx.fill(); inkLine(2.5); hx.stroke(); hx.fillStyle = GT_INK; for (let d2 = -1; d2 <= 1; d2++) { hx.beginPath(); hx.arc(sd * 16 + d2 * 4, -12, 1.8, 0, 7); hx.fill(); } }
    hx.fillStyle = GT_INK; hx.beginPath(); hx.ellipse(0, 22, 16, 6 + sh * 12, 0, 0, 7); hx.fill(); hx.fillStyle = "#fff"; for (let t2 = -2; t2 <= 2; t2++) hx.fillRect(t2 * 6 - 2, 16, 4, 4);
    for (const sd of [-1, 1]) { hx.fillStyle = "#fbfaf6"; hx.fillRect(sd * 56 - 8, -6, 16, 26); inkLine(2.5); hx.strokeRect(sd * 56 - 8, -6, 16, 26); hx.fillStyle = "#8ad8e8"; for (let f2 = 0; f2 < 3; f2++) hx.fillRect(sd * 56 - 7 + f2 * 5, -10, 4, 6); }
    hx.restore(); });
}

  return { W: HW, H: HH, scenes: { smiley, tubeman, mughead, ghosts, cube, resonator, peek, koi },
    hot: ["smiley", "tubeman", "peek", "cube", "koi"], first: "smiley",
    bind(ctx, variant, S) { hx = ctx; hdVar = variant; lvl.beats = S.beat; lvl.bass = S.bass; if (S.spec) lvl.spec = S.spec; } };
}
