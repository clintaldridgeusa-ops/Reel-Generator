// eXit (A1) — the Brack Box wall from the game, now a two-deck VJ set (same template as Got That / Heart Machine).
// Clips: the game's eXit set exactly as drawn (vj/exit-clips.js). Mixer: vj/mixer.js. The v0.2 raymarch board lives on as LAB exitrm.
import { ExitClips } from "../vj/exit-clips.js";
import { createMixer } from "../vj/mixer.js";
import { ExitLive } from "../vj/exit-live.js";
import { ExitLive2 } from "../vj/exit-live2.js";
import { VideoClips } from "../vj/videoclips.js";
// Cycles films (tools/blender/exit.py), beat-locked at 140 BPM; CPU previews until the 3080 masters land.
// Round 3 (12/17): splash, splash-drop and trefoil films cut by Clint; the chrome lazy-susan wordmark film (ex_spin) joins when rendered.
const FILM = { exFilmCoral: { src: "assets/video/ex_coral.mp4", beats: 16, bpm: 140, glow: 0 }, exFilmSpin: { src: "assets/video/ex_spin.mp4", beats: 32, bpm: 140, glow: 0 } };
const FN = Object.keys(FILM);

export default {
  id: "exit", n: "A1", title: "eXit", track: "eXit", energy: .65, phrase: 64, aspect: 480 / 216, scale: 1,
  concept: "Clint's own Vague Unit / Sortof Yes world: liquid chrome that keeps pulling itself together into his name, his collage cover slapped up on the beat, his 70s flourish roaming and reaching, his figure radiating rings, mixed with the game's acid-yellow eXit wall.",
  tech: "exDrops metaball height field (chrome domes, letter distance fields from tools/exit_masks.py); exSplash raymarched splat star; exStickers GPU collage (SDF panels, his wordmark sticker from its field); exFlourish live mirrored quadratic-curve flourish; exSpiral rings on his figure's signed distance; Cycles coral film; game Canvas2D clips; quartz + stencil transitions; song-aware director.",
  post: { exposure: 1, tonemap: 0, gamma: [.4545, .4545, .4545], bloom: .12, halation: 0, vignette: .2, grain: 0, ca: 0, sat: 1 },
  create(E) { const clips = ExitClips(), lv0 = ExitLive(E.gx), lv2 = ExitLive2(E.gx), gv = VideoClips(E.gx, FILM), src = [lv2, lv0, gv], own = n => src.find(s => s.clips[n]);
    const lv = { progs: [...lv2.progs, ...lv0.progs], ok: n => { const s = own(n); return !!s && s.ok(n); }, clips: Object.assign({}, lv0.clips, lv2.clips, gv.clips) }, LV = Object.keys(lv.clips);
    /* round 3 (Clint's 12/17 review): the droplet logos are the star; splat star, collage, flourish and rings beside them */
    const W = { exDrops: 6, exSplash: 4, exStickers: 4, exFlourish: 4.5, exSpiral: 4, exFilmCoral: 4, exFilmSpin: 5 };
    const set = { ...clips, gpu: lv, weight: k => W[k] ?? 1.5, hot: [...(clips.hot || []), ...LV], clean: LV, busy: ["collage", "caustic", ...LV], noOverlay: LV, accents: ["#e8ff1a", "#ff2a1a", "#f4f1e6", "#7a5cff"], blends: ["screen", "difference", "exclusion", "lighten"],
      transAdd: ["flow", "chrome", "wash", "echo", "swarm", "quartz", "stencil", "quartz", "stencil"], recentN: 5, transTex: k => k === "stencil" ? lv2.logoTex() : null,
      gaps: { intro: [32, 32], build: [32, 16, 32], peak: [16, 32, 16, 32], breakdown: [32, 64] },
      noMirror: ["collage", "alien", ...LV], noInv: LV, dropFavs: ["exDrops", "exDrops", "exFlourish", "exSplash", "exStickers"], noWarm: FN };
    return createMixer(E, set, { res: 2, hd: true, force: () => window.GT_SCENE }); },
};
