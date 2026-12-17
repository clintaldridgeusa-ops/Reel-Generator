// eXit (A1) — the Brack Box wall from the game, now a two-deck VJ set (same template as Got That / Heart Machine).
// Clips: the game's eXit set exactly as drawn (vj/exit-clips.js). Mixer: vj/mixer.js. The v0.2 raymarch board lives on as LAB exitrm.
import { ExitClips } from "../vj/exit-clips.js";
import { createMixer } from "../vj/mixer.js";
import { ExitLive } from "../vj/exit-live.js";

export default {
  id: "exit", n: "A1", title: "eXit", track: "eXit", energy: .65, phrase: 64, aspect: 480 / 216, scale: 1,
  concept: "Clint's own Vague Unit world: a mirrored liquid-chrome splash creature breathing in front of an orange/violet sun, his sticker kit slapped onto the wall on the bar, his 70s flourish growing from the centre, mixed with the game's acid-yellow eXit wall (sigil, door, alien, caustics, eye).",
  tech: "exSplash raymarched liquid chrome (smooth-union teardrop arms, thin-film holo over a hard-strip studio env; kick swells the bulbs, drop sprays the loose drops; engraved night variant); exStickers Canvas2D at output size from his die-cut art; exFlourish GPU radial reveal + hue drift; game Canvas2D clips; GPU mix + engine transitions; song-aware director.",
  post: { exposure: 1, tonemap: 0, gamma: [.4545, .4545, .4545], bloom: .12, halation: 0, vignette: .2, grain: 0, ca: 0, sat: 1 },
  create(E) { const clips = ExitClips(), lv = ExitLive(E.gx), LV = Object.keys(lv.clips);
    /* round 1 (Clint's own brand refs): the chrome splash creature is the star; his sticker kit and 70s flourish sit beside it */
    const W = { exSplash: 6, exStickers: 4, exFlourish: 3.5 };
    const set = { ...clips, gpu: lv, weight: k => W[k] ?? 1.5, hot: [...(clips.hot || []), ...LV], clean: LV, busy: ["collage", "caustic", ...LV], noOverlay: LV, maxPlays: { exFlourish: 3 }, accents: ["#e8ff1a", "#ff2a1a", "#f4f1e6", "#7a5cff"], blends: ["screen", "difference", "exclusion", "lighten"],
      transAdd: ["flow", "chrome", "wash", "echo", "swarm"], recentN: 5,
      gaps: { intro: [32, 32], build: [32, 16, 32], peak: [16, 32, 16, 32], breakdown: [32, 64] },
      noMirror: ["collage", "alien", ...LV], noInv: LV, dropFavs: ["exSplash", "exSplash", "door", "exStickers"] };
    return createMixer(E, set, { res: 2, hd: true, force: () => window.GT_SCENE }); },
};
