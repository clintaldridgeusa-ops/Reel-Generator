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


// campfire 3D: ink + three cel bands, lit by the fire (warm point light that flickers) and a cool moon fill
const FSC = build(`in vec3 vN; in vec3 vW; uniform vec3 uCol, uCamP, uInk, uFireP, uFireC, uMoon; uniform float uEmis, uInkPass, uRes2, uHatch, uFireI;
void main(){ if(uInkPass>.5){ o=vec4(uInk,1.); return; }
  vec3 N=normalize(vN), V=normalize(uCamP-vW); if(dot(N,V)<0.) N=-N;
  if(uEmis>.5){ o=vec4(uCol*1.3,1.); return; }
  vec3 Ld=uFireP-vW; float d=length(Ld); float f=max(dot(N,Ld/d),0.)*uFireI/(1.+d*d*.07);
  float fb=f>.55?1.:f>.18?.6:.18, m=dot(N,normalize(uMoon)), mb=m>.3?.55:m>-.1?.35:.22;
  vec3 c=uCol*(vec3(.30,.30,.46)*mb*1.25+uFireC*fb*1.3);
  if(fb<.5){ float hx=fract((gl_FragCoord.x-gl_FragCoord.y)/(5.*uRes2)); c*=mix(1.,.74,uHatch*step(.6,hx)); }
  float rim=pow(1.-max(dot(N,V),0.),3.); c+=uFireC*rim*.35*min(1.,uFireI)*smoothstep(-.2,.4,dot(N,Ld/d));
  o=vec4(c,1.); }`, []);
const NIGHT = build(`uniform float uT, uTw; uniform vec2 uMoonP;
void main(){ vec2 uv=vUv; float asp=uRes.x/uRes.y; vec2 a=uv*vec2(asp,1.);
  vec3 c=mix(vec3(.55,.36,.5),vec3(.12,.1,.26),smoothstep(.25,.95,uv.y)); c=mix(c,vec3(.95,.6,.45),smoothstep(.5,.2,uv.y)*.35);
  vec2 g=floor(a*60.); float h=h21(g); vec2 f=fract(a*60.)-.5; float st=step(.985,h)*smoothstep(.12,0.,length(f))*(.6+.4*sin(uT*3.+h*40.)+uTw*step(.993,h));
  c+=vec3(1.,.95,.85)*st*smoothstep(.35,.7,uv.y);
  float md=length((uv-uMoonP)*vec2(asp,1.))-.075; c=mix(c,vec3(1.,.92,.7),smoothstep(.003,-.003,md)); c=mix(c,vec3(.1,.07,.12),smoothstep(.004,0.,abs(md))*.8); c+=vec3(1.,.85,.6)*.12*exp(-max(md,0.)*12.);
  c*=.95+.05*fbm2(a*30.,3); o=vec4(c,1.); }`, ["hash", "noise"]);
const GLOW = build(`uniform vec2 uP; uniform vec3 uC; uniform float uI;
void main(){ vec2 q=(vUv-uP)*vec2(uRes.x/uRes.y,1.); float d=length(q*vec2(1.,.8)); o=vec4(uC*uI*(.5*exp(-d*7.)+.25*exp(-d*2.5)),0.); }`, []);

const proj = (VP, p) => { const x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
  return [(x / w * .5 + .5), (1 - (y / w * .5 + .5))]; };
const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

export function GotThatR2(gx) {
  const pMesh = gx.program(FS, "gtR2Mesh", VS), pCamp = gx.program(FSC, "gtR2Camp", VS), pNight = gx.program(NIGHT, "gtR2Night"), pGlow = gx.program(GLOW, "gtR2Glow"), pPaper = gx.program(PAPER, "gtR2Paper"), pOver = gx.program(OVER, "gtR2Over"), pCopy = gx.program(COPY, "gtR2Copy"), models = {};
  const base = new URL("../", import.meta.url).href;
  const loading = Promise.all(["hwr", "camp"].map(k => loadGLB(gx, base + `assets/3d/${k}.glb.js`).then(m => models[k] = m).catch(e => console.warn("[REEL] 3D model", k, e))));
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
  let pkPrimed = false;   /* the first draw ever shows all 8 heads (every hair style, hood, hands) so Canvas2D compiles every path type during the warm-up, not live (3080: 83 ms) */
  function peek2(T, a) { const { P, hy, now, S, beat, phase } = a, dr = S.drop < 900 ? S.drop : 99, bt = Math.floor(beat);
    const [W, H] = sizeCv(PK, T), g = PK.g, u = H / 432;
    if (!ps || ps.v !== a.v) { const R = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(a.v * 77 + 5); ps = { v: a.v, R, lb: bt, heads: SLOTS.map((sl, k) => ({ sl, out: 0, vel: 0, tgt: k < 2 ? 1 : 0, hair: k === 3 ? 3 : k % 3, sc: sl[2], chomp: 0, blink: 0, lx: 0, ly: 0, tlx: 0, tly: 0, tilt: 0, tapI: k, phase: R() * 6 })) }; }
    const scream = dr < 2.2 ? Math.min(1, dr * 8) * (1 - Math.max(0, (dr - 1.6) / .6)) : 0;
    if (bt !== ps.lb) { ps.lb = bt; const want = 3 + Math.round(hy * 5); const live = ps.heads.filter(h => h.tgt);
      const k = (bt * 5 + 3) % 8, h = ps.heads[k]; h.tgt = live.length < want ? 1 : h.tgt ? 0 : (ps.R() < .5 ? 1 : 0);   /* one face pops in or ducks out per beat */
      if (live.length > want + 1) live[(bt * 3) % live.length].tgt = 0;
      if (bt % 2 === 0) ps.heads.forEach(q => { const look = ps.R(); q.tlx = look < .33 ? -1 : look < .66 ? 1 : 0; q.tly = ps.R() < .3 ? -1 : 0; }); }
    if (scream > 0) ps.heads.forEach(q => q.tgt = 1);
    if (!pkPrimed) { pkPrimed = true; ps.prime = true; ps.heads.forEach(q => { q.out = 1; q.chomp = 1; }); }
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
    gx.upload(PK.tex, PK.cv); gx.pass(pCopy, T, { tC: PK.tex }); if (ps.prime) ps = null;
  }

  /* ---------------- campfire (3D, Clint 12/16: "definitely want the campfire upgraded") ----------------
     The crew round a real fire: flames pump on the kick, the fire light flickers across every face, embers fly up on the hats;
     the DJ bobs and hits pads on the beat, the toad's throat puffs with the bass and he sips every 16 beats, the cat breathes and
     flicks its tail on the snare, the ghost bobs out of its puddle on kicks (ripples), mushroom eyes look around.
     Drop: the fire whooshes up, an ember burst, the crew jumps, the cat wakes. Slow dolly arc for parallax (cat/ghost front, shroom back). */
  let cs = null;
  function campfire(T, a) { const m = models.camp, { P, hy, now, S, beat, phase } = a, dr = S.drop < 900 ? S.drop : 99, bt = beat + phase, asp = T.w / T.h;
    gx.gl.clearDepth(1); gx.clear(T, [0, 0, 0, 1]); gx.gl.clear(gx.gl.DEPTH_BUFFER_BIT);
    if (!cs) cs = { emb: [], ring: [], lastK: 0 };
    gx.pass(pNight, T, { uT: now, uTw: S.hatP || 0, uMoonP: [.82, .8] }); if (!m) return;
    const whoosh = dr < 2.2 ? Math.min(1, dr * 6) * Math.exp(-Math.max(0, dr - .3) * 1.6) : 0, jump = dr < 1 ? Math.sin(Math.min(1, dr / .55) * Math.PI) * .35 : 0;
    const flick = .5 + .3 * Math.sin(now * 17) * Math.sin(now * 6.3) + .2 * Math.sin(now * 29.7);
    const fireI = 1.25 + .35 * flick + .7 * P + 1.6 * whoosh;
    const arc = Math.sin(now * .07) * .42, R = 8.7 - hy * .8 - whoosh * .8;
    const eye = [Math.sin(arc) * R, 2.7 + Math.sin(now * .13) * .3, Math.cos(arc) * R], at = [Math.sin(arc) * .5, 1.45, -.8];
    if (window.CF_EYE) { eye.splice(0, 3, ...window.CF_EYE); at.splice(0, 3, ...window.CF_AT); }   /* debug: window.CF_EYE / CF_AT pin the camera */
    const V = M4.look(eye, at), Pm = M4.persp(.6, asp, .1, 80), VP = M4.mul(Pm, V);
    const bs = { uInk: [.08, .06, .1], uRes2: T.h / 432, uHatch: 1, uWave: [0, 0, 0, 0], uWave2: [0, 0, 0, 0], uWave2Dir: [0, 0, 1], uWaveAx: [1, 0, 0], uWaveDir: [0, 1, 0], uWaveW: [-9, -8], uCurl: 0, uCurlDir: [1, 0, 0],
      uVP: VP, uCamP: eye, uFireP: [0, .9, 0], uFireC: [1, .62, .32], uFireI: fireI, uMoon: [.4, .8, -.3] };
    const b1 = Math.floor(bt), pad = Math.floor(bt * 2) % 4, sip = (b1 % 16) < 2 ? Math.sin(((bt % 16) / 2) * Math.PI) : 0, blink = (b1 % 7 === 3 && phase < .2) ? .1 : 1;
    const pose = { camp_ember: { hide: true }, camp_ripple: { hide: true }, camp_fire: { s: 1.45 },
      camp_dj: { t: [0, jump, 0] }, camp_dj_head: { r: [Math.abs(Math.sin(bt * Math.PI)) * .18 * (.4 + hy), Math.sin(now * .4) * .15, Math.sin(bt * Math.PI) * .05] },
      camp_dj_handL: { t: [0, pad % 2 === 0 ? -.05 * P : .02, 0] }, camp_dj_handR: { t: [0, pad % 2 ? -.05 * P : .02, 0] },
      camp_toad: { t: [0, jump * .7, 0] }, camp_toad_throat: { s: 1 + (S.bass || 0) * .45 + P * .1 }, camp_toad_arm: { r: [-sip * .5, 0, -sip * .6] }, camp_toad_mug: { r: [0, 0, sip * .5] },
      camp_cat: { t: [0, jump * .5, 0], s: [1, 1 + Math.sin(now * 1.6) * .03, 1] }, camp_cat_head: { r: [dr < 2.5 ? -.35 : 0, 0, 0] }, camp_cat_tail: { r: [0, (S.snareP || 0) * .5 + Math.sin(now * .8) * .1, 0] },
      camp_ghost_body: { t: [0, .06 + Math.max(0, Math.sin(bt * Math.PI)) * .18 * (.4 + hy) + jump, 0] },
      camp_shroom_cap: { s: 1 + P * .03 + whoosh * .05 }, camp_jelly: { t: [Math.sin(now * .2) * .6, Math.sin(now * .5) * .15, 0] } };
    for (let k = 0; k < 4; k++) pose["camp_pad" + k] = k === pad ? { t: [0, -.015, 0], col: [1, .95, .7] } : {};
    for (let k = 0; k < 3; k++) { pose["camp_toad_eye" + k] = { s: [1, blink, 1] }; pose["camp_stalk" + k] = { r: [Math.sin(now * .9 + k * 2) * .2, 0, Math.sin(now * 1.2 + k) * .25] }; }
    for (let k = 0; k < 6; k++) { const fl = .75 + .35 * Math.sin(now * (9 + k * 2.3) + k) + .5 * P + 1.8 * whoosh; pose["camp_flame" + k] = { s: [1 + .1 * Math.sin(now * 11 + k), Math.max(.2, fl), 1 + .1 * Math.sin(now * 13 + k)], r: [Math.sin(now * 5 + k) * .12, 0, Math.sin(now * 4 + k * 2) * .12] }; }
    const deform = {};
    for (let k = 0; k < 10; k++) deform["camp_dj_hair" + k] = { uWave: [.04 + .03 * hy, 5, -now * 4 - k, 0], uWaveAx: [0, -1, 0], uWaveDir: [1, 0, 0], uWaveW: [0, .8] };
    for (let k = 0; k < 6; k++) deform["camp_jelly_t" + k] = { uWave: [.08, 5, -now * 3 - k, 0], uWaveAx: [0, -1, 0], uWaveDir: [1, 0, 0], uWave2: [.06, 4, -now * 2.3 + k, 0], uWave2Dir: [0, 0, 1], uWaveW: [0, .6] };
    for (let k = 0; k < 2; k++) deform["camp_steam" + k] = { uWave: [.05, 6, -now * 2.5 - k, 0], uWaveAx: [0, 1, 0], uWaveDir: [1, 0, .3], uWaveW: [0, .4] };
    const thin = mt => mt.name === "ink" ? .006 : mt.name === "toad" || mt.name === "hair" ? .012 : .02;
    drawTree(gx, m, T, pCamp, bs, pose, deform, { outlineOf: thin });
    // ripples from the ghost's puddle on kicks
    if (P > .9 && (!cs.ring.length || cs.ring[cs.ring.length - 1] > .25)) cs.ring.push(0);
    cs.ring = cs.ring.filter(r => r < 1); cs.ring.forEach((r, i) => { cs.ring[i] += .02; drawTree(gx, m, T, pCamp, bs, { camp: { hide: true }, camp_ember: { hide: true }, camp_ripple: { s: [.6 + r * 1.2, 1, .4 + r * .8] } }, {}, { noOutline: true }); });
    // embers: a steady trickle, more on the hats, a burst on the drop
    const spawn = (n) => { for (let q = 0; q < n; q++) cs.emb.push({ x: (Math.random() - .5) * .5, z: (Math.random() - .5) * .5, y: .5, vx: (Math.random() - .5) * .3, vz: (Math.random() - .5) * .3, vy: .8 + Math.random() * (1.2 + whoosh * 3), t: 0, L: 1.2 + Math.random() * 1.5 }); };
    if (Math.random() < .25) spawn(1); if (S.hat) spawn(2); if (dr < .05 && cs.lastK !== Math.floor(S.t || now)) { spawn(40); cs.lastK = Math.floor(S.t || now); }
    cs.emb = cs.emb.filter(e => e.t < e.L).slice(-70);
    for (const e of cs.emb) { e.t += 1 / 60; e.x += (e.vx + Math.sin(now * 3 + e.L * 9) * .3) / 60; e.z += e.vz / 60; e.y += e.vy / 60; e.vy *= .995;
      drawTree(gx, m, T, pCamp, bs, { camp: { hide: true }, camp_ripple: { hide: true }, camp_ember: { t: [e.x, e.y, e.z], s: 1.3 * (1 - e.t / e.L) + .2 } }, {}, { noOutline: true }); }
    // warm glow around the fire (screen space, additive)
    const [fx, fy] = proj(VP, [0, .8, 0]); gx.pass(pGlow, T, { uP: [fx, 1 - fy], uC: [1, .55, .22], uI: .55 + .25 * flick + .4 * P + 1.2 * whoosh }, "add");
  }

  /* ---------------- smileChip (Clint 12/16: "lay the smiley down on the Heart Machine chip plane") ----------------
     The six-dot smiley laid flat in his own sky (a thick cream coin, sun rays on the same plane), seen from above on a slow orbit; the parts move like the Heart Machine exploded chip.
     kick   a few eyes jump off the face on their own springs (harder kicks, higher), with chromatic tracers, and land with a bounce
     snare  the smile hops   ·   hats  a Y in the orbiting ring hops and a sun ray flashes
     bass note / every 4th bar  the eyes break formation and circle inside the head like dial hands, the smile turns with them
     Canvas2D at output res, own perspective projection (no GPU mesh needed). */
  const SC = mkCv(); let sc = null;
  const EYES = [[-.25, -.52], [.25, -.52], [-.25, -.27], [.25, -.27], [-.25, -.02], [.25, -.02]], TRC = ["#ff6fae", "#ff9a3c", "#8a6ad8"];
  function smileChip(T, a) { const { P, hy, now, S, beat } = a, bt = Math.floor(beat), bar = Math.floor(beat / 4);
    const [W, H] = sizeCv(SC, T), g = SC.g, u = H / 432;
    if (!sc || sc.v !== a.v) { const R = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(a.v * 31 + 9);
      sc = { v: a.v, R, lb: bt, eyes: EYES.map(() => ({ h: 0, v: 0, tr: [] })), sm: { h: 0, v: 0 }, orb: 0, oa: 0, ys: Array.from({ length: 8 }, () => ({ h: 0, v: 0 })), rf: new Array(16).fill(0), spin: R() * 6, lt: now }; }
    const d = Math.min(.05, Math.max(0, now - sc.lt)); sc.lt = now;   /* first call (d = 0) still draws everything: the mixer warm-up must pay the full first-raster cost (3080: 167 ms hitch at first live use) */
    // --- dynamics
    if (bt !== sc.lb) { sc.lb = bt; const n = 2 + Math.round(sc.R() * 2 + hy * 1.5), pool = [0, 1, 2, 3, 4, 5].sort(() => sc.R() - .5);
      for (let k = 0; k < n; k++) sc.eyes[pool[k]].v += (3.0 + sc.R() * 2.8) * (.6 + .7 * hy); }
    if (S.snare) sc.sm.v += 2.6 + hy;
    if (S.hat) { const y = sc.ys[(sc.R() * 8) | 0]; y.v += 1.6; sc.rf[(sc.R() * 16) | 0] = 1; }
    const orbT = (bar % 4 === 2 || (S.noteK === "blah" && (S.note || 0) > .3)) ? 1 : 0; sc.orb += (orbT - sc.orb) * Math.min(1, d * 5); sc.oa += d * (2.4 + 2 * hy) * (.25 + sc.orb);
    for (const o of [...sc.eyes, sc.sm, ...sc.ys]) { o.v -= (o.h * 28 + 9.8 * 0) * d; o.v *= Math.pow(.25, d); o.h += o.v * d; if (o.h < 0) { o.h = 0; o.v = -o.v * .38; } }
    sc.rf = sc.rf.map(x => x * Math.pow(.02, d)); sc.spin += d * (.22 + .35 * hy);
    // --- camera: orbit, pitch breathes, push on the kick
    const yaw = sc.spin, pit = .98 + Math.sin(now * .4) * .06, cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
    const D = 2.85 - P * .08, f = H * 1.0, cx = W / 2, cy = H * .5;
    const pr = (x, y, z) => { const X = x * cyw - z * syw, Z = x * syw + z * cyw, Y2 = y * cp - Z * sp, Z2 = y * sp + Z * cp, w = f / (D - Z2); return [cx + X * w, cy - Y2 * w, w, Z2]; };
    const poly = (pts, fill, stroke, lw) => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } };
    const ring = (r, y, n = 72, ox = 0, oz = 0) => Array.from({ length: n }, (_, i) => pr(ox + Math.cos(i / n * 6.2832) * r, y, oz + Math.sin(i / n * 6.2832) * r));
    // --- sky + plate
    g.setTransform(1, 0, 0, 1, 0, 0); const sk = g.createLinearGradient(0, 0, 0, H); sk.addColorStop(0, "#5a4a9c"); sk.addColorStop(.55, "#a774b8"); sk.addColorStop(1, "#f08a6a"); g.fillStyle = sk; g.fillRect(0, 0, W, H);
    // sun rays lying on the same plane round the face (the smiley clip's rays); hats flash one, the kick pushes them out
    const RC = ["#ff9a3c", "#ff6fae", "#8a6ad8"]; g.lineCap = "round"; g.lineJoin = "round";
    for (let k = 0; k < 16; k++) { const an = k / 16 * 6.2832 + now * .12, r0 = 1.2 + P * .08, r1 = r0 + .32 + (k % 2) * .14 + sc.rf[k] * .5, p0 = pr(Math.cos(an) * r0, 0, Math.sin(an) * r0), p1 = pr(Math.cos(an) * r1, 0, Math.sin(an) * r1);
      g.strokeStyle = sc.rf[k] > .05 ? "#fff6dc" : RC[k % 3]; g.lineWidth = (.05 + sc.rf[k] * .05) * p0[2]; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke(); }
    // Y ring: 8 sigils orbit the coin; far ones draw first
    const ys = sc.ys.map((y, k) => { const an = k / 8 * 6.2832 + now * .55, x = Math.cos(an) * 1.62, z = Math.sin(an) * 1.62, h = .42 + Math.sin(now * 1.7 + k * 1.3) * .1 + y.h * .5; return { p: pr(x, h, z), sh: pr(x, 0, z), k }; });
    const drawY = (o) => { const p = o.p, s2 = .2 * p[2], lw = Math.max(2, .028 * p[2]); g.fillStyle = "rgba(20,16,24,.16)"; g.beginPath(); g.ellipse(o.sh[0], o.sh[1], s2 * .55, s2 * .55 * cp, 0, 0, 7); g.fill();
      g.strokeStyle = "#141018"; g.lineWidth = lw; g.beginPath(); g.moveTo(p[0] - s2 * .55, p[1] - s2); g.lineTo(p[0], p[1] - s2 * .25); g.lineTo(p[0] + s2 * .55, p[1] - s2); g.moveTo(p[0], p[1] - s2 * .25); g.lineTo(p[0], p[1] + s2 * .8);
      g.moveTo(p[0] - s2 * .38, p[1] + s2 * .12); g.lineTo(p[0] + s2 * .38, p[1] + s2 * .12); g.moveTo(p[0] - s2 * .38, p[1] + s2 * .42); g.lineTo(p[0] + s2 * .38, p[1] + s2 * .42); g.stroke(); };
    ys.filter(o => o.p[3] < 0).forEach(drawY);
    // the coin: shadow, side band, top face
    const TH = .16, FR = 1.0; poly(ring(FR * 1.03, 0, 72, .06, .08), "rgba(20,16,24,.25)");
    const bot = ring(FR, 0), top = ring(FR, TH); poly(bot, "#e7b98f", "#141018", 3.4 * u);
    for (let i = 0; i < 72; i++) { const j = (i + 1) % 72; if (bot[i][3] > -.2) poly([bot[i], bot[j], top[j], top[i]], "#efc79e"); }
    poly(top, "#fbf1dc", "#141018", 4 * u); poly(ring(FR * .93, TH, 72), null, "rgba(20,16,24,.18)", 1.5 * u);
    // smile: an arc that hops on the snare and turns with the orbiting eyes
    const smA = sc.orb * sc.oa * .5, smH = TH + sc.sm.h * .55, cA = Math.cos(smA), sA = Math.sin(smA);
    const arc = Array.from({ length: 25 }, (_, i) => { const t = .16 * Math.PI + i / 24 * .68 * Math.PI, m2 = sc.orb, x = Math.cos(t) * (.5 + .22 * m2), z = .1 * (1 - m2) + Math.sin(t) * (.36 + .36 * m2);   /* orbiting: the smile widens onto a ring outside the eye circle, so it never crosses them */ return [x * cA - z * sA, z * cA + x * sA]; });
    if (sc.sm.h > .01) { g.strokeStyle = "rgba(20,16,24,.18)"; g.lineWidth = 10 * u; g.beginPath(); arc.forEach((q, i) => { const p = pr(q[0], TH, q[1]); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke(); }
    g.strokeStyle = "#141018"; g.lineWidth = .075 * f / D; g.beginPath(); arc.forEach((q, i) => { const p = pr(q[0], smH, q[1]); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke();
    // eyes: formation <-> orbit, each on its own spring; tracers trail the motion
    const eyeP = sc.eyes.map((e, k) => { const [fx, fz] = EYES[k], an = sc.oa + k * 1.0472, ox = Math.cos(an) * .3, oz = -.22 + Math.sin(an) * .3, m = sc.orb;
      const x = fx + (ox - fx) * m, z = fz + (oz - fz) * m, p = pr(x, TH + e.h, z), s0 = pr(x, TH, z); return { e, p, s0 }; });
    for (const o of eyeP) { const rr = .11 * o.p[2]; o.e.tr.push([o.p[0], o.p[1], rr]); if (o.e.tr.length > 14) o.e.tr.shift();
      g.fillStyle = `rgba(20,16,24,${.3 / (1 + o.e.h * 3)})`; g.beginPath(); g.ellipse(o.s0[0], o.s0[1], .09 * o.s0[2] * (1 + o.e.h * .4), .09 * o.s0[2] * cp * (1 + o.e.h * .4), 0, 0, 7); g.fill(); }
    g.globalCompositeOperation = "multiply";
    for (const o of eyeP) { const q = o.e.tr; if (q.length < 3) continue; for (let i = 1; i < q.length; i++) { g.strokeStyle = TRC[i % 3]; g.globalAlpha = .5 * i / q.length; g.lineWidth = q[i][2] * 1.3 * i / q.length; g.beginPath(); g.moveTo(q[i - 1][0], q[i - 1][1]); g.lineTo(q[i][0], q[i][1]); g.stroke(); } }   /* streak */
    for (const o of eyeP) { const n = o.e.tr.length; o.e.tr.forEach((q, i) => { if (i === n - 1) return; const al = (i / n) * .55; g.fillStyle = TRC[i % 3]; g.globalAlpha = al; g.beginPath(); g.arc(q[0], q[1], q[2] * (.55 + .45 * i / n), 0, 7); g.fill(); }); }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    for (const o of eyeP) { const [x, y, w] = o.p, rr = .11 * w; const gr = g.createRadialGradient(x - rr * .35, y - rr * .4, rr * .1, x, y, rr); gr.addColorStop(0, "#5a4a7c"); gr.addColorStop(.6, "#1c1626"); gr.addColorStop(1, "#0c0a10"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
      g.fillStyle = "rgba(255,255,255,.75)"; g.beginPath(); g.arc(x - rr * .35, y - rr * .38, rr * .2, 0, 7); g.fill(); }
    ys.filter(o => o.p[3] >= 0).forEach(drawY);
    gx.upload(SC.tex, SC.cv); gx.pass(pCopy, T, { tC: SC.tex });
  }

  return { progs: [pMesh, pCamp, pNight, pGlow, pPaper, pOver, pCopy], loading, ok: n => n === "hwr3d" ? !!models.hwr : n === "campfire" ? !!models.camp : true, clips: { hwr3d, peek2, campfire, smileChip } };
}
