// eXit (A1) — the Brack Box wall from the game, now a two-deck VJ set (same template as Got That / Heart Machine).
// Clips: the game's eXit set exactly as drawn (vj/exit-clips.js). Mixer: vj/mixer.js. The v0.2 raymarch board lives on as LAB exitrm.
import { ExitClips } from "../vj/exit-clips.js";
import { createMixer } from "../vj/mixer.js";
import { ExitLive } from "../vj/exit-live.js";
import { ExitLive2 } from "../vj/exit-live2.js";
import { ExitLive3 } from "../vj/exit-live3.js";
import { ExitDancer } from "../vj/exit-dancer.js";
import { ExitWet } from "../vj/exit-wet.js";
import { ExitBismuth } from "../vj/exit-bismuth.js";
import { VideoClips } from "../vj/videoclips.js";
// Cycles films (tools/blender/exit.py), beat-locked at 140 BPM; CPU previews until the 3080 masters land.
// Round 3 (12/17): splash, splash-drop and trefoil films cut by Clint. Round 4 (12/17): coral film and every game wall clip cut (Clint: hate); only ex_spin remains.
const FILM = { exFilmSpin: { src: "assets/video/ex_spin.mp4", beats: 32, bpm: 140, glow: 0 },
  /* Clint 12/17: the bismuth film (tools/blender/exit.py ex_bismuth): 64-beat one-shot, the portal on beat 36 lands on the drop; plays twice (1:26 and 2:17) */
  exFilmBis: { src: "assets/video/ex_bismuth.mp4", beats: 64, bpm: 140, glow: 0, mode: "shot", keep: 1 } };
const FN = Object.keys(FILM);

export default {
  id: "exit", n: "A1", title: "eXit", track: "eXit", energy: .65, phrase: 64, aspect: 480 / 216, scale: 1,
  concept: "Clint's own Vague Unit / Sortof Yes world: liquid chrome that keeps pulling itself together into his name, his collage cover slapped up on the beat, his 70s flourish roaming and reaching, his figure radiating rings, no game wall clips (cut round 4).",
  tech: "exDrops metaball height field (chrome domes, letter distance fields from tools/exit_masks.py); exSplash raymarched splat star; exStickers GPU collage (SDF panels, his wordmark sticker from its field); exFlourish live mirrored quadratic-curve flourish; exSpiral rings on his figure's signed distance; Cycles chrome-spin film; quartz + stencil transitions; song-aware director.",
  post: { exposure: 1, tonemap: 0, gamma: [.4545, .4545, .4545], bloom: .12, halation: 0, vignette: .2, grain: 0, ca: 0, sat: 1 },
  create(E) { const clips = ExitClips(), lv0 = ExitLive(E.gx), lv2 = ExitLive2(E.gx), lv3 = ExitLive3(E.gx), dn = ExitDancer(E.gx), bz = ExitBismuth(E.gx), gv = VideoClips(E.gx, FILM), wt = ExitWet(E.gx, gv, () => lv.clips), src = [wt, bz, dn, lv3, lv2, lv0, gv], own = n => src.find(s => s.clips[n]);
    const lv = { progs: [...wt.progs, ...bz.progs, ...dn.progs, ...lv3.progs, ...lv2.progs, ...lv0.progs], ok: n => { const s = own(n); return !!s && s.ok(n); }, clips: Object.assign({}, lv0.clips, lv2.clips, lv3.clips, bz.clips, dn.clips, gv.clips, wt.clips) }, LV = Object.keys(lv.clips);
    /* round 3 (Clint's 12/17 review): the droplet logos are the star; splat star, collage, flourish and rings beside them */
    const W = { exDrops: 6, exSplash: 4, exStickers: 4, exFlourish: 4.5, exSpiral: 4, exFilmSpin: 2.5, exSpinWet: 2.5, exBlob: 2.2, exTunnel: 4.5, exBismuth: 0, exFilmBis: 0, exDancer: 5 };
    const set = { ...clips, scenes: {}, hot: LV, first: "exDrops", gpu: lv, weight: k => W[k] ?? 1.5, clean: LV, busy: LV, noOverlay: LV, crisp: ["exFlourish"], until: { exFlourish: { done: () => lv2.flFull(), max: 72 }, exFilmBis: { done: () => { const e = gv.el("exFilmBis"); return !e || !(e.duration > 0) || e.currentTime > e.duration - .6; }, max: 40 } }, noRandom: ["exFilmBis", "exBismuth"], dropStay: ["exDrops", "exFlourish", "exSplash", "exStickers", "exTunnel", "exDancer", "exFilmBis"],   /* the film rides through its drop */   /* Clint 12/17: the flourish paints until the frame is full, then hands off */ accents: ["#e8ff1a", "#ff2a1a", "#f4f1e6", "#7a5cff"], blends: ["screen", "difference", "exclusion", "lighten"],
      transAdd: ["flow", "chrome", "wash", "echo", "swarm", "quartz", "stencil", "quartz", "stencil"], recentN: 4, transMin: { stencil: 2.6, quartz: 2.2 }, transInto: { exDancer: "quartz" },   /* Clint 12/17: quartz always opens the dancer */ transTex: k => k === "stencil" ? lv2.logoTex() : null,
      gaps: { intro: [32, 32], build: [32, 16, 32], peak: [16, 32, 16, 32], breakdown: [32, 64] },
      noMirror: LV, noInv: LV, maxPlays: { exBlob: 2 },
      /* Clint 12/17: the dancer gets real screen time, two long scripted runs; bismuth dives its stairwell into the 1:26 drop */
      dropPlan: dt => (dt > 70 && dt < 100) || (dt > 120 && dt < 160) ? [["exFilmBis", 36]] : dt > 180 ? [["exDancer", 32]] : null,
      dropAfter: dt => dt > 120 && dt < 160 ? ["exDancer", 28, 32, ["exDancer"]] : null,   /* after the film's room tail */ dropFavs: ["exDrops", "exDrops", "exFlourish", "exSplash", "exStickers", "exTunnel", "exDancer"], noWarm: [...FN, "exSpinWet"] };
    return createMixer(E, set, { res: 2, hd: true, force: () => window.GT_SCENE }); },
};
