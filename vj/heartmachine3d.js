// Heart Machine in 3D: the caged heart, the horn-loaded rig and the cyborg octopus, modelled in Blender (tools/blender/characters.py)
// and drawn live on worn black paper with cream ink outlines and one loud accent colour per pass — the game set's rules, in depth.
import { loadGLB, drawTree, M4 } from "../core/mesh.js";
import { VS, FS, BG } from "./gotthat3d.js";

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const ACC = ["#f2c81e", "#e0302a", "#ff6a1a", "#3a7aff", "#a8e030"].map(hex), CREAM = hex("#e8e0cc");

export function HeartMachine3D(gx) {
  const pMesh = gx.program(FS, "hm3dMesh", VS), pBg = gx.program(BG, "hm3dBg"), models = {};
  const files = { heart: "assets/3d/heart.glb.js", horn: "assets/3d/horn.glb.js", octo: "assets/3d/octo.glb.js" }, base = new URL("../", import.meta.url).href;
  const loading = Promise.all(Object.entries(files).map(([k, f]) => loadGLB(gx, base + f).then(m => models[k] = m).catch(e => console.warn("[REEL] 3D model", k, e))));
  const cam = (eye, at, asp, fov = .55) => ({ uVP: M4.mul(M4.persp(fov, asp, .1, 60), M4.look(eye, at)), uCamP: eye });
  const paper = (T, acc, sunP = [.5, .55]) => { gx.gl.clearDepth(1); gx.clear(T, [0, 0, 0, 1]); gx.gl.clear(gx.gl.DEPTH_BUFFER_BIT); gx.pass(pBg, T, { uTop: [0, 0, 0], uBot: [0, 0, 0], uSun: acc, uKind: 3, uScroll: 0, uSunP: sunP }); };
  const look = (acc, extra) => ({ uKey: [.5, .8, .6], uRim: acc, uInk: CREAM, uRes2: 1, uHatch: 1, uWave: [0, 0, 0, 0], uWave2: [0, 0, 0, 0], uWave2Dir: [0, 0, 1], uWaveAx: [1, 0, 0], uWaveDir: [0, 0, 1], uWaveW: [-9, -8], uCurl: 0, uCurlDir: [1, 0, 0], ...extra });
  const beat2 = ph => Math.exp(-ph * 9) + .6 * (ph > .2 ? Math.exp(-(ph - .2) * 9) : 0);   // lub-dub

  // the caged heart: beats lub-dub on the kick, the cage turns, clamps bite on the hits; on a drop the bars blow outward and settle back
  function heart(T, a) { const m = models.heart, acc = ACC[a.v % 5]; paper(T, acc); if (!m) return;
    const { P, hy, now, S, phase } = a, asp = T.w / T.h, dr = S.drop < 900 ? S.drop : 99, blow = dr < 3 ? Math.sin(Math.min(1, dr / 3) * Math.PI) * (1 - dr / 3 * .3) : 0;
    const bt = 1 + beat2(phase) * (.06 + .1 * hy), orb = now * .18;
    const C = cam([Math.sin(orb) * 4.9, 1.6 + Math.sin(now * .3) * .3, Math.cos(orb) * 4.9], [0, 1.3, 0], asp, .62);
    const pose = { hm_beat: { s: [bt, bt * (1 - (bt - 1) * .3), bt] }, hm_cage: { r: [0, now * .25, 0] }, hm_clampL: { t: [.08 * P, 0, 0] }, hm_clampR: { t: [-.08 * P, 0, 0] } };
    for (let k = 0; k < 12; k++) { const an = k / 12 * Math.PI * 2; pose["hm_bar" + k] = { t: [Math.cos(an) * blow * .9, Math.sin(k * 7) * blow * .4, -Math.sin(an) * blow * .9], r: [Math.sin(k) * blow * .6, 0, Math.cos(k) * blow * .6] }; }
    drawTree(gx, m, T, pMesh, { ...look(acc, { uRes2: T.h / 432 }), ...C }, pose, {}, { outline: .012 });
  }
  // the rig: a wall of horn-loaded cabinets; LF cones pump with the bass, the hero cab pushes in on the kick, HF flares catch the accent
  function rig(T, a) { const m = models.horn, acc = ACC[a.v % 5]; paper(T, acc, [.5, .3]); if (!m) return;
    const { P, hy, now, b } = a, asp = T.w / T.h, slide = Math.sin(now * .12) * 2.2;
    const C = cam([slide, 1.4 + Math.sin(now * .2) * .3, 6.2 - hy * 1.2], [slide * .4, 1.3, 0], asp, .6), L = look(acc, { uRes2: T.h / 432 });
    for (let row = 0; row < 2; row++) for (let col = -3; col <= 3; col++) { const x = col * 1.12, y = row * 1.36, z = -1.6 - Math.abs(col) * .15;
      const pump = b * .06 * (row ? .7 : 1) * (.5 + hy) + ((a.beat + col) % 2 ? 0 : P * .03);
      drawTree(gx, m, T, pMesh, { ...L, ...C }, { cab_lf: { t: [0, 0, pump] } }, {}, { outline: .012, root: M4.trs([x, y, z], M4.euler(0, -col * .05, 0)) }); }
    for (const sd of [-1, 1]) { const push = P * .12 * (.4 + hy);
      drawTree(gx, m, T, pMesh, { ...L, ...C }, { cab_lf: { t: [0, 0, b * .09 + P * .05] } }, {}, { outline: .014, root: M4.trs([sd * 1.5, 0, 1.2 + push], M4.euler(0, -sd * .35, 0), [1.15, 1.15, 1.15]) }); }
  }
  // the cyborg octopus: chrome dome, red eye, eight tentacles curling in a travelling wave, inside a slowly turning rounded triangle
  function octo(T, a) { const m = models.octo, acc = ACC[a.v % 5]; paper(T, acc, [.5, .5]); if (!m) return;
    const { P, hy, now } = a, asp = T.w / T.h, bob = Math.sin(now * 1.4) * .12 + P * .06;
    const C = cam([Math.sin(now * .25) * 1.2, 1.2, 5.2 - hy * .6], [0, 1.0, 0], asp, .62);
    const pose = { oc: { t: [0, bob, 0], r: [0, Math.sin(now * .4) * .5, 0] }, oc_tri: { r: [0, 0, now * .3 + P * .05] }, oc_eye: { s: 1 + P * .35 } }, deform = {};
    for (let k = 0; k < 8; k++) { const an = k / 8 * Math.PI * 2 + Math.PI / 8;
      deform["oc_arm" + k] = { uCurl: 1.2 + Math.sin(now * 2.2 - k * .8) * (.8 + hy) + P * .8, uCurlDir: [Math.cos(an), 0, -Math.sin(an)] };
      pose["oc_arm" + k] = { r: [Math.sin(now * 1.7 + k) * .15, 0, Math.cos(now * 1.3 + k) * .15] }; }
    drawTree(gx, m, T, pMesh, { ...look(acc, { uRes2: T.h / 432 }), ...C }, pose, deform, { outline: .014 });
  }
  return { progs: [pMesh, pBg], loading, ok: n => !!models[{ hmHeart3d: "heart", hmRig3d: "horn", hmOcto3d: "octo" }[n]], clips: { hmHeart3d: heart, hmRig3d: rig, hmOcto3d: octo } };
}
