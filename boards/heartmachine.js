// HEART MACHINE (A5) — two-deck VJ set. Clips: the game's Heart Machine wall (vj/heartmachine-clips.js), the hard set from Clint's
// second ref pass (vj/heartmachine-hard.js) and the live 3D heart, rig and octopus (vj/heartmachine3d.js). Mixer: vj/mixer.js with set.hit.
import { HeartMachineClips } from "../vj/heartmachine-clips.js";
import { HeartMachineHard } from "../vj/heartmachine-hard.js";
import { createMixer } from "../vj/mixer.js";
import { HeartMachine3D } from "../vj/heartmachine3d.js";

const HARD = ["hmLaser", "hmSkull", "hmMandala", "hmMaw", "hmSplat", "hmDoors", "hmVinyl"], D3 = ["hmHeart3d", "hmRig3d", "hmOcto3d"];
export default {
  id: "heartmachine", n: "A5", title: "HEART MACHINE", track: "Heart Machine", energy: .8, phrase: 64, aspect: 480 / 216, scale: 1,
  concept: "Black and bone with one violent accent (blood red, acid yellow, rust), everything printed and beaten up: halftone skulls, woodcut thorns, ink splatter, embossed doors that part on the drop, a laser robot, the caged heart. The bass shakes it, the breaks go black.",
  tech: "Canvas2D clips at 2x on decks A/B/C + live GLB 3D clips; GPU mix pass (16 transitions, blends, feedback, mirror fold); FX pass with hit mode (bass shake, kick punch, bar invert, pre-drop blackout); song-aware director.",
  post: { exposure: 1, tonemap: 0, gamma: [.4545, .4545, .4545], bloom: .25, halation: 0, vignette: .3, grain: 0, ca: 0, sat: 1 },
  create(E) { const old = HeartMachineClips(), hard = HeartMachineHard(), g3 = HeartMachine3D(E.gx);
    const wt = { hmStar: .3, hmCollage: .4, hmSigil: .5, hmHex: .5, hmKnot: .6, hmMyco: .6 };
    const set = { W: old.W, H: old.H, scenes: { ...old.scenes, ...hard.scenes }, first: "hmDoors",
      bind(ctx, v, S) { old.bind(ctx, v, S); hard.bind(ctx, v, S); },
      gpu: g3, hot: [...hard.hot, "hmHeart", "hmOcto", ...D3], accents: ["#ffd21e", "#e81c1c", "#ff5a1a", "#ece4d2"], blends: ["screen", "difference", "lighten"],
      weight: k => HARD.includes(k) ? 3 : D3.includes(k) ? 2 : wt[k] ?? 1, hit: true,
      noMirror: ["hmCollage", "hmStack", "hmVinyl", "hmDoors", "hmSkull", "hmLaser", "hmMaw", "hmSplat", ...D3], noInv: [...HARD], minBeat: {}, busy: ["hmCollage", "hmMyco", "hmMandala", "hmSplat"],
      dropFavs: ["hmDoors", "hmSkull", "hmLaser", "hmMaw", "hmHeart3d"], dropStay: ["hmDoors"], preDrop: ["hmDoors"] };   // only the doors hold through a drop (they open on it)
    return createMixer(E, set, { res: 2, force: () => window.GT_SCENE }); },
};
