// Got That round 2 (Clint 12/16): three rebuilt/new clips that sit beside the 3D mug head and koi rider.
//   hwr3d    — the HWR-1 Harmonic Wavefield Resonator as a live 3D cutaway on a drafting sheet (Blender model assets/3d/hwr.glb):
//              blue standing-wave strands inside the glass cavity (shader-bent straight tubes, sin(n*pi*s/L)), red nodes, a slow orbit.
//              bass = strand amplitude · kick = nodes flash · each bar the mode n steps up (1..8) · drop = the assembly explodes along
//              its axis and blueprint callouts draw in · title block, mode boxes and a live response curve on a crisp Canvas2D layer
//   peek2    — clean thick-ink peekers (after Clint's peek sheet): faces slide in from every edge on the beat, chomp on the snare,
//              eyes dart, fingers drum on the hats; the frame tilts and breathes; drop = all scream, camera dives into one mouth
//   campfire — the sketchbook crew in one scene: DJ smiley on a sampler, three-eyed toad with a Y mug, sleeping smiley cat,
//              puddle ghost, the big drippy mushroom, eye-jelly overhead; boiling ink lines; everyone grooves on the beat
import { build } from "../glsl/chunks.js";
import { loadGLB, drawTree, M4 } from "../core/mesh.js";
import { VS, FS } from "./gotthat3d.js";

const PAPER = build(`uniform float uT; uniform vec3 uInk;
void main(){ vec2 uv=vUv; float asp=uRes.x/uRes.y; vec2 a=uv*vec2(asp,1.); float px=1./uRes.y;
  vec3 c=vec3(1.,1.,1.02)*(.98+.03*fbm2(a*5.,3));
  vec2 g=a*24.; float l1=max(smoothstep(px*30.,0.,abs(fract(g.x)-.5)*.04),smoothstep(px*30.,0.,abs(fract(g.y)-.5)*.04));
  vec2 g2=a*4.8; float l2=max(smoothstep(px*1.6,0.,abs(fract(g2.x)-.5)/4.8),smoothstep(px*1.6,0.,abs(fract(g2.y)-.5)/4.8));
  c=mix(c,vec3(.6,.72,.95),l1*.18); c=mix(c,vec3(.45,.6,.9),l2*.28);
  vec2 q=abs(uv-.5)-vec2(.5-.018*1.,.5-.035); float fr=max(q.x*asp,q.y); c=mix(c,uInk,smoothstep(px*1.5,0.,abs(fr+.004))*.8);
  c*=1.-.06*pow(length(uv-.5)*1.2,2.);
  o=vec4(c,1.); }`, ["hash", "noise"]);
const OVER = build(`uniform sampler2D tC; void main(){ vec4 t=texture(tC,vUv); o=vec4(t.rgb*t.a,t.a); }`, []);
const COPY = build(`uniform sampler2D tC; void main(){ o=vec4(texture(tC,vUv).rgb,1.); }`, []);

const proj = (VP, p) => { const x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
  return [(x / w * .5 + .5), (1 - (y / w * .5 + .5))]; };
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

export function GotThatR2(gx) {
  const pMesh = gx.program(FS, "gtR2Mesh", VS), pPaper = gx.program(PAPER, "gtR2Paper"), pOver = gx.program(OVER, "gtR2Over"), pCopy = gx.program(COPY, "gtR2Copy"), models = {};
  const base = new URL("../", import.meta.url).href;
  const loading = loadGLB(gx, base + "assets/3d/hwr.glb.js").then(m => models.hwr = m).catch(e => console.warn("[REEL] 3D model hwr", e));
  const mkCv = () => { const cv = document.createElement("canvas"), g = cv.getContext("2d"); return { cv, g, tex: gx.texture(null, { w: 2, h: 2 }) }; };
  const sizeCv = (C, T) => { const W = Math.min(T.w, 1920), H = Math.round(W * T.h / T.w); if (C.cv.width !== W || C.cv.height !== H) { C.cv.width = W; C.cv.height = H; } return [W, H]; };

  /* ---------------- hwr3d ---------------- */
  const HO = mkCv(); let hs = null;
  const PARTS = [["hwr_inL", "INPUT", "TRANSDUCER"], ["hwr_wgL", "WAVEGUIDE", "(MATCH)"], ["hwr_cpL", "MODE COUPLER", "(\u03BA)"], ["hwr_glass", "RESONANT CAVITY", "(Rn, Qn)"],
    ["hwr_cpR", "MODE COUPLER", "(\u03BA)"], ["hwr_phase", "PHASE CONTROL", "(\u0394\u03C6)"], ["hwr_inR", "OUTPUT", "(SHAPED FIELD)"]];
  const PART_P = { hwr_inL: [-2.1, 0, 0], hwr_wgL: [-1.58, .3, 0], hwr_cpL: [-.85, .6, 0], hwr_glass: [0, .52, 0], hwr_cpR: [.85, .6, 0], hwr_phase: [.9, 1.0, .1], hwr_inR: [2.1, 0, 0] };
  function hwr3d(T, a) { const m = models.hwr, { P, hy, now, S, beat, phase } = a, asp = T.w / T.h, dr = S.drop < 900 ? S.drop : 99, bar = Math.floor(beat / 4);
    gx.gl.clearDepth(1); gx.clear(T, [0, 0, 0, 1]); gx.gl.clear(gx.gl.DEPTH_BUFFER_BIT);
    gx.pass(pPaper, T, { uT: now, uInk: [.1, .14, .3] }); if (!m) return;
    if (!hs) hs = { n: 1, lb: -1, fl: 0, amp: 0 };
    if (bar !== hs.lb) { hs.lb = bar; hs.n = dr < 6 ? 8 : 1 + (bar % 8); }
    hs.fl = Math.max(hs.fl * .88, P); hs.amp += ((.16 + .5 * (S.bass || 0) * (.5 + hy) + (dr < 3 ? .25 : 0)) - hs.amp) * .15;
    const ex = dr < 7 ? ease(dr / .6) * (1 - ease((dr - 5.5) / 1.5)) : 0;   // explode out on the hit, hold, settle back
    const orb = Math.sin(now * .11) * .55 * (1 - ex * .6), d = 6.3 - hy * .5 + ex * 2.8;
    const eye = [Math.sin(orb) * d, 1.6 + Math.sin(now * .2) * .35, Math.cos(orb) * d], at = [0, -.35, 0];
    const V = M4.look(eye, at), Pm = M4.persp(.55, asp, .1, 60), VP = M4.mul(Pm, V);
    const bs = { uKey: [.4, .9, .6], uRim: [.6, .75, 1], uInk: [.08, .1, .2], uRes2: T.h / 432, uHatch: 1, uWave: [0, 0, 0, 0], uWave2: [0, 0, 0, 0], uWave2Dir: [0, 0, 1], uWaveAx: [1, 0, 0], uWaveDir: [0, 1, 0], uWaveW: [-9, -8], uCurl: 0, uCurlDir: [1, 0, 0], uVP: VP, uCamP: eye };
    const e = ex, pose = { hwr_node: { hide: true },
      hwr_inL: { t: [-1.3 * e, 0, 0] }, hwr_inR: { t: [1.3 * e, 0, 0] }, hwr_wgL: { t: [-.85 * e, 0, 0] }, hwr_wgR: { t: [.85 * e, 0, 0] },
      hwr_flL: { t: [-.5 * e, 0, 0] }, hwr_flR: { t: [.5 * e, 0, 0] }, hwr_cpL: { t: [-.2 * e, .35 * e, 0], r: [now * .5 * e, 0, 0] }, hwr_cpR: { t: [.2 * e, .35 * e, 0], r: [-now * .5 * e, 0, 0] },
      hwr_shell: { t: [0, .2 * e, -1.0 * e] }, hwr_hump: { t: [0, .55 * e, -.4 * e] }, hwr_phase: { t: [.5 * e, .6 * e, .5 * e], r: [0, now * e, 0] }, hwr_base: { t: [0, -.6 * e, 0] } };
    const L = 2.3, k = hs.n * Math.PI / L, om = now * (6 + hs.n), deform = {};
    for (let i = 0; i < 13; i++) { const f = (i - 6) / 6, A = hs.amp * 1.05 * f * (.75 + .25 * Math.cos(om + i * .1));
      deform["hwr_s" + i] = { uWave: [A, k, 0, 0], uWaveAx: [1, 0, 0], uWaveDir: [0, 1, 0], uWave2: [A * .35, k, 0, 0], uWave2Dir: [0, 0, 1], uWaveW: [-9, -8] }; }
    const matU = mt => mt.name === "blue" ? { uEmis: 1 } : {};
    const thin = mt => mt.name === "blue" || mt.name === "bluel" ? .004 : mt.name === "ink" ? .005 : .016;
    drawTree(gx, m, T, pMesh, bs, pose, deform, { outlineOf: thin, matU });
    const nodes = []; for (let j = 0; j <= hs.n; j++) { const x = -1.15 + j * L / hs.n; nodes.push([x, 0, 0]);
      drawTree(gx, m, T, pMesh, bs, { hwr: { hide: true }, hwr_node: { t: [x, 0, 0], s: 1 + hs.fl * 1.4 } }, {}, { outline: .012 }); }
    // ---- the drafting layer: title block, mode boxes, readouts, live response curve, callouts on the drop ----
    const [W, H] = sizeCv(HO, T), g = HO.g, u = H / 432, ink = "#1a2448", blue = "#2a6fe8";
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = "round"; g.lineJoin = "round";
    g.fillStyle = ink; g.font = `600 ${26 * u}px ui-monospace, Menlo, Consolas, monospace`; g.fillText("HWR-1", 28 * u, 44 * u);
    g.font = `600 ${20 * u}px ui-monospace, Menlo, Consolas, monospace`; g.fillText("HARMONIC WAVEFIELD RESONATOR", 130 * u, 42 * u);
    g.font = `${12 * u}px ui-monospace, Menlo, Consolas, monospace`; g.fillText("CONTROLLED INTERFERENCE / MODAL RESONANCE / ENERGY TRANSFORMATION", 130 * u, 60 * u);
    g.fillText("CONCEPTUAL SYSTEM DIAGRAM  /  REV A", W - 300 * u, 42 * u);
    g.lineWidth = 2 * u; g.strokeStyle = ink; g.beginPath(); g.moveTo(24 * u, 70 * u); g.lineTo(W - 24 * u, 70 * u); g.stroke();
    // Y sigil roundel
    const yx = W - 60 * u, yy = 112 * u, yr = 26 * u; g.beginPath(); g.arc(yx, yy, yr, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(yx - yr * .45, yy - yr * .45); g.lineTo(yx, yy); g.lineTo(yx + yr * .45, yy - yr * .45); g.moveTo(yx, yy); g.lineTo(yx, yy + yr * .6);
    g.moveTo(yx - yr * .3, yy + yr * .12); g.lineTo(yx + yr * .3, yy + yr * .12); g.moveTo(yx - yr * .3, yy + yr * .32); g.lineTo(yx + yr * .3, yy + yr * .32); g.stroke();
    // mode boxes 1..8
    for (let i = 1; i <= 8; i++) { const bx = 28 * u + (i - 1) * 30 * u, by = H - 92 * u, on = i === hs.n;
      g.fillStyle = on ? blue : "rgba(255,255,255,.6)"; g.fillRect(bx, by, 24 * u, 24 * u); g.strokeRect(bx, by, 24 * u, 24 * u);
      g.fillStyle = on ? "#fff" : ink; g.font = `600 ${14 * u}px ui-monospace, Menlo, monospace`; g.fillText(String(i), bx + 7 * u, by + 17 * u); }
    g.fillStyle = ink; g.font = `${14 * u}px ui-monospace, Menlo, monospace`;
    g.fillText(`n = ${hs.n}    f = n v / 2L    L = 0.50 m    Q = ${Math.round(180 + hs.amp * 600)}`, 28 * u, H - 106 * u);
    // live response curve: three resonance peaks riding bass / mid / high
    const cx0 = W - 300 * u, cy0 = H - 34 * u, cw = 260 * u, ch = 48 * u, pk = [S.bass || 0, S.mid || 0, S.high || 0];
    g.lineWidth = 1.5 * u; g.strokeStyle = ink; g.beginPath(); g.moveTo(cx0, cy0 - ch - 6 * u); g.lineTo(cx0, cy0); g.lineTo(cx0 + cw, cy0); g.stroke();
    g.strokeStyle = blue; g.lineWidth = 2.2 * u; g.beginPath();
    for (let x = 0; x <= 200; x++) { const f = x / 200; let y = .04; for (let j = 0; j < 3; j++) { const d0 = (f - (.18 + j * .32)) / (.012 + .02 * (1 - pk[j])); y += (.25 + .75 * pk[j]) / (1 + d0 * d0); }
      const X = cx0 + f * cw, Y = cy0 - Math.min(1.05, y) * ch; x ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke();
    g.fillStyle = ink; g.font = `${11 * u}px ui-monospace, Menlo, monospace`; ["f1", "f2", "f3"].forEach((s2, j) => g.fillText(s2, cx0 + (.18 + j * .32) * cw - 6 * u, cy0 + 14 * u));
    g.fillText("|H(f)|", cx0 - 44 * u, cy0 - ch);
    // callouts: leader lines from each part (projected) to labels along the top / bottom, drawn in over the explode
    const cAmt = dr < 7 ? ease((dr - .3) / .8) * (1 - ease((dr - 5.6) / 1)) : (bar % 16 === 15 ? .6 : 0);
    if (cAmt > .01) PARTS.forEach(([nm, l1, l2], i) => { const p0 = PART_P[nm].slice(), pp = pose[nm] && pose[nm].t; if (pp) for (let q = 0; q < 3; q++) p0[q] += pp[q];
      const [sx, sy] = proj(VP, p0), X = sx * W, Y = sy * H, top = i % 2 === 0, LX = W * (.1 + i * .13), LY = top ? 96 * u : H - 150 * u, t2 = ease(cAmt * 1.4 - i * .06);
      if (t2 <= 0) return; g.globalAlpha = Math.min(1, t2 * 1.5); g.strokeStyle = ink; g.lineWidth = 1.4 * u;
      g.beginPath(); g.moveTo(LX, LY + (top ? 18 * u : -14 * u)); g.lineTo(LX + (X - LX) * t2, LY + (top ? 18 * u : -14 * u) + (Y - LY - (top ? 18 * u : -14 * u)) * t2); g.stroke();
      g.fillStyle = ink; g.beginPath(); g.arc(X, Y, 3 * u * t2, 0, 7); g.fill();
      g.font = `600 ${13 * u}px ui-monospace, Menlo, monospace`; g.textAlign = "center"; g.fillText(l1, LX, LY); g.font = `${11 * u}px ui-monospace, Menlo, monospace`; g.fillText(l2, LX, LY + 14 * u); g.textAlign = "left"; g.globalAlpha = 1; });
    gx.upload(HO.tex, HO.cv); gx.pass(pOver, T, { tC: HO.tex }, "over");
  }

  /* ---------------- peek2 ---------------- */
  // one peeker: local frame has the frame edge on y=0 and "inward" = -y; the head rises out of the edge by `out` (0..1)
  const PK = mkCv(); let ps = null;
  const NAILS = "#7fc8f0", INK = "#141018", SKIN = "#fbf7ef";
  function peekHead(g, u, h, t, snare, hat, scream) { const R = 64 * u * h.sc, out = h.out, cy = R * 1.05 - out * R * 2.15, mo = Math.min(1, .25 + .75 * Math.max(h.chomp, scream));
    g.lineWidth = 5 * u * Math.max(.8, h.sc); g.strokeStyle = INK; g.lineJoin = "round"; g.lineCap = "round";
    g.save(); g.translate(0, cy); g.rotate(h.tilt);
    if (h.hair === 3) { g.fillStyle = "#ff8a2a"; g.beginPath(); g.ellipse(0, -R * .08, R * 1.22, R * 1.28, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = "rgba(20,16,24,.12)"; g.beginPath(); g.ellipse(0, -R * .02, R * 1.05, R * 1.12, 0, 0, 7); g.fill(); }
    for (const sd of [-1, 1]) { g.fillStyle = SKIN; g.beginPath(); g.ellipse(sd * R * 1.0, R * .05, R * .18, R * .26, 0, 0, 7); g.fill(); g.stroke(); }   /* ears */
    g.fillStyle = SKIN; g.beginPath(); g.ellipse(0, 0, R, R * 1.06, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = INK;
    if (h.hair === 0) { g.beginPath(); g.ellipse(0, -R * .55, R * .98, R * .55, 0, Math.PI * 1.02, Math.PI * 1.98); g.lineTo(R * .9, -R * .45); for (let k = 0; k <= 8; k++) g.lineTo(R * (.9 - k * .225), -R * (.42 + (k % 2) * .12)); g.closePath(); g.fill(); }
    else if (h.hair === 1) { g.beginPath(); g.moveTo(-R * .95, -R * .2); g.quadraticCurveTo(-R * 1.05, -R * 1.15, R * .1, -R * 1.08); g.quadraticCurveTo(R * .95, -R * 1.0, R * .98, -R * .35); g.quadraticCurveTo(R * .3, -R * .75, -R * .3, -R * .45); g.closePath(); g.fill(); }
    else if (h.hair === 2) { for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(k * R * .16, -R * .98); g.quadraticCurveTo(k * R * .26 + Math.sin(t * 6 + k) * R * .06, -R * 1.3, k * R * .34, -R * 1.5 - (k % 2) * R * .1); g.stroke(); } }
    // eyes: tall ovals, three dots stacked, darting
    for (const sd of [-1, 1]) { const ex = sd * R * .34, ey = -R * .12; g.fillStyle = "#fff"; g.beginPath(); g.ellipse(ex, ey, R * .2, R * .27 * (1 - h.blink * .85), 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = INK; if (h.blink < .5) for (let d = -1; d <= 1; d++) { g.beginPath(); g.arc(ex + h.lx * R * .07, ey + d * R * .09 + h.ly * R * .05, R * .036, 0, 7); g.fill(); } }
    // mouth: a big rounded hole with square teeth top and bottom, opens on the snare, screams on the drop
    const mw = R * (.48 + .18 * mo), mh = R * (.1 + .42 * mo), my = R * .45;
    g.fillStyle = INK; g.beginPath(); g.roundRect(-mw, my - mh, mw * 2, mh * 2, Math.min(mh, R * .2)); g.fill();
    g.fillStyle = "#e8566e"; g.beginPath(); g.ellipse(0, my + mh * .55, mw * .55, mh * .35, 0, 0, Math.PI, true); g.fill();
    const nT = 6, tw = mw * 2 / nT; g.fillStyle = "#fff"; g.lineWidth = 2.5 * u * h.sc;
    for (let k = 0; k < nT; k++) { const x0 = -mw + k * tw; g.beginPath(); g.rect(x0 + tw * .06, my - mh, tw * .88, Math.min(mh * .55, R * .18)); g.fill(); g.stroke();
      g.beginPath(); g.rect(x0 + tw * .06, my + mh - Math.min(mh * .5, R * .16), tw * .88, Math.min(mh * .5, R * .16)); g.fill(); g.stroke(); }
    g.lineWidth = 5 * u * Math.max(.8, h.sc); g.beginPath(); g.roundRect(-mw, my - mh, mw * 2, mh * 2, Math.min(mh, R * .2)); g.stroke();
    g.restore(); }
  function peekHands(g, u, h, hat, t) { if (h.out < .15) return; const R = 64 * u * h.sc, a = Math.min(1, (h.out - .15) * 3);
    g.lineWidth = 4 * u * Math.max(.8, h.sc); g.strokeStyle = INK;
    for (const sd of [-1, 1]) { const hx = sd * R * 1.35, fw = R * .17;
      for (let f = 0; f < 4; f++) { const fx = hx + (f - 1.5) * fw * 1.05 * sd, tap = ((h.tapI + f) % 4 === 0 ? hat : 0) * R * .12, len = R * (.42 + (f === 1 || f === 2 ? .08 : 0)) * a;
        g.fillStyle = SKIN; g.beginPath(); g.roundRect(fx - fw / 2, -len + R * .12 - tap, fw, len, fw / 2); g.fill(); g.stroke();
        g.fillStyle = NAILS; g.beginPath(); g.roundRect(fx - fw * .38, -len + R * .12 - tap + fw * .08, fw * .76, fw * .8, fw * .3); g.fill(); g.stroke();
        g.lineWidth = 2 * u; g.beginPath(); g.moveTo(fx - fw * .25, -len * .45 + R * .12 - tap); g.lineTo(fx + fw * .25, -len * .45 + R * .12 - tap); g.stroke(); g.lineWidth = 4 * u * Math.max(.8, h.sc); } } }
  // edge slots: [edge 0 top,1 right,2 bottom,3 left], position along the edge 0..1, scale
  const SLOTS = [[2, .3, 1.2], [0, .72, .9], [1, .35, .75], [3, .62, 1.0], [2, .78, .8], [0, .22, .7], [1, .78, 1.05], [3, .22, .65]];
  function peek2(T, a) { const { P, hy, now, S, beat, phase } = a, dr = S.drop < 900 ? S.drop : 99, bt = Math.floor(beat);
    const [W, H] = sizeCv(PK, T), g = PK.g, u = H / 432;
    if (!ps || ps.v !== a.v) { const R = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(a.v * 77 + 5); ps = { v: a.v, R, lb: bt, heads: SLOTS.map((sl, k) => ({ sl, out: 0, vel: 0, tgt: k < 2 ? 1 : 0, hair: k === 3 ? 3 : k % 3, sc: sl[2], chomp: 0, blink: 0, lx: 0, ly: 0, tlx: 0, tly: 0, tilt: 0, tapI: k, phase: R() * 6 })) }; }
    const scream = dr < 2.2 ? Math.min(1, dr * 8) * (1 - Math.max(0, (dr - 1.6) / .6)) : 0;
    if (bt !== ps.lb) { ps.lb = bt; const want = 3 + Math.round(hy * 5); const live = ps.heads.filter(h => h.tgt);
      const k = (bt * 5 + 3) % 8, h = ps.heads[k]; h.tgt = live.length < want ? 1 : h.tgt ? 0 : (ps.R() < .5 ? 1 : 0);   /* one face pops in or ducks out per beat */
      if (live.length > want + 1) live[(bt * 3) % live.length].tgt = 0;
      if (bt % 2 === 0) ps.heads.forEach(q => { const look = ps.R(); q.tlx = look < .33 ? -1 : look < .66 ? 1 : 0; q.tly = ps.R() < .3 ? -1 : 0; }); }
    if (scream > 0) ps.heads.forEach(q => q.tgt = 1);
    for (const h of ps.heads) { h.vel += ((h.tgt ? 1 : -.05) - h.out) * .09; h.vel *= .74; h.out += h.vel;   /* spring: pops in with an overshoot */
      h.chomp = Math.max(h.chomp * .82, (S.snareP || 0) * (.7 + .3 * Math.sin(h.phase)), P * .35); h.lx += (h.tlx - h.lx) * .25; h.ly += (h.tly - h.ly) * .25;
      h.blink = ((bt + h.tapI) % 11 === 0 && phase < .2) ? 1 : 0; h.tilt = Math.sin(now * 1.3 + h.phase) * .08 + (S.snareP || 0) * .05 * Math.sin(h.phase * 3); if (S.hat) h.tapI++; }
    // camera: frame tilts and breathes; on the drop it dives into the biggest screaming mouth (and comes back out of it)
    const big = ps.heads[0], fw = W * .62, fh = H * .78, tilt = Math.sin(now * .35) * .04 + (dr < 2 ? Math.sin(dr * 30) * .02 * scream : 0), br = 1 + P * .025 + hy * .03;
    const ed = big.sl, along = ed[1], mx = W / 2 + (along - .5) * fw, my = H / 2 + fh / 2 + 64 * u * big.sc * (1.05 - 2.15 * big.out + .45);   /* bottom slot: mouth position */
    const dive = dr < 2.4 ? (dr < 1.25 ? ease((dr - .3) / .95) : 1 - ease((dr - 1.25) / 1.15)) : 0, zs = Math.pow(40, dive);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = ["#fbfaf6", "#fdf3f7", "#f4f6fd"][a.v % 3]; g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(20,16,24,.05)"; for (let k = 0; k < 60; k++) g.fillRect((k * 7919) % W, (k * 104729) % H, 2 * u, 2 * u);   /* paper tooth */
    g.translate(mx, my); g.scale(zs, zs); g.translate(-mx, -my);
    g.translate(W / 2, H / 2); g.rotate(tilt); g.scale(br, br);
    // the frame: a hand-inked square with a drop shadow
    g.fillStyle = "rgba(20,16,24,.09)"; g.fillRect(-fw / 2 + 8 * u, -fh / 2 + 9 * u, fw, fh); g.fillStyle = "#fff"; g.fillRect(-fw / 2, -fh / 2, fw, fh);
    const place = (h) => { const [e, al] = h.sl; const L = e % 2 ? fh : fw; const pos = (al - .5) * L;
      return e === 0 ? [pos, -fh / 2, Math.PI] : e === 1 ? [fw / 2, pos, -Math.PI / 2] : e === 2 ? [pos, fh / 2, 0] : [-fw / 2, pos, Math.PI / 2]; };
    g.save(); g.beginPath(); g.rect(-fw / 2, -fh / 2, fw, fh); g.clip();
    for (const h of ps.heads) { if (h.out < .02) continue; const [x, y, r] = place(h); g.save(); g.translate(x, y); g.rotate(r); peekHead(g, u, h, now, S.snareP || 0, S.hatP || 0, scream); g.restore(); }
    g.restore();
    g.lineWidth = 6 * u; g.strokeStyle = INK; g.strokeRect(-fw / 2, -fh / 2, fw, fh);
    for (const h of ps.heads) { const [x, y, r] = place(h); g.save(); g.translate(x, y); g.rotate(r); peekHands(g, u, h, S.hatP || 0, now); g.restore(); }
    gx.upload(PK.tex, PK.cv); gx.pass(pCopy, T, { tC: PK.tex });
  }

  /* ---------------- campfire ---------------- */
  // drawn in a 1000 x 450 design space, scaled to the canvas; each element boils (tiny re-jitter 8x a second) like redrawn ink
  const CF = mkCv(); let cs = null;
  function campfire(T, a) { const { P, hy, now, S, beat, phase } = a, dr = S.drop < 900 ? S.drop : 99, bt = beat + phase;
    const [W, H] = sizeCv(CF, T), g = CF.g, k0 = Math.min(W / 1000, H / 450);
    if (!cs || cs.v !== a.v) cs = { v: a.v, drips: [], ring: [], stars: Array.from({ length: 16 }, (_, i) => [((i * 613) % 1000), 20 + ((i * 271) % 150), 0]), lb: -1 };
    const boil = Math.floor(now * 8), jit = (i, m = 1.2) => (Math.sin(boil * 12.9898 + i * 78.233) * 43758.5453 % 1) * m;
    const jump = dr < 1.2 ? Math.sin(Math.min(1, dr / .6) * Math.PI) : 0, hop = jump * 18;
    const LW = 3.2, ink = "#16121c";
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#fbf6ec"; g.fillRect(0, 0, W, H);
    const zoom = 1.02 + .03 * Math.sin(now * .12) + P * .006 + jump * .05, pan = Math.sin(now * .09) * 14;
    g.setTransform(k0 * zoom, 0, 0, k0 * zoom, W / 2 - 500 * k0 * zoom + pan * k0, H / 2 - 225 * k0 * zoom);
    g.lineJoin = "round"; g.lineCap = "round"; g.strokeStyle = ink; g.lineWidth = LW;
    const el = (i, fn) => { g.save(); g.translate(jit(i), jit(i + 7)); g.rotate(jit(i + 3, .004)); fn(); g.restore(); };
    const wash = (c, fn) => { g.fillStyle = c; fn(); g.fill(); };
    const E = (x, y, rx, ry, r = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, 7); };
    const L = pts => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]); g.stroke(); };
    // sky washes, stars (twinkle on the hats), moon with craters, the eye jelly
    g.fillStyle = "rgba(170,150,225,.22)"; g.fillRect(-60, -40, 1120, 260); g.fillStyle = "rgba(255,170,200,.16)"; g.fillRect(-60, 150, 1120, 90);
    if (S.hat) cs.stars[(Math.floor(bt * 4)) % 16][2] = 1;
    cs.stars.forEach(([x, y, tw], i) => { const s2 = 5 + tw * 9 + jump * 6; L([[x - s2, y], [x + s2, y]]); L([[x, y - s2 * 1.5], [x, y + s2 * 1.5]]); cs.stars[i][2] *= .9; });
    el(1, () => { wash("rgba(255,214,140,.55)", () => E(800, 70, 48, 48)); E(800, 70, 48, 48); g.stroke(); [[785, 58, 9], [815, 82, 7], [812, 52, 5], [790, 88, 4]].forEach(([x, y, r]) => { E(x, y, r, r); g.stroke(); });
      g.beginPath(); g.moveTo(745, 92); g.lineTo(712, 108); g.stroke(); g.beginPath(); g.moveTo(858, 50); g.lineTo(880, 30); g.stroke(); });
    const jx = 70 + Math.sin(now * .3) * 14, jy = 52 + Math.sin(now * .7) * 6 - P * 4;
    el(2, () => { wash("rgba(255,255,255,.9)", () => E(jx, jy, 42, 40)); E(jx, jy, 42, 40); g.stroke();
      E(jx, jy + 2, 62, 11, -.12); g.stroke(); E(jx, jy, 22, 14); g.stroke(); g.fillStyle = ink; E(jx + Math.sin(now * .8) * 6, jy, 8, 9); g.fill();
      for (let t = 0; t < 6; t++) { const x0 = jx - 25 + t * 10; g.beginPath(); g.moveTo(x0, jy + 36); for (let q = 1; q <= 5; q++) g.lineTo(x0 + Math.sin(now * 2 + t + q) * (3 + q), jy + 36 + q * 11); g.stroke(); } });
    // ground: grass line, tufts, rocks, crystals, the Y rock
    el(3, () => { wash("rgba(190,210,170,.25)", () => { g.beginPath(); g.moveTo(-60, 330); for (let x = -60; x <= 1060; x += 20) g.lineTo(x, 330 + Math.sin(x * .02) * 6); g.lineTo(1060, 500); g.lineTo(-60, 500); g.closePath(); });
      g.beginPath(); g.moveTo(-60, 330); for (let x = -60; x <= 1060; x += 20) g.lineTo(x, 330 + Math.sin(x * .02) * 6); g.stroke();
      for (let i = 0; i < 26; i++) { const x = (i * 157) % 1040 - 20, y = 345 + (i * 37) % 90, sw = Math.sin(now * 2 + i) * 2; L([[x, y], [x - 4 + sw, y - 12]]); L([[x + 4, y], [x + 5 + sw, y - 15]]); L([[x + 8, y], [x + 12 + sw, y - 10]]); }
      [[60, 420, 26], [250, 432, 18], [520, 440, 20], [960, 420, 24]].forEach(([x, y, r]) => { wash("rgba(200,190,210,.6)", () => E(x, y, r, r * .6)); E(x, y, r, r * .6); g.stroke(); });
      for (const [cx, cy, sc] of [[40, 330, 1], [930, 330, .9]]) for (let k = 0; k < 3; k++) { const x = cx + k * 22 * sc, h2 = (70 - k * 15) * sc;
        wash("rgba(200,220,255,.5)", () => { g.beginPath(); g.moveTo(x - 10, cy); g.lineTo(x - 10, cy - h2 * .7); g.lineTo(x, cy - h2); g.lineTo(x + 10, cy - h2 * .7); g.lineTo(x + 10, cy); g.closePath(); }); g.stroke(); L([[x, cy - h2], [x, cy]]); }
      wash("rgba(215,205,220,.8)", () => { g.beginPath(); g.moveTo(830, 330); g.lineTo(845, 240); g.lineTo(915, 232); g.lineTo(930, 330); g.closePath(); }); g.stroke();
      L([[866, 262], [878, 276], [890, 262]]); L([[878, 276], [878, 300]]); L([[868, 284], [888, 284]]); L([[868, 292], [888, 292]]); });
    // the big drippy mushroom with three eye stalks (centre back); drips fall on the beat
    const mb = Math.floor(bt); if (mb !== cs.lb) { cs.lb = mb; cs.drips.push([420 + ((mb * 97) % 170), 175, 0]); }
    el(4, () => { const cap = 1 + P * .03 + jump * .08;
      wash("rgba(255,255,255,.95)", () => { g.beginPath(); g.moveTo(480, 330); g.quadraticCurveTo(470, 260, 488, 195); g.lineTo(522, 170); g.quadraticCurveTo(538, 260, 540, 330); g.closePath(); }); g.stroke();
      for (let k = 0; k < 5; k++) L([[492 + k * 8, 203], [490 + k * 9, 320]]);
      g.save(); g.translate(505, 185); g.scale(cap, cap);
      wash("rgba(255,180,210,.5)", () => { g.beginPath(); g.moveTo(-120, 10); g.quadraticCurveTo(-110, -90, 0, -95); g.quadraticCurveTo(110, -90, 120, 10); g.quadraticCurveTo(0, 30, -120, 10); g.closePath(); }); g.stroke();
      [[-60, -40, 14], [-15, -65, 10], [40, -48, 16], [80, -18, 9], [-90, -8, 8], [10, -20, 8]].forEach(([x, y, r]) => { E(x, y, r * 1.2, r * .8); g.stroke(); });
      for (let k = 0; k < 9; k++) { const x = -100 + k * 25; L([[x, 14], [x + 5, 24]]); }
      for (let k = 0; k < 3; k++) { const bx = -40 + k * 40, sway = Math.sin(now * 1.5 + k * 2) * 10, ty = -140 - k % 2 * 12;
        g.beginPath(); g.moveTo(bx, -88); g.quadraticCurveTo(bx + sway * .5, -120, bx + sway, ty); g.stroke();
        wash("#fff", () => E(bx + sway, ty, 15, 15)); E(bx + sway, ty, 15, 15); g.stroke(); g.fillStyle = ink; E(bx + sway + Math.sin(now * .7 + k) * 5, ty + Math.cos(now * .9 + k) * 4, 6, 6); g.fill(); }
      g.restore();
      cs.drips = cs.drips.filter(d => d[2] < 1.6); cs.drips.forEach(d => { d[2] += .016; const y = d[1] + 8 + d[2] * d[2] * 120; g.fillStyle = ink; g.beginPath(); g.moveTo(d[0], y - 10); g.quadraticCurveTo(d[0] + 6, y, d[0], y + 5); g.quadraticCurveTo(d[0] - 6, y, d[0], y - 10); g.fill(); }); });
    // DJ smiley on the left: cross-legged, hoodie with the Y, headphones with the triangle, dreads, sampler on the lap; head bobs, fingers hit pads
    const bob = Math.abs(Math.sin(bt * Math.PI)) * 6 * (.4 + hy) - hop;
    el(5, () => { g.save(); g.translate(0, -hop);
      wash("rgba(205,200,215,.9)", () => E(230, 345, 105, 32)); E(230, 345, 105, 32); g.stroke();
      wash("rgba(215,210,225,.95)", () => { g.beginPath(); g.moveTo(160, 340); g.quadraticCurveTo(150, 230, 200, 205); g.lineTo(265, 205); g.quadraticCurveTo(310, 240, 300, 340); g.closePath(); }); g.stroke();
      L([[180, 260], [196, 272], [212, 260]]); L([[196, 272], [196, 292]]); L([[186, 280], [206, 280]]); L([[186, 287], [206, 287]]);
      g.save(); g.translate(232, 160 + bob); g.rotate(Math.sin(bt * Math.PI) * .06 * (.4 + hy));
      g.lineWidth = LW * 1.6; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(-20 - k * 3, -40 + k * 9); for (let q = 1; q <= 5; q++) g.lineTo(-24 - k * 3 - q * 7 + Math.sin(now * 2.5 + k + q) * 3, -40 + k * 9 + q * 13); g.stroke(); } g.lineWidth = LW;
      wash("#fff", () => E(0, 0, 44, 52)); E(0, 0, 44, 52); g.stroke();
      g.fillStyle = ink; [[-12, -18], [12, -18], [-12, -4], [12, -4], [-12, 10], [12, 10]].forEach(([x, y]) => { E(x, y, 4.5, 4.5); g.fill(); });
      g.beginPath(); g.arc(0, 14, 18, .35, Math.PI - .35); g.stroke();
      g.beginPath(); g.arc(0, -6, 52, Math.PI * 1.1, Math.PI * 1.9); g.lineWidth = LW * 2.2; g.stroke(); g.lineWidth = LW;
      wash("rgba(255,170,90,.85)", () => E(-48, -4, 13, 20)); E(-48, -4, 13, 20); g.stroke(); L([[-52, -10], [-44, -4], [-52, 2], [-52, -10]]);
      g.restore();
      const pad = Math.floor(bt * 2) % 4;
      wash("rgba(250,240,225,1)", () => { g.beginPath(); g.rect(190, 278, 92, 34); }); g.stroke();
      for (let k = 0; k < 4; k++) { wash(k === pad ? "rgba(255,138,42,.9)" : "#fff", () => { g.beginPath(); g.rect(198 + k * 20, 290 - (k === pad ? 1 : 0), 14, 12); }); g.stroke(); }
      [[200, 284], [222, 284], [244, 284]].forEach(([x, y]) => { E(x, y, 3, 3); g.stroke(); });
      E(206 + (pad % 2) * 40, 280 + P * 4, 12, 9); g.stroke(); E(262 - (pad % 2) * 20, 284 - P * 3, 12, 9); g.stroke();
      g.beginPath(); g.moveTo(282, 300); g.bezierCurveTo(330, 330, 330, 380, 400, 360); g.bezierCurveTo(430, 350, 420, 330, 440, 318); g.stroke();
      g.restore(); });
    // the radio with a live scope, between the DJ and the toad
    el(6, () => { wash("rgba(240,235,245,1)", () => { g.beginPath(); g.rect(420, 270, 62, 52); }); g.stroke(); L([[434, 270], [428, 248]]); L([[466, 270], [474, 246]]); E(428, 246, 4, 4); g.stroke(); E(474, 244, 4, 4); g.stroke();
      g.beginPath(); g.rect(428, 278, 46, 26); g.stroke(); g.lineWidth = 2; g.beginPath(); const sp = S.spec || [];
      for (let x = 0; x <= 40; x++) { const v = (sp[(x * 17 / 40) | 0] || 0); const y = 291 + Math.sin(x * .8 + now * 14) * v * 10; x ? g.lineTo(431 + x, y) : g.moveTo(431, y); } g.stroke(); g.lineWidth = LW;
      E(440, 313, 4, 4); g.stroke(); E(462, 313, 4, 4); g.stroke(); });
    // the three-eyed toad with the Y mug; throat puffs on the bass, blinks, sips every 16 beats
    el(7, () => { const puff = (S.bass || 0) * 14 + P * 4, sip = (Math.floor(bt) % 16) < 2 ? Math.sin(((bt % 16) / 2) * Math.PI) : 0; g.save(); g.translate(0, -hop * .7);
      wash("rgba(200,215,170,.85)", () => { g.beginPath(); g.moveTo(600, 335); g.quadraticCurveTo(585, 240, 660, 215); g.quadraticCurveTo(745, 200, 790, 260); g.quadraticCurveTo(810, 320, 790, 338); g.closePath(); }); g.stroke();
      [[740, 260, 9], [760, 290, 7], [720, 300, 6], [770, 315, 5]].forEach(([x, y, r]) => { E(x, y, r, r * .8); g.stroke(); });
      wash("rgba(230,235,205,1)", () => E(690, 285 + puff * .3, 38 + puff, 18 + puff * .7)); E(690, 285 + puff * .3, 38 + puff, 18 + puff * .7); g.stroke();
      g.beginPath(); g.moveTo(640, 262); g.quadraticCurveTo(690, 272, 735, 258); g.stroke();
      const blink = (Math.floor(bt) % 7 === 3 && phase < .25);
      [[648, 218], [684, 210], [720, 218]].forEach(([x, y], i) => { wash("#fff", () => E(x, y, 15, 15)); E(x, y, 15, 15); g.stroke(); g.fillStyle = ink; if (blink) L([[x - 11, y], [x + 11, y]]); else { E(x + Math.sin(now * .6 + i) * 4, y + 1, 6, 6); g.fill(); } });
      g.save(); g.translate(628, 292 - sip * 40); g.rotate(-sip * .5);
      wash("#fff", () => { g.beginPath(); g.rect(-16, -20, 32, 38); }); g.stroke(); g.beginPath(); g.arc(-16, 0, 9, Math.PI * .5, Math.PI * 1.5); g.stroke();
      L([[-6, -10], [0, -2], [6, -10]]); L([[0, -2], [0, 10]]); L([[-5, 3], [5, 3]]); L([[-5, 7], [5, 7]]);
      for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(-5 + k * 10, -24); for (let q = 1; q <= 4; q++) g.lineTo(-5 + k * 10 + Math.sin(now * 3 + q + k) * 5, -24 - q * 10); g.stroke(); }
      g.restore(); E(650, 312 - sip * 30, 14, 10); g.stroke(); g.restore(); });
    // the sleeping smiley cat in front (breathes; tail flicks on the snare; wakes and grins on the drop)
    el(8, () => { const br2 = 1 + Math.sin(now * 1.6) * .025, awake = dr < 2.5; g.save(); g.translate(470, 395); g.scale(br2, 1 / br2);
      wash("rgba(255,255,255,1)", () => E(0, 0, 90, 30)); E(0, 0, 90, 30); g.stroke();
      for (let k = 0; k < 10; k++) L([[-70 + k * 14, -24], [-66 + k * 14, -30]]);
      g.beginPath(); g.moveTo(80, 10); g.quadraticCurveTo(140, 0 - (S.snareP || 0) * 25, 120, -30 - (S.snareP || 0) * 18); g.stroke();
      wash("#fff", () => E(-80, -14, 30, 26)); E(-80, -14, 30, 26); g.stroke();
      L([[-102, -30], [-100, -52], [-86, -38]]); L([[-74, -38], [-60, -52], [-58, -30]]);
      g.fillStyle = ink; if (awake) { [[-88, -22], [-72, -22], [-88, -12], [-72, -12]].forEach(([x, y]) => { E(x, y, 3, 3); g.fill(); }); g.beginPath(); g.arc(-80, -6, 10, .3, Math.PI - .3); g.stroke(); }
      else { L([[-92, -18], [-84, -18]]); L([[-76, -18], [-68, -18]]); g.beginPath(); g.arc(-80, -6, 6, .4, Math.PI - .4); g.stroke();
        g.font = "bold 16px ui-monospace, monospace"; g.fillStyle = ink; const zt = (now * .8) % 1; g.globalAlpha = 1 - zt; g.fillText("z", -60 + zt * 20, -50 - zt * 30); g.globalAlpha = 1; }
      g.restore(); });
    // the puddle ghost: ripples spawn on kicks, the ghost bobs up out of the water
    if (P > .9 && (!cs.ring.length || cs.ring[cs.ring.length - 1] > .2)) cs.ring.push(0);
    el(9, () => { const gx2 = 880, gy2 = 395, up = 8 + Math.max(0, Math.sin(bt * Math.PI)) * 10 * (.4 + hy) + hop;
      wash("rgba(170,200,240,.45)", () => E(gx2, gy2, 80, 18)); E(gx2, gy2, 80, 18); g.stroke();
      cs.ring = cs.ring.filter(r => r < 1); cs.ring.forEach((r, i) => { cs.ring[i] += .02; g.globalAlpha = 1 - r; E(gx2, gy2, 30 + r * 70, 6 + r * 14); g.stroke(); g.globalAlpha = 1; });
      wash("#fff", () => { g.beginPath(); g.moveTo(gx2 - 30, gy2); g.lineTo(gx2 - 30, gy2 - 30 - up); g.arc(gx2, gy2 - 30 - up, 30, Math.PI, 0); g.lineTo(gx2 + 30, gy2); g.closePath(); }); g.stroke();
      g.fillStyle = ink; E(gx2 - 10, gy2 - 38 - up, 4, 6); g.fill(); E(gx2 + 10, gy2 - 38 - up, 4, 6); g.fill(); });
    if (jump > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(255,190,120,${jump * .25})`; g.fillRect(0, 0, W, H); }
    gx.upload(CF.tex, CF.cv); gx.pass(pCopy, T, { tC: CF.tex });
  }

  return { progs: [pMesh, pPaper, pOver, pCopy], loading, ok: n => n === "hwr3d" ? !!models.hwr : true, clips: { hwr3d, peek2, campfire } };
}
