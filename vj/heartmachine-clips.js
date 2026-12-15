// Heart Machine clip set — ported verbatim from the NOTHING REALLY MATTRESS game (Brack Box video wall, v48–v58).
// Worn black paper, cream line art, one loud accent colour per pass: the caged heart, the F1-style horn rig, the sigil chip,
// chrome mycelium, the chrome star, sigils, hex plates, the twisting triangles, the cyborg octopus, the spec-sheet grid.
// The original code reads a few globals (hx = the 2D context, HW/HH, hdVar = clip variant, lvl = beats/bass/spectrum, rng); this wrapper supplies them.
export function HeartMachineClips() {
  const HW = 480, HH = 216; let hx = null, hdVar = 1; const lvl = { beats: 0, spec: new Float32Array(18), bass: 0 };
  const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  // game helpers the set calls: the HUD font writer, and the live-waveform tap (no tap here, so wave() falls back to its bass sine)
  const hudText = (m, x, y, sz, c) => { hx.font = (sz || 12) + "px VT323, monospace"; hx.fillStyle = c || "#cfcfe0"; hx.fillText(m, x, y); };
  const curSlot = () => null, anL = null, td = null;
  /* ---------- original game source (NRM v58 lines 1361-1519) ---------- */
/* ===== HEART MACHINE (tape 5): worn black paper, cream line art, one loud accent colour per pass. Exploded horn-loaded speaker blueprints,
   triangle-and-eye sigils, moon phases, waveforms, torn collage, a cyborg octopus in a triangle. All drawn here, made up for this game. ===== */
const HM_ACC = ["#ffd21e", "#e81c1c", "#ff5a1a", "#e81c1c", "#ffd21e"]   /* Dec 2026: Clint's hard pass, blood red / acid yellow / rust only */, HM_CR = "#e8e0cc";
const hmAcc = () => HM_ACC[hdVar % HM_ACC.length];
function hmPaper() { hx.fillStyle = "#0e0d0c"; hx.fillRect(0, 0, HW, HH); const R = rng(hdVar * 7); hx.fillStyle = "rgba(232,224,204,.05)"; for (let k = 0; k < 40; k++) hx.fillRect(R() * HW, R() * HH, 2 + R() * 60, 1);
  hx.strokeStyle = "rgba(232,224,204,.06)"; hx.lineWidth = 1; for (let x = 0; x < HW; x += 16) { hx.beginPath(); hx.moveTo(x + .5, 0); hx.lineTo(x + .5, HH); hx.stroke(); } for (let y = 0; y < HH; y += 16) { hx.beginPath(); hx.moveTo(0, y + .5); hx.lineTo(HW, y + .5); hx.stroke(); } }
function hmWear() { const R = rng(hdVar * 3 + 1); hx.fillStyle = "#0e0d0c"; for (let k = 0; k < 30; k++) { const e = R() * 4 | 0, t = R(); const x = e === 0 ? 0 : e === 1 ? HW : t * HW, y = e === 2 ? 0 : e === 3 ? HH : t * HH; hx.beginPath(); hx.arc(x, y, 3 + R() * 9, 0, 7); hx.fill(); }
  hx.fillStyle = "rgba(232,224,204,.08)"; for (let k = 0; k < 200; k++) hx.fillRect(R() * HW, R() * HH, 1, 1); }
function moons(x, y, n, r2, sp) { for (let k = 0; k < n; k++) { const cx = x + k * sp, ph = ((k + (lvl.beats >> 1)) % n) / (n - 1); hx.strokeStyle = HM_CR; hx.lineWidth = 1; hx.beginPath(); hx.arc(cx, y, r2, 0, 7); hx.stroke(); hx.fillStyle = HM_CR; hx.beginPath(); hx.arc(cx, y, r2, -Math.PI / 2, Math.PI / 2); hx.ellipse(cx, y, r2 * Math.abs(1 - ph * 2), r2, 0, Math.PI / 2, -Math.PI / 2, ph > .5); hx.fill(); } }
function wave(y, h, col) { const L = curSlot(); if (anL && !(L && L.el)) anL.getFloatTimeDomainData(td); hx.strokeStyle = col; hx.lineWidth = 1.5; hx.beginPath(); for (let x = 0; x < HW; x += 2) { const v = anL && !(L && L.el) ? (td[x * 2] || 0) : Math.sin(x * .2 + performance.now() / 100) * lvl.bass * .3; hx.lineTo(x, y + v * h); } hx.stroke(); }
function hmLabel(t, x, y, tx, ty) { hx.strokeStyle = HM_CR; hx.lineWidth = 1; hx.beginPath(); hx.moveTo(x, y); hx.lineTo(tx, ty); hx.stroke(); hx.fillStyle = HM_CR; hx.beginPath(); hx.arc(x, y, 1.8, 0, 7); hx.fill(); hudText(t, tx + (tx > x ? 3 : -t.length * 5.2 - 3), ty + 3, 11, HM_CR); }
function f1Cab(x, y, w, h, P) {   /* a horn-loaded cabinet: square HF horn on top, folded LF horn below, birch edges, two ports, seen a little from the side */
  const d = w * .32, dy = -d * .45, hh = h * .44;
  hx.fillStyle = "#24201b"; hx.beginPath(); hx.moveTo(x + w, y); hx.lineTo(x + w + d, y + dy); hx.lineTo(x + w + d, y + h + dy); hx.lineTo(x + w, y + h); hx.closePath(); hx.fill();   /* side */
  hx.fillStyle = "#3a332a"; hx.beginPath(); hx.moveTo(x, y); hx.lineTo(x + d, y + dy); hx.lineTo(x + w + d, y + dy); hx.lineTo(x + w, y); hx.closePath(); hx.fill();   /* top */
  hx.strokeStyle = "rgba(201,168,120,.35)"; hx.lineWidth = 1; for (let k = 1; k < 9; k++) { const t = k / 9; hx.beginPath(); hx.moveTo(x + w + d * t, y + dy * t); hx.lineTo(x + w + d * t, y + h + dy * t); hx.stroke(); }   /* braces seen through the side */
  hx.fillStyle = "#c9a878"; hx.fillRect(x, y, w, h); hx.fillStyle = "#14110e"; hx.fillRect(x + 4, y + 4, w - 8, h - 8);   /* birch frame */
  hx.strokeStyle = "rgba(90,60,30,.6)"; for (let k = 1; k < 4; k++) { hx.strokeRect(x + k, y + k, w - k * 2, h - k * 2); }
  const mx = x + 6, my = y + 6, mw = w - 12, mh = hh - 6, tx = x + w / 2 - 5, ty = y + 6 + mh / 2 - 4, tw = 10, th = 8;   /* the HF horn flare */
  const face = (pts, c) => { hx.fillStyle = c; hx.beginPath(); pts.forEach(([a, b2], k) => k ? hx.lineTo(a, b2) : hx.moveTo(a, b2)); hx.closePath(); hx.fill(); };
  face([[mx, my], [mx + mw, my], [tx + tw, ty], [tx, ty]], "#8a7e6a"); face([[mx, my + mh], [mx + mw, my + mh], [tx + tw, ty + th], [tx, ty + th]], "#2a251f"); face([[mx, my], [tx, ty], [tx, ty + th], [mx, my + mh]], "#5a5044"); face([[mx + mw, my], [tx + tw, ty], [tx + tw, ty + th], [mx + mw, my + mh]], "#40382f");
  hx.strokeStyle = "rgba(232,224,204,.25)"; for (let k = 1; k < 6; k++) { const t = k / 6; hx.strokeRect(mx + (tx - mx) * t, my + (ty - my) * t, mw + (tw - mw) * t, mh + (th - mh) * t); }
  hx.fillStyle = "#000"; hx.fillRect(tx, ty, tw, th); hx.fillStyle = `rgba(255,255,255,${.2 + P * .6})`; hx.fillRect(tx + 3, ty + 2, tw - 6, th - 4);
  const ly = y + hh + 4, lh = h - hh - 26;   /* the LF folded horn: a wide mouth with the fold showing inside */
  hx.fillStyle = "#0a0907"; hx.fillRect(x + 6, ly, w - 12, lh); hx.strokeStyle = "#c9a878"; hx.lineWidth = 2; hx.strokeRect(x + 6, ly, w - 12, lh);
  hx.fillStyle = "#2a251f"; hx.beginPath(); hx.moveTo(x + 6, ly); hx.lineTo(x + w * .5, ly + lh * .55); hx.lineTo(x + w - 6, ly); hx.closePath(); hx.fill(); hx.strokeStyle = "#5a5044"; hx.lineWidth = 1.5; hx.beginPath(); hx.moveTo(x + 6, ly + lh); hx.lineTo(x + w * .5, ly + lh * .55); hx.lineTo(x + w - 6, ly + lh); hx.stroke();
  const pump = lvl.bass * 4; hx.fillStyle = "#3a332a"; hx.beginPath(); hx.ellipse(x + w * .5, ly + lh * .55, w * .16 + pump, lh * .16 + pump * .6, 0, 0, 7); hx.fill(); hx.fillStyle = "#14110e"; hx.beginPath(); hx.ellipse(x + w * .5, ly + lh * .55, w * .06, lh * .06, 0, 0, 7); hx.fill();
  for (const px of [x + w * .25, x + w * .75]) { hx.fillStyle = "#000"; hx.beginPath(); hx.roundRect(px - 9, y + h - 18, 18, 9, 4); hx.fill(); hx.strokeStyle = "#c9a878"; hx.lineWidth = 1.5; hx.stroke(); }   /* ports */
  hx.strokeStyle = HM_CR; hx.lineWidth = 1.2; hx.strokeRect(x, y, w, h);
}
function hmStack(P, hy, now, b) {   /* an exploded horn-loaded rig, drawn like a spec sheet. Parts slide out along the axis on the bass */
  hmPaper(); const A = hmAcc(), ex = 4 + b * 20 + P * 6;
  hx.fillStyle = A; hx.globalAlpha = .85; hx.beginPath(); hx.arc(108, 56, 50, 0, 7); hx.fill(); hx.globalAlpha = 1;
  f1Cab(70, 24, 84, 180, P);
  const ax = 120, ay = 64; hx.strokeStyle = A; hx.setLineDash([5, 4]); hx.lineWidth = 1; hx.beginPath(); hx.moveTo(ax, ay); hx.lineTo(HW - 16, ay); hx.stroke(); hx.beginPath(); hx.moveTo(112, 150); hx.lineTo(HW - 16, 150); hx.stroke(); hx.setLineDash([]);
  const wx = 196 + ex; hx.fillStyle = "#3a332a"; hx.beginPath(); hx.moveTo(wx, ay - 16); hx.lineTo(wx + 26, ay - 5); hx.lineTo(wx + 26, ay + 5); hx.lineTo(wx, ay + 16); hx.closePath(); hx.fill(); hx.strokeStyle = HM_CR; hx.lineWidth = 1.2; hx.stroke();   /* waveguide */
  const cdx = wx + 46 + ex; hx.fillStyle = "#5a5a60"; hx.fillRect(cdx, ay - 12, 26, 24); hx.fillStyle = "#8a8a92"; hx.beginPath(); hx.ellipse(cdx, ay, 5, 12, 0, 0, 7); hx.fill(); hx.beginPath(); hx.ellipse(cdx + 26, ay, 5, 12, 0, 0, 7); hx.fill(); hx.strokeStyle = HM_CR; hx.strokeRect(cdx, ay - 12, 26, 24);
  for (let k = 0; k < 4; k++) { hx.beginPath(); hx.moveTo(cdx + 5 + k * 5, ay - 12); hx.lineTo(cdx + 5 + k * 5, ay + 12); hx.stroke(); }   /* compression driver */
  const dx = 232 + ex * 1.6, dy2 = 150, R = 34; hx.fillStyle = "#1a1816"; hx.beginPath(); hx.ellipse(dx, dy2, R * .42, R, 0, 0, 7); hx.fill(); hx.strokeStyle = HM_CR; hx.lineWidth = 1.4; hx.stroke();   /* 15 inch driver: basket, surround, cone, cap, magnet */
  hx.beginPath(); hx.ellipse(dx, dy2, R * .38, R * .9, 0, 0, 7); hx.stroke(); const cg = hx.createRadialGradient(dx - 4, dy2 - 8, 2, dx, dy2, R * .9); cg.addColorStop(0, "#5a5048"); cg.addColorStop(1, "#14110e"); hx.fillStyle = cg; hx.beginPath(); hx.ellipse(dx, dy2, R * .34 * (1 + lvl.bass * .06), R * .82 * (1 + lvl.bass * .06), 0, 0, 7); hx.fill();
  hx.fillStyle = "#8a7e6a"; hx.beginPath(); hx.ellipse(dx, dy2, R * .1, R * .22, 0, 0, 7); hx.fill(); hx.fillStyle = "#3a3a40"; hx.fillRect(dx + 8, dy2 - 14, 18, 28); hx.strokeRect(dx + 8, dy2 - 14, 18, 28); hx.fillStyle = "#6a6a72"; hx.fillRect(dx + 26, dy2 - 9, 6, 18);
  const gx = 330 + ex * 2; hx.strokeStyle = HM_CR; hx.strokeRect(gx, 118, 16, 64); hx.fillStyle = HM_CR; for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { hx.beginPath(); hx.arc(gx + 5 + j * 6, 124 + i * 10, 1.4, 0, 7); hx.fill(); }   /* grille */
  hmLabel("HORN FLARE", 100, 40, 170, 20); hmLabel("WAVEGUIDE", wx + 12, ay - 12, wx + 20, 34); hmLabel("COMPRESSION DRIVER", cdx + 14, ay - 12, cdx + 30, 22);
  hmLabel("LF DRIVER 15 IN", dx, dy2 - R, dx + 16, 104); hmLabel("BIRCH, BRACED", 150, 180, 200, 198); hmLabel("BASS PORTS", 133, 192, 250, 210); hmLabel("GRILLE", gx + 8, 118, gx + 26, 104);
  hx.strokeStyle = A; hx.lineWidth = 1; hx.beginPath(); hx.moveTo(56, 24); hx.lineTo(56, 204); hx.moveTo(52, 24); hx.lineTo(60, 24); hx.moveTo(52, 204); hx.lineTo(60, 204); hx.stroke(); hx.save(); hx.translate(50, 140); hx.rotate(-Math.PI / 2); hudText("1310 MM", 0, 0, 11, A); hx.restore();
  hx.beginPath(); hx.moveTo(70, 212); hx.lineTo(154, 212); hx.stroke(); hudText("580 MM", 96, 210, 11, A);
  const fy = 34; hx.strokeStyle = HM_CR; hx.strokeRect(HW - 110, fy - 14, 96, 48); hudText("RESPONSE", HW - 106, fy - 3, 10, HM_CR); hx.strokeStyle = A; hx.lineWidth = 1.5; hx.beginPath(); for (let i = 0; i < 18; i++) hx.lineTo(HW - 106 + i * 5, fy + 28 - (lvl.spec[i] || 0) * 30); hx.stroke();
  moons(HW - 100, 82, 5, 4, 12); wave(HH - 4, 10, A); hmWear(); }
function hmHex(P, hy, now, b) {   /* a hexagon with an eye at its heart; the grid plates behind it are part of the same drawing */
  hmPaper(); const A = hmAcc(), cx = HW / 2, cy = HH / 2, R = 84 + P * 6;
  hx.strokeStyle = "rgba(232,224,204,.35)"; hx.lineWidth = 1; for (let k = 0; k < 4; k++) { const r2 = R + 20 + k * 22; hx.beginPath(); for (let j = 0; j < 6; j++) { const a = j / 6 * 6.283 + Math.PI / 6; hx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); } hx.closePath(); hx.stroke(); }
  for (let j = 0; j < 6; j++) { const a = j / 6 * 6.283 + Math.PI / 6, on = lvl.beats % 6 === j; hx.strokeStyle = on ? A : "rgba(232,224,204,.35)"; hx.lineWidth = on ? 3 : 1; hx.beginPath(); hx.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); hx.lineTo(cx + Math.cos(a) * 300, cy + Math.sin(a) * 300); hx.stroke(); }
  hx.fillStyle = A; for (const sd of [-1, 1]) { const bx = cx + sd * 150, n = 8; for (let i = 0; i < n; i++) { const v = lvl.spec[(i * 2 + (sd > 0 ? 1 : 0)) % 18] || 0; hx.fillRect(bx - 20, 40 + i * 18, 40 * v, 10); } }
  hx.save(); hx.translate(cx, cy); hx.rotate(Math.sin(now * .3) * .1); hx.strokeStyle = HM_CR;
  for (const [rr, lw] of [[R, 6], [R - 12, 2]]) { hx.lineWidth = lw; hx.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + Math.PI / 6; hx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } hx.closePath(); hx.stroke(); }
  for (let k = 0; k < 48; k++) { const a = k / 48 * 6.283; hx.lineWidth = 1; hx.beginPath(); hx.moveTo(Math.cos(a) * 22, Math.sin(a) * 22); hx.lineTo(Math.cos(a) * (R - 16) * (.8 + (k % 2) * .2), Math.sin(a) * (R - 16) * (.8 + (k % 2) * .2)); hx.stroke(); }
  hx.fillStyle = "#0e0d0c"; hx.beginPath(); hx.moveTo(0, -38); hx.lineTo(34, 22); hx.lineTo(-34, 22); hx.closePath(); hx.fill(); hx.lineWidth = 3; hx.stroke();
  hx.fillStyle = HM_CR; hx.beginPath(); hx.ellipse(0, 4, 14, 7 + P * 3, 0, 0, 7); hx.fill(); hx.fillStyle = A; hx.beginPath(); hx.arc(0, 4, 4 + P * 2, 0, 7); hx.fill(); hx.restore();
  wave(HH - 22, 26, HM_CR); moons(cx - 48, 16, 6, 5, 18); hmWear(); }
function hmCollage(P, hy, now, b) {   /* a spec sheet of six plates on one grid; plates fill in one per beat, each with a header bar and a figure number */
  hmPaper(); const A = hmAcc(), cols = 3, rows = 2, gx = 12, gy = 14, pw = (HW - gx * (cols + 1)) / cols, ph = (HH - 30 - gy * (rows + 1)) / rows, on = lvl.beats % 7;
  const NM = ["SPECTRUM", "REEL", "EYE", "WAVE", "GRID", "PHASE"];
  hx.strokeStyle = HM_CR; hx.lineWidth = 1; hx.strokeRect(6, 6, HW - 12, HH - 12); hudText("FIG. 1-6  //  HEART MACHINE", 12, HH - 12, 11, HM_CR);
  for (let k = 0; k < 6; k++) { const x = gx + (k % cols) * (pw + gx), y = gy + (k / cols | 0) * (ph + gy), lit = k < on || k === on && P > .2, hot = k === (lvl.beats % 6);
    hx.strokeStyle = HM_CR; hx.lineWidth = 1.2; hx.strokeRect(x, y, pw, ph); hx.fillStyle = hot ? A : "#2a251f"; hx.fillRect(x, y, pw, 12); hudText((k + 1) + "  " + NM[k], x + 4, y + 9, 10, hot ? "#0e0d0c" : HM_CR);
    if (!lit) continue; hx.save(); hx.beginPath(); hx.rect(x + 1, y + 13, pw - 2, ph - 14); hx.clip(); const cx = x + pw / 2, cy = y + 13 + (ph - 13) / 2; hx.strokeStyle = HM_CR; hx.fillStyle = HM_CR;
    if (k === 0) for (let i = 0; i < 18; i++) { const v = lvl.spec[i] || 0; hx.fillStyle = i % 4 ? HM_CR : A; hx.fillRect(x + 6 + i * (pw - 12) / 18, y + ph - 4 - v * (ph - 22), (pw - 12) / 18 - 2, v * (ph - 22)); }
    else if (k === 1) { hx.save(); hx.translate(cx, cy); hx.rotate(now * (1 + hy * 3)); for (let i = 0; i < 3; i++) { hx.rotate(2.094); hx.beginPath(); hx.moveTo(0, 0); hx.arc(0, 0, ph * .36, 0, .9); hx.closePath(); hx.fill(); } hx.restore(); hx.beginPath(); hx.arc(cx, cy, ph * .38, 0, 7); hx.stroke(); }
    else if (k === 2) { hx.beginPath(); hx.ellipse(cx, cy, pw * .3, ph * .2 * (.5 + P * .5), 0, 0, 7); hx.stroke(); hx.beginPath(); hx.arc(cx, cy, ph * .12, 0, 7); hx.fill(); hx.fillStyle = A; hx.beginPath(); hx.arc(cx, cy, ph * .05 + P * 3, 0, 7); hx.fill(); }
    else if (k === 3) wave(cy, ph * .5, A);
    else if (k === 4) { for (let i = 0; i < 10; i++) { hx.beginPath(); hx.moveTo(x, y + 13 + i * 8); hx.lineTo(x + pw, y + 13 + i * 8 + Math.sin(now * 2 + i) * 6 * b); hx.stroke(); } }
    else moons(x + 14, cy, 5, 7, (pw - 28) / 4);
    hx.restore(); }
  hmWear(); }
function chromeGrad(x0, y0, x1, y1) { const g2 = hx.createLinearGradient(x0, y0, x1, y1); g2.addColorStop(0, "#f4f4f8"); g2.addColorStop(.25, "#6a6a74"); g2.addColorStop(.5, "#e8e8f0"); g2.addColorStop(.75, "#2a2a30"); g2.addColorStop(1, "#c8c8d0"); return g2; }
function heartPath(cx, cy, s2) { hx.beginPath(); hx.moveTo(cx, cy + s2 * .9); hx.bezierCurveTo(cx - s2 * 1.3, cy + s2 * .1, cx - s2 * .9, cy - s2 * .9, cx - s2 * .1, cy - s2 * .55); hx.quadraticCurveTo(cx, cy - s2 * .5, cx + s2 * .15, cy - s2 * .6); hx.bezierCurveTo(cx + s2 * .9, cy - s2 * .95, cx + s2 * 1.25, cy + s2 * .05, cx, cy + s2 * .9); hx.closePath(); }
function hmHeart(P, hy, now, b) {   /* THE heart machine: a red heart clamped in a chrome and glass cage, beating on the kick, fed by tubes */
  hx.fillStyle = "#050505"; hx.fillRect(0, 0, HW, HH); const cx = HW / 2, cy = 108, beat = 1 + P * .12 + lvl.bass * .05, chrome = hdVar % 4 === 3;
  const glow = hx.createRadialGradient(cx, cy, 10, cx, cy, 170); glow.addColorStop(0, `rgba(255,30,30,${chrome ? .1 : .25 + P * .35})`); glow.addColorStop(1, "rgba(0,0,0,0)"); hx.fillStyle = glow; hx.fillRect(0, 0, HW, HH);
  hx.lineCap = "round"; for (const [x0, c] of [[cx - 30, "#b01818"], [cx - 8, "#d02020"], [cx + 18, "#8a1010"], [cx + 40, "#6a6a74"]]) { hx.strokeStyle = c; hx.lineWidth = 6; hx.beginPath(); hx.moveTo(x0, 0); hx.bezierCurveTo(x0, 30, x0 + (x0 - cx) * .5, 40, cx + (x0 - cx) * .4, cy - 46); hx.stroke(); hx.strokeStyle = "rgba(255,255,255,.3)"; hx.lineWidth = 1.5; hx.stroke(); }
  hx.save(); hx.translate(cx, cy); hx.scale(beat, beat); hx.translate(-cx, -cy);
  heartPath(cx, cy, 62); if (chrome) hx.fillStyle = chromeGrad(cx - 60, cy - 60, cx + 60, cy + 60); else { const hg = hx.createRadialGradient(cx - 18, cy - 20, 4, cx, cy, 80); hg.addColorStop(0, "#ff8a7a"); hg.addColorStop(.4, "#d01a1a"); hg.addColorStop(1, "#3a0404"); hx.fillStyle = hg; } hx.fill();
  hx.strokeStyle = chrome ? "rgba(40,40,48,.8)" : `rgba(255,${60 + P * 70 | 0},${50 + P * 50 | 0},.7)`; hx.lineWidth = 1.4; const R = rng(hdVar);   /* veins or circuit traces */
  for (let k = 0; k < 9; k++) { let x = cx + (R() - .5) * 50, y = cy - 30 + R() * 20; hx.beginPath(); hx.moveTo(x, y); for (let j = 0; j < 5; j++) { if (chrome) { if (j % 2) y += 10; else x += (R() - .5) * 24; } else { x += (R() - .5) * 18; y += 8 + R() * 6; } hx.lineTo(x, y); } hx.stroke(); }
  if (chrome) { hx.fillStyle = "#1a1a20"; hx.fillRect(cx + 10, cy - 6, 18, 18); hx.strokeStyle = "#c8c8d0"; hx.strokeRect(cx + 10, cy - 6, 18, 18); }
  hx.restore();
  hx.fillStyle = chromeGrad(0, cy - 10, 0, cy + 10); for (const sd of [-1, 1]) { const x0 = cx + sd * (64 * beat + 4); hx.fillRect(sd < 0 ? x0 - 60 : x0, cy - 7, 60, 14); hx.fillRect(sd < 0 ? x0 - 8 : x0, cy - 16, 8, 32); hx.fillStyle = "#2a2a30"; for (let k = 0; k < 3; k++) hx.fillRect(sd < 0 ? x0 - 50 + k * 14 : x0 + 14 + k * 14, cy - 7, 3, 14); hx.fillStyle = chromeGrad(0, cy - 10, 0, cy + 10); }   /* clamps */
  hx.fillStyle = chromeGrad(cx - 50, 0, cx + 50, 0); hx.fillRect(cx - 50, 184, 100, 10); hx.fillRect(cx - 8, cy + 56, 16, 184 - cy - 56); hx.fillStyle = `rgba(255,40,40,${chrome ? .3 : .6 + P * .4})`; hx.fillRect(cx - 48, 186, 96, 3);
  hx.strokeStyle = "rgba(220,230,255,.35)"; hx.lineWidth = 2; hx.strokeRect(cx - 130, 14, 260, 186); hx.fillStyle = "rgba(200,220,255,.04)"; hx.fillRect(cx - 130, 14, 260, 186);   /* the glass box */
  hx.fillStyle = chromeGrad(0, 0, 20, 20); for (const [x, y] of [[cx - 136, 8], [cx + 122, 8], [cx - 136, 190], [cx + 122, 190]]) hx.fillRect(x, y, 14, 16);
  hx.strokeStyle = "rgba(255,255,255,.25)"; hx.lineWidth = 6; hx.beginPath(); hx.moveTo(cx - 110, 30); hx.lineTo(cx - 70, 190); hx.stroke();
  hx.strokeStyle = `rgba(255,60,60,${.4 + P * .6})`; hx.lineWidth = 1.5; hx.beginPath(); for (let x = 0; x < 120; x++) { const t = ((x / 120 + now * .6) % 1), v = t > .45 && t < .5 ? -18 : t > .5 && t < .53 ? 22 : t > .53 && t < .56 ? -6 : 0; hx.lineTo(HW - 130 + x, 200 + v * (.4 + P)); } hx.stroke();   /* ECG */
}
function chipBody(cx, cy, S, P) { hx.fillStyle = "#0a0a0c"; hx.fillRect(cx - S, cy - S, S * 2, S * 2); hx.fillStyle = chromeGrad(cx - S, cy - S, cx + S, cy + S); for (let k = 0; k < 16; k++) { const t = -S + 6 + k * (S * 2 - 12) / 15; hx.fillRect(cx + t - 1.5, cy - S - 8, 3, 8); hx.fillRect(cx + t - 1.5, cy + S, 3, 8); hx.fillRect(cx - S - 8, cy + t - 1.5, 8, 3); hx.fillRect(cx + S, cy + t - 1.5, 8, 3); }
  hx.fillStyle = "#1a1a1e"; hx.fillRect(cx - S + 6, cy - S + 6, S * 2 - 12, S * 2 - 12); hx.strokeStyle = "#3a3a42"; hx.lineWidth = 1; hx.strokeRect(cx - S + 6, cy - S + 6, S * 2 - 12, S * 2 - 12); }
function hmChip(P, hy, now, b) {   /* a CPU with a sigil engraved in it; traces light up outward on the beat; on a drop it cracks and glows blue */
  const conc = hdVar % 3 === 1; hx.fillStyle = conc ? "#bdbab2" : "#060607"; hx.fillRect(0, 0, HW, HH);
  if (conc) { const R = rng(hdVar); hx.fillStyle = "rgba(0,0,0,.12)"; for (let k = 0; k < 300; k++) hx.fillRect(R() * HW, R() * HH, 1 + R() * 3, 1); hx.fillStyle = "#e8c020"; hx.fillRect(300, 0, 14, HH); }
  const cx = HW / 2, cy = HH / 2, S = 52, cracked = performance.now() - lvl.lastDrop < 9000;
  const R = rng(hdVar * 5), on = lvl.beats % 4; hx.lineWidth = 1.4;
  for (let k = 0; k < 28; k++) { const side = k % 4, t = (R() - .5) * S * 1.6; let x = side === 0 ? cx + t : side === 1 ? cx + S + 8 : side === 2 ? cx + t : cx - S - 8, y = side === 0 ? cy - S - 8 : side === 1 ? cy + t : side === 2 ? cy + S + 8 : cy + t;
    const lit = side === on && P > .2; hx.strokeStyle = lit ? (conc ? "#000" : "#e8e8f0") : conc ? "rgba(0,0,0,.35)" : "#2a2a30"; hx.beginPath(); hx.moveTo(x, y); const L = 30 + R() * 90, dx = side === 1 ? 1 : side === 3 ? -1 : 0, dy = side === 0 ? -1 : side === 2 ? 1 : 0;
    x += dx * L * .5; y += dy * L * .5; hx.lineTo(x, y); const dg = R() < .5 ? 1 : -1; x += (dx ? 0 : dg * 16) + dx * 16; y += (dy ? 0 : dg * 16) + dy * 16; hx.lineTo(x, y); x += dx * L * .5; y += dy * L * .5; hx.lineTo(x, y); hx.stroke(); hx.beginPath(); hx.arc(x, y, 2, 0, 7); hx.stroke(); }
  chipBody(cx, cy, S, P);
  hx.strokeStyle = `rgba(200,200,210,${.5 + P * .5})`; hx.lineWidth = 2; hx.beginPath(); hx.arc(cx, cy, 30, 0, 7); hx.stroke(); hx.beginPath(); for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * 2.094; hx.lineTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26); } hx.closePath(); hx.stroke(); hx.beginPath(); hx.arc(cx, cy + 3, 9, 0, 7); hx.stroke();
  if (conc) { hx.fillStyle = "#e8c020"; hx.fillRect(cx + 26, cy - 40, 10, 10); }
  if (cracked) { const gl = hx.createRadialGradient(cx + 10, cy, 2, cx + 10, cy, 60); gl.addColorStop(0, "rgba(80,160,255,.9)"); gl.addColorStop(1, "rgba(40,80,255,0)"); hx.fillStyle = gl; hx.fillRect(cx - S, cy - S, S * 2, S * 2);
    const C = rng(lvl.lastDrop | 0); hx.strokeStyle = "#e8f0ff"; hx.lineWidth = 1.2; for (let k = 0; k < 6; k++) { let x = cx + (C() - .5) * 20, y = cy + (C() - .5) * 20; hx.beginPath(); hx.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (C() - .5) * 60; y += (C() - .5) * 60; hx.lineTo(x, y); } hx.stroke(); } }
}
function hmMyco(P, hy, now, b) {   /* chrome mycelium grown symmetric around a chip; mushrooms on the tips; signals run out along the strands */
  hx.fillStyle = "#050505"; hx.fillRect(0, 0, HW, HH); const cx = HW / 2, cy = 96, R = rng(hdVar * 9), segs = [], tips = [];
  const grow = (x, y, a, L, w, d) => { const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L; segs.push([x, y, x2, y2, w, d]); if (d > 0) { const n = 1 + (R() < .55); for (let k = 0; k < n; k++) grow(x2, y2, a + (R() - .5) * 1.2, L * (.72 + R() * .2), w * .7, d - 1); } else tips.push([x2, y2, a]); };
  for (let k = 0; k < 4; k++) grow(cx + 14, cy, -1.2 + k * .8 + (R() - .5) * .2, 34, 5, 4);
  const pulse = (now * (1 + hy * 2)) % 1;
  for (const sd of [1, -1]) { hx.save(); hx.translate(cx, 0); hx.scale(sd, 1); hx.translate(-cx, 0); hx.lineCap = "round";
    for (const [x1, y1, x2, y2, w, d] of segs) { hx.strokeStyle = "#3a3a42"; hx.lineWidth = w + 2; hx.beginPath(); hx.moveTo(x1, y1); hx.quadraticCurveTo((x1 + x2) / 2 + 6, (y1 + y2) / 2 - 6, x2, y2); hx.stroke(); hx.strokeStyle = "#d8d8e0"; hx.lineWidth = w * .6; hx.stroke();
      const lvlD = 4 - d, on = Math.abs(lvlD / 5 - pulse) < .12 && hy > .3; if (on) { hx.fillStyle = "#fff"; hx.shadowColor = "#fff"; hx.shadowBlur = 8; hx.beginPath(); hx.arc(x2, y2, 2 + P * 2, 0, 7); hx.fill(); hx.shadowBlur = 0; } }
    for (const [x, y, a] of tips) { if (R() < .45) { hx.fillStyle = "#c8c8d0"; hx.beginPath(); hx.ellipse(x, y - 4, 8 + P * 2, 4, 0, Math.PI, 0); hx.fill(); hx.fillStyle = "#6a6a72"; hx.fillRect(x - 1, y - 4, 2, 6); } else { hx.strokeStyle = "#9a9aa4"; hx.lineWidth = 1; hx.beginPath(); hx.arc(x, y, 3, 0, 7); hx.stroke(); } }
    hx.restore(); }
  hx.strokeStyle = "#c8c8d0"; hx.lineWidth = 6; hx.beginPath(); hx.moveTo(cx, cy + 20); hx.bezierCurveTo(cx - 10, cy + 60, cx + 10, cy + 90, cx, HH); hx.stroke(); hx.lineWidth = 4; hx.beginPath(); hx.moveTo(cx, 6); hx.lineTo(cx, cy - 20); hx.stroke();
  chipBody(cx, cy, 16, P); hx.fillStyle = `rgba(255,255,255,${.2 + P * .6})`; hx.fillRect(cx - 4, cy - 4, 8, 8);
}
function hmStar(P, hy, now, b) {   /* a liquid chrome four-point star with holes, turning; the points stretch on the kick */
  hx.fillStyle = "#040404"; hx.fillRect(0, 0, HW, HH); const cx = HW / 2, cy = HH / 2, L = 86 + P * 24 + b * 10, rot = now * .25 + lvl.beats * .02;
  const sp = hx.createRadialGradient(cx, cy, 4, cx, cy, 200); sp.addColorStop(0, `rgba(255,255,255,${.05 + P * .12})`); sp.addColorStop(1, "rgba(0,0,0,0)"); hx.fillStyle = sp; hx.fillRect(0, 0, HW, HH);
  hx.save(); hx.translate(cx, cy); hx.rotate(rot); hx.beginPath();
  for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, r2 = k % 2 ? L * .28 : (k % 4 ? L * .7 : L); const a1 = a - .39, a2 = a + .39; if (k === 0) hx.moveTo(Math.cos(a) * r2, Math.sin(a) * r2); else hx.quadraticCurveTo(Math.cos(a1) * r2 * .3, Math.sin(a1) * r2 * .3, Math.cos(a) * r2, Math.sin(a) * r2); }
  hx.quadraticCurveTo(Math.cos(-.39) * L * .3, Math.sin(-.39) * L * .3, L, 0); hx.closePath(); hx.fillStyle = chromeGrad(-L, -L, L, L); hx.fill(); hx.strokeStyle = "rgba(255,255,255,.6)"; hx.lineWidth = 1; hx.stroke();
  hx.fillStyle = "#040404"; for (let k = 0; k < 4; k++) { const a = k * 1.571 + .785; hx.beginPath(); hx.ellipse(Math.cos(a) * L * .2, Math.sin(a) * L * .2, 7 + P * 2, 4, a, 0, 7); hx.fill(); }
  hx.restore(); }
function hmSigil(P, hy, now, b) {   /* triangle in a circle with an eye; rings turn; rays pulse */
  hmPaper(); const A = hmAcc(), cx = HW / 2, cy = HH / 2 + 4, R = 70 + b * 6;
  hx.fillStyle = A; hx.globalAlpha = .85; hx.beginPath(); hx.arc(cx, cy - 40, 50, Math.PI, 0); hx.fill(); hx.globalAlpha = 1;
  for (let k = 0; k < 4; k++) { hx.save(); hx.translate(cx, cy); hx.rotate(now * (k % 2 ? -.2 : .15) * (1 + k * .3)); hx.strokeStyle = HM_CR; hx.lineWidth = k === 1 ? 6 : 1.5; hx.setLineDash(k === 2 ? [2, 6] : k === 3 ? [18, 6, 2, 6] : []); hx.beginPath(); hx.arc(0, 0, R + k * 14, 0, 7); hx.stroke(); hx.restore(); } hx.setLineDash([]);
  for (let k = 0; k < 36; k++) { const a = k / 36 * 6.283, L = 6 + (lvl.spec[k % 18] || 0) * 30; hx.strokeStyle = k % 3 ? HM_CR : A; hx.lineWidth = 2; hx.beginPath(); hx.moveTo(cx + Math.cos(a) * (R + 50), cy + Math.sin(a) * (R + 50)); hx.lineTo(cx + Math.cos(a) * (R + 50 + L), cy + Math.sin(a) * (R + 50 + L)); hx.stroke(); }
  hx.strokeStyle = HM_CR; hx.lineWidth = 5; hx.beginPath(); for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * 2.094; hx.lineTo(cx + Math.cos(a) * R * .95, cy + Math.sin(a) * R * .95); } hx.closePath(); hx.stroke();
  for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * .12; hx.lineWidth = 1; hx.beginPath(); hx.moveTo(cx, cy - 6); hx.lineTo(cx + Math.cos(a) * 40, cy - 6 + Math.sin(a) * 40); hx.stroke(); }
  const op = .4 + .6 * Math.max(P, hy * .5); hx.fillStyle = HM_CR; hx.beginPath(); hx.ellipse(cx, cy + 10, 22, 12 * op, 0, 0, 7); hx.fill(); hx.fillStyle = "#0e0d0c"; hx.beginPath(); hx.arc(cx, cy + 10, 7 * op + 1, 0, 7); hx.fill(); hx.fillStyle = A; hx.beginPath(); hx.arc(cx, cy + 10, 3 * op, 0, 7); hx.fill();
  moons(cx - 70, 18, 7, 5, 23); hmWear(); }
function hmKnot(P, hy, now, b) {   /* three nested triangles twisting against each other over a sun and a mountain line; the knot turns slowly */
  hmPaper(); const A = hmAcc(), cx = HW / 2, cy = 108; hx.fillStyle = A; hx.beginPath(); hx.arc(cx, 70, 62 + b * 6, 0, 7); hx.fill();
  hx.strokeStyle = A; hx.lineWidth = 2; hx.beginPath(); for (let x = 0; x < HW; x += 3) hx.lineTo(x, 108 + (Math.abs(x - cx) < 110 ? 0 : 1) * Math.sin(x * .3 + now * 10) * (lvl.spec[(x / 26 | 0) % 18] || 0) * 30); hx.stroke();
  hx.save(); hx.translate(cx, cy); hx.rotate(Math.sin(now * .25) * .2);
  for (const [rot, w2, R] of [[0, 18, 82 + P * 4], [.35 + now * .15, 13, 60], [-.35 - now * .2, 9, 40]]) { hx.save(); hx.rotate(rot); hx.strokeStyle = "#0e0d0c"; hx.lineWidth = w2 + 6; hx.beginPath(); for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * 2.094; hx.lineTo(Math.cos(a) * R, Math.sin(a) * R); } hx.closePath(); hx.stroke(); hx.strokeStyle = HM_CR; hx.lineWidth = w2; hx.stroke(); hx.strokeStyle = "#0e0d0c"; hx.lineWidth = 1.5; hx.stroke(); hx.restore(); }
  hx.fillStyle = A; hx.beginPath(); hx.arc(0, 0, 8 + P * 5, 0, 7); hx.fill(); hx.restore();
  hx.fillStyle = "#1a1816"; hx.strokeStyle = HM_CR; hx.lineWidth = 1; hx.beginPath(); hx.moveTo(0, HH); for (let x = 0; x <= HW; x += 8) hx.lineTo(x, 190 - Math.abs(Math.sin(x * .03 + hdVar)) * 22 - Math.abs(Math.sin(x * .11)) * 8); hx.lineTo(HW, HH); hx.closePath(); hx.fill(); hx.stroke();
  moons(cx - 60, 14, 7, 4, 20); hmWear(); }
function hmOcto(P, hy, now, b) {   /* a cyborg octopus inside a triangle: pink, or chrome; the tentacles curl with the bass, the eye burns on the kick */
  const chrome = hdVar % 3 !== 0, body = chrome ? "#c8c8d0" : "#e86aa8", dark = chrome ? "#5a5a66" : "#8a2a5a";
  const bg = hx.createRadialGradient(HW / 2, HH / 2, 10, HW / 2, HH / 2, 300); bg.addColorStop(0, chrome ? "#2a2a30" : "#6a1a4a"); bg.addColorStop(1, "#060606"); hx.fillStyle = bg; hx.fillRect(0, 0, HW, HH);
  if (!chrome) { hx.fillStyle = "#fff"; for (let k = 0; k < 60; k++) hx.fillRect((k * 97) % HW, (k * 53 + now * 10) % HH, 1.5, 1.5); }
  const cx = HW / 2, cy = 96; hx.save(); hx.translate(cx, cy + 10); hx.strokeStyle = chrome ? "#d8d8e0" : "#ff9ad0"; hx.lineWidth = 8; hx.shadowColor = chrome ? "#fff" : "#ff5ab0"; hx.shadowBlur = 8 + P * 14; hx.beginPath(); hx.moveTo(-98, -64); hx.lineTo(98, -64); hx.lineTo(0, 96); hx.closePath(); hx.stroke(); hx.shadowBlur = 0; hx.restore();
  if (chrome) { hx.strokeStyle = "#8a8a96"; hx.lineWidth = 6; hx.beginPath(); hx.arc(cx, cy + 4, 104, 0, 7); hx.stroke(); }
  for (let k = 0; k < 8; k++) { const sd = k < 4 ? -1 : 1, j = k % 4, a0 = Math.PI / 2 + sd * (.35 + j * .32); let x = cx + Math.cos(a0) * 20, y = cy + 26, a = a0; hx.lineCap = "round";
    for (let s2 = 0; s2 < 10; s2++) { a += sd * (.12 + Math.sin(now * 2 + k + s2 * .5) * .12 * (1 + b * 2)); const L = 9, x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L, w2 = 9 - s2 * .8; hx.strokeStyle = dark; hx.lineWidth = w2 + 2; hx.beginPath(); hx.moveTo(x, y); hx.lineTo(x2, y2); hx.stroke(); hx.strokeStyle = body; hx.lineWidth = w2; hx.stroke(); x = x2; y = y2; } }
  const hg = hx.createRadialGradient(cx - 10, cy - 20, 4, cx, cy, 44); hg.addColorStop(0, "#fff"); hg.addColorStop(.3, body); hg.addColorStop(1, dark); hx.fillStyle = hg; hx.beginPath(); hx.ellipse(cx, cy - 6, 30, 38 + b * 3, 0, 0, 7); hx.fill();
  hx.fillStyle = chrome ? "#9aa0b0" : "#c8d0e0"; hx.beginPath(); hx.moveTo(cx + 2, cy - 40); hx.lineTo(cx + 30, cy - 20); hx.lineTo(cx + 26, cy + 10); hx.lineTo(cx + 2, cy + 14); hx.closePath(); hx.fill(); hx.strokeStyle = "#333"; hx.lineWidth = 1; hx.stroke(); for (let k = 0; k < 4; k++) { hx.beginPath(); hx.moveTo(cx + 6, cy - 30 + k * 10); hx.lineTo(cx + 26, cy - 24 + k * 10); hx.stroke(); }
  const eg = hx.createRadialGradient(cx - 12, cy + 2, 1, cx - 12, cy + 2, 12 + P * 14); eg.addColorStop(0, "#fff"); eg.addColorStop(.25, "#ff2a2a"); eg.addColorStop(1, "rgba(255,0,0,0)"); hx.fillStyle = eg; hx.beginPath(); hx.arc(cx - 12, cy + 2, 12 + P * 14, 0, 7); hx.fill();
  hx.fillStyle = "#111"; hx.beginPath(); hx.arc(cx - 12, cy + 2, 7, 0, 7); hx.fill(); hx.fillStyle = "#ff3030"; hx.beginPath(); hx.arc(cx - 12, cy + 2, 3 + P * 2, 0, 7); hx.fill(); }

  return { W: HW, H: HH, scenes: { hmHeart, hmStack, hmChip, hmMyco, hmStar, hmSigil, hmHex, hmKnot, hmOcto, hmCollage },
    hot: ["hmHeart", "hmOcto", "hmChip", "hmStar", "hmStack"], first: "hmHeart",
    bind(ctx, variant, S) { hx = ctx; hdVar = variant; lvl.beats = S.beat; lvl.bass = S.bass; if (S.spec) lvl.spec = S.spec; } };
}
