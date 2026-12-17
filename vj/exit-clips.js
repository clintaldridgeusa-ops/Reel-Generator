// eXit clip set — ported verbatim from the NOTHING REALLY MATTRESS game (Brack Box HD wall, v39-v40, game lines 867-1008).
// Acid yellow, mirrored chrome glyphs, a glowing round door in a hill, liquid stripes, a white sigil, a hoodie alien on red LEDs,
// pool caustics, field-note collage, one huge eye, a star-ring worm, ink blobs. The wrapper supplies the game globals (hx, HW/HH, hdVar, lvl).
export function ExitClips() {
  const HW = 480, HH = 216; let hx = null, hdVar = 1;
  const lvl = { beats: 0, bass: 0, en: 0, lastDrop: -1e9, spec: new Float32Array(18) };
  /* ---------- original game source (NRM lines 870-1008) ---------- */
let hdLas = [], hdSeed = 11, hdGlyph = null; const GLYPHS = {};

const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const grain = (() => { const c = document.createElement("canvas"); c.width = 128; c.height = 128; const x = c.getContext("2d"), d = x.createImageData(128, 128);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 34; } x.putImageData(d, 0, 0); return c; })();
const liq = document.createElement("canvas"); liq.width = 120; liq.height = 54; const lq = liq.getContext("2d"), lqd = lq.createImageData(120, 54);
function glyph(seed) {   /* one half of a mirrored glyph: tubes that leave the spine and hook back on themselves */
  const R = rng(seed), S = [];
  for (let k = 0; k < 7; k++) { const y0 = 30 + R() * 156, y3 = 20 + R() * 176, x3 = 70 + R() * 120, dir = R() < .5 ? -1 : 1;
    S.push({ p: [6 + R() * 26, y0, 30 + R() * 80, y0 + (R() - .5) * 90, x3 - 40 + R() * 40, y3 + (R() - .5) * 90, x3, y3], curl: 8 + R() * 14, dir, w: 1 + R() * .6 }); }
  return S;
}
function tube(path, w, P) { for (const [lw, c] of [[26 * w, "#0b0b0b"], [19 * w, "#f4f1e6"], [12 * w, "#0b0b0b"], [3 * w, "#f4f1e6"]]) { hx.lineWidth = lw + P * 2; hx.strokeStyle = c; hx.stroke(path); } }
function sigil(P, hy, now) {
  const key = hdVar + ":" + (lvl.beats >> 5); if (!GLYPHS[key]) GLYPHS[key] = glyph(hdVar * 7 + (lvl.beats >> 5) * 131); hdGlyph = GLYPHS[key];
  const yl = .25 + .75 * hy; hx.fillStyle = `rgb(${232 * yl | 0},${255 * yl | 0},${26 * yl | 0})`; hx.fillRect(0, 0, HW, HH);
  hx.save(); hx.translate(HW / 2, HH / 2); const sc = .78 + P * .07 + lvl.bass * .03; hx.scale(sc, sc); hx.translate(0, -HH / 2);
  hx.lineCap = "round"; hx.lineJoin = "round";
  for (const side of [1, -1]) { hx.save(); hx.scale(side, 1);
    hdGlyph.forEach((st, i) => { const [a, b, c, d, e, f2, x3, y3] = st.p, wob = Math.sin(now * 1.4 + i) * 4 * lvl.en, pa = new Path2D();
      pa.moveTo(a, b); pa.bezierCurveTo(c, d + wob, e, f2 - wob, x3, y3); pa.arc(x3, y3 + st.curl * st.dir, st.curl, -Math.PI / 2 * st.dir, Math.PI * .9 * st.dir, st.dir < 0);
      tube(pa, st.w * (i === lvl.beats % 7 ? 1 + P * .35 : 1), P * (i === lvl.beats % 7 ? 1 : 0)); });
    hx.restore(); }
  const sp = new Path2D(); sp.moveTo(0, 8); sp.bezierCurveTo(-18, 70, 18, 140, 0, 208); tube(sp, 1.2, P);   /* the spine */
  const st = 14 + P * 10; hx.fillStyle = P > .6 ? "#e8ff1a" : "#f4f1e6"; hx.beginPath(); hx.moveTo(0, 108 - st); hx.quadraticCurveTo(0, 108, st * .6, 108); hx.quadraticCurveTo(0, 108, 0, 108 + st); hx.quadraticCurveTo(0, 108, -st * .6, 108); hx.quadraticCurveTo(0, 108, 0, 108 - st); hx.fill();
  hx.restore();
}
function door(P, hy, now, b) {
  const sky = hx.createLinearGradient(0, 0, 0, HH); sky.addColorStop(0, "#1b1240"); sky.addColorStop(.45, "#5a3a86"); sky.addColorStop(.75, "#ff8a4a"); sky.addColorStop(1, "#ffd27a"); hx.fillStyle = sky; hx.fillRect(0, 0, HW, HH);
  hx.globalAlpha = .12 + hy * .35; ["#ff3b3b", "#ff9a2a", "#ffe23a", "#4ee06a", "#3aa8ff", "#7a4dff"].forEach((c, k) => { hx.strokeStyle = c; hx.lineWidth = 5; hx.beginPath(); hx.arc(HW / 2, HH + 40, 260 - k * 5, Math.PI, 0); hx.stroke(); }); hx.globalAlpha = 1;
  const hill = hx.createLinearGradient(0, 0, HW, 0); hill.addColorStop(0, "#c7742a"); hill.addColorStop(.35, "#4d6b23"); hill.addColorStop(.75, "#1f5a4a"); hill.addColorStop(1, "#0e3a3a"); hx.fillStyle = hill;
  hx.beginPath(); hx.moveTo(0, HH); for (let x = 0; x <= HW; x += 6) hx.lineTo(x, 70 + Math.pow(Math.abs(x - HW / 2) / (HW / 2), 2) * 110 - Math.sin(x * .7) * 2 - (Math.sin(x * .13 + now * 2) * 1.5 * lvl.en)); hx.lineTo(HW, HH); hx.fill();
  const cx = HW / 2, cy = 150, R = 46, drop = Math.max(0, 1 - (performance.now() - lvl.lastDrop) / 1400);
  const glow = hx.createRadialGradient(cx, cy, 4, cx, cy, 130); glow.addColorStop(0, `rgba(255,236,190,${.25 + P * .45 + drop * .6})`); glow.addColorStop(1, "rgba(255,200,120,0)"); hx.fillStyle = glow; hx.fillRect(0, 0, HW, HH);
  hx.fillStyle = "#3a2214"; hx.beginPath(); hx.arc(cx, cy, R + 6, 0, 7); hx.fill();
  hx.fillStyle = drop > .2 ? `rgba(255,250,235,${drop})` : "#5a3420"; hx.beginPath(); hx.arc(cx, cy, R, 0, 7); hx.fill();
  if (drop <= .2) { hx.strokeStyle = "#2a160c"; hx.lineWidth = 2; for (let x = cx - R + 8; x < cx + R; x += 9) { const h = Math.sqrt(Math.max(0, R * R - (x - cx) ** 2)); hx.beginPath(); hx.moveTo(x, cy - h); hx.lineTo(x, cy + h); hx.stroke(); } }
  hx.strokeStyle = "#c9a15a"; hx.lineWidth = 3; hx.lineCap = "round";   /* the metal arch over the door */
  for (const s of [1, -1]) { hx.beginPath(); hx.moveTo(cx + s * (R + 10), cy + 10); hx.bezierCurveTo(cx + s * (R + 22), cy - 50, cx + s * 30, cy - 70, cx + s * 6, cy - 58); hx.quadraticCurveTo(cx + s * 18, cy - 82, cx, cy - 92); hx.stroke(); }
  const og = hx.createRadialGradient(cx, cy - 92, 0, cx, cy - 92, 20 + P * 26); og.addColorStop(0, "rgba(255,240,255,.95)"); og.addColorStop(.3, "rgba(190,150,255,.6)"); og.addColorStop(1, "rgba(120,80,255,0)"); hx.fillStyle = og; hx.fillRect(cx - 60, cy - 150, 120, 120);
  hx.globalCompositeOperation = "lighter"; [[-30, "#ff6a3a"], [-12, "#ffd06a"], [8, "#6affb0"], [24, "#6ab0ff"]].forEach(([dy, c], k) => { hx.globalAlpha = (.15 + P * .4) * (1 - k * .15); hx.fillStyle = c; hx.beginPath(); hx.arc(cx, cy + dy, 6 + P * 6, 0, 7); hx.fill(); }); hx.globalAlpha = 1; hx.globalCompositeOperation = "source-over";
  hx.fillStyle = "#c99a5a"; hx.beginPath(); hx.moveTo(cx - 14, cy + R + 4); hx.lineTo(cx + 14, cy + R + 4); hx.lineTo(cx + 70, HH); hx.lineTo(cx - 70, HH); hx.fill();   /* the path */
  for (let k = 0; k < 40; k++) { const x = (k * 97) % HW, y = 190 + (k * 31) % 26, sw = Math.sin(now * 2 + k) * 3 * (.3 + b); hx.strokeStyle = k % 3 ? "#2f6b2a" : "#5fa83a"; hx.lineWidth = 2; hx.beginPath(); hx.moveTo(x, HH); hx.quadraticCurveTo(x + sw, y + 8, x + sw * 2, y); hx.stroke(); }
}
function liquid(P, hy, now, b) {   /* black and cream stripes that melt with the bass */
  const d = lqd.data, k = 1.4 + hy * 1.4;
  for (let y = 0; y < 54; y++) for (let x = 0; x < 120; x++) { const cx = (x - 60) / 30, cy = (y - 27) / 30, rr = Math.hypot(cx, cy);
    const v = Math.sin(Math.abs(cx) * 2.2 + Math.sin(cy * 3 + now * .9) * (1 + b * 1.5) + now * .6) + Math.sin(rr * 3.2 - now * (1 + lvl.en * 2) - lvl.beats * .4) * .8 + Math.cos(cy * 2.4 - now * .4) * .5;
    const f = (v * k % 1 + 1) % 1, on = f < .5, i = (y * 120 + x) * 4, cream = on ? 1 : 0, edge = Math.min(1, Math.abs(f - .5) * 8, Math.min(f, 1 - f) * 8);
    const yel = P > .55 && ((x + y + lvl.beats * 7) % 31 < 4);
    const val = cream ? (.35 + .65 * hy) : .04; d[i] = (yel ? 232 : 244) * val; d[i + 1] = (yel ? 255 : 241) * val; d[i + 2] = (yel ? 26 : 230) * val; d[i + 3] = 255 * (.6 + .4 * edge); }
  hx.fillStyle = "#0b0b0b"; hx.fillRect(0, 0, HW, HH); lq.putImageData(lqd, 0, 0); hx.imageSmoothingEnabled = true; hx.drawImage(liq, 0, 0, HW, HH);
}
function flake(P, hy, now) {   /* a white sigil turning slowly on indigo, eight arms */
  const bg = hx.createRadialGradient(HW / 2, HH / 2, 10, HW / 2, HH / 2, 260); bg.addColorStop(0, "#3a2a8a"); bg.addColorStop(1, "#0a0820"); hx.fillStyle = bg; hx.fillRect(0, 0, HW, HH);
  const R = rng(hdVar * 13 + (lvl.beats >> 4)), arms = [];
  for (let k = 0; k < 5; k++) arms.push([.2 + R() * .75, 6 + R() * 22, R() < .5]);
  hx.save(); hx.translate(HW / 2, HH / 2); hx.rotate(now * .15 + lvl.beats * .02); const sc = (.9 + P * .15) * 1.0; hx.scale(sc, sc);
  hx.strokeStyle = "#f4f1e6"; hx.fillStyle = "#f4f1e6"; hx.lineCap = "round"; hx.shadowColor = "#b9a8ff"; hx.shadowBlur = 8 + P * 14;
  for (let a = 0; a < 8; a++) { hx.save(); hx.rotate(a * Math.PI / 4); hx.lineWidth = 4; hx.beginPath(); hx.moveTo(0, 0); hx.lineTo(0, -92); hx.stroke();
    for (const [t, l, ring] of arms) { const y = -92 * t; hx.lineWidth = 3; hx.beginPath(); hx.moveTo(0, y); hx.lineTo(l * .7, y - l); hx.moveTo(0, y); hx.lineTo(-l * .7, y - l); hx.stroke(); if (ring) { hx.lineWidth = 2; hx.beginPath(); hx.arc(0, y, 4 + P * 3, 0, 7); hx.stroke(); } }
    hx.beginPath(); hx.arc(0, -96, 5, 0, 7); hx.fill(); hx.restore(); }
  hx.beginPath(); hx.arc(0, 0, 10 + P * 8, 0, 7); hx.fill(); hx.restore(); hx.shadowBlur = 0;
}

function alien(P, hy, now, b) {   /* a little alien in a hoodie dances on a red LED panel; the edges are torn-up video */
  for (let y = 0; y < HH; y += 3) { const off = Math.sin(y * .21 + now * 9) * 30 * (.3 + hy) + Math.sin(y * .05 - now * 3) * 40, c = (y / 3 + (now * 20 | 0)) % 4;
    hx.fillStyle = ["#19e6ff", "#ff2fd0", "#2a39ff", "#b8ffef"][c]; hx.fillRect(0, y, HW, 3); hx.fillStyle = ["#7a00ff", "#00ffb0", "#ff2fd0", "#1b1bff"][(c + 1) % 4]; hx.fillRect((off + y * 7) % HW, y, 60 + Math.abs(off), 3); }
  const X0 = 120, Y0 = 10, W = 240, H = 196; hx.fillStyle = "#2a0004"; hx.fillRect(X0, Y0, W, H);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 10; x++) { const on = .35 + .65 * ((Math.sin(x * .9 + y * .7 + now * 3 + lvl.beats) + 1) / 2) * (.4 + hy * .6) + P * .2; hx.fillStyle = `rgb(${Math.min(255, 255 * on) | 0},${18 * on | 0},${24 * on | 0})`; hx.fillRect(X0 + 6 + x * 23.4, Y0 + 6 + y * 23.4, 18, 18); }
  hx.strokeStyle = "#e8ff1a"; hx.lineWidth = 2; hx.strokeRect(X0, Y0, W, H);
  const cx = X0 + W / 2, by = Y0 + 104, ph = lvl.beats % 4, sway = Math.sin(now * 6) * 6 * (.3 + hy), hop = P * 10, arm = ph % 2 ? -1 : 1;
  hx.save(); hx.translate(cx + sway, by - hop); hx.lineCap = "round";
  hx.strokeStyle = "#8d9a3a"; hx.lineWidth = 7; hx.beginPath(); hx.moveTo(-8, 40); hx.lineTo(-14 - ph * 2, 78); hx.moveTo(8, 40); hx.lineTo(16, 60 + arm * 8); hx.lineTo(10, 80); hx.stroke();   /* legs */
  hx.fillStyle = "#2b2f4a"; hx.beginPath(); hx.moveTo(-22, -14); hx.lineTo(22, -14); hx.lineTo(18, 42); hx.lineTo(-18, 42); hx.fill();   /* hoodie */
  hx.fillStyle = "#f4f1e6"; hx.fillRect(-6, 2, 12, 12); hx.fillStyle = "#111"; hx.font = "bold 11px monospace"; hx.fillText("X", -3.5, 12);
  hx.strokeStyle = "#2b2f4a"; hx.lineWidth = 8; hx.beginPath(); hx.moveTo(-20, -10); hx.lineTo(-44, -14 + arm * 14); hx.moveTo(20, -10); hx.lineTo(44, -14 - arm * 14); hx.stroke();
  hx.fillStyle = "#8d9a3a"; hx.beginPath(); hx.arc(-46, -14 + arm * 14, 4, 0, 7); hx.arc(46, -14 - arm * 14, 4, 0, 7); hx.fill();
  hx.fillStyle = "#9aa848"; hx.beginPath(); hx.ellipse(0, -30, 14, 18, Math.sin(now * 6) * .15, 0, 7); hx.fill(); hx.fillStyle = "#6a6a7a"; hx.beginPath(); hx.arc(0, -36, 15, Math.PI, 0); hx.fill();
  hx.fillStyle = "#fff36a"; hx.shadowColor = "#fff36a"; hx.shadowBlur = 6 + P * 12; hx.beginPath(); hx.ellipse(-6, -28, 4, 2.5, .3, 0, 7); hx.ellipse(6, -28, 4, 2.5, -.3, 0, 7); hx.fill(); hx.shadowBlur = 0;
  hx.restore();
}
function caustic(P, hy, now, b) {   /* liquid chrome light, like sun through a pool, with a checkerboard strip */
  const d = lqd.data;
  for (let y = 0; y < 54; y++) for (let x = 0; x < 120; x++) { const u = x / 12, v = y / 12;
    const w1 = Math.sin(u * 1.7 + Math.sin(v * 1.3 + now) * 1.4 + now * .7), w2 = Math.sin(v * 2.1 + Math.sin(u * 1.1 - now * .8) * 1.6 - now * .5), w3 = Math.sin((u + v) * 1.3 + b * 2 + now * .3);
    const c = Math.pow(1 - Math.abs(w1 * w2), 6) + Math.pow(1 - Math.abs(w3), 10) * .5, i = (y * 120 + x) * 4, h = (w1 + w2 + 2) / 4, k = .3 + .7 * hy;
    d[i] = Math.min(255, (40 + 215 * (h > .5 ? 1 : h * 2)) * k + c * 200); d[i + 1] = Math.min(255, (30 + 180 * Math.abs(.5 - h) * 2) * k + c * 200); d[i + 2] = Math.min(255, (120 * (1 - h) + 80 * w3 * w3) * k + c * 220); d[i + 3] = 255; }
  lq.putImageData(lqd, 0, 0); hx.imageSmoothingEnabled = true; hx.drawImage(liq, 0, 0, HW, HH);
  for (let x = 0; x < HW; x += 12) for (let y = 0; y < 2; y++) { hx.fillStyle = ((x / 12 + y + (lvl.beats % 2)) % 2) ? "#0b0b0b" : "#f4f1e6"; hx.fillRect(x, HH - 24 + y * 12, 12, 12); }
  const bx = 24 + (lvl.beats % 6) * 76; hx.fillStyle = "#0b0b0b"; for (let k = 0; k < 6; k++) { hx.beginPath(); hx.arc(24 + k * 86, 14, 6, 0, 7); hx.fill(); } hx.fillStyle = "#e8ff1a"; hx.beginPath(); hx.arc(24 + (lvl.beats % 6) * 86, 14, 6 + P * 3, 0, 7); hx.fill();
}
function collage(P, hy, now, b) {   /* field notes from somewhere weird: white ink on black, things show up one beat at a time */
  hx.fillStyle = "#070707"; hx.fillRect(0, 0, HW, HH);
  hx.fillStyle = "#ff8ae0"; hx.beginPath(); hx.ellipse(250, 90, 46 + P * 8, 38, .4, 0, 7); hx.fill();
  hx.fillStyle = "#e8ff1a"; hx.beginPath(); hx.ellipse(90, 170, 70, 30 + b * 8, -.2, 0, 7); hx.fill();
  const n = 1 + lvl.beats % 9, ink = "#f4f1e6"; hx.strokeStyle = ink; hx.fillStyle = ink; hx.lineWidth = 2; hx.lineCap = "round";
  const items = [
    () => { hx.save(); hx.translate(240, 120); const sw = Math.sin(now * 2) * .08; hx.rotate(sw); hx.beginPath(); hx.moveTo(-6, 0); hx.quadraticCurveTo(-10, -40, -4, -60); hx.lineTo(4, -60); hx.quadraticCurveTo(10, -40, 6, 0); hx.fill();
      hx.beginPath(); hx.ellipse(0, -66, 40 + P * 6, 18, 0, Math.PI, 0); hx.fill(); hx.strokeStyle = "#070707"; for (let k = -34; k <= 34; k += 6) { hx.beginPath(); hx.moveTo(k * .7, -62); hx.lineTo(k, -50); hx.stroke(); } hx.restore(); },   /* mushroom */
    () => { for (let k = 0; k < 6; k++) { const x = 400 + (k % 3) * 24, y = 150 + (k / 3 | 0) * 24, ph = (k + lvl.beats) % 6 / 5; hx.beginPath(); hx.arc(x, y, 8, 0, 7); hx.stroke(); hx.fillStyle = ink; hx.beginPath(); hx.arc(x + (ph - .5) * 16, y, 8, -1.57, 1.57); hx.fill(); } },   /* moon phases */
    () => { const pts = [[40, 30], [60, 20], [80, 30], [80, 52], [60, 62], [40, 52]]; hx.beginPath(); pts.forEach(([x, y], k) => k ? hx.lineTo(x, y) : hx.moveTo(x, y)); hx.closePath(); hx.stroke(); hx.beginPath(); hx.moveTo(80, 30); hx.lineTo(104, 18); hx.moveTo(40, 52); hx.lineTo(20, 66); hx.moveTo(60, 62); hx.lineTo(60, 86); hx.stroke(); hx.font = "10px monospace"; hx.fillText("OH", 104, 16); hx.fillText("N", 12, 76); },   /* a made-up molecule */
    () => { for (let k = 0; k < 4; k++) { const x = 330 + k * 30, y = 40 + (k % 2) * 10, rr = 7 + (k === lvl.beats % 4 ? P * 6 : 0); hx.beginPath(); for (let a = 0; a < 10; a++) { const R = a % 2 ? rr * .4 : rr; hx.lineTo(x + Math.cos(a * .628 - 1.57) * R, y + Math.sin(a * .628 - 1.57) * R); } hx.fill(); } },   /* stars */
    () => { hx.beginPath(); hx.ellipse(150, 40, 22, 11, 0, 0, 7); hx.stroke(); hx.beginPath(); hx.arc(150 + Math.sin(now) * 8, 40, 6, 0, 7); hx.fill(); },   /* the eye */
    () => { hx.strokeRect(350, 170, 110, 36); hx.beginPath(); for (let x = 0; x <= 110; x += 4) hx.lineTo(350 + x, 200 - Math.abs(Math.sin(x * .09 + now) * 18 + Math.sin(x * .31) * 6) * (.4 + (lvl.spec[(x / 7 | 0) % 18] || 0))); hx.stroke(); },   /* a mountain readout, live */
    () => { hx.save(); hx.translate(120, 110); for (let k = 0; k < 9; k++) { const x = k * 12, y = Math.sin(k * .8 + now * 3) * 4; hx.beginPath(); hx.ellipse(x, y, 7, 9, 0, 0, 7); hx.stroke(); hx.beginPath(); hx.moveTo(x, y + 9); hx.lineTo(x - 3 + Math.sin(now * 8 + k) * 3, y + 18); hx.stroke(); } hx.restore(); },   /* a little many-legged thing */
    () => { hx.beginPath(); hx.arc(400, 90, 26, 0, 7); hx.stroke(); hx.beginPath(); hx.arc(400, 90, 36, 0, 7); hx.stroke(); hx.beginPath(); hx.moveTo(360, 90); hx.lineTo(440, 90); hx.moveTo(400, 50); hx.lineTo(400, 130); hx.stroke(); hx.beginPath(); hx.arc(400 + Math.cos(now) * 14, 90 + Math.sin(now * 1.3) * 10, 9 + P * 4, 0, 7); hx.fill(); },   /* a rock in the crosshairs */
    () => { hx.font = "bold 34px monospace"; hx.fillStyle = P > .6 ? "#e8ff1a" : ink; hx.fillText("eXit", 20, 140); }
  ];
  for (let k = 0; k < n; k++) items[k]();
  hx.globalAlpha = .4; for (let k = 0; k < 3; k++) hx.drawImage(grain, k * 128 - (now * 40 % 128), 0, 128, 128, k * 160, 0, 160, HH); hx.globalAlpha = 1;
}
function eye(P, hy, now, b) {   /* one huge eye. The iris is the spectrum; the pupil opens with the bass. It blinks. */
  hx.fillStyle = "#0b0b0b"; hx.fillRect(0, 0, HW, HH);
  for (let k = 0; k < 9; k++) { hx.strokeStyle = k % 2 ? "#e8ff1a" : "#ff8ae0"; hx.globalAlpha = .12 + hy * .2; hx.lineWidth = 3; hx.beginPath(); hx.ellipse(HW / 2, HH / 2, 60 + k * 30 + (now * 30 % 30), 30 + k * 15 + (now * 15 % 15), 0, 0, 7); hx.stroke(); } hx.globalAlpha = 1;
  const bl = (now % 6.3) < .18 ? 1 - Math.abs((now % 6.3) - .09) / .09 : 0, open = (1 - bl) * (1 - .25 * (1 - hy)), cx = HW / 2, cy = HH / 2, W = 150, H = 70 * open;
  hx.save(); hx.beginPath(); hx.moveTo(cx - W, cy); hx.quadraticCurveTo(cx, cy - H * 2, cx + W, cy); hx.quadraticCurveTo(cx, cy + H * 2, cx - W, cy); hx.closePath(); hx.fillStyle = "#f4f1e6"; hx.fill(); hx.clip();
  const lx = cx + Math.sin(now * .7) * 50 + Math.sin(now * 2.3) * 8, ly = cy + Math.sin(now * .5) * 14;
  for (let k = 0; k < 72; k++) { const a = k / 72 * 6.283, v = lvl.spec[k % 18] || 0, r1 = 20 + b * 22, r2 = 48 + v * 16; hx.strokeStyle = k % 2 ? "#c7d900" : "#ff4fb8"; hx.lineWidth = 3; hx.beginPath(); hx.moveTo(lx + Math.cos(a) * r1, ly + Math.sin(a) * r1); hx.lineTo(lx + Math.cos(a) * r2, ly + Math.sin(a) * r2); hx.stroke(); }
  hx.fillStyle = "#0b0b0b"; hx.beginPath(); hx.arc(lx, ly, 18 + b * 22, 0, 7); hx.fill(); hx.fillStyle = "#f4f1e6"; hx.beginPath(); hx.arc(lx - 8, ly - 8, 5, 0, 7); hx.fill(); hx.restore();
  hx.strokeStyle = "#0b0b0b"; hx.lineWidth = 10; hx.beginPath(); hx.moveTo(cx - W, cy); hx.quadraticCurveTo(cx, cy - H * 2, cx + W, cy); hx.quadraticCurveTo(cx, cy + H * 2, cx - W, cy); hx.stroke();
  for (let k = -5; k <= 5; k++) { const x = cx + k * 24, y = cy - H * (1 - (k / 6) ** 2) * 1.0 - 4; hx.lineWidth = 5; hx.beginPath(); hx.moveTo(x, y); hx.lineTo(x + k * 3, y - 18 - P * 8); hx.stroke(); }
}
function worm(P, hy, now, b) {   /* a tunnel of turning star-rings, forever */
  hx.fillStyle = "#0b0b0b"; hx.fillRect(0, 0, HW, HH); const sp = now * (.5 + hy * 1.6) + lvl.beats * .05, N = 16, pts = 5 + hdVar % 4;
  const RINGS = []; for (let i = N; i > 0; i--) RINGS.push([((i - sp) % N + N) % N + .3, i]); RINGS.sort((a, c) => a[0] - c[0]);
  for (const [z, i] of RINGS) { const s2 = 200 / z, cx = HW / 2 + Math.sin(z * .6 + now) * 30 * (.3 + b), cy = HH / 2 + Math.cos(z * .5 + now * .8) * 14, idx = Math.floor(i - sp + 1000);
    hx.fillStyle = idx % 2 ? "#e8ff1a" : "#0b0b0b"; hx.strokeStyle = "#f4f1e6"; hx.lineWidth = Math.max(1, 6 / z); hx.beginPath();
    for (let a = 0; a <= pts * 2; a++) { const ang = a / (pts * 2) * 6.283 + z * .3 + now * .4, rr = s2 * (a % 2 ? .72 + P * .1 : 1); hx.lineTo(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr * .8); } hx.closePath(); hx.fill(); hx.stroke(); }
  hx.fillStyle = `rgba(255,255,240,${.3 + P * .6})`; hx.beginPath(); hx.arc(HW / 2, HH / 2, 6 + P * 8, 0, 7); hx.fill();
}
function blob(P, hy, now, b) {   /* ink blobs that melt into each other */
  const d = lqd.data, B = []; for (let k = 0; k < 6; k++) B.push([60 + Math.sin(now * (.3 + k * .11) + k * 2) * 46, 27 + Math.cos(now * (.4 + k * .07) + k) * 20, 6 + k % 3 * 2 + b * 3 + (k === lvl.beats % 6 ? P * 4 : 0)]);
  const alt = hdVar % 2;
  for (let y = 0; y < 54; y++) for (let x = 0; x < 120; x++) { let f = 0; for (const [bx, by, br] of B) f += br * br / ((x - bx) ** 2 + (y - by) ** 2 + 1); const i = (y * 120 + x) * 4;
    let c = f > 1.15 ? (alt ? [255, 138, 224] : [232, 255, 26]) : f > .95 ? [11, 11, 11] : f > .8 ? [244, 241, 230] : ((x + y + (now * 8 | 0)) % 8 < 4 ? [20, 12, 30] : [11, 11, 11]); const k2 = .35 + .65 * hy; d[i] = c[0] * k2; d[i + 1] = c[1] * k2; d[i + 2] = c[2] * k2; d[i + 3] = 255; }
  lq.putImageData(lqd, 0, 0); hx.imageSmoothingEnabled = true; hx.drawImage(liq, 0, 0, HW, HH);
}


  /* ---------- end of game source ---------- */
  return { W: HW, H: HH, scenes: { sigil, door, alien, liquid, caustic, collage, flake, eye, worm, blob },
    hot: ["sigil", "alien", "caustic", "worm", "blob", "eye"], first: "sigil",
    bind(ctx, variant, S) { hx = ctx; hdVar = variant; lvl.beats = S.beat; lvl.bass = S.bass; lvl.en = S.hype || 0; if (S.spec) lvl.spec = S.spec;
      lvl.lastDrop = S.drop < 900 ? performance.now() - S.drop * 1000 : -1e9; } };
}
