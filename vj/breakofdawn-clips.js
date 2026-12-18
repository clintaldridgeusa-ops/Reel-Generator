// Break of Dawn clip set — ported verbatim from the NOTHING REALLY MATTRESS game (Brack Box video wall, v55–v58).
// The whole set is one sunrise keyed to how far into the track you are (bdT), plus the black-and-white op-art "night mode"
// clips that fade out as dawn comes. The original code reads a few globals (hx = the 2D context, HW/HH, hdVar = clip variant,
// lvl = beats/bass/spectrum/lastDrop, rng, hash2, hudText, tapePos); this wrapper supplies them from the mixer's AudioState.
export function BreakOfDawnClips() {
  const HW = 480, HH = 216; let hx = null, hdVar = 1; const lvl = { beats: 0, spec: new Float32Array(18), bass: 0, hype: 0, lastDrop: -1e9 };
  const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const hash2 = (x, y, s2) => { let h = (x * 374761393 + y * 668265263 + s2 * 2246822519) >>> 0; h = (h ^ (h >>> 13)) * 1274126177 >>> 0; return (h ^ (h >>> 16)) / 4294967296; };
  const hudText = (m, x, y, sz, c) => { hx.font = (sz || 12) + "px VT323, monospace"; hx.fillStyle = c || "#cfcfe0"; hx.fillText(m, x, y); };
  let tp = [0, 251]; const tapePos = () => tp;   /* [track playhead, track length] in seconds */
  /* ---------- original game source (NRM v58 lines 1525-1614, 1931-2047) ---------- */
const mixC = (a, b2, t) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = p(a), B = p(b2); t = Math.max(0, Math.min(1, t)); return "rgb(" + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",") + ")"; };
const bEase = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
const clamp01 = v => Math.max(0, Math.min(1, v));
function smallCanvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

/* ---------- BREAK OF DAWN: the whole set is one sunrise. The sky brightens with how far into the track you are. ---------- */
const BD_KEYS = [[0, "#05061a", "#150f38", "#2c1840", "#ff4a3a"], [.45, "#1a2260", "#a8447a", "#ff8a50", "#ffa040"], [.75, "#2e5ab0", "#f08a8a", "#ffd090", "#ffd870"], [1, "#4a8ae0", "#ffc0a8", "#fff0c8", "#fff6dc"]];
function bdT() { const [p, d] = tapePos(); return clamp01(p / (d || 1) * 1.05); }
function bdPal(t) { let k = 0; while (k < BD_KEYS.length - 2 && t > BD_KEYS[k + 1][0]) k++; const A = BD_KEYS[k], B = BD_KEYS[k + 1], q = (t - A[0]) / (B[0] - A[0]); return { top: mixC(A[1], B[1], q), mid: mixC(A[2], B[2], q), bot: mixC(A[3], B[3], q), sun: mixC(A[4], B[4], q) }; }
function bdSkyGrad(c) { const g2 = hx.createLinearGradient(0, 0, 0, HH); g2.addColorStop(0, c.top); g2.addColorStop(.6, c.mid); g2.addColorStop(1, c.bot); return g2; }
function bdStars(t, n) { const R = rng(77); hx.fillStyle = "#fff"; for (let k = 0; k < n; k++) { const x = R() * HW, y = R() * HH * .7, tw = .5 + .5 * Math.sin(performance.now() / 400 + k); hx.globalAlpha = clamp01(1 - t * 1.8) * tw; hx.fillRect(x, y, R() < .1 ? 2 : 1, 1); } hx.globalAlpha = 1; }
function bdHorizon(P, hy, now, b) {   /* ridges in layers; the sun comes up behind them over the length of the track; bands cut through the sun on the bass */
  const t = bdT(), c = bdPal(t), sky = bdSkyGrad(c); hx.fillStyle = sky; hx.fillRect(0, 0, HW, HH); bdStars(t, 140);
  const sx = HW / 2, sy = 196 - t * 120, sr = 44 + b * 10 + P * 8;
  const gl = hx.createRadialGradient(sx, sy, sr * .5, sx, sy, sr * 3.4); gl.addColorStop(0, c.sun); gl.addColorStop(1, "rgba(0,0,0,0)"); hx.globalAlpha = .45 + hy * .35; hx.fillStyle = gl; hx.fillRect(0, 0, HW, HH); hx.globalAlpha = 1;
  const sg = hx.createLinearGradient(0, sy - sr, 0, sy + sr); sg.addColorStop(0, "#fff8e0"); sg.addColorStop(1, c.sun); hx.fillStyle = sg; hx.beginPath(); hx.arc(sx, sy, sr, 0, 7); hx.fill();
  hx.fillStyle = sky; for (let k = 0; k < 7; k++) { const y = sy + 4 + k * 7 - (now * 6 % 7), h = 1 + k * .55 * (1 + b); hx.fillRect(sx - sr - 2, y, sr * 2 + 4, h); }   /* the sun's bands, in the sky's own colour */
  for (let i = 0; i < 5; i++) { const base = 132 + i * 18, amp = 22 - i * 3, sh = (i ? bdHorizon.x : (bdHorizon.x = (bdHorizon.x || 0) + (1 + hy * 7 + P * 3) * .5)) * (1 + i * 1.6), R = rng(31 + i), f1 = .006 + R() * .006, f2 = .02 + R() * .02, ph = R() * 9;
    hx.fillStyle = mixC("#120a24", "#04030a", i / 4); hx.globalAlpha = 1; hx.beginPath(); hx.moveTo(0, HH);
    for (let x = 0; x <= HW; x += 6) hx.lineTo(x, base - amp * (Math.sin((x + sh) * f1 + ph) * .7 + Math.sin((x + sh) * f2 + ph * 2) * .3));
    hx.lineTo(HW, HH); hx.fill();
    hx.globalAlpha = .14 * (1 - i / 5); hx.fillStyle = c.bot; hx.fillRect(0, base - amp - 4, HW, 10); hx.globalAlpha = 1; }   /* haze between the layers */
}
function bdBlinds(P, hy, now, b) {   /* first light through the blinds, crawling across a dark wall; dust in the beams */
  const t = bdT(), c = bdPal(t); hx.fillStyle = mixC("#0c0a18", "#3a2a3a", t * .7); hx.fillRect(0, 0, HW, HH);
  const drift = (now * 4) % 60, a = .18 + hy * .45 + t * .2;
  hx.save(); hx.transform(1, 0, -.55, 1, 0, 0);
  for (let k = 0; k < 10; k++) { const y = 18 + k * 18, h = 9 + P * 3 + Math.sin(now + k) * 1.2, x0 = 150 + drift + y * .55;
    const g2 = hx.createLinearGradient(x0, 0, x0 + 300, 0); g2.addColorStop(0, "rgba(0,0,0,0)"); g2.addColorStop(.15, c.sun); g2.addColorStop(.85, c.bot); g2.addColorStop(1, "rgba(0,0,0,0)");
    hx.globalAlpha = a; hx.fillStyle = g2; hx.fillRect(x0, y, 300, h); }
  hx.globalAlpha = .8; hx.fillStyle = "#0c0a18"; hx.fillRect(300 + drift + 120 * .55, 10, 5, 200); hx.restore(); hx.globalAlpha = 1;   /* the window frame's shadow */
  const R = rng(5); for (let k = 0; k < 120; k++) { const x = (R() * HW + now * (4 + R() * 6)) % HW, y = (R() * HH + Math.sin(now * .5 + k) * 8 + HH) % HH, inBeam = ((y - 18) % 18) < 10 && x > 150 + y * .1;
    hx.fillStyle = inBeam ? c.sun : "#3a3050"; hx.globalAlpha = inBeam ? .6 + P * .4 : .2; hx.fillRect(x, y, 1.5, 1.5); } hx.globalAlpha = 1;
  hx.fillStyle = "#05040a"; hx.fillRect(0, 196, HW, 20); hx.fillStyle = mixC("#1a1424", "#5a4040", t); hx.fillRect(0, 194, HW, 2);
  hx.fillStyle = "#05040a"; hx.beginPath(); hx.moveTo(60, 196); hx.quadraticCurveTo(52, 150, 70, 120); hx.lineTo(74, 122); hx.quadraticCurveTo(60, 160, 68, 196); hx.fill(); for (let k = 0; k < 5; k++) { hx.beginPath(); hx.ellipse(64 + k * 3, 120 + k * 15, 16, 5, -.6 + k * .3 + Math.sin(now + k) * .05, 0, 7); hx.fill(); }   /* a plant on the sill */
}
function bdClock(P, hy, now, b) {   /* 4:30 to 6:45 AM over the track; the second hand ticks on the beat; dawn fills the face from below like a tide */
  const t = bdT(), c = bdPal(t); hx.fillStyle = bdSkyGrad(c); hx.fillRect(0, 0, HW, HH); bdStars(t, 60);
  const cx = HW / 2, cy = HH / 2, R = 92 + P * 2;
  hx.fillStyle = "rgba(6,6,16,.7)"; hx.beginPath(); hx.arc(cx, cy, R, 0, 7); hx.fill();
  hx.save(); hx.beginPath(); hx.arc(cx, cy, R, 0, 7); hx.clip(); const lvlY = cy + R - t * R * 2; hx.fillStyle = c.sun; hx.globalAlpha = .35 + hy * .2; hx.beginPath(); hx.moveTo(cx - R, cy + R);
  for (let x = -R; x <= R; x += 4) hx.lineTo(cx + x, lvlY + Math.sin(x * .06 + now * 2) * 3 * (1 + b * 2)); hx.lineTo(cx + R, cy + R); hx.fill(); hx.restore(); hx.globalAlpha = 1;
  hx.strokeStyle = "#f4ead8"; for (let k = 0; k < 60; k++) { const a = k / 60 * 6.283, L = k % 5 ? 5 : 12; hx.lineWidth = k % 5 ? 1 : 3; hx.beginPath(); hx.moveTo(cx + Math.cos(a) * (R - 4), cy + Math.sin(a) * (R - 4)); hx.lineTo(cx + Math.cos(a) * (R - 4 - L), cy + Math.sin(a) * (R - 4 - L)); hx.stroke(); }
  hx.lineWidth = 2; hx.beginPath(); hx.arc(cx, cy, R, 0, 7); hx.stroke();
  const mins = 270 + t * 135 + (now % 60) / 60, hand = (a, L, w, col) => { hx.strokeStyle = col; hx.lineWidth = w; hx.lineCap = "round"; hx.beginPath(); hx.moveTo(cx - Math.cos(a) * 10, cy - Math.sin(a) * 10); hx.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L); hx.stroke(); };
  hand(mins / 720 * 6.283 - 1.5708, R * .5, 6, "#f4ead8"); hand((mins % 60) / 60 * 6.283 - 1.5708, R * .78, 4, "#f4ead8"); hand(lvl.beats * .1047 - 1.5708, R * .86, 1.5, c.sun);
  hx.fillStyle = c.sun; hx.beginPath(); hx.arc(cx, cy, 5, 0, 7); hx.fill();
  const hh = Math.floor(mins / 60), mm = Math.floor(mins % 60); hudText(hh + ":" + String(mm).padStart(2, "0") + " AM", cx - 22, cy + R * .45, 16, "#f4ead8");
  for (const sd of [-1, 1]) { hx.strokeStyle = "rgba(244,234,216,.35)"; hx.lineWidth = 1; hx.beginPath(); hx.moveTo(cx + sd * (R + 14), cy); hx.lineTo(cx + sd * 230, cy); hx.stroke(); }
}
function bdFlock(P, hy, now, b) {   /* a murmuration over the power lines: one flock, folding and stretching, squeezed by the bass */
  const t = bdT(), c = bdPal(t); hx.fillStyle = bdSkyGrad(c); hx.fillRect(0, 0, HW, HH);
  const sun = hx.createRadialGradient(HW * .72, 200 - t * 90, 4, HW * .72, 200 - t * 90, 160); sun.addColorStop(0, c.sun); sun.addColorStop(1, "rgba(0,0,0,0)"); hx.fillStyle = sun; hx.fillRect(0, 0, HW, HH);
  const cx = HW / 2 + Math.sin(now * .37) * 130, cy = 82 + Math.sin(now * .61) * 30, sq = 1 - b * .45 - P * .2, R = rng(9);
  hx.fillStyle = mixC("#d8c8f0", "#07060c", t * 1.7); for (let k = 0; k < 340; k++) { const u1 = R(), u2 = R(), u3 = R(), a = u1 * 6.283 + now * (.5 + hy * 1.2) * (1 + u2), r = Math.sqrt(u3);
    const rx = (110 + 60 * Math.sin(now * .37 + u1 * 3)) * sq, ry = (34 + 22 * Math.sin(now * .53 + u2 * 4)) * sq;
    let x = cx + Math.cos(a) * r * rx, y = cy + Math.sin(a) * r * ry; x += Math.sin(y * .05 + now * 1.3) * 12; y += Math.sin(x * .03 - now) * 6;
    const w = Math.sin(now * 14 + k) > 0 ? 1 : 0; hx.fillRect(x - 1.5, y - w, 1.5, 1); hx.fillRect(x, y, 1, 1); hx.fillRect(x + 1, y - w, 1.5, 1); }
  hx.strokeStyle = "#07060c"; hx.lineWidth = 1.2; for (let k = 0; k < 3; k++) { hx.beginPath(); for (let x = 0; x <= HW; x += 8) { const s2 = x % 240, y = 150 + k * 9 + Math.pow((s2 - 120) / 120, 2) * -16 + 16; x ? hx.lineTo(x, y) : hx.moveTo(x, y); } hx.stroke(); }
  hx.fillStyle = "#07060c"; for (const x of [0, 240, 480]) { hx.fillRect(x - 2, 140, 4, 76); hx.fillRect(x - 16, 146, 32, 3); }
  hx.beginPath(); hx.moveTo(0, HH); for (let x = 0; x <= HW; x += 10) hx.lineTo(x, 200 - Math.sin(x * .02) * 6 - Math.sin(x * .07) * 2); hx.lineTo(HW, HH); hx.fill();
}
function bdStrata(P, hy, now, b) {   /* long bands of cloud lit from underneath; god rays from a low sun push through the gaps */
  const t = bdT(), c = bdPal(t), sx = HW * .5, sy = 190 - t * 70; hx.fillStyle = bdSkyGrad(c); hx.fillRect(0, 0, HW, HH);
  hx.save(); hx.globalCompositeOperation = "lighter"; for (let k = 0; k < 18; k++) { const a = -Math.PI / 2 + (k - 9) * .16 + Math.sin(now * .1) * .05; hx.globalAlpha = (.03 + hy * .07) * (k % 2 ? 1 : .5) * (1 + P * .5); hx.fillStyle = c.sun; hx.beginPath(); hx.moveTo(sx, sy); hx.lineTo(sx + Math.cos(a - .05) * 600, sy + Math.sin(a - .05) * 600); hx.lineTo(sx + Math.cos(a + .05) * 600, sy + Math.sin(a + .05) * 600); hx.fill(); } hx.restore(); hx.globalAlpha = 1;
  for (let k = 0; k < 7; k++) { const R = rng(100 + k), y = 16 + k * 25, sp = (6 + k * 3) * (k % 2 ? 1 : -1), dark = mixC("#140c24", "#6a4a7a", t * .8 + k * .03);
    for (let j = 0; j < 6; j++) { const w = 90 + R() * 160, x = ((R() * 700 + now * sp) % 700 + 700) % 700 - 110, h = 8 + R() * 8;
      hx.fillStyle = dark; hx.beginPath(); hx.roundRect(x, y, w, h, h / 2); hx.fill(); hx.fillStyle = c.sun; hx.globalAlpha = .5 + hy * .5; hx.fillRect(x + h / 2, y + h - 2, w - h, 2); hx.globalAlpha = 1; } }
}
function bdDew(P, hy, now, b) {   /* macro: dew on a blade of grass; every drop holds a tiny upside-down sunrise */
  const t = bdT(), c = bdPal(t); hx.fillStyle = "#060a08"; hx.fillRect(0, 0, HW, HH);
  const R0 = rng(12); for (let k = 0; k < 16; k++) { const x = R0() * HW, y = R0() * HH, r = 10 + R0() * 30; const g2 = hx.createRadialGradient(x, y, 0, x, y, r); g2.addColorStop(0, k % 3 ? c.mid : c.sun); g2.addColorStop(1, "rgba(0,0,0,0)"); hx.globalAlpha = .18 + hy * .15; hx.fillStyle = g2; hx.fillRect(x - r, y - r, r * 2, r * 2); } hx.globalAlpha = 1;
  const bx = s2 => 20 + s2 * 440, by = s2 => 190 - s2 * 120 - Math.sin(s2 * 3.14) * 50;
  hx.strokeStyle = "#1e4a26"; hx.lineWidth = 16; hx.lineCap = "round"; hx.beginPath(); for (let s2 = 0; s2 <= 1; s2 += .02) s2 ? hx.lineTo(bx(s2), by(s2)) : hx.moveTo(bx(s2), by(s2)); hx.stroke(); hx.strokeStyle = "#3a7a3a"; hx.lineWidth = 2; hx.stroke();
  for (let k = 0; k < 5; k++) { const s2 = (.12 + k * .18 + ((lvl.beats >> 3) % 8) * .004 * (k + 1)) % 1, x = bx(s2), y = by(s2) - 14, r = (12 + (k * 7) % 9) * (1 + P * .06);
    hx.save(); hx.beginPath(); hx.arc(x, y, r, 0, 7); hx.clip(); const ig = hx.createLinearGradient(0, y + r, 0, y - r); ig.addColorStop(0, c.top); ig.addColorStop(.55, c.bot); ig.addColorStop(.6, "#08060a"); ig.addColorStop(1, "#08060a"); hx.fillStyle = ig; hx.fillRect(x - r, y - r, r * 2, r * 2);
    hx.fillStyle = c.sun; hx.beginPath(); hx.arc(x, y + r * .15 + t * r * .3, r * .18, 0, 7); hx.fill(); hx.restore();
    hx.strokeStyle = "rgba(255,255,255,.55)"; hx.lineWidth = 1.2; hx.beginPath(); hx.arc(x, y, r, 0, 7); hx.stroke(); hx.fillStyle = "rgba(255,255,255,.85)"; hx.beginPath(); hx.ellipse(x - r * .4, y - r * .45, r * .18, r * .1, -.6, 0, 7); hx.fill(); }
}
function bdLimb(P, hy, now, b) {   /* from orbit: the edge of the earth, a thin skin of air, and the sun breaking over it */
  const t = bdT(); hx.fillStyle = "#020208"; hx.fillRect(0, 0, HW, HH); bdStars(t * .4, 200);
  const ex = HW / 2, ey = HH + 560, R = 640, sx = HW / 2 + Math.sin(now * .04) * 60, sy = HH - 78 - t * 10;
  const at = hx.createRadialGradient(ex, ey, R - 6, ex, ey, R + 26); at.addColorStop(0, "#3a8aff"); at.addColorStop(.35, "rgba(60,120,255,.35)"); at.addColorStop(1, "rgba(0,0,0,0)"); hx.fillStyle = at; hx.beginPath(); hx.arc(ex, ey, R + 26, 0, 7); hx.fill();
  const eg = hx.createRadialGradient(sx, sy, 10, ex, ey, R); eg.addColorStop(0, "#1a2a4a"); eg.addColorStop(1, "#02040a"); hx.fillStyle = eg; hx.beginPath(); hx.arc(ex, ey, R, 0, 7); hx.fill();
  hx.save(); hx.globalCompositeOperation = "lighter"; const o = hx.createRadialGradient(sx, sy, 0, sx, sy, 140); o.addColorStop(0, `rgba(255,170,80,${.5 + t * .4})`); o.addColorStop(1, "rgba(0,0,0,0)"); hx.fillStyle = o; hx.fillRect(0, 0, HW, HH);
  const L = 30 + P * 70 + hy * 60; hx.strokeStyle = "#fff4dc"; hx.lineWidth = 1.5; for (let k = 0; k < 8; k++) { const a = k / 8 * 3.1416 + now * .05; hx.globalAlpha = .5; hx.beginPath(); hx.moveTo(sx - Math.cos(a) * L, sy - Math.sin(a) * L); hx.lineTo(sx + Math.cos(a) * L, sy + Math.sin(a) * L); hx.stroke(); }
  hx.globalAlpha = 1; hx.fillStyle = "#fff8ec"; hx.beginPath(); hx.arc(sx, sy, 5 + P * 3, 0, 7); hx.fill();
  if (performance.now() - lvl.lastDrop < 3000) for (let k = 1; k < 6; k++) { const fx = sx + (HW / 2 - sx) * k * .5, fy = sy + (HH / 2 - sy) * k * .5; hx.globalAlpha = .15; hx.strokeStyle = ["#ff8a2a", "#3ad6ff", "#a8e030"][k % 3]; hx.lineWidth = 2; hx.beginPath(); hx.arc(fx, fy, 6 + k * 7, 0, 7); hx.stroke(); }
  hx.restore(); hx.globalAlpha = 1;
}
/* ---------- BREAK OF DAWN, NIGHT MODE: black-and-white op-art from Clint's refs, all original drawings. Asleep = monochrome.
   As the track climbs, the dawn palette bleeds into the white (nmTint), and the rotation shifts toward the sunrise scenes (BD_WEIGHT). ---------- */
const nmC = smallCanvas(240, 108), nmX = nmC.getContext("2d"), nmD = nmX.createImageData(240, 108);
function nmField(now, sc, sp, dens) {   /* zebra stripes: the contour lines of a moving field, rendered small and blown up */
  const d = nmD.data; for (let y = 0; y < 108; y++) for (let x = 0; x < 240; x++) { const f = Math.sin(x * .05 * sc + Math.sin(y * .07 * sc + now * sp) * 2.2) + Math.sin(y * .06 * sc - now * sp * .6 + Math.cos(x * .04 * sc + now * .2) * 1.8) + lvl.bass * .6;
    const v = Math.sin(f * (dens || 7) + now * 1.5) > 0 ? 255 : 0, i = (y * 240 + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  nmX.putImageData(nmD, 0, 0); return nmC; }
function nmTint() { const t = bdT(), k = clamp01((t - .2) / .55); if (k <= 0) return; hx.save(); hx.globalCompositeOperation = "multiply"; hx.globalAlpha = k * .9; const c = bdPal(t), L2 = v => mixC(v.startsWith("rgb") ? "#" + v.match(/\d+/g).map(n => (+n).toString(16).padStart(2, "0")).join("") : v, "#ffffff", .35); hx.fillStyle = bdSkyGrad({ top: L2(c.top), mid: L2(c.mid), bot: L2(c.bot) }); hx.fillRect(0, 0, HW, HH); hx.restore(); }
function nmSmile(P, hy, now, b) {   /* a thick smiley disc, its eyes melting into zebra-striped liquid that splashes up on the beat */
  hx.fillStyle = "#fff"; hx.fillRect(0, 0, HW, HH); hx.fillStyle = "#000"; hx.beginPath(); hx.moveTo(0, 0); hx.lineTo(HW, 0); hx.lineTo(HW, 60); hx.lineTo(0, 150); hx.fill();
  const cx = 250, cy = 120, R = 92 + P * 3, tilt = -.25 + Math.sin(now * .4) * .06; hx.save(); hx.translate(cx, cy); hx.rotate(tilt);
  for (let k = 9; k >= 0; k--) { hx.fillStyle = k % 2 ? "#fff" : "#000"; hx.beginPath(); hx.ellipse(k * 1.6, k * 2.2, R, R * .96, 0, 0, 7); hx.fill(); }   /* the rim, in stacked stripes, gives it thickness */
  hx.fillStyle = "#000"; hx.beginPath(); hx.ellipse(0, 0, R, R * .96, 0, 0, 7); hx.fill();
  for (let k = 0; k < 6; k++) { hx.strokeStyle = k % 2 ? "#000" : "#fff"; hx.lineWidth = 16 - k * 2.4; hx.lineCap = "round"; hx.beginPath(); hx.arc(0, 4 - k * .6, 54, .35, Math.PI - .35); hx.stroke(); }
  const Z = nmField(now, 1.4, .7, 6); for (const ex of [-34, 30]) { hx.save(); hx.beginPath(); hx.ellipse(ex, -30, 20, 28 + b * 6, 0, 0, 7); hx.moveTo(ex, -54);
    for (let j = 0; j < 7; j++) { const a = -1.2 + j * .4, up = 30 + ((j * 37 + (lvl.beats >> 1) * 13) % 40) * (.5 + hy) + P * 20; hx.ellipse(ex + Math.sin(a) * 26, -54 - up * (.4 + (j % 3) * .3), 5 + (j % 3) * 4, 7 + (j % 2) * 5, a, 0, 7); }
    hx.clip(); hx.imageSmoothingEnabled = true; hx.drawImage(Z, -240, -170, 480, 216); hx.restore();
    hx.strokeStyle = "#fff"; hx.lineWidth = 2; hx.beginPath(); hx.ellipse(ex, -30, 20, 28 + b * 6, 0, 0, 7); hx.stroke(); }
  hx.restore();
  const R2 = rng(lvl.beats >> 1); hx.fillStyle = "#fff"; for (let k = 0; k < 14; k++) { const x = 160 + R2() * 180, y = 10 + R2() * 40 - P * 10; hx.beginPath(); hx.arc(x, y, 1 + R2() * 4, 0, 7); hx.fill(); }   /* droplets thrown off */
  nmTint();
}
function nmGrid(P, hy, now, b) {   /* eyes in hard black and white, half hidden behind a grid of squares that keeps changing its mind */
  hx.fillStyle = "#000"; hx.fillRect(0, 0, HW, HH); const Z = nmField(now * .4, .6, .3, 3); hx.globalAlpha = .55; hx.drawImage(Z, 0, 0, HW, HH); hx.globalAlpha = 1;
  hx.fillStyle = "#000"; hx.globalAlpha = .55; hx.fillRect(0, 0, HW, HH); hx.globalAlpha = 1;
  for (const [ex, sd] of [[120, -1], [360, 1]]) { hx.fillStyle = "#fff"; hx.beginPath(); hx.moveTo(ex - 46, 104); hx.quadraticCurveTo(ex, 70 + b * 6, ex + 46, 100); hx.quadraticCurveTo(ex, 126, ex - 46, 104); hx.fill(); hx.fillStyle = "#000"; hx.beginPath(); hx.ellipse(ex + sd * 4, 102, 26, 10 + b * 4, 0, 0, 7); hx.fill();
    const s2 = 9 + P * 7; hx.fillStyle = "#fff"; hx.beginPath(); hx.moveTo(ex - 40, 84 - s2); hx.quadraticCurveTo(ex - 40, 84, ex - 40 + s2, 84); hx.quadraticCurveTo(ex - 40, 84, ex - 40, 84 + s2); hx.quadraticCurveTo(ex - 40, 84, ex - 40 - s2, 84); hx.quadraticCurveTo(ex - 40, 84, ex - 40, 84 - s2); hx.fill(); }   /* four-point glints */
  const CW = 40, CH = 36, n = lvl.beats >> 1;
  for (let r = 0; r < 6; r++) for (let c2 = 0; c2 < 12; c2++) { if ((hash2(c2, r, n) % 1 + 1) % 1 < .6 - hy * .18) continue; const x = c2 * CW, y = r * CH; hx.fillStyle = "#fff"; hx.fillRect(x, y, CW, CH); hx.strokeStyle = "#000"; hx.lineWidth = 1.5; hx.strokeRect(x + .5, y + .5, CW - 1, CH - 1);
    if ((hash2(c2, r, n + 7) % 1 + 1) % 1 < .25) { hx.fillStyle = "#fff"; hx.fillRect(x - 4, y - 4, 8, 8); hx.strokeRect(x - 4, y - 4, 8, 8); } }
  nmTint();
}
function nmCabinet(P, hy, now, b) {   /* a beige computer that is also a filing cabinet: the drawer slides open on the beat and a hand pulls out one folder */
  hx.fillStyle = "#fff"; hx.fillRect(0, 0, HW, HH); hx.fillStyle = "#000"; for (let y = 0; y < HH; y += 2) for (let x = (y >> 1) % 2 ? 0 : 2; x < HW; x += 4) hx.fillRect(x, y, 2, 2);
  const L = (fn) => { hx.fillStyle = "#f2f2f2"; hx.strokeStyle = "#000"; hx.lineWidth = 2; hx.lineJoin = "round"; fn(); hx.fill(); hx.stroke(); };
  hx.save(); hx.translate(52, 24); hx.scale(.8, .8); const ph = ((lvl.beats % 8) + clamp01(1 - P)) / 8, open = bEase(clamp01(ph * 2)) * 70, X = 150, Y = 120;
  L(() => { hx.beginPath(); hx.moveTo(X + 40, Y - 70); hx.lineTo(X + 200, Y - 70); hx.lineTo(X + 200, Y + 70); hx.lineTo(X + 160, Y + 110); hx.lineTo(X + 40, Y + 110); hx.closePath(); });   /* the cabinet behind, in perspective */
  for (let k = 0; k < 5; k++) { hx.beginPath(); hx.moveTo(X + 150, Y - 60 + k * 4); hx.lineTo(X + 190, Y - 60 + k * 4); hx.stroke(); }
  L(() => { hx.beginPath(); hx.rect(X + 40 - open * .6, Y - 40 + open * .3, 140, 30); });   /* the open drawer */
  for (let k = 0; k < 14; k++) { const x = X + 50 + k * 9 - open * .6, y = Y - 52 + open * .3 - (k % 3) * 2; L(() => { hx.beginPath(); hx.rect(x, y, 8, 22); }); }
  L(() => { hx.beginPath(); hx.rect(X - 50, Y - 4, 150, 120); }); L(() => { hx.beginPath(); hx.rect(X - 32, Y + 10, 112, 60); }); hx.fillStyle = "#000"; hx.fillRect(X - 26, Y + 16, 100, 48);
  hx.strokeStyle = "#fff"; hx.lineWidth = 1; hx.beginPath(); for (let x = 0; x < 96; x += 2) hx.lineTo(X - 24 + x, Y + 40 + Math.sin(x * .3 + now * 6) * 10 * (lvl.spec[x % 18] || .2)); hx.stroke();
  hx.strokeStyle = "#000"; hx.lineWidth = 2; hx.strokeRect(X + 30, Y + 94, 50, 5); hx.beginPath(); hx.arc(X - 28, Y + 96, 4, 0, 7); hx.stroke();
  const lift = P * 18 + Math.sin(now * 2) * 3, fx = X + 70 - open * .6, fy = Y - 86 - lift;
  L(() => { hx.beginPath(); hx.rect(fx - 40, fy, 80, 60); }); L(() => { hx.beginPath(); hx.rect(fx - 40, fy - 8, 26, 8); }); hx.beginPath(); hx.arc(fx, fy + 30, 15, 0, 7); hx.stroke(); hx.beginPath(); hx.moveTo(fx - 15, fy + 30); hx.lineTo(fx + 15, fy + 30); hx.moveTo(fx, fy + 30); hx.lineTo(fx - 8, fy + 20); hx.moveTo(fx, fy + 30); hx.lineTo(fx + 8, fy + 20); hx.stroke();   /* a Y in a circle on the folder */
  hx.fillStyle = "#000"; hx.beginPath(); hx.moveTo(-70, -40); hx.lineTo(-20, -40); hx.lineTo(fx - 10, fy - 30); hx.lineTo(fx - 30, fy - 10); hx.lineTo(0, 30); hx.fill();
  L(() => { hx.beginPath(); hx.ellipse(fx - 10, fy - 6, 18, 12, -.5, 0, 7); }); for (let k = 0; k < 3; k++) { hx.beginPath(); hx.moveTo(fx - 4 + k * 6, fy - 12); hx.lineTo(fx + k * 6, fy + 6); hx.stroke(); }
  hx.restore(); nmTint();
}
function nmSpiral(P, hy, now, b) {   /* a tunnel of hooked ribs twisting around a smiley with stacked, extruded eyes */
  hx.fillStyle = "#fff"; hx.fillRect(0, 0, HW, HH); const cx = HW / 2, cy = HH / 2, tw = now * (.4 + b * 1.2);
  hx.lineCap = "round"; for (let r = 300; r > 64; r -= 12) { const n = Math.floor(r * .32), sk = r * .012 + tw * (r % 24 ? 1 : -1) * .3;
    for (let k = 0; k < n; k++) { const a = k / n * 6.283 + sk, a2 = a + .18, x1 = cx + Math.cos(a) * r * 1.3, y1 = cy + Math.sin(a) * r, x2 = cx + Math.cos(a2) * (r - 9) * 1.3, y2 = cy + Math.sin(a2) * (r - 9);
      hx.strokeStyle = "#000"; hx.lineWidth = 5.5 * r / 200 + 1; hx.beginPath(); hx.moveTo(x1, y1); hx.quadraticCurveTo(cx + Math.cos(a + .12) * r * 1.34, cy + Math.sin(a + .12) * r * 1.03, x2, y2); hx.stroke(); } }
  const R = 58 + P * 4; hx.fillStyle = "#000"; hx.beginPath(); hx.arc(cx, cy, R, 0, 7); hx.fill();
  for (const ex of [-18, 18]) for (let k = 4; k >= 0; k--) { const up = k * (5 + P * 4); hx.fillStyle = "#fff"; hx.strokeStyle = "#000"; hx.lineWidth = 2; hx.beginPath(); hx.ellipse(cx + ex, cy - 18 - up, 9, 15, 0, 0, 7); hx.fill(); hx.stroke(); }
  hx.strokeStyle = "#fff"; hx.lineWidth = 8; hx.beginPath(); hx.arc(cx, cy + 4, 34, .4, Math.PI - .4); hx.stroke(); hx.strokeStyle = "#000"; hx.lineWidth = 2; hx.beginPath(); hx.arc(cx, cy + 4, 38, .4, Math.PI - .4); hx.stroke();
  nmTint();
}
function nmBust(P, hy, now, b) {   /* an original marble bust: where the face should be, white data slabs extrude out on the hits and sink back flush */
  hx.fillStyle = "#050506"; hx.fillRect(0, 0, HW, HH); const cx = 230, veil = hdVar % 2;
  const mar = (x, y, r) => { const g2 = hx.createRadialGradient(x - r * .3, y - r * .4, r * .1, x, y, r * 1.2); g2.addColorStop(0, "#fbfbfd"); g2.addColorStop(.6, "#d8dade"); g2.addColorStop(1, "#8a8e96"); return g2; };
  hx.fillStyle = mar(cx, 260, 170); hx.beginPath(); hx.ellipse(cx, 270, 200, 90, 0, 0, 7); hx.fill();   /* shoulders */
  hx.fillStyle = mar(cx, 170, 50); hx.beginPath(); hx.moveTo(cx - 34, 140); hx.lineTo(cx + 34, 140); hx.lineTo(cx + 44, 200); hx.lineTo(cx - 44, 200); hx.fill();   /* neck */
  hx.strokeStyle = "rgba(120,124,134,.6)"; hx.lineWidth = 2; for (let k = 0; k < 6; k++) { hx.beginPath(); hx.moveTo(cx - 190 + k * 18, 216); hx.quadraticCurveTo(cx - 120 + k * 10, 190 - k * 4, cx - 60 + k * 6, 214); hx.stroke(); }   /* drapery */
  hx.fillStyle = mar(cx, 86, 70); hx.beginPath(); hx.ellipse(cx, 90, 58, 70, -.1, 0, 7); hx.fill();
  if (veil) { hx.fillStyle = mar(cx - 10, 70, 100); hx.beginPath(); hx.moveTo(cx - 76, 216); hx.quadraticCurveTo(cx - 90, 20, cx, 14); hx.quadraticCurveTo(cx + 90, 20, cx + 70, 140); hx.lineTo(cx + 48, 120); hx.quadraticCurveTo(cx + 60, 40, cx, 34); hx.quadraticCurveTo(cx - 60, 40, cx - 50, 216); hx.fill(); for (let k = 0; k < 5; k++) { hx.beginPath(); hx.moveTo(cx - 70 + k * 4, 200); hx.quadraticCurveTo(cx - 74 + k * 6, 100, cx - 30 + k * 8, 30); hx.stroke(); } }
  else { const R = rng(21); for (let k = 0; k < 22; k++) { const a = -2.9 + R() * 2.6, x = cx + Math.cos(a) * (50 + R() * 12), y = 82 + Math.sin(a) * (62 + R() * 10); hx.fillStyle = mar(x, y, 12); hx.beginPath(); hx.arc(x, y, 9 + R() * 6, 0, 7); hx.fill(); hx.strokeStyle = "rgba(110,114,124,.7)"; hx.lineWidth = 1.5; hx.beginPath(); hx.arc(x, y, 5, 0, 4.5); hx.stroke(); } }
  const R = rng(hdVar * 3 + 1), slabs = []; for (let k = 0; k < 12; k++) slabs.push([cx - 44 + R() * 44, 44 + R() * 70, 14 + R() * 30, 14 + R() * 46, R()]);
  const hit = clamp01(P * 1.3) * (.6 + hy * .6); slabs.sort((a, c) => a[1] - c[1]);
  for (const [x, y, w, h, q] of slabs) { const d = (8 + q * 22) * (.8 + hit * 1.8), dx = d * .9, dy = -d * .35;
    hx.fillStyle = "#9aa0aa"; hx.beginPath(); hx.moveTo(x + w, y); hx.lineTo(x + w + dx, y + dy); hx.lineTo(x + w + dx, y + h + dy); hx.lineTo(x + w, y + h); hx.fill();
    hx.fillStyle = "#c8ccd4"; hx.beginPath(); hx.moveTo(x, y); hx.lineTo(x + dx, y + dy); hx.lineTo(x + w + dx, y + dy); hx.lineTo(x + w, y); hx.fill();
    hx.fillStyle = "#f6f7fa"; hx.fillRect(x + dx, y + dy, w, h); hx.strokeStyle = "rgba(90,96,108,.5)"; hx.lineWidth = 1; hx.strokeRect(x + dx + .5, y + dy + .5, w - 1, h - 1);
    if (q > .5) { hx.fillStyle = "#8a909a"; for (let j = 0; j < 4; j++) hx.fillRect(x + dx + 3 + j * 4, y + dy + h - 5, 2, 3); } }
  if (!veil) { hx.fillStyle = mar(cx - 120, 60, 40); hx.beginPath(); hx.moveTo(cx - 150, 216); hx.quadraticCurveTo(cx - 170, 80, cx - 110, 30); hx.lineTo(cx - 92, 40); hx.quadraticCurveTo(cx - 140, 100, cx - 118, 216); hx.fill(); hx.beginPath(); hx.arc(cx - 100, 30, 18, 0, 7); hx.fill(); }   /* a raised arm */
  nmTint();
}

/* the pointing-hand cursor, drawn as an original 16x16 bitmap: # = white, o = black outline */
const NM_HAND = [".....oo.........", "....o##o........", "....o##o........", "....o##o........", "....o##ooo......", "....o##o##ooo...", ".oo.o##o##o##oo.", "o##oo##o##o##o#o", "o###o##########o", ".o#############o", "..o############o", "..o###########o.", "...o##########o.", "...o#########o..", "....o########o..", "....oooooooooo.."];
const nmHand = [0, 1].map(gr => { const c = smallCanvas(16, 16), x = c.getContext("2d"); NM_HAND.forEach((row, y) => [...row].forEach((ch, i) => { if (ch === ".") return; x.fillStyle = ch === "o" ? "#000" : gr ? ((i + y) % 2 ? "#9a9a9a" : "#d8d8d8") : "#fff"; x.fillRect(i, y, 1, 1); })); return c; });
function nmCursor(P, hy, now, b) {   /* pointing-hand cursors snaking down the screen, each dragging a smeared trail like a screen that forgot to redraw; a window with one giant hand tapping the beat */
  hx.fillStyle = "#000"; hx.fillRect(0, 0, HW, HH); hx.imageSmoothingEnabled = false; const S = 48, sp = 46 + hy * 40;
  for (let c2 = 0; c2 < 5; c2++) for (let j = 0; j < 2; j++) { const base = c2 * 1.3 + j * 3.1;
    for (let k = 22; k >= 0; k--) { const t = now - k * .035, y = ((t * sp + j * 140 + c2 * 37) % 280) - 50, x = 70 + c2 * 92 + Math.sin(y * .022 + t * .8 + base) * 34;
      hx.globalAlpha = k ? Math.max(.08, .8 - k * .035) : 1; hx.drawImage(nmHand[k ? 1 : 0], x - S / 2, y - S / 2, S, S); } }
  hx.globalAlpha = 1;
  const wx = 24 + ((lvl.beats >> 4) % 2) * 260, wy = 22, W = 170, H = 150; hx.fillStyle = "#000"; hx.fillRect(wx, wy, W, H); hx.strokeStyle = "#fff"; hx.lineWidth = 3; hx.strokeRect(wx, wy, W, H);
  hx.fillStyle = "#fff"; hx.fillRect(wx, wy, W, 18); hx.fillStyle = "#000"; for (let y = 3; y < 16; y += 3) hx.fillRect(wx + 24, wy + y, W - 48, 1); hx.fillStyle = "#fff"; hx.fillRect(wx + 6, wy + 3, 12, 12); hx.strokeStyle = "#000"; hx.lineWidth = 1.5; hx.strokeRect(wx + 6, wy + 3, 12, 12); hx.fillRect(wx + W - 18, wy + 3, 12, 12); hx.strokeRect(wx + W - 18, wy + 3, 12, 12); hx.strokeRect(wx + W - 18, wy + 3, 7, 7);
  const tap = P > .5 ? 6 : 0; hx.fillStyle = "#333"; hx.drawImage(nmHand[1], wx + 36 + 8, wy + 34 + 8 + tap, 96, 96); hx.globalAlpha = 1; hx.drawImage(nmHand[0], wx + 36, wy + 30 + tap, 96, 96);
  if (P > .6) { hx.strokeStyle = "#fff"; hx.lineWidth = 2; for (let k = 0; k < 3; k++) { hx.beginPath(); hx.arc(wx + 36 + 36, wy + 34 + tap, 10 + k * 8 * P, -2.6, -.5); hx.stroke(); } }
  hx.imageSmoothingEnabled = true; nmTint();
}
const BD_NIGHT = ["nmCursor", "nmHands", "nmSmile", "nmGrid", "nmCabinet", "nmSpiral"];
const BD_WEIGHT = k => { const t = bdT(); return BD_NIGHT.includes(k) ? Math.max(.06, 1 - t * 1.15) : .04 + t * t * 1.6; };   /* asleep: black and white. Awake: sunrise */

/* ---------- v56: Break of Dawn energy pass ---------- */
function nmHands(P, hy, now, b) {   /* rings of pointing hands wheeling in opposite directions; the big one in the middle snaps a quarter turn on every beat */
  hx.fillStyle = "#000"; hx.fillRect(0, 0, HW, HH); hx.imageSmoothingEnabled = false; const cx = HW / 2, cy = HH / 2, spin = 1 + hy * 2.5;
  for (let k = 5; k >= 0; k--) { const R = (34 + k * 30) * (1 + b * .15), n = 6 + k * 5, dir = k % 2 ? 1 : -1, rot = now * (.7 - k * .08) * dir * spin + (k % 2 ? lvl.beats * .05 : 0), S = 22 + k * 4;
    for (let j = 0; j < n; j++) { const a = rot + j / n * 6.283; hx.save(); hx.translate(cx + Math.cos(a) * R * 1.35, cy + Math.sin(a) * R); hx.rotate(a + 1.5708 + (k % 2 ? Math.PI : 0)); hx.globalAlpha = .45 + .55 * (1 - k / 6); hx.drawImage(nmHand[(j + k) % 3 ? 0 : 1], -S / 2, -S / 2, S, S); hx.restore(); } }
  hx.globalAlpha = 1; const q = lvl.beats * 1.5708 - clamp01(P) * 1.5708 * 0; hx.save(); hx.translate(cx, cy); hx.rotate(lvl.beats % 4 * 1.5708 + (1 - clamp01(1 - P)) * .3); const S = 64 + P * 16; hx.drawImage(nmHand[0], -S / 2, -S / 2, S, S); hx.restore();
  hx.imageSmoothingEnabled = true; nmTint();
}
function bdRush(P, hy, now, b) {   /* flying low over a wire landscape toward the sunrise; the faster the track, the faster the ground comes at you */
  const t = bdT(), c = bdPal(t), sky = bdSkyGrad(c); hx.fillStyle = sky; hx.fillRect(0, 0, HW, HH); bdStars(t, 90);
  const hz = 92, sx = HW / 2, sr = 40 + P * 6 + b * 6; const gl = hx.createRadialGradient(sx, hz, 10, sx, hz, 220); gl.addColorStop(0, c.sun); gl.addColorStop(1, "rgba(0,0,0,0)"); hx.globalAlpha = .5 + hy * .4; hx.fillStyle = gl; hx.fillRect(0, 0, HW, HH); hx.globalAlpha = 1;
  hx.fillStyle = c.sun; hx.beginPath(); hx.arc(sx, hz + 6 - t * 30, sr, Math.PI, 0); hx.fill(); hx.fillStyle = sky; for (let k = 0; k < 6; k++) hx.fillRect(sx - sr, hz - 4 - t * 30 - k * 7 + 7, sr * 2, 1 + k * .6 * (1 + b));
  bdRush.z = (bdRush.z || 0) + (.02 + hy * .14 + P * .05) * (performance.now() - (bdRush.last || performance.now())) / 16; bdRush.last = performance.now(); const Z = bdRush.z, fr = Z % 1;
  const H = (X, wz) => (Math.sin(X * .45 + wz * .31) + Math.sin(X * .17 - wz * .53) * 1.4 + Math.sin(wz * .9 + X * .05) * .5) * (Math.abs(X) < 2.2 ? .15 : 1);
  for (let k = 30; k >= 1; k--) { const z = k - fr, wz = Z + k, sc = 140 / z, y0 = hz + 300 / z; hx.beginPath(); let first = true;
    for (let X = -16; X <= 16; X += .5) { const x = sx + X * sc * 1.4, y = y0 - H(X, wz) * sc * .55 * (1 + b * .6); if (first) { hx.moveTo(x, y); first = false; } else hx.lineTo(x, y); }
    hx.lineTo(HW + 50, HH + 10); hx.lineTo(-50, HH + 10); hx.closePath(); hx.fillStyle = "#06040c"; hx.fill(); hx.strokeStyle = mixC("#ff6a8a", "#fff0c8", t); hx.globalAlpha = clamp01(1.4 - z / 22) * (.5 + hy * .5); hx.lineWidth = k < 6 ? 2 : 1; hx.stroke(); hx.globalAlpha = 1; }
  if (hy > .5) { const R = rng((now * 8) | 0); hx.strokeStyle = c.sun; hx.lineWidth = 1.5; for (let k = 0; k < 14 * hy; k++) { const a = R() * 6.283, r0 = 30 + R() * 60, r1 = r0 + 40 + P * 120; hx.globalAlpha = .5; hx.beginPath(); hx.moveTo(sx + Math.cos(a) * r0 * 2, hz + Math.sin(a) * r0); hx.lineTo(sx + Math.cos(a) * r1 * 2, hz + Math.sin(a) * r1); hx.stroke(); } hx.globalAlpha = 1; }   /* speed streaks on the loud parts */
}

  /* ---------- end of game source ---------- */
  return { W: HW, H: HH, scenes: { bdHorizon, bdBlinds, bdClock, bdFlock, bdStrata, bdDew, bdLimb, bdRush, nmSmile, nmGrid, nmCabinet, nmSpiral, nmBust, nmCursor, nmHands },
    night: BD_NIGHT, weight: BD_WEIGHT, dawn: bdT, pal: bdPal,
    hot: ["bdRush", "bdHorizon", "bdLimb", "nmHands", "nmSpiral", "nmSmile", "nmCursor"], first: "nmHands",
    bind(ctx, variant, S) { hx = ctx; hdVar = variant; lvl.beats = S.beat; lvl.bass = S.bass; lvl.hype = S.hype || 0; if (S.spec) lvl.spec = S.spec;
      if (S.tt !== undefined) tp = [S.tt, S.dur || 251]; else tp = [(S.t || 0) % 251, 251];
      if (S.drop < 999) lvl.lastDrop = performance.now() - S.drop * 1000; } };
}
